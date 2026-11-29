const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Core=require('../tomb-core.js'),Pots=require('../pot-game-core.js'),Physics=require('../throwing-course-core.js'),Collision=require('../tomb-collision.js');

// Exercise the shipped input handlers and Three geometry without a WebGL renderer.
async function setup({moving=true}={}){
 const T=await import('./fixtures/three-r170.mjs'),ids=new Map(),handlers=new Map(),storage=new Map();let now=0;
 class Element{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.attributes=new Map();this.events=new Map();this.style={};this.classList={add(){},remove(){}};this.hidden=false;this.value='';this.textContent='';}
  set id(value){this._id=value;ids.set(value,this);}get id(){return this._id;}
  set innerHTML(value){this.html=value;for(const m of value.matchAll(/<([a-z]+)\b[^>]*\bid="([^"]+)"([^>]*)>/g)){const node=new Element(m[1]);node.id=m[2];for(const a of m[3].matchAll(/([a-z-]+)="([^"]*)"/g))node.setAttribute(a[1],a[2]);this.children.push(node);}}
  append(...nodes){this.children.push(...nodes);}remove(){}focus(){}setPointerCapture(){}
  setAttribute(k,v){this.attributes.set(k,String(v));if(k==='value')this.value=String(v);}getAttribute(k){return this.attributes.get(k)??null;}
  querySelectorAll(selector){return selector==='[id]'?this.children.filter(n=>n.id):[];}
  querySelector(selector){if(selector.startsWith('#'))return ids.get(selector.slice(1));this.queries??=new Map();if(!this.queries.has(selector))this.queries.set(selector,new Element());return this.queries.get(selector);}
  get firstElementChild(){return this.children[0]??=new Element();}
  addEventListener(type,fn){const list=this.events.get(type)||[];list.push(fn);this.events.set(type,list);}
  getContext(){return new Proxy({},{get:()=>()=>{}});}
 }
 const body=new Element('body'),document={body,hidden:false,createElement:tag=>new Element(tag),getElementById:id=>{if(!ids.has(id)){const e=new Element();e.id=id;}return ids.get(id);},querySelector:()=>null,addEventListener(){}};
 const window={PotGameCore:Pots,TombCore:Core,addEventListener:(type,fn)=>{const list=handlers.get(type)||[];list.push(fn);handlers.set(type,list);}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../tomb-outdoor-games.js'),'utf8'),{window,document,localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},performance:{now:()=>now}});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,16/9,.06,160),canvas=new Element('canvas');scene.add(camera);
 const course=moving?Physics.create({world:Collision.createWorld([]),floorAt:()=>.07,origin:{x:0,y:.06,z:0},reducedMotion:true}):null;
 const loader={async loadAsync(path){const group=new T.Group();if(path.includes('shards')){for(let i=0;i<12;i++){const part=new T.Mesh(new T.BoxGeometry(.1,.1,.1),new T.MeshStandardMaterial());part.name='test-shard-'+String(i).padStart(2,'0');group.add(part);}}else{const mesh=new T.Mesh(new T.BoxGeometry(.2,1,.2),new T.MeshStandardMaterial());mesh.position.y=.5;group.add(mesh);}return{scene:group};}};
 const api=window.TombOutdoorGames.create({T,scene,camera,canvas,loader,course,site:{x:0,z:0},height:()=>0,textures:{gravel:new T.Texture()},includeTable:false,isUnlocked:id=>id==='throwing-sticks-ai',getSenet:()=>null,onRangeStart:async()=>true,onRangeExit(){}});
 await api.init();await api.start();api.updateCamera(camera);
 const key=(type,code,repeat=false)=>{for(const fn of handlers.get(type)||[])fn({code,repeat,target:canvas,preventDefault(){},stopImmediatePropagation(){}});};
 function tick(seconds=1/60){now+=seconds*1000;api.update(seconds,{outside:true});api.updateCamera(camera);}
 function guide(){let points,ring;scene.traverse(o=>{if(o.isPoints)points=o.geometry.attributes.position;if(o.geometry?.type==='RingGeometry')ring=o;});return{points:Array.from(points.array),landing:ring.position.clone()};}
 return{api,scene,camera,ids,storage,key,tick,guide,advanceTime:ms=>now+=ms};
}

