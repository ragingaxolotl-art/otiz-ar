const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../tomb.js'),'utf8');
test('exhibit viewpoints ignore hidden contents but reject a different visible artifact in front',async()=>{
 const T=await import('./fixtures/three-r170.mjs'),scene=new T.Scene();
 const exhibit=(id,z)=>{const group=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(.5,.5,.5),new T.MeshBasicMaterial());group.position.z=z;group.add(mesh);scene.add(group);return{def:{id},group,ready:true,mesh};};
 const hidden=exhibit('hidden',1),target=exhibit('selected',0);hidden.mesh.visible=false;
 const context={T,scene,exhibits:[hidden,target],picking:{configure:r=>r},window:{TombCollection:require('../tomb-collection.js')}};
 vm.runInNewContext(source.slice(source.indexOf(' function clearTeachingView('),source.indexOf(' function visitExhibit('))+';this.check=clearTeachingView;',context);
 const eye=new T.Vector3(0,0,2),goal=new T.Vector3();
 assert.equal(context.check(eye,goal,target),true,'hidden submeshes must not prevent visiting the selected artifact');
 hidden.mesh.visible=true;assert.equal(context.check(eye,goal,target),false,'the viewpoint must not point at a different visible artifact');
});
test('approaching the next coffin outside resolves the elevated excavation floor',async()=>{
 const T=await import('./fixtures/three-r170.mjs'),player=new T.Vector3();let floorGuess;
 const ctx={player,bodyHeight:1.75,bodyRadius:.24,exteriorLink:{canOpen:()=>true,height:()=>5.2},resolveFloor:(x,z,guess)=>{floorGuess=guess;return guess===5.2?5.2:NaN;},collisionWorld:{clear:()=>true},eyeHeight:()=>1.6,updateCamera(){}};
 const start=source.indexOf('approach:goal=>'),end=source.indexOf('\n  changed:',start);
 vm.runInNewContext('this.approach=({'+source.slice(start,end)+'}).approach;',ctx);
 ctx.approach({x:2.45,y:6,z:-67});
 assert.equal(floorGuess,5.2);assert.equal(ctx.foot,5.2);assert(Math.abs(player.y-6.8)<1e-8);assert(Math.abs(player.z+68.7)<1e-8);assert.equal(ctx.jumpState.grounded,true);
});
test('Treasury comparison figures and chest stay in front of the actual rear wall',async()=>{
 const T=await import('./fixtures/three-r170.mjs'),placement=require('../egypt-tomb-placements.js'),triangles=require('./fixtures/tomb-world.json');
 const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(triangles.flat(2),3)),room=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));room.updateMatrixWorld(true);
 for(const id of ['shawabti-nedjem','shawabti-ramose','shawabti-psamtik','shawabti-horudja','shawabti-nesi-qa-shu','ankhesenamun-chest']){
  const {display:{pos:[x,z]}}=placement.entries.find(e=>e.id===id),eye=new T.Vector3(x,1.6,z+1.5),goal=new T.Vector3(x,.15,z),delta=goal.clone().sub(eye),ray=new T.Raycaster(eye,delta.clone().normalize(),.03,delta.length()-.03);
  assert.equal(ray.intersectObject(room).length,0,id+' must have an unobstructed view from inside the Treasury');
 }
});
