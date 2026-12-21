/* The ranger is available before the first trip into the antechamber. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CourseRanger=api;
})(globalThis,function(){
 'use strict';
 const clips={raise:'Talk_with_Left_Hand_Raised',hip:'Talk_with_Left_Hand_on_Hip',open:'Talk_with_Right_Hand_Open'};
 function conversation({parts,has,fitted,ready}){
  const lines=[],choices=[],missing=parts.find(p=>!has(p.id)),sticks=has('throwing-sticks-ai');
  if(!has('chariot-ai')){
   if(missing){
    lines.push({gesture:'raise',text:'Look at that obstacle course! If only we had something to ride…'});
    const count=parts.filter(p=>has(p.id)).length;
    lines.push({gesture:'open',text:count===0?'I saw a golden chariot in the antechamber. Its body and both wheels are in separate pieces. Can you bring them back?':
     'You’ve found '+count+' of the 3 chariot parts. We still need the '+missing.name.toLowerCase()+'. Shall I show you where to look?'});
    choices.push({label:'Show me the '+missing.name.toLowerCase(),id:missing.id});
   }else{
    const next=parts.find(p=>!fitted.includes(p.id));
    lines.push({gesture:'open',text:next?'You found all three pieces! Let’s fit the '+next.name.toLowerCase()+' at the workshop.':'The chariot is ready! Examine it and save it in your Pixel book. Then we can ride.'});
    choices.push({label:next?'Let’s build it':'Examine the chariot',id:'workshop'});
   }
  }else if(!ready){
   lines.push({gesture:'hip',text:'Watch the horse pull the chariot. We can hop aboard when it comes back.'});
   choices.push({label:'Back to the workshop',id:'workshop'});
  }else{
   lines.push({gesture:'raise',text:'Now we’ve got a ride! See those pots on the pillars and the ones hanging from balloons?'});
   if(!sticks){
    lines.push({gesture:'hip',text:'If only we had something to hit the targets with… I spotted some curved throwing sticks in the antechamber.'});
    choices.push({label:'Find the throwing sticks',id:'throwing-sticks-ai'});
   }else{
    lines.push({gesture:'open',text:'You found the throwing sticks! Keep moving, aim with the yellow circle and follow the dotted line. Can you hit all 18 targets?'});
   }
   choices.push({label:'Just drive',id:'drive'});
   if(sticks)choices.push({label:'Drive & throw',id:'play'});
  }
  return {lines,choices};
 }
 function create({T,scene,camera,loader,height,dialogue,parts,has,workshop,canAct,visit,find,message}){
  const x=19.65,z=-58.45,y=height(x,z)+.07;
  const box=new T.Box3(new T.Vector3(x-.54,y-.08,z-.46),new T.Vector3(x+.54,y+1.98,z+.46));
  const ray=new T.Raycaster(),middle=new T.Vector2();
  let body,mixer,current,actions,pending=false,retry=0,near=false,talking=false;
  function play(key,speed=1){
   const next=actions[key];next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1);
   if(current&&current!==next)next.crossFadeFrom(current,.24,false);
   current=next.play();
  }
  async function load(){
   if(body||pending||performance.now()<retry)return;
   pending=true;
   try{
    const model=await loader.loadAsync('assets/egypt/games/course-ranger.glb?v=ranger-1');
    const actor=model.scene;
    mixer=new T.AnimationMixer(actor);
    actions=Object.fromEntries(Object.entries(clips).map(([k,name])=>[k,mixer.clipAction(T.AnimationClip.findByName(model.animations,name))]));
    play('hip',.32);mixer.update(0);
    actor.name='Course ranger';actor.position.set(x,y,z);
    actor.traverse(node=>{if(node.isSkinnedMesh)node.frustumCulled=false;});
    const shadow=new T.Mesh(new T.CircleGeometry(.41,24),new T.MeshBasicMaterial({color:0x4f2b13,transparent:true,opacity:.26,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.015;shadow.scale.y=.67;actor.add(shadow);
    scene.add(actor);body=actor;body.visible=near;
   }catch(error){
    retry=performance.now()+10000;
    console.warn('Course ranger unavailable',error);
    if(near)message('The ranger is still getting ready. The chariot workshop is open.');
   }finally{pending=false;}
  }
  function choose(id){
   if(id==='drive'||id==='play'){
    if(!workshop()?.mount(id))message('Wait for the horse to return to the workshop.');
   }else if(id==='workshop')workshop()?.visit();
   else find(id);
  }
  function talk(){
   if(!canAct()||!body||!near||talking)return;
   const w=workshop();
   const {lines,choices}=conversation({parts,has,fitted:w?.fitted||[],ready:w?.rideReady});
   dialogue.open({body,name:'The ranger',place:'Chariot course',lines,
    gesture(key){talking=true;play(key);},
    end(){talking=false;play('hip',.32);},
    choices:choices.map(({label,id})=>({label,action:()=>choose(id)}))});
  }
  const shortcut=document.createElement('button');
  shortcut.id='visit-ranger';shortcut.textContent='Meet the chariot ranger';
  document.getElementById('outside-activities')?.prepend(shortcut);
  shortcut.onclick=()=>{
   if(!canAct())return;
   visit({x,z:z+3.15},{x,y:y+1.2,z},'ranger');load();
  };
  const button=document.createElement('button');
  button.id='talk-ranger';button.textContent='Talk to ranger';button.hidden=true;button.onclick=talk;
  document.body.append(button);
  function update(dt,outside){
   const d=Math.hypot(camera.position.x-x,camera.position.z-z);
   near=outside&&d<(near?19:15);
   if(near&&!body)load();
   if(body){
    body.visible=near;
    if(near){
     if(!talking)body.rotation.y=Math.atan2(camera.position.x-x,camera.position.z-z);
     if(!document.hidden)mixer.update(dt);
    }
   }
   button.hidden=!(body&&near&&d<7&&canAct()&&!talking);
   shortcut.disabled=!canAct()||d<7;
  }
  function target(point){
   if(!body||!near||!canAct()||Math.hypot(camera.position.x-x,camera.position.z-z)>7)return null;
   ray.setFromCamera(point||middle,camera);
   return ray.ray.intersectsBox(box)?{label:'Talk to the ranger',verb:'Talk',action:talk}:null;
  }
  return {update,target};
 }
 return {conversation,create};
});
