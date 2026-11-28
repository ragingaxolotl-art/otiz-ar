/* Light for held artifacts belongs to their inspection pass, independently of the tomb. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArtifactInspection=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 function create({THREE:T}){
  const faces=Array.from({length:6},(_,face)=>{
   const size=32,data=new Uint8Array(size*size*4);
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const strip=Math.exp(-(((x/size-.3)/.12)**2)),light=(face===2?.9:face===3?.46:.6)+strip*.25-y/size*.06,v=Math.round(Math.min(1,light)*255),i=(y*size+x)*4;
    data[i]=data[i+1]=data[i+2]=v;data[i+3]=255;
   }
   const texture=new T.DataTexture(data,size,size);texture.needsUpdate=true;return texture;
  });
  const environment=new T.CubeTexture(faces);environment.colorSpace=T.SRGBColorSpace;environment.needsUpdate=true;
  const materials=new Map();
  function displayMaterial(source){
   if(!materials.has(source)){
    const copy=source.clone();copy.fog=false;
    if(copy.emissive){copy.emissive.copy(source.color||new T.Color(1,1,1));copy.emissiveMap=source.map||null;copy.emissiveIntensity=.45;}
    if(copy.isMeshStandardMaterial||copy.isMeshPhongMaterial){copy.envMap=environment;copy.envMapIntensity=1;}
    copy.needsUpdate=true;materials.set(source,copy);
   }
   return materials.get(source);
  }
  function render(renderer,scene,camera,groups,draw){
   const originals=[],seen=new Set(),previous={environment:scene.environment,fog:scene.fog,intensity:scene.environmentIntensity,exposure:renderer.toneMappingExposure,shadows:renderer.shadowMap?.enabled};
   for(const group of groups.filter(Boolean))group.traverse(mesh=>{if(!mesh.isMesh)return;const material=mesh.material;originals.push({mesh,material});const replace=m=>{seen.add(m);return displayMaterial(m);};mesh.material=Array.isArray(material)?material.map(replace):replace(material);});
   scene.environment=environment;scene.environmentIntensity=1;scene.fog=null;renderer.toneMappingExposure=1;if(renderer.shadowMap)renderer.shadowMap.enabled=false;
   try{return draw();}finally{
    for(const {mesh,material}of originals)mesh.material=material;
    scene.environment=previous.environment;scene.environmentIntensity=previous.intensity;scene.fog=previous.fog;renderer.toneMappingExposure=previous.exposure;if(renderer.shadowMap)renderer.shadowMap.enabled=previous.shadows;
    for(const [source,copy]of materials)if(!seen.has(source)){copy.dispose();materials.delete(source);}
   }
  }
  function release(){for(const material of materials.values())material.dispose();materials.clear();}
  return{render,release,dispose(){release();environment.dispose();faces.forEach(t=>t.dispose());}};
 }
 return{create};
});
