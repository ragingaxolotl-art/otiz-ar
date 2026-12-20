/* Classroom labels are presentation only. Keep catalogue data, model IDs,
   credits and the student's saved observation keys independent of the code. */
(function(root){
 'use strict';
 function create(catalog,input,status){
  const items=new Map(),finds=new Map();
  const known={
   'diadem-ai':'256,4,o','stone-sarcophagus':'240',canopic:'266','canopic-wood':'266a',
   'canopic-heads':'266b','canopic-chest':'266b','senet':'345'
  };
  // Separate companion objects without inventing excavation sub-numbers.
  const parts={'silver-trumpet':'1/2','silver-trumpet-core':'2/2',
   'sandals-decorated-user':'1/3','sandals-beaded-user':'2/3','sandals-strapped-user':'3/3',
   'canopic-chest':'1/2','canopic-heads':'2/2'};
  function number(e){
   return known[e.id]||e.carter||e.carterNumber||root.EgyptCatalog.names[e.id]?.[0]||
    e.placement?.comparison||e.name?.match(/\bCarter\s+([0-9][0-9A-Za-z,–.\-]*)/i)?.[1];
  }
  for(const e of catalog){
   items.set(e.id,e);
   if(!number(e)&&!finds.has(e.id))finds.set(e.id,'Find '+String(finds.size+1).padStart(2,'0'));
  }
  let names=false;
  function update(){
   const code=input.value.trim().toUpperCase();
   names=code==='LOTUS73';
   status.textContent=names?'Object names on':code?'Code not recognized · Numbers on':'Carter numbers on';
   input.setAttribute('aria-invalid',String(!!code&&!names));
  }
  input.addEventListener('input',update);update();
  return function labelFor(e){
   if(!e.id)return e.name;
   const entry=items.get(e.id)||e;
   if(names)return root.TombInspector.playLabel(e.name||entry.name)
    .replace(/^Chariot · /,'')
    .replace(/\s*·\s*(?:(?:AI|Meshy|Egyptian-style|teaching|study|artistic)\s+)?(?:reconstruction|approximation|comparison)$/i,'');
   const n=number(entry)||number(e);
   return n?'Carter '+n+(parts[e.id]?' · '+parts[e.id]:''):finds.get(e.id)||'Find';
  };
 }
 root.TombLabels={create};
})(window);
