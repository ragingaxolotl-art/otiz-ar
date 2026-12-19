/* Rendering choices for the student game. The Mac page keeps its own lighting. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TombDisplay=api;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 // Match the test's fractions of the CSS viewport, including on high-DPI displays.
 function scale(outside,clearing,inspecting,playing){
  return inspecting||playing||outside&&!clearing?1:.9;
 }

 function createInspection(T,camera){
  // The camera sees layer 3 separately, after the room. Both lights stay
  // relative to the viewer, so the object stays readable from every side.
  const fill=new T.AmbientLight(0xffffff,Math.PI*.76);
  const key=new T.DirectionalLight(0xffffff,Math.PI*.31);
  key.position.set(-2,3,4);
  fill.layers.set(3);key.layers.set(3);
  camera.add(fill,key,key.target);

  const materials=new Map();
  function display(source){
   let copy=materials.get(source);
   if(!copy){
    copy=source.clone();
    copy.fog=false;
    copy.toneMapped=false;
    // These artifacts already have the surface colors baked into their maps.
    // Keep texture, normal detail, vertex colors and transparency, without
    // self-illumination, a bright reflection cube or sharp white highlights.
    if(copy.emissive){copy.emissiveIntensity=0;copy.emissiveMap=null;}
    if('envMap' in copy)copy.envMap=null;
    if(copy.isMeshStandardMaterial){
     copy.metalness=0;copy.metalnessMap=null;
     copy.roughness=1;copy.roughnessMap=null;
    }
    if(copy.isMeshPhongMaterial)copy.specular.set(0);
    materials.set(source,copy);
   }
   copy.opacity=source.opacity;
   return copy;
  }
  function release(){
   for(const copy of materials.values())copy.dispose();
   materials.clear();
  }
  function render(renderer,scene,eye,groups){
   const originals=[],seen=new Set();
   const mask=eye.layers.mask,autoClear=renderer.autoClear,shadows=renderer.shadowMap.enabled;
   const {background,fog,environment}=scene;
   function replace(source){seen.add(source);return display(source);}
   try{
    for(const group of groups)group.traverse(mesh=>{
     if(!mesh.isMesh)return;
     const material=mesh.material;
     originals.push({mesh,material});
     mesh.material=Array.isArray(material)?material.map(replace):replace(material);
    });
    renderer.autoClear=false;renderer.shadowMap.enabled=false;
    scene.background=null;scene.fog=null;scene.environment=null;
    eye.layers.set(3);renderer.clearDepth();renderer.render(scene,eye);
   }finally{
    for(const {mesh,material}of originals)mesh.material=material;
    eye.layers.mask=mask;renderer.autoClear=autoClear;renderer.shadowMap.enabled=shadows;
    scene.background=background;scene.fog=fog;scene.environment=environment;
    for(const [source,copy]of materials)if(!seen.has(source)){copy.dispose();materials.delete(source);}
   }
  }
  return {render,release};
 }
 return {scale,createInspection};
});
