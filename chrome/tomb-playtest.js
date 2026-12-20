import { makeReports } from './tomb-report.js?v=issues2';
import { Meter, reading, overview, diagnostics, issueSummary, noteDigest } from './tomb-metrics.mjs?v=2';

const $ = id => document.getElementById(id);
const game = $('game'), feed = $('feed'), rate = $('rate'), editor = $('editor');
const shots = [], exports = [];
const clock = ms => [Math.floor(ms / 60000), Math.floor(ms / 1000) % 60]
  .map(n => String(n).padStart(2, '0')).join(':');
const label = shot => shot.time + ' · ' + shot.place;
const handle = crypto.randomUUID();
let track, started, ended, next, timer, pending, state = 'intro', reason = '', ready = false;
let generation = 0;
const meter = new Meter();
let paused = true, summary, observer, loadStart;
game.tombPlaytest = {
  frame(time, area, canvas, info, graphics) {
    if (state === 'playing' && !document.hidden && !paused) meter.frame(time,area,canvas,info,graphics,Date.now()-started);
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
    if (loading.hidden && !welcome.hidden && meter.startup===null) meter.startup = Math.round((now-started)/100)/10;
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
  doc.addEventListener('webglcontextlost',()=>{meter.losses++; meter.pause();recordEvent('3D graphics interrupted');},true);
  doc.addEventListener('webglcontextrestored',()=>recordEvent('Graphics restored'),true);
  for (const id of ['retry','room-retry','room-cancel','graphics-reload']) {
    doc.getElementById(id)?.addEventListener('click',()=>recordEvent('Player selected '+id));
  }
  update();
}

function stopSharing() {
  track?.stop();
  feed.srcObject = null;
  clearInterval(timer);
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
  const room = title('#asset-status') || 'Tomb';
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
  $('timer').textContent = clock(Date.now() - started) + (Number(rate.value) ? ' · Next in ' + seconds + 's' : '');
  const heap = game.contentDocument?.defaultView.performance.memory?.usedJSHeapSize;
  if (heap) checks.heap=Math.max(checks.heap,Math.round(heap/1048576));
  const recent = meter.snapshot();
  $('fps').textContent = recent ? recent.fps+' FPS' : paused ? 'FPS —' : 'Measuring…';
  if (!seconds && Number(rate.value) && !document.hidden && ready) capture();
}
function resume() {
  $('finish').disabled = false;
  track.enabled = true;
  state = 'playing';
  checks.since=game.contentDocument?.defaultView.performance.now() || 0;
  $('count').textContent = shots.length + (shots.length === 1 ? ' shot' : ' shots');
  game.inert = false;
  game.focus();
  resetTimer();
  tick();
  // Ignore frames queued before the editor closed or the game was resized.
  refresh();
}
function refresh() {
  const id = ++generation;
  ready = false;
  $('snap').disabled = true;
  if (state !== 'playing' || document.hidden) return;
  feed.requestVideoFrameCallback(() => feed.requestVideoFrameCallback(() => {
    if (id !== generation || state !== 'playing' || document.hidden) return;
    ready = true;
    $('snap').disabled = false;
  }));
}
function capture() {
  if (state !== 'playing' || !ready || document.hidden || !selfTab() || track.muted) return;
  const canvas = document.createElement('canvas');
  const top = Math.ceil(game.getBoundingClientRect().top * feed.videoHeight / innerHeight);
  const height = feed.videoHeight - top;
  const scale = Math.min(1, 1440 / feed.videoWidth, 1050 / height);
  canvas.width = Math.round(feed.videoWidth * scale);
  canvas.height = Math.round(height * scale);
  if (height <= 0 || !canvas.width || !canvas.height) return;
  canvas.getContext('2d').drawImage(feed, 0, top, feed.videoWidth, height, 0, 0, canvas.width, canvas.height);
  const doc=game.contentDocument;
  const details=[doc?.querySelector('#inspector[open] #inspect-title')?.textContent,
    doc?.getElementById('position-readout')?.textContent,
    doc?.getElementById('notebook-open')?.textContent].filter(Boolean).join(' · ');
  const shot = {details, time: clock(Date.now() - started), place: context(), note: '', metrics: meter.snapshot()};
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
    $('stamp').textContent = 'Screenshot ' + (shots.length + 1) + '  /  ' + shot.time;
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
  state = 'review';
  ended = Date.now();
  observer?.disconnect();
  watchers.forEach(w=>w.disconnect());
  if (meter.startup===null) meter.event(clock(ended-started),'Startup','Welcome screen not reached');
  if (loadStart) meter.event(clock(ended-started),'Room load','Still loading when sharing stopped');
  summary = {...meter.report(),...checks};
  $('flags').textContent=issueSummary(summary);
  $('details').textContent=diagnostics(summary).join('\n');
  $('performance').textContent = overview(summary).join('\n');
  $('play').hidden = true;
  game.src = 'about:blank';
  $('review').hidden = false;
  $('notice').textContent = reason;
  renderReview();
}
function invalidate() {
  $('downloads').replaceChildren();
  exports.splice(0).forEach(url => URL.revokeObjectURL(url));
  $('digest').textContent=noteDigest(shots).join('\n') || 'No screenshot notes yet.';
}
function renderReview() {
  invalidate();
  $('stats').textContent = clock(ended - started) + ' elapsed · ' + shots.length +
    (shots.length === 1 ? ' screenshot' : ' screenshots') + (shots.length ? '' : ' · Performance report only.');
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
    details.append(title,remove);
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
  $('list').inert = true;
  $('generate').disabled = true;
  $('generate').textContent = 'Preparing report…';
  try {
    const reports = await makeReports(shots, started, clock(ended - started), summary);
    const info = document.createElement('p');
    info.textContent = 'Download the PDF first. Open Gmail puts performance and short note excerpts in the compose link. Attach the PDF yourself before sending. Or download the email draft (.eml) with the PDF already attached for a compatible mail app.' +
      (reports.length > 1 ? ' Send each numbered part separately.' : '');
    $('downloads').append(info);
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
    $('list').inert = false;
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
  if (game.contentWindow.location.pathname !== new URL('tomb.html', location.href).pathname) {
    return finish('Left the game. Tab sharing stopped.');
  }
  if (!game.contentDocument.getElementById('room-transition')) {
    recordEvent('Game page incomplete',true);
    return finish('The game page did not finish loading. Please retry.');
  }
  observeGame(game.contentDocument);
  hookFrame(game);
};
window.addEventListener('keydown', key, true);
window.addEventListener('resize', refresh);
for (const kind of ['online','offline']) window.addEventListener(kind,()=>{
  if (started) recordEvent('Browser went '+kind);
});
document.addEventListener('visibilitychange', () => {meter.pause(); resetTimer(); refresh();});
window.addEventListener('pagehide', stopSharing);
window.addEventListener('beforeunload', e => {
  if (shots.length || pending) { e.preventDefault(); e.returnValue = true; }
});
$('start').onclick = async () => {
  $('warning').hidden = true;
  $('start').disabled = true;
  const media = navigator.mediaDevices;
  try {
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
    $('finish').disabled = true;
    $('timer').textContent = 'Starting tab capture…';
    feed.srcObject = stream;
    let timeout;
    try {
      await Promise.race([feed.play(), new Promise((_,reject) => {
        timeout = setTimeout(() => reject(Error('Tab capture did not start. Please try again.')), 15000);
      })]);
    } finally { clearTimeout(timeout); }
    if (!selfTab()) throw Error('Sharing ended. Please try again.');
    track.onended = () => finish('Tab sharing stopped.');
    track.oncapturehandlechange = () => {if (!selfTab()) finish('The shared tab changed.');};
    $('interval').append(rate);
    rate.setAttribute('aria-label','Screenshot interval');
    rate.onchange = () => {resetTimer(); game.focus();};
    game.src = 'tomb.html?version=inside&playtest=1';
    started = Date.now();
    timer = setInterval(tick,250);
    resume();
  } catch (error) {
    stopSharing();
    $('intro').hidden = false;
    $('play').hidden = true;
    $('warning').textContent = error.name === 'Error' ? error.message :
      'Could not share the game. Choose This Tab in Chrome. If sharing is disabled on this device, try a device that allows it.';
    $('warning').hidden = false;
  } finally { $('start').disabled = false; }
};
$('snap').onclick = capture;
$('save').onclick = () => closeEditor(true,false);
$('discard').onclick = () => closeEditor(false,false);
$('last').onclick = () => closeEditor(true,true);
editor.oncancel = e => e.preventDefault();
// A held movement key or a held P should never type into a newly opened note.
$('note').addEventListener('keydown', e => {
  if (e.repeat && e.key.length === 1 && !$('note').value) e.preventDefault();
});
$('note').onkeydown = e => {if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) closeEditor(true, !!reason);};
$('finish').onclick = () => finish();
$('restart').onclick = () => location.reload();
