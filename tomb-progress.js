/* One save for the three tomb entry pages on this site. Only store IDs and
   walking state. The game rebuilds the models from its own catalog. */
(function(root,build){
 const api=build();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TombProgress=api;
})(globalThis,function(){
 'use strict';
 const key='tomb-progress:v1';
 const books=['tomb-ranger-book:v1','tomb-finds-book:v1','tomb-pixel-book:v1'];
 const notes='tomb-observation:';
 function parse(value){
  try{return JSON.parse(value);}catch{return null;}
 }
 function create({storage=()=>window.localStorage,ids,layers,coffins,parts,rooms,warning=()=>{}}){
  const catalog=new Set(ids);
  const shrines=layers.slice(0,4).map(e=>e.id);
  const cases=[layers[4],...coffins].map(e=>e.id);
  const cart=parts.map(p=>p.id);
  const canopicParts=['canopic-heads','canopic-chest','canopic-wood','canopic'];
  let previous,blocked=false,stale=false,failed=false;
  function normalize(data){
   if(!Array.isArray(data?.found))return null;
   const found=new Set(data.found.filter(id=>catalog.has(id)));
   // Opening the shrines and recording them are separate checkpoints.
   // Derive later layers from the actual finds, including older book saves.
   let stage=Number.isInteger(data.stage)&&data.stage>=4&&data.stage<=8?4:0;
   const inner=['mask','crook-staff-ai','dagger','diadem-ai','sandals-ai'];
   if(inner.some(id=>found.has(id)))stage=8;
   cases.forEach((id,i)=>{if(found.has(id))stage=Math.max(stage,5+i);});
   if(stage>=5||shrines.some(id=>found.has(id))){
    stage=Math.max(stage,4);
    for(const id of [...shrines,...cases.slice(0,stage-4)])found.add(id);
   }
   // The canopic assembly empties from the inside out. A later part can
   // only be collected once each earlier part is in the book.
   for(let i=canopicParts.length-1;i>0;i--){
    if(found.has(canopicParts[i]))found.add(canopicParts[i-1]);
   }
   const canopic=found.has(canopicParts[0])?3:
    Number.isInteger(data.canopic)&&data.canopic>=0&&data.canopic<=3?data.canopic:0;
   if(found.has('chariot-ai'))for(const id of cart)found.add(id);
   const fitted=found.has('chariot-ai')?cart:cart.filter(id=>
    found.has(id)&&Array.isArray(data.fitted)&&data.fitted.includes(id));
   const room=typeof data.room==='string'&&Object.hasOwn(rooms,data.room)&&
    (data.room!=='treasury'||found.has(shrines[3]))?data.room:'outside';
   const position=data.room===room&&Array.isArray(data.position)&&data.position.length===5&&
    data.position.every(Number.isFinite)?data.position:null;
   return {found:[...found],stage,placed:stage>0||data.placed===true||found.has('fan-ai'),
    fitted:fitted[0]===cart[0]?fitted:[],room,position,canopic,
    equipped:data.equipped&&typeof data.equipped==='object'?data.equipped:null};
  }
  function read(){
   try{
    const store=storage();
    previous=store.getItem(key);
    blocked=stale=false;
    let saved=normalize(parse(previous));
    const invalid=previous!==null&&!saved;
    if(!saved){
     // Before autosave, only a visit to the Pixel book left a list of finds.
     // Recover one intact book without combining separate playthroughs.
     for(const name of books){
      const old=normalize(parse(store.getItem(name)));
      if(old?.found.length>(saved?.found.length||0))saved=old;
     }
    }
    const hasNotes=Object.keys(store).some(k=>k.startsWith(notes));
    return {saved,invalid,hasNotes};
   }catch{blocked=true;return {blocked:true};}
  }
  function unavailable(){
   if(!failed)warning('This browser couldn’t save progress. New finds will last only in this tab.');
   failed=true;
  }
  function current(){
   if(blocked||stale)return false;
   try{
    if(storage().getItem(key)===previous)return true;
   }catch{unavailable();return false;}
   stale=true;
   warning('Progress changed in another tab. Reload to use the latest save.');
   return false;
  }
  function write(data){
   if(blocked||stale)return;
   try{
    const value=JSON.stringify(data);
    if(value===previous||!current())return;
    storage().setItem(key,value);
    previous=value;
    failed=false;
   }catch{unavailable();}
  }
  function reset(){
   try{
    if(!current())return false;
    const store=storage();
    for(const name of Object.keys(store))if(name.startsWith(notes))store.removeItem(name);
    for(const name of books)store.removeItem(name);
    store.removeItem(key);
    previous=null;
    return true;
   }catch{return false;}
  }
  return {read,write,reset,current};
 }
 function mount(store,total,rooms){
  const $=id=>document.getElementById(id);
  const text=$('save-status'),start=$('start-landscape'),reset=$('reset-progress');
  const confirm=$('confirm-reset');
  function refresh(){
   if(confirm.open)confirm.close();
   const {saved,invalid,blocked,hasNotes}=store.read();
   start.textContent=saved?'Continue exploring':'Start exploring';
   reset.disabled=!!blocked||!(saved||invalid||hasNotes);
   text.textContent=blocked?'Saving is off in this browser. Progress lasts only in this tab.':
    saved?'Saved in this browser · '+saved.found.length+' of '+total+' finds · '+rooms[saved.room]:
    invalid?'This save couldn’t be read. You can start again.':
    hasNotes?'Your notes are saved in this browser.':'Progress saves automatically in this browser.';
   return saved;
  }
  reset.onclick=()=>confirm.showModal();
  $('keep-progress').onclick=()=>confirm.close();
  $('erase-progress').onclick=()=>{
   confirm.close();
   const cleared=store.reset();
   refresh();
   text.textContent=cleared?'Progress reset. Your next visit will save automatically.':
    'Couldn’t reset this save. Reload and try again.';
   start.focus();
  };
  refresh();
  return refresh;
 }
 return {create,mount,key};
});
