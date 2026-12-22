/* Shared by the teacher picker and both ranger editions of the Tomb.
   Only overrides are saved. A link never writes into the recipient's storage. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(root,node?require('./ranger-catalog.js'):root.RangerCatalog);
 if(node)module.exports=api;else root.RangerConfig=api;
})(globalThis,function(root,catalog){
 'use strict';
 const roles={
  entrance:{name:'Tomb guide',place:'Entrance',file:'valley-range'},
  left:{name:'Range guide',place:'Throwing range',file:'valley-range'},
  senet:{name:'Table keeper',place:'Games table',file:'valley-senet'},
  chariot:{name:'Course ranger',place:'Riding course',file:'course-ranger'},
  right:{name:'Running guide',place:'Obstacle course',file:'valley-run'}
 };
 const slots={idle:'Idle',talk:'Talking',celebrate:'Celebrating',welcome:'Welcome'};
 const shared={
  hint:['Before multiple clues','Here are my clues. What do you make of them?'],
  sleeper:['Sleeper clue','A sleeper lies beneath layer after layer. Keep opening until you reach the last one.'],
  crescents:['Flying pair clue','Two little crescents can fly without wings. All it takes is a flick of your wrist.'],
 };
 const keep=['Reply · Still exploring','I’ll keep exploring','reply'];
 const script={
  entrance:{
   title:['Approach · Greeting','Welcome to Tutankhamun’s tomb!','welcome'],
   directions:['Approach · Directions','Walk down the stairs beside me and through the dark doorway.','welcome'],
   hello:['Conversation · Welcome','Welcome to Tutankhamun’s tomb! Walk down these stairs beside me and go through the dark doorway.'],
   return:['Conversation · Return','Look carefully in each room. Save your finds in the Pixel book, then walk back up these stairs to try the games in the valley.','celebrate'],
   go:['Reply · Enter','I’ll head down the stairs','reply']
  },
  left:{
   intro:['Before the range opens','How’s your aim? Before we can practice, I need your sharp eyes for a little treasure hunt.'],
   ...shared,
   helpers:['Seven helpers clue','Seven tiny helpers wait for the king to call them to work. You’ve found {found} of 7.'],
   ready:['Range unlocked','You found all seven! Want to knock them off the walls, smash some pots or take on the crowd?','celebrate'],
   keep,figures:['Reply · Figures','Seven shabtis','reply'],pots:['Reply · Pots','Smash the pots','reply'],settings:['Reply · Crowd','Mummy crowd','reply']
  },
  senet:{
   intro:['Before the table opens','How about a race we can both run sitting down?'],
   board:['Game clue','Look for a winding road of thirty squares. Your fingers do the walking.'],
   ready:['Table unlocked','Ready to race? Bring five pieces home in as few throws as you can, or take turns with a friend. Who’s playing?','celebrate'],
   keep,solo:['Reply · One player','One player · Solo practice','reply'],pair:['Reply · Two players','Two players · Take turns','reply']
  },
  chariot:{
   intro:['Looking for a ride','Look at that obstacle course! If only we had something to ride…'],
   none:['No pieces yet','Three pieces once traveled together. Two spun side by side while the third carried a king.'],
   stand:['Only the middle piece','You’ve found {found} of 3. Find the twins that turn all day but never touch.'],
   single:['Only one twin','You’ve found {found} of 3. One twin is still missing. The king needs somewhere to stand, too.'],
   partner:['One twin missing','You’ve found {found} of 3. One twin can spin. Where’s its partner?'],
   twins:['Both twins found','You’ve found {found} of 3. The twins can turn, but where will the king stand?'],
   build:['All pieces found','You found all three pieces! Start with the place to stand. Either twin can go on next.','celebrate'],
   record:['Assembled','Our ride is ready! Examine it and save it in your Pixel book. Then we can ride.','celebrate'],
   horse:['Demonstration','Watch the horse go! We can hop aboard when it comes back.'],
   ready:['Ready to ride','Ready to ride? Race through the gold flags, try the pots or explore the valley on your own.','celebrate'],
   missing:['Pot challenge locked','Want to hit the targets? Look for a pair of crescents that fly without wings. We can still race or go exploring!'],
   playIntro:['Pot challenge unlocked','I can let the horse lead for three laps, or you can take the reins. Think you can hit all 18 targets? Try the pot challenge!'],
   find:['Reply · Explore','I’ll look for the pieces','reply'],workshop:['Reply · Build','I’ll check the workshop','reply'],watch:['Reply · Watch','I’ll watch','reply'],
   play:['Reply · Throw','Pot challenge','reply'],race:['Reply · Race','Flag race · Time trial','reply'],drive:['Reply · Explore freely','Free range · Just drive','reply']
  },
  right:{
   intro:['Before the course opens','Think you can beat the clock? First, help me get this course ready.'],
   ...shared,
   guard:['Guardian clue','A dark guardian keeps watch with pointed ears. He never barks.'],
   block:['Protection clue','Two treasures can take a blow for you. Either one will do.'],
   doorway:['Doorway pair clue','Two silent twins stand face to face across a doorway. You’ve found {found} of 2.'],
   ready:['Course unlocked','Both sentries are in place! Race the clock or try to stop the runners. Keep one runner in your sights for 3 seconds and they’ll block your throw. Watch for an opening when they jump or crawl.','celebrate'],
   keep,pots:['Reply · Speed run','Pot speed run','reply'],chase:['Reply · Chase','Stop the mummy','reply']
  }
 };
 const builtins=[
  ['relaxed','Relaxed stance','Idle',9],['scan','Look around','Idle',6],['watch','Check wrist','Idle',4.2],
  ['explain','Open hand','Talking',4],['nod','Gentle nod','Talking',3],['point','Point to the stairs','Talking',5],
  ['welcome','Wave hello','Celebrating',3.6]
 ].map(([id,label,group,duration])=>({id,label,group,duration,source:'Ranger gestures'}));
 const clips=[...builtins,...(catalog?.clips||[])],byId=new Map(clips.map(c=>[c.id,c]));
 const copy=obj=>JSON.parse(JSON.stringify(obj));
 const entry=(id,min=byId.get(id).duration,max=min)=>({id,min,max});
 const defaults={
  idle:{order:'cycle',steps:[entry('relaxed',4.8,7.5),entry('watch'),entry('scan',6,10)]},
  talk:{order:'cycle',steps:[entry('explain'),entry('nod')]},
  celebrate:{order:'cycle',steps:[entry('welcome'),entry('explain')]},
  welcome:{order:'cycle',steps:[entry('point',6.4)]}
 };
 const key='tomb.rangers.v1';
 const blank=()=>({version:1,roles:{}});
 const validTime=n=>Number.isFinite(n)&&n>=.25&&n<=600;
 function clean(raw){
  if(raw?.version!==1||!raw.roles||typeof raw.roles!=='object')throw Error('Choose a Ranger Studio settings file.');
  const out=blank();
  for(const role of Object.keys(roles)){
   const r=raw.roles[role];if(!r)continue;
   const motion={},lines={};
   for(const slot of Object.keys(slots)){
    const seq=r.motion?.[slot];if(!seq)continue;
    if(!Array.isArray(seq.steps)||!seq.steps.length||seq.steps.length>150)throw Error('Choose between 1 and 150 movements.');
    const steps=seq.steps.map(({id,min,max})=>{
     if(!byId.has(id)||!validTime(min)||!validTime(max)||min>max)throw Error('Check the pose and timing. Use 0.25 to 600 seconds, shortest time first.');
     return entry(id,min,max);
    });
    motion[slot]={order:seq.order==='shuffle'?'shuffle':'cycle',steps};
   }
   for(const id of Object.keys(script[role])){
    const list=r.lines?.[id];if(!list)continue;
    const limit=script[role][id][2]==='reply'?80:650;
    if(!Array.isArray(list)||list.length>50||!list.length||list.some(x=>typeof x!=='string'||!x.trim()||x.length>limit))throw Error('Check the lines for '+roles[role].name+'. Each variation needs some text.');
    lines[id]=list.map(x=>x.trim());
   }
   if(Object.keys(motion).length||Object.keys(lines).length)out.roles[role]={motion,lines};
  }
  return out;
 }
 function load(){
  try{return clean(JSON.parse(root.localStorage.getItem(key)));}catch{return blank();}
 }
 const signs=root.document?.documentElement?.dataset.guides==='off';
 let active=signs?blank():load();
 const last=new Map();
 function choose(role,id,vars={},random=Math.random){
  const values=active.roles[role]?.lines?.[id],tag=role+'/'+id;
  let i=0;
  if(values?.length>1){
   const prior=last.get(tag);
   i=Math.floor(random()*(values.length-(prior===undefined?0:1)));
   if(i>=prior)i++;last.set(tag,i);
  }
  return (values?.[i]||script[role][id][1]).replaceAll('{found}',String(vars.found??0));
 }
 function sequence(role,slot,profile=active){return profile.roles[role]?.motion?.[slot]||defaults[slot];}
 function pages(lines){
  return lines.flatMap(line=>{
   const parts=line.text.trim().split(/\n\s*\n/);
   return parts.map((text,i)=>({...line,text,list:i===parts.length-1?line.list:undefined}));
  });
 }
 function set(profile){active=clean(profile);last.clear();}
 function save(profile){
  const value=clean(profile);
  root.localStorage.setItem(key,JSON.stringify(value));set(value);return value;
 }
 function next(sequence,prior=-1,random=Math.random){
  const n=sequence.steps.length;
  let index=(prior+1)%n;
  if(sequence.order==='shuffle'&&n>1){
   index=Math.floor(random()*(n-(prior<0?0:1)));
   if(prior>=0&&index>=prior)index++;
  }
  const item=sequence.steps[index];
  return {index,id:item.id,seconds:item.min+random()*(item.max-item.min)};
 }
 async function transform(bytes,encode){
  const Stream=encode?CompressionStream:DecompressionStream;
  const reader=new Blob([bytes]).stream().pipeThrough(new Stream('deflate')).getReader();
  const chunks=[];let size=0;
  while(true){
   const {done,value}=await reader.read();if(done)break;
   size+=value.length;if(size>500000){await reader.cancel();throw Error('This setup is too large for a link.');}chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
 }
 async function link(profile,target='tomb.html'){
  const input=new TextEncoder().encode(JSON.stringify(clean(profile)));
  const packed=!!root.CompressionStream,bytes=packed?await transform(input,true):input;
  const code=btoa(Array.from(bytes,x=>String.fromCharCode(x)).join('')).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  if(code.length>48000)throw Error('This setup is too long for a link. Use Export instead.');
  const url=new URL(target,root.location.href);url.searchParams.set('v','range-2');
  url.hash='rangers='+(packed?'z':'u')+code;
  return url.href;
 }
 async function fromHash(hash){
  const token=hash.match(/^#rangers=([zu])([a-zA-Z0-9_-]{1,48000})$/);
  if(!token)throw Error('The Ranger Studio link is incomplete.');
  const bytes=Uint8Array.from(atob(token[2].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
  return clean(JSON.parse(new TextDecoder().decode(token[1]==='z'?await transform(bytes,false):bytes)));
 }
 const ready=!signs&&root.location?.hash?.startsWith('#rangers=')?
  fromHash(root.location.hash).then(set).catch(error=>{console.warn(error);return error;}):Promise.resolve();
 return {roles,slots,clips,byId,script,defaults,entry,clean,blank,copy,load,save,sequence,choose,pages,next,link,fromHash,ready,set,get current(){return copy(active);}};
});
