const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function activeExhibits(){
 const source=fs.readFileSync(require.resolve('../tomb.js'),'utf8'),end=source.indexOf(' for(const d of defs){const option=');
 const context={window:{TombPlayer:{profile:{}},ChariotAssembly:require('../chariot-assembly.js'),EgyptTombPlacements:require('../egypt-tomb-placements.js'),EgyptCatalog:require('../egypt-catalog.js')},localStorage:{getItem:()=>null}};
 vm.runInNewContext(source.slice(0,end)+'\nwindow.exhibits=defs;})();',context);return context.window.exhibits;
}
function bookEntries(){
 const source=fs.readFileSync(require.resolve('../tomb.js'),'utf8'),context={defs:activeExhibits(),window:{HeadrestCabinet:require('../headrest-cabinet.js'),ChariotAssembly:require('../chariot-assembly.js')}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../tomb-notebook.js'),'utf8'),context);
 vm.runInNewContext(fs.readFileSync(require.resolve('../painted-chest-contents.js'),'utf8'),context);
 const start=source.indexOf('catalog:',source.indexOf(' const notebook='))+8,end=source.indexOf(',onOpen:',start);
 return vm.runInNewContext('('+source.slice(start,end)+')',context).concat(context.window.TombNotebook.canopic);
}
test('the original loose artifact roster remains available alongside later reconstructions',()=>{
 const exhibits=activeExhibits(),ids=new Set(exhibits.map(e=>e.id));
 for(const id of ['painted-chest','dagger','throne','canopic','anubis-replica','scarab-pectoral','lotus-head','mannequin','funerary-bed','fan-ai','throwing-sticks-ai','lotus-ai','sandals-ai','model-boat-ai','model-boat-2-ai','pectoral-ai','shield-ai','shield-2-ai','senet'])assert(ids.has(id),id+' must remain a visible, collectible exhibit');
 for(const part of require('../chariot-assembly.js').parts)assert(ids.has(part.id),'The chariot remains available as three collectible parts');
 assert(ids.has('nested-coffins-ai'),'the earlier souvenir coffin has its explicitly requested nested replacement');
 assert(ids.has('headrest-cabinet'),'the original headrest remains inside its cabinet');
 assert(require('../headrest-cabinet.js').items.some(e=>e.id==='headrest-ai'));
 assert.equal(ids.size,exhibits.length);
});
test('the licensed funerary bed and cow-headed couch retain separate models, book artwork and floor space',()=>{
 const exhibits=activeExhibits(),bed=exhibits.find(e=>e.id==='funerary-bed'),cow=exhibits.find(e=>e.id==='funerary-bed-ai');
 assert(bed,'restore the licensed funerary bed');assert(cow,'retain the supplied cow-headed couch');
 assert.notEqual(bed.src||bed.file,cow.src||cow.file);assert.notEqual(bed.name,cow.name);
 assert.equal(bed.floor,.6);assert.equal(bed.placement.room,'antechamber');assert.equal(bed.credit,'Ioan / ioancroitor');
 for(const e of [bed,cow])assert(fs.existsSync(require('node:path').join(__dirname,'../assets/egypt/notebook',e.id+'.png')),e.id+' needs its existing book illustration');
 const halfBed=bed.size/2,halfCow=cow.size/2;assert(Math.abs(bed.pos[0]-cow.pos[0])>halfBed+halfCow+.05,'the two furniture models must not overlap');
});
test('every non-reference catalog object has a collectible or an explicit nested replacement',()=>{
 const context={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../paper-inventory/assets.js'),'utf8'),context);
 const ids=new Set(bookEntries().map(e=>e.id)),represented={
  'coffin-replica':['outer-coffin-ai','middle-coffin-ai','inner-coffin-ai'],
  'nested-coffins-ai':['outer-coffin-ai','middle-coffin-ai','inner-coffin-ai','mask','crook-staff-ai'],
  'canopic-wooden-shrine':['canopic-wood'],'canopic-calcite-chest':['canopic-chest'],
  'canopic-calcite-lid':['canopic-chest'],'canopic-head-stoppers':['canopic-heads']
 };
 for(const entry of context.window.PAPER_PREVIEW_ASSETS.catalog){
  if(entry.room==='reference')continue;
  for(const id of represented[entry.id]||[entry.id])assert(ids.has(id),entry.id+' is missing from the real game collection');
 }
});
test('all head, neck and wrist items in the book can actually be found in the tomb',()=>{
 const source=fs.readFileSync(require.resolve('../paper-inventory/inventory.js'),'utf8'),start=source.indexOf('const wearableItems=')+'const wearableItems='.length,end=source.indexOf('\n};',start)+2;
 const wearables=vm.runInNewContext('('+source.slice(start,end)+')'),ids=new Set(bookEntries().map(e=>e.id));
 for(const id of Object.keys(wearables))assert(ids.has(id),id+' must be discoverable before the player can equip it');
});
