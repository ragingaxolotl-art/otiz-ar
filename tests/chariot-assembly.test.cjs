const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const C=require('../chariot-assembly.js');
test('parts cannot be fitted before collection or before their supporting parts',()=>{
 const all=C.parts.map(p=>p.id),fitted=[];
 assert.equal(C.canFit(all[0],[],fitted),false);
 assert.equal(C.canFit(all[2],all,fitted),false);
 for(const id of all){assert.equal(C.canFit(id,all,fitted),true);fitted.push(id);assert.equal(C.canFit(id,all,fitted),false);}
 assert.equal(C.nextPart(fitted),null);
});
test('three tomb collectibles preserve the six editable meshes in the supplied golden model',()=>{
 const b=fs.readFileSync(new URL('../assets/egypt/models/chariot-ai.glb',`file://${__filename}`)),doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 assert.equal(doc.meshes.length,6);assert.equal(doc.nodes[0].children.length,3);
 const defs=C.definitions();assert.equal(new Set(defs.map(p=>p.id)).size,3);
 for(const part of defs){const n=doc.nodes.find(n=>n.name===part.node);assert.ok(n,part.node);const nodes=n.children?n.children.map(i=>doc.nodes[i]):[n];for(const mesh of nodes){const p=doc.meshes[mesh.mesh].primitives[0];assert.ok(doc.accessors[p.indices].count>0);assert.ok(p.attributes.TEXCOORD_0!==undefined);}}
 assert.match(doc.asset.extras.sourceFile,/Golden_Pharaoh_Chariot/);
 assert.deepEqual(b,fs.readFileSync(new URL('../paper-inventory/models/chariot-ai.glb',`file://${__filename}`)));
 const assets=JSON.parse(fs.readFileSync('paper-inventory/assets.js','utf8').replace(/^window.PAPER_PREVIEW_ASSETS=/,'').trim().replace(/;$/,''));
 for(const part of defs)assert.ok(fs.existsSync('paper-inventory/'+assets.icons[part.id].split('?')[0]),part.name+' book artwork');
});

test('physical world scale matches Carter 122 wheel measurement',()=>{const record=JSON.parse(fs.readFileSync('assets/egypt/models/chariot-ai.source.json'));const wheel=record.parts.find(p=>p.node==='left-wheel');const diameter=wheel.bounds[1][1]-wheel.bounds[0][1];assert.ok(Math.abs(diameter*C.scale-.92)<1e-9);assert.ok(Math.abs(C.parts.find(p=>p.node==='left-wheel').size-.92)<1e-9);});
