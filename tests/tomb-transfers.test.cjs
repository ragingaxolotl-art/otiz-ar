const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('tomb.js','utf8');

function setup(response=()=>new Response('model')){
 const idle=[],calls=[],parsed=[],loaded=[];
 const context={
  window:{requestIdleCallback:start=>idle.push(start)},navigator:{connection:{}},document:{hidden:false},
  areas:{active:'outside'},Rooms:require('../tomb-rooms.js'),exteriorLink:{canOpen:()=>false},
  fetch:async(url,options)=>{calls.push([url,options.priority]);return response(url);}
 };
 const loader={
  parse(buffer,base,resolve){parsed.push(Buffer.from(buffer).toString());resolve('from blob')},
  loadAsync(url){loaded.push(url);return Promise.resolve('normal load')}
 };
 vm.runInNewContext(source.slice(source.indexOf(' function clearingFile('),source.indexOf(' function showRoom('))+
  '\nthis.actor=clearingActor;this.coffins=clearingCoffins;',context);
 return {context,idle,calls,parsed,loaded,loader};
}

test('the connected tomb starts low-priority transfers only when visible and allowed',async()=>{
 const {context:c,idle,calls,parsed,loaded,loader}=setup();
 c.queueClearingFiles();assert.equal(idle.length,0);
 c.areas.active='antechamber';
 c.navigator.connection.saveData=true;c.queueClearingFiles();assert.equal(idle.length,0);
 c.navigator.connection={effectiveType:'slow-2g'};c.queueClearingFiles();assert.equal(idle.length,0);
 c.navigator.connection={};c.queueClearingFiles();c.queueClearingFiles();assert.equal(idle.length,1);
 c.document.hidden=true;await idle.shift()();assert.equal(calls.length,0);
 c.document.hidden=false;c.queueClearingFiles();assert.equal(calls.length,0);
 await idle.shift()();c.queueClearingFiles();await idle.shift()();
 assert.deepEqual(calls.map(([url,priority])=>[url.split('/').at(-1),priority]),
  [['study-coffins.glb?v=chrome-1','low'],['adventurer.glb','low']]);
 assert.deepEqual(parsed,[],'no model parsing in a playable frame');
 assert.equal(await c.coffins.open(loader),'from blob');assert.equal(await c.actor.open(loader),'from blob');
 assert.deepEqual(parsed,['model','model']);assert.deepEqual(loaded,[]);
});

test('an immediate move shares the in-flight file and never requests its companion twice',async()=>{
 let release;
 const {context:c,idle,calls,loader,loaded}=setup(()=>new Promise(done=>{release=done}));
 c.areas.active='burial';c.queueClearingFiles();const warm=idle.shift()();
 const pending=c.coffins.open(loader);
 assert.equal(await c.actor.open(loader),'normal load');
 release(new Response('model'));await warm;
 assert.equal(await pending,'from blob');
 assert.equal(calls.length,1);assert.equal(loaded.length,1);
 assert.match(calls[0][0],/study-coffins/);assert.match(loaded[0],/adventurer/);
});

test('a failed transfer falls back to the ordinary GLB loader and leaves retries available',async()=>{
 const {context:c,idle,loader,loaded}=setup(url=>{
  if(url.includes('coffins'))throw Error('connection lost');
  return new Response(null,{status:503});
 });
 c.areas.active='corridor';c.queueClearingFiles();await idle.shift()();
 for(const item of [c.coffins,c.actor])assert.equal(await item.open(loader),'normal load');
 assert.equal(loaded.length,2);
});

test('the game, playtester and performance tester all use the packaged mask tab icon',()=>{
 for(const name of ['tomb.html','tomb-test.html','tomb-playtest.html']){
  const page=fs.readFileSync(name,'utf8');
  const tags=page.match(/<link [^>]*rel="icon"[^>]*>/g)||[];
  assert.equal(tags.length,1,name);
  assert.match(tags[0],/href="paper-inventory\/icons\/mask\.png"/);
 }
 assert.equal(fs.readFileSync('paper-inventory/icons/mask.png').toString('ascii',1,4),'PNG');
});

test('opening prepares only missing animated bounds before the model is shown',async()=>{
 const events=[],loader={},file={scene:{
  updateMatrixWorld(force){assert(force);events.push('matrices')},
  traverse(visit){
   visit({isSkinnedMesh:true,boundingSphere:null,computeBoundingSphere(){events.push('bounds')}});
   visit({isSkinnedMesh:true,boundingSphere:{},computeBoundingSphere(){assert.fail('should use the cached sphere')}});
   visit({isSkinnedMesh:false,computeBoundingSphere(){assert.fail('static parts need no extra work')}});
  }
 }};
 const ctx={loader,clearingActor:{open:async l=>{assert.equal(l,loader);events.push('load');return file}}};
 vm.runInNewContext(source.slice(source.indexOf(' async function loadOpeningModel('),source.indexOf(' let warmingClearing=')),ctx);
 assert.equal(await ctx.loadOpeningModel(),file);
 assert.deepEqual(events,['load','matrices','bounds']);
});
