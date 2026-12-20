/* World-space contacts on the complete Adventurer rig, without mesh changes. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./burial-motion-library.js'):root.BurialMotionLibrary);if(typeof module==='object'&&module.exports)module.exports=api;else root.BurialCharacterAction=api;})(typeof window==='object'?window:globalThis,function(Motion){'use strict';
 function create({THREE:T,actorData:data}){
  const {actor,model}=data,find=data.bone,sides=['Left','Right'],v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),rest=data.bindPose||[];
  if(!rest.length)model.traverse(o=>rest.push({o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}));
  function reset(){for(const r of rest){r.o.position.copy(r.p);r.o.quaternion.copy(r.q);r.o.scale.copy(r.s);}}
  actor.position.set(0,0,0);actor.quaternion.identity();reset();actor.updateMatrixWorld(true);const base=new Map();model.traverse(o=>base.set(o,{p:o.getWorldPosition(v()),q:o.getWorldQuaternion(new T.Quaternion())}));
  const motion=Motion.create({THREE:T,model,clips:data.animations,rest}),hip=find('Hips'),hipRest=rest.find(r=>r.o===hip);let previousClip=null,transition=null,transitionStart=0,lastClock=0;
  function worldRotation(b,q){b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));b.updateWorldMatrix(false,true);}
  function rotate(b,from,to){const q=b.getWorldQuaternion(new T.Quaternion());q.premultiply(new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()));worldRotation(b,q);}
  function solve(a,b,c,target,pole){
   const p=a.getWorldPosition(v()),mid=b.getWorldPosition(v()),end=c.getWorldPosition(v()),l1=p.distanceTo(mid),l2=mid.distanceTo(end),axis=target.clone().sub(p),d=Math.max(Math.abs(l1-l2)+.0002,Math.min(axis.length(),l1+l2-.0002));if(axis.lengthSq()<1e-12)axis.copy(end).sub(p);axis.normalize();const bend=pole.clone().addScaledVector(axis,-pole.dot(axis));if(bend.lengthSq()<1e-8)bend.copy(mid).sub(p).addScaledVector(axis,-mid.clone().sub(p).dot(axis));if(bend.lengthSq()<1e-8)bend.crossVectors(axis,Math.abs(axis.x)<.9?v(1,0,0):v(0,0,1));bend.normalize();const along=(l1*l1-l2*l2+d*d)/(2*d),knee=p.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));rotate(a,mid.sub(p),knee.sub(p));const next=b.getWorldPosition(v());rotate(b,c.getWorldPosition(v()).sub(next),target.clone().sub(next));return c.getWorldPosition(v()).distanceTo(target);
  }
  function hand(side,target,mode='pull',weight=1){
   const chain=[find(side+'Arm'),find(side+'ForeArm'),find(side+'Hand')],before=chain.map(b=>b.quaternion.clone());
   const sign=side==='Left'?1:-1,b=find(side+'Hand'),matrix=mode==='lift'?new T.Matrix4().set(0,0,sign,0,0,-1,0,0,sign,0,0,0,0,0,0,1):new T.Matrix4().set(0,0,-sign,0,sign,0,0,0,0,-1,0,0,0,0,0,1),turn=new T.Quaternion().setFromRotationMatrix(matrix),q=actor.quaternion.clone().multiply(turn).multiply(base.get(b).q),offset=v(sign*(mode==='lift'?.115:.055),mode==='lift'?-.006:-.014,mode==='lift'?.025:0).applyQuaternion(turn).applyQuaternion(actor.quaternion),pole=v(sign*.55,-.3,-.3).applyQuaternion(actor.quaternion),error=solve(find(side+'Arm'),find(side+'ForeArm'),b,target.clone().sub(offset),pole);worldRotation(b,q);chain.forEach((bone,i)=>bone.quaternion.slerpQuaternions(before[i],bone.quaternion.clone(),Math.max(0,Math.min(1,weight))));actor.updateMatrixWorld(true);return error;
  }
  const planted=new Map();motion.sample('Idle_11',0);actor.updateMatrixWorld(true);for(const side of sides){const foot=find(side+'Foot');planted.set(side,{p:foot.getWorldPosition(v()),q:foot.getWorldQuaternion(new T.Quaternion())});}reset();
  function pose({position,yaw=0,lookUp=0,lookSide=0,lean=0,crouch=0,walkDistance=0,travelDirection=null,curl=.28,clip='Idle_11',clipTime=0,clipWeight=1,loop=false,normalizeHeading=false,contactPlane=null,plantFeet=false,footOrigin=position,clock=lastClock+.05}){
   if(clip!==previousClip){transition=rest.map(r=>({p:r.o.position.clone(),q:r.o.quaternion.clone(),s:r.o.scale.clone()}));transitionStart=clock;previousClip=clip;}
   motion.sample(clip,clipTime,{weight:clipWeight,loop,idleTime:clock});lastClock=clock;actor.position.copy(position);actor.rotation.set(0,yaw,0);hip.position.x=hipRest.p.x;hip.position.z=hipRest.p.z;hip.position.y-=crouch;if(normalizeHeading){actor.updateMatrixWorld(true);const world=hip.getWorldQuaternion(new T.Quaternion()),delta=actor.quaternion.clone().invert().multiply(world).multiply(base.get(hip).q.clone().invert()),forward=v(0,0,1).applyQuaternion(delta),turn=Math.atan2(forward.x,forward.z);world.premultiply(new T.Quaternion().setFromAxisAngle(v(0,1,0),-turn));worldRotation(hip,world);}
   for(const name of ['Spine','Spine1','Spine2']){const b=find(name);if(b)b.quaternion.multiply(new T.Quaternion().setFromAxisAngle(v(1,0,0),lean/3));}
   if(transition){const u=Math.min(1,Math.max(0,(clock-transitionStart)/.24)),alpha=u*u*(3-2*u);rest.forEach((r,i)=>{r.o.position.lerpVectors(transition[i].p,r.o.position,alpha);r.o.quaternion.slerpQuaternions(transition[i].q,r.o.quaternion.clone(),alpha);r.o.scale.lerpVectors(transition[i].s,r.o.scale,alpha);});if(u===1)transition=null;}
   model.traverse(o=>{const m=o.name.startsWith('Adventurer_')&&o.name.match(/_(Little|Ring|Middle|Index|Thumb)_([123])$/);if(m){const sign=o.name.includes('_Left_')?1:-1;o.quaternion.multiply(new T.Quaternion().setFromAxisAngle(v(0,0,-sign),curl*[1,1.15,.75][Number(m[2])-1]*(m[1]==='Thumb'?.55:1)));}});actor.updateMatrixWorld(true);
   // Retain the authored stride, pelvis sway and free arm. Normalize only
   // horizontal root travel and the lowest supporting ankle's ground height.
   if(plantFeet){hip.position.y=hipRest.p.y-crouch;actor.updateMatrixWorld(true);for(const side of sides){const anchor=planted.get(side),target=anchor.p.clone().applyQuaternion(actor.quaternion).add(footOrigin),pole=v(0,0,1).applyQuaternion(actor.quaternion);solve(find(side+'UpLeg'),find(side+'Leg'),find(side+'Foot'),target,pole);worldRotation(find(side+'Foot'),actor.quaternion.clone().multiply(anchor.q));}actor.updateMatrixWorld(true);}
   else{const lowest=Math.min(...sides.map(s=>find(s+'Foot').getWorldPosition(v()).y)),reference=Math.min(...sides.map(s=>base.get(find(s+'Foot')).p.y));hip.position.y+=position.y+reference-lowest;actor.updateMatrixWorld(true);}
   if(contactPlane){for(const side of sides){const upper=find(side+'UpLeg'),lower=find(side+'Leg'),foot=find(side+'Foot'),toe=find(side+'ToeBase'),at=foot.getWorldPosition(v()),toeAt=toe.getWorldPosition(v()),intrusion=Math.max(at.clone().sub(contactPlane.point).dot(contactPlane.normal),toeAt.clone().sub(contactPlane.point).dot(contactPlane.normal))+.10;if(intrusion>0){const orientation=foot.getWorldQuaternion(new T.Quaternion()),pole=lower.getWorldPosition(v()).sub(upper.getWorldPosition(v()));solve(upper,lower,foot,at.addScaledVector(contactPlane.normal,-intrusion),pole);worldRotation(foot,orientation);}}actor.updateMatrixWorld(true);}
   if(lookUp||lookSide){
    // Apply a fresh world-space offset to the sampled idle pose each frame.
    const right=v(1,0,0).applyQuaternion(actor.quaternion);
    for(const [joint,weight] of [['Spine2',.18],['Neck',.36],['Head',.46]]){
     const b=find(joint);
     if(!b)continue;
     const turn=new T.Quaternion().setFromAxisAngle(v(0,1,0),lookSide*weight);
     turn.multiply(new T.Quaternion().setFromAxisAngle(right,-lookUp*weight));
     worldRotation(b,turn.multiply(b.getWorldQuaternion(new T.Quaternion())));
    }
   }
   actor.visible=true;
  }
  return{pose,hand,actor,model,motion,get usedClips(){return motion.usedClips;},restore(){actor.visible=false;previousClip=null;transition=null;reset();}};
 }
 return{create};
});
