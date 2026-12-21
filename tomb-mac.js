/* Mac-specific sources, lighting and controls. The game loop, activities,
   room transitions and collection sequence live in tomb.js for both pages. */
(function(root){
 'use strict';
 const $=id=>document.getElementById(id);

 // Shared components (e.g. the three chariot parts) clone the same source.
 // A failed transfer is never cached. The original geometry is already in
 // the room, so inspection only needs the separate detail maps.
 function createModels({loader}){
  const requests=new Map();
  const contents=new Set([...root.HeadrestCabinet.items,...root.PaintedChestContents.items].map(item=>item.id));
  function loadAsync(url){
   if(!requests.has(url)){
    const task=root.ArtifactModelLoader.load(loader,url);
    requests.set(url,task.catch(error=>{requests.delete(url);throw error;}));
   }
   return requests.get(url);
  }
  return {loadAsync,parse:(...args)=>loader.parse(...args),isCabinetItem:id=>contents.has(id)};
 }
 root.TombWalkModels={create:createModels};

 function createInspection(T){
  const lighting=root.ArtifactInspection.create({THREE:T});
  return {release:lighting.release,render(renderer,scene,eye,objects){
   const mask=eye.layers.mask,clear=renderer.autoClear,background=scene.background;
   renderer.autoClear=false;scene.background=null;renderer.clearDepth();eye.layers.set(3);
   try{lighting.render(renderer,scene,eye,objects,()=>renderer.render(scene,eye));}
   finally{eye.layers.mask=mask;scene.background=background;renderer.autoClear=clear;}
  }};
 }

 function mount({T,scene,camera,renderer,graphics,firstSettings,defs,labelFor,visitExhibit,visitRoom,
                 toggleCrouch,setMode,viewerFit,settings}){
  const body=new T.Group();
  scene.add(body);
  const avatar=root.TombPlayer.create({THREE:T,scene:body,camera,renderer,character:'adventurer',
   prepareModel:model=>graphics.prepare(model),status:text=>{$('player-model-status').textContent=text;}});
  avatar.setForearmLength(firstSettings.forearmLength);
  avatar.setCameraClearance(firstSettings.invisibleRadius);
  $('show-player-body').onchange=e=>avatar.setVisible(e.target.checked);
  $('start-cardboard').onclick=()=>setMode('cardboard');
  $('cardboard-toggle').onclick=()=>setMode('cardboard');
  $('lens').oninput=e=>viewerFit.set({...settings(),lens:Number(e.target.value)});
  $('swap-eyes').onchange=e=>viewerFit.set({...settings(),swap:e.target.checked});
  $('crouch').onclick=toggleCrouch;
  $('mac-controls').onclick=()=>$('help-button').click();
  const exhibits=$('exhibit-select');
  // Use the same classroom labels here and on the inspection page.
  for(const def of defs)exhibits.add(new Option(labelFor(def),def.id));
  $('teacher-code').addEventListener('input',()=>{
   defs.forEach((def,i)=>{exhibits.options[i+1].text=labelFor(def);});
  });
  exhibits.onchange=()=>{$('travel-menu').open=false;if(exhibits.value)visitExhibit(exhibits.value);exhibits.value='';};
  for(const button of document.querySelectorAll('[data-room]')){
   button.onclick=()=>{$('travel-menu').open=false;visitRoom(button.dataset.room);};
  }
  let lastStance;
  return {
   ready(){avatar.load();},
   reset(){avatar.reset();},
   cycle(direction){
    const index=exhibits.selectedIndex;
    const next=index===0?(direction>0?1:defs.length):1+(index-1+direction+defs.length)%defs.length;
    exhibits.selectedIndex=next;
    visitExhibit(exhibits.value);
   },
   runCourse(games,audio,dt){
    const world=games.playScene||scene;
    if(body.parent!==world)world.add(body);
    games.updatePlayer(avatar,audio,dt);
   },
   update(dt,state){
    if(body.parent!==scene)scene.add(body);
    if(lastStance!==state.crouched){
     lastStance=state.crouched;
     $('crouch').setAttribute('aria-pressed',String(lastStance));
     $('crouch-label').textContent=lastStance?'Stand':'Crouch';
    }
    avatar.update(dt,{...state,bodyEyeOffset:1.6-firstSettings.cameraHeight,
     bodyEyeOffsetX:-Math.sin(state.yaw)*firstSettings.cameraZ,bodyEyeOffsetZ:-Math.cos(state.yaw)*firstSettings.cameraZ});
   }
  };
 }
 function syncFit(settings){
  $('lens').value=String(settings.lens);
  $('swap-eyes').checked=settings.swap;
 }
 root.TombMac={mount,createInspection,syncFit};
})(window);
