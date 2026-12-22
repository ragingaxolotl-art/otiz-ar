import { markPhoto } from './tomb-markup.mjs?v=tour1';
import { createPhotoReview, approveAll, undoApproval, setReviewed } from './tomb-photo-review.mjs?v=tour3';
import { createChecklist } from './tomb-checklist.mjs?v=stations-1';
import { createRecorder, showRecovery } from './tomb-recorder.mjs?v=tour3';
import { incidentTitle, incidentLines, checklistLines, routeSummary, traceData } from './tomb-incidents.mjs?v=editions-1';
import { makeReports } from './tomb-report.js?v=editions-1';
import { Meter, reading, overview, diagnostics, issueSummary, noteDigest } from './tomb-metrics.mjs?v=2';

const $ = id => document.getElementById(id);
const game = $('game'), feed = $('feed'), rate = $('rate'), editor = $('editor');
const shots = [], exports = [], gameEvents = [];
// Select from the two local entry pages only. Never treat a query value
// as a path or relax the existing same-tab and same-origin checks.
const editions={
  ranger:{page:'tomb.html',name:'Ranger'},
  light:{page:'tomb-chromebook.html',name:'Non-Ranger'}
};
const editionField=$('edition');
editionField.value=new URLSearchParams(location.search).get('edition')==='light'?'light':'ranger';
let edition;
const clock = ms => [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
  .map(n => String(n).padStart(2, '0')).join(':');
const label = shot => shot.time + ' · ' + shot.place;
const handle = crypto.randomUUID();
let track, started, ended, next, timer, pending, state = 'intro', reason = '', ready = false;
let generation = 0;
const meter = new Meter();
let paused = true, summary, observer, loadStart;
let recorder, checklist, attaching, autoShot, lastAuto=-Infinity;
let automatic=false,tourPaused=false,tour,runner,stepNumber=1,photoReview,startingTimeout,wakeLock;
showRecovery($('recovery'));
function chooseMode(auto){
  automatic=auto;
  $('manual-mode').setAttribute('aria-pressed',String(!auto));
  $('auto-mode').setAttribute('aria-pressed',String(auto));
  $('manual-options').hidden=auto;
  $('rate-label').hidden=auto;
  $('tour-intro').hidden=!auto;
  $('start').textContent=auto?'Share this tab & run self-test':'Share this tab & play';
  $('warning').hidden=true;
}
$('auto-mode').onclick=()=>chooseMode(true);
$('manual-mode').onclick=()=>chooseMode(false);
chooseMode(new URLSearchParams(location.search).get('mode')==='auto');

const active=()=>state==='playing' && !document.hidden && !tourPaused;
const stopped=()=>tourPaused||document.hidden;
function updateProgress(n,title){
  stepNumber=n;
  $('run-step').textContent=n+' / '+checklist.rows().length+' · '+title;
  $('run-step').title=title;
  checklist.describe(title);
}
function toggleTourPause(){
  tourPaused=!tourPaused;
  if(tourPaused)runner?.games?.pause();
  $('pause-tour').textContent=tourPaused?'Resume':'Pause';
  $('pause-tour').setAttribute('aria-pressed',String(tourPaused));
  meter.pause();
  recorder.reset();
  refresh();
}
$('pause-tour').onclick=toggleTourPause;
async function keepAwake(){
  if(!automatic||!active()||!navigator.wakeLock||wakeLock&&!wakeLock.released)return;
  try{
    const lock=await navigator.wakeLock.request('screen');
    if(state==='review')await lock.release();
    else wakeLock=lock;
  }catch{}
}
function bootTour(){
  tour=new AbortController();
  const {signal}=tour;
  game.credentialless=true;
  const module=import('./tomb-tour.mjs?v=stations-1');
  module.catch(()=>{if(!signal.aborted)finish('The self-test files could not load. Please try again.');});
  startingTimeout=setTimeout(()=>{if(!runner)finish('The game took too long to start. Please retry.');},120000);
  game.tombTest={
    get paused(){return stopped()||signal.aborted;},
    fail(message){
      if(signal.aborted)return;
      recordEvent('Game load failed',true);
      finish(message||'The game stopped loading. Review the screenshots collected so far.');
    },
    frame(time,activity){
      if(!runner||runner.movingRoom||signal.aborted)return;
      const doc=game.contentDocument,canvas=runner.renderer.domElement;
      const area=activity||runner.games?.activity||doc.getElementById('asset-status')?.textContent.trim()||runner.room;
      game.tombPlaytest.frame(time,area+(doc.getElementById('inspector')?.open?' / study':''),canvas,runner.renderer.info,runner.settings);
    },
    async ready(g){
      if(signal.aborted||runner)return;
      runner=g;
      clearTimeout(startingTimeout);
      g.renderer.info.autoReset=false;
      keepAwake();
      try{
        const {runTour}=await module;
        if(signal.aborted)return;
        const {completed,issues}=await runTour({g,doc:game.contentDocument,checklist,saveView,signal,paused:stopped,
          progress:updateProgress,record(kind,detail,round){
            if(round)gameEvents.push({at:recorder.now(),step:stepNumber,...round});
            recorder.event(kind,detail);
          }});
        if(!signal.aborted)finish(completed+' steps tested · '+issues+(issues===1?' automated issue.':' automated issues.')+' Check the images for visual problems.');
      }catch(error){
        if(!signal.aborted)finish('Self-test interrupted. Review the completed screenshots. '+error.message.slice(0,120));
      }
    }
  };
}

function onIncident(i,count,rendering){
  $('trace-count').textContent=count+(count===1?' event':' events');
  $('trace-count').title=incidentTitle(i);
  if (!rendering || !ready || !$('auto-freeze').checked || i.kind!=='Freeze' || i.ms<750 ||
      autoShot || i.prompted || recorder.now()-lastAuto<30000) return;
  // Never interrupt a game note or capture an older frame from the shared tab.
  const doc=game.contentDocument;
  if (doc?.activeElement?.closest('textarea,input,select,[contenteditable]')) return;
  const id=generation;
  i.prompted=true;
  autoShot=setTimeout(()=>{
    autoShot=null;
    if(id!==generation || !ready || paused || !active() || doc!==game.contentDocument ||
        doc.activeElement?.closest('textarea,input,select,[contenteditable]'))return;
    lastAuto=recorder.now();
    capture('After a freeze of '+i.ms+' ms');
  },450);
}
function displayTrace(){
  const root=$('incidents');
  root.replaceChildren();
  const heading=document.createElement('h3');
  heading.textContent='Freezes and loading · '+summary.incidentCount+' recorded';
  const intro=document.createElement('p');
  intro.textContent=summary.incidentCount?'Open an event to see controls, files and browser timing. Activity at the same time can help explain a freeze. It cannot prove the cause.':'No pauses of 250 ms or more, slow loads or flags were recorded.';
  root.append(heading,intro);
  if(summary.incidents.length<summary.incidentCount)intro.append(' Showing '+summary.incidents.length+' events.');
  for(const i of summary.incidents){
    const row=document.createElement('details'),title=document.createElement('summary'),body=document.createElement('p');
    title.textContent=incidentTitle(i)+' · '+i.step;
    const lines=incidentLines(i,shots).slice(1);
    for(const line of lines){
      const text=document.createElement(/^[A-Za-z ]+$/.test(line)?'strong':'span');
      text.textContent=line;
      body.append(text,document.createElement('br'));
    }
    row.append(title,body);
    root.append(row);
  }
  $('route-heading').textContent='Checklist · '+routeSummary(summary.checklist);
  $('route-review').textContent=checklistLines(summary.checklist).slice(1).join('\n');
}
function startRecording(){
  checklist=createChecklist({automatic,host:$('route'),focusGame:()=>game.focus(),onResize:refresh,
    onChange:({title,status})=>recorder?.event('step',title+' · '+status)});
  recorder=createRecorder({started,checklist,reading:()=>meter.snapshot(),active,
    rendering:()=>!paused,onIncident,onStorage:()=>{$('storage').hidden=false;}});
  // Include early requests made by scripts before the iframe load event.
  attaching=setInterval(()=>recorder.attach(game.contentDocument),20);
}
game.tombPlaytest = {
  frame(time, area, canvas, info, graphics) {
    if (active() && !paused) {
      recorder.frame(meter.last ? time-meter.last.time : 0);
      meter.frame(time,area,canvas,info,graphics,recorder.now());
    }
  }
};
const checks = {tasks:null,taskMs:0,input:null,heap:0};
const watchers = [];
function recordEvent(kind,error=false) {
  if (state !== 'review') return meter.event(clock(Date.now()-started),context(),kind,error);
}
function fileName(url) {
  try {
    const parsed = new URL(url);
    if (parsed.origin===location.origin) return parsed.pathname.split('/').pop().slice(0,90);
  } catch {}
  return 'asset';
}
function monitor(doc) {
  const win = doc.defaultView;
  // The DOM and Resource Timing can both report the same failed asset.
  const failures=new Map();
  function failed(url,status) {
    const name=fileName(url), now=performance.now(), previous=failures.get(name);
    if (previous && now-previous.time<750 && status!==previous.status) {
      if (status) previous.event.kind='HTTP '+status+' · '+name;
      failures.delete(name);
      return;
    }
    const event=recordEvent(status?'HTTP '+status+' · '+name:'Load failed for '+name,true);
    if (event) failures.set(name,{time:now,status,event});
  }
  win.addEventListener('error',event=>{
    if (event.target===win) {
      recordEvent('Script error in '+fileName(event.filename)+' line '+event.lineno,true);
    } else if (event.target.src || event.target.href) {
      failed(event.target.src||event.target.href,0);
    }
  },true);
  win.addEventListener('unhandledrejection',()=>recordEvent('Unhandled asynchronous error',true));
  if (doc !== game.contentDocument) return;
  checks.version = 'Game '+(doc.querySelector('script[src*="tomb.js?"]')?.src.split('?v=')[1] || 'version unavailable');
  checks.device = [/CrOS/.test(navigator.userAgent) ? 'ChromeOS' : navigator.userAgentData?.platform || 'Browser',navigator.userAgent.match(/Chrome\/\d+/)?.[0],
    navigator.deviceMemory && navigator.deviceMemory+' GB estimated RAM',
    navigator.hardwareConcurrency && navigator.hardwareConcurrency+' logical CPUs',
    game.clientWidth+'×'+game.clientHeight+' initial viewport','pixel ratio '+devicePixelRatio].filter(Boolean).join(' · ');
  let slowest=0;
  for (const type of ['resource','longtask','event']) {
    if (!win.PerformanceObserver?.supportedEntryTypes.includes(type)) continue;
    const watcher = new win.PerformanceObserver(list=>{
      for (const item of list.getEntries()) {
        if (type==='resource') {
          if (item.responseStatus>=400) failed(item.name,item.responseStatus);
          if (item.duration>slowest) {
            slowest=item.duration;
            checks.slowest=fileName(item.name)+' · '+Math.round(slowest)+' ms';
          }
        } else if (state==='playing' && !document.hidden && !paused && item.startTime>=checks.since) {
          if (type==='longtask') {
            checks.tasks++;
            checks.taskMs=Math.max(checks.taskMs,Math.round(item.duration));
          } else checks.input=Math.max(checks.input,Math.round(item.processingStart-item.startTime));
        }
      }
    });
    watcher.observe(type==='event'?{type,durationThreshold:40}:{type,buffered:type==='resource'});
    if (type==='longtask') checks.tasks=0;
    if (type==='event') checks.input=0;
    watchers.push(watcher);
  }
  checks.since=win.performance.now();
}
function observeGame(doc) {
  observer?.disconnect();
  meter.pause();
  const loading = doc.getElementById('loading'), transition = doc.getElementById('room-transition');
  const welcome = doc.getElementById('welcome');
  const modals = ['field-notebook','senet-game-dialog','help'].map(id => doc.getElementById(id));
  const recovery = doc.getElementById('graphics-recovery');
  function update() {
    const now = Date.now();
    recorder.loading(!loading.hidden?'Starting the tomb':transition.open?doc.getElementById('room-destination').textContent.trim()||'Changing rooms':'');
    if (loading.hidden && (automatic || !welcome.hidden) && meter.startup===null) meter.startup = Math.round((now-started)/100)/10;
    if (transition.open && !loadStart) loadStart = now;
    if (!transition.open && loadStart) {
      meter.loads.push({name:doc.getElementById('room-destination').textContent.trim(),seconds:Math.round((now-loadStart)/100)/10});
      loadStart = null;
    }
    paused = !loading.hidden || !welcome.hidden || !recovery.hidden || transition.open || modals.some(d => d.open);
    if (paused) meter.pause();
    else checks.since=doc.defaultView.performance.now();
  }
  observer = new MutationObserver(update);
  for (const el of [loading,transition,welcome,recovery,...modals]) observer.observe(el,{attributeFilter:['open','hidden']});
  doc.addEventListener('webglcontextlost',()=>{meter.losses++; meter.pause();recorder.event('graphics','3D graphics interrupted');recordEvent('3D graphics interrupted');},true);
  doc.addEventListener('webglcontextrestored',()=>recordEvent('Graphics restored'),true);
  for (const id of ['retry','room-retry','room-cancel','graphics-reload']) {
    doc.getElementById(id)?.addEventListener('click',()=>recordEvent('Player selected '+id));
  }
  update();
}

function stopSharing() {
  tour?.abort();
  clearTimeout(startingTimeout);
  wakeLock?.release().catch(()=>{});
  track?.stop();
  feed.srcObject = null;
  clearInterval(timer);
  clearInterval(attaching);
  clearTimeout(autoShot);
}
function selfTab() {
  return track?.readyState === 'live' && track.getSettings().displaySurface === 'browser'
    && track.getCaptureHandle?.()?.handle === handle;
}
function context() {
  const doc = game.contentDocument;
  if (!doc || doc.URL === 'about:blank') return 'Starting the game';
  const title = selector => doc.querySelector(selector)?.textContent.trim();
  if (doc.querySelector('#loading:not([hidden])')) return 'Loading the tomb';
  if (doc.querySelector('#room-transition[open]')) return title('#room-destination') || 'Changing rooms';
  if (doc.querySelector('#welcome:not([hidden])')) return 'Welcome';
  const room = title('.throwing-game-ui:not([hidden]) h2') || title('#asset-status') || 'Tomb';
  const view = doc.querySelector('dialog[open]');
  const detail = view && (view.getAttribute('aria-label') || view.querySelector('h2,h1')?.textContent.trim());
  return [room, detail].filter(Boolean).join(' · ').slice(0, 95);
}
function resetTimer() {
  next = Date.now() + Number(rate.value) * 1000;
}
function tick() {
  if (state !== 'playing') return;
  if (!selfTab()) return finish('Tab sharing stopped.');
  const seconds = Math.max(0, Math.ceil((next - Date.now()) / 1000));
  $('timer').textContent = clock(Date.now() - started) + (automatic?(tourPaused?' · Paused':''):Number(rate.value) ? ' · Next in ' + seconds + 's' : '');
  const heap = game.contentDocument?.defaultView.performance.memory?.usedJSHeapSize;
  if (heap) checks.heap=Math.max(checks.heap,Math.round(heap/1048576));
  const recent = meter.snapshot();
  $('fps').textContent = recent ? recent.fps+' FPS' : paused ? 'FPS —' : 'Measuring…';
  if (!automatic && !seconds && Number(rate.value) && !document.hidden && ready) capture();
}
function resume() {
  $('finish').disabled = false;
  track.enabled = true;
  state = 'playing';
  recorder.reset();
  checks.since=game.contentDocument?.defaultView.performance.now() || 0;
  $('count').textContent = shots.length + (shots.length === 1 ? ' shot' : ' shots');
  game.inert = automatic;
  if(!automatic)game.focus();
  resetTimer();
  tick();
  // Ignore frames queued before the editor closed or the game was resized.
  refresh();
}
function refresh() {
  const id = ++generation;
  ready = false;
  $('snap').disabled = true;
  $('flag').disabled = true;
  if (!active()) return;
  feed.requestVideoFrameCallback(() => feed.requestVideoFrameCallback(() => {
    if (id !== generation || !active()) return;
    ready = true;
    $('snap').disabled = false;
    $('flag').disabled = false;
  }));
}
function readScreen(trigger) {
  if (state !== 'playing' || !ready || document.hidden || !selfTab() || track.muted) return;
  const canvas = document.createElement('canvas');
  const rect=game.getBoundingClientRect();
  const x=feed.videoWidth/innerWidth, y=feed.videoHeight/innerHeight;
  const left=Math.ceil(rect.left*x), top=Math.ceil(rect.top*y);
  const width=Math.floor(rect.right*x)-left, height=Math.floor(rect.bottom*y)-top;
  if(width<=0 || height<=0)return;
  const scale=Math.min(1,1440/width,1050/height);
  canvas.width=Math.round(width*scale);
  canvas.height=Math.round(height*scale);
  canvas.getContext('2d').drawImage(feed,left,top,width,height,0,0,canvas.width,canvas.height);
  const doc=game.contentDocument;
  const round=doc?.querySelector('.throwing-game-ui:not([hidden])');
  const course=round?.id==='course-throwing-game-ui';
  const details=(round?[
    round.querySelector('.throw-score')?.textContent,
    course&&doc.getElementById('course-stage')?.textContent,
    course&&doc.getElementById('course-progress')?.textContent
  ]:[
    doc?.querySelector('#inspector[open] #inspect-title')?.textContent,
    doc?.getElementById('position-readout')?.textContent,
    doc?.getElementById('notebook-open')?.textContent
  ]).filter(Boolean).join(' · ');
  const at=recorder.now();
  recorder.event('marker',trigger);
  const shot = {details, at, trigger, time:clock(at), place: context(), note: '', metrics: meter.snapshot()};
  return {canvas,shot};
}
function videoFrame(signal){
  return new Promise((resolve,reject)=>{
    function done(){
      clearTimeout(timeout);
      signal.removeEventListener('abort',abort);
      resolve();
    }
    function abort(){
      clearTimeout(timeout);
      feed.cancelVideoFrameCallback(id);
      reject(signal.reason);
    }
    const id=feed.requestVideoFrameCallback(done);
    const timeout=setTimeout(()=>{feed.cancelVideoFrameCallback(id);done();},1450);
    signal.addEventListener('abort',abort,{once:true});
  });
}
async function saveView(auto){
  const signal=tour.signal;
  let frame;
  for(let attempt=0;attempt<4&&!frame;attempt++){
    signal.throwIfAborted();
    while(stopped()){
      await new Promise(resolve=>setTimeout(resolve,120));
      signal.throwIfAborted();
    }
    const version=generation;
    // Wait for the new scene to reach the tab feed before taking the crop.
    await videoFrame(signal);
    await videoFrame(signal);
    if(version===generation&&active())frame=readScreen('Self-test');
  }
  if(!frame)throw Error('No current tab image available');
  return appendView(frame,auto);
}
async function appendView({canvas,shot},auto){
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.88));
  tour.signal.throwIfAborted();
  if(!blob)throw Error('Screenshot unavailable');
  const image={...shot,blob,url:URL.createObjectURL(blob),auto};
  const index=shots.findIndex(s=>s.at>shot.at);
  if(index<0)shots.push(image);
  else shots.splice(index,0,image);
  $('count').textContent=shots.length+(shots.length===1?' shot':' shots');
}
function capture(trigger='Screenshot') {
  if(!active())return;
  const frame=readScreen(trigger);
  if(!frame)return;
  if(automatic){
    const title=trigger==='Screenshot'?'Extra screenshot':trigger;
    appendView(frame,{step:stepNumber,title,prompt:checklist.current()}).catch(()=>{if(active())recordEvent('Extra screenshot unavailable',true);});
    return;
  }
  const {canvas,shot}=frame;
  $('finish').disabled = true;
  track.enabled = false;
  meter.pause();
  state = 'capturing';
  ready = false;
  game.contentDocument?.exitPointerLock?.();
  game.inert = true;
  game.blur();
  canvas.toBlob(blob => {
    if (!blob) {
      state = 'between';
      if (reason) return finish(reason);
      alert('Could not take a screenshot. Please try again.');
      return resume();
    }
    pending = {...shot, blob, url: URL.createObjectURL(blob)};
    $('stamp').textContent = 'Screenshot ' + (shots.length + 1) + '  /  ' + shot.time +
      (trigger!=='Screenshot'?' · '+trigger:'');
    $('caption').textContent = shot.place;
    $('shot-reading').textContent = reading(shot.metrics);
    $('preview').src = pending.url;
    $('note').value = '';
    state = 'editing';
    editor.showModal();
    $('note').focus();
  }, 'image/jpeg', .88);
}
function closeEditor(save, last) {
  if (state !== 'editing') return;
  if (save) {
    pending.note = $('note').value.trim();
    shots.push(pending);
  } else URL.revokeObjectURL(pending.url);
  editor.close();
  $('preview').removeAttribute('src');
  pending = null;
  state = 'between';
  if (last || reason) finish(reason);
  else resume();
}
function finish(message = '') {
  if (state === 'review') return;
  reason = message;
  stopSharing();
  if (state === 'capturing' || state === 'editing') {
    $('hint').textContent = reason + ' You can still save this screenshot and its notes.';
    $('save').hidden = true;
    return;
  }
  const trace=recorder.end();
  if(automatic)for(const task of trace.checklist)if(task.status==='Running')task.status='Stopped';
  state = 'review';
  ended = Date.now();
  observer?.disconnect();
  watchers.forEach(w=>w.disconnect());
  if (meter.startup===null) meter.event(clock(ended-started),'Startup','Welcome screen not reached');
  if (loadStart) meter.event(clock(ended-started),'Room load','Still loading when sharing stopped');
  summary = {...meter.report(),...checks,...trace,gameEvents,edition:edition.name,mode:automatic?'self-test':'manual'};
  runner=null;
  delete game.tombTest;
  $('flags').textContent=issueSummary(summary);
  $('details').textContent=diagnostics(summary).join('\n');
  $('performance').textContent = overview(summary).join('\n');
  $('play').hidden = true;
  game.src = 'about:blank';
  $('review').hidden = false;
  $('notice').textContent = reason;
  if(automatic){
    $('review').classList.add('auto');
    $('review-title').textContent='Review your screenshots';
    $('photo-review').hidden=false;
    $('go-report').hidden=false;
    $('go-report').onclick=()=>$('report-help').scrollIntoView({block:'center'});
    photoReview=createPhotoReview({host:$('photo-review'),shots,onEdit:invalidate,
      onMarkup:shot=>markPhoto(shot,()=>{invalidate();photoReview.refresh();}).catch(()=>{$('notice').textContent='Could not open this image. Your notes are still here.';}),
      onRemove:index=>{
      if(!confirm('Remove this screenshot and its notes?'))return;
      URL.revokeObjectURL(shots[index].url);
      shots.splice(index,1);
      renderReview();
    }});
  }
  renderReview();
  window.scrollTo(0,0);
}
$('approve-all').onclick=()=>{
  approveAll(shots);
  renderReview();
  $('undo-approval').focus({preventScroll:true});
};
$('undo-approval').onclick=()=>{
  undoApproval(shots);
  renderReview();
  $('approve-all').focus({preventScroll:true});
};
function invalidate() {
  $('downloads').replaceChildren();
  exports.splice(0).forEach(url => URL.revokeObjectURL(url));
  $('digest').textContent=noteDigest(shots).join('\n') || 'No screenshot notes yet.';
  const count=shots.filter(s=>s.reviewed).length;
  $('approve-all').hidden=!shots.length;
  $('approve-all').disabled=count===shots.length;
  $('undo-approval').hidden=!shots.some(s=>s.approvedTogether);
  $('approval-status').textContent=!shots.length?'':count===shots.length?
    'All screenshots reviewed.'+(shots.some(s=>s.flagged||s.auto?.failed)?' Flags and failed checks are still listed.':''):
    automatic?'':count+' of '+shots.length+' screenshots reviewed';
}
function renderReview() {
  displayTrace();
  invalidate();
  $('stats').textContent = summary.edition+' · '+clock(ended - started) + ' elapsed · ' + shots.length +
    (shots.length === 1 ? ' screenshot' : ' screenshots') + (shots.length ? '' : ' · Performance report only.');
  if(automatic){photoReview.refresh();return;}
  $('list').replaceChildren();
  for (const [i,shot] of shots.entries()) {
    const row = document.createElement('article'), image = new Image(), details = document.createElement('div');
    image.loading = 'lazy';
    image.src = shot.url;
    image.alt = label(shot);
    const title = document.createElement('label'), input = document.createElement('textarea');
    title.textContent = (i+1) + '. ' + label(shot);
    input.maxLength = 600;
    input.value = shot.note;
    input.placeholder = 'Add a note';
    input.oninput = () => {shot.note = input.value; invalidate();};
    const metrics = document.createElement('small');
    metrics.textContent = reading(shot.metrics);
    title.append(metrics,input);
    const remove = document.createElement('button');
    remove.textContent = 'Remove screenshot';
    remove.onclick = () => {
      if (!confirm('Remove this screenshot and its notes?')) return;
      URL.revokeObjectURL(shot.url);
      shots.splice(i,1);
      renderReview();
    };
    const review=document.createElement('button');
    function update(){
      review.setAttribute('aria-pressed',String(!!shot.reviewed));
      review.textContent=shot.reviewed?'Reviewed ✓':'Mark reviewed';
    }
    review.onclick=()=>{setReviewed(shot,!shot.reviewed);update();invalidate();};
    update();
    details.append(title,review,remove);
    row.append(image,details);
    $('list').append(row);
  }
}
function download(blob, name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  exports.push(a.href);
  a.download = name;
  a.className = 'link';
  a.textContent = text;
  return a;
}
$('generate').onclick = async () => {
  invalidate();
  $('review-actions').inert = $('list').inert = $('photo-review').inert = true;
  $('generate').disabled = true;
  $('generate').textContent = 'Preparing report…';
  try {
    const reports = await makeReports(shots, started, clock(ended - started), summary);
    const info = document.createElement('p');
    info.textContent = 'The email draft (.eml) includes the PDF and the event data file. If you use Open Gmail, download and attach both files yourself before sending.' +
      (reports.length > 1 ? ' Send each numbered part separately.' : '');
    info.append(' The data file contains the recorded timeline and checklist. Screenshots and notes are in the PDF.');
    const json=new Blob([JSON.stringify(traceData(summary,shots,started),null,2)],{type:'application/json'});
    $('downloads').append(info);
    const dataRow=document.createElement('div');
    dataRow.className='row';
    dataRow.append(download(json,reports[0].name+'-events.json','Download event data'));
    $('downloads').append(dataRow);
    for (const report of reports) {
      const row = document.createElement('div'), gmail = document.createElement('a');
      row.className = 'row';
      gmail.href = report.gmail;
      gmail.target = '_blank';
      gmail.rel = 'noopener noreferrer';
      gmail.className = 'link primary';
      gmail.textContent = 'Open Gmail';
      row.append(report.part, download(report.pdf, report.name + '.pdf', 'Download PDF'), gmail,
        download(report.eml, report.name + '.eml', 'Download email draft'), download(report.text, report.name + '.txt', 'Full text'));
      $('downloads').append(row);
    }
  } catch {
    $('downloads').textContent = 'Could not build the report. Your screenshots are still here. Please try again.';
  } finally {
    $('review-actions').inert = $('list').inert = $('photo-review').inert = false;
    $('generate').disabled = false;
    $('generate').textContent = 'Prepare email report';
  }
};
function key(event) {
  if (state !== 'playing' || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.closest?.('textarea,input,select,[contenteditable=true]')) return;
  const k = event.key.toLowerCase();
  if (k !== 'p' && k !== 'f') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!event.repeat) k === 'p' ? capture() : fullscreen();
}
function fullscreen() {
  const action = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  action.catch(() => game.focus());
}
document.addEventListener('fullscreenchange', () => {
  const text = game.contentDocument?.getElementById('fullscreen-label');
  if (text) text.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
});
function hookFrame(frame) {
  const doc = frame.contentDocument;
  if (!doc || doc.URL === 'about:blank') return;
  monitor(doc);
  frame.contentWindow.addEventListener('keydown', key, true);
  doc.addEventListener('click', event => {
    if (event.target.closest?.('#fullscreen-button')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      fullscreen();
    }
    if (event.target.closest?.('a[href]') && !event.target.closest('a').hasAttribute('download')) {
      event.preventDefault();
      window.open(event.target.closest('a').href, '_blank', 'noopener,noreferrer');
    }
  }, true);
  for (const child of doc.querySelectorAll('iframe')) {
    child.addEventListener('load', () => hookFrame(child));
    hookFrame(child);
  }
}
game.onload = () => {
  if (state === 'review' || game.contentDocument?.URL === 'about:blank') return;
  if (!game.contentDocument) {
    recordEvent('Game frame unavailable',true);
    return finish('The game could not load. Check the connection and try a new playtest.');
  }
  if (game.contentWindow.location.pathname !== new URL(edition.page, location.href).pathname) {
    return finish('Left the game. Tab sharing stopped.');
  }
  if (!game.contentDocument.getElementById('room-transition')) {
    recordEvent('Game page incomplete',true);
    return finish('The game page did not finish loading. Please retry.');
  }
  clearInterval(attaching);
  recorder.attach(game.contentDocument);
  observeGame(game.contentDocument);
  hookFrame(game);
};
window.addEventListener('keydown', key, true);
window.addEventListener('resize', refresh);
for (const kind of ['online','offline']) window.addEventListener(kind,()=>{
  if (started) {recordEvent('Browser went '+kind); recorder?.event('network','Browser went '+kind);}
});
document.addEventListener('visibilitychange', () => {meter.pause(); recorder?.reset(); resetTimer(); refresh();keepAwake();});
window.addEventListener('pagehide', stopSharing);
window.addEventListener('beforeunload', e => {
  if (shots.length || pending) { e.preventDefault(); e.returnValue = true; }
});
$('start').onclick = async () => {
  $('warning').hidden = true;
  edition=editionField.value==='light'?editions.light:editions.ranger;
  editionField.disabled=true;
  $('start').disabled = $('manual-mode').disabled = $('auto-mode').disabled = true;
  const media = navigator.mediaDevices;
  try {
    if (automatic && !('credentialless' in game))throw Error('This browser cannot isolate the test from your saved notes. Try a current version of Chrome or Play myself.');
    if (!media?.setCaptureHandleConfig || window.top !== window)
      throw Error('Open this link directly in a current version of Chrome that allows tab sharing.');
    media.setCaptureHandleConfig({handle, permittedOrigins:[location.origin]});
    const stream = await media.getDisplayMedia({
      video:{displaySurface:'browser',frameRate:{ideal:10,max:15}}, audio:false,
      preferCurrentTab:true, selfBrowserSurface:'include', monitorTypeSurfaces:'exclude', surfaceSwitching:'exclude'
    });
    track = stream.getVideoTracks()[0];
    if (!selfTab()) throw Error('Select This Tab (Tomb playtest). Sharing another tab or window is blocked.');
    $('intro').hidden = true;
    $('play').hidden = false;
    $('snap').disabled = true;
    $('flag').disabled = true;
    $('finish').disabled = true;
    $('timer').textContent = 'Starting tab capture…';
    feed.srcObject = stream;
    // A newly restored tab may be completely still. Give the capture stream
    // fresh frames while Chrome starts playback and show elapsed startup time.
    const sharingAt=performance.now();
    const progress=setInterval(()=>{
      $('timer').textContent='Starting tab capture · '+((performance.now()-sharingAt)/1000).toFixed(1)+' s';
    },250);
    let timeout;
    try {
      await Promise.race([feed.play(), new Promise((_,reject) => {
        timeout = setTimeout(() => reject(Error('Tab capture did not start. Please try again.')), 15000);
      })]);
    } finally { clearTimeout(timeout); clearInterval(progress); }
    if (!selfTab()) throw Error('Sharing ended. Please try again.');
    track.onended = () => finish('Tab sharing stopped.');
    track.oncapturehandlechange = () => {if (!selfTab()) finish('The shared tab changed.');};
    $('play').classList.toggle('auto',automatic);
    $('run-step').hidden=$('pause-tour').hidden=!automatic;
    $('finish').textContent=automatic?'Stop & review':'Finish & review';
    if(automatic)$('run-step').textContent='Loading the valley…';
    else $('interval').append(rate);
    rate.setAttribute('aria-label','Screenshot interval');
    rate.onchange = () => {resetTimer(); game.focus();};
    started = Date.now();
    startRecording();
    if(automatic)bootTour();
    game.title='Tutankhamun’s tomb · '+edition.name;
    game.src = edition.page+'?version=inside&playtest=1&tester=editions-1'+(automatic?'&graphics=low&benchmark=1':'');
    timer = setInterval(tick,250);
    resume();
  } catch (error) {
    stopSharing();
    $('intro').hidden = false;
    $('play').hidden = true;
    $('warning').textContent = error.name === 'Error' ? error.message :
      'Could not share the game. Choose This Tab in Chrome. If sharing is disabled on this device, try a device that allows it.';
    $('warning').hidden = false;
  } finally { editionField.disabled=false; $('start').disabled = $('manual-mode').disabled = $('auto-mode').disabled = false; }
};
$('snap').onclick = () => capture();
$('flag').onclick = () => {
  if (!active() || !ready) return;
  recorder.flag();
  capture('Player flag');
};
$('save').onclick = () => closeEditor(true,false);
$('discard').onclick = () => closeEditor(false,false);
$('last').onclick = () => closeEditor(true,true);
editor.oncancel = e => e.preventDefault();
// A held movement key or a held P should never type into a newly opened note.
$('note').addEventListener('keydown', e => {
  if (e.repeat && e.key.length === 1 && !$('note').value) e.preventDefault();
});
$('note').onkeydown = e => {if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) closeEditor(true, !!reason);};
$('finish').onclick = () => finish(automatic?'Stopped early. Your completed screenshots are ready for notes.':'');
$('restart').onclick = () => location.reload();
