const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
function catalog(){const ctx={};ctx.window=ctx;vm.runInNewContext(read('egypt-ar-data.js'),ctx);return ctx;}
const roster=[
 'throwing-sticks-ai','headrest-ai','fan-ai','senet','painted-chest','chariot-ai',
 'mask','dagger','throne','canopic','coffin-replica','anubis-replica',
 'scarab-pectoral','lotus-head','mannequin','funerary-bed','lotus-ai','sandals-ai',
 'model-boat-ai','model-boat-2-ai','crook-staff-ai','pectoral-ai','shield-ai','shield-2-ai',
 'guardian-statue-ai','guardian-khat-ai',
 'scarab-bracelet','scarab-ring-ai','diadem-ai','silver-trumpet','silver-trumpet-core',
 'shawabti-nedjem','shawabti-ramose','shawabti-psamtik','shawabti-horudja','shawabti-nesi-qa-shu',
 'shabti-nemes-ai','shabti-khepresh-ai','ankhesenamun-chest','carter-50-chest-user','cow-head-264-user',
 'funerary-bed-ai','burial-shrine-207-ai','burial-shrine-237-ai','burial-shrine-238-ai','burial-shrine-239-ai',
 'stone-sarcophagus','outer-coffin-ai','middle-coffin-ai','inner-coffin-ai','nested-coffins-ai',
 'headrest-cabinet','headrest-blue','headrest-azure','headrest-folding','sandals-decorated-user',
 'sandals-beaded-user','sandals-strapped-user','canopic-shrine-ai','anubis-user'
];
test('all 60 Egypt card numbers keep their models, tracking squares, credits and isolated reference sizes',()=>{
 const {ARTIFACTS:items,LIFE_SIZES:sizes}=catalog();
 assert.deepEqual(Array.from(items,a=>[a.n,a.id]),roster.map((id,i)=>[i+1,id]));
 assert.equal(new Set(items.map(a=>a.id)).size,roster.length);
 for(const a of items){
  // A version query is part of the browser URL, not the local filename.
  const file=a.modelUrl.split(/[?#]/,1)[0];
  assert.ok(fs.existsSync(file),a.modelUrl);
  const marker=fs.readFileSync('assets/markers/'+a.n+'.png');
  assert.equal(marker.toString('ascii',1,4),'PNG',a.id);
  assert.equal(marker.readUInt32BE(16),marker.readUInt32BE(20),a.id);
  assert.ok(a.creator&&a.fact&&a.question,a.id);
  if(a.license){
   assert.match(a.source,/^https:\/\//);
   assert.match(a.license,/^https:\/\/creativecommons.org\/licenses\//);
  }else{
   assert.ok(a.source.startsWith('assets/egypt/models/'));
   assert.ok(fs.existsSync(a.source),a.source);
   assert.match(a.fact,a.id.startsWith('silver-trumpet')?/reconstruction/:/AI reconstruction/);
  }
  assert.equal(sizes[a.n].cm,a.lengthCm,a.id);
  const buf=fs.readFileSync(file);
  assert.equal(buf.toString('ascii',0,4),'glTF',a.id);
  assert.equal(buf.readUInt32LE(8),buf.length,a.id);
  const json=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)).toString());
  if(a.modelNode)assert.ok(json.nodes.some(n=>n.name===a.modelNode),a.id);
 }
 assert.ok(items.some(a=>a.id==='headrest-ai'));
 assert.ok(!items.some(a=>a.modelUrl.includes('harvard-headrest')));
});
test('older 24-card calibrations retain all custom poses and zooms when the catalog expands',async()=>{
 const ctx=catalog(),current=JSON.parse(read('egypt-ar-settings.json'));
 assert.deepEqual(current.poses.map(row=>row[0]),roster.map((_,i)=>i+1));
 assert.deepEqual(current.screenZooms.map(row=>row[0]),roster.map((_,i)=>i+1));
 const legacy={...current,revision:'egypt-teacher-first-1',sequence:1,markerWidthCm:16.002,
  poses:current.poses.slice(0,24),screenZooms:current.screenZooms.slice(0,24)};
 legacy.poses[1]=[2,15,-90,5,125,30];
 legacy.screenZooms[23]=[24,145];
 Object.assign(ctx,{URL,URLSearchParams,Date,location:{href:'https://example.test/egypt-scan.html',search:''},
  fetch:async()=>({ok:true,json:async()=>legacy})});
 vm.runInNewContext(read('classroom.js'),ctx);
 await ctx.Classroom.ready;
 assert.ok(ctx.Classroom.loaded);
 const migrated=JSON.parse(JSON.stringify(ctx.Classroom.config));
 assert.equal(migrated.markerWidthCm,16.002);
 assert.deepEqual(migrated.poses,[...legacy.poses,...current.poses.slice(24)]);
 assert.deepEqual(migrated.screenZooms,[...legacy.screenZooms,...current.screenZooms.slice(24)]);
});
test('Egypt settings never fetch the Otzi shared settings or backgrounds',async()=>{const ctx=catalog(),calls=[];Object.assign(ctx,{URL,URLSearchParams,Date,location:{href:'https://example.test/egypt-scan.html',search:''},fetch:async url=>{calls.push(String(url));return{ok:true,json:async()=>JSON.parse(read('egypt-ar-settings.json'))};}});vm.runInNewContext(read('classroom.js'),ctx);await ctx.Classroom.ready;assert.equal(ctx.Classroom.loaded,true);assert.match(calls[0],/\/egypt-ar-settings.json\?fresh=/);assert.equal(ctx.Classroom.pose(ctx.ARTIFACTS.find(a=>a.id==='mask').n).lengthCm,54);assert.equal(ctx.Classroom.pose(ctx.ARTIFACTS.find(a=>a.id==='funerary-bed').n).lengthCm,220);assert.equal(ctx.Classroom.config.backgrounds.length,0);assert.equal(ctx.Classroom.studentLink(),'https://example.test/egypt-scan.html');});
test('single-sheet calibration reads only valid print sizes and changes no published configuration',async()=>{const ctx=catalog(),events={},select={value:'',addEventListener:(type,fn)=>events[type]=fn};ctx.Classroom={ready:Promise.resolve(),markerWidthCm:8.001,config:{markerWidthCm:8.001}};Object.assign(ctx,{document:{getElementById:()=>select},location:{search:'?marker=16'},URLSearchParams});await vm.runInNewContext(read('egypt-ar-setup.js'),ctx);assert.equal(ctx.Classroom.markerWidthCm,16.002);select.value='8';events.change();assert.equal(ctx.Classroom.markerWidthCm,8.001);assert.equal(ctx.Classroom.config.markerWidthCm,8.001);});
