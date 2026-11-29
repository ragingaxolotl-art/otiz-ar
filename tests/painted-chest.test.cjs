const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Cabinet=require('../headrest-cabinet.js');
test('the painted chest lifts its lid, exposes three selectable finds, and keeps the empty box gated',async()=>{
 const T=await import('./fixtures/three-r170.mjs'),window={};vm.runInNewContext(fs.readFileSync(require.resolve('../painted-chest-contents.js'),'utf8'),{window});const items=window.PaintedChestContents.items;
 const box=new T.Group(),lid=new T.Group();lid.name='removable-lid';box.add(new T.Mesh(new T.BoxGeometry(.61,.3,.43),new T.MeshStandardMaterial()),lid);lid.add(new T.Mesh(new T.BoxGeometry(.61,.14,.43),new T.MeshStandardMaterial()));
 const loader={async loadAsync(url){if(url==='box.glb')return{scene:box};return{scene:new T.Mesh(new T.BoxGeometry(.1,.3,.05),new T.MeshStandardMaterial())};}};
 const c=Cabinet.create({THREE:T,loader,baseUrl:'',boxFile:'box.glb',boxId:'painted-chest',boxName:'Carter 21 · Painted chest',contents:items,lidNode:'removable-lid',lidMotion:'lift'});await c.init();assert.equal(c.empty,false);c.open();await new Promise(setImmediate);
 for(let i=0;i<100;i++)c.update(i*50,.05);assert(lid.position.y>.27);assert(lid.position.x>.31);assert.equal(lid.rotation.x,0,'The removable lid lifts instead of rotating around a hinge');assert(c.items.every(i=>i.ready));
 for(const [i,item]of items.entries()){assert(c.select(item.id));assert.equal(c.state.selected,item.id);assert.equal(c.inspectTarget().def.id,item.id);assert.equal(c.inspectTarget().group.visible,true);c.inspectTarget().group.visible=false;assert(c.collect(item.id));assert.equal(c.empty,i===items.length-1);}
 const closed=c.sourceBox().getObjectByName('removable-lid');assert.equal(closed.position.y,0);assert.equal(closed.position.x,0);assert(lid.position.y>.27,'The book copy cannot close the live lid');
 c.close();for(let i=0;i<100;i++)c.update(6000+i*50,.05);assert(lid.position.y<.001);assert(lid.position.x<.001);
});
test('the original cabinet retains its four supported headrest IDs',()=>{
 assert.equal(Cabinet.items.length,4);let state=Cabinet.transition({open:false,selected:'box'},'open');state=Cabinet.transition(state,'select','headrest-blue');assert.equal(state.selected,'headrest-blue');assert.strictEqual(Cabinet.transition(state,'select','unknown'),state);
});
