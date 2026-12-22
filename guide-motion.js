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
 // Retargeted ankles aren't a reliable floor reference. Cache only the
 // lower boot vertices and their bone-local coordinates, once per model.
 function bootContact(T,body){
  const samples=[],used=new Set(),point=new T.Vector3(),local=new T.Vector3();
  body.traverse(mesh=>{
   if(!mesh.isSkinnedMesh)return;
   const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
   const {bones,boneInverses}=mesh.skeleton;
   for(let i=0;i<position.count;i++){
    point.fromBufferAttribute(position,i).applyMatrix4(mesh.bindMatrix);
    if(point.y>.17)continue;
    const influences=[];
    for(let k=0;k<4;k++){
     const w=skinWeight.getComponent(i,k);
     if(!w)continue;
     const j=skinIndex.getComponent(i,k),bone=bones[j];
     local.copy(point).applyMatrix4(boneInverses[j]);
     influences.push({m:bone.matrixWorld.elements,x:local.x*w,y:local.y*w,z:local.z*w,w});
     used.add(bone);
    }
    if(influences.length)samples.push({left:point.x>0,influences});
   }
  });
  const y=[0,0];
  function measure(){
   y[0]=y[1]=Infinity;
   for(const bone of used)bone.updateWorldMatrix(true,false);
   for(const sample of samples){
    let height=0;
    for(const {m,x,y,z,w} of sample.influences)height+=m[1]*x+m[5]*y+m[9]*z+m[13]*w;
    const side=sample.left?0:1;
    y[side]=Math.min(y[side],height-body.matrixWorld.elements[13]);
   }
   return y;
  }
  return samples.length?measure:null;
 }
 function wristwatch(T,bones){
  const strap=new T.Mesh(new T.CylinderGeometry(.05,.053,.056,16),new T.MeshStandardMaterial({color:0x482918}));
  strap.name='Leather watch strap';
  strap.position.copy(bones.LeftHand.position).multiplyScalar(.8);
  strap.scale.set(.82,.78,.82);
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
  const build=clips.bind(T,bones),measureBoots=bootContact(T,body);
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
  // The mixer doesn't see the procedural head, hands or planted feet.
  // Capture their final pose too, e.g. when a conversation interrupts a step.
  const outgoing=adjusted.map(({bone})=>({bone,start:q()})),outgoingHip=v();
  const outgoingHead=v(),incomingHead=v();
  let transition=0,transitionDuration=.24;
  function savePose(){
   for(const {bone,start} of outgoing)start.copy(bone.quaternion);
   outgoingHip.copy(bones.Hips.position);
   body.worldToLocal(bones.Head.getWorldPosition(outgoingHead));
  }
  function play(action,snap=false){
   if(action===current&&!snap)return;
   action.reset().setEffectiveWeight(1).setEffectiveTimeScale(action===actions.Idle?rate:1).setLoop(T.LoopRepeat,Infinity);
   if(current&&action!==current){
    if(snap)mixer.stopAllAction();
    else{
     current.paused=true;
     action.crossFadeFrom(current,.27,false);
    }
   }
   current=action.play();
  }
  function select(next,snap=false){
   const stamp=++serial;
   if(snap)transition=0;
   else if(step&&step.id!==next.id){savePose();transition=1;}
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
  // A short conversation may finish before a second clip plays. Continue
  // the default rotation next time, without changing saved or preview order.
  const previousStep=new Map();
  function run(slot,override=null){
   if(!custom&&sequence&&age>.2)previousStep.set(sequence,step.index);
   custom=!!override;phase=slot;
   sequence=override||config.sequence(role,slot);
   if(override){
    const initial=config.byId.get(sequence.steps[0].id);
    natural=initial.pack&&!initial.hand?0:1;
    greeting=-1;time=watch=point=wave=explain=glance=nod=turn=0;scanAt=.55;
   }
   const resume=!custom&&slot!=='welcome'&&!config.current.roles[role]?.motion?.[slot];
   select(config.next(sequence,resume?(previousStep.get(sequence)??-1):-1,random),custom);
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
  function arm(side,weight,x,y,z,elbowsDown=false){
   const upper=bones[side+'Arm'],fore=bones[side+'ForeArm'],hand=bones[side+'Hand'];
   upper.getWorldPosition(shoulder);
   target.set(x,y,z).applyQuaternion(facing).add(center);
   const upperLength=fore.position.length(),lowerLength=hand.position.length();
   line.subVectors(target,shoulder);
   const d=Math.min(upperLength+lowerLength-.002,Math.max(.025,line.length()));
   line.normalize();target.copy(shoulder).addScaledVector(line,d);
   const mid=(upperLength**2-lowerLength**2+d*d)/(2*d);
   const bend=Math.sqrt(Math.max(0,upperLength**2-mid*mid));
   if(elbowsDown)pole.set(side==='Left'?-.12:.12,-1,-.35);
   else if(side==='Left')pole.set(1.25,-.60,-.45);
   else pole.set(-.78,-1,-.38);
   pole.applyQuaternion(facing);
   pole.addScaledVector(line,-pole.dot(line)).normalize();
   elbow.copy(shoulder).addScaledVector(line,mid).addScaledVector(pole,bend);
   aim(upper,fore,direction.subVectors(elbow,shoulder),weight);
   aim(fore,hand,direction.subVectors(target,elbow),weight);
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
  function plant(side,relative,lift,goal=null){
   const thigh=bones[side+'UpLeg'],calf=bones[side+'Leg'],foot=bones[side+'Foot'];
   footTurn.setFromAxisAngle(up,relative);
   foot.getWorldQuaternion(ankle).premultiply(footTurn);
   foot.getWorldPosition(target).sub(body.position).applyQuaternion(footTurn).add(body.position);
   target.y+=lift;
   if(goal)target.copy(goal);
   thigh.getWorldPosition(hip);
   const u=calf.position.length(),l=foot.position.length();
   line.subVectors(target,hip);
   const d=Math.min(u+l-.0001,Math.max(.05,line.length()));
   line.normalize();
   const mid=(u*u-l*l+d*d)/(2*d);
   pole.set(side==='Left'?.12:-.12,0,1).applyQuaternion(facing);
   pole.addScaledVector(line,-pole.dot(line)).normalize();
   elbow.copy(hip).addScaledVector(line,mid).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-mid*mid)));
   const weight=goal?1:smooth((Math.abs(relative)+lift*5)*5);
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
  // The forest ranger binds palm-forward, the other guides palm-down.
  // Measure each hand instead of assuming a shared bone axis.
  const palm={},curl={},from=v(),towards=v(),roll=q(),swing=q();
  for(const side of sides){
   const name=side+'Hand',sign=side==='Left'?1:-1;
   const thumb=bones[name+'Index1'].position.clone().sub(bones[name+'Pinky1'].position);
   const tip=bones[name+'Middle1'].position.clone().normalize();
   thumb.addScaledVector(tip,-tip.dot(thumb)).normalize();
   const normal=v().crossVectors(tip,thumb).multiplyScalar(sign);
   const shaft=bones[name].position.clone().normalize();
   const straight=q().setFromUnitVectors(tip.clone().applyQuaternion(rest[name]),shaft).multiply(rest[name]);
   palm[side]={tip,thumb,normal,shaft,straight,across:thumb.clone().applyQuaternion(straight)};
   for(const digit of ['Index','Middle','Ring','Pinky','Thumb']){
    const basis=q();
    for(let n=1;n<=3;n++){
     const id=name+digit+n;
     const hinge=thumb.clone();
     if(digit==='Thumb')hinge.multiplyScalar(.45).addScaledVector(tip,-.89).normalize();
     hinge.applyQuaternion(q().copy(basis).invert());
     const amount=digit==='Thumb'?[0,.48,.42,.32][n]:[0,.88,1.12,.72][n];
     curl[id]=rest[id].clone().premultiply(q().setFromAxisAngle(hinge,-sign*amount));
     basis.multiply(rest[id]);
    }
   }
  }
  // The dial stays fixed on the back of the forearm, including when
  // scrubbing backwards or switching directly from watch to another clip.
  const left=palm.Left;
  strap.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
   left.across,left.shaft,left.normal.clone().applyQuaternion(left.straight).negate()));
  const forward=v(),normal=v(),desired=q(),foreWorld=q(),invFore=q();
  function wrist(side,weight){
   const hand=bones[side+'Hand'],fore=bones[side+'ForeArm'];
   const p=palm[side];
   fore.getWorldQuaternion(foreWorld);
   invFore.copy(foreWorld).invert();
   if(weight>0){
    // Match both the finger direction and the palm plane.
    forward.normalize().applyQuaternion(facing).applyQuaternion(invFore);
    normal.applyQuaternion(facing).applyQuaternion(invFore);
    normal.addScaledVector(forward,-forward.dot(normal)).normalize();
    desired.setFromUnitVectors(p.tip,forward);
    from.copy(p.normal).applyQuaternion(desired);
    const twist=Math.atan2(forward.dot(a.crossVectors(from,normal)),from.dot(normal));
    desired.premultiply(roll.setFromAxisAngle(forward,twist));
    hand.quaternion.slerp(desired,weight);
   }
   // Separate swing from twist. Roll belongs to the forearm. A wrist
   // bends farther towards the palm than sideways towards the thumb.
   forward.copy(p.tip).applyQuaternion(hand.quaternion);
   swing.setFromUnitVectors(forward,p.shaft);
   towards.copy(p.thumb).applyQuaternion(hand.quaternion).applyQuaternion(swing);
   let twist=Math.atan2(p.shaft.dot(a.crossVectors(p.across,towards)),p.across.dot(towards));
   forward.applyQuaternion(roll.setFromAxisAngle(p.shaft,-twist));
   // Some source clips use a different palm rest roll from the forearm.
   // Keep the forearm track authoritative for those imported poses.
   const maxRoll=.36+weight*Math.PI;
   twist=Math.max(-maxRoll,Math.min(maxRoll,twist));
   fore.quaternion.multiply(roll.setFromAxisAngle(p.shaft,twist));
   const bend=p.shaft.angleTo(forward);
   const lateral=Math.min(1,Math.abs(forward.dot(p.across))/Math.max(.0001,Math.sin(bend)));
   const limit=1/Math.sqrt(lateral*lateral/.38**2+(1-lateral*lateral)/.82**2);
   swing.setFromUnitVectors(p.shaft,forward);
   if(bend>limit)swing.slerp(identity,1-limit/bend);
   hand.quaternion.copy(swing).multiply(p.straight);
  }
  const identity=q(),inverseFacing=q(),span=v(),first=v(),second=v();
  function clap(id,t){
   // Measure the source stroke on equal-length arms, so wide shoulders
   // don't prevent contact and narrow shoulders don't cross at the beat.
   let gap=.4;
   for(const side of sides){
    bones[side+'Arm'].getWorldPosition(first);
    bones[side+'ForeArm'].getWorldPosition(second);
    bones[side+'Hand'].getWorldPosition(target);
    span.subVectors(target,second).normalize().add(second.sub(first).normalize());
    gap+=(side==='Left'?1:-1)*.225*span.applyQuaternion(inverseFacing).x;
   }
   const seated=id==='sitting_clap',running=id==='clapping_run';
   const stroke=gap-(seated?.274:running?.217:.206);
   // Keep the solve active between beats during the long running
   // applause. Switching it off at each wide swing snaps the elbows.
   const strength=running?ease(t,2.46,.42,8.38,.5):1-smooth((stroke-.12)/.28);
   const half=.026+Math.max(0,stroke)*(running?.38:.74);
   if(strength>0){
    for(const sign of [1,-1]){
     arm(sign>0?'Left':'Right',strength,sign*half,seated?-.21:-.10,seated?.24:.27,true);
    }
   }
   return strength;
  }
  function heartPose(t){
   // Meet in front of the chest, clear of the brim on the taller hats.
   const weight=ease(t,.39,.65,3.05,.77);
   if(weight){
    arm('Left',weight,.143,-.084,.295);
    arm('Right',weight,-.143,-.084,.295);
   }
   return weight;
  }
  // Poses use shoulder-relative wrist targets, with the same wrist and
  // finger controls as the original gestures. Roll is measured around the
  // forearm, positive towards a forward-facing palm on an uplifted arm.
  const cues={Left:{},Right:{}};
  function reach(side,weight,x,y,z,roll=0,curl=.22,point=false,elbowsDown=false){
   const cue=cues[side];
   cue.weight=weight;cue.roll=roll;cue.curl=curl;cue.point=point;
   arm(side,weight,x,y,z,elbowsDown);
  }
  const planted={Left:v(),Right:v()},shift=v();
  function footwork(sway,dip,leftLift,rightLift,width=0){
   if(pivot)return;
   for(const side of sides)bones[side+'Foot'].getWorldPosition(planted[side]);
   bones.Hips.position.x+=sway;
   bones.Hips.position.y-=dip;
   for(const side of sides){
    const lift=side==='Left'?leftLift:rightLift;
    const out=(side==='Left'?1:-1)*lift*width;
    planted[side].add(shift.set(out,lift,Math.min(.06,lift*.55)).applyQuaternion(facing));
    plant(side,0,0,planted[side]);
   }
  }
  function dance(id,u,w){
   const beat=u*Math.PI*2*(id==='dance_sway'?3:4);
   const s=Math.sin(beat),c=Math.cos(beat);
   const march=id==='dance_march',shuffle=id==='dance_shuffle',stepTouch=id==='dance_step';
   const lift=w*(march?.16:shuffle?.085:stepTouch?.046:.018);
   // Shift weight over the supporting boot. The free boot lifts on the
   // opposite side and returns to its own footprint before the next beat.
   footwork(w*s*(stepTouch?.084:.052),w*(.023+.042*c*c),
    lift*Math.max(0,-s)**2,lift*Math.max(0,s)**2,stepTouch?2.6:shuffle?-.55:0);
   const twist=id==='dance_twist',overhead=id==='dance_sway';
   tilt(bones.Spine,.025*w,w*(twist?.41:.13)*c,-w*s*(overhead?.16:.055));
   tilt(bones.Head,.07*w*Math.sin(beat*2),-w*c*(twist?.26:.09),w*s*.07);
   shoulders();
   for(const side of sides){
    const sign=side==='Left'?1:-1,k=sign*s;
    switch(id){
     case 'dance_step':
      reach(side,w,sign*(.37+.115*k),-.13+.12*k,.235+.05*c,.15,.58);
      break;
     case 'dance_disco':
      if(sign<0)reach(side,w,-.315-.17*s,.035+.305*s,.195+.055*c,1.18,.88,true);
      else reach(side,w,.265,-.275,.14,0,.26);
      break;
     case 'dance_twist':
      reach(side,w,sign*.29+.122*c,-.155+.08*k,.26+.035*k,.45,.6);
      break;
     case 'dance_march':
      reach(side,w,sign*.275,-.125+.19*k,.25+.065*k,.25,.8);
      break;
     case 'dance_sway':
      reach(side,w,sign*.32+.135*s,.353+.025*k,.216,1.46,.065);
      break;
     case 'dance_shuffle':
      reach(side,w,sign*(.33+.085*c),-.17+.135*sign*c,.24+.10*k,-.58,.74);
      break;
    }
   }
  }
  function shoulders(){
   center.copy(bones.LeftArm.getWorldPosition(a)).add(bones.RightArm.getWorldPosition(b)).multiplyScalar(.5);
  }
  // A toe sketches an arc while the opposite leg takes the weight.
  // Rebuild the visible portion from phase so seeking never leaves marks.
  let trace;
  const anchor=v(),pitch=q();
  function traceSand(u,w){
   if(pivot)return;
   const out=smooth((u-.09)/.19)*smooth((.9-u)/.19);
   const draw=smooth((u-.28)/.43);
   const theta=(draw-.5)*2.18;
   const raise=.056*Math.sin(out*Math.PI);
   for(const side of sides)bones[side+'Foot'].getWorldPosition(planted[side]);
   bones.Hips.position.x-=.092*w;
   bones.Hips.position.y-=.073*w;
   plant('Right',0,0,planted.Right);
   const foot=bones.LeftFoot;
   planted.Left.add(shift.set(out*(.18*Math.sin(theta)-.059),raise+.052*out,
    out*(.085+.18*Math.cos(theta))).applyQuaternion(facing));
   plant('Left',0,0,planted.Left);
   tilt(foot,.32*out,0,0);
   if(measureBoots&&out>.001){
    // Re-solve after pitching the boot, holding the toe at the surface.
    const [toe,support]=measureBoots();
    planted.Left.y+=out*(support-toe+raise);
    foot.getWorldQuaternion(pitch);
    plant('Left',0,0,planted.Left);
    foot.quaternion.copy(foot.parent.getWorldQuaternion(parent).invert().multiply(pitch));
   }
   tilt(bones.Spine,.15*w,0,-.085*w);
   tilt(bones.Head,.59*w,(.16+.18*Math.sin(theta))*w,.055*w);
   shoulders();
   reach('Right',w,-.27,-.27,.16,.12,.3);
   reach('Left',w,.39,-.34,.11,0,.24);
   if(draw<=0||u>=.97)return;
   if(!trace){
    const geometry=new T.BufferGeometry(),indices=[];
    geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(2*49*3),3));
    for(let i=0;i<96;i+=2)indices.push(i,i+1,i+2,i+2,i+1,i+3);
    geometry.setIndex(indices);
    trace=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x805226,transparent:true,
     side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
    trace.name='Toe mark in the sand';trace.frustumCulled=false;trace.renderOrder=2;body.add(trace);
   }
   trace.visible=true;
   trace.material.opacity=.58*smooth((.97-u)/.21)*smooth(draw*10);
   const points=trace.geometry.attributes.position;
   // The toe joint sits inside the toe cap. Use its rest location so the
   // path stays fixed on the ground while the hips and foot move.
   for(let i=0;i<=48;i++){
    const angle=(i/48*draw-.5)*2.18;
    for(let j=0;j<2;j++){
     const r=.18+(j?1:-1)*.015;
     points.setXYZ(2*i+j,anchor.x-.059+r*Math.sin(angle),.004,anchor.z+.11+r*Math.cos(angle));
    }
   }
   points.needsUpdate=true;
  }
  // Raise the rib cage and collarbones together. Leave the pelvis and
  // planted feet alone, and use different breathing phases for nearby guides.
  function breathe(info,t){
   const deep=info.id==='idle_breathe',quiet=/^(idle_1[12]|scout_idel|sword_and_shield_.*idle|relaxed|scan|weight_shift|nod|head_nod_yes|acknowledging|relieved_sigh)$/.test(info.id);
   const amount=deep?1.65:quiet?1:info.group==='Idle'?.48:0;
   if(!amount)return;
   const wave=deep?-Math.cos(t*Math.PI/2.4):Math.sin(time*1.81*rate+offset);
   const breath=(.5+.5*wave)*amount;
   tilt(bones.Spine,-.057*breath,0,.015*wave*amount);
   tilt(bones.Neck,.039*breath,0,0);
   if(/^(idle_1[12]|scout_idel)$/.test(info.id))
    tilt(bones.Head,.035*wave,.21*Math.sin(2*Math.PI*t/info.duration),0);
   for(const side of sides){
    const sign=side==='Left'?1:-1;
    tilt(bones[side+'Shoulder'],0,-sign*.036*breath,sign*.095*breath);
    if(quiet)tilt(bones[side+'Arm'],0,0,-sign*.057*breath);
   }
  }
  body.worldToLocal(bones.LeftToeBase.getWorldPosition(anchor));
  function routine(info,t){
   const u=t/info.duration;
   const w=smooth(u/.18)*smooth((1-u)/.18);
   const sway=Math.sin(u*Math.PI*2),pulse=Math.cos(u*Math.PI*4);
   if(info.group==='Celebrating'){
    dance(info.id,u,smooth(u/.1)*smooth((1-u)/.1));
    return;
   }
   switch(info.id){
    case 'idle_trace':
     traceSand(u,w);
     break;
    case 'idle_breathe':
     tilt(bones.Head,.06*Math.cos(t*Math.PI/2.4),.12*sway,.04*sway);
     shoulders();
     for(const side of sides)reach(side,.84*w,side==='Left'?.39:-.39,-.35+.06*(1-pulse),.115,-.54,.18);
     break;
    case 'idle_horizon':
     tilt(bones.Spine2,-.045*w,.21*w*sway,0);
     tilt(bones.Head,-.105*w,.47*w*sway,0);
     shoulders();
     reach('Right',w,-.20+.095*sway,.302,.30,1.34,.04);
     break;
    case 'idle_at_ease':
     footwork(.045*w*sway,.017*w,0,0);
     tilt(bones.Spine2,0,.095*w*sway,-.055*w*sway);
     shoulders();
     for(const side of sides)reach(side,w,side==='Left'?.262:-.262,-.282,.135,0,.29);
     break;
    case 'idle_stretch':
     tilt(bones.Spine,-.09*w,0,.125*sway*w);
     tilt(bones.Head,-.22*w,0,.055*sway*w);
     shoulders();
     for(const side of sides)reach(side,w,side==='Left'?.355:-.355,.36,.105,1.38,.07);
     break;
    case 'idle_listen':
     tilt(bones.Spine2,.09*w,-.15*w,-.07*w);
     tilt(bones.Head,.06*w,-.25*w,-.12*w);
     shoulders();
     reach('Left',w,.207,.074,.135,.86,.34,false,true);
     break;
    case 'idle_boot':
     footwork(-.058*w,.027*w,.064*w*(1+.3*pulse),0);
     tilt(bones.Spine,.15*w,0,-.035*w);
     tilt(bones.Head,.58*w,.19*w,0);
     shoulders();
     reach('Right',w,-.39,-.33,.12,0,.24);
     break;
    case 'idle_shoulders':
     for(const side of sides){
      const phase=u*4*Math.PI+(side==='Left'?0:1.1);
      tilt(bones[side+'Shoulder'],0,.16*w*Math.sin(phase),(side==='Left'?1:-1)*.17*w*(1-Math.cos(phase)));
     }
     tilt(bones.Head,.08*w,.12*w*sway,.16*w*sway);
     break;
    case 'talk_present':
     tilt(bones.Spine2,.08*w,0,0);
     tilt(bones.Head,.085*w*pulse,0,0);
     shoulders();
     for(const side of sides)reach(side,w,side==='Left'?.225:-.225,-.185+.044*pulse,.345,-1.31,.085);
     break;
    case 'talk_one':
     tilt(bones.Head,.09*w*pulse,-.12*w,.075*w);
     shoulders();
     reach('Right',w,-.285,.073+.027*pulse,.225,1.43,.94,true,true);
     break;
    case 'talk_compare':
     tilt(bones.Spine2,0,-.22*w*sway,0);
     tilt(bones.Head,.12*w,-.29*w*sway,.09*w*sway);
     shoulders();
     for(const side of sides){
      const sign=side==='Left'?1:-1;
      reach(side,w,sign*.39,-.15-.103*sign*sway,.248,-1.35,.12);
     }
     break;
    case 'talk_this_way':
     tilt(bones.Spine2,0,-.27*w,0);
     tilt(bones.Head,.025*w,-.36*w,0);
     shoulders();
     reach('Right',w,-.485+.105*sway,-.09+.039*pulse,.234+.072*sway,-1.23,.06);
     break;
    case 'talk_size':
     tilt(bones.Head,.14*w*(1+sway),0,0);
     shoulders();
     for(const side of sides)reach(side,w,(side==='Left'?1:-1)*(.245-.153*sway),-.115,.30,0,.08);
     break;
    case 'talk_pause':
     tilt(bones.Spine2,-.054*w,0,0);
     tilt(bones.Head,.05*w,.18*w*sway,0);
     shoulders();
     reach('Left',w,.26,.065,.275+.022*pulse,1.52,.035,false,true);
     break;
   }
  }
  // These source clips were made for a narrower head and no backpack.
  // Place their contact gestures relative to this character's head and belt.
  function fitGesture(id,t){
   if(id==='female'){
    const w=ease(t,.18,.69,4.46,.79);
    shoulders();
    for(const side of sides){
     const sign=side==='Left'?1:-1;
     reach(side,w,sign*(.35+.035*Math.cos(t*2)),.25+.045*Math.sin(t*2),.135,1.19,.22);
    }
   }else if(id==='hand_on_hip_gesture'){
    shoulders();
    reach('Right',ease(t,.08,.57,3.2,.74),-.26,-.25,.164,.18,.33);
   }else if(id==='chair_sit_idle_f'){
    const w=ease(t,4.3,.78,4.5,.81);
    shoulders();
    bones.Head.getWorldPosition(direction).sub(center).applyQuaternion(inverseFacing);
    reach('Left',w,direction.x+.182,direction.y-.117,direction.z+.066,.32,.30,false,true);
   }else if(id==='confused_scratch'||id==='call_gesture'){
    const scratch=id==='confused_scratch',w=scratch?ease(t,.1,.61,3.34,.84)+ease(t,7.05,.6,1.74,.64):1;
    shoulders();
    bones.Head.getWorldPosition(direction).sub(center).applyQuaternion(inverseFacing);
    if(scratch){
     reach('Right',w,direction.x-.195,direction.y-.115+.012*Math.sin(t*12),direction.z+.16,1.03,.53,true,true);
    }else{
     reach('Left',w,direction.x+.194,direction.y-.102,direction.z+.115,.42,.23,false,true);
    }
   }
  }
  // Guide the whole arm away from the head or belt rather than folding
  // the wrist. Keep the original elbow bend and finger articulation.
  const contact=v(),push=v(),candidate=v(),basePoint=v(),safe=v(),away=v();
  function clearance(side,origin,radius,sign,head){
   const name=side+'Hand',upper=bones[side+'Arm'];
   let shortest=radius;
   for(const suffix of contacts){
    bones[name+suffix].getWorldPosition(candidate);
    const d=candidate.distanceTo(origin);
    if(d<shortest){shortest=d;contact.copy(candidate);}
   }
   if(shortest>=radius)return;
   upper.getWorldPosition(basePoint);
   push.subVectors(contact,origin);
   away.set(sign,0,head?.65:.32).applyQuaternion(facing);
   if(shortest<.065)push.addScaledVector(away,.065-shortest);
   push.normalize();
   safe.subVectors(contact,basePoint);
   const amount=Math.min(.105,(radius-shortest)*1.18);
   candidate.copy(safe).addScaledVector(push,amount);
   upper.parent.getWorldQuaternion(parent).invert();
   safe.normalize().applyQuaternion(parent);
   candidate.normalize().applyQuaternion(parent);
   upper.quaternion.premultiply(rotation.setFromUnitVectors(safe,candidate));
  }
  const contacts=['','Middle1','Index3','Middle3','Pinky3','Thumb3'];
  function clearHands(info){
   // Follow the neck axis as the head tilts or the dancer turns.
   const belt=bones.Hips.getWorldPosition(first);
   const head=bones.Head.getWorldPosition(second);
   head.addScaledVector(axisUp.subVectors(head,bones.Neck.getWorldPosition(a)).normalize(),.065);
   for(const side of sides){
    const sign=side==='Left'?1:-1;
    if(!info.hand&&info.group!=='Action'&&info.group!=='Moving')
     clearance(side,belt,.241,sign,false);
    clearance(side,head,.175,sign,true);
   }
  }
  const axisUp=v();
  function hands(info,t){
   inverseFacing.copy(facing).invert();
   const id=info.id,grip=/sword|shield|pull_heavy|carry_heavy|double_combo/.test(id);
   const stride=/^(running|walking|scout_walk|scout_run|casual_walk|tiny_looserun)$/.test(id);
   fitGesture(id,t);
   const talk=id.startsWith('talk_with_');
   const clapping=id.includes('clap')?clap(id,t):0;
   const heart=id==='big_heart_gesture'?heartPose(t):0;
   for(const side of sides){
    const sign=side==='Left'?1:-1,fore=bones[side+'ForeArm'];
    forward.copy(palm[side].shaft).applyQuaternion(fore.getWorldQuaternion(parent)).applyQuaternion(inverseFacing);
    normal.set(-sign,0,-.1);
    let weight=natural;
    const hip=id==='talk_with_left_hand_on_hip'&&side==='Left';
    const cue=cues[side];
    if(cue.weight){
     if(id==='talk_pause'||id==='talk_one'||id==='idle_listen'||id==='call_gesture'||id==='confused_scratch'||id==='chair_sit_idle_f'){
      forward.lerp(a.set(0,1,.12),cue.weight).normalize();
     }else if(id==='idle_horizon'){
      forward.lerp(a.set(1,.05,.2),cue.weight).normalize();
     }
     normal.set(-sign,0,0).applyQuaternion(rotation.setFromUnitVectors(front,forward));
     normal.applyQuaternion(rotation.setFromAxisAngle(forward,sign*cue.roll*cue.weight));
     weight=Math.max(weight,cue.weight);
    }else if(info.hand){
     forward.set(sign*.14,.86,.5);
     normal.set(-sign*.67,-.25,.8);
    }else if(id.includes('clap')){
     forward.lerp(a.set(0,id==='sitting_clap'?.35:.76,.78),clapping);
     normal.set(-sign,0,0).applyQuaternion(rotation.setFromUnitVectors(front,forward.normalize()));
     weight=1;
    }else if(heart){
     forward.lerp(a.set(-sign*.82,.68,.28),heart);
     normal.lerp(a.set(-sign*.44,-.5,.83),heart);
     weight=heart;
    }else if(hip){
     forward.set(-.24,-.94,.32);
     normal.set(-1,.12,-.52);
     weight=1;
    }else if(talk){
     const lift=smooth((forward.y+.97)/1.26);
     forward.y*=1-.52*lift;
     forward.normalize();
     // Carry the palm around the moving arm, then turn it upward.
     normal.set(-sign,0,0).applyQuaternion(rotation.setFromUnitVectors(front,forward));
     normal.applyQuaternion(rotation.setFromAxisAngle(forward,-sign*lift*1.35));
     weight=1;
    }else if(side==='Left'){
     forward.lerp(a.set(-1,.04,.48),watch).lerp(a.set(1,-.32,-.31),point);
     normal.lerp(a.set(0,-1,.06),watch).lerp(a.set(-.24,-.94,.25),point);
     normal.z-=.64*Math.sin(watch*Math.PI);
    }else{
     forward.lerp(a.set(.21*Math.sin(6*t),1,.12),wave).lerp(a.set(-.18,.07,.95),explain);
     normal.lerp(a.set(0,0,1),wave).lerp(a.set(.08,1,0),explain);
    }
    if(stride)weight=1;
    wrist(side,weight);
   }
   if(info.hand)return;
   for(const name of fingerNames){
    const right=name.startsWith('Right'),index=name.includes('Index'),thumb=name.includes('Thumb');
    let amount=grip?.93:stride?(/run|sprint/.test(id)?.7:.36):.24;
    if(id.includes('clap'))amount=.025;
    if(talk)amount=thumb?.22:.13;
    if(heart)amount+=((thumb?.12:.31)-amount)*heart;
    const relaxed=thumb?.42:index?.18:name.includes('Pinky')?.36:.26;
    amount+=(relaxed-amount)*natural;
    if(right)amount*=1-.84*(wave+explain);
    else amount+=((index?.015:thumb?.62:.96)-amount)*point;
    const cue=cues[right?'Right':'Left'];
    if(cue.weight){
     const flex=cue.point&&index?.015:thumb?cue.curl*.72:cue.curl;
     amount+=(flex-amount)*cue.weight;
    }
    bones[name].quaternion.copy(rest[name]).slerp(curl[name],amount);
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
   if(trace)trace.visible=false;
   let rewind=false;
   time+=dt;
   if(!loading){
    age+=dt;
    if(age>=step.seconds){
     if(greeting>0&&--greeting===0)idle();
     else{
      const over=age-step.seconds;
      const next=config.next(sequence,step.index,random);
      if(next.id===step.id&&next.seconds<config.byId.get(next.id).duration){current.time=0;rewind=true;}
      select(next);age=over;
     }
    }
   }
   const wrap=current!==actions.Idle&&dt>0&&(rewind||current.time+dt>=current.getClip().duration);
   if(wrap)savePose();
   sample(dt);
   const info=config.byId.get(step.id);
   const builtin=!info.pack||loading||failed;
   const follow=1-Math.exp(-dt*9);
   natural+=((builtin||info.hand?1:0)-natural)*follow;
   bones.Hips.position.lerp(hipsRest,natural*.95);
   for(const name of neutral)bones[name].quaternion.slerp(rest[name],natural*.94);
   const look=stepAround(dt),active=phase==='idle'&&!pivot;
   if(time>scanAt+2.6){scanAt=time+1+random()*2.2;scanSide*=-1;}
   const scan=active&&!info.routine?scanSide*ease(time,scanAt,.65,.83,.93):0;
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
   breathe(info,t);
   cues.Left.weight=cues.Right.weight=0;
   if(info.routine){
    routine(info,t);
   }else if(point+watch+wave+explain>.002||info.hand||info.id==='talk_with_left_hand_on_hip'||info.id==='big_heart_gesture'||info.id.includes('clap')){
    shoulders();
    if(point>.002)arm('Left',point,.59,-.24,-.13);
    if(explain>.002)arm('Right',explain,-.31,-.18+.025*pulse,.365);
    if(wave>.002)arm('Right',wave,-.405+.06*Math.sin(6*t),.125,.155);
    if(watch>.002)arm('Left',watch,.015,-.15,.29);
    if(info.id==='talk_with_left_hand_on_hip')arm('Left',1,.262,-.282,.135);
    if(info.hand){
     arm('Left',natural,.195,-.06,.305,true);
     arm('Right',natural,-.195,-.06,.305,true);
    }
   }
   hands(info,t);
   clearHands(info);
   // Some imported one-shots repeat with a hard cut. Leave already
   // seamless loops (especially walking cycles) at the recorded tempo.
   if(wrap&&(outgoingHip.distanceTo(bones.Hips.position)>.06||
    outgoing.some(({bone,start})=>bone.quaternion.angleTo(start)>.28)))transition=1;
   if(transition){
    if(transition===1){
     // A deep bend needs longer to unwind than a change of hand gesture.
     // Measure once in body space, so turning to face the player has no effect.
     body.worldToLocal(bones.Head.getWorldPosition(incomingHead));
     const distance=incomingHead.distanceTo(outgoingHead);
     transitionDuration=Math.min(current.getClip().duration*.4,.88,Math.max(.24,distance*.8));
    }
    transition=Math.max(0,transition-dt/transitionDuration);
    const blend=smooth(transition);
    for(const {bone,start} of outgoing)bone.quaternion.slerp(start,blend);
    bones.Hips.position.lerp(outgoingHip,blend);
   }
   if(measureBoots){
    const [left,right]=measureBoots(),floor=Math.min(left,right);
    // Keep intentional airtime on jumps, flips, falls and floor work.
    const grounded=['Talking','Idle','Celebrating'].includes(info.group)&&info.id!=='breakdance_1990';
    if(Number.isFinite(floor))bones.Hips.position.y+=grounded?.002-floor:Math.max(0,.002-floor);
   }
  }
  function seek(seconds,camera){
   if(loading)return;
   const target=Math.max(0,Math.min(seconds,step.seconds-.001));
   const warmup=Math.min(.65,target);
   age=time=target-warmup;scanAt=.55;
   const info=config.byId.get(step.id);
   natural=info.pack&&!info.hand?0:1;
   transition=0;
   watch=point=wave=explain=glance=nod=turn=0;
   current.time=age%current.getClip().duration;
   for(let i=0;i<12;i++)update(warmup/12,camera,phase!=='idle');
  }
  play(actions.Idle);current.time=random()*current.getClip().duration;
  run('idle');
  return {update,gesture,idle,welcome,face,body,run,seek,get checking(){return watch>.7;},
   get status(){return {...step,age,loading,failed,phase};},
   release(){dead=true;if(trace){trace.removeFromParent();trace.geometry.dispose();trace.material.dispose();}mixer.stopAllAction();mixer.uncacheRoot(body);}};
 }
 return {create};
});
