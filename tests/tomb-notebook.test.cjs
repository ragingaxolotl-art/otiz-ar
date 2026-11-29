const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(){
 class Element{constructor(){this.attributes={};this.events={};this.contentWindow={postMessage:(data,origin)=>messages.push({data,origin})};}getAttribute(k){return this.attributes[k]||this[k];}addEventListener(k,f){this.events[k]=f;}showModal(){this.open=true;}close(){this.open=false;this.events.close?.();}focus(){}}
 const ids={},messages=[],events={},document={getElementById:id=>ids[id]??=new Element(),addEventListener(k,f){events['document:'+k]=f;},querySelector(){return null;}};
 const window={location:{origin:'https://tomb.example',href:'https://tomb.example/otiz-ar/tomb.html'},addEventListener(k,f){events[k]=f;}};vm.runInNewContext(fs.readFileSync(require.resolve('../tomb-notebook.js'),'utf8'),{window,document,URL});
 let sourceCalls=0,opens=0,closes=0;const source={original:true};
 const book=window.TombNotebook.create({catalog:[{id:'chest',name:'Chest',placement:{room:'antechamber'},note:'Secret find details',source:()=>{sourceCalls++;return source;}},{id:'mask',name:'Mask',room:'burial'}],onOpen(){opens++;},onClose(){closes++;}});
 const receive=(data,source=ids['pixel-book-frame'].contentWindow,origin=window.location.origin)=>events.message({data,source,origin});
 return {book,ids,messages,receive,window,events,source,sourceCalls:()=>sourceCalls,opens:()=>opens,closes:()=>closes};
}
test('the shared pixel book receives authoritative finds and pauses/resumes once per opening',()=>{
 const r=setup();r.book.open();r.book.open();assert.equal(r.opens(),1);assert.match(r.ids['pixel-book-frame'].src,/paper-inventory\/\?tomb=1/);
 r.receive({kind:'tomb-book-ready'});const initial=r.messages.find(m=>m.data.kind==='tomb-book-sync').data;
 assert.equal(initial.entries.length,5);assert(initial.entries.every(e=>!e.collected));assert.equal(initial.entries[0].note,undefined);assert.equal(r.sourceCalls(),0);
 assert(r.book.add({id:'chest',name:'Chest',note:'Collected details'}));assert.equal(r.book.add({id:'chest',name:'Chest'}),false);assert.equal(r.book.count,1);
 const sync=r.messages.filter(m=>m.data.kind==='tomb-book-sync').at(-1).data;assert.equal(sync.entries[0].room,'antechamber');assert.equal(sync.entries[0].note,'Collected details');assert(sync.entries[0].collected);
 r.book.open('chest');assert.equal(r.messages.at(-1).data.id,'chest');r.receive({kind:'tomb-book-close'});assert.equal(r.closes(),1);assert.equal(r.messages.at(-1).data.kind,'tomb-book-hide');
});
test('untrusted windows cannot close the book or access uncollected model sources',()=>{
 const r=setup();r.book.open();r.receive({kind:'tomb-book-ready'},{},'https://tomb.example');assert.equal(r.messages.length,0);
 r.receive({kind:'tomb-book-ready'},undefined,'https://other.example');assert.equal(r.messages.length,0);
 assert.equal(r.window.TombBookBridge.getSource('chest'),null);assert.equal(r.window.TombBookBridge.getSource('unknown'),null);assert.equal(r.sourceCalls(),0);
 r.book.add({id:'chest'});assert.equal(r.window.TombBookBridge.getSource('chest'),r.source);assert.equal(r.sourceCalls(),1);
 r.receive({kind:'tomb-book-close'},{},'https://tomb.example');assert(r.ids['field-notebook'].open);assert.equal(r.closes(),0);
});
test('all nested canopic parts and later discoveries enter the same collection once',()=>{
 const r=setup();for(const id of ['canopic-heads','canopic-chest','canopic-wood','stone-sarcophagus']){assert(r.book.add({id,name:id,room:'treasury'}));assert.equal(r.book.add({id}),false);}
 assert.equal(r.book.count,4);assert.equal(r.book.total,6);assert.match(r.ids['notebook-open'].textContent,/4\/6/);
});
test('book source links resolve from the tomb page instead of its nested inventory iframe',()=>{
 const r=setup();r.book.open();r.receive({kind:'tomb-book-ready'});
 r.book.add({id:'chest',url:'assets/egypt/models/chest.source.json'});
 r.book.add({id:'mask',url:'https://example.org/model'});
 const sync=r.messages.filter(m=>m.data.kind==='tomb-book-sync').at(-1).data;
 assert.equal(sync.entries.find(e=>e.id==='chest').source,'https://tomb.example/otiz-ar/assets/egypt/models/chest.source.json');
 assert.equal(sync.entries.find(e=>e.id==='mask').source,'https://example.org/model');
});
test('inspector clones own geometry, materials and textures without altering the archived original',async()=>{
 const T=await import('./fixtures/three-r170.mjs'),texture=new T.Texture(),geometry=new T.BoxGeometry(),material=new T.MeshStandardMaterial({map:texture}),source=new T.Group();source.add(new T.Mesh(geometry,material),new T.Mesh(geometry,material));source.layers.set(2);
 const js=fs.readFileSync(require.resolve('../outputs/paper-inventory-prototype/inventory.js'),'utf8');const context={window:{parent:{TombBookBridge:{getSource:()=>source}}}};
 vm.runInNewContext(js.slice(js.indexOf('function cloneCollectedModel('),js.indexOf('function syncTombCollection('))+';this.clone=cloneCollectedModel;',context);
 const copy=context.clone('chest');assert.notEqual(copy.children[0].geometry,geometry);assert.notEqual(copy.children[0].material,material);assert.notEqual(copy.children[0].material.map,texture);assert.equal(copy.children[0].geometry,copy.children[1].geometry);assert.equal(copy.children[0].material,copy.children[1].material);assert.equal(copy.children[0].geometry.attributes.position.array instanceof Float32Array,false,'Buffers must belong to the viewer window, not the parent window');assert.equal(copy.layers.mask,1);assert.equal(source.layers.mask,4);
 let disposed=0;geometry.addEventListener('dispose',()=>disposed++);material.addEventListener('dispose',()=>disposed++);texture.addEventListener('dispose',()=>disposed++);copy.children[0].geometry.dispose();copy.children[0].material.dispose();copy.children[0].material.map.dispose();assert.equal(disposed,0);
});
