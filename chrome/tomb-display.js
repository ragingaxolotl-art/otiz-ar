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

 // Maps still exported at 4096px that the student renderer downsamples
 // to 2048px. Keep the manifest intact so a failed request can retry the source.
 const prebuilt=new Set(['fan-ai-color.jpg','lotus-ai-color.jpg','throwing-sticks-ai-color.jpg','3f200446827e7f4429f0.jpg']);
 function studyMip(url,width,height){
  if(width!==4096||height!==4096)return null;
  const name=url.split('/').pop();
  return prebuilt.has(name)&&url==='assets/egypt/detail/'+name?'assets/egypt/study-2048/'+name:null;
 }

 function linkDetailMaps(manifest,desktop=false){
  // This image is absent from the shared site directory. Use the student
  // copy and leave the Mac game's manifest and downloads untouched.
  const throne=manifest.artifacts.throne?.materials?.['material-0']?.map;
  if(throne&&!desktop)throne.url='assets/egypt/chrome-v1/throne-color.jpg';
  // The exporter labels a single unnamed material "material-0". GLTFLoader
  // keeps the name empty. Link both keys to the same image on those finds.
  for(const {materials} of Object.values(manifest.artifacts)){
   if(materials?.['material-0']&&Object.keys(materials).length===1)materials['']=materials['material-0'];
  }
  return manifest;
 }

 // Several dark faience figures disappear against the usual teal. Change
 // only the background so that their neutral lighting and patina stay intact.
 function studyColor(id){
  return ['shawabti-nesi-qa-shu','shawabti-nedjem','shawabti-ramose'].includes(id)?0xbdb7a5:0x15353e;
 }

 function fitPaintedLining(root){
  // The scanned box is a little narrower on its right and front faces.
  // Keep the added lining inside the paint, with its five panels joined.
  root.traverse(mesh=>{
   if(!mesh.isMesh||!/^Interior_(floor|end|side)(_|$)/.test(mesh.name))return;
   mesh.scale.set(.96,1,.94);
   mesh.position.set(-.005,0,-.003);
  });
 }

 function softenGlare(shader){
  // Limit the sharpest highlights after sampling the surface's roughness.
  const map='#include <roughnessmap_fragment>';
  shader.fragmentShader=shader.fragmentShader.replace(map,map+'\nroughnessFactor = max(0.47, roughnessFactor);');
 }
 function createInspection(T,camera){
  // Layer 3 is drawn separately. Soft fill keeps the underside visible
  // while the two angled lights pick out the carving as the piece turns.
  const fill=new T.AmbientLight(0xffffff,Math.PI*.52);
  const key=new T.DirectionalLight(0xffffff,Math.PI*.45);
  const rim=new T.DirectionalLight(0xf2f7ff,Math.PI*.28);
  key.position.set(-3,4,4);
  rim.position.set(4,1,-1);
  for(const light of [fill,key,rim])light.layers.set(3);
  camera.add(fill,key,key.target,rim,rim.target);

  const materials=new Map();
  function display(source){
   let copy=materials.get(source);
   if(!copy){
    copy=source.clone();
    copy.fog=false;
    copy.toneMapped=false;
    // Preserve the authored maps. Keep some diffuse color in polished metals
    // because this pass deliberately excludes the room's reflection map.
    if(copy.emissive){copy.emissiveIntensity=0;copy.emissiveMap=null;}
    if('envMap' in copy)copy.envMap=null;
    if(copy.isMeshStandardMaterial){
     copy.metalness*=.45;
     copy.onBeforeCompile=softenGlare;
    }
    if(copy.isMeshPhongMaterial){copy.specular.multiplyScalar(.35);copy.shininess=Math.min(24,copy.shininess);}
    materials.set(source,copy);
   }
   // A high-resolution map may finish while this material is already visible.
   if(source.map&&copy.map!==source.map)copy.map=source.map;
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
 // The Pixel book paints a still image of a 3D object. Schedule work
 // only on changes and combine pointer events that arrive in one frame.
 function createStudyFrames(paint,limited,request=requestAnimationFrame,cancel=cancelAnimationFrame){
  let frame=null,last=-Infinity;
  function queue(){
   if(frame===null)frame=request(tick);
  }
  function tick(time){
   frame=null;
   if(limited()&&time-last<32){queue();return;}
   last=time;
   paint();
  }
  function stop(){
   if(frame!==null)cancel(frame);
   frame=null;last=-Infinity;
  }
  return {queue,stop};
 }
 return {createStudyFrames,scale,studyColor,studyMip,linkDetailMaps,fitPaintedLining,createInspection};
});
