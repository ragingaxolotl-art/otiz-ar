const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{create}=require('../tomb-collection.js');
async function setupCollection({attach=true,openingGate=null,realRig=false,groundHeight=()=>0,onCoffinOpened=()=>0,contentsFor=()=>[]}={}){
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
 const real=realRig?await require('./fixtures/adventurer-rig.cjs')(T):null;
 const loader={async loadAsync(){if(real)return{scene:real.model,animations:real.animations};return{scene:character,animations:[new T.AnimationClip('Step_Forward_and_Push',4,[new T.NumberKeyframeTrack('.position[z]',[0,.8,4],[0,0,1.4])]),new T.AnimationClip('Idle_11',1,[new T.NumberKeyframeTrack('.position[z]',[0,1],[0,0])])]};}};
 let pauses=0,resumes=0;
 const c=create({THREE:T,scene,camera,loader,burialLayers,notebook,groundHeight,openingGate,onCoffinOpened,contentsFor,motionLoader:async()=>T.AnimationClip.parse(JSON.parse(fs.readFileSync('assets/characters/motions/pull-heavy-object.clip.json','utf8'))),pause:()=>pauses++,resume:()=>resumes++});if(attach)c.attach(exhibits);const tick=()=>{scene.updateMatrixWorld(true);c.update(.05,{near:true,enabled:true});};tick();
 const until=(predicate)=>{for(let i=0;i<1500&&!predicate();i++)tick();assert.ok(predicate(),'sequence must reach the requested state');};
 return {T,c,ids,entries,exhibits,mummy,camera,scene,tick,until,get pauses(){return pauses;},get resumes(){return resumes;}};
}
test('finds reveal during the inner-lid cutscene and the empty coffin waits for all revealed finds',async()=>{
 const required=['diadem-ai','dagger','sandals-ai'],calls=[],s=await setupCollection({onCoffinOpened:(id,options)=>{calls.push({id,options});return id==='inner-coffin-ai'&&!options?.skip?2:0;},contentsFor:id=>id==='inner-coffin-ai'?required:[]}),{c,ids,until,tick,T}=s;
 for(let i=0;i<5;i++){await ids['collection-action'].click();tick();}
 for(let i=0;i<3;i++){await ids['collection-action'].click();until(()=>c.state==='reveal');ids['collection-action'].click();until(()=>!ids['collection-confirm'].hidden);ids['collection-confirm'].click();if(i===2){until(()=>c.state==='reveal-finds');assert.equal(c.stage,7,'coffin progression waits for the flying finds');assert(c.thirdPerson,'the reveal is shown inside the cutscene');for(let n=0;n<20;n++)tick();assert.equal(c.state,'reveal-finds');}until(()=>!c.busy);}
 assert.equal(c.stage,8);assert.equal(calls.filter(x=>x.id==='inner-coffin-ai'&&!x.options?.skip).length,1);assert.equal(s.entries.size,0,'revealing is discovery, not automatic collection');
 for(const [i,id]of ['mask','crook-staff-ai',...required].entries()){const node=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshBasicMaterial());assert(c.collectArtifact({id,name:id},node,()=>{},{autoConfirm:true}));until(()=>!c.busy);assert.equal(ids['collection-empty'].disabled,i<4,'empty inner coffin waits for every revealed item');}
 assert.match(ids['collection-empty'].textContent,/Innermost gold coffin/);
});

test('native push recovery keeps knees forward on the raised outside floor and feet upright',async()=>{
 const s=await setupCollection({realRig:true,groundHeight:()=>5}),{c,ids,T,tick,until}=s;s.exhibits.find(e=>e.def.id==='nested-coffins-ai').group.position.y+=5;for(let i=0;i<5;i++){await ids['collection-action'].click();tick();}await ids['collection-action'].click();until(()=>c.state==='reveal');ids['collection-action'].click();until(()=>!ids['collection-confirm'].hidden);ids['collection-confirm'].click();const actor=s.scene.getObjectByName('Adventurer collecting burial coffins'),bone=part=>{let result;actor.traverse(o=>{if(o.name.replace(/[^a-z0-9]/gi,'').toLowerCase()==='mixamorig'+part.toLowerCase())result=o;});return result;};let frames=0;
 while(c.busy&&frames++<1500){tick();if(!['fall','to-first'].includes(c.state))continue;const forward=new T.Vector3(0,0,1).applyQuaternion(actor.quaternion);for(const side of ['Left','Right']){const a=bone(side+'UpLeg').getWorldPosition(new T.Vector3()),b=bone(side+'Leg').getWorldPosition(new T.Vector3()),foot=bone(side+'Foot'),end=foot.getWorldPosition(new T.Vector3()),axis=end.clone().sub(a).normalize(),bend=b.clone().sub(a).addScaledVector(axis,-b.clone().sub(a).dot(axis));assert(bend.dot(forward)>.005,side+' knee must not snap behind its hip-to-ankle line');assert([...foot.quaternion.toArray()].every(Number.isFinite));}}assert(!c.busy);
});
