const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const placement=require('../egypt-tomb-placements.js'),Collision=require('../tomb-collision.js');
const Rooms=require('../tomb-rooms.js'),Chariot=require('../chariot-assembly.js');
const read=path=>fs.readFileSync(path,'utf8');
function collection(){const ctx={};ctx.window=ctx;vm.runInNewContext(read('egypt-ar-data.js'),ctx);return ctx;}
function catalog(){return collection().ARTIFACTS;}
const expected=['throwing-sticks-ai','headrest-ai','fan-ai','senet','painted-chest','chariot-ai'];
test('cards 1–6 follow the assignment photos, with settings attached to the same objects',()=>{
 const a=catalog(),settings=JSON.parse(read('egypt-ar-settings.json'));
 assert.deepEqual(Array.from(a.slice(0,6),x=>x.id),expected);
 assert.deepEqual(Array.from(a.filter(x=>x.assignmentPhoto),x=>[x.n,x.assignmentPhoto]),expected.map((_,i)=>[i+1,i+1]));
 for(const x of a){assert.equal(settings.poses.find(p=>p[0]===x.n)[5],x.lengthCm,x.id);assert.ok(settings.screenZooms.some(p=>p[0]===x.n));}
 assert.match(a.find(x=>x.id==='senet').fact,/not identified as Tutankhamun/);
});
function printPage(search){
 const elements=new Map(),make=tag=>({tag,children:[],attributes:{},classList:{toggle(){},add(){},remove(){}},append(...children){this.children.push(...children)},setAttribute(k,v){this.attributes[k]=v;}});
 const document={body:make('body'),createElement:make,getElementById(id){if(!elements.has(id))elements.set(id,make(id));return elements.get(id);}};
 const ctx={...collection(),document,location:{search,href:'https://example.test/egypt-cards.html'+search},URL,URLSearchParams,addEventListener(){},qrcode:()=>({addData(){},make(){},createSvgTag(){return '<svg/>';}})};
 vm.runInNewContext(read('egypt-cards.js'),ctx);return elements;
}
test('the assignment print link produces only the six student cards and retains the chosen set across layouts',()=>{
 const page=printPage('?set=assignment'),sheets=page.get('cards').children;
 assert.deepEqual(sheets.map(s=>s.children.length),[4,2]);
 const cards=sheets.flatMap(s=>s.children);cards.forEach((c,i)=>{assert.match(c.innerHTML,new RegExp('markers/'+(i+1)+'\\.png'));assert.ok(!c.innerHTML.includes(catalog()[i].name));});
 assert.equal(page.get('print-cards').textContent,'Print six assignment cards');
 assert.match(page.get('one-layout').href,/set=assignment/);assert.match(page.get('one-layout').href,/layout=1/);
 assert.equal(printPage('?card=6').get('cards').children[0].children.length,1);
});
function tombDefinitions(){
 const s=read('tomb.js'),start=s.indexOf(' const defs=['),end=s.indexOf('window.EgyptTombPlacements.apply(defs);',start);
 assert.ok(start>=0&&end>start,'the game applies the classroom placements to its source roster');
 return vm.runInNewContext(s.slice(start,end)+'\ndefs');
}
test('the tomb starts with the same six priorities and includes generic Senet with its original license',()=>{
 const defs=placement.apply(tombDefinitions());
 assert.deepEqual(Array.from(defs.slice(0,6),x=>x.id),expected);
 // Check the source roster before the game puts headrests in the cabinet,
 // separates the chariot, and moves the two burial finds inside the coffin.
 const cardIds=Array.from(catalog(),a=>a.id);
 const newTombCards=[
  'scarab-bracelet','scarab-ring-ai','silver-trumpet','silver-trumpet-core',
  'shawabti-nedjem','shawabti-ramose','shawabti-psamtik','shawabti-horudja','shawabti-nesi-qa-shu',
  'shabti-nemes-ai','shabti-khepresh-ai','diadem-ai','ankhesenamun-chest','funerary-bed-ai',
  'burial-shrine-207-ai','burial-shrine-237-ai','burial-shrine-238-ai','burial-shrine-239-ai',
  'carter-50-chest-user','cow-head-264-user'
 ];
 for(const id of newTombCards)assert.ok(cardIds.includes(id),id+' needs a card');
 for(const d of defs)assert.ok(cardIds.includes(d.id),d.id+' needs a card');
 assert.equal(defs.find(d=>d.id==='senet').credit,'Fisherowski');
 assert.equal(defs.find(d=>d.id==='senet').licenseUrl,'https://creativecommons.org/licenses/by/4.0/');
 const html=read('tomb.html'),script=html.indexOf('egypt-tomb-placements.js');
 assert.ok(script>=0&&script<html.indexOf('src="tomb.js'));
});
const triangles=JSON.parse(read('tests/fixtures/tomb-world.json'));
function floors(x,z){const found=[];for(const [a,b,c]of triangles){const den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(den)<1e-8)continue;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den;if(u<-.00001||v<-.00001||u+v>1.00001)continue;const y=u*a[1]+v*b[1]+(1-u-v)*c[1];if(y>-1&&y<1)found.push(y);}return found;}
const world=Collision.createWorld(triangles);
function displaySizes(){
 // Keep the small-object limit separate from full-size furnishings and the
 // calibrated models. The chariot body spans the axle and includes four meshes.
 const sizes={
  'funerary-bed':2.45,'funerary-bed-ai':2.45,
  'guardian-khat-ai':1.9,'guardian-statue-ai':1.9,canopic:1.98,
  'nested-coffins-ai':require('../burial-dimensions.js').coffins[0].length,
  'burial-shrine-207-ai':5.265,'burial-shrine-237-ai':4.03,
  'burial-shrine-238-ai':3.565,'burial-shrine-239-ai':3.09,'carter-50-chest-user':1.36
 };
 const record=JSON.parse(read('assets/egypt/models/chariot-ai.source.json'));
 const lengths=new Map(record.parts.map(({node,bounds:[lo,hi]})=>[node,Math.max(...hi.map((v,i)=>v-lo[i]))]));
 for(const {id,node,members=[node]} of record.collectibleAssemblies){
  sizes[id]=Math.max(...members.map(name=>lengths.get(name)))*record.scaleCalibration.gameMetresPerSourceUnit;
 }
 return sizes;
}
test('moved studies rest on the actual room floor and have a clear standing inspection viewpoint',()=>{
 const sizes=displaySizes();
 const defs=placement.apply([...tombDefinitions(),...Chariot.definitions()]);
 const byId=new Map(defs.map(d=>[d.id,d]));
 assert.equal(byId.size,defs.length,'source definitions and chariot parts have distinct IDs');
 for(const id of Object.keys(sizes))assert.ok(byId.get(id)?.placement?.display,id+' placement');
 for(const p of placement.entries){
  const d=byId.get(p.id);
  assert.equal(d?.placement,p,p.id+' must be applied to exactly one definition');
  const {pos:[x,z],floor,size,stand,displayDimensions}=d;
  assert.equal(Rooms.roomAt(x,z),p.room,p.id+' room');
  assert.ok(floors(x,z).some(y=>Math.abs(y-floor)<.02),p.id+' floor');
  if(stand)for(let i=0;i<8;i++)assert.ok(floors(x+.30*Math.cos(i*Math.PI/4),z+.30*Math.sin(i*Math.PI/4)).some(y=>Math.abs(y-floor)<.02),p.id+' stand support');
  const candidates=[];
  for(const radius of [1.7,1.35,2.1])for(let i=0;i<8;i++){
   const px=x+radius*Math.cos(i*Math.PI/4),pz=z+radius*Math.sin(i*Math.PI/4);
   if(Rooms.roomAt(px,pz)!==p.room)continue;
   const f=floors(px,pz).find(y=>Math.abs(y-floor)<.02);
   if(f!==undefined&&world.clear(px,pz,f,1.75,.24))candidates.push([px,pz]);
  }
  assert.ok(candidates.length,p.id+' inspection clearance');
  if(stand)for(const other of placement.entries){if(other===p||!other.display.stand)continue;assert.ok(Math.hypot(x-other.display.pos[0],z-other.display.pos[1])>.62,p.id+' stand overlaps '+other.id);}
  assert.ok(p.evidence.length&&p.evidence.every(url=>/^https:\/\//.test(url)));
  assert.ok(p.note&&p.confidence);
  assert.ok(Number.isFinite(size)&&size>0,p.id+' size');
  if(!Chariot.parts.some(part=>part.id===p.id))assert.equal(p.display.size,size,p.id+' placement size');
  if(displayDimensions)assert.equal(size,Math.max(...displayDimensions),p.id+' longest dimension');
  if(Object.hasOwn(sizes,p.id))assert.ok(Math.abs(size-sizes[p.id])<1e-9,p.id+' calibrated size');
  else assert.ok(size<=1.1,p.id+' small study size');
 }
 const rooms=Object.fromEntries(placement.entries.map(p=>[p.id,p.room]));
 assert.equal(rooms['headrest-ai'],'annexe');assert.equal(rooms.senet,'annexe');assert.equal(rooms['fan-ai'],'burial');assert.equal(rooms['shield-ai'],'annexe');assert.equal(rooms['shield-2-ai'],'annexe');
 assert.equal(rooms['model-boat-ai'],'treasury');assert.equal(rooms['chariot-ai'],'antechamber');
});

test('chosen extras use existing numbers and stay with the assignment across print layouts',()=>{
 const query='?set=assignment&extras=26,7,7,3,99,invalid';
 for(const layout of [4,1]){
  const page=printPage(query+'&layout='+layout);
  const sheets=page.get('cards').children;
  const cards=layout===4?sheets.flatMap(s=>s.children):sheets;
  assert.equal(sheets.length,layout===4?2:8);
  assert.deepEqual(cards.map(c=>Number(c.innerHTML.match(/markers\/(\d+)\.png/)[1])),[1,2,3,4,5,6,7,26]);
  assert.equal(page.get('key-list').children.length,8);
  assert.equal(page.get('print-cards').textContent,'Print 8 cards');
  assert.equal(page.get('edit-selection').href,'egypt.html?extras=7,26#egypt-ar');
  const switchTo=new URL(page.get(layout===4?'one-layout':'four-layout').href);
  assert.equal(switchTo.searchParams.get('extras'),'26,7,7,3,99,invalid');
  assert.equal(new URL(page.get('scanner-link').href).searchParams.get('marker'),layout===4?'8':'16');
  assert.equal(page.get('scanner-qr').innerHTML,'<svg/>');
  for(const card of cards)assert.doesNotMatch(card.innerHTML,/card-qr|<svg|QR code/i);
 }
 assert.equal(printPage('').get('cards').children.length,15);
 assert.equal(printPage(query+'&card=8').get('cards').children[0].children.length,1);
});

test('all scanner artifacts have static previews for the teacher picker',()=>{
 for(const item of catalog()){
  const preview=fs.readFileSync('assets/egypt/card-previews/'+item.id+'.webp');
  assert.equal(preview.toString('ascii',8,12),'WEBP',item.id);
 }
});

test('category groups cover each extra once and the print order follows the picker',()=>{
 const {ARTIFACTS,AR_COLLECTION}=collection();
 const numbers=Array.from(AR_COLLECTION.categories.flatMap(([,ns])=>ns));
 assert.deepEqual([...numbers].sort((a,b)=>a-b),Array.from(ARTIFACTS.filter(a=>!a.assignmentPhoto),a=>a.n));
 const page=printPage('?set=assignment&extras=60,27,7,28&layout=1');
 assert.deepEqual(page.get('cards').children.map(c=>Number(c.innerHTML.match(/markers\/(\d+)\.png/)[1])),[1,2,3,4,5,6,27,28,7,60]);
});
