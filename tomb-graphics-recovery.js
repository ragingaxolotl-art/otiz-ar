/* Keep progress paused and visible while the browser restores its WebGL context. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombGraphicsRecovery=api;})(typeof window==='object'?window:globalThis,()=>{'use strict';
 function create({canvas,pause=()=>false,restore=()=>{},show=()=>{},schedule=setTimeout,cancel=clearTimeout}){let lost=false,previous,timer;
  function onLost(event){event.preventDefault();if(lost)return;lost=true;previous=pause();show(true,'The browser paused 3D graphics. Waiting to restore your current view…');timer=schedule(()=>{if(lost)show(true,'Graphics have not recovered yet. Use Reload game to try again.');},8000);}
  function onRestored(){if(!lost)return;cancel(timer);try{restore(previous);lost=false;show(false,'');}catch{show(true,'Graphics could not recover. Use Reload game to try again.');}}
  canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);return{get lost(){return lost;},dispose(){cancel(timer);canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);}};
 }
 return{create};
});
