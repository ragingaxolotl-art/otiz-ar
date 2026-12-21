/* Compact display meshes. Full source geometry is retained for inspection. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombModelLOD=api;})(typeof window==='object'?window:globalThis,()=>{'use strict';
 function compact(T,full,reduced){
  const remap=new Map(),vertices=[],mapped=new Uint32Array(reduced.length);for(let i=0;i<reduced.length;i++){const original=reduced[i];if(!remap.has(original)){remap.set(original,vertices.length);vertices.push(original);}mapped[i]=remap.get(original);}
  const lite=new T.BufferGeometry();for(const [name,attribute]of Object.entries(full.attributes)){const array=attribute.isInterleavedBufferAttribute?attribute.data.array:attribute.array,stride=attribute.isInterleavedBufferAttribute?attribute.data.stride:attribute.itemSize,offset=attribute.isInterleavedBufferAttribute?attribute.offset:0,dense=new array.constructor(vertices.length*attribute.itemSize);for(let i=0;i<vertices.length;i++)for(let k=0;k<attribute.itemSize;k++)dense[i*attribute.itemSize+k]=array[vertices[i]*stride+offset+k];const copy=new T.BufferAttribute(dense,attribute.itemSize,attribute.normalized);copy.name=attribute.name;copy.gpuType=attribute.gpuType;lite.setAttribute(name,copy);}
  lite.setIndex(new T.BufferAttribute(vertices.length<=65535?new Uint16Array(mapped):mapped,1));lite.boundingBox=full.boundingBox?.clone()||null;lite.boundingSphere=full.boundingSphere?.clone()||null;lite.name=full.name+' · walking display';return lite;
 }
 function create({THREE:T,enabled=false,base='assets/egypt/display-lods/',loadJSON=url=>fetch(url).then(r=>{if(!r.ok)throw Error('LOD manifest unavailable');return r.json();}),loadBuffer=async url=>{const r=await fetch(url);if(!r.ok)throw Error('LOD data unavailable');return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();},digest=bytes=>crypto.subtle.digest('SHA-256',bytes)}){
  let active=enabled,manifest;const pending=new WeakMap(),records=new Map(),inspected=new WeakSet(),buffers=new Map();
  function choose(mesh,record){mesh.geometry=active&&!inspected.has(mesh)?record.lite:record.full;}
  async function geometry(full){if(pending.has(full))return pending.get(full);const job=(async()=>{
   const p=full.attributes.position,index=full.index;if(!p||p.itemSize!==3||!index||index.count<24000||full.groups.length||Object.values(full.morphAttributes||{}).some(a=>a.length))return null;
   // Most room and terrain meshes have no alternate display copy. Reject
   // those by size before copying any arrays. Still match candidates exactly.
   manifest??=loadJSON(base+'manifest.json?v=20261207-2').catch(()=>({entries:{}}));
   const {entries}=await manifest;
   if(!Object.values(entries).some(e=>e.vertices===p.count&&e.originalCount===index.count))return null;
   const bytes=new Uint8Array(4*(p.count*3+index.count));
   const positions=new Float32Array(bytes.buffer,0,p.count*3);
   const indices=new Uint32Array(bytes.buffer,positions.byteLength);
   if(!p.isInterleavedBufferAttribute&&p.array instanceof Float32Array)positions.set(p.array);
   else for(let i=0;i<p.count;i++){positions[i*3]=p.getX(i);positions[i*3+1]=p.getY(i);positions[i*3+2]=p.getZ(i);}
   if(!index.isInterleavedBufferAttribute&&!index.normalized)indices.set(index.array);
   else for(let i=0;i<index.count;i++)indices[i]=index.getX(i);
   const key=Array.from(new Uint8Array(await digest(bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   const entry=entries[key];if(!entry||entry.vertices!==p.count||entry.originalCount!==index.count)return null;
   if(!buffers.has(entry.file))buffers.set(entry.file,loadBuffer(base+entry.file));const data=await buffers.get(entry.file);if(!Number.isInteger(entry.count)||entry.count<3||entry.count%3||entry.offset%4||entry.offset+entry.count*4>data.byteLength)return null;const reduced=new Uint32Array(data,entry.offset,entry.count);for(const i of reduced)if(i>=p.count)return null;
   return{full,lite:compact(T,full,reduced)};
  })().catch(()=>null);pending.set(full,job);return job;}
  async function prepare(root){if(!active)return;const jobs=[];root.traverse(mesh=>{if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.isInstancedMesh)return;if(records.has(mesh)){choose(mesh,records.get(mesh));return;}jobs.push(geometry(mesh.geometry).then(record=>{if(record){records.set(mesh,record);choose(mesh,record);}}));});await Promise.all(jobs);}
  function set(value){active=!!value;for(const [mesh,record]of records)choose(mesh,record);}
  function inspect(root,value){root.traverse(mesh=>{if(!mesh.isMesh)return;if(value)inspected.add(mesh);else inspected.delete(mesh);const record=records.get(mesh);if(record)choose(mesh,record);});}
  return{prepare,set,inspect,source:mesh=>records.get(mesh)?.full||mesh.geometry,get count(){return records.size;}};
 }
 return{create,compact};
});
