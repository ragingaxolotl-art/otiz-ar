/* Keep progress paused and visible while the browser restores its WebGL context. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombGraphicsRecovery=api;})(typeof window==='object'?window:globalThis,()=>{'use strict';
 function create({canvas,pause=()=>false,restore=()=>{},show=()=>{},schedule=setTimeout,cancel=clearTimeout}){let lost=false,previous,timer;
  function onLost(event){event.preventDefault();if(lost)return;lost=true;previous=pause();show(true,'The browser paused 3D graphics. Waiting to restore your current view…');timer=schedule(()=>{if(lost)show(true,'Graphics have not recovered yet. Use Reload game to try again.');},8000);}
  function onRestored(){if(!lost)return;cancel(timer);try{restore(previous);lost=false;show(false,'');}catch{show(true,'Graphics could not recover. Use Reload game to try again.');}}
  canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);return{get lost(){return lost;},dispose(){cancel(timer);canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);}};
 }
 // Release GPU handles while the previous context is still the owner.
 // Three.js keeps the CPU data for the next draw. Shared geometry and
 // materials can occur in several cached rooms and the inspection camera.
 function release(roots){
  const objects=new Set(),resources=new Set();
  const visit=o=>{
   if(objects.has(o))return;
   objects.add(o);
   // Three owns separate matrix and color buffers on the instanced mesh.
   // Detach their old renderer callbacks without erasing morph data.
   if(o.isInstancedMesh){
    o.dispatchEvent({type:'dispose'});
    if(o.morphTexture)resources.add(o.morphTexture);
   }
   if(o.geometry)resources.add(o.geometry);
   if(o.skeleton?.boneTexture)resources.add(o.skeleton.boneTexture);
   if(!o.material)return;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||resources.has(m))continue;
    resources.add(m);
    for(const t of Object.values(m))if(t?.isTexture)resources.add(t);
   }
  };
  for(const root of roots)root?.traverse?.(visit);
  for(const resource of resources)resource.dispose?.();
 }
 return{create,release};
});
