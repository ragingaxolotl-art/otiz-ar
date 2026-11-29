const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const F=require('../tomb-transport.js'),C=require('../tomb-terrain-core.js');

test('one interaction moves every packed burial layer outside, with a usable arrival position',async()=>{
 const T=await import('./fixtures/three-r170.mjs'),scene=new T.Scene(),camera=new T.PerspectiveCamera();scene.add(camera);
 const ids={},element=()=>({hidden:false,setAttribute(){},innerHTML:''});
 const document={createElement:element,body:{append(){}},getElementById:id=>ids[id]??=element()};
 const window={TombTransport:F,ExteriorCore:C,ExteriorWorld:{create:async()=>({textures:{},surfaceHeight:()=>C.groundHeight(0,49)})},ExteriorContainers:{create:async()=>({items:[]})}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../tomb-exterior.js'),'utf8'),{window,document,performance});
 let position={x:-3,z:-3,feet:0},arrival,rebuilds=0,placed=0;const messages=[];
 const exterior=await window.TombExterior.create({T,scene,camera,player:()=>position,rebuild:()=>rebuilds++,onPlaced:()=>placed++,message:text=>messages.push(text),teleport:(p,goal)=>{position=p;arrival={p,goal};}});
 assert.equal(exterior.collect(),false,'Nothing can move before all layers are attached');
 const exhibits=['207','237','238','239'].map((n,i)=>{const group=new T.Group();group.position.set(-3,1+i*.1,-3);scene.add(group);return{def:{id:'burial-shrine-'+n+'-ai',interaction:'burial-layer'},group,model:new T.Group(),pickBounds:new T.Box3()};});
 const assembly={def:{id:'nested-coffins-ai',interaction:'burial-layer'},group:new T.Group(),pickBounds:new T.Box3()};assembly.group.position.set(-3,.7,-3);exhibits.push(assembly);scene.add(assembly.group);
 const stonePivot=new T.Group();stonePivot.name='aligned-stone-sarcophagus';stonePivot.position.set(-3,.2,-3);scene.add(stonePivot);const stone=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());stonePivot.add(stone);
 exterior.attach(exhibits,{stoneObjects:[stone]});assert.equal(exterior.canOpen(),false);
 assert.equal(exterior.openingGate.transport(),true);
 assert.equal(exterior.state.phase,'placed');assert.equal(exterior.canOpen(),true);assert.equal(exterior.isCarrying(),false);assert.equal(exterior.inspectionGroup,null);
 assert.equal(camera.children.length,0,'No carried miniature remains in the camera');
 for(const e of exhibits){assert.equal(e.group.position.x,F.clearing.x);assert.equal(e.group.position.z,F.clearing.z);}
 assert.equal(stonePivot.position.x,F.clearing.x);assert.equal(stonePivot.position.z,F.clearing.z);
 assert.equal(exhibits[0].group.visible,true);assert(exhibits.slice(1).every(e=>!e.group.visible));assert.equal(stone.visible,false);
 assert.equal(arrival.p.feet,F.anchor.y+C.groundHeight(0,49));assert(exterior.nearBurial(arrival.p.x,arrival.p.z));assert.deepEqual({...arrival.goal},{x:F.clearing.x,y:arrival.p.feet+1.3,z:F.clearing.z});
 assert.equal(rebuilds,1);assert.equal(placed,1);assert.match(messages.at(-1),/moved outside.*Interact with the outermost shrine/);
 const heights=exhibits.map(e=>e.group.position.y);assert.equal(exterior.collect(),false);assert.deepEqual(exhibits.map(e=>e.group.position.y),heights,'Repeated interaction cannot translate the layers twice');
});
