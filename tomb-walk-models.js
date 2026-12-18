/* Lightweight GLBs keep the source hierarchy and primitive order. Only the
   inspected object borrows original geometry and materials. */
(function(root){
 'use strict';
 root.TombWalkModels={create({T,loader,sourceLoader}){
  const base='assets/egypt/walk-models/';
  const cache=new Map();
  let manifest;
  function meshes(scene){
   const list=[];scene.traverse(o=>{if(o.isMesh)list.push(o);});return list;
  }
  function loadAsync(url){
   if(!cache.has(url)){
    manifest??=fetch(base+'manifest.json?v=rooms-2').then(r=>{
     if(!r.ok)throw Error('Walking models unavailable');
     return r.json();
    }).catch(error=>{manifest=null;throw error;});
    const task=manifest.then(async files=>{
     const file=files[url.split('?')[0]];
     if(!file)return root.ArtifactModelLoader.load(loader,url);
     const result=await loader.loadAsync(base+file.name+'?v=rooms-1');
     meshes(result.scene).forEach((o,index)=>{o.userData.walkSource={url,index};});
     return result;
    });
    cache.set(url,task.catch(error=>{cache.delete(url);throw error;}));
   }
   return cache.get(url);
  }
  function dispose(sources){
   const resources=new Set();
   for(const source of sources)for(const o of source){
    resources.add(o.geometry);
    for(const m of [o.material].flat()){
     resources.add(m);
     for(const t of Object.values(m))if(t?.isTexture)resources.add(t);
    }
   }
   for(const r of resources)r.dispose();
  }
  async function inspect(item,current){
   const display=meshes(item.model).filter(o=>o.userData.walkSource);
   if(!display.length)return;
   const urls=[...new Set(display.map(o=>o.userData.walkSource.url))],sources=new Map();
   try{
    for(const url of urls){
     if(!current())return;
     const original=await root.ArtifactModelLoader.load(sourceLoader,url);
     sources.set(url,meshes(original.scene));
    }
    if(!current())return;
    const swaps=display.map(o=>{
     const {url,index}=o.userData.walkSource,full=sources.get(url)[index];
     if(!full)throw Error('The original model has a different hierarchy');
     return {o,full,geometry:o.geometry,material:o.material};
    });
    for(const {o,full}of swaps){
     o.geometry=full.geometry;o.material=full.material;
     for(const m of [o.material].flat())m.envMapIntensity=.12;
    }
    item.releaseOriginal=()=>{
     for(const {o,geometry,material}of swaps){o.geometry=geometry;o.material=material;}
     dispose(sources.values());item.releaseOriginal=null;
    };
   }finally{if(!item.releaseOriginal||!current())dispose(sources.values());}
  }
  return {loadAsync,inspect,parse:(...args)=>loader.parse(...args)};
 }};
})(window);
