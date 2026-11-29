const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),C=require('../chariot-assembly.js');
test('collected parts animate to original assembled coordinates exactly once',async()=>{
 const T=await import('./fixtures/three-r170.mjs');
 class E{constructor(){this.children=[];this.hidden=false;this.disabled=false;this.ids=new Map();}append(...e){this.children.push(...e);}setAttribute(){}querySelector(id){if(!this.ids.has(id))this.ids.set(id,new E());return this.ids.get(id);}getContext(){return{fillRect(){},strokeRect(){},fillText(){}};}}
 const host=new E();global.document={createElement:()=>new E(),getElementById:()=>host};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();camera.position.set(-11,1.65,-53.3);scene.add(camera);const found=new Set(),completed=[];
 const a=C.create({T,scene,camera,height:()=>0,isCollected:id=>found.has(id),onVisit(){},onFind(){},onComplete:(entry,source)=>completed.push({entry,source})});
 const b=fs.readFileSync('assets/egypt/models/chariot-ai.glb'),jn=b.readUInt32LE(12),d=JSON.parse(b.subarray(20,20+jn)),bin=b.subarray(28+jn),source=new T.Group();
 function read(i){const x=d.accessors[i],v=d.bufferViews[x.bufferView],size=x.type==='VEC3'?3:x.type==='VEC2'?2:1,bytes=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);return x.componentType===5126?new Float32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)):new Uint32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));}
 function make(i){const n=d.nodes[i];let m;if(n.mesh===undefined)m=new T.Group();else{const p=d.meshes[n.mesh].primitives[0],g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(read(p.attributes.POSITION),3));g.setIndex(new T.BufferAttribute(read(p.indices),1));m=new T.Mesh(g,new T.MeshStandardMaterial());}m.name=n.name;if(n.translation)m.position.fromArray(n.translation);for(const j of n.children||[])m.add(make(j));return m;}
 for(const i of d.nodes[0].children)source.add(make(i));
 a.attach(source);scene.updateMatrixWorld(true);a.update(.05,{outside:true});assert.equal(a.fit(C.parts[0].id),false);
 for(const p of C.parts)found.add(p.id);a.update(.05,{outside:true});assert.equal(a.fit(C.parts[2].id),false);
 for(const p of C.parts){scene.updateMatrixWorld(true);assert.equal(a.fit(p.id),true);a.update(.5,{outside:true,paused:true});assert.equal(a.fitted.includes(p.id),false);for(let i=0;i<30;i++){scene.updateMatrixWorld(true);a.update(.05,{outside:true});}assert.equal(a.fitted.includes(p.id),true);}
 assert.equal(completed.length,1);assert.equal(completed[0].source.children.length,3);assert.equal(a.fit(C.parts[0].id),false);assert.equal(completed.length,1);let meshCount=0;completed[0].source.traverse(m=>{if(m.isMesh)meshCount++;});assert.equal(meshCount,6,'all six editable meshes remain in the finished three-part assembly');
 const assembly=a.group.children[0];scene.updateMatrixWorld(true);
 for(const p of C.parts){const original=source.getObjectByName(p.node),placed=assembly.getObjectByName(p.node);assert.ok(placed);assert.ok(placed.position.distanceTo(original.position.clone().multiplyScalar(C.scale))<1e-5,p.name+' original joint');assert.ok(placed.quaternion.angleTo(new T.Quaternion())<1e-6,p.name+' original orientation');assert.ok(original.visible);}
});
