/* A teaching reveal: existing loose coffin finds fly to the ground when the inner lid opens. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BurialFinds=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const ids=['diadem-ai','dagger','sandals-ai'];
 function create({T,scene,exhibits,groundHeight=()=>0,isCollected=()=>false,message=()=>{}}){
  const finds=ids.map(id=>exhibits.find(e=>e.def.id===id&&e.ready)).filter(Boolean),assembly=exhibits.find(e=>e.def.id==='nested-coffins-ai'),flights=[];let released=false;
  for(const e of finds){e.discoveryLocked=true;e.group.visible=false;e.text&&(e.text.visible=false);e.def.room='burial';e.def.note+=' Revealed from the inner coffin in a teaching animation; landing positions are for the collection activity.';}
  function bounds(e){e.group.updateWorldMatrix(true,true);return new T.Box3().setFromObject(e.group,true);}
  function updateEntry(e){const b=bounds(e);e.pickBounds=b;e.def.pos=[e.group.position.x,e.group.position.z];e.ground=groundHeight(...e.def.pos);e.base=e.ground;if(e.text)e.text.position.set(e.def.pos[0],b.max.y+.2,e.def.pos[1]);}
  function settle(f){const e=f.e;e.group.position.copy(f.to);const b=bounds(e);e.group.position.y+=groundHeight(e.group.position.x,e.group.position.z)+.012-b.min.y;updateEntry(e);}
  function reveal(coffinId,{skip=false}={}){
   if(coffinId!=='inner-coffin-ai')return 0;
   if(released){if(skip){flights.forEach(settle);flights.length=0;}return flights.length?2:0;}
   if(!assembly?.ready)return 0;released=true;scene.updateMatrixWorld(true);
   const body=assembly.model.getObjectByName('inner-hollow-case')||assembly.model,box=new T.Box3().setFromObject(body,true),center=box.getCenter(new T.Vector3());
   // Land beyond the outer shrine's side, away from the dropped lids on the other side.
   let edge=box.max.x;for(const e of exhibits)if(e.ready&&e.group.visible&&e.def.id.startsWith('burial-shrine-'))edge=Math.max(edge,bounds(e).max.x);
   for(const [i,e]of finds.entries()){
    if(isCollected(e.def.id))continue;
    e.group.visible=true;e.discoveryLocked=false;scene.attach(e.group);const b=bounds(e),offset=b.min.y-e.group.position.y;
    const from=center.clone().add(new T.Vector3(0,.12,(i-1)*.18)),to=new T.Vector3(edge+.55,0,center.z+(i-1)*.8);to.y=groundHeight(to.x,to.z)+.012-offset;
    const f={e,from,to,time:0,delay:i*.15,duration:1.5};e.group.position.copy(from);updateEntry(e);if(skip)settle(f);else flights.push(f);
   }
   message('Coffin finds revealed. Search the ground beside the opened assembly.');return skip?0:2;
  }
  function update(dt,paused=false){if(paused)return;for(let i=flights.length-1;i>=0;i--){const f=flights[i];f.time+=Math.max(0,Math.min(dt,.1));const t=Math.max(0,Math.min(1,(f.time-f.delay)/f.duration)),ease=t*t*(3-2*t);f.e.group.position.lerpVectors(f.from,f.to,ease);f.e.group.position.y+=Math.sin(Math.PI*t)*.9;updateEntry(f.e);if(t===1){settle(f);flights.splice(i,1);}}}
  return{reveal,update,contentsFor:id=>id==='inner-coffin-ai'?finds.map(e=>e.def.id):[],get active(){return flights.length>0;},get released(){return released;}};
 }
 return{ids,create};
});
