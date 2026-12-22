/* The guided Tomb alone loads this script. Progress comes from collected
   finds, including the lid sequence. The Pixel book is a view of that state. */
(function(root,build){
 const api=build();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.RangerRegalia=api;
})(globalThis,function(){
 'use strict';
 const pieces={
  'diadem-ai':'head','scarab-pectoral':'neck','pectoral-ai':'neck',
  'scarab-bracelet':'wrist','scarab-ring-ai':'finger'
 };
 const slots=[...new Set(Object.values(pieces))];
 function missing(has){
  const worn=new Set();
  for(const [id,slot] of Object.entries(pieces))if(has(id))worn.add(slot);
  const needs=[];
  if(!has('silver-trumpet'))needs.push('signal');
  if(worn.size<slots.length)needs.push('royalty');
  return needs;
 }
 function wardrobe(){
  const seen=new Set(),discovered=new Set(),worn={};
  function wear(id){
   if(!seen.has(id))return false;
   worn[pieces[id]]=id;return true;
  }
  function remove(id){
   const slot=pieces[id];
   if(!slot||worn[slot]!==id)return false;
   delete worn[slot];return true;
  }
  function collect(ids){
   const events=[];
   for(const id of ids){
    if(!Object.hasOwn(pieces,id)||seen.has(id))continue;
    const previous=discovered.size;
    seen.add(id);discovered.add(pieces[id]);wear(id);
    const count=Object.keys(worn).length;
    events.push({id,count,total:slots.length,complete:previous<slots.length&&discovered.size===slots.length,equipped:{...worn}});
   }
   return events;
  }
  return {collect,wear,remove,get equipped(){return {...worn};},
   get outfit(){return Object.fromEntries([...discovered].map(slot=>[slot,worn[slot]||null]));}};
 }
 function create({dialog,notebook,canShow,loadPortrait,loadEquipment,lowGraphics,message,onChange=()=>{}}){
  const style=document.createElement('style');
  style.textContent=`
   #field-notebook.royal-scene{width:100vw;height:100dvh;border:0;border-radius:0;background:#092b32}
   #field-notebook.royal-scene #notebook-close{display:none}
   #field-notebook.royal-scene #pixel-book-loading{font-size:0}
   #field-notebook.royal-scene #pixel-book-loading:after{font:20px Georgia;color:#edcf90;content:"Royal jewelry"}
  `;
  document.head.append(style);
  const clothes=wardrobe(),queue=[],mounted=new Map(),characters=new Map();
  // Both game bodies use the portrait's joint names and local coordinates.
  // Copy the fitted transform once, then let the existing rig do the work.
  function attach(model,slot,{id,template}){
   const actor=characters.get(model),target=model.getObjectByName(template.userData.joint);
   if(!target||actor.firstPerson&&(slot==='head'||slot==='neck'))return;
   actor.copies.get(slot)?.removeFromParent();
   const piece=template.clone(true);
   piece.name='Worn '+id;target.add(piece);actor.copies.set(slot,piece);
  }
  function dress(model,firstPerson=false){
   if(characters.has(model))return;
   characters.set(model,{copies:new Map(),firstPerson});
   for(const [slot,entry] of mounted)attach(model,slot,entry);
  }
  function fitted(id,mount){
   const slot=pieces[id];
   if(clothes.equipped[slot]!==id)return;
   const template=mount.clone(true);
   template.userData.joint=mount.parent.name;
   const entry={id,template};
   mounted.set(slot,entry);
   for(const model of characters.keys())attach(model,slot,entry);
  }
  function remove(id){
   if(!clothes.remove(id))return false;
   const slot=pieces[id];
   mounted.delete(slot);
   for(const actor of characters.values()){
    actor.copies.get(slot)?.removeFromParent();
    actor.copies.delete(slot);
   }
   return true;
  }
  let current=null,timeout,locked=true,remaining,started;
  // Count only the time this tab is visible. A class can switch to notes
  // and return to the same dressing scene without losing its timeout.
  function updateTimeout(){
   if(!current)return;
   if(timeout!=null){
    clearTimeout(timeout);timeout=null;
    remaining=Math.max(0,remaining-(performance.now()-started));
   }
   if(document.hidden)return;
   started=performance.now();
   const id=current.id;
   timeout=setTimeout(()=>finish(id,true),remaining);
  }
  document.addEventListener?.('visibilitychange',updateTimeout);
  function next(){
   if(current||!queue.length||!canShow())return;
   current=queue.shift();
   dialog.classList.add('royal-scene');
   notebook.open();
   if(!dialog.open){
    queue.unshift(current);current=null;
    dialog.classList.remove('royal-scene');return;
   }
   // A failed frame or asset must never lock a student in this view.
   remaining=18000;updateTimeout();
  }
  function finish(id,failed=false){
   if(!current||current.id!==id)return;
   dialog.close();
   if(failed)message('Jewelry equipped. See your explorer in the Pixel book.');
  }
  dialog.addEventListener('close',()=>{
   if(!current)return;
   clearTimeout(timeout);timeout=null;current=null;
   dialog.classList.remove('royal-scene');
  });
  return {sync(ids){
    const found=new Set(ids);
    locked=missing(id=>found.has(id)).length>0;
    queue.push(...clothes.collect(ids));
   },restore(ids,equipped){
    // Register discoveries without repeating the jewelry ceremonies.
    clothes.collect(ids);
    if(equipped)for(const [slot,id] of Object.entries(clothes.equipped)){
     if(equipped[slot]===null)clothes.remove(id);
     else if(pieces[equipped[slot]]===slot)clothes.wear(equipped[slot]);
    }
   },get outfit(){return clothes.outfit;},next,finish,loadPortrait,loadEquipment,lowGraphics,fitted,dress,get locked(){return locked;},
   wear(id){if(!clothes.wear(id))return false;onChange();return true;},
   remove(id){if(!remove(id))return false;onChange();return true;},
   get equipped(){return current?.equipped||clothes.equipped;},
   get current(){return current;},get waiting(){return queue.length>0;}};
 }
 return {pieces,slots,missing,wardrobe,create};
});
