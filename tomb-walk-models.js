/* The Chromebook has a walking copy and a separate inspection budget.
   Both preserve node order so a lid, hinge or selected item keeps its pose. */
(function(root){
 'use strict';
 // Store compressed bytes until the player starts the opening. Decompress
 // once at that point, and keep relative resources based at the original URL.
 const packages=new Map([
  ['assets/egypt/chrome-v1/adventurer.glb','adventurer'],
  ['assets/egypt/walkthrough/study-coffins.glb','coffins']
 ]);
 function packedFile(url){
  return transfer('opening-transfer',packages.get(url.split('?')[0]));
 }
 // These eight study copies keep every mesh and material. Their embedded maps
 // have already been decoded at the school profile's inspection sizes.
 const studyFiles=new Map(['silver-trumpet','silver-trumpet-core','guardian-statue-ai',
  'guardian-khat-ai','scarab-ring-ai','scarab-bracelet'].map(id=>['assets/egypt/models/'+id+'.glb',id]));
 studyFiles.set('assets/egypt/models/carter-50-user/model.parts.json','carter-50-chest-user');
 studyFiles.set('assets/egypt/models/cow-head-user/model.parts.json','cow-head-264-user');
 function transfer(folder,name){
  if(!name||!root.DecompressionStream||!root.Blob?.prototype.stream)return null;
  return {
   async get(options,progress){
    const response=await fetch('assets/egypt/'+folder+'/'+name+'.bin.gz?v=1',options);
    if(!response.ok)return null;
    const total=Number(response.headers?.get('Content-Length'));
    if(progress&&total>0&&response.body&&root.TransformStream&&!response.headers.get('Content-Encoding')){
     let loaded=0;
     const stream=response.body.pipeThrough(new root.TransformStream({
      transform(chunk,controller){
       loaded+=chunk.byteLength;progress({loaded,total});controller.enqueue(chunk);
      }
     }));
     return new Response(stream).blob();
    }
    return response.blob();
   },
   async unpack(blob){
    // Some servers set Content-Encoding and the browser already decoded it.
    const header=new Uint8Array(await blob.slice(0,4).arrayBuffer());
    let buffer;
    if(header[0]===31&&header[1]===139){
     const stream=blob.stream().pipeThrough(new root.DecompressionStream('gzip'));
     buffer=await new Response(stream).arrayBuffer();
    }else if(header[0]===103&&header[1]===108)buffer=await blob.arrayBuffer();
    if(!buffer||buffer.byteLength<20)return null;
    const glb=new DataView(buffer);
    if(glb.getUint32(0,true)!==0x46546c67||glb.getUint32(4,true)!==2||glb.getUint32(8,true)!==buffer.byteLength)return null;
    return buffer;
   }
  };
 }
 root.TombWalkModels={packedFile,create({T,loader,sourceLoader,school=()=>false}){
  const base='assets/egypt/walk-models/';
  const chrome='assets/egypt/chrome-v1/';
  const models='assets/egypt/models/';
  const bookModels='paper-inventory/models/';
  let chariotFolder=models;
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
  // The room and walking caches own the decoded model. Keeping its parser
  // also retains the full GLB and the intermediate buffers used to read it.
  // Leave inspection and game files alone so they can be reopened offline.
  const retryFiles=new Set();
  // The portrait needs its own meshes and materials. Defer releasing
  // these five source files only until their first independent fitting.
  const pieces=new Map(Object.keys(root.RangerRegalia?.pieces||{}).map(id=>[id,base+id+'.glb?v=rooms-1']));
  const awaitingFit=new Set(pieces.values());
  async function loadEquipment(id){
   const src=pieces.get(id);
   if(!src)throw Error('Unknown piece of equipment');
   const result=await decodeModel(loader,src,undefined,false);
   awaitingFit.delete(src);
   return result;
  }
  async function loadResident(decoder,url,onProgress){
   // The school renderer limits the five wall and floor maps to 512px.
   // Serve their exact decoded pixels without fetching the larger originals.
   if(url.split('?')[0]==='assets/egypt/walkthrough/tomb-rooms.glb'&&school()&&root.createImageBitmap){
    const pack=transfer('inspection-transfer','tomb-rooms');
    if(pack)try{
     const file=await pack.get({priority:'high'},onProgress);
     const bytes=file&&await pack.unpack(file);
     if(bytes){
      const base=url.slice(0,url.lastIndexOf('/')+1);
      const {parser,...decoded}=await new Promise((resolve,reject)=>decoder.parse(bytes,base,resolve,reject));
      return decoded;
     }
    }catch{/* Keep the original room available when a smaller copy fails. */}
   }
   return decodeModel(decoder,url,onProgress,false);
  }
  // Guide actors leave the scene when the player walks away. Keep the
  // four small files so they can be recreated without a network connection.
  function loadGuide(url){return decodeModel(loader,url,undefined,true);}
  async function decodeModel(decoder,url,onProgress,keepFile){
   let model;
   if(retryFiles.has(url)){
    // A network notice or a partial transfer can arrive with HTTP 200.
    // Revalidate that file on the user's next attempt, then parse it once.
    const response=await fetch(url,{cache:'reload'});
    if(!response.ok)throw Error('The model is still unavailable.');
    const bytes=await response.arrayBuffer(),basePath=url.slice(0,url.lastIndexOf('/')+1);
    model=await new Promise((resolve,reject)=>decoder.parse(bytes,basePath,resolve,reject));
    if(keepFile)T.Cache?.add?.(url,bytes);
    retryFiles.delete(url);
   }else{
    try{model=await decoder.loadAsync(url,onProgress);}
    catch(error){
     if(T.Cache?.get?.(url) instanceof ArrayBuffer){
      T.Cache.remove(url);retryFiles.add(url);
     }
     throw error;
    }
   }
   if(!school())return model;
   if(!keepFile)T.Cache?.remove?.(url);
   if(!model.parser)return model;
   const {parser,...decoded}=model;
   return decoded;
  }
  function loadAsync(url){
   if(!cache.has(url)){
    manifest??=fetch(base+'manifest.json?v=rooms-2').then(r=>{
     if(!r.ok)throw Error('Walking models unavailable');
     return r.json();
    }).catch(error=>{manifest=null;throw error;});
    const task=manifest.then(async files=>{
     const key=url.split('?')[0],file=files[key],preview=previews.get(key);
     if(!file&&!preview)return key.endsWith('.glb')?loadResident(loader,url):root.ArtifactModelLoader.load(loader,url);
     const src=preview?chrome+preview+'-preview.glb':base+file.name+'?v=rooms-1';
     const result=awaitingFit.has(src)?await decodeModel(loader,src,undefined,true):await loadResident(loader,src);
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
  // Hold one small transfer per successful study in this tab only. Reopen
  // offline by decoding it again. GPU textures and meshes still get released.
  const studyTransfers=new Map(),repairStudies=new Set();
  function originalDetail(decoder,url){
   // Retain the file for offline returns. Reparse it independently for
   // every inspection, including both versions of the chariot file.
   return school()&&T.Cache&&url.split('?')[0].endsWith('.glb')?
    decodeModel(decoder,url,undefined,true):root.ArtifactModelLoader.load(decoder,url);
  }
  async function loadStudy(url,name,decoder,current){
   const pack=name&&school()&&root.createImageBitmap&&transfer('inspection-transfer',name);
   if(pack&&!T.Cache?.get?.(url)){
    try{
     const file=studyTransfers.get(name)??await pack.get(repairStudies.has(name)?{cache:'reload'}:undefined);
     if(file&&current()){
      const bytes=await pack.unpack(file);
      if(bytes&&current()){
       const base=url.slice(0,url.lastIndexOf('/')+1);
       const decoded=await new Promise((resolve,reject)=>decoder.parse(bytes,base,resolve,reject));
       studyTransfers.set(name,file);
       repairStudies.delete(name);
       return decoded;
      }
      if(current())repairStudies.add(name);
     }
    }catch{
     // A blocked or malformed transfer can still use the original model.
     studyTransfers.delete(name);
     repairStudies.add(name);
    }
    if(!current())return null;
    if(url.endsWith('.parts.json')&&root.ArtifactModelLoader.parts){
     // When the small package is blocked, keep the verified original
     // pieces together so a later offline visit can use the same decoder.
     const chunks=await root.ArtifactModelLoader.parts(url);
     if(!current())return null;
     const source=new Blob(chunks);
     const bytes=await pack.unpack(source);
     if(!bytes)throw Error('Incomplete exhibit detail');
     if(!current())return null;
     const decoded=await new Promise((resolve,reject)=>decoder.parse(bytes,'',resolve,reject));
     studyTransfers.set(name,source);
     repairStudies.delete(name);
     return decoded;
    }
   }
   return originalDetail(decoder,url);
  }
  function loadPortrait(url){return loadStudy(url,'ranger-portrait',loader,()=>true);}
  async function inspectionSource(url,current){
   const key=url.split('?')[0];
   if(key!==models+'chariot-ai.glb')return loadStudy(url,studyFiles.get(key),sourceLoader,current);
   const load=path=>originalDetail(sourceLoader,path);
   // The book ships the identical six meshes. Retry there only on failure
   // and reuse the working path for the wheels and assembled chariot.
   const file=url.slice(models.length),folder=chariotFolder;
   try{return await load(folder+file);}
   catch(error){
    if(!current())throw error;
    const alternate=folder===models?bookModels:models;
    const original=await load(alternate+file);
    chariotFolder=alternate;
    return original;
   }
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
     const original=await inspectionSource(url,current);
     if(!original)return;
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
  return {loadAsync,loadResident,loadGuide,loadEquipment,inspect,loadPortrait,hasDetail:id=>embedded.has(id),isCabinetItem:id=>selectable.has(id),isHeadrest:id=>id.startsWith('headrest-')&&selectable.has(id),parse:(...args)=>loader.parse(...args)};
 }};
})(window);
