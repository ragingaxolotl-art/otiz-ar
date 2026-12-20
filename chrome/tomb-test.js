/* Runs only in the test page. Results stay in this tab until copied or saved. */
(function(){
 'use strict';
 const views=[
  ['outside','Valley',1.05],['corridor','Entrance corridor',.38],
  ['antechamber','Antechamber',1.16],['annexe','Annexe',.85],
  ['treasury','Treasury',.85],['burial','Burial chamber',.72]
 ];
 // Percentages are fractions of the CSS viewport, independent of the
 // student's low-mode cap and physical display pixel density.
 const levels=['80%','85%','90%','100%'];
 const testsPerLevel=views.length+18,total=testsPerLevel*levels.length;
 const warmup=750,duration=4500,storageKey='field-lab.tomb-test.v2';
 const round=n=>Math.round(n*10)/10;
 const size=(w,h)=>w+'×'+h;
 function scales(){return levels.map(label=>parseInt(label,10)/100);}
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
  return s.ms>=2000&&s.fps>=28&&s.long/(s.frames-1)<=.05&&s.max<150;
 }
 function best(rows,kind='scene',checks=[]){
  const group=rows.filter(r=>r.kind===kind);
  const areas=new Set(group.map(r=>r.area));
  if(!areas.size)return -1;
  return levels.findLastIndex((_,level)=>{
   if(checks.some(c=>c.level===level&&c.kind===kind&&c.text.startsWith('FAILED ')))return false;
   const samples=group.filter(r=>r.level===level);
   return new Set(samples.map(r=>r.area)).size===areas.size&&samples.every(steady);
  });
 }
 function verdict(data){
  return [['Movement','scene'],['Activities','activity'],['Openings','opening']].map(([label,kind])=>{
   const choice=best(data.rows,kind,data.checks);
   return label+' '+(choice<0?'below target':levels[choice]);
  }).join(' · ');
 }
 function format(data){
  const d=data.device;
  const lines=['Tut’s Tomb | Chromebook test 2 | '+data.status,
   d.platform+' | '+d.browser+' | memory estimate '+d.memory+' | '+d.cores+' logical CPUs',
   'Viewport '+d.viewport+' | DPR '+d.dpr+' | low graphics | '+d.cap+' fps cap',
   'Graphics interruptions '+data.losses+' | tab pauses '+data.pauses+' | active '+data.seconds+' s',
   'Sizes: '+data.sizes.map((s,i)=>levels[i]+' '+s).join(' | '),
   'Trials in order, fresh game each time. Later downloads may use cache.',
   'Measured once: '+(data.extras.join(', ')||'none')];
  const panes=levels.map((label,i)=>{
   const row=data.rows.find(r=>r.level===i&&r.inspection);
   return row?label+' '+row.size:null;
  }).filter(Boolean);
  if(panes.length)lines.push('Inspection render sizes (left pane) · '+panes.join(' | '));
  if(data.complete)lines.push('Highest steady: '+verdict(data)+' (28+ fps, at most 5% over 50 ms, no gap of 150 ms or longer).');
  for(const [i,label]of levels.entries()){
   const values=data.rows.filter(r=>r.level===i);
   if(!values.length&&!data.loads.some(x=>x.level===i))continue;
   lines.push(label+' loads (s): '+data.loads.filter(x=>x.level===i).map(x=>x.name+' '+x.seconds).join(', '));
   lines.push(label+' checks: '+data.checks.filter(x=>x.level===i).map(x=>x.text).join(', '));
  }
  lines.push('Area | '+levels.join(' | '),'Each cell: fps,frames,ms,>50ms,>100ms,p95ms,worstMs,peakTriangles,peakDraws,textures,geometries');
  for(const name of new Set(data.rows.map(r=>r.area))){
   lines.push([name,...levels.map((_,i)=>{
    const r=data.rows.find(row=>row.area===name&&row.level===i);
    return r?[r.fps,r.frames,r.ms,r.long,r.stalls,r.p95,r.max,r.triangles,r.draws,r.textures,r.geometries].join(','):'-';
   })].join(' | '));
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
   this.data={device:device(),rows:[],sizes:[],loads:[],checks:[],extras:[],losses:0,pauses:0,seconds:0,
    complete:false,status:'Incomplete'};
   this.level=0;
  }
  clock(){return (this.hiddenAt??now())-this.hiddenMs;}
  async keepAwake(){
   // The four passes can outlast the screen's normal idle timeout.
   if(!navigator.wakeLock||this.screenLock&&!this.screenLock.released)return;
   try{
    const lock=await navigator.wakeLock.request('screen');
    if(this.finished||document.hidden)await lock.release();
    else this.screenLock=lock;
   }catch{} // School policy may disallow the temporary screen lock.
  }
  visibility(){
   if(document.hidden&&!this.paused){
    this.hiddenAt=now();this.paused=true;this.data.pauses++;
   }else if(!document.hidden&&this.paused){
    this.hiddenMs+=now()-this.hiddenAt;this.hiddenAt=null;this.paused=false;
    this.keepAwake();
   }
  }
  stage(name,detail){
   this.name=name;this.step=this.clock();
   $('phase').textContent=levels[this.level]+' · '+name;$('stats').textContent=detail||'Preparing the next view…';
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
   this.screenLock?.release().catch(()=>{});
   this.checkpoint();
   this.release();
   this.rejectStep?.(Error(status));
   this.onFrame=null;this.game=null;
   current=null;
   showResults(this.data);
  }
  fail(reason){this.finish(reason+' · '+levels[this.level]+' · '+this.name);}
  // This callback is invoked after a real game render, not once per screen
  // refresh. The game keeps its normal frame cap and its own camera logic.
  frame(){
   if(!this.onFrame||this.paused||this.finished)return;
   try{this.onFrame(this.clock());}catch(error){this.rejectStep(error);}
  }
  frames(test,limit=60000){
   const start=this.clock();
   return new Promise((resolve,reject)=>{
    this.rejectStep=reject;
    this.onFrame=time=>{
     if(time-start>limit)throw Error('Waiting for the game timed out');
     if(test(time)){this.onFrame=null;this.rejectStep=null;resolve();}
    };
   });
  }
  release(){
   const frame=this.frameElement;
   if(!frame)return;
   this.frameElement=null;
   // Discard the old world, including its WebGL renderer, before loading
   // another. Every pass starts with untouched artifacts and closed lids.
   this.game?.renderer.dispose();
   this.game=null;
   delete frame.tombTest;
   frame.remove();
  }
  startLevel(){
   $('starting').hidden=false;
   this.stage('Loading the valley','Pass '+(this.level+1)+' of 4 · Preparing the game…');
   this.checkpoint();
   const frame=this.frameElement=document.createElement('iframe'),run=this;
   frame.title='Tut’s Tomb automatic playthrough';
   frame.inert=true;
   frame.style.visibility='hidden';
   // Ignore any callbacks left over from an earlier game.
   frame.tombTest={
    ratio:scales()[this.level],
    get paused(){return run.paused||frame!==run.frameElement;},
    frame:()=>{if(frame===this.frameElement)this.frame();},
    fail:msg=>{if(frame===this.frameElement)this.fail(msg);},
    ready:game=>{if(frame===this.frameElement)this.ready(game);}
   };
   frame.src='tomb.html?version=inside&graphics=low&benchmark=1&test=2';
   $('running').append(frame);
  }
  ready(game){
   this.game=game;
   const canvas=game.renderer.domElement,frame=this.frameElement;
   game.renderer.info.autoReset=false;
   canvas.addEventListener('webglcontextlost',()=>{
    if(frame!==this.frameElement)return;
    this.data.losses++;this.fail('3D graphics were interrupted');
   });
   const doc=frame.contentDocument;
   const style=doc.createElement('style');
   style.textContent='body>:not(#viewport):not(#room-transition):not(#field-notebook):not(#inspector):not(#senet-game-dialog),#room-cancel,#room-retry{visibility:hidden!important}';
   doc.head.append(style);
   this.data.device.cap=game.settings.maxFPS;
   if(this.level===0)this.data.device.viewport=size(frame.clientWidth,frame.clientHeight);
   this.currentSize=size(canvas.width,canvas.height);
   const ratio=scales()[this.level];
   if(this.currentSize!==size(Math.floor(frame.clientWidth*ratio),Math.floor(frame.clientHeight*ratio))){
    this.fail('Unexpected resolution. Refresh to load the latest test');return;
   }
   this.data.sizes[this.level]=this.currentSize;
   frame.style.visibility='visible';$('starting').hidden=true;
   this.play().then(()=>{
    if(this.finished)return;
    if(this.level===levels.length-1){this.finish('Test complete',true);return;}
    this.release();this.level++;this.startLevel();
   }).catch(error=>{if(!this.finished)this.fail(error.message);});
  }
  begin(){
   this.keepAwake();
   $('intro').hidden=$('results').hidden=true;
   $('running').hidden=false;
   document.body.classList.add('testing');
   this.timer=setInterval(()=>{
    if(this.paused)return;
    if(this.game&&size(this.frameElement.clientWidth,this.frameElement.clientHeight)!==this.data.device.viewport)
     return this.fail('Window size changed. Run again at a fixed size');
    if(this.clock()-this.step>120000)this.fail('Loading timed out. Check your connection and try again');
   },500);
   this.startLevel();
  }
  loaded(name,start=this.step){
   this.data.loads.push({name,level:this.level,seconds:round((this.clock()-start)/1000)});
  }
  check(text,ok=true,kind='activity'){
   this.data.checks.push({level:this.level,kind,text:ok?text:'FAILED '+text});
  }
  get doc(){return this.frameElement.contentDocument;}
  // Record real frames from starting movement through the final pose.
  // Counters include the main world and the close-up inspection pass.
  async sample(area,kind,action,settle=warmup){
   const times=[],row={area,kind,level:this.level,size:this.currentSize,triangles:0,draws:0,textures:0,geometries:0};
   let first,readout=0;
   const renderer=this.game.renderer;
   // A loose find uses only the left pane. Record its actual render size,
   // then reject any subsequent resolution change within the same trial.
   if(renderer.domElement.closest('#inspector[open]')){
    row.size=size(renderer.domElement.width,renderer.domElement.height);
    row.inspection=true;
   }
   await this.frames(time=>{
    first??=time;
    if(time-first<settle)return false;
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
  // Drive the same movement, collision, mouse, and collection routines as play.
  async motion(area,drive,kind='scene',length=duration){
   const game=this.game,pose=game.position();
   this.stage(area,this.currentSize+' · Warming up…');
   await this.sample(area,kind,elapsed=>{
    const t=Math.min(1,elapsed/length);
    drive(t,pose);
    return t===1;
   });
   game.reset(...pose);
  }
  async walk(area,angle,pace=.46){
   const g=this.game,room=g.room;
   await this.motion(area,(t,[,,,yaw,tilt])=>{
    if(g.room!==room)throw Error('The route left the test area');
    const wave=Math.sin(2*Math.PI*t);
    g.steer(yaw+angle*wave,tilt+.09*Math.sin(4*Math.PI*t),pace*wave,.24*pace*Math.sin(4*Math.PI*t));
   });
  }
  async movement(){
   const g=this.game;
   let jumped=false,ducked=false,ran=false,air=false,low=false,distance=0;
   await this.motion('Sprint, jump & crouch',(t,[x,z,,yaw,tilt])=>{
    const [px,pz]=g.position();
    distance=Math.max(distance,Math.hypot(px-x,pz-z));
    const {running,crouched,jumping}=g.motion;
    ran||=running;air||=jumping;low||=crouched;
    if(t>=.12&&!jumped){g.jump();jumped=true;}
    if(t>=.58&&!ducked){g.toggleCrouch();ducked=true;}
    if(t>=.88&&crouched)g.toggleCrouch();
    g.steer(yaw,tilt+.1*Math.sin(t*Math.PI),t<.28?1:t<.43?.4:0,0,t<.28);
   });
   this.check('sprint '+round(distance)+' m',ran&&distance>1,'scene');
   this.check('jump',air,'scene');this.check('crouch',low,'scene');
  }
  async lights(){
   const g=this.game,modes=new Set([g.light]);
   let changes=0;
   await this.motion('Flashlight modes',(t,[,,,yaw,tilt])=>{
    if(t>changes*.24&&changes<4){g.cycleFlashlight();modes.add(g.light);changes++;}
    g.steer(yaw+1.1*Math.sin(2*Math.PI*t),tilt,0);
   });
   this.check('four light modes',modes.size===4,'scene');
  }
  async pick(id,label){
   const g=this.game;
   this.stage('Inspecting '+label,'Approaching the artifact…');
   g.visitExhibit(id);
   await this.frames(()=>!g.movingRoom);
   // Pick through the crosshair instead of attaching a synthetic copy.
   const start=this.clock();
   g.pickup();
   if(g.held?.def.id!==id)throw Error('Could not pick up '+label);
   await this.frames(()=>!g.held.loadingDetail);
   this.loaded(label,start);
   if(!g.held.releaseOriginal)this.check(label+' detail upgrade',false);
   return g.held;
  }
  async inspect(id,area){
   const g=this.game,item=await this.pick(id,area);
   const box=!!item.cabinet;
   if(box){
    const action=this.doc.getElementById('study-collect');
    this.check(area+' closed',!item.cabinet.state.open&&action.textContent==='Open box');
    action.click();
    const contents=item.cabinet.items;
    for(const part of contents){
     await this.frames(()=>g.held===item&&item.cabinet.revealed&&g.collection.collected.includes(id),45000);
     g.chooseHeadrest(part.id);
     await this.frames(()=>g.held?.def.id===part.id&&!g.held.loadingDetail,45000);
     this.check(part.id+' selected',item.cabinet.state.selected===part.id&&g.collection.collected.includes(id));
     if(part!==contents.at(-1))action.click();
    }
   }
   this.stage(area,'Rotating, tilting and zooming…');
   const target=g.held.group;
   const initial=target.quaternion.clone(),depth=target.position.z,scale=target.scale.x;
   const [,,,yaw,tilt]=g.position();
   let last=0,turn=0,zoomed=false,zoom=0;
   await this.sample(area,'activity',elapsed=>{
    const t=Math.min(1,elapsed/duration);
    const tiltAt=u=>.48*Math.sin(2*Math.PI*u);
    g.lookBy(2*Math.PI*(t-last)/.008,(tiltAt(t)-tiltAt(last))/.008);
    last=t;
    // The normal wheel action routes a selected cabinet item to its own zoom.
    if(t>.12+.25*zoom&&zoom<3)g.zoom([-250,420,-170][zoom++]);
    turn=Math.max(turn,initial.angleTo(target.quaternion));
    zoomed||=Math.abs(target.position.z-depth)>.005||Math.abs(target.scale.x-scale)>.005;
    g.steer(yaw,tilt,0,.15*Math.sin(t*Math.PI*2));
    return t===1;
   });
   this.check(area+' turn/zoom',turn>2.6&&zoomed);
   const parent=item.home.parent;
   if(item.canopic){
    const action=this.doc.getElementById('study-collect');
    for(let i=1;i<=3;i++){
     action.click();
     await this.frames(()=>item.canopic.stage===i&&!item.canopic.moving);
    }
    for(const part of item.canopic.remaining){
     action.click();
     await this.frames(()=>g.held?.canopicKey===part.key&&!g.held.loadingDetail);
     action.click();
     this.check(part.id+' collected',g.collection.collected.includes(part.id));
    }
    this.check('canopic layers',item.canopic.complete);
   }else if(box){
    this.doc.getElementById('study-collect').click();
    this.check(area+' collected',item.cabinet.empty&&item.cabinet.items.every(e=>g.collection.collected.includes(e.id)));
   }else g.putBack();
   if(g.held||item.group.parent!==parent)throw Error('Could not return '+area);
  }
  async collect(id,label){
   const g=this.game;
   await this.pick(id,label);
   this.stage('Collecting '+label,'Adding to the test book…');
   g.collectHeld();
   await this.frames(()=>!g.collection.busy);
   if(!g.collection.collected.includes(id))throw Error('Collection failed for '+label);
  }
  click(id='action'){
   const button=this.frameElement.contentDocument.getElementById('collection-'+id);
   if(button.disabled||button.hidden)throw Error('The opening controls are unavailable');
   button.click();
  }
  async confirmLayer(){
   const doc=this.frameElement.contentDocument,button=doc.getElementById('open-layer');
   if(!button)throw Error('The study page did not open');
   const closed=new Promise(resolve=>doc.getElementById('field-notebook').addEventListener('close',resolve,{once:true}));
   button.click();
   await closed;
  }
  async openLayer(index,area){
   const {opening,collection}=this.game;
   this.stage(area||'Preparing the stone sarcophagus',this.currentSize+' · Outdoor activity');
   this.click();
   if(index===4)await this.confirmLayer();
   await this.frames(()=>opening.active||!collection.busy);
   if(!opening.active)throw Error('The shrine animation could not start');
   if(area)await this.sample(area,'opening',elapsed=>elapsed>=6500||!opening.active,0);
   if(opening.active)opening.skip();
   await this.frames(()=>!collection.busy);
   if(index===0){
    const collect=this.frameElement.contentDocument.getElementById('collect-shrines');
    if(!collect||collection.stage!==4)throw Error('Shrine notes did not open');
    collect.click();
    await this.frames(()=>!this.frameElement.contentDocument.getElementById('shrine-study'));
   }else if(collection.stage!==index+1)throw Error('The next burial layer did not open');
  }
  async openCoffin(index,area){
   const {collection}=this.game;
   this.stage(area,this.currentSize+' · Opening the lid…');
   this.click();
   await this.confirmLayer();
   await this.frames(()=>{
    if(!collection.busy)throw Error('The coffin animation could not start');
    return collection.state==='anticipation'||collection.state==='push';
   });
   await this.sample(area,'opening',()=>!collection.busy,0);
   if(collection.stage!==index+1)throw Error('The coffin lid did not open');
  }
  async workshop(){
   const shop=this.game.chariot,parts=['chariot-basket','chariot-left-wheel','chariot-right-wheel'];
   this.stage('Chariot workshop','Fitting the basket and two wheels…');
   shop.visit();
   let started=0;
   await this.sample('Chariot assembly','activity',elapsed=>{
    if(started<3&&shop.fitted.length===started&&shop.fit(parts[started]))started++;
    if(elapsed>16000)throw Error('The chariot assembly stalled');
    return shop.fitted.length===3;
   });
   this.check('three chariot parts fitted',shop.fitted.length===3);
   await this.frames(()=>this.game.held?.def.id==='chariot-ai'&&!this.game.held.loadingDetail);
   this.check('chariot waits for notes',!this.game.collection.collected.includes('chariot-ai'));
   this.doc.getElementById('study-collect').click();
   this.check('assembled chariot collected',this.game.collection.collected.includes('chariot-ai'));
  }
  async throwing(course){
   const g=this.game,win=this.frameElement.contentWindow;
   const area=course?'Run & throw course':'Throwing sticks';
   const button=id=>this.doc.getElementById((course?'course-':'')+id);
   this.stage(area,'Preparing the throwing sticks…');
   await g.practice;
   await this.frames(()=>!button('outside-pot-game').disabled,12000);
   button('outside-pot-game').click();
   await this.frames(()=>g.games.active,8000);
   const key=(code,down)=>win.dispatchEvent(new win.KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}));
   const charge=course?'KeyE':'Space';
   const events=[[0,'KeyW',true],[.1,charge,true],[.32,charge,false],[.42,'KeyW',false]];
   if(course)events.push([.01,'ShiftLeft',true],[.19,'KeyJ',true],[.23,'KeyJ',false],[.44,'ShiftLeft',false]);
   else events.push([.5,'KeyD',true],[.73,'KeyD',false]);
   events.sort((a,b)=>a[0]-b[0]);
   await this.sample(area,'activity',elapsed=>{
    const t=elapsed/duration;
    while(events.length&&t>=events[0][0]){
     const [,code,down]=events.shift();key(code,down);
    }
    return t>=1;
   });
   this.check(area+' launch',/1 throw/.test(button('throw-score').textContent));
   g.games.exit();
  }
  // The book and Senet use separate canvases and pause the tomb renderer.
  // Exercise each once and keep their checks outside the resolution scores.
  async overlays(){
   const g=this.game,doc=this.doc;
   const wait=async predicate=>{
    const start=this.clock();
    while(!predicate()){
     if(this.finished||this.clock()-start>25000)throw Error('Activity timed out');
     await new Promise(resolve=>setTimeout(resolve,85));
    }
   };
   this.stage('Pixel book','Opening the gold coffin in the inspector…');
   // The regular notebook saves inspected items. Give the test book a
   // temporary storage partition so the student record stays untouched.
   const bookFrame=doc.getElementById('pixel-book-frame');
   if(!('credentialless' in bookFrame)){
    this.data.extras.push('Book skipped (isolated storage unavailable)');
   }else{
    bookFrame.credentialless=true;
    try{
     g.notebook.open('inner-coffin-ai');
     const book=()=>bookFrame.contentDocument;
     await wait(()=>book()?.querySelector('#inspector[open] #model-stage canvas')&&book().getElementById('model-status')?.hidden);
     this.loaded('Book inspector');
     this.data.extras.push('gold coffin inspector opened');
     for(const command of ['zoom-in','zoom-out','reset-view']){
      book().getElementById(command).click();
      await new Promise(resolve=>setTimeout(resolve,350));
     }
    }catch{this.data.extras.push('FAILED book inspector');}
    finally{doc.getElementById('field-notebook').close();}
   }
   if(this.finished)return;
   await this.frames(()=>true);
   this.stage('Senet','Testing a throw at the table…');
   try{
    await g.openSenetGame();
    const table=()=>doc.getElementById('senet-game-frame').contentDocument;
    await wait(()=>table()?.getElementById('table-loading')?.hidden);
    const board=table();
    this.loaded('Senet table');
    board.getElementById('player-green').value='Green';
    board.getElementById('player-blue').value='Blue';
    board.querySelector('#player-form button[type=submit]').click();
    const button=id=>board.querySelector('#'+id+' button:enabled');
    // Use the real random opening throws. Tied throws and turns with no
    // legal move can require additional rolls before a piece can move.
    for(let roll=0;roll<14;roll++){
     await wait(()=>button('table-top-actions'));
     button('table-top-actions').click();
     await wait(()=>button('step-actions')||button('piece-choices'));
     if(!/threw/.test(board.getElementById('throw-result').textContent))throw Error('Throw failed');
     if(button('piece-choices'))break;
     button('step-actions').click();
    }
    this.stage('Senet','Moving a piece on the board…');
    button('piece-choices').click();
    button('step-actions').click();
    await wait(()=>button('step-actions')&&!button('piece-choices'));
    this.data.extras.push('Senet throws and piece move completed');
   }catch{this.data.extras.push('FAILED Senet throws or move');}
   finally{doc.getElementById('senet-game-dialog').close();}
  }
  async play(){
   const game=this.game;
   await this.frames(()=>true);
   this.loaded('Valley');
   for(const [room,name,angle]of views){
    if(room!=='outside'){
     this.stage('Loading '+name,'Waiting for the room to be ready…');
     if(!await game.visit(room)||game.room!==room)throw Error('Could not enter '+name);
     this.loaded(room==='corridor'?'Tomb':name);
    }
    await this.walk(name,angle);
    if(room==='outside'){
     await this.motion('360° camera turn',(t,[,,,yaw])=>game.steer(yaw+t*2*Math.PI,-.12+.28*Math.sin(2*Math.PI*t),0));
    }else if(room==='corridor'){
     await this.movement();
    }else if(room==='antechamber'){
     await this.lights();
     await this.inspect('funerary-bed-ai','Couch rotation');
     await this.collect('chariot-basket','Chariot basket');
     await this.collect('chariot-left-wheel','Left wheel');
     await this.collect('chariot-right-wheel','Right wheel');
    }else if(room==='annexe'){
     await this.inspect('headrest-cabinet','Headrest cabinet');
     await this.collect('throwing-sticks-ai','Sticks');
     await this.collect('senet','Senet board');
    }else if(room==='treasury'){
     await this.inspect('anubis-replica','Anubis close-up');
     await this.inspect('canopic','Canopic containers');
    }else if(room==='burial'){
     await this.inspect('painted-chest','Painted chest');
     if(!await game.visit('burial'))throw Error('Could not return to the shrine');
     // Releasing an artifact leaves collection disabled until the next playable frame.
     await this.frames(()=>!this.doc.getElementById('tomb-collection').hidden);
    }
   }
   this.stage('Moving the shrine outside','Loading the nested coffins and opening animation…');
   this.click();
   await this.frames(()=>!game.collection.busy,120000);
   if(!game.placed)throw Error('The outdoor assembly did not load');
   this.loaded('Coffins outside');
   await this.walk('Study clearing',.45,.26);
   const before=game.collection.collected.length;
   await this.openLayer(0,'Opening the shrines');
   await this.openLayer(4,'Stone sarcophagus');
   await this.openCoffin(5,'Outer coffin lid');
   await this.openCoffin(6,'Middle coffin lid');
   await this.walk('Gold coffin view',.29,0);
   await this.openCoffin(7,'Inner coffin lid');
   this.check('eight containers collected',game.collection.stage===8&&game.collection.collected.length===before+8,'opening');
   await this.workshop();
   await this.throwing(false);
   await this.throwing(true);
   if(this.level===0)await this.overlays();
  }
 }

 let current=null;
 function start(){if(!current){current=new Test();current.begin();}}
 function showResults(data){
  document.body.classList.remove('testing');
  $('intro').hidden=$('running').hidden=true;$('results').hidden=false;
  const failures=data.checks.filter(c=>c.text.startsWith('FAILED ')).length+data.extras.filter(c=>c.startsWith('FAILED ')).length;
  $('outcome').textContent=data.complete?'Test complete':'Partial report';
  $('summary').textContent=data.complete?'Highest steady settings · '+verdict(data):data.status;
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
    if(r&&steady(r))cell.className='selected';
   });
  }
  table.hidden=!data.rows.length;
  $('caption').textContent='Highlighted results held at least 28 fps with few slow frames. A dash means the test did not finish. Game settings are unchanged.';
  if(failures)$('summary').textContent+=' · '+failures+' failed '+(failures===1?'check':'checks')+' in full report';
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
