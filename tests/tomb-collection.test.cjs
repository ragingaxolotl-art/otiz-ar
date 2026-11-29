const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {create,readTiming}=require('../tomb-collection.js');
// A real Three scene verifies transforms, independent book copies, ray targeting,
// native mixer progression and removal of just the currently collected layer.
async function setup({attach=true,openingGate=null}={}){
 const T=await import('./fixtures/three-r170.mjs');
 class Element{constructor(){this.hidden=false;this.disabled=false;this.style={setProperty(){}};this.classList={add(){},remove(){}};this.children=[];}setAttribute(){}append(...v){this.children.push(...v);}click(){return this.onclick?.();}}
 const ids={};global.document={getElementById:id=>ids[id]??=new Element(),createElement:()=>new Element(),body:new Element()};global.localStorage={getItem(){return null;},setItem(){}};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.01,30);scene.add(camera);
 const box=(name,x,y,z,w=.8,h=.2,d=2)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial());m.name=name;m.position.set(x,y,z);return m;};
 const root=new T.Group();root.name='coffin-assembly';scene.add(root);let parent=root;
 for(const [i,e]of require('../tomb-collection.js').coffins.entries()){if(i){const group=new T.Group();group.name=e.node;parent.add(group);parent=group;}parent.add(box(e.body,0,.7-i*.1,0,.8-i*.1,.2,2-i*.2),box(e.lid,0,.85-i*.1,0,.8-i*.1,.1,2-i*.2));}
 const mummy=new T.Group();mummy.name='fully-wrapped-mummy';parent.add(mummy);mummy.add(box('wrappings',0,.4,0,.35,.2,1));
 for(const [name,x]of [['gold-mask-over-wrapped-head-and-shoulders',-.2],['crook-and-flail-on-wrappings',.2]]){const m=new T.Group();const shape=new T.Mesh(name.startsWith('crook')?new T.BoxGeometry(.08,.006,.1):new T.SphereGeometry(.08),new T.MeshStandardMaterial());if(name.startsWith('crook'))shape.rotation.x=Math.PI/2;m.add(shape);m.name=name;m.position.set(x,.7,.4);mummy.add(m);}
 const layers=['207','237','238','239'].map((n,i)=>({id:'burial-shrine-'+n+'-ai',name:'Shrine '+i})).concat([{id:'stone-sarcophagus',name:'Stone sarcophagus'},{id:'nested-coffins-ai'}]);
 const exhibits=layers.slice(0,4).map(e=>{const group=new T.Group(),model=box(e.id,0,1,0,3,2,4);group.add(model);scene.add(group);return{def:e,group,model,ready:true};});exhibits.push({def:{id:'nested-coffins-ai'},model:root,group:root,ready:true});
 const stone=box('stone',0,.6,0,1,.4,2.5);stone.visible=false;scene.add(stone);let burialStage=0;
 const burialLayers={layers,stoneObjects:[stone],openContainer(){this.reveal(layers[burialStage+1].id);},setCutaway(){},remove(id){if(id==='stone-sarcophagus')stone.visible=false;else exhibits.find(e=>e.def.id===id).group.visible=false;},reveal(id){burialStage=layers.findIndex(e=>e.id===id);exhibits.slice(0,4).forEach((e,i)=>e.group.visible=i===burialStage);stone.visible=burialStage===4;}};
 const entries=new Map(),notebook={add:e=>entries.set(e.id,e),open(){}};
 const character=new T.Group(),hips=new T.Group();hips.name='mixamorigHips';character.add(hips);
 for(const side of ['Left','Right']){const arm=new T.Group(),hand=new T.Group();arm.name='mixamorig'+side+'ForeArm';hand.name='mixamorig'+side+'Hand';arm.position.set(side==='Left'?-.15:.15,1.2,.4);arm.add(hand);hips.add(arm);const up=new T.Group(),leg=new T.Group(),foot=new T.Group();up.name='mixamorig'+side+'UpLeg';leg.name='mixamorig'+side+'Leg';foot.name='mixamorig'+side+'Foot';up.position.set(side==='Left'?-.1:.1,.9,0);leg.position.set(0,-.4,.05);foot.position.set(0,-.4,-.05);hips.add(up);up.add(leg);leg.add(foot);}
 const loader={async loadAsync(){return{scene:character,animations:[new T.AnimationClip('Step_Forward_and_Push',4,[new T.NumberKeyframeTrack('.position[z]',[0,.8,4],[0,0,1.4])]),new T.AnimationClip('Idle_11',1,[new T.NumberKeyframeTrack('.position[z]',[0,1],[0,0])])]};}};
 let pauses=0,resumes=0;
 const c=create({THREE:T,scene,camera,loader,burialLayers,notebook,openingGate,pause:()=>pauses++,resume:()=>resumes++});if(attach)c.attach(exhibits);const tick=()=>{scene.updateMatrixWorld(true);c.update(.05,{near:true,enabled:true});};tick();
 const until=(predicate)=>{for(let i=0;i<1500&&!predicate();i++)tick();assert.ok(predicate(),'sequence must reach the requested state');};
 return {T,c,ids,entries,exhibits,mummy,camera,scene,tick,until,get pauses(){return pauses;},get resumes(){return resumes;}};
}
test('moving the packed burial assembly is immediate and leaves opening available',async()=>{
 let moved=false,moves=0;const openingGate={canOpen:()=>moved,canTransport:()=>!moved,transport:()=>{moved=true;moves++;return true;}};
 const s=await setup({openingGate}),{c,ids,entries}=s;assert.equal(ids['collection-action'].textContent,'Move burial assembly outside');
 ids['collection-action'].click();assert.equal(moves,1);assert.equal(c.busy,false);assert.equal(c.stage,0);assert.equal(entries.size,0,'Moving a full container does not collect or remove its contents');
 assert.equal(ids['collection-action'].textContent,'Open Shrine 0');assert.equal(s.pauses,0,'There is no collection-card delay before the transfer');
});
test('collecting sticks while burial assets are loading finishes and returns movement control',async()=>{
 const s=await setup({attach:false}),{T,c,ids,entries}=s,item=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());let removals=0;
 assert.equal(c.ready,false);
 assert.equal(c.collectArtifact({id:'throwing-sticks-ai',name:'Throwing sticks'},item,()=>removals++,{autoConfirm:true}),true);
 for(let i=0;i<100&&c.busy;i++)c.update(.05,{near:false,enabled:false});
 assert.equal(c.busy,false,'artifact collection must not wait for unrelated burial assets');
 assert.equal(s.pauses,1);assert.equal(s.resumes,1);assert.equal(removals,1);assert(entries.has('throwing-sticks-ai'));assert.equal(item.visible,false);assert.equal(ids['collection-card'].hidden,true);
 c.attach(s.exhibits);s.tick();assert.equal(c.busy,false);assert.equal(c.collectArtifact({id:'throwing-sticks-ai'},item),false);assert.equal(entries.size,1);
});
test('saved approved timing survives reopening and clamps invalid values',()=>{
 const timing=readTiming({getItem:()=>JSON.stringify({slamDuration:.7,speed:999,dropDuration:-1})});assert.equal(timing.slamDuration,.7);assert.equal(timing.speed,2);assert.equal(timing.dropDuration,.2);assert.equal(timing.cameraFadeOut,.35);
});
test('manual and automatic cards remain visible for two extra seconds before continuing',async()=>{
 for(const autoConfirm of[false,true]){
  const {T,c,ids,entries,tick,until}=await setup(),item=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  c.collectArtifact({id:'card-hold',name:'Card hold check'},item,()=>{},{autoConfirm});
  for(let i=0;i<13;i++)tick();assert.equal(ids['collection-card'].hidden,false);assert.equal(ids['collection-confirm'].hidden,true);assert.equal(entries.size,0,'old card timing must no longer continue');
  for(let i=0;i<38;i++)tick();assert.equal(entries.size,0);assert.equal(ids['collection-confirm'].hidden,true);
  for(let i=0;i<3;i++)tick();if(!autoConfirm){assert.equal(ids['collection-confirm'].hidden,false);ids['collection-confirm'].click();}until(()=>!c.busy);assert.equal(entries.size,1);
 }
});
test('containers stay locked until their descendants are collected; opening never adds to the book',async()=>{
 const {T,c,ids,entries,exhibits,mummy,camera,scene,tick,until}=await setup();
 for(let i=0;i<5;i++){assert.equal(ids['collection-empty'].disabled,true);await ids['collection-action'].click();tick();assert.equal(entries.size,0,'opening a box is not collection');assert.equal(c.stage,i+1);}
 for(let i=0;i<3;i++){await ids['collection-action'].click();until(()=>c.state==='reveal');ids['collection-action'].click();until(()=>!ids['collection-confirm'].hidden);assert.equal(ids['collection-confirm'].textContent,'Open lid');ids['collection-confirm'].click();until(()=>c.stage===6+i);assert.equal(c.thirdPerson,false);assert.equal(entries.size,0,'opening a coffin is not collection');assert.ok(exhibits[4].model.getObjectByName(['outer-hollow-case','middle-hollow-case','inner-hollow-case'][i]).visible,'nonempty coffin case stays in the tomb');}
 assert.equal(c.stage,8);assert.ok(mummy.visible);assert.equal(ids['collection-empty'].disabled,true);
 for(const [i,name]of ['gold-mask-over-wrapped-head-and-shoulders','crook-and-flail-on-wrappings'].entries()){scene.updateMatrixWorld(true);const node=mummy.getObjectByName(name);camera.position.set(0,1.2,2);camera.lookAt(node.getWorldPosition(camera.position.clone()));tick();assert.ok(c.aimedItem);await ids['collection-action'].click();until(()=>!ids['collection-confirm'].hidden);ids['collection-confirm'].click();ids['collection-confirm'].click();until(()=>!c.busy);assert.equal(entries.size,1+i);assert.equal(node.visible,false);if(i===0){assert.ok(mummy.visible);assert.equal(ids['collection-empty'].disabled,true);}}
 until(()=>!mummy.visible);
 const order=['inner-coffin-ai','middle-coffin-ai','outer-coffin-ai','stone-sarcophagus','burial-shrine-239-ai','burial-shrine-238-ai','burial-shrine-237-ai','burial-shrine-207-ai'];
 for(const [i,id]of order.entries()){await ids['collection-action'].click();until(()=>!ids['collection-confirm'].hidden);ids['collection-confirm'].click();until(()=>!c.busy);assert.ok(entries.has(id));assert.equal(entries.size,3+i);}
 for(const [id,lid,body]of [['outer-coffin-ai','outer-lid','outer-hollow-case'],['middle-coffin-ai','middle-lid','middle-hollow-case'],['inner-coffin-ai','inner-lid','inner-hollow-case']]){const copy=entries.get(id).source();assert.ok(copy.getObjectByName(lid),'book keeps the complete lid after it falls');assert.ok(copy.getObjectByName(body));}
 assert.equal(exhibits[0].group.visible,false);assert.equal(entries.get('burial-shrine-207-ai').source().material.opacity,1);assert.equal(entries.size,10);
 const stoneCopy=entries.get('stone-sarcophagus').source();let visibleStoneMeshes=0;stoneCopy.traverse(o=>{if(o.isMesh&&o.visible)visibleStoneMeshes++;});assert.ok(visibleStoneMeshes,'The book must show stone surfaces that were hidden inside the unopened burial assembly');
 const staff=entries.get('crook-staff-ai'),staffCopy=staff.source().clone(true);staffCopy.quaternion.premultiply(new T.Quaternion().setFromEuler(new T.Euler(...staff.analysisRotation)));const staffSize=new T.Box3().setFromObject(staffCopy).getSize(new T.Vector3());assert.ok(staffSize.y>staffSize.z*5,'The crook and flail must open with their broad face visible, rather than edge-on');
});
test('loose tomb items use the slam, enter the book once, and leave the world',async()=>{
 const {T,c,ids,entries,tick,until}=await setup(),item=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());let removals=0;
 assert.equal(c.collectArtifact({id:'loose',name:'Loose artifact',room:'treasury'},item,()=>removals++),true);assert.equal(entries.size,0);assert.equal(c.collectArtifact({id:'other'},item),false,'one collection at a time');until(()=>!ids['collection-confirm'].hidden);ids['collection-confirm'].click();until(()=>!c.busy);assert.equal(entries.size,1);assert.equal(entries.get('loose').room,'treasury');assert.equal(item.visible,false);assert.equal(removals,1);assert.equal(c.collectArtifact({id:'loose'},item),false);
});
test('nested canopic finds use existing collection-card artwork',async()=>{
 for(const id of ['canopic-heads','canopic-chest','canopic-wood']){
  const {T,c,ids}=await setup(),item=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
  assert.equal(c.collectArtifact({id,name:id},item),true);
  assert(fs.existsSync(require('node:path').resolve(__dirname,'..',ids['collection-art'].src)),id+' collection card must use an existing illustration');
 }
});
test('an explicit Collect request completes while the inspected object remains held',async()=>{
 const {T,c,entries}=await setup(),item=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());let removed=0;
 item.rotation.y=.8;assert.equal(entries.size,0);assert(item.visible,'Inspection and rotation leave the item visible');
 c.collectArtifact({id:'inspected',name:'Inspected item'},item,()=>removed++,{autoConfirm:true});
 for(let i=0;i<100&&c.busy;i++)c.update(.05,{near:false,enabled:false});
 assert.equal(c.busy,false);assert(entries.has('inspected'));assert.equal(item.visible,false);assert.equal(removed,1);
 assert.notEqual(entries.get('inspected').source(),item,'The book keeps an independent complete model');
});
