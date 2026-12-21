/* Load just the nearby range host. Both games share geometry across their active characters. */
(function(root){
 'use strict';
 const loadAt=14, unloadAt=19, talkAt=4;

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
  function shadow(i,body,down){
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
   pose.position.copy(body.position);pose.position.y+=.004;
   pose.rotation.set(-Math.PI/2,body.rotation.y,0,'YXZ');
   pose.translateY(-.55*down);pose.scale.set(1.7,1.15+2*Math.abs(down),1);pose.updateMatrix();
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

 // One instanced mesh for the optional cover. The same footprints drive
 // stick collisions, starting positions and the walkers' steering.
 function buildCover(T,parent){
  const group=new T.Group(),pieces=[],blocks=[];
  group.name='Range crates and stone walls';
  function part(x,y,z,w,h,d,color,angle=0){
   const pose=new T.Object3D();
   pose.position.set(x,y,z);pose.rotation.z=angle;pose.scale.set(w,h,d);pose.updateMatrix();
   pieces.push({matrix:pose.matrix,color:new T.Color(color)});
  }
  function add(x,z,w,h,d,crate){
   const box=new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2));
   blocks.push({x,z,w,d,box,world:new T.Box3()});
   if(crate){
    part(x,h/2,z,w-.04,h,d-.04,0x8a5029);
    for(const sign of [-1,1]){
     part(x+sign*(w/2-.056),h/2,z,.112,h,d,0xc58b4b);
     part(x,h/2+sign*(h/2-.055),z,w,.11,d,0xc58b4b);
    }
    const a=w-.2,b=h-.2;
    for(const sign of [-1,1])part(x,h/2,z+d/2,.94*Math.hypot(a,b),.085,.04,0xb77b3c,sign*Math.atan2(b,a));
   }else{
    for(let row=0;row<3;row++){
     const n=row===1?2:3;
     for(let j=0;j<n;j++)part(x+w*((j+.5)/n-.5),h*(row+.5)/3,z,w/n-.018,h/3-.015,d,
      [0xb89c77,0xa6825f,0xc2a785][(j+row)%3]);
    }
    part(x,h-.055,z,w,.11,d+.04,0xe2c391);
   }
  }
  add(.25,-6.8,2.1,1.04,.6,false);
  add(-3.1,-9.85,1.16,1.15,1.14,true);
  add(1.86,-12.7,1.15,1.15,1.12,true);
  add(-.92,-16.1,2.6,1.12,.65,false);
  add(.68,-20.5,1.18,1.16,1.14,true);
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:1}),pieces.length);
  pieces.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
  group.add(mesh);parent.add(group);
  return {
   place(origin){
    group.position.copy(origin);
    for(const b of blocks)b.world.copy(b.box).translate(origin);
   },
   clearance(x,z){
    let r=Infinity;
    for(const b of blocks){
     const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);
     r=Math.min(r,dx*dx+dz*dz);
    }
    return r;
   },
   barrier(a,b){
    let t=Infinity;
    for(const block of blocks){
     const u=root.PotGameCore.segmentBox(a,b,block.world,.08);
     if(u!==null)t=Math.min(t,u);
    }
    return t===Infinity?null:{t,point:{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}};
   },
   release(){group.removeFromParent();mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}
  };
 }

 function challenge(T,pool,{number=0,stationary=false,obstacles=false,random=Math.random}={}){
  let cover;
  // Coordinates are relative to the throwing line, with negative Z downrange.
  // The first four span the whole pad even on lower-powered devices.
  // Offset sightlines so short throws don't hide all the longer targets.
  const slots=[[-1.97,-4.45],[3.35,-9.8],[-3.48,-16.25],[.72,-23.8],
   [3.65,-5.54],[-.56,-12.3],[3.32,-19.35],[-2.39,-7.16],[-1.73,-21.6],[1.69,-14.34]];
  const members=[],targets=[];
  const headSize=new T.Vector3(.92,.92,.9),torsoSize=new T.Vector3(.58,1.08,.5);
  const center=new T.Vector3();
  const between=(lo,hi)=>lo+random()*(hi-lo);
  const pick=list=>list[Math.floor(random()*list.length)];
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // Keep overlapping roaming areas, so the whole crowd can't drift to
  // the middle of the pad after a few changes of direction.
  const inside=(x,z,m)=>Math.abs(x)<=4.26&&z<=-3.65&&z>=-25&&Math.abs(z-m.home)<=3.65;
  const rests=['Idle','Sway','Reel'];
  // Clip speed in metres per second. Negative strides travel backwards.
  const gaits={Wander:.57,Retreat:-.58,Hurry:1.36,Veer:1.25,Backpedal:-1.16};
  const strides=Object.keys(gaits);
  let origin,hits,adding,sample,frames,phase,wait,flip,firstGait,firstRest,falls,lastFall;
  function bounds(m){
   const body=m.player.body;
   body.updateMatrixWorld(true);
   center.set(0,.43,0).applyMatrix4(m.head.matrixWorld);
   m.boxes[0].bounds.setFromCenterAndSize(center,headSize);
   center.set(0,.53,0).add(body.position);
   m.boxes[1].bounds.setFromCenterAndSize(center,torsoSize);
  }
  // A standing target is a point. From the moment it is hit, reserve the
  // whole segment from its feet to the final position of its head.
  function distanceSq(x,z,o){
   let dx=x-o.x,dz=z-o.z;
   if(o.state!=='live'){
    const t=Math.max(0,Math.min(o.length,dx*o.sx+dz*o.sz));
    dx-=t*o.sx;dz-=t*o.sz;
   }
   return dx*dx+dz*dz;
  }
  function space(x,z,m){
   let r=cover?cover.clearance(x,z):Infinity;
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
    x=between(-4.21,4.21);z=m.home+between(-3.3,3.3);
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
  function walk(m,dt){
   const body=m.player.body;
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
   body.position.set(origin.x+m.x,origin.y+.012,origin.z+m.z);
   body.rotation.y=dt?body.rotation.y+wrap(yaw-body.rotation.y)*(1-Math.exp(-dt*6)):yaw;
   m.player.tick(dt);bounds(m);pool.shadow(m.i,body,0);
  }
  function add(){
   const i=members.length,player=pool.get(i),slot=slots[i];
   let x=slot[0]*flip+between(-.42,.42),z=slot[1]+between(-.65,.65);
   // Automatic scaling can add a pair after walkers have left their starts.
   if(space(x,z)<1.82){
    let best=0;
    for(const [u,v] of slots){
     const r=space(u*flip,v);
     if(r>best){best=r;x=u*flip;z=v;}
    }
   }
   const boxes=[{bounds:new T.Box3()},{bounds:new T.Box3()}];
   const m={i,x,z,home:z,player,boxes,head:player.body.getObjectByName('Head'),state:'live',
    rate:between(.81,1.22),blocked:0};
   members.push(m);targets.push(...boxes);
   // A clone of a turned host can inherit half turns around X and Z.
   // Clear all axes before controlling its heading with Y alone.
   player.body.rotation.set(0,0,0);
   player.body.visible=true;player.body.scale.setScalar(1);
   if(stationary||i%4===3)rest(m,true);else travel(m,true);
   walk(m,0);
  }
  function reset(at){
   pool.hide();members.length=targets.length=0;
   if(obstacles){
    cover??=buildCover(T,pool.host.body.parent);
    cover.place(at);
   }
   origin=at;hits=wait=frames=sample=0;phase='play';adding=!number;
   flip=random()<.5?-1:1;firstGait=Math.floor(random()*strides.length);
   firstRest=Math.floor(random()*3);falls=[];lastFall=null;
   const count=number?Math.min(10,Math.max(4,Math.floor(number))):4;
   while(members.length<count)add();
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
     -Math.max(0,1.16-gap)*12-(Math.abs(x)>4.5?4:0);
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
  function update(dt){
   // Measure real rendered frames, including the cost of the current crowd.
   // A slow window or the first hit fixes the goal for the rest of the round.
   if(adding){
    const now=performance.now();
    if(!sample)sample=now;
    else frames++;
    if(now-sample>=700){
     // The Chromebook low profile is capped at 30 rendered frames per second.
     if(frames*1000/(now-sample)>=28){add();add();}
     else adding=false;
     if(members.length>=10)adding=false;
     sample=now;frames=0;
    }
   }
   for(const m of members){
    const {player}=m;
    if(phase==='rise'&&m.state==='down'){
     m.delay-=dt;
     if(m.delay>0)continue;
     m.state='rise';player.play(m.back?'SitUp':'Rise',m.riseRate,true,.28);
    }
    if(m.state==='live')walk(m,dt);
    else if(m.state==='fall'){
     m.age+=dt;
     const turn=Math.min(1,m.age/.4);
     player.body.rotation.y=m.yaw+m.turn*turn*turn*(3-2*turn);
     player.tick(dt);pool.shadow(m.i,player.body,(m.back?-1:1)*Math.min(1,m.age*1.3));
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
   if(phase==='play'&&hits===members.length&&members.every(m=>m.state==='down')){
    wait+=dt;
    if(wait>=.55)celebrate();
   }else if(phase==='rise'&&members.every(m=>m.state==='clap')){
    phase='clap';return {message:'A round of applause! You got all '+hits+'.'};
   }
  }
  function hit(target){
   const m=members.find(m=>m.boxes.includes(target));
   if(!m||m.state!=='live')return;
   adding=false;hits++;fall(m);
   for(const box of m.boxes)box.broken=true;
   const left=members.length-hits;
   return left?left+' still standing.':'All '+hits+' down!';
  }
  return {targets,reset,update,hit,miss(){},get barrier(){return cover?.barrier;},
   exit(){pool.hide();cover?.release();cover=null;},
   get count(){return members.length;},get ready(){return hits<members.length;},
   get complete(){return phase==='clap';},
   get celebrating(){return phase==='rise';},
   get title(){return stationary?'Swaying mummies':'Wandering mummies';},
   get instruction(){return obstacles?'Aim over the walls or step sideways for a clear shot.':stationary?'Aim higher and use full power for distant mummies.':'Lead the walkers. Aim higher for long throws.';}};
 }

 function create(options,range,course){
  const {T,scene,camera,loader,height,isUnlocked,mummyRevealed,onVisit,onMummyMenu,message}=options;
  function site(x,z,y=height(x,z)){
   const home=new T.Vector3(x,y,z);
   return {home,meeting:{x,z:z+2.7},look:{x,z,y:y+1.12},
    box:new T.Box3(new T.Vector3(x-.5,y,z-.46),new T.Vector3(x+.5,y+1.92,z+.46))};
  }
  const left=site(-25,-50,Math.max(height(-25,-50),height(-28,-52)+.073));
  const right=root.MummyChase?site(35.2,-39.6):null;
  let near=left,selected=left;
  const distanceTo=site=>Math.hypot(camera.position.x-site.home.x,camera.position.z-site.home.z);
  const ray=new T.Raycaster(),middle=new T.Vector2();
  let pool=null,player=null,pending=false,wanted=false,available=false,retryAt=0;
  const visit=document.createElement('button');
  visit.id='visit-mummy';visit.textContent='Left · Meet the mummy';visit.hidden=visit.disabled=true;
  visit.onclick=()=>{if(available)onVisit(left.meeting,left.look,'mummy');};
  document.getElementById('outside-activities').prepend(visit);
  const menu=document.createElement('dialog');
  menu.id='mummy-offer';menu.setAttribute('aria-labelledby','mummy-title');
  const leftMenu=`
   <form method="dialog">
    <p class="mummy-kicker">Throwing sticks &nbsp; ◆ &nbsp; Left range</p>
    <h2 id="mummy-title">Pick your target</h2>
    <p>Want to practise on the pots, or try to catch me?</p>
    <button value="pots"><strong>Pots</strong><span>Break or knock over all six pots.</span></button>
    <button value="mummy"><strong>Mummy crowd</strong><span>Knock them all down for a round of applause.</span></button>
    <label>Movement <select name="motion"><option value="walk">Wander</option><option value="stay">Stay in place</option></select></label>
    <label>Obstacles <select name="cover"><option value="clear">Clear range</option><option value="cover">Crates and walls</option></select></label>
    <label>Mummies <select name="size"><option value="0">Auto (4–10)</option>${[4,5,6,7,8,9,10].map(n=>'<option>'+n+'</option>').join('')}</select></label>
    <small style="color:#f4d897"><a style="color:inherit" href="https://skfb.ly/pPwMn" target="_blank" rel="noopener">Stylized Halloween Characters</a> by WillowBoxArt · <a style="color:inherit" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> · adapted, rigged and animated</small>
    <button value="cancel">Maybe later</button>
   </form>`;
  const rightMenu=`
   <form method="dialog">
    <p class="mummy-kicker">Run &amp; throw &nbsp; ◆ &nbsp; Right course</p>
    <h2 id="mummy-title">Ready to race?</h2>
    <p>Race through the course or defend the raised throwing line.</p>
    <button value="pots"><strong>Pot speed run</strong><span>Knock over all six pots and cross the finish line as fast as you can.</span></button>
    <button value="mummy"><strong>Stop the mummy</strong><span>Stop six in waves of 1, 2 and 3. Move left or right with A and D.</span></button>
    <button value="cancel">Maybe later</button>
   </form>`;
  document.body.append(menu);
  menu.addEventListener('close',()=>{
   onMummyMenu(false);
   if(!available||range.active||course.active)return;
   if(menu.returnValue==='pots'||menu.returnValue==='mummy'){
    const chase=selected===right,game=chase?course:range;
    if(menu.returnValue==='pots')game.start({hosted:true});
    else if(player)game.start({hosted:true,target:chase?root.MummyChase.create(T,pool):challenge(T,pool,{
     number:Number(menu.querySelector('[name="size"]').value),
     obstacles:menu.querySelector('[name="cover"]').value==='cover',
     stationary:menu.querySelector('[name="motion"]').value==='stay'
    })});
   }
  });
  function talk(){
   if(!player||!available||menu.open)return;
   if(!options.dialogue)return offer();
   root.TombDialogue.greetMummy(T,player,options.dialogue,near===right,offer);
  }
  function offer(){
   if(!player||!available||menu.open)return;
   selected=near;menu.innerHTML=selected===right?rightMenu:leftMenu;
   onMummyMenu(true);menu.returnValue='cancel';menu.showModal();
  }
  async function load(){
   pending=true;
   try{
    const site=near,url=site===left?'assets/egypt/games/orange-mummy.glb?v=3':'assets/egypt/games/tiny-mummy.glb?v=run-5';
    const model=await loader.loadAsync(url);
    T.Cache?.remove(url);
    if(!wanted||site!==near){dispose(model);return;}
    pool=crowd(T,model,site===right);player=pool.host;
    player.body.position.copy(near.home);
    const parent=site===right?options.courseScene:scene;
    (parent||scene).add(player.body);
   }catch(e){
    retryAt=performance.now()+15000;
    console.warn('Mummy unavailable',e);
    if(wanted)message('The mummy could not load. The pot games are still available.');
   }finally{pending=false;}
  }
  function update(dt,{outside,paused}){
   const unlocked=mummyRevealed()&&isUnlocked('throwing-sticks-ai');
   if(available!==unlocked){
    available=unlocked;visit.hidden=visit.disabled=!available;
    if(right)document.getElementById('course-outside-pot-game').textContent=available?'Right · Run & throw':'Run & throw course';
   }
   if(range.challenge||course.challenge)return;
   if(!available&&!player&&!pending)return;
   near=!right||distanceTo(left)<distanceTo(right)?left:right;
   const distance=distanceTo(near);
   const home=near.home;
   wanted=outside&&available&&!range.active&&!course.active&&distance<=(wanted?unloadAt:loadAt);
   if(player&&pool.runners!==(near===right)){(pool||player).release();pool=player=null;}
   if(!wanted){
    if(player&&outside&&available&&distance<=unloadAt&&(range.active||course.active)){player.body.visible=false;return;}
    if(player){(pool||player).release();pool=player=null;}
    return;
   }
   if(!player){
    if(!pending&&performance.now()>=retryAt)load();
    return;
   }
   player.body.position.copy(near.home);
   player.body.scale.setScalar(1);player.fade(1);
   player.body.visible=true;
   player.body.rotation.y=Math.atan2(camera.position.x-home.x,camera.position.z-home.z);
   player.play('Idle',1,false,0);
   if(!paused&&!document.hidden)player.tick(dt);
  }
  function target(point){
   if(!player||!wanted||menu.open||distanceTo(near)>talkAt)return null;
   ray.setFromCamera(point||middle,camera);
   return ray.ray.intersectsBox(near.box)?{verb:'Talk',label:'Talk to the mummy',action:talk}:null;
  }
  // The outdoor shortcut takes players to the same host as walking up to the ramp.
  function visitCourse(){
   if(!available||performance.now()<retryAt){course.start();return;}
   if(player&&near===right&&camera.position.distanceTo(right.home)<talkAt){talk();return;}
   onVisit(right.meeting,right.look,'mummy');
  }
  return {target,update,left,right,visitCourse};
 }
 root.TombMummy={create,crowd};
})(window);
