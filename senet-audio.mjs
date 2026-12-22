export const SENET_CUES=['toss','land','select','step','capture','water','rebirth','bonus','home','win','pass'];
export function createSenetAudio(mount){
 const frame=window.frameElement;
 const dialog=frame?.closest('dialog');
 const host=frame?.id==='senet-game-frame'?frame.ownerDocument.getElementById('tomb-sound'):null;
 let enabled=true;
 if(host)enabled=host.getAttribute('aria-pressed')!=='false';
 else try{enabled=localStorage.getItem('senet-effects')!=='off';}catch{}
 let ctx=null,master=null,epoch=0,suspendTimer,away=false;
 const retryFiles=new Set();
 const buffers=new Map(),loading=new Map(),retryAt=new Map(),active=new Set();
 const button=document.createElement('button');button.type='button';button.id='senet-effects-toggle';mount?.append(button);
 const ui=()=>{
  button.disabled=!!host?.disabled;
  button.textContent=enabled?'Effects on':'Effects off';
  button.setAttribute('aria-pressed',String(enabled));
  button.setAttribute('aria-label',(enabled?'Mute ':'Enable ')+(host?'game':'Senet')+' sound effects');
 };
 const quiet=()=>away||!enabled||document.hidden||!!(dialog&&!dialog.open);
 function load(key){
  if(!ctx||quiet()||buffers.has(key))return;
  if(loading.has(key))return loading.get(key);
  if(performance.now()<(retryAt.get(key)||0))return;
  const job=fetch('assets/egypt/audio/senet/'+key+'.mp3',{priority:'low',cache:retryFiles.has(key)?'reload':'default'})
   .then(r=>{if(!r.ok)throw Error(key);return r.arrayBuffer();})
   .then(b=>ctx.decodeAudioData(b))
   .then(b=>{buffers.set(key,b);retryFiles.delete(key);retryAt.delete(key);})
   .catch(()=>{retryFiles.add(key);retryAt.set(key,performance.now()+15000);})
   .finally(()=>loading.delete(key));
  loading.set(key,job);
  return job;
 }
 function unlock(event){
  if(quiet()||event?.target===button)return;
  const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
  if(!ctx){
   try{ctx=new AudioContext();master=ctx.createGain();master.gain.value=.38;master.connect(ctx.destination);}
   catch{ctx=null;return;}
   for(const key of SENET_CUES)load(key);
  }
  if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
 }
 function cue(key){
  if(quiet()||!SENET_CUES.includes(key))return;
  unlock();
  const current=epoch,start=performance.now();
  const play=()=>{
   if(current!==epoch||quiet()||ctx?.state!=='running'||!buffers.has(key)||active.size>=6||performance.now()-start>340)return;
   const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffers.get(key);
   gain.gain.value=key==='step'?.55:key==='select'?.65:1;source.connect(gain);gain.connect(master);active.add(source);
   source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect();};
   source.start();button.dataset.lastCue=key;
  };
  if(buffers.has(key))play();else load(key)?.then(play);
 }
 function stop(){epoch++;for(const s of active)try{s.stop();s.disconnect();}catch{}active.clear();}
 let wasEnabled=enabled;
 function sync(){
  if(host)enabled=host.getAttribute('aria-pressed')!=='false';
  const retry=enabled&&!wasEnabled;
  wasEnabled=enabled;
  if(retry)retryAt.clear();
  clearTimeout(suspendTimer);
  if(quiet()){
   stop();
   // Allow a render quantum to release stopped sources before freezing the clock.
   if(ctx)suspendTimer=setTimeout(()=>{if(quiet())ctx.suspend().catch(()=>{});},60);
  }
  else if(ctx){
   unlock();
   if(retry)for(const key of SENET_CUES)load(key);
  }
  ui();
 }
 button.onclick=()=>{
  if(host){host.click();sync();return;}
  enabled=!enabled;try{localStorage.setItem('senet-effects',enabled?'on':'off');}catch{}
  sync();if(enabled)cue('select');
 };
 // These elements outlive the embedded board when the number of players changes.
 const changes=new MutationObserver(sync);
 function observeHost(){
  if(host)changes.observe(host,{attributes:true,attributeFilter:['aria-pressed','disabled']});
  if(dialog)changes.observe(dialog,{attributes:true,attributeFilter:['open']});
 }
 observeHost();
 document.addEventListener('pointerdown',unlock,{passive:true});
 document.addEventListener('keydown',unlock);
 document.addEventListener('visibilitychange',sync);
 window.addEventListener('pagehide',event=>{
  away=true;
  changes.disconnect();
  clearTimeout(suspendTimer);stop();
  if(event.persisted)ctx?.suspend().catch(()=>{});
  else{
   buffers.clear();
   ctx?.close().catch(()=>{});
  }
 });
 window.addEventListener('pageshow',event=>{
  if(!event.persisted)return;
  away=false;observeHost();sync();
 });
 ui();
 return{cue,unlock,stop};
}
