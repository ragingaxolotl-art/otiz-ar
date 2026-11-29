const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function activeExhibits(){
 const source=fs.readFileSync(require.resolve('../tomb.js'),'utf8'),end=source.indexOf(' for(const d of defs){const option=');
 const context={window:{TombPlayer:{profile:{}},EgyptTombPlacements:require('../egypt-tomb-placements.js'),EgyptCatalog:require('../egypt-catalog.js')},localStorage:{getItem:()=>null}};
 vm.runInNewContext(source.slice(0,end)+'\nwindow.exhibits=defs;})();',context);return context.window.exhibits;
}
test('the original loose artifact roster remains available alongside later reconstructions',()=>{
 const exhibits=activeExhibits(),ids=new Set(exhibits.map(e=>e.id));
 for(const id of ['painted-chest','dagger','throne','canopic','anubis-replica','scarab-pectoral','lotus-head','mannequin','funerary-bed','fan-ai','throwing-sticks-ai','lotus-ai','sandals-ai','model-boat-ai','model-boat-2-ai','pectoral-ai','shield-ai','chariot-ai','shield-2-ai','senet'])assert(ids.has(id),id+' must remain a visible, collectible exhibit');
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
 const halfBed=1.2455/2,halfCow=1.6081/2;assert(Math.abs(bed.pos[0]-cow.pos[0])>halfBed+halfCow+.25,'the two furniture models must not overlap');
});
