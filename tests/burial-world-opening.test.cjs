const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {create}=require('../burial-world-opening.js');
async function setup(){
 const T=await import('./fixtures/three-r170.mjs'),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.4,.01,300);camera.position.set(4,8,-62);scene.add(camera);
 const data=await require('./fixtures/adventurer-rig.cjs')(T);data.animations.push(T.AnimationClip.parse(JSON.parse(fs.readFileSync('assets/characters/motions/pull-heavy-object.clip.json','utf8'))));const {actor}=data;scene.add(actor);
 const mesh=(w,h,d)=>new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial()),dimensions=[[3.63,2.98,5.265],[2.75,2.35,4.03],[2.29,2.08,3.565],[1.81,1.92,3.09]];
 const shrines=dimensions.map(([w,h,d],index)=>{const g=new T.Group();g.name='Shrine '+index;g.position.set(2.45,5,-67);g.rotation.y=Math.PI;const shell=mesh(w,h,d);shell.position.y=h/2;g.add(shell);for(const [i,name]of ['left','right'].entries()){const hinge=new T.Group();hinge.name='shrine-door-'+name+'-hinge';hinge.position.set((i===0?-1:1)*w*.45,0,d/2);const leaf=mesh(w*.45,h*.85,.035);leaf.position.set((i===0?1:-1)*w*.225,h*.45,0);hinge.add(leaf);g.add(hinge);}scene.add(g);return g;});
 const stone=mesh(1.62,1.48,2.76);stone.position.set(2.45,5+.16+.74,-67);scene.add(stone);const lid=mesh(1.68,.14,2.82);lid.position.set(2.45,5+.16+1.48+.07,-67);lid.name='stone-sarcophagus-lid';lid.userData.stoneLid=true;scene.add(lid);const coffins=mesh(.8,.8,2.25);coffins.position.set(2.45,5+.16+.45,-67);scene.add(coffins);
 const flags=[],statuses=[],arrivals=[];let pauses=0,resumes=0;const layers={shrineObjects:shrines,stoneObjects:[stone,lid],coffinObject:coffins,setWorldOpening:v=>flags.push(['world',v]),setOpeningActive:v=>flags.push(['active',v])};
 let failActor=false;const opening=create({THREE:T,scene,camera,burialLayers:layers,actorProvider:async()=>{if(failActor)throw Error('Character load failed');return data;},groundHeight:()=>5,pause:()=>pauses++,resume:()=>resumes++,onStatus:s=>statuses.push(s),onComplete:(p,c)=>arrivals.push([p.clone(),c.clone()])});
 async function run(index){opening.setSpeed(1);let settled=false;const pending=opening.open(index).then(v=>{settled=true;return v;});await Promise.resolve();await Promise.resolve();assert(opening.active);opening.update(.05);assert(actor.visible);assert.equal(settled,false,'Progress waits for the character action');for(let i=0;i<2000&&opening.active;i++)opening.update(.05);assert.equal(opening.active,false);return pending;}
 return{T,scene,camera,actor,data,layers,opening,run,statuses,arrivals,flags,shrines,stone,lid,coffins,failActorProvider(){failActor=true;},get pauses(){return pauses;},get resumes(){return resumes;}};
}
test('all four actual shrines open both doors and pull their nested contents fully clear',async()=>{
 const s=await setup();for(let i=0;i<4;i++){const original=s.shrines[i],before=original.position.clone();assert.equal(await s.run(i),i+1);const r=s.opening.lastResult;assert.equal(r.kind,'shrine');assert.equal(r.doors.length,2);assert(r.doors.every(d=>Math.abs(d.angleRadians)>Math.PI/2));assert(r.pullClearance>.3);assert(original.position.distanceTo(before)<1e-8,'The empty shrine stays behind');assert.equal(s.layers.shrineObjects[i],original,'The actual world object is retained');assert(original.visible);assert.equal(s.actor.visible,false);}
 assert.equal(s.arrivals.length,4);assert.equal(s.pauses,4);assert.equal(s.resumes,4);assert(s.statuses.some(t=>t.includes('Pulling')));const position=s.coffins.position.clone();assert.equal(await s.opening.open(3),4);assert(s.coffins.position.equals(position),'Repeated Open cannot pull a completed layer twice');
});
test('the actual stone lid lifts, moves horizontally and remains entirely outside its case',async()=>{
 const s=await setup(),before=s.lid.position.clone();assert.equal(await s.run(4),5);const r=s.opening.lastResult;assert.equal(r.kind,'stone');assert(r.lidRise>0);assert(r.lidCleared);assert(r.lidHorizontalTravel>1.4);assert(s.lid.position.z>before.z+1.4);const caseBox=new s.T.Box3().setFromObject(s.stone),lidBox=new s.T.Box3().setFromObject(s.lid);assert(lidBox.min.z>caseBox.max.z+.1);assert(lidBox.min.y>=5);assert(s.lid.visible,'The removed lid remains a separate visible world object');assert(s.coffins.visible);assert(r.coffinsOutsideStone);assert(r.coffinClearance>.4);const coffinsBox=new s.T.Box3().setFromObject(s.coffins);assert(coffinsBox.max.z<caseBox.min.z-.4,'The nested coffins are outside the stone case before Record unlocks');assert(s.statuses.some(t=>t.includes('Shoving')));assert(s.statuses.some(t=>t.includes('completely off')));
});
test('a missing door rejects safely without advancing or leaving the character active',async()=>{
 const s=await setup(),door=s.shrines[1].getObjectByName('shrine-door-left-hinge');door.removeFromParent();const positions=s.shrines.map(o=>o.position.clone());await assert.rejects(s.opening.open(1),/missing its hinged doors/);assert.equal(s.opening.active,false);assert.equal(s.actor.visible,false);s.shrines.forEach((o,i)=>assert(o.position.equals(positions[i])));assert.equal(s.flags.at(-1)[1],false);
});
test('a later character-load failure preserves previously completed opening actions',async()=>{
 const s=await setup();await s.run(0);const positions=s.shrines.map(o=>o.position.clone()),rotations=s.shrines.map(o=>o.getObjectByName('shrine-door-left-hinge').quaternion.clone());s.failActorProvider();await assert.rejects(s.opening.open(1),/Character load failed/);assert.equal(s.opening.active,false);s.shrines.forEach((o,i)=>{assert(o.position.equals(positions[i]));assert(o.getObjectByName('shrine-door-left-hinge').quaternion.equals(rotations[i]));});assert.equal(await s.opening.open(0),1);
});
test('the game uses the in-world controller in its main frame and shared current character',()=>{
 const game=fs.readFileSync('tomb.js','utf8'),html=fs.readFileSync('tomb.html','utf8'),collection=fs.readFileSync('tomb-collection.js','utf8');assert.match(game,/BurialWorldOpening.create/);assert.match(game,/burialOpening.update\(dt\)/);assert.match(game,/if\(burialOpening\?\.active\)return/);assert.match(html,/burial-character-action.js/);assert.match(html,/burial-world-opening.js/);assert.match(collection,/outputs\/adventurer-hands-remade\/adventurer-hands-rigged.glb/);assert(!fs.readFileSync('burial-world-opening.js','utf8').includes('showModal'));
});

