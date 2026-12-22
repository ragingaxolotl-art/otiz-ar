// Loaded only by the ranger edition's left-hand Mummy Crowd game.
import {createReturns} from './mummy-returns.mjs?v=1-fx1';
const duck='Ducking',roll='Corkscrew Evade',dive='Goalkeeper Diving Save',receive='Receive';
let library;
export async function prepare(T,loader,model){
 library??=loader.loadAsync('assets/egypt/games/mummy-reactions.glb?v=1').catch(error=>{
  library=null;throw error;
 });
 const {animations}=await library;
 const clips=new Map(),paths=new Map();
 for(const name of [duck,roll,dive,receive]){
  const clip=animations.find(a=>a.name===name);
  if(!clip)throw Error('Missing mummy animation '+name);
  const travel=clip.tracks.find(t=>t.name==='Travel.position');
  if(name===roll||name===dive){
   if(!travel)throw Error('Missing travel for '+name);
   paths.set(name,travel);
  }
  // Leave the animation library intact when playing a second round.
  clips.set(name,new T.AnimationClip(name,clip.duration,clip.tracks.filter(t=>t!==travel)));
 }
 model.animations.push(...clips.values());
 return context=>create(T,clips,paths,context);
}

function create(T,clips,paths,{C,members,random,stationary,inside,space,rest,playerShield}){
 const defense=createReturns(T,C,playerShield);
 const point=new T.Vector3(),catchSize=new T.Vector3(.44,.43,.24);
 const between=(lo,hi)=>lo+random()*(hi-lo);
 const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 let moves=[];
 function pick(list){return list.splice(Math.floor(random()*list.length),1)[0];}
 function reset(){
  defense.reset();
  // Choose different unarmed players on replay. The others retain their
  // ordinary walks, spin jumps and shields.
  const free=members.filter(m=>!m.shield);
  moves=[];
  const count=free.length-2;
  for(let i=0;i<count;i++){
   const m=pick(free),body=m.player.body;
   m.jumpIn=Infinity;
   m.reactor={delay:between(1.3,2.6)+i*1.7,cooldown:0,
    arm:body.getObjectByName('LeftArm'),fore:body.getObjectByName('LeftForeArm'),hand:body.getObjectByName('LeftHand'),
    joints:['Hips','Spine2','LeftFoot','RightFoot'].map(name=>body.getObjectByName(name)),palm:new T.Box3()};
  }
 }
 function clear(m){
  defense.cancel(m);
  m.action?.caught?.removeFromParent();
  m.action=null;
 }
 // Reserve the sampled sweep as well as the landing point. Other walkers
 // steer around the occupied part of the floor while the dodge plays.
 function pathFor(m,name,yaw){
  const track=paths.get(name);
  if(!track)return {};
  const path=track.createInterpolant(),s=Math.sin(yaw),c=Math.cos(yaw),reserve=[];
  for(let i=1;i<=8;i++){
   const [x,,z]=path.evaluate(clips.get(name).duration*i/8);
   const u=m.x+c*x+s*z,v=m.z+c*z-s*x;
   if(!inside(u,v,m)||space(u,v,m)<1.32)return null;
   reserve.push({x:u,z:v});
  }
  return {path,reserve,s,c};
 }
 function begin(m,name,yaw,rate,route={},elapsed=0){
  const duration=clips.get(name).duration;
  m.action={...route,name,duration,rate,elapsed,x:m.x,z:m.z,yaw,startYaw:m.yaw,turn:0};
  m.speed=0;m.blocked=0;
  m.pose.restore();
  m.player.play(name,rate,true,name===receive?.085:.18);
  if(elapsed)m.player.seek(elapsed/duration);
 }
 function dodge(m,practice){
  const facing=Math.atan2(practice.x-m.x,practice.z-m.z);
  if(!stationary){
   if(!moves.length)moves=[duck,roll,dive];
   const name=pick(moves);
   if(name!==duck){
    // Rotate the travel vector across the range. Try a shallower angle
    // when the full side step would intersect scenery or another mummy.
    for(const turn of [.57,.18,.94]){
     const yaw=facing+turn,route=pathFor(m,name,yaw);
     if(route){begin(m,name,yaw,between(1.04,1.23),route);return;}
    }
   }
  }
  begin(m,duck,facing,between(.96,1.18));
 }
 // Receive is a one-handed snatch, with the hand reaching out at 0.58 s.
 // Predict only to schedule the gesture. The actual stick still has to
 // intersect the moving hand before it hits the mummy or another object.
 function thrown(shot){
  if(defense.busy)return;
  const {velocity:v,origin:o}=shot,speed=Math.hypot(v.x,v.z);
  let nearest=Infinity,chosen;
  for(const m of members){
   if(!m.reactor||m.state!=='live'||m.action||m.reactor.cooldown>0)continue;
   const p=m.player.body.position,dx=p.x-o.x,dz=p.z-o.z;
   const time=((dx*v.x+dz*v.z)/speed-.87)/speed;
   if(time<.11||time>1.18||time>=nearest||Math.abs(dx*v.z-dz*v.x)/speed>.39)continue;
   const height=C.position(shot,time).y-p.y;
   if(height<.34||height>1.08)continue;
   const yaw=Math.atan2(-v.x,-v.z);
   if(Math.abs(angle(m.yaw,yaw))>1.35)continue;
   nearest=time;chosen=m;
  }
  if(!chosen||random()>=.46)return;
  const elapsed=Math.max(0,.58-1.6*nearest);
  begin(chosen,receive,Math.atan2(-v.x,-v.z),(.58-elapsed)/nearest,{},elapsed);
  chosen.reactor.cooldown=5;
 }
 function step(m,dt,practice,origin){
  const r=m.reactor;
  if(!r)return false;
  r.cooldown=Math.max(0,r.cooldown-dt);
  if(!m.action){
   r.delay-=dt;
   if(r.delay>0)return false;
   let active=0;
   for(const other of members)if(other.action&&++active===2)return false;
   dodge(m,practice);
  }
  const a=m.action,body=m.player.body;
  const elapsed=a.caught?dt*Math.min(1,.64/a.rate):dt;
  a.turn+=dt;a.elapsed=Math.min(a.duration,a.elapsed+elapsed*a.rate);
  const u=Math.min(1,a.turn/(a.name===receive?.13:.29));
  m.yaw=a.startYaw+angle(a.startYaw,a.yaw)*u*u*(3-2*u);
  if(a.path){
   const [x,,z]=a.path.evaluate(a.elapsed);
   m.x=a.x+a.c*x+a.s*z;m.z=a.z+a.c*z-a.s*x;
  }
  body.rotation.y=m.yaw;
  body.position.set(origin.x+m.x,origin.y+.012,origin.z+m.z);
  m.player.tick(elapsed);
  if(a.name===receive){
   a.origin=origin;a.practice=practice;
   if(a.wind!==undefined)defense.arm(m,dt);
   if(a.caught)grip(m);
  }
  if(a.elapsed>=a.duration){
   clear(m);r.delay=between(3.1,6.8);rest(m);
  }
  return true;
 }
 function grip(m){
  // Let the wrist turn while keeping the long side of the stick visible.
  const stick=m.action.caught,hand=m.reactor.hand;
  hand.getWorldQuaternion(stick.quaternion).invert().multiply(m.player.body.quaternion);
  stick.rotateZ(-.98);
 }
 function bounds(m){
  const r=m.reactor,a=m.action;
  if(!a)return;
  // A prone or airborne mummy has no standing target at its old feet.
  const box=m.boxes[1].bounds.makeEmpty();
  for(const joint of r.joints)box.expandByPoint(point.setFromMatrixPosition(joint.matrixWorld));
  box.expandByScalar(.145);
  if(a.name===receive)r.palm.setFromCenterAndSize(point.set(.09,0,0).applyMatrix4(r.hand.matrixWorld),catchSize);
 }
 function barrier(from,to,hit){
  if(defense.busy)return hit;
  for(const m of members){
   const a=m.action;
   if(a?.name!==receive||a.caught||a.elapsed<.42||a.elapsed>.72)continue;
   const {palm,hand}=m.reactor,t=C.segmentBox(from,to,palm);
   if(t===null||hit&&hit.t<=t)continue;
   hit={t,point:{x:from.x+t*(to.x-from.x),y:from.y+t*(to.y-from.y),z:from.z+t*(to.z-from.z)},
    catchStick(object){
     // Reparent this throw only. The next practice stick is already ready.
     a.caught=object;object.name='Caught throwing stick';hand.add(object);
     object.position.set(.09,0,0);
     grip(m);defense.start(m,a.origin,a.practice);
    }};
  }
  return hit;
 }
 return {reset,clear,thrown,step,bounds,barrier,defense};
}