test('looking higher keeps the arc and landing circle far away when charge starts',async()=>{
 const s=await setup(),flat=s.guide();s.key('keydown','ArrowUp');for(let i=0;i<20;i++)s.tick(.05);s.key('keyup','ArrowUp');const raised=s.guide();assert(raised.landing.z<flat.landing.z-8);
 s.key('keydown','KeyE');s.tick(.01);assert.equal(s.ids.get('throw-launch').textContent,'Release E to throw');const charging=s.guide();assert.deepEqual(charging.points,raised.points,'The preview must not snap from maximum range to zero power');assert.deepEqual(charging.landing,raised.landing);
 const end=charging.points.slice(-3);assert(Math.abs(end[0]-charging.landing.x)<1e-5);assert(Math.abs(end[2]-charging.landing.z)<1e-5);
 s.key('keydown','ArrowUp');s.tick(.05);s.key('keyup','ArrowUp');assert(s.guide().landing.z<charging.landing.z,'Look still updates during charge');s.api.cancelCharge();
});

test('double-tapping W runs at 4.8 m/s while Space jumps and E throws independently',async()=>{
 const s=await setup();s.key('keydown','KeyW');s.tick(.05);assert.equal(s.api.movement.running,false);s.key('keyup','KeyW');s.advanceTime(60);s.key('keydown','KeyW');s.tick(.05);assert.equal(s.api.movement.running,true);assert(Math.abs(s.api.movement.motion.speed-4.8)<1e-8);
 s.key('keydown','Space');s.tick(.05);s.key('keyup','Space');assert.equal(s.api.movement.grounded,false);assert.match(s.ids.get('throw-score').textContent,/0 throws/);
 const z=s.api.movement.z;s.key('keydown','KeyE');for(let i=0;i<10;i++)s.tick(.05);s.key('keyup','KeyE');assert(s.api.movement.z<z-2);assert.match(s.ids.get('throw-score').textContent,/1 throw$/);assert.match(s.ids.get('throw-stick-name').textContent,/Stick 2/);
 s.key('keyup','KeyW');s.tick(.05);assert.equal(s.api.movement.running,false);
});

test('charge speed reaches 10x in quarter steps and persists when the course restarts',async()=>{
 const s=await setup(),slider=s.ids.get('throw-speed');assert.equal(slider.getAttribute('step'),'0.25');assert.equal(slider.getAttribute('max'),'10');assert.equal(slider.value,'4.5');
 slider.value='10';slider.oninput();assert.equal(s.ids.get('throw-speed-value').textContent,'10.00×');s.key('keydown','KeyE');for(let i=0;i<9;i++)s.tick(.05);assert.equal(s.ids.get('throw-charge').getAttribute('aria-valuenow'),'100');s.key('keyup','KeyE');
 s.api.exit();await s.api.start();assert.equal(slider.value,'10');slider.value='3.25';slider.oninput();s.api.exit();await s.api.start();assert.equal(slider.value,'3.25');
});

test('a charged stick can break a pot while the player keeps running',async()=>{
 const s=await setup();s.key('keydown','KeyW');s.tick(.03);s.key('keyup','KeyW');s.advanceTime(50);s.key('keydown','KeyW');
 s.key('keydown','ArrowLeft');s.tick(.05);s.tick(.05);s.key('keyup','ArrowLeft');
 s.key('keydown','KeyE');for(let i=0;i<17;i++)s.tick(.05);const releaseZ=s.api.movement.z;s.key('keyup','KeyE');
 for(let i=0;i<80&&!/^1 \/ 6/.test(s.ids.get('throw-score').textContent);i++)s.tick(.01);
 assert.match(s.ids.get('throw-score').textContent,/^1 \/ 6 pots/);assert(s.api.movement.z<releaseZ);assert.equal(s.api.movement.running,true);
});

test('the fixed practice range still charges with Space without snapping the aim',async()=>{
 const s=await setup({moving:false}),before=s.guide();s.key('keydown','Space');s.tick(.1);assert.deepEqual(s.guide().points,before.points);s.key('keyup','Space');assert.match(s.ids.get('throw-score').textContent,/1 throw$/);
});
