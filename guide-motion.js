/* Layer small, timed gestures over the guide's own animation. All targets are
   relative to the character's shoulders so the same pose fits all four rigs. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./ranger-config.js'):root.RangerConfig,node?require('./ranger-clips.js'):root.RangerClips);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GuideMotion=api;
})(globalThis,function(config,clips){
 'use strict';
 const smooth=t=>(t=Math.max(0,Math.min(t,1)),t*t*(3-2*t));
 const ease=(t,start,up,hold,down)=>smooth((t-start)/up)*smooth((start+up+hold+down-t)/down);
 const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
 // +Z is forward. Each host watches their own station when they spawn.
 const stations={entrance:Math.PI,left:-2.05,senet:1.4,chariot:-1.18,right:-2.68};
 function wristwatch(T,bones){
  const strap=new T.Mesh(new T.CylinderGeometry(.05,.053,.056,16),new T.MeshStandardMaterial({color:0x482918}));
  strap.name='Leather watch strap';
  strap.position.copy(bones.LeftHand.position).multiplyScalar(.85);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const c=canvas.getContext('2d');
  c.translate(48,48);c.fillStyle='#e4b44e';c.fillRect(-48,-48,96,96);
  c.fillStyle='#172b2c';c.beginPath();c.arc(0,0,39,0,Math.PI*2);c.fill();
  c.fillStyle='#fff2ca';
  for(let i=0;i<12;i++){c.fillRect(-2,-36,4,7);c.rotate(Math.PI/6);}
  c.strokeStyle='#fff2ca';c.lineWidth=6;c.lineCap='round';
  c.beginPath();c.moveTo(-14,-10);c.lineTo(0,0);c.lineTo(16,-19);c.stroke();
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.CircleGeometry(.046,20),new T.MeshBasicMaterial({map}));
  face.name='Watch dial';face.position.z=.054;strap.add(face);
  bones.LeftForeArm.add(strap);
  return strap;
 }
 function create(T,model,role,random=Math.random){
  const body=model.scene,mixer=new T.AnimationMixer(body),bones={},actions={};
  body.traverse(n=>{if(n.isBone)bones[n.name.replace(/^mixamorig:?/,'')]=n;});
  for(const clip of model.animations)actions[clip.name]=mixer.clipAction(clip);
  const build=clips.bind(T,bones);
  const rest=Object.fromEntries(Object.entries(bones).map(([n,b])=>[n,b.quaternion.clone()]));
  const fingerNames=Object.keys(bones).filter(n=>/Hand.+[123]$/.test(n));
  let current=null,time=0,watch=0,point=0,wave=0,explain=0;
  let greeting=-1,glance=0,nod=0,turn=0,pivot=null;
  let phase='',sequence=null,step=null,age=0,loading=false,dead=false,serial=0,custom=false,failed='';
  let scanAt=.35+random()*.65,scanSide=random()<.5?-1:1;
  const offset=random()*6.28,rate=.9+random()*.22;
  body.rotation.y=stations[role]??0;
  const strap=wristwatch(T,bones);
  const neutral=['Hips','Spine','Spine1','Spine2','LeftShoulder','RightShoulder','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftToeBase','RightToeBase'];
  const hipsRest=bones.Hips.position.clone(),hipPose=hipsRest.clone();
  const adjusted=[...neutral,'Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand',
   ...fingerNames]
   .map(name=>bones[name]).filter(Boolean).map(bone=>({bone,original:bone.quaternion.clone()}));
  const v=()=>new T.Vector3(), q=()=>new T.Quaternion();
  const up=v().set(0,1,0),across=v().set(1,0,0),front=v().set(0,0,1);
  const facing=q(),parent=q(),rotation=q(),base=q(),local=q();
  const a=v(),b=v(),direction=v(),pole=v(),center=v(),shoulder=v(),target=v(),elbow=v(),line=v();
  function play(action,snap=false){
   if(action===current&&!snap)return;
   action.reset().setEffectiveWeight(1).setEffectiveTimeScale(action===actions.Idle?rate:1).setLoop(T.LoopRepeat,Infinity);
   if(current&&action!==current){
    if(snap)mixer.stopAllAction();else action.crossFadeFrom(current,.27,false);
   }
   current=action.play();
  }
  function select(next,snap=false){
   const stamp=++serial;
   step=next;age=0;failed='';loading=false;
   const info=config.byId.get(step.id);
   if(!info.pack){play(actions.Idle,snap);return;}
   if(actions[info.id]){play(actions[info.id],snap);return;}
   loading=true;
   clips.load(info).then(data=>{
    if(dead||serial!==stamp)return;
    actions[info.id]=mixer.clipAction(build(info,data));
    play(actions[info.id],snap);age=0;loading=false;
   }).catch(error=>{
    if(dead||serial!==stamp)return;
    failed=error.message;loading=false;play(actions.Idle);
    console.warn('Ranger motion unavailable',error);
   });
  }
  function run(slot,override=null){
   custom=!!override;phase=slot;
   sequence=override||config.sequence(role,slot);
   if(override){natural=config.byId.get(sequence.steps[0].id).pack?0:1;greeting=-1;time=watch=point=wave=explain=glance=nod=turn=0;scanAt=.55;}
   select(config.next(sequence,-1,random),custom);
  }
  // Restore the exact animation pose before advancing the mixer. Repeated
  // scans never accumulate rotations, even on a bone with a constant track.
  function sample(dt){
   for(const {bone,original} of adjusted)bone.quaternion.copy(original);
   bones.Hips.position.copy(hipPose);mixer.update(dt);hipPose.copy(bones.Hips.position);
   for(const {bone,original} of adjusted)original.copy(bone.quaternion);
  }
  function tilt(bone,x,y,z){
   bone.parent.getWorldQuaternion(parent).invert().multiply(facing);
   rotation.setFromAxisAngle(up,y).multiply(local.setFromAxisAngle(across,x)).multiply(local.setFromAxisAngle(front,z));
   bone.quaternion.premultiply(rotation.premultiply(parent).multiply(parent.invert()));
  }
  function aim(bone,child,dir,weight){
   bone.parent.getWorldQuaternion(parent).invert();
   b.copy(dir).normalize().applyQuaternion(parent);
   a.copy(child.position).normalize().applyQuaternion(bone.quaternion);
   base.setFromUnitVectors(a,b).multiply(bone.quaternion);
   bone.quaternion.slerp(base,weight);
  }
  function arm(side,weight,x,y,z,fx,fy,fz){
   const upper=bones[side+'Arm'],fore=bones[side+'ForeArm'],hand=bones[side+'Hand'];
   upper.getWorldPosition(shoulder);
   target.set(x,y,z).applyQuaternion(facing).add(center);
   const upperLength=fore.position.length(),lowerLength=hand.position.length();
   line.subVectors(target,shoulder);
   const d=Math.min(upperLength+lowerLength-.002,Math.max(.025,line.length()));
   line.normalize();target.copy(shoulder).addScaledVector(line,d);
   const mid=(upperLength**2-lowerLength**2+d*d)/(2*d);
   const bend=Math.sqrt(Math.max(0,upperLength**2-mid*mid));
   if(side==='Left')pole.set(1.25,-.60,-.45);
   else pole.set(-.78,-1,-.38);
   pole.applyQuaternion(facing);
   pole.addScaledVector(line,-pole.dot(line)).normalize();
   elbow.copy(shoulder).addScaledVector(line,mid).addScaledVector(pole,bend);
   aim(upper,fore,direction.subVectors(elbow,shoulder),weight);
   aim(fore,hand,direction.subVectors(target,elbow),weight);
   aim(hand,bones[side+'HandMiddle1'],direction.set(fx,fy,fz).applyQuaternion(facing),weight);
  }
  function face(yaw){
   const from=body.rotation.y,delta=angle(yaw-from);
   if(Math.abs(delta)<.06){pivot=null;return 0;}
   const duration=.32+.86*Math.abs(delta)/Math.PI;
   pivot={from,delta,duration,age:0,pairs:Math.abs(delta)>1.7?2:1};
   return duration;
  }
  // Follow the alternating plant and lift of the walking turn. Solve the
  // knees on each rig so the planted boot stays behind as the hips rotate.
  const ankle=q(),footTurn=q(),hip=v();
  function plant(side,relative,lift){
   const thigh=bones[side+'UpLeg'],calf=bones[side+'Leg'],foot=bones[side+'Foot'];
   footTurn.setFromAxisAngle(up,relative);
   foot.getWorldQuaternion(ankle).premultiply(footTurn);
   foot.getWorldPosition(target).sub(body.position).applyQuaternion(footTurn).add(body.position);
   target.y+=lift;
   thigh.getWorldPosition(hip);
   const u=calf.position.length(),l=foot.position.length();
   line.subVectors(target,hip);
   const d=Math.min(u+l-.0001,Math.max(.05,line.length()));
   line.normalize();
   const mid=(u*u-l*l+d*d)/(2*d);
   pole.set(side==='Left'?.12:-.12,0,1).applyQuaternion(facing);
   pole.addScaledVector(line,-pole.dot(line)).normalize();
   elbow.copy(hip).addScaledVector(line,mid).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-mid*mid)));
   const weight=smooth((Math.abs(relative)+lift*5)*5);
   aim(thigh,calf,direction.subVectors(elbow,hip),weight);
   aim(calf,foot,direction.subVectors(target,elbow),weight);
   calf.getWorldQuaternion(parent).invert().multiply(ankle);
   foot.quaternion.slerp(parent,weight);
  }
  function stepAround(dt){
   if(!pivot)return 0;
   const p=pivot,t=Math.min(1,(p.age+=dt)/p.duration);
   const fraction=smooth(t);
   body.rotation.y=p.from+p.delta*fraction;
   body.getWorldQuaternion(facing);
   const stride=Math.min(p.pairs-1,Math.floor(t*p.pairs));
   for(const side of ['Left','Right']){
    const first=(side==='Left')===(p.delta>0);
    const swing=smooth((t*p.pairs-stride)*2-(first?0:1));
    const fractionFoot=(stride+swing)/p.pairs;
    plant(side,(fractionFoot-fraction)*p.delta,.085*Math.min(1,Math.abs(p.delta)*1.6)*Math.sin(Math.PI*swing));
   }
   if(t===1)pivot=null;
   return Math.max(-.65,Math.min(.65,p.delta*(1-fraction)));
  }
  function idle(){
   run('idle');scanAt=.55;greeting=-1;
  }
  function welcome(){
   run('welcome');greeting=sequence.steps.length;
  }
  function gesture(key,slot=key==='Ready'?'celebrate':'talk'){
   greeting=-1;
   if(phase!==slot||custom)run(slot);
  }
  const sides=['Left','Right'],down=v();
  // Keep a neutral wrist relative to its own forearm, even when a source
  // uses different finger axes. Limit flexion without freezing the fingers.
  const axes={},fist={},axis=v(),from=v(),towards=v(),roll=q();
  for(const side of sides){
   const name=side+'Hand',sign=side==='Left'?1:-1;
   // Thumb and fingers do not point the same way on the four bind poses.
   const spread=bones[name+'Index1'].position.clone().sub(bones[name+'Pinky1'].position);
   const tip=bones[name+'Middle1'].position.clone().normalize();
   spread.addScaledVector(tip,-tip.dot(spread)).normalize();
   axes[side]=spread;
   for(const finger of ['Index','Middle','Ring','Pinky']){
    const basis=q();
    for(let n=1;n<=3;n++){
     const id=name+finger+n;
     const localAxis=spread.clone().applyQuaternion(q().copy(basis).invert());
     const amount=[0,.18,.38,.22][n]*(finger==='Index'?.66:finger==='Pinky'?1.15:1);
     fist[id]=rest[id].clone().premultiply(q().setFromAxisAngle(localAxis,-sign*amount));
     basis.multiply(rest[id]);
    }
   }
  }
  function hands(info){
   for(const side of sides){
    const name=side+'Hand',hand=bones[name],fore=bones[side+'ForeArm'];
    const deviation=rest[name].angleTo(hand.quaternion);
    const limit=info.pack?.45:.26;
    if(deviation>limit)hand.quaternion.slerp(rest[name],1-limit/deviation);
    if(natural>.003){
     // Turn the forearm around its length, retaining a straight wrist. At
     // rest the thumbs face forward, and the palms face the trouser seams.
     const sign=side==='Left'?1:-1;
     axis.copy(hand.position).normalize();
     from.copy(axes[side]).applyQuaternion(hand.quaternion);
     from.addScaledVector(axis,-axis.dot(from)).normalize();
     towards.set(-sign*.15,0,1);
     if(side==='Right'){
      towards.lerp(a.set(1,.12,0),wave).lerp(a.set(-1,0,0),explain);
     }else{
      towards.lerp(a.set(0,0,-1),watch).lerp(a.set(.1,.95,.1),point);
      towards.y+=Math.sin(watch*Math.PI);
     }
     towards.applyQuaternion(facing).applyQuaternion(fore.getWorldQuaternion(parent).invert());
     towards.addScaledVector(axis,-axis.dot(towards)).normalize();
     const twist=Math.atan2(axis.dot(a.crossVectors(from,towards)),from.dot(towards));
     fore.quaternion.multiply(roll.setFromAxisAngle(axis,twist*natural));
    }
   }
   for(const name of fingerNames){
    const bone=bones[name];
    if(info.hand){
     const delta=bone.quaternion.angleTo(rest[name]);
     if(delta>.8)bone.quaternion.slerp(rest[name],1-.8/delta);
    }else{
     const open=name.startsWith('Right')?wave+explain:point;
     bone.quaternion.copy(rest[name]);
     if(fist[name])bone.quaternion.slerp(fist[name],.33+natural*(.67-.61*open));
    }
   }
  }
  function relax(weight,sway){
   if(weight<.001)return;
   for(const side of sides){
    const sign=side==='Left'?1:-1,upper=bones[side+'Arm'],fore=bones[side+'ForeArm'];
    aim(upper,fore,down.set(sign*.34,-1,-.08+sway*.05).applyQuaternion(facing),weight);
    aim(fore,bones[side+'Hand'],down.set(sign*.11,-1,.18+sway*.055).applyQuaternion(facing),weight);
    bones[side+'Hand'].quaternion.slerp(rest[side+'Hand'],weight);
   }
  }
  let natural=1;
  function update(dt,camera,talking=false){
   time+=dt;
   if(!loading){
    age+=dt;
    if(age>=step.seconds){
     if(greeting>0&&--greeting===0)idle();
     else{
      const over=age-step.seconds;
      const next=config.next(sequence,step.index,random);
      if(next.id===step.id&&next.seconds<config.byId.get(next.id).duration)current.time=0;
      select(next);age=over;
     }
    }
   }
   sample(dt);
   const info=config.byId.get(step.id);
   const builtin=!info.pack||loading||failed;
   const follow=1-Math.exp(-dt*9);
   natural+=((builtin||info.hand?1:0)-natural)*follow;
   bones.Hips.position.lerp(hipsRest,natural*.95);
   for(const name of neutral)bones[name].quaternion.slerp(rest[name],natural*.94);
   const look=stepAround(dt),active=phase==='idle'&&!pivot;
   if(time>scanAt+2.6){scanAt=time+1+random()*2.2;scanSide*=-1;}
   const scan=active?scanSide*ease(time,scanAt,.65,.83,.93):0;
   const t=age%info.duration;
   const pulse=Math.sin(time*1.78+offset),sway=Math.sin(time*1.03+offset);
   const factor=id=>step.id===id?1:0;
   watch+=(factor('watch')*ease(t,.18,.7,1.9,.86)-watch)*follow;
   point+=(factor('point')*ease(t,.46,.74,2.4,.85)-point)*follow;
   wave+=(factor('welcome')*ease(t,.16,.55,1.82,.75)-wave)*follow;
   explain+=(factor('explain')*ease(t,.22,.83,1.35,1.06)-explain)*follow;
   const distance=Math.max(.25,Math.hypot(camera.position.x-body.position.x,camera.position.z-body.position.z));
   const vertical=talking?Math.max(-.12,Math.min(.18,Math.atan2(body.position.y+1.63-camera.position.y,distance))):0;
   const weight=(1-watch-point)*natural;
   glance+=((look+.47*scan+.066*sway+factor('scan')*.24*Math.sin(t))*weight+.61*point-.05*watch-glance)*follow;
   nod+=((vertical+.033*pulse+.06*Math.abs(scan)+factor('nod')*.16*(1-Math.cos(4*t)))*weight+.26*point+.65*watch-nod)*follow;
   turn+=((.10*scan+.018*sway+.34*look)*weight+.23*point-turn)*follow;
   body.getWorldQuaternion(facing);
   // Neutral neck and relaxed elbows are shared by the built-in gestures.
   // Imported clips keep their original head motion.
   bones.Neck.quaternion.slerp(rest.Neck,natural);
   bones.Head.quaternion.slerp(rest.Head,natural);
   tilt(bones.Spine2,.017*pulse*natural+.07*watch,turn,.021*sway*natural);
   tilt(bones.Neck,nod*.33,glance*.31,.014*pulse*natural);
   tilt(bones.Head,nod*.67+.045*natural,glance*.69,.035*sway*natural-.055*watch);
   relax(natural,sway);
   if(point+watch+wave+explain>.002){
    center.copy(bones.LeftArm.getWorldPosition(a)).add(bones.RightArm.getWorldPosition(b)).multiplyScalar(.5);
    if(point>.002)arm('Left',point,.59,-.24,-.13,1,-.32,-.31);
    if(explain>.002)arm('Right',explain,-.31,-.18+.025*pulse,.365,-.22,.06,.9);
    if(wave>.002)arm('Right',wave,-.405+.075*Math.sin(6*t),.125,.183,.18*Math.sin(6*t),.96,.12);
    if(watch>.002){
     arm('Left',watch,.045,-.15,.335,-1,.12,.12);


    }
   }
   hands(info);
   if(watch>.002){
    const normal=direction.set(.15,1,.89).applyQuaternion(facing)
     .applyQuaternion(bones.LeftForeArm.getWorldQuaternion(parent).invert());
    strap.rotation.y+=angle(Math.atan2(normal.x,normal.z)-strap.rotation.y)*watch;
   }
  }
  function seek(seconds,camera){
   if(loading)return;
   const target=Math.max(0,Math.min(seconds,step.seconds-.001));
   const warmup=Math.min(.65,target);
   age=time=target-warmup;scanAt=.55;
   watch=point=wave=explain=glance=nod=turn=0;
   current.time=age%current.getClip().duration;
   for(let i=0;i<12;i++)update(warmup/12,camera,phase!=='idle');
  }
  play(actions.Idle);current.time=random()*current.getClip().duration;
  run('idle');
  return {update,gesture,idle,welcome,face,body,run,seek,get checking(){return watch>.7;},
   get status(){return {...step,age,loading,failed,phase};},
   release(){dead=true;mixer.stopAllAction();mixer.uncacheRoot(body);}};
 }
 return {create};
});
