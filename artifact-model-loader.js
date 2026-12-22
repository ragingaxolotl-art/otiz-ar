/* Large embedded GLBs can be published in byte-exact pieces. */
(function(root){
 'use strict';
 // A filtered page can be cached with a 200 response. Retry only the
 // affected manifest or part on the next request, keeping good parts.
 const damaged=new Set();
 async function read(url,options,decode){
  const key=url.href;
  const res=await fetch(url,damaged.has(key)?{...options,cache:'reload'}:options);
  try{
   const value=await decode(res);
   damaged.delete(key);
   return value;
  }catch(error){
   damaged.add(key);
   throw error;
  }
 }
 async function parts(url,options){
  const manifestUrl=new URL(url,document.baseURI);
  const manifest=await read(manifestUrl,options,async response=>{
   if(!response.ok)throw Error('Model manifest unavailable');
   const data=await response.json();
   if(!Array.isArray(data?.parts)||!data.parts.length||
    data.parts.some(p=>!p?.file||!Number.isSafeInteger(p.bytes)||p.bytes<=0)||
    data.parts.reduce((n,p)=>n+p.bytes,0)!==data.bytes)throw Error('Incomplete model');
   return data;
  });
  const chunks=await Promise.all(manifest.parts.map(part=>read(new URL(part.file,manifestUrl),options,async r=>{
   if(!r.ok)throw Error('Model part unavailable: '+part.file);
   const bytes=await r.arrayBuffer();
   if(bytes.byteLength!==part.bytes)throw Error('Incomplete model part: '+part.file);
   return bytes;
  })));
  return chunks;
 }
 async function load(loader,url){
  if(!url.split('?')[0].endsWith('.parts.json'))return loader.loadAsync(url);
  const chunks=await parts(url);
  const bytes=new Uint8Array(chunks.reduce((n,chunk)=>n+chunk.byteLength,0));
  let offset=0;
  for(const chunk of chunks){bytes.set(new Uint8Array(chunk),offset);offset+=chunk.byteLength;}
  return new Promise((resolve,reject)=>loader.parse(bytes.buffer,'',resolve,reject));
 }
 root.ArtifactModelLoader={load,parts};
})(window);
