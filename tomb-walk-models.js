/* The Chromebook has a walking copy and a separate inspection budget.
   Both preserve node order so a lid, hinge or selected item keeps its pose. */
(function(root){
 'use strict';
 root.TombWalkModels={create({T,loader,sourceLoader}){
  const base='assets/egypt/walk-models/';
  const chrome='assets/egypt/chrome-v1/';
  const models='assets/egypt/models/';
  const inspections=new Map([
   [models+'funerary-bed-ai.glb','funerary-bed-ai'],
   [models+'diadem-ai.glb','diadem-ai'],
   [models+'anubis-user/model.parts.json','anubis-replica'],
   [models+'403-headrest-cabinet.glb','headrest-cabinet']
  ]);
  const previews=new Map();
  for(const {id,file} of root.HeadrestCabinet?.items||[]){
   previews.set(models+file,id);
   inspections.set(models+file,id);
  }
  for(const {id,file} of root.PaintedChestContents?.items||[]){
   previews.set(file,id);
   inspections.set(file,id);
  }
  const embedded=new Set(inspections.values());
  const selectable=new Set(previews.values());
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
     const key=url.split('?')[0],file=files[key],preview=previews.get(key);
     if(!file&&!preview)return root.ArtifactModelLoader.load(loader,url);
     const result=await loader.loadAsync(preview?chrome+preview+'-preview.glb':base+file.name+'?v=rooms-1');
     // The indexed painted chest retains all 46,676 source triangles and UVs.
     // ArtifactDetail supplies its 2048px painting directly on inspection.
     if(key===models+'painted-chest-opening.glb'&&file.before===file.after)return result;
     const target=inspections.get(key);
     const inspectURL=target?chrome+target+'.glb':url;
     meshes(result.scene).forEach((o,index)=>{o.userData.walkSource={url:inspectURL,index,preview:!!preview};});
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
   // The floating previews stay small, including on subsequent pickups.
   // Only the separate copy of the selected cabinet item gets upgraded.
   const selected=selectable.has(item.def?.id);
   const display=meshes(item.model||item.group).filter(o=>{
    const source=o.userData.walkSource;
    return source&&!!source.preview===selected;
   });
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
  return {loadAsync,inspect,hasDetail:id=>embedded.has(id),isCabinetItem:id=>selectable.has(id),isHeadrest:id=>id.startsWith('headrest-')&&selectable.has(id),parse:(...args)=>loader.parse(...args)};
 }};
})(window);
