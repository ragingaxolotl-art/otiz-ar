/* Layer small, timed gestures over the guide's own animation. All targets are
   relative to the character's shoulders so the same pose fits all four rigs. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GuideMotion=api;
})(globalThis,function(){
 'use strict';
 const smooth=t=>(t=Math.max(0,Math.min(t,1)),t*t*(3-2*t));
 const ease=(t,start,up,hold,down)=>smooth((t-start)/up)*smooth((start+up+hold+down-t)/down);
 const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
 // +Z is forward. Each host watches their own station when they spawn.
 const stations={entrance:Math.PI,left:-2.05,senet:1.4,chariot:-1.18,right:-2.68};
 const names={hip:'Talk_with_Left_Hand_on_Hip',open:'Talk_with_Right_Hand_Open',raise:'Talk_with_Left_Hand_Raised'};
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
  let current=null,time=0,idleAge=0,watchAt=4.8+random()*2.4,watch=0,point=0;
  let greeting=-1,glance=0,nod=0,turn=0,pivot=null;
  body.rotation.y=stations[role]??0;
  let scanAt=.35+random()*.65,scanSide=random()<.5?-1:1;
  const offset=random()*6.28,rate=.9+random()*.22;
  const strap=wristwatch(T,bones);
  const adjusted=['Neck','Head','Spine2','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand',
   'LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot']
   .map(name=>bones[name]).filter(Boolean).map(bone=>({bone,original:bone.quaternion.clone()}));
  const v=()=>new T.Vector3(), q=()=>new T.Quaternion();
  const up=v().set(0,1,0),across=v().set(1,0,0),front=v().set(0,0,1);
  const facing=q(),parent=q(),rotation=q(),base=q(),local=q();
  const a=v(),b=v(),direction=v(),pole=v(),center=v(),shoulder=v(),target=v(),elbow=v(),line=v();
  function play(key){
   const action=actions[names[key]||key]||actions.Idle,loop=action===actions.Idle;
   if(action===current&&loop)return;
   action.reset().setEffectiveWeight(1).setEffectiveTimeScale(loop?rate:1);
   action.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);action.clampWhenFinished=!loop;
   if(current&&action!==current)action.crossFadeFrom(current,.32,false);
   current=action.play();
  }
  // Restore the exact animation pose before advancing the mixer. Repeated
  // scans never accumulate rotations, even on a bone with a constant track.
  function sample(dt){
   for(const {bone,original} of adjusted)bone.quaternion.copy(original);
   mixer.update(dt);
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
   if(side==='Left')pole.set(1.25,-.60,.66);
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
   play('Idle');idleAge=0;watchAt=4.6+random()*3;scanAt=.55;
   greeting=-1;
  }
  function welcome(){
   greeting=0;idleAge=0;watchAt=9+random()*2;play('Welcome');
  }
  function gesture(key){
   greeting=-1;play(key);
  }
  function update(dt,camera,talking=false){
   time+=dt;
   if(greeting>=0)greeting+=dt;
   if(!talking)idleAge+=dt;
   if(!current.isRunning())play('Idle');
   sample(dt);
   const look=stepAround(dt);
   const active=!talking&&greeting<0&&!pivot;
   if(active&&idleAge>watchAt+3.5)watchAt=idleAge+11+random()*9;
   if(active&&idleAge>scanAt+2.6){scanAt=idleAge+1+random()*2.2;scanSide*=-1;}
   const scan=active?scanSide*ease(idleAge,scanAt,.65,.83,.93):0;
   const checking=active?ease(idleAge,watchAt,.7,1.45,.75):0;
   const pointing=greeting>=0?ease(greeting,1.37,.72,2.05,.88):0;
   const follow=1-Math.exp(-dt*8);
   watch+=(checking-watch)*follow;point+=(pointing-point)*follow;
   if(greeting>5.2){greeting=-1;scanAt=idleAge+.24;}
   const distance=Math.max(.25,Math.hypot(camera.position.x-body.position.x,camera.position.z-body.position.z));
   const vertical=talking?Math.max(-.22,Math.min(.24,Math.atan2(body.position.y+1.63-camera.position.y,distance))):0;
   const pulse=Math.sin(time*1.78+offset),sway=Math.sin(time*1.03+offset);
   const weight=1-watch-point;
   glance+=((look+.56*scan+.085*sway)*weight+.73*point-.05*watch-glance)*follow;
   nod+=((vertical+.058*pulse+.09*Math.abs(scan))*weight+.32*point+.77*watch-nod)*follow;
   turn+=((.10*scan+.028*sway+.35*look)*weight+.28*point-turn)*follow;
   body.getWorldQuaternion(facing);
   tilt(bones.Spine2,.024*pulse+.09*watch,turn,.025*sway);
   tilt(bones.Neck,nod*.33,glance*.31,.027*pulse);
   tilt(bones.Head,nod*.67,glance*.69,.055*sway-.09*watch);
   if(point>.005||watch>.005){
    center.copy(bones.LeftArm.getWorldPosition(a)).add(bones.RightArm.getWorldPosition(b)).multiplyScalar(.5);
    if(point>watch){
     // On the stair lip the guide's left arm points across and down the stairs.
     arm('Left',point,.59,-.24,-.13,1,-.32,-.31);
    }else{
     // Raise the wrist first, glance down, then touch the dial and withdraw.
     const tap=ease(idleAge,watchAt+.59,.45,.35,.55);
     arm('Left',watch,.016,-.128,.326,-1,.12,.12);
     arm('Right',watch*tap,-.048,-.014,.322,.82,-.55,.1);
     const normal=direction.set(.15,1,.89).applyQuaternion(facing)
      .applyQuaternion(bones.LeftForeArm.getWorldQuaternion(parent).invert());
     strap.rotation.y+=angle(Math.atan2(normal.x,normal.z)-strap.rotation.y)*watch;
    }
   }
  }
  play('Idle');current.time=random()*current.getClip().duration;
  return {update,gesture,idle,welcome,face,body,get checking(){return watch>.7;},
   release(){mixer.stopAllAction();mixer.uncacheRoot(body);}};
 }
 return {create};
});
