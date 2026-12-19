/* Runs only in the test page. Results stay in this tab until copied or saved. */
(function(){
 'use strict';
 const views=[
  ['outside','Valley',1.05],['corridor','Entrance corridor',.38],
  ['antechamber','Antechamber',1.16],['annexe','Annexe',.85],
  ['treasury','Treasury',.85],['burial','Burial chamber',.72]
 ];
 const levels=['Current','Medium','Sharper','Highest'];
 const total=(views.length+2)*levels.length+5;
 const warmup=850,duration=4500,storageKey='field-lab.tomb-test.v1';
 const round=n=>Math.round(n*10)/10;
 const size=(w,h)=>w+'×'+h;
 // Scale the actual Chromebook buffer. Even on large screens the highest
 // trial is bounded by 1.25 squared times the normal 480,000-pixel limit.
 function scales(base){
  return [1,1.125,7/6,1.25].map(k=>Math.min(base*k,.75));
 }
 function stats(times){
  if(times.length<2)throw Error('Too few rendered frames to measure.');
  const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
  const ms=times.at(-1)-times[0];
  if(ms<=0)throw Error('The frame clock did not advance.');
  return {fps:round(gaps.length*1000/ms),frames:times.length,ms:Math.round(ms),
   long:gaps.filter(n=>n>50).length,stalls:gaps.filter(n=>n>100).length,
   p95:round(gaps[Math.ceil(gaps.length*.95)-1]),max:round(gaps.at(-1))};
 }
 function steady(s){
  return s.ms>=duration-1&&s.fps>=28&&s.long/(s.frames-1)<=.05&&s.max<150;
 }
 function best(rows){
  const areas=new Set(rows.filter(r=>r.walk).map(r=>r.area));
  if(!areas.size)return -1;
  return levels.findLastIndex((_,level)=>{
   const samples=rows.filter(r=>r.walk&&r.level===level);
   return samples.length===areas.size&&samples.every(steady);
  });
 }
 function format(data){
  const d=data.device;
  const lines=['Tut’s Tomb | Chromebook test 1 | '+data.status,
   d.platform+' | '+d.browser+' | memory estimate '+d.memory+' | '+d.cores+' logical CPUs',
   'Viewport '+d.viewport+' | DPR '+d.dpr+' | low graphics | '+d.cap+' fps cap',
   'Graphics interruptions '+data.losses+' | tab pauses '+data.pauses+' | active '+data.seconds+' s',
   'Load and transition times (s): '+data.loads.map(x=>x.name+' '+x.seconds).join(', '),
   'Scene tests last '+duration/1000+' s each after warm-up. Opening animations are timed separately.',
   'Area | render size | fps | frames | ms | >50ms | >100ms | p95 ms | worst ms | peak triangles | peak draws | textures | geometries'];
  for(const r of data.rows)lines.push([r.area,r.size,r.fps,r.frames,r.ms,r.long,r.stalls,r.p95,r.max,r.triangles,r.draws,r.textures,r.geometries].join(' | '));
  if(data.complete){
   const i=best(data.rows);
   lines.push('Highest steady scene test: '+(i<0?'none':data.sizes[i])+' (28+ fps, at most 5% over 50 ms, no gap of 150 ms or longer).');
  }
  return lines.join('\n');
 }
 if(typeof module==='object'&&module.exports){
  module.exports={stats,scales,steady,best,format};return;
 }
 const $=id=>document.getElementById(id);
 const now=()=>performance.now();
 function device(){
  const ua=navigator.userAgent;
  return {platform:/CrOS/.test(ua)?'ChromeOS':navigator.userAgentData?.platform||'Other',
   browser:ua.match(/(?:Chrome|Firefox|Version)\/\d+/)?.[0]||'Browser',
   memory:navigator.deviceMemory?navigator.deviceMemory+' GB':'unavailable',
   cores:navigator.hardwareConcurrency||'unknown',viewport:size(innerWidth,innerHeight),
   dpr:round(devicePixelRatio),cap:30};
 }
 class Test {
  constructor(){
   this.start=now();this.step=this.start;this.hiddenMs=0;this.paused=false;
   this.data={device:device(),rows:[],sizes:[],loads:[],losses:0,pauses:0,seconds:0,
    complete:false,status:'Incomplete'};
   this.frameElement=document.createElement('iframe');
   this.frameElement.title='Tut’s Tomb automatic playthrough';
   this.frameElement.inert=true;
   this.frameElement.style.visibility='hidden';
   this.frameElement.tombTest=this;
  }
  clock(){return (this.hiddenAt??now())-this.hiddenMs;}
  visibility(){
   if(document.hidden&&!this.paused){
    this.hiddenAt=now();this.paused=true;this.data.pauses++;
   }else if(!document.hidden&&this.paused){
    this.hiddenMs+=now()-this.hiddenAt;this.hiddenAt=null;this.paused=false;
   }
  }
  stage(name,detail){
   this.name=name;this.step=this.clock();
   $('phase').textContent=name;$('stats').textContent=detail||'Preparing the next view…';
   this.progress(0);
  }
  progress(fraction){
   $('progress').value=100*(this.data.rows.length+fraction)/total;
  }
  checkpoint(){
   this.data.seconds=round((this.clock()-this.start)/1000);
   if(!this.finished)this.data.status='Interrupted during '+this.name;
   try{sessionStorage.setItem(storageKey,JSON.stringify(this.data));}catch{}
  }
  finish(status,complete=false){
   if(this.finished)return;
   this.finished=true;this.data.complete=complete;this.data.status=status;
   clearInterval(this.timer);
   this.checkpoint();
   this.frameElement.remove();
   delete this.frameElement.tombTest;
   this.rejectStep?.(Error(status));
   this.onFrame=null;this.game=null;
   current=null;
   showResults(this.data);
  }
  fail(reason){this.finish(reason+' · '+this.name);}
  // This callback is invoked after a real game render, not once per screen
  // refresh. The game keeps its normal frame cap and its own camera logic.
  frame(){
   if(!this.onFrame||this.paused||this.finished)return;
   try{this.onFrame(this.clock());}catch(error){this.rejectStep(error);}
  }
  frames(test){
   return new Promise((resolve,reject)=>{
    this.rejectStep=reject;
    this.onFrame=time=>{
     if(test(time)){this.onFrame=null;this.rejectStep=null;resolve();}
    };
   });
  }
  ready(game){
   if(this.finished)return;
   this.game=game;
   const canvas=game.renderer.domElement;
   canvas.addEventListener('webglcontextlost',()=>{
    this.data.losses++;this.fail('3D graphics were interrupted');
   });
   const doc=this.frameElement.contentDocument;
   const style=doc.createElement('style');
   style.textContent='body>:not(#viewport):not(#room-transition),#room-cancel,#room-retry{visibility:hidden!important}';
   doc.head.append(style);
   this.ratios=scales(game.renderer.getPixelRatio());
   this.data.device.cap=game.settings.maxFPS;
   this.data.device.viewport=size(this.frameElement.clientWidth,this.frameElement.clientHeight);
   this.frameElement.style.visibility='visible';$('starting').hidden=true;
   this.play().catch(error=>{if(!this.finished)this.fail(error.message);});
  }
  begin(){
   $('intro').hidden=$('results').hidden=true;
   $('running').hidden=$('starting').hidden=false;
   document.body.classList.add('testing');
   this.stage('Starting the game','Loading the valley and checking 3D graphics…');
   this.checkpoint();
   this.timer=setInterval(()=>{
    if(this.paused)return;
    if(this.game&&size(this.frameElement.clientWidth,this.frameElement.clientHeight)!==this.data.device.viewport)
     return this.fail('Window size changed. Run again at a fixed size');
    if(this.clock()-this.step>120000)this.fail('Loading timed out. Check your connection and try again');
   },500);
   this.frameElement.src='tomb.html?version=inside&graphics=low&benchmark=1';
   $('running').append(this.frameElement);
  }
  loaded(name){
   this.data.loads.push({name,seconds:round((this.clock()-this.step)/1000)});
  }
  choose(level){
   this.level=level;
   const renderer=this.game.renderer;
   renderer.setPixelRatio(this.ratios[level]);
   const {width,height}=renderer.domElement;
   this.data.sizes[level]=size(width,height);
   this.currentSize=this.data.sizes[level];
  }
  // Sample frame completion times and renderer counters. The counters are
  // object counts, not estimates of GPU memory usage or GPU utilization.
  async sample(area,walk,action){
   const times=[],row={area,walk,level:this.level,size:this.currentSize,triangles:0,draws:0,textures:0,geometries:0};
   let first,readout=0;
   const renderer=this.game.renderer;
   await this.frames(time=>{
    first??=time;
    if(walk&&time-first<warmup)return false;
    const {width,height}=renderer.domElement;
    if(size(width,height)!==row.size)throw Error('Render size changed. Run again without resizing');
    times.push(time);
    const elapsed=time-times[0],{render,memory}=renderer.info;
    row.triangles=Math.max(row.triangles,render.triangles);
    row.draws=Math.max(row.draws,render.calls);
    row.textures=Math.max(row.textures,memory.textures);
    row.geometries=Math.max(row.geometries,memory.geometries);
    if(elapsed>=readout){
     const fps=elapsed?Math.round((times.length-1)*1000/elapsed)+' fps':'Measuring…';
     $('stats').textContent=row.size+' · '+fps+' · '+Math.floor((time-this.start)/1000)+' s elapsed';
     readout+=500;this.progress(Math.min(.97,elapsed/duration));
    }
    return action(elapsed);
   });
   this.data.rows.push({...row,...stats(times)});
   this.progress(0);this.checkpoint();
  }
  async compare(area,angle,pace=.46){
   const game=this.game,pose=game.position(),room=game.room;
   for(let i=0;i<levels.length;i++){
    this.choose(i);game.reset(...pose);
    this.stage(area+' · '+(i+1)+' of 4',this.currentSize+' · Warming up…');
    await this.sample(area,true,elapsed=>{
     if(game.room!==room)throw Error('The route left the test area');
     const t=Math.min(1,elapsed/duration),wave=Math.sin(2*Math.PI*t);
     game.steer(pose[3]+angle*wave,pose[4]+.09*Math.sin(4*Math.PI*t),pace*wave);
     return t>=1;
    });
   }
   game.reset(...pose);
   this.choose(0);
  }
  click(id='action'){
   const button=this.frameElement.contentDocument.getElementById('collection-'+id);
   if(button.disabled||button.hidden)throw Error('The opening controls are unavailable');
   button.click();
  }
  async openLayer(index,area){
   const {opening,collection}=this.game;
   this.stage(area||'Preparing the stone sarcophagus',this.currentSize+' · Outdoor activity');
   this.click();
   await this.frames(()=>opening.active||!collection.busy);
   if(!opening.active)throw Error('The shrine animation could not start');
   if(area)await this.sample(area,false,elapsed=>elapsed>=6500||!opening.active);
   // The game has built-in skip controls. Use them for the intervening
   // shrine layers and to finish the long sequences after a timed segment.
   if(opening.active)opening.skip();
   await this.frames(()=>!collection.busy);
   if(collection.stage!==index+1)throw Error('The next burial layer did not open');
  }
  async openCoffin(index,area){
   const {collection}=this.game;
   this.stage(area,this.currentSize+' · Opening the lid…');
   this.click();
   await this.frames(()=>{
    if(!collection.busy)throw Error('The coffin animation could not start');
    if(collection.state==='reveal')this.click();
    if(collection.state==='card'&&!this.frameElement.contentDocument.getElementById('collection-confirm').hidden)this.click('confirm');
    return collection.state==='anticipation'||collection.state==='push';
   });
   await this.sample(area,false,()=>!collection.busy);
   if(collection.stage!==index+1)throw Error('The coffin lid did not open');
  }
  async play(){
   const game=this.game;
   await this.frames(()=>true);
   this.loaded('Valley');
   for(const [room,name,angle]of views){
    if(room!=='outside'){
     this.choose(0);
     this.stage('Loading '+name,'Waiting for the room to be ready…');
     if(!await game.visit(room)||game.room!==room)throw Error('Could not enter '+name);
     this.loaded(room==='corridor'?'Tomb':name);
    }
    await this.compare(name,angle);
   }
   this.stage('Moving the shrine outside','Loading the nested coffins and opening animation…');
   this.click();
   await this.frames(()=>!game.collection.busy);
   if(!game.placed)throw Error('The outdoor assembly did not load');
   this.loaded('Coffins outside');
   await this.compare('Study clearing',.45,.26);
   const trial=Math.max(0,best(this.data.rows));
   this.choose(trial);
   for(let i=0;i<5;i++)await this.openLayer(i,i===0?'Opening the shrine':i===4?'Stone sarcophagus':null);
   await this.openCoffin(5,'Outer coffin lid');
   await this.openCoffin(6,'Middle coffin lid');
   await this.compare('Gold coffin view',.29,0);
   this.choose(trial);
   await this.openCoffin(7,'Inner coffin lid');
   this.finish('Test complete',true);
  }
 }

 let current=null;
 function start(){if(!current){current=new Test();current.begin();}}
 function showResults(data){
  document.body.classList.remove('testing');
  $('intro').hidden=$('running').hidden=true;$('results').hidden=false;
  $('outcome').textContent=data.complete?'Test complete':'Partial report';
  const choice=data.complete?best(data.rows):-1;
  const note=choice<0?'No resolution passed the smoothness check in all eight views.':
   data.sizes[choice]+' was the sharpest setting that stayed near 30 fps in all eight views.';
  $('summary').textContent=data.complete?note+' The game settings are unchanged.':data.status;
  const table=$('scores');table.replaceChildren();
  const head=table.createTHead().insertRow();
  function heading(row,title,scope){
   const th=document.createElement('th');th.textContent=title;th.scope=scope;row.append(th);return th;
  }
  heading(head,'Average fps','col');
  levels.forEach((label,i)=>{
   const th=heading(head,label,'col'),dim=document.createElement('small');
   dim.textContent=data.sizes[i]||'—';th.append(dim);
  });
  const body=table.createTBody();
  for(const name of new Set(data.rows.map(r=>r.area))){
   const tr=body.insertRow();heading(tr,name,'row');
   levels.forEach((_,i)=>{
    const cell=tr.insertCell(),r=data.rows.find(r=>r.area===name&&r.level===i);
    cell.textContent=r?r.fps.toFixed(1):'—';
    if(i===choice&&r?.walk)cell.className='selected';
   });
  }
  table.hidden=!data.rows.length;
  const opening=data.rows.find(r=>!r.walk);
  $('caption').textContent=(opening?'Opening animations used '+opening.size+'. ':'')+
   (data.rows.length?'A dash means that combination was not tested.':'');
  $('feedback').textContent='Paste the report into your chat to share the results.';
  $('details').open=false;
  $('report').value=format(data);
  $('copy').focus({preventScroll:true});window.scrollTo(0,0);
 }
 $('start').onclick=$('again').onclick=start;
 $('stop').onclick=()=>current?.fail('Stopped');
 document.addEventListener('visibilitychange',()=>current?.visibility());
 $('copy').onclick=async()=>{
  try{
   await navigator.clipboard.writeText($('report').value);
   $('feedback').textContent='Copied. Paste the report into your chat.';
  }catch{
   $('details').open=true;$('report').focus();$('report').select();
   $('feedback').textContent='The report is selected. Press Ctrl+C to copy, or save the text file.';
  }
 };
 $('save').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([$('report').value],{type:'text/plain;charset=utf-8'}));
  a.download='tomb-performance.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
 };
 // A refresh after a browser interruption recovers the last finished pass.
 try{
  const previous=JSON.parse(sessionStorage.getItem(storageKey));
  if(previous?.rows?.length&&performance.getEntriesByType('navigation')[0]?.type==='reload')showResults(previous);
 }catch{}
})();
