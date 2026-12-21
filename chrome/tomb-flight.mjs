// Runs in the tester, attached to the same-origin game document. Never read
// form values, key sequences from text fields, arbitrary labels or error text.
const buttons = new Set((
  'retry graphics-reload room-retry room-cancel start-landscape help-button close-help fullscreen-button close-fullscreen-help interface-toggle ' +
  'flashlight-toggle tomb-sound mouse-look recenter home jump pick collect-held put-back spin-left spin-right learn-button vr-recenter exit-cardboard ' +
  'notebook-open notebook-close study-collect close-inspector zoom-in zoom-out reset-view senet-game-open senet-game-held senet-game-close ' +
  'collection-action collection-skip collection-analyze collection-confirm collection-aim-mask collection-aim-staff outside-guide outside-place ' +
  'headrest-collect canopic-collect canopic-close canopic-next canopic-previous canopic-reset canopic-return ' +
  'burial-layer-start burial-layer-close burial-layer-open burial-layer-next burial-layer-previous burial-layer-reset ' +
  'coffin-explore-start coffin-place coffin-slide coffin-lift coffin-reset coffin-explore-close ' +
  'chariot-fit chariot-visit chariot-find chariot-replay visit-mummy outside-pot-game course-outside-pot-game ' +
  'throw-launch throw-exit throw-reset course-throw-launch course-throw-exit course-throw-reset'
).split(' '));
const keys = new Map(Object.entries({
  w:'Forward',a:'Move left',s:'Back',d:'Move right',Shift:'Run',ArrowLeft:'Turn left',ArrowRight:'Turn right',
  ArrowUp:'Look up',ArrowDown:'Look down',' ':'Jump',e:'Interact',q:'Put back',c:'Crouch',
  z:'Rotate left',x:'Rotate right',r:'Return outside',l:'Change light','?':'Help'
}));
const studyKeys = new Map(Object.entries({e:'Collect',q:'Close study',r:'Reset view',1:'Choose item 1',2:'Choose item 2',3:'Choose item 3',4:'Choose item 4'}));
const moves = new Set(['left','right','forward','backward']);
const mouseButtons = ['Left','Middle','Right'];
// A single button can take several different actions during a study.
// Report only a matching game command, never a label supplied by the page.
const commands = ['Open box','Open outer canopy','Open wooden shrine','Lift calcite lid','Back to pieces',
  'Examine next item','Collect item','Collect item & resume','Retry opening','Review the four shrines',
  'Open all four shrines','Move burial assembly outside','Reveal item'];
const privateTarget = target => target?.isContentEditable || target?.closest?.('input, textarea, select, [contenteditable], [role="textbox"], a');
const gameCanvas = el => el?.tagName==='CANVAS' && el.closest('#viewport, #model-stage');
const short = n => Math.round(Number.isFinite(n)?Math.max(-32768,Math.min(32768,n)):0);

function control(button) {
  if (!button || button.disabled) return '';
  if (['study-collect','close-inspector','collection-action'].includes(button.id)) {
    const name=commands.find(command=>command===button.textContent);
    if (name) return name;
  }
  if (buttons.has(button.id)) return button.id.replaceAll('-',' ');
  if (button.hasAttribute('data-mouse-jump')) return 'jump';
  if (button.parentElement?.id==='chariot-parts') return 'fit chariot part';
  if (button.hasAttribute('data-headrest')) return 'select cabinet item';
  return '';
}

