/* Course positions are measured from the throwing line, in metres. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.MummyChase=api;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const finish=30.7;
 const clamp=t=>Math.max(0,Math.min(1,t));
 const smooth=t=>clamp(t)**2*(3-2*clamp(t));
 // Each pass has its own stride, steering rhythm and sequence of jumps.
 const styles=[
  {stride:'Running',rate:1,jumps:[1,2,1]},
  {stride:'LooseRun',rate:1.15,jumps:[3,1,2]},
  {stride:'BankedRun',rate:1.2,jumps:[2,3,4]}
 ];
 const leaps=['','Jump_Over_Obstacle_1_inplace','Jump_Over_Obstacle_2_inplace','Jump_Over_Obstacle','Run_and_Jump'];
 // The two staggered barriers must be passed on the left and then the right.
 function lane(d,run,route){
  const q=d-2,offset=Math.floor(run/3)*1.91;
  let wave;
  switch(run%3){
   case 0:wave=1.52*Math.sin(q*.87+offset);break;
   case 1:wave=1.36*Math.sin(q*.64+2+offset)+.33*Math.sin(q*1.77+offset);break;
   case 2:wave=1.49*Math.tanh(1.85*Math.sin(q*.73+4.2+offset));break;
  }
  if(route){
   // Each approach has its own fake-out. Ease it away at the narrow gates.
   const offset=(d-route.cut)/1.65;
   wave=wave*route.mirror*(1-.44*Math.exp(-offset*offset))+
    route.side*.85*Math.exp(-offset*offset)*Math.sin(offset*3.2);
   // Commit to a crossing before jumping. No mid-air steering on the vault.
   if(route.roof){
    const straight=route.takeoff+(route.landing-route.takeoff)*clamp((14.25-d)/8.25);
    wave+=(straight-wave)*smooth((16.8-d)/2.55)*smooth((d-4.5)/1.5);
   }
  }
  // Give each runner a lane bias on open ground. Merge at the gates,
  // then split again before the low passage and last hurdles.
  if(route?.startX!==undefined){
   if(route.group){
    const spread=smooth((d-24)/2)+smooth((19-d)/2);
    wave+=(route.startX*.78-wave*.62)*spread;
   }
   wave+=(route.startX-wave)*smooth((d-28.7)/2);
  }
  if(d<17)return wave;
  if(d<20)return wave+(1.38-wave)*smooth((d-17)/3);
  if(d<20.88)return 1.38;
  if(d<21.96)return 1.38-2.76*smooth((d-20.88)/1.08);
  if(d<23)return -1.38;
  return -1.38+(wave+1.38)*smooth((d-23)/2);
 }
 function pose(distance,run,route){
  const d=distance,x=lane(d,run,route);
  const style=styles[run%3];
  let y=0,clip=style.stride,phase=null,height=1.82;
  let vaultSpeed=0;
  // The roof runs from 12.1 to 9.9 m, with a 1.4 m top. Plant both
  // feet on it, then take the spinning vault over the 7.8 m hurdle.
  if(route?.roof&&d<=14.25&&d>=6){
   if(d>11.55){
    const t=(14.25-d)/2.7;
    clip=leaps[2];phase=.04+.74*t;
    const step=.8*(14.25-13.65)/2.55;
    y=step*(1-t)+1.4*t+3.38*t*(1-t);
    vaultSpeed=3.25;
   }else if(d>=10.4){
    y=1.4;vaultSpeed=2.9;
   }else{
    const t=(10.4-d)/4.4;
    clip=leaps[3];phase=.17+.55*t;
    y=1.4*(1-t)+4.88*t*(1-t);
    vaultSpeed=4.4;
   }
  }else if(d>8.9&&d<13.3){
   clip='Crawl_and_Look_Back';phase=(13.3-d)/4.4;height=.95;
  }else if(d>=13.3&&d<=20.1){
   y=.8*Math.min(clamp((d-13.65)/2.55),clamp((20.1-d)/2.55));
  }else{
   for(const [center,span,rise,index] of [[4.3,1.3,.57,0],[7.8,1.08,.77,1],[25.05,1.63,.53,2]]){
    const jump=style.jumps[index];
    const delta=d-center;
    if(Math.abs(delta)>span)continue;
    const arc=.5-delta/(2*span);
    // The original jump clips have different amounts of run-up and landing.
    // Place their take-off, apex and recovery at the actual obstacle.
    if(jump===3)phase=.09+arc*.60;
    else if(jump===4)phase=arc<.5?.12+arc*.52:.38+(arc-.5)*1.24;
    else phase=arc;
    clip=leaps[jump];
    y=rise*4*arc*(1-arc);
    break;
   }
   if(run%3===2&&d<3){
    clip='Sprint_and_Sudden_Stop';
    phase=clamp((3-d)/2.6)*.52;
   }
  }
  const slope=(lane(d+.12,run,route)-lane(d-.12,run,route))/.24;
  return {x,y,z:-d,clip,phase,height,yaw:-Math.atan(slope),slope,vaultSpeed,rate:style.rate};
 }
 // Use all three styles before repeating. A new game also changes the
 // starting style, even if the player presses Play again immediately.
 let previous=-1;
 function create(T,pool,random=Math.random,shieldTemplate=null){
  const size=new T.Vector3(),center=new T.Vector3(),targets=[],members=[];
  let origin,stops,wave,age,state,order,lead,leadRoof;
  const standing={x:0,z:.5},crossings=[];
  // Shields stay separate from the shared mummy skeleton and the notebook.
  // The runner plants both feet until the shield has come all the way down.
  const shieldSize=shieldTemplate&&new T.Box3().setFromObject(shieldTemplate).getSize(new T.Vector3());
  // Reuse the grip across waves, without changing either notebook shield.
  let grip;
  function equip(player){
   if(!shieldTemplate)return null;
   const shield=shieldTemplate.clone(true);
   shield.visible=true;shield.name='Ceremonial shield';
   if(!grip){
    const depth=shieldSize.z/2+.18;
    const path=[[-.21,0],[-.18,-depth],[.18,-depth],[.21,0]];
    grip=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(
     path.map(([x,z])=>new T.Vector3(x,shieldSize.y/2,z))
    ),16,.029,8,false),new T.MeshStandardMaterial({color:0x75451e,roughness:.85}));
    grip.name='Shield grip';
   }
   shield.add(grip.clone());
   player.body.parent?.add(shield);
   const bones={};
   player.body.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig:?/,'')]=o;});
   const arms=['LeftArm','LeftForeArm','RightArm','RightForeArm']
    .map(name=>bones[name]).filter(Boolean).map(bone=>[bone,new T.Quaternion()]);
   return {shield,bones,arms,posed:false,raised:0,hold:0,aim:0};
  }
  function restore(g){
   if(!g?.posed)return;
   for(const [bone,q] of g.arms)bone.quaternion.copy(q);
   g.posed=false;
  }
  function clearShields(){
   for(const m of members){restore(m.guard);m.guard?.shield.removeFromParent();}
  }
  function guardStep(m,p,dt,aimed){
   const g=m.guard;
   if(!g)return false;
   g.aim=aimed===m.target?Math.min(3,g.aim+dt):0;
   if(g.aim>=3-1e-9&&p.phase===null&&!p.vaultSpeed&&p.height>1){
    // Keep the plate up long enough for a throw already in flight.
    g.hold=.28+Math.min(1.65,m.distance/19);
   }else g.hold=Math.max(0,g.hold-dt);
   g.raised=clamp(g.raised+(g.hold?dt/.32:-dt/.27));
   m.target.blocking=g.raised>=.9;
   return g.raised>0;
  }
  const parent=new T.Quaternion(),turn=new T.Quaternion(),direction=new T.Vector3(),axis=new T.Vector3();
  const wrist=new T.Vector3(),elbow=new T.Vector3();
  function carry(body,g,low=false){
   if(!g)return;
   const u=smooth(g.raised),{shield,bones}=g;
   for(const [bone,q] of g.arms)q.copy(bone.quaternion);
   g.posed=true;
   function point(bone,child,x,y,z,weight){
    if(!bone||!child)return;
    bone.parent.getWorldQuaternion(parent).invert();
    direction.set(x,y,z).normalize().applyQuaternion(body.quaternion).applyQuaternion(parent);
    axis.copy(child.position).normalize().applyQuaternion(bone.quaternion);
    turn.setFromUnitVectors(axis,direction).multiply(bone.quaternion);
    bone.quaternion.slerp(turn,weight);
   }
   // Keep the plate on the left forearm. Bring the free hand across to
   // steady the back as the runner lifts it into the line of the throw.
   point(bones.LeftArm,bones.LeftForeArm,.58-.5*u,-.81+.55*u,.18+.72*u,low?.35:1);
   point(bones.LeftForeArm,bones.LeftHand,.1-.95*u,-.45+.75*u,.82-.35*u,low?.35:1);
   point(bones.RightArm,bones.RightForeArm,-.12,-.38,.91,u);
   point(bones.RightForeArm,bones.RightHand,.8,.35,.49,u);
   const scale=body.scale.x;
   shield.scale.setScalar(scale);
   shield.rotation.set(low?-Math.PI/2:0,body.rotation.y+1.2*(1-u),0,'YXZ');
   if(bones.LeftHand&&bones.LeftForeArm){
    bones.LeftHand.getWorldPosition(wrist);
    bones.LeftForeArm.getWorldPosition(elbow);
    shield.position.copy(wrist).lerp(elbow,.25);
    shield.parent?.worldToLocal(shield.position);
   }else{
    shield.position.set(.42*(1-u),.76+.39*u,.42).multiplyScalar(scale).applyQuaternion(body.quaternion).add(body.position);
   }
   // Give the knuckles clearance and centre the plate across the torso.
   shield.translateX(-.13*u*scale);
   shield.translateZ((.125+.075*u+shieldSize.z/2)*scale);
   shield.translateY(-shieldSize.y*.5*scale);
  }
  // Sweep the stick against the front face before testing the runner behind it.
  function barrier(a,b){
   let hit=null;
   for(const m of members){
    if(!m.target.blocking||m.target.broken)continue;
    const shield=m.guard.shield,c=shield.position,nx=Math.sin(shield.rotation.y),nz=Math.cos(shield.rotation.y);
    const travel=(a.x-b.x)*nx+(a.z-b.z)*nz;
    if(travel<=0)continue;
    const t=((a.x-c.x)*nx+(a.z-c.z)*nz-.18-shieldSize.z/2)/travel;
    if(t<0||t>1||hit&&t>=hit.t)continue;
    const point={x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),z:a.z+t*(b.z-a.z)};
    if(Math.abs((point.x-c.x)*nz-(point.z-c.z)*nx)>shieldSize.x/2+.18)continue;
    if(point.y>=c.y-.18&&point.y<=c.y+shieldSize.y+.18)hit={point,t,shield:true};
   }
   return hit;
  }
  function nextCrossing(){
   return crossings.splice(Math.floor(random()*crossings.length),1)[0];
  }
  function makeRunner(i,count){
   const attempt=(lead+i*order)%3+3*Math.floor(random()*256);
   const roof=i%2===0?leadRoof:!leadRoof;
   const route={group:count>1,roof,cut:random()<.5?26+random()*3:5+random()*10,
    side:random()<.5?-1:1,mirror:random()<.5?-1:1,
    takeoff:random()*2.3-1.15,landing:random()*2.3-1.15,
    startX:count===1?random()*2-1:(i-(count-1)/2)*(count===2?2.55:1.55)*(order===1?1:-1),
    beat:random()*Math.PI*2,tempo:.76+random()*.65};
   // A fast vault can save several seconds over crawling. Budget the
   // open stretches for this route so each successive chase gets faster.
   let fixed=0,running=0;
   for(let z=.7;z<finish;z+=.25){
    const p=pose(z+.125,attempt,route);
    if(p.vaultSpeed||p.height<1)fixed+=.25/velocity(z,p,1,route);
    else running+=.25/velocity(z,p,1,route);
   }
   const duration=[14.9,12.9,11.35][wave-1]+i*.48+(random()-.5)*.5;
   const player=pool.get(i);
   return {player,guard:equip(player),target:{bounds:new T.Box3(),broken:false},attempt,route,
    pace:running/(duration-fixed),rate:(.92+(wave-1)*.11)*(1+i*.047),
    delay:i*(1.08+random()*.18),d:finish,fallAge:0,distance:finish};
  }
  function velocity(z,p,speed,route){
   if(p.vaultSpeed)return p.vaultSpeed;
   const rhythm=1+.22*Math.sin(z*route.tempo+route.beat)+.09*Math.sin(2.1*z+route.beat);
   return (p.height<1?1.55+.13*(wave-1):speed*rhythm)/Math.sqrt(1+.46*p.slope*p.slope);
  }
  function position(m,dt,runner){
   const {player,target,d,route,attempt,rate}=m,body=player.body;
   const p=pose(d,attempt,route);
   body.position.set(origin.x+p.x,origin.y+.02+p.y,origin.z+p.z);
   // Steer the last few metres towards the player, including a sidestep.
   const gap=d+runner.z;
   const homeIn=smooth((5-gap)/4);
   const openLane=1-Math.max(smooth((d-8.3)/1.2)*smooth((13.5-d)/1.2),
                             smooth((d-18.4)/1.4)*smooth((24.4-d)/1.4));
   body.position.x+=(origin.x+runner.x-body.position.x)*homeIn*openLane;
   const dx=origin.x+runner.x-body.position.x;
   m.distance=Math.hypot(dx,gap);
   const braced=m.guard?.raised>0;
   restore(m.guard);
   const face=Math.atan2(dx,Math.max(.1,gap));
   body.rotation.y=p.yaw+(face-p.yaw)*(homeIn+(1-homeIn)*smooth(m.guard?.raised||0));
   if(braced)player.play('Idle',1,false,.12);
   else player.play(p.clip,p.phase===null?p.rate*rate:0,false,.09);
   if(p.phase!==null)player.seek(p.phase);
   player.tick(dt);
   carry(body,m.guard,p.height<1);
   // The sideways vault tucks the feet and spreads the limbs. Keep the
   // target over the moving torso instead of the air below the runner.
   const tuck=p.clip===leaps[3]?smooth((p.phase-.24)/.14)*smooth((.59-p.phase)/.14):0;
   const landing=p.clip===leaps[3]?smooth((p.phase-.47)/.18):0;
   size.set(.84+.64*tuck,p.height-.87*tuck-.8*landing,p.height<1?1.42:.7);
   center.copy(body.position);center.y+=size.y/2+.68*tuck-.08*landing;
   target.bounds.setFromCenterAndSize(center,size);
  }
  function lineUp(automatic){
   state=automatic?'countdown':'waiting';age=0;
   clearShields();pool.hide();members.length=targets.length=0;
   // Only runners that escaped return for a retry.
   const count=wave*(wave+1)/2-stops;
   for(let i=0;i<count;i++){
    const m=makeRunner(i,count),p=m.player;
    members.push(m);targets.push(m.target);
    p.body.visible=true;p.body.scale.setScalar(1);p.fade(1);
    position(m,0,standing);restore(m.guard);p.play('Idle',1,false,0);p.tick(0);
    if(automatic)p.body.scale.setScalar(.12);
    carry(p.body,m.guard);
   }
  }
  function fall(m,dt){
   const {player,d,route}=m,body=player.body;
   if(!body.visible)return;
   m.fallAge+=dt;
   const roof=route.roof&&d>=9.9&&d<=12.1;
   const steps=d>13.65&&d<20.1?.8*Math.min(1,(d-13.65)/2.55,(20.1-d)/2.55):0;
   body.position.y=Math.max(origin.y+.02+(roof?1.4:steps),body.position.y-9.81*m.fallAge*dt);
   if(m.fallAge<=1.96)player.tick(dt);
   if(!m.last&&m.fallAge>1.57){
    player.fade(1-smooth((m.fallAge-1.57)/.38));
    if(m.fallAge>=1.95)body.visible=false;
   }
  }
  function update(dt,moving,runner=standing,aimed=null){
   age+=dt;
   if(state==='waiting'||state==='countdown'){
    const wait=!moving&&(state==='waiting'||age<1.5);
    for(const {player,guard} of members){
     player.body.scale.setScalar(wait&&state==='countdown' ? .12+.88*smooth(age/.36) : 1);
     if(wait){restore(guard);player.tick(dt);carry(player.body,guard);}
    }
    if(wait)return;
    state='running';age=0;
   }
   let ahead=null;
   for(const m of members){
    if(m.target.broken){fall(m,dt);continue;}
    if(state!=='running'||age<m.delay){
     restore(m.guard);m.player.tick(dt);carry(m.player.body,m.guard);continue;
    }
    const p=pose(m.d,m.attempt,m.route);
    const planted=guardStep(m,p,dt,aimed);
    let next=planted?m.d:m.d-dt*velocity(m.d,p,m.pace,m.route);
    // Keep space through the narrow weave and when a vaulter catches a crawler.
    if(ahead)next=Math.min(m.d,Math.max(next,ahead.d+1.65));
    m.d=next;ahead=m;
    position(m,dt,runner);
    if(m.distance<=1.2||m.d+runner.z<=.4){
     state='reached';age=0;
     for(const o of members)if(!o.target.broken)o.player.play('Clap');
     return {message:'Caught! Try the remaining runners again.'};
    }
   }
   if((state==='down'||state==='reached')&&age>=1.96){
    const automatic=state==='down';
    if(automatic){wave++;lead=(lead+order)%3;previous=lead;leadRoof=nextCrossing();}
    else{leadRoof=!leadRoof;}
    lineUp(automatic);
    return {restart:true,message:automatic?'Wave '+wave+' · '+wave+' mummies':'Move sideways or charge to retry.'};
   }
  }
  return {
   count:6,targets,update,barrier,exit(){
    clearShields();pool.hide();
    if(grip){grip.geometry.dispose();grip.material.dispose();grip=null;}
   },
   reset(at){
    origin=at;stops=0;wave=1;order=random()<.5?1:2;
    lead=previous<0?Math.floor(random()*3):(previous+order)%3;
    previous=lead;crossings.length=0;crossings.push(true,false,random()<.35);
    leadRoof=nextCrossing();lineUp(false);
   },
   miss(){},
   hit(target){
    const m=members.find(o=>o.target===target);
    if(!this.ready||!m||target.broken)return;
    restore(m.guard);
    if(m.guard)m.guard.shield.visible=false;
    target.blocking=false;target.broken=true;stops++;m.last=stops===6;m.player.play('falling_down',1.45,true,.08);
    const left=members.filter(o=>!o.target.broken).length;
    if(left)return left+' more in this wave!';
    age=0;state=stops===6?'won':'down';
    return state==='won'?'Six stops! You won the chase.':'Wave '+wave+' cleared!';
   },
   get wave(){return wave;},
   get complete(){return state==='won'&&age>1.65;},
   get state(){return state;},
   get ready(){return state==='running'||state==='waiting'||state==='countdown';},
   get hint(){
    if(state==='waiting')return 'Move sideways or charge to start.';
    if(state==='countdown')return 'Next wave in '+Math.ceil(1.5-age)+'…';
    if(state==='won')return 'Six stops · Chase complete';
    if(state==='reached')return 'Caught! Your stops are saved.';
    if(state==='down')return 'Wave cleared!';
    if(members.some(m=>m.target.blocking))return 'Shield up! Switch targets or aim away to lower it.';
    let nearest=Infinity,left=0;
    for(const m of members)if(!m.target.broken){left++;nearest=Math.min(nearest,m.distance);}
    return left+' approaching · nearest '+nearest.toFixed(1)+' m';
   }
  };
 }
 return {create,pose,finish};
});
