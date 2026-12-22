/* The two mummy games share geometry across their active characters. */
(function(root){
 'use strict';


 function dispose(model){
  model.scene.removeFromParent();
  const textures=new Set(),materials=new Set(),geometries=new Set(),skeletons=new Set();
  model.scene.traverse(node=>{
   if(node.skeleton)skeletons.add(node.skeleton);
   if(!node.isMesh)return;
   geometries.add(node.geometry);
   for(const m of [node.material].flat())materials.add(m);
  });
  for(const m of materials)for(const t of Object.values(m))if(t?.isTexture)textures.add(t);
  for(const item of [...skeletons,...geometries,...materials,...textures])item.dispose();
  for(const t of textures)t.image?.close?.();
 }

 function actor(T,model){
  const body=model.scene,mixer=new T.AnimationMixer(body);
  body.name='Throwing range mummy';
  // No dynamic shadow pass or per-frame skinned triangle picking.
  body.traverse(n=>{if(n.isMesh){n.castShadow=false;n.frustumCulled=false;}});
  const actions=new Map(model.animations.map(c=>[c.name,mixer.clipAction(c)]));
  let current;
  function play(name,speed=1,once=false,blend=.16){
   const next=actions.get(name);
   if(current===next&&(next.isRunning()||speed===0))return;
   next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1);
   next.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);
   next.clampWhenFinished=once;
   if(current&&current!==next){
    if(blend)next.crossFadeFrom(current,blend,false);
    else current.stop();
   }
   current=next.play();
  }
  play('Idle');mixer.update(0);
  let alpha=1;
  function fade(value){
   if(value===alpha)return;
   alpha=value;
   body.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of [o.material].flat()){
     if(m.transparent!==(value<1)){m.transparent=value<1;m.needsUpdate=true;}
     m.opacity=value;
    }
   });
  }
  return {body,play,fade,get ended(){return current?.clampWhenFinished&&current.paused;},seek:f=>{current.time=f*current.getClip().duration;},tick:dt=>mixer.update(dt),release(){
   mixer.stopAllAction();mixer.uncacheRoot(body);dispose(model);
  }};
 }

 // Clone the skeleton and mixer, sharing the GLB's geometry and atlas.
 function crowd(T,model,runners=false){
  const members=[],source=model.scene;
  function copy(){
   const body=source.clone(true),originals=[],clones=[];
   source.traverse(o=>originals.push(o));body.traverse(o=>clones.push(o));
   const map=new Map(originals.map((o,i)=>[o,clones[i]]));
   for(const o of originals)if(o.isSkinnedMesh){
    const mesh=map.get(o),skeleton=o.skeleton.clone();
    skeleton.bones=o.skeleton.bones.map(b=>map.get(b));
    mesh.bind(skeleton,o.bindMatrix);
    // Runner opacity changes independently. Keep the textures shared.
    if(runners)mesh.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
   }
   return {scene:body,animations:model.animations};
  }
  function get(i){
   if(members[i])return members[i];
   const player=actor(T,i?copy():model);
   if(i)source.parent.add(player.body);
   player.body.name=runners?(i?'Chase runner '+(i+1):'Throwing range mummy'):'Range mummy '+(i+1);player.body.visible=false;
   members.push(player);return player;
  }
  // A single transparent draw call grounds the whole crowd. No shadow pass.
  let shade;
  const pose=new T.Object3D();
  function shadow(i,body,down,lift=0){
   if(!shade){
    const pixels=new Uint8Array(32*32*4);
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
     const d=((x-15.5)**2+(y-15.5)**2)/256;
     pixels.set([255,255,255,Math.round(140*Math.max(0,1-d)**2)],4*(y*32+x));
    }
    const texture=new T.DataTexture(pixels,32,32);
    texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
    shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
     map:texture,color:0x442510,transparent:true,depthWrite:false}),10);
    shade.frustumCulled=false;shade.count=0;
   }
   if(!shade.parent)source.parent.add(shade);
   pose.position.copy(body.position);pose.position.y+=.004-lift;
   pose.rotation.set(-Math.PI/2,body.rotation.y,0,'YXZ');
   pose.translateY(-.55*down);pose.scale.set(1.7,1.15+2*Math.abs(down),1);pose.scale.multiplyScalar(1-.24*Math.max(0,lift));pose.updateMatrix();
   shade.setMatrixAt(i,pose.matrix);shade.count=Math.max(shade.count,i+1);shade.instanceMatrix.needsUpdate=true;
  }
  function hide(){
   if(shade)shade.count=0;
   for(const p of members)p.body.visible=false;
  }
  function release(){
   // All clones share the original's textures and buffers.
   for(const p of members.slice(1)){
    p.body.removeFromParent();
    p.body.traverse(o=>{
     o.skeleton?.dispose();
     if(runners&&o.isSkinnedMesh)for(const m of [o.material].flat())m.dispose();
    });
   }
   if(shade){
    shade.removeFromParent();shade.geometry.dispose();shade.material.map.dispose();shade.material.dispose();shade.dispose();
   }
   members[0].release();members.length=0;
  }
  const host=get(0);
  return {get,host,hide,shadow,release,runners};
 }

 // Pose offsets are applied after the animation mixer and restored before
 // its next tick, including for bones with no keys in the current clip.
 function rangePose(T,body,shield){
  const limbs=['Left','Right'].map((side,i)=>{
   const joint=name=>body.getObjectByName(side+name);
   return {sign:i?-1:1,arm:joint('Arm'),fore:joint('ForeArm'),hand:joint('Hand'),
    thigh:joint('UpLeg'),knee:joint('Leg'),foot:joint('Foot')};
  });
  const saved=[];
  const spine=shield?['Hips','Spine','Spine1','Spine2','Neck','Head'].map(name=>body.getObjectByName(name)).filter(Boolean):[];
  const upright=new T.Quaternion();
  for(const bone of spine)saved.push([bone,new T.Quaternion()]);
  for(const l of limbs)for(const bone of [l.arm,l.fore,l.thigh,l.knee,l.foot]){
   if(bone)saved.push([bone,new T.Quaternion()]);
  }
  const parent=new T.Quaternion(),turn=new T.Quaternion(),dir=new T.Vector3(),axis=new T.Vector3();
  function point(bone,child,x,y,z,amount){
   if(!bone||!child)return;
   bone.parent.getWorldQuaternion(parent).invert();
   dir.set(x,y,z).normalize().applyQuaternion(body.quaternion).applyQuaternion(parent);
   axis.copy(child.position).normalize().applyQuaternion(bone.quaternion);
   turn.setFromUnitVectors(axis,dir).multiply(bone.quaternion);
   bone.quaternion.slerp(turn,amount);
  }
  let applied=false;
  function restore(){
   if(applied)for(const [bone,q] of saved)bone.quaternion.copy(q);
   applied=false;
  }
  function apply(tuck){
   if(!shield&&!tuck)return;
   for(const [bone,q] of saved)q.copy(bone.quaternion);
   applied=true;
   // The unarmed clips reel far forward. Brace the torso so the face
   // stays behind the shield while retaining the walk and some sway.
   for(const bone of spine)bone.quaternion.slerp(upright,.7);
   for(const {sign,arm,fore,hand,thigh,knee,foot} of limbs){
    if(tuck){
     thigh?.rotateX(-.79*tuck);knee?.rotateX(1.37*tuck);foot?.rotateX(.26*tuck);
    }
    if(shield){
     point(arm,fore,.26*sign,-.58,.77,1);
     point(fore,hand,-.48*sign,.1,.87,1);
    }else point(arm,fore,sign,.12,.3,tuck);
   }
  }
  return {restore,apply,hands:limbs.map(l=>l.hand).filter(Boolean)};
 }

 function challenge(T,pool,{number=0,stationary=false,stage,shieldTemplate,playerShield=null,reactions,random=Math.random}){
  // Local to the throwing line. Stagger the walkers between the side walls
  // and keep the rear ones on the player's side of the low ledges.
  const slots=[[-2.42,-5.8],[2.33,-6.7],[-6.58,-6.12],[6.6,-6.04],
   [-4.14,-9.56],[4.2,-9.71],[.66,-10.62],[-2.45,-12.64],[2.58,-12.96],[.16,-15.45]];
  const shieldSize=new T.Box3().setFromObject(shieldTemplate).getSize(new T.Vector3());
  // Share one curved brass grip behind the practice copies. Only the front
  // plate above counts toward the depth of a possible block.
  const handle=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(
   [[-.28,0],[-.24,-.16],[0,-.18],[.24,-.16],[.28,0]].map(([x,z])=>new T.Vector3(x,.63,z))
  ),12,.035,6,false),new T.MeshStandardMaterial({color:0xd9a449,roughness:.62,metalness:.25}));
  handle.name='Shield grip';
  const members=[],targets=[];
  const headSize=new T.Vector3(.92,.92,.9),torsoSize=new T.Vector3(.58,1.08,.5);
  const center=new T.Vector3();
  const between=(lo,hi)=>lo+random()*(hi-lo);
  const pick=list=>list[Math.floor(random()*list.length)];
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const halfWidth=root.PotGameCore.practiceWidth/2;
  function inside(x,z,m){
   if(z>-3.85||z< -16.4||Math.abs(z-m.home)>3.65||Math.abs(x)>halfWidth-.95)return false;
   return z> -8||Math.abs(x)<(17.65+z)*.74;
  }
  const rests=['Idle','Sway','Reel'];
  // Clip speed in metres per second. Negative strides travel backwards.
  const gaits={Wander:.57,Retreat:-.58,Hurry:1.36,Veer:1.25,Backpedal:-1.16};
  const strides=Object.keys(gaits);
  let origin,hits,phase,wait,flip,firstGait,firstRest,falls,lastFall;
  const moves=reactions?.({C:root.PotGameCore,members,random,stationary,inside,space,rest,playerShield});
  function bounds(m){
   const body=m.player.body;
   body.updateMatrixWorld(true);
   center.set(0,.43,0).applyMatrix4(m.head.matrixWorld);
   m.boxes[0].bounds.setFromCenterAndSize(center,headSize);
   center.set(0,.53,0).add(body.position);
   m.boxes[1].bounds.setFromCenterAndSize(center,torsoSize);
   moves?.bounds(m);
  }
  // A standing target is a point. From the moment it is hit, reserve the
  // whole segment from its feet to the final position of its head.
  function distanceSq(x,z,o){
   let dx=x-o.x,dz=z-o.z;
   if(o.state!=='live'){
    const t=Math.max(0,Math.min(o.length,dx*o.sx+dz*o.sz));
    dx-=t*o.sx;dz-=t*o.sz;
   }
   let gap=dx*dx+dz*dz;
   if(o.action?.reserve)for(const p of o.action.reserve)gap=Math.min(gap,(x-p.x)**2+(z-p.z)**2);
   return gap;
  }
  function space(x,z,m){
   let r=stage.clearance(x,z);
   for(const o of members)if(o!==m)r=Math.min(r,distanceSq(x,z,o));
   return r;
  }
  function motion(m,clip,first){
   m.clip=clip;
   m.player.play(clip,m.rate,false,first?0:.23);
   m.player.seek(random());
  }
  function rest(m,first){
   m.time=between(.65,2.85)*(stationary?2:1);
   m.speed=0;
   motion(m,first?rests[(firstRest+m.i)%3]:pick(rests.filter(c=>c!==m.clip)),first);
  }
  function travel(m,first){
   // Pick a new destination independently. Favour a return towards the
   // starting depth after a long excursion, keeping near and far throws.
   let x,z;
   for(let tries=0;tries<16;tries++){
    x=between(.95-halfWidth,halfWidth-.95);z=m.home+between(-3.3,3.3);
    if(inside(x,z,m)&&space(x,z,m)>1.55&&(x-m.x)**2+(z-m.z)**2>3)break;
    x=0;z=m.home;
   }
   m.goalX=x;m.goalZ=z;
   const choices=strides.filter(c=>c!==m.clip&&Math.sign(gaits[c])===Math.sign(z-m.z));
   const clip=first?strides[(firstGait+m.i)%strides.length]:
    pick(choices.length&&random()<.72?choices:strides.filter(c=>c!==m.clip));
   m.speed=Math.abs(gaits[clip])*m.rate;
   m.time=between(1.7,4.3)/Math.max(.85,m.speed);
   m.angle=Math.atan2(x-m.x,z-m.z);m.steerIn=0;
   motion(m,clip,first);
  }
  // Look ahead a few times a second. Prefer a clear tangent around a
  // fallen body over walking straight at it and reversing on contact.
  function steer(m){
   const goal=Math.atan2(m.goalX-m.x,m.goalZ-m.z);
   let best=-Infinity;
   for(const offset of [0,.44,-.44,.88,-.88,1.32,-1.32,1.85,-1.85,2.45,-2.45,Math.PI]){
    const a=goal+offset,dx=Math.sin(a),dz=Math.cos(a);
    let score=Math.cos(offset)+.56*Math.cos(a-m.angle);
    for(const step of [.35,.8,1.35]){
     const x=m.x+step*dx,z=m.z+step*dz;
     if(!inside(x,z,m)){score-=1.85/step;break;}
     const clearance=space(x,z,m);
     if(clearance<1.05){score-=2/step;break;}
     if(clearance<1.85)score-=.36*(1.85-clearance);
    }
    if(score>best){best=score;m.desired=a;}
   }
   m.steerIn=between(.12,.21);
  }
  // A short knee bend before takeoff and on landing surrounds a ballistic
  // flight. Keep the steering yaw independent of the full revolution.
  function jump(m,dt){
   const body=m.player.body;
   body.rotation.y=m.yaw;
   if(!Number.isFinite(m.jumpIn))return 0;
   m.jumpIn-=dt;
   if(m.jumpIn>0)return 0;
   const age=-m.jumpIn,u=(age-.16)/.88;
   if(u>=1+.16/.88){
    m.jumpIn=between(3.2,8.5);m.spin=random()<.5?-1:1;
    return 0;
   }
   if(u<=0||u>=1){
    const bend=Math.sin(Math.PI*(age<.16?age:age-1.04)/.16);
    m.lift=-.065*bend;
    return .68*bend;
   }
   m.lift=4*.95*u*(1-u);
   body.rotation.y+=m.spin*Math.PI*2*u*u*(3-2*u);
   return Math.sin(Math.PI*u);
  }
  function holdShield(m,practice){
   const body=m.player.body,s=m.shield;
   s.rotation.set(0,body.rotation.y,0);
   m.nx=Math.sin(s.rotation.y);m.nz=Math.cos(s.rotation.y);
   // Fit the back face to the farther-reaching hand as the shoulders roll.
   let reach=.32;
   for(const hand of m.pose.hands){
    hand.getWorldPosition(center).sub(body.position);
    reach=Math.max(reach,center.x*m.nx+center.z*m.nz);
   }
   s.position.copy(body.position);s.translateZ(reach+.246);s.position.y+=.105;
   const dx=origin.x+practice.x-s.position.x,dz=origin.z+practice.z-s.position.z;
   m.blocking=dx*m.nx+dz*m.nz>.45*Math.hypot(dx,dz);
   for(const box of m.boxes)box.blocking=m.blocking;
  }
  // Test the visible front of each shield and the stonework in travel order.
  // A turned back or an edge-on shield never grants the mummy immunity.
  function barrier(a,b){
   let hit=stage.barrier(a,b);
   for(const {shield,blocking,nx,nz} of members){
    if(!blocking)continue;
    const c=shield.position,approach=(a.x-b.x)*nx+(a.z-b.z)*nz;
    if(approach<=0)continue;
    const distance=(a.x-c.x)*nx+(a.z-c.z)*nz;
    if(distance<0)continue;
    const t=Math.max(0,(distance-shieldSize.z/2-.18)/approach);
    if(t>1||hit&&t>=hit.t)continue;
    const point={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};
    const side=Math.abs((point.x-c.x)*nz-(point.z-c.z)*nx),y=point.y-c.y;
    const radius=shieldSize.x/2+.18,top=shieldSize.y-shieldSize.x/2;
    if(y<-.18||side*side+Math.max(0,y-top)**2>radius*radius)continue;
    hit={point,t,shield:true};
   }
   return moves?moves.barrier(a,b,hit):hit;
  }
  const start={x:0,z:root.PotGameCore.throwingStance};
  function walk(m,dt,practice=start){
   const body=m.player.body;
   if(moves?.step(m,dt,practice,origin)){
    bounds(m);pool.shadow(m.i,body,0);return;
   }
   m.time-=dt;
   if(m.time<=0){
    if(stationary||(m.speed&&random()<.53))rest(m);
    else travel(m);
   }
   let yaw=Math.atan2(-m.x,-m.z);
   if(m.speed){
    m.steerIn-=dt;
    if(m.steerIn<=0)steer(m);
    const turn=wrap(m.desired-m.angle);
    m.angle+=Math.sign(turn)*Math.min(Math.abs(turn),dt*4.8);
    yaw=m.angle+(gaits[m.clip]<0?Math.PI:0);
    const step=dt*m.speed*Math.max(.13,Math.cos(turn));
    const x=m.x+step*Math.sin(m.angle),z=m.z+step*Math.cos(m.angle);
    if(inside(x,z,m)&&space(x,z,m)>=1){
     m.x=x;m.z=z;m.blocked=0;
    }else if((m.blocked+=dt)>.34){
     m.blocked=0;rest(m);
    }
    if((m.goalX-m.x)**2+(m.goalZ-m.z)**2<.12)m.time=0;
   }
   m.yaw=dt?m.yaw+wrap(yaw-m.yaw)*(1-Math.exp(-dt*6)):yaw;
   m.lift=0;
   const tuck=jump(m,dt);
   body.position.set(origin.x+m.x,origin.y+.012+m.lift,origin.z+m.z);
   m.pose.restore();m.player.tick(dt);m.pose.apply(tuck);
   if(m.shield)holdShield(m,practice);
   bounds(m);pool.shadow(m.i,body,0,m.lift);
  }
  function add(){
   const i=members.length,player=pool.get(i),slot=slots[i];
   const x=slot[0]*flip+between(-.22,.22),z=slot[1]+between(-.22,.22);
   const boxes=[{bounds:new T.Box3()},{bounds:new T.Box3()}];
   const shield=i%3===0?shieldTemplate.clone(true):null;
   if(shield){
    // Siblings keep the shared source rig free of accessories when cloned.
    shield.name='Range shield '+(i+1);shield.add(handle.clone());player.body.parent.add(shield);
   }
   const m={i,x,z,home:z,player,boxes,head:player.body.getObjectByName('Head'),state:'live',
    shield,pose:rangePose(T,player.body,shield),rate:between(.81,1.22),blocked:0,
    jumpIn:shield||i%3===1?between(1.6,3.1)+i*.54:Infinity,spin:random()<.5?-1:1};
   members.push(m);targets.push(...boxes);
   player.body.rotation.set(0,0,0);
   player.body.visible=true;player.body.scale.setScalar(1);
   if(stationary||i===0||i%4===3)rest(m,true);else travel(m,true);
   walk(m,0);
  }
  function clear(){
   for(const m of members){moves?.clear(m);m.pose.restore();m.shield?.removeFromParent();}
   pool.hide();members.length=targets.length=0;
  }
  function reset(at){
   clear();stage.reset(at);
   origin=at;hits=wait=0;phase='play';
   flip=random()<.5?-1:1;firstGait=Math.floor(random()*strides.length);
   firstRest=Math.floor(random()*3);falls=[];lastFall=null;
   const count=number?Math.min(10,Math.max(8,Math.floor(number))):8+Math.floor(random()*3);
   while(members.length<count)add();
   targets.push(...stage.targets);
   moves?.reset();
  }
  function fall(m){
   if(!falls.length)falls=['Fall','Stumble','Tumble'];
   const clip=pick(falls.filter(name=>name!==lastFall));
   falls.splice(falls.indexOf(clip),1);lastFall=clip;
   m.back=clip==='Stumble';m.length=m.back?1.38:1.23;
   // Local head offsets measured from the last frame of each clip.
   const lean=m.back?-3.11:clip==='Tumble'?.23:-.23;
   const yaw=m.player.body.rotation.y;
   const preferred=yaw+lean+between(-.67,.67);
   let best=-Infinity;
   for(let j=0;j<16;j++){
    const a=preferred+j*Math.PI/8,sx=Math.sin(a),sz=Math.cos(a);
    const x=m.x+m.length*sx,z=m.z+m.length*sz;
    const gap=Math.min(space(x,z,m),space(m.x+.64*sx,m.z+.64*sz,m));
    const score=Math.cos(a-preferred)+Math.min(2,gap)*.25
     -Math.max(0,1.16-gap)*12-(Math.abs(x)>halfWidth-.55?4:0);
    if(score>best){best=score;m.sx=sx;m.sz=sz;m.turn=wrap(a-lean-yaw);}
   }
   m.state='fall';m.age=0;m.yaw=yaw;
   m.player.play(clip,(m.back?1.26:1)*between(.91,1.12),true,.11);
   for(const o of members)o.steerIn=0;
  }
  function celebrate(){
   phase='rise';
   // Shuffle independently of distance and hit order. Space out the starts
   // even in a small crowd, with no extra mixer ticks while waiting.
   const order=members.slice(),tempos=members.map((_,i)=>.72+.62*i/(members.length-1));
   const span=.78+.06*(members.length-4);
   for(let i=0;i<members.length;i++){
    const m=order.splice(Math.floor(random()*order.length),1)[0];
    m.age=0;
    m.delay=i===0?0:span*(i+between(-.18,.18))/(members.length-1);
    m.riseRate=between(1.33,1.63);
    m.clapRate=tempos.splice(Math.floor(random()*tempos.length),1)[0]+between(-.02,.02);
   }
  }
  function update(dt,moving,practice=start){
   stage.update(dt);
   moves?.defense.update(dt,practice,origin);
   for(const m of members){
    const {player}=m;
    if(phase==='rise'&&m.state==='down'){
     m.delay-=dt;
     if(m.delay>0)continue;
     m.state='rise';player.play(m.back?'SitUp':'Rise',m.riseRate,true,.28);
    }
    if(m.state==='live')walk(m,dt,practice);
    else if(m.state==='fall'){
     m.age+=dt;
     const turn=Math.min(1,m.age/.4);
     player.body.rotation.y=m.yaw+m.turn*turn*turn*(3-2*turn);
     const lift=Math.max(0,m.lift-4.905*m.age*m.age);
     player.body.position.y=origin.y+.012+lift;
     player.tick(dt);pool.shadow(m.i,player.body,(m.back?-1:1)*Math.min(1,m.age*1.3),lift);
     if(player.ended)m.state='down';
    }else if(m.state==='rise'){
     m.age+=dt*m.riseRate;player.tick(dt);
     // Turn in the final step of getting up, before the applause starts.
     const u=Math.min(1,Math.max(0,(m.age-3.14)/1.4));
     const yaw=m.yaw+m.turn;
     player.body.rotation.y=yaw+wrap(Math.atan2(-m.x,-m.z)-yaw)*u*u*(3-2*u);
     pool.shadow(m.i,player.body,(m.back?-1:1)*Math.max(0,1-m.age/4));
     if(player.ended){
      m.state='clap';player.play('Clap',m.clapRate,false,.17);
      player.seek(random());
     }
    }else if(m.state==='clap'){
     player.tick(dt);
    }
   }
   // No mixer updates or picking on downed mummies while others are in play.
   if(phase==='play'&&hits===members.length&&stage.complete&&members.every(m=>m.state==='down')){
    wait+=dt;
    if(wait>=.55)celebrate();
   }else if(phase==='rise'&&members.every(m=>m.state==='clap')){
    phase='clap';return {message:'A round of applause! You got all '+(hits+stage.count)+' targets!'};
   }
  }
  function hit(target){
   if(target.figure)return stage.hit(target);
   const m=members.find(m=>m.boxes.includes(target));
   if(!m||m.state!=='live')return;
   moves?.clear(m);m.pose.restore();m.blocking=false;m.shield?.removeFromParent();
   hits++;fall(m);
   for(const box of m.boxes){box.broken=true;box.blocking=false;}
   const left=members.length-hits;
   return left?(left===1?'One mummy still standing.':left+' mummies still standing.'):stage.ready?'Mummies down! Finish the shabtis.':'All targets down!';
  }
  return {targets,reset,update,hit,miss(){},barrier,thrown:moves?.thrown,defense:moves?.defense,
   exit(){moves?.defense.exit();clear();stage.exit();handle.geometry.dispose();handle.material.dispose();},
   get count(){return members.length+stage.count;},
   get score(){return hits+'/'+members.length+' mummies · '+stage.hits+'/'+stage.count+' shabtis';},
   get ready(){return hits<members.length||stage.ready;},
   get complete(){return phase==='clap';},
   get celebrating(){return phase==='rise';},
   title:'Mummy crowd',
   instruction:'Hit the mummies and all seven shabtis. Throw when the shields turn away.'};
 }

 function create(options,range,course){
  return root.ValleyGuides.create(options,range,course,{crowd,challenge,dispose});
 }
 root.TombMummy={create,crowd,challenge};
})(window);