test('door opening follows a backward arc while facing the moving door, then uses native turns and walking',async()=>{
 const s=await setup(),pending=s.opening.open(0);await Promise.resolve();await Promise.resolve();const hinge=s.shrines[0].getObjectByName('shrine-door-left-hinge'),pivot=hinge.getWorldPosition(new s.T.Vector3()),radii=[];let backward=0,previous=null;
 for(let i=0;i<6000&&s.opening.active;i++){
  s.opening.update(.025);const status=s.statuses.at(-1),position=s.actor.position.clone();
  if(status==='Opening the left door…'){
   radii.push(Math.hypot(position.x-pivot.x,position.z-pivot.z));
   const center=new s.T.Box3().setFromObject(hinge).getCenter(new s.T.Vector3()),toward=center.sub(position).setY(0).normalize(),forward=new s.T.Vector3(0,0,1).applyQuaternion(s.actor.quaternion);assert(forward.dot(toward)>.98,'She keeps facing the moving door');
   if(previous&&position.clone().sub(previous).dot(forward)<-.0001)backward++;
  }
  previous=position;
 }
 assert.equal(s.opening.active,false);await pending;assert(radii.length>30);assert(Math.max(...radii)-Math.min(...radii)<.0001,'Her root follows the hinge arc');assert(backward>20,'The arc is traveled backward');for(const name of ['Walking','Idle_Turn_Left','Idle_Turn_Right','Pull_Heavy_Object'])assert(s.opening.usedClips.includes(name),name+' must actually be sampled');
});
test('pause freezes the actor, doors and extraction until resumed',async()=>{
 const s=await setup(),pending=s.opening.open(0);await Promise.resolve();await Promise.resolve();for(let i=0;i<30;i++)s.opening.update(.05);s.opening.setPaused(true);const before=s.actor.position.clone(),q=s.actor.quaternion.clone(),positions=s.shrines.map(o=>o.position.clone());for(let i=0;i<100;i++)s.opening.update(.05);assert(s.actor.position.equals(before));assert(s.actor.quaternion.equals(q));s.shrines.forEach((o,i)=>assert(o.position.equals(positions[i])));s.opening.setPaused(false);for(let i=0;i<2000&&s.opening.active;i++)s.opening.update(.05);await pending;
});
test('walking between grips clears the open door leaf instead of crossing through it',async()=>{
 const s=await setup(),pending=s.opening.open(0);await Promise.resolve();await Promise.resolve();const hinge=s.shrines[0].getObjectByName('shrine-door-left-hinge'),leaf=hinge.children[0];leaf.geometry.computeBoundingBox();const bounds=leaf.geometry.boundingBox.clone().translate(leaf.position);let samples=0;
 for(let i=0;i<7000&&s.opening.active;i++){
  s.opening.update(.025);if(s.opening.lastResult.doors.length!==1||!s.statuses.at(-1).startsWith('Walking'))continue;
  const local=hinge.worldToLocal(s.actor.position.clone()),withinLeaf=local.x>bounds.min.x-.22&&local.x<bounds.max.x+.22;assert(!withinLeaf||Math.abs(local.z)>.22,'The walking body must clear the open door with space around its free edge');samples++;
 }
 assert.equal(s.opening.active,false);await pending;assert(samples>30);
});
test('Skip cutscene completes every shrine and the separate stone lid without changing collection rules',async()=>{
 const s=await setup();for(let index=0;index<5;index++){const pending=s.opening.open(index);await Promise.resolve();await Promise.resolve();s.opening.update(.05);s.opening.setPaused(true);s.opening.skip();assert.equal(await pending,index+1);assert.equal(s.opening.active,false);assert.equal(s.actor.visible,false);if(index<4){assert.equal(s.opening.lastResult.doors.length,2);assert(s.opening.lastResult.pullClearance>.3);}else {assert(s.opening.lastResult.lidCleared);assert(s.opening.lastResult.coffinsOutsideStone);}}assert.equal(s.pauses,5);assert.equal(s.resumes,5);
});
test('Skip step advances one phase while paused and can then finish normally',async()=>{
 const s=await setup(),pending=s.opening.open(0);await Promise.resolve();await Promise.resolve();s.opening.update(.05);s.opening.setPaused(true);const phase=s.opening.phase;s.opening.skipStep();assert.equal(s.opening.phase,phase+1);assert(s.opening.active);assert(s.opening.paused);s.opening.skip();assert.equal(await pending,1);
});

test('stone lid tips outward after the shove, away from the case and the character',async()=>{
 const s=await setup(),home=s.lid.getWorldQuaternion(new s.T.Quaternion()),pending=s.opening.open(4);await Promise.resolve();await Promise.resolve();let tipped=false;for(let i=0;i<1500&&s.opening.active;i++){s.opening.update(.025);if(s.statuses.at(-1)==='The stone lid tips completely off the case…'){const q=s.lid.getWorldQuaternion(new s.T.Quaternion()).multiply(home.clone().invert());if(q.angleTo(new s.T.Quaternion())>.05){assert(q.x>0,'far rim drops outward instead of rolling back toward the character');tipped=true;}}}await pending;assert(tipped);assert(s.opening.lastResult.lidCleared);
});