// Only read plain game-owned display fields. The notebook, account controls,
// credits, links and arbitrary inner text never contribute to a scene name.
function screen(doc) {
  const get = id=>doc.getElementById(id);
  const visible = id=>get(id)?.hidden===false;
  function text(id) {
    const el=get(id);
    if (!el || el.childElementCount || el.isContentEditable || !/^(H[1-4]|SPAN|DIV|P|STRONG|SMALL)$/.test(el.tagName)) return '';
    const value=el.textContent.slice(0,104).replace(/\s+/g,' ').trim();
    return /(?:https?:|www\.|[<>@]|:\/\/)/i.test(value)?'':value;
  }
  const room=text('asset-status');
  let view;
  if (visible('graphics-recovery')) view=['Graphics recovery'];
  else if (get('room-transition')?.open) view=['Loading',text('room-destination'),text('room-step')];
  else if (visible('loading')) view=['Starting',text('load-message')];
  else if (get('help')?.open) view=['Controls'];
  else if (visible('welcome')) view=['Welcome'];
  else if (get('field-notebook')?.open) view=['Notebook'];
  else if (get('senet-game-dialog')?.open) view=['Senet'];
  else if (get('mummy-offer')?.open) view=['Mummy',text('mummy-title')];
  else if (visible('course-throwing-game-ui')) view=[text('course-stage'),text('course-throw-score')];
  else if (visible('throwing-game-ui')) view=['Left range',text('throw-score')];
  else if (get('inspector')?.open) view=['Study',text('inspect-title'),visible('model-status')&&text('model-status')];
  else if (visible('collection-card')) view=['Collect',text('collection-name')];
  else {
    const target=text('target-status').split(/ · (?:left-click|right-click|click|E to |move the packed)/)[0];
    view=[target && !target.startsWith('Look at a nearby') && (target.startsWith('Holding ')?target:'Target '+target)];
    if (visible('tomb-collection')) view.push(text('collection-status'));
    if (visible('chariot-workshop')) view.push(text('chariot-progress'));
  }
  const position=text('position-readout');
  return {
    scene:[room,...view].filter(Boolean).join(' · ') || 'Starting the game',
    position:visible('course-throwing-game-ui')?text('course-progress'):visible('throwing-game-ui')?'':
      /^Position -?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?/.test(position)?position:''
  };
}

