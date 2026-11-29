const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const base=path.resolve(__dirname,'../outputs/tomb-main-integration'),F=require('../tomb-transport.js'),C=require('../tomb-terrain-core.js');
test('the original stair landing meets the same-height exterior without a fall or step',()=>{
 const top=F.toExterior(2.45,-21.25),outside=F.toExterior(2.45,-21.6);
 assert.equal(top.x,0);assert.equal(F.anchor.y,4.96);assert(Math.abs(C.groundHeight(outside.x,outside.z))<.01);
 for(let z=-21.35;z>=-26;z-=.05){const p=F.toExterior(2.45,z);assert(Math.abs(F.anchor.y+C.groundHeight(p.x,p.z)-4.96)<.01);}
 const center=F.toWorld(0,0,49);assert.equal(center.x,F.clearing.x);assert.equal(center.z,F.clearing.z);
});
test('opening is locked indoors and while carrying, and placement requires the outdoor clearing',()=>{
 let s=F.initial();assert(!F.canOpen(s));assert.strictEqual(F.transition(s,'place',true),s);
 s=F.transition(s,'collect');assert.equal(s.phase,'carrying');assert(!F.canOpen(s));assert(!F.atClearing(-3.3765,-3.3678));assert.strictEqual(F.transition(s,'place',false),s);
 assert(F.atClearing(F.clearing.x,F.clearing.z));s=F.transition(s,'place',true);assert(F.canOpen(s));assert.strictEqual(F.transition(s,'collect'),s);
});
test('the transport panel remains available while carrying but leaves indoor controls clear after placement',()=>{
 const inside=F.initial(),carrying=F.transition(inside,'collect'),placed=F.transition(carrying,'place',true);
 assert.equal(F.panelVisible(inside,false),false);assert.equal(F.panelVisible(carrying,false),true);assert.equal(F.panelVisible(placed,false),false);
 for(const state of [inside,carrying,placed])assert.equal(F.panelVisible(state,true),true);
 assert.equal(F.panelVisible(carrying,true,false),false);
});
test('runtime geometry validation proves every closed enclosure fits inside the next cavity',()=>{
 const report=JSON.parse(fs.readFileSync(path.join(base,'nesting-validation.json')));assert(report.passed);assert.equal(report.pairs.length,4);
 for(const p of report.pairs){assert.equal(p.trianglesInsideCavity,0);assert(p.trianglesTested>10000);assert(p.minimumGapM>=.0149);assert(p.clearanceM.top>.0249);}
});
test('the actual connected sarcophagus and coffin assembly fit at their outdoor positions',()=>{
 const r=JSON.parse(fs.readFileSync(path.join(base,'geometry-validation.json')));assert(r.passed);assert(r.stoneFitsInnermostShrine);assert(r.coffinAssemblyWithinSarcophagusBounds);
 [1.62,1.48,2.76].forEach((v,i)=>assert(Math.abs(r.stoneDimensionsM[i]-v)<.0001));
});
test('the connected book URL resolves to the local inventory and its analysis bridge',()=>{
 const text=fs.readFileSync(path.resolve(__dirname,'../tomb-notebook.js'),'utf8'),url=text.match(/frame.src='([^']+)'/)[1].split('?')[0],root=path.resolve(__dirname,'..');
 assert(fs.existsSync(path.join(root,url,'index.html')));const book=fs.readFileSync(path.join(root,url,'inventory.js'),'utf8');assert(book.includes('tomb-book-sync'));assert(book.includes('TombBookBridge'));
});
test('the main tomb entry loads the exterior and book without preview-folder dependencies',()=>{
 const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'tomb.html'),'utf8'),main=fs.readFileSync(path.join(root,'tomb.js'),'utf8');
 for(const file of['tomb-terrain-core.js','tomb-terrain.js','burial-containers.js','tomb-transport.js','tomb-exterior.js','artifact-inspection.js']){assert(html.includes(file));assert(fs.existsSync(path.join(root,file)));}
 assert(main.includes('window.TombExterior.create'));assert(!html.includes('outputs/tomb-exterior-preview'));assert(!main.includes('ConnectedExterior'));assert(main.includes('openingGate:'));
});