function actions(doc,listen,now,send,held,stamp) {
  const win=doc.defaultView;
  const study=()=>doc.getElementById('inspector')?.open;
  const action=(detail,at=now())=>send({kind:'action',detail,at});
  // Preserve the time of a queued input if the browser was busy when it occurred.
  const when=e=>Number.isFinite(e.timeStamp)?Math.min(now(),stamp(e.timeStamp)):now();
  const key=e=>e.key.length===1?e.key.toLowerCase():e.key;
  const blocked=e=>e.ctrlKey || e.altKey || e.metaKey || e.isComposing || privateTarget(e.target);
  listen(win,'keydown',e=>{
    if (e.repeat || blocked(e) || e.key===' ' && e.target?.closest?.('button')) return;
    if (!study() && (doc.querySelector('dialog[open]') || doc.getElementById('welcome')?.hidden===false)) return;
    const id=key(e);
    let name=(study()?studyKeys:keys).get(id);
    const course=doc.getElementById('course-throwing-game-ui')?.hidden===false;
    const practice=doc.getElementById('throwing-game-ui')?.hidden===false;
    if((course&&id==='e')||(practice&&id===' '))name='Charge throw';
    if((course||practice)&&id==='r')name='Replay';
    if (!name || held.has(id)) return;
    if (study() && id==='e') name=control(doc.getElementById('study-collect')) || name;
    const at=when(e);
    held.set(id,{name,at});
    action(name+' pressed',at);
  });
  function release(id,e) {
    const item=held.get(id);
    if (!item) return;
    held.delete(id);
    const end=Math.max(item.at,when(e));
    action(item.name+' released after '+Math.round(end-item.at)+' ms',end);
  }
  listen(win,'keyup',e=>release(key(e),e));
  listen(doc,'click',e=>{
    if (privateTarget(e.target)) return;
    const name=control(e.target.closest?.('button'));
    if (name) action('Button · '+name,when(e));
  });
  listen(doc,'change',e=>{
    const id=e.target.id;
    if (['graphics-quality','pick-mapping','access-ramps'].includes(id)) action('Changed '+id.replaceAll('-',' '));
  });

  let pointer=null,look=null,lastWheel=-Infinity,lastDirection;
  const movement=e=>'move-'+e.pointerId;
  listen(doc,'pointerdown',e=>{
    const move=e.target.closest?.('button[data-move]')?.dataset.move;
    if (moves.has(move) && held.size<24) {
      const name='Move '+move,at=when(e);
      held.set(movement(e),{at,name});
      action(name+' pressed',at);
      return;
    }
    if (!gameCanvas(e.target) || !mouseButtons[e.button]) return;
    const at=when(e),name=e.pointerType==='touch'?'Touch':mouseButtons[e.button]+' button';
    pointer={id:e.pointerId,name,button:e.button,at,last:at,x:e.clientX,y:e.clientY,dx:0,dy:0,moved:false};
    action(name+' down on '+(study()?'model':'scene')+' ('+short(e.offsetX)+', '+short(e.offsetY)+')',at);
  });
  function describeDrag(p) {
    return p.name+' drag · '+(study()?(p.button===2?'pan vertically':'rotate'):'look')+' ('+short(p.dx)+', '+short(p.dy)+' px)';
  }
  listen(doc,'pointermove',e=>{
    const p=pointer;
    if (!p || p.id!==e.pointerId) return;
    p.dx=e.clientX-p.x;
    p.dy=e.clientY-p.y;
    if (Math.hypot(p.dx,p.dy)>5) p.moved=true;
    if (p.moved && now()-p.last>=250) {
      p.last=now();
      action(describeDrag(p),p.last);
    }
  });
  function endPointer(e) {
    release(movement(e),e);
    const p=pointer;
    if (!p || p.id!==e.pointerId) return;
    pointer=null;
    const description=e.type!=='pointerup'?p.name+' cancelled':p.moved?describeDrag(p):p.name+' click';
    const end=Math.max(p.at,when(e));
    action(description+' · '+Math.round(end-p.at)+' ms',end);
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(doc,type,endPointer);
  listen(doc,'mousemove',e=>{
    if (!doc.pointerLockElement) return;
    const t=now();
    look??={last:-Infinity,dx:0,dy:0};
    look.dx+=e.movementX;
    look.dy+=e.movementY;
    if (t-look.last>=200) {
      action('Mouse look ('+short(look.dx)+', '+short(look.dy)+' px)',t);
      look={last:t,dx:0,dy:0};
    }
  });
  listen(doc,'pointerlockchange',()=>{look=null;pointer=null;action(doc.pointerLockElement?'Mouse look on':'Mouse look off');});
  listen(doc,'wheel',e=>{
    if (!gameCanvas(e.target) || e.ctrlKey || e.metaKey || !e.deltaY) return;
    const t=when(e);
    const pan=study() && (pointer?.button===2 || (e.buttons&2));
    const direction=pan?(e.deltaY<0?'pan up':'pan down'):(study()?'model':'view')+(e.deltaY<0?' zoom in':' zoom out');
    if (direction===lastDirection && t-lastWheel<140) return;
    lastWheel=t;
    lastDirection=direction;
    action('Wheel · '+direction,t);
  });
  function reset() {
    if (pointer || held.size) action('Controls released on focus change');
    pointer=look=null;
    held.clear();
  }
  listen(win,'blur',e=>{if (e.target===win) reset();});
  listen(doc,'visibilitychange',()=>{if (doc.hidden) reset();});
  listen(doc,'focusin',e=>{if(privateTarget(e.target)) reset();});
}

// Limit network records to the game's own static files. Never persist a URL,
// query string, fragment, foreign hostname, request headers or response body.
function files(doc) {
  const root=new URL('.',doc.URL);
  return value=>{
    try {
      const url=new URL(typeof value==='string'?value:value.url || value.href,root);
      if (url.origin!==root.origin || !url.pathname.startsWith(root.pathname)) return '';
      const relative=url.pathname.slice(root.pathname.length);
      if (!/^(?:(?:assets|chrome|vendor|paper-inventory)\/[\w./-]+|[\w.-]+)$/.test(relative)) return '';
      const name=relative.split('/').pop();
      return /^[\w.-]{1,88}\.(?:glb|gltf|bin(?:\.gz)?|json|m?js|css|wasm|webmanifest|webp|jpe?g|png|svg|ktx2|woff2?|mp3|ogg|wav)$/i.test(name)?name:'';
    } catch {return '';}
  };
}

function network(win,now,send,file,observe,cleanup,active,stamp) {
  const pending=new Set();
  const observed=observe('resource',item=>{
    const name=file(item.name);
    if (!name) return;
    const at=stamp(item.startTime),end=stamp(item.startTime+item.duration);
    // An already-complete request can arrive via buffered delivery. Match
    // the closest start so a later request for the same file stays pending.
    let match=null;
    for (const p of pending) {
      if (p.file===name && p.at<=at+2 && (!match || p.at>match.at)) match=p;
    }
    if (match) pending.delete(match);
    const status=item.responseStatus||0,bytes=item.transferSize||0;
    const size=bytes?' · '+Math.ceil(bytes/1024)+' KiB':item.decodedBodySize?' · cached':'';
    send({kind:'asset',file:name,at,end,bytes,status,encoded:item.encodedBodySize||0,decoded:item.decodedBodySize||0,
      detail:name+' · '+Math.round(item.duration)+' ms'+size+(status>=400?' · HTTP '+status:'')});
  });
  function start(url) {
    const name=file(url);
    if (!name) return;
    if (pending.size>=192) pending.delete(pending.values().next().value);
    const p={at:now(),file:name};
    pending.add(p);
    send({...p,kind:'request',detail:'Requested '+name});
    return p;
  }
  function finish(p,status,failed) {
    if (!active() || !pending.has(p) || (observed && !failed)) return;
    pending.delete(p);
    send({...p,end:now(),kind:failed?'error':'asset',status,detail:(failed?'Load failed · ':status>=400?'HTTP '+status+' · ':'Loaded ')+p.file});
  }
  function hook(obj,name,wrap) {
    if (typeof obj?.[name]!=='function') return;
    const original=obj[name],wrapper=wrap(original);
    try {obj[name]=wrapper;} catch {return;}
    cleanup.push(()=>{if (obj[name]===wrapper) obj[name]=original;});
  }
  hook(win,'fetch',original=>function(...args) {
    const p=active() && start(args[0]);
    if (!p) return original.apply(this,args);
    try {
      return original.apply(this,args).then(response=>{
        finish(p,response.status,false);
        return response;
      },error=>{finish(p,0,true);throw error;});
    } catch (error) {finish(p,0,true);throw error;}
  });
  const proto=win.XMLHttpRequest?.prototype,xhr=new WeakMap();
  hook(proto,'open',original=>function(...args) {
    const result=original.apply(this,args);
    xhr.set(this,args[1]);
    return result;
  });
  hook(proto,'send',original=>function(...args) {
    const p=active() && start(xhr.get(this));
    if (!p) return original.apply(this,args);
    const done=()=>finish(p,this.status,this.status===0);
    this.addEventListener('loadend',done,{once:true});
    try {return original.apply(this,args);}
    catch (error) {this.removeEventListener('loadend',done);finish(p,0,true);throw error;}
  });
  return ()=>Array.from(pending,p=>({...p,kind:'asset',detail:'Loading '+p.file}));
}

export function createFlight({now,emit}) {
  let current=null;
  function stop() {
    if (!current) return;
    const previous=current;
    current=null;
    for (const remove of previous.cleanup) {
      try {remove();} catch {} // The old frame may already have navigated.
    }
  }
  function attach(doc) {
    if (!doc || current?.doc===doc || !doc.defaultView || doc.URL==='about:blank') return;
    stop();
    const win=doc.defaultView,cleanup=[],held=new Map();
    const session=current={doc,cleanup,held};
    // Frame PerformanceEntry times are relative to the iframe's navigation.
    // Convert all starts and ends into the parent tester's elapsed clock.
    const offset=now()-win.performance.now();
    const stamp=t=>Math.max(0,Math.round(offset+t));
    const active=()=>current===session;
    const send=record=>{if (active()) emit(record);};
    function listen(el,type,callback) {
      el.addEventListener(type,callback,{capture:true,passive:true});
      cleanup.push(()=>el.removeEventListener(type,callback,true));
    }
    function observe(type,visit,source=win) {
      const Observer=source.PerformanceObserver;
      if (!Observer?.supportedEntryTypes?.includes(type)) return false;
      try {
        const observer=new Observer(list=>{
          if (active()) for (const item of list.getEntries()) visit(item);
        });
        observer.observe(type==='event'?{type,buffered:true,durationThreshold:40}:{type,buffered:true});
        cleanup.push(()=>observer.disconnect());
        return true;
      } catch {return false;}
    }
    const file=files(doc);
    session.pending=network(win,now,send,file,observe,cleanup,active,stamp);
    actions(doc,listen,now,send,held,stamp);
    observe('longtask',entry=>{
      const ms=Math.round(entry.duration);
      send({kind:'task',at:stamp(entry.startTime),end:stamp(entry.startTime+entry.duration),ms,detail:'Main thread busy · '+ms+' ms'});
    });
    // Chrome reports animation frames to the tester's top-level window, even
    // when an iframe did the work. Its clock starts before the game document.
    const owner=win.parent || win;
    const frameOffset=now()-owner.performance.now();
    const frameTime=t=>Math.max(0,Math.round(frameOffset+t));
    observe('long-animation-frame',entry=>{
      if (!(entry.duration>=100) || frameOffset+entry.startTime+entry.duration<offset) return;
      const ms=Math.round(entry.duration),blockingMs=Math.round(entry.blockingDuration || 0);
      // Browser entries can include URLs, element labels and arbitrary invoker
      // strings. Keep only timings and bounded identifiers from local scripts.
      const scripts=[];
      for (const s of [...(entry.scripts || [])].sort((a,b)=>b.duration-a.duration)) {
        if (owner!==win && s.window!==win) continue;
        const name=file(s.sourceURL);
        if (!/\.m?js$/i.test(name)) continue;
        const script={file:name,at:frameTime(s.startTime),end:frameTime(s.startTime+s.duration),ms:Math.round(s.duration)};
        if (typeof s.sourceFunctionName==='string' && /^[a-zA-Z_$][\w$]{0,47}$/.test(s.sourceFunctionName)) script.fn=s.sourceFunctionName;
        if (Number.isSafeInteger(s.sourceCharPosition) && s.sourceCharPosition>=0) script.position=s.sourceCharPosition;
        if (s.forcedStyleAndLayoutDuration>0) script.layoutMs=Math.round(s.forcedStyleAndLayoutDuration);
        scripts.push(script);
        if (scripts.length===3) break;
      }
      const summary=scripts.map(s=>s.file+(s.fn?' '+s.fn:'')+(s.position!=null?' @'+s.position:'')+' '+s.ms+' ms');
      send({kind:'animation',at:frameTime(entry.startTime),end:frameTime(entry.startTime+entry.duration),ms,blockingMs,scripts,
        detail:['Frame '+ms+' ms',blockingMs+' ms blocking',...summary].join(' · ')});
    },owner);
    observe('event',entry=>{
      if (privateTarget(entry.target) || !/^(?:click|pointerdown|pointerup|keydown|keyup|mousedown|mouseup|touchstart|touchend)$/.test(entry.name)) return;
      const delay=Math.max(0,Math.round(entry.processingStart-entry.startTime)),ms=Math.round(entry.duration);
      send({kind:'input',at:stamp(entry.startTime),end:stamp(entry.startTime+entry.duration),ms,delay,
        detail:entry.name+' · '+delay+' ms wait · '+ms+' ms to paint'});
    });
    listen(win,'error',event=>{
      const script=event.target===win;
      const name=file(script?event.filename:event.target?.src || event.target?.href);
      const line=Number.isSafeInteger(event.lineno) && event.lineno>0?' line '+event.lineno:'';
      send({kind:'error',at:now(),detail:(script?'Script error':'Resource failed')+(name?' · '+name:'')+line,...(name?{file:name}:{})});
    });
    listen(win,'unhandledrejection',()=>send({kind:'error',at:now(),detail:'Unhandled asynchronous error'}));
    listen(doc,'webglcontextlost',()=>send({kind:'error',at:now(),detail:'Graphics context lost'}));
    listen(doc,'webglcontextrestored',()=>send({kind:'scene',at:now(),detail:'Graphics context restored'}));
    let last='';
    function update() {
      if (!active()) return;
      const {scene}=screen(doc);
      if (scene!==last) send({kind:'scene',at:now(),detail:last=scene});
    }
    function watch() {
      update();
      if (!win.MutationObserver) return;
      const observer=new win.MutationObserver(update);
      for (const id of ['asset-status','loading','welcome','inspector','inspect-title','model-status','room-transition','room-destination','room-step','field-notebook','collection-card','senet-game-dialog','help']) {
        const el=doc.getElementById(id);
        if (el) observer.observe(el,{attributeFilter:['open','hidden'],childList:true});
      }
      cleanup.push(()=>observer.disconnect());
    }
    if (doc.readyState==='loading') listen(doc,'DOMContentLoaded',watch);
    else watch();
  }
  function context() {
    if (!current) return 'Starting the game';
    const {scene,position}=screen(current.doc);
    const held=Array.from(current.held.values(),v=>v.name);
    return [scene,position,held.length?'Held '+held.join(' + '):''].filter(Boolean).join(' · ');
  }
  return {attach,context,pending:()=>current?.pending()||[],stop};
}
