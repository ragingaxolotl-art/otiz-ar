export const SENET_CUES=['toss','land','select','step','capture','water','rebirth','bonus','home','win','pass'];
export function createSenetAudio(mount){
 let enabled=true;try{enabled=localStorage.getItem('senet-effects')!=='off';}catch{}
 let ctx=null,master=null;const buffers=new Map(),loading=new Map(),active=new Set();
 const button=document.createElement('button');button.type='button';button.id='senet-effects-toggle';mount?.append(button);
 const ui=()=>{button.textContent=enabled?'Effects on':'Effects off';button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',enabled?'Mute Senet sound effects':'Enable Senet sound effects');};
 function unlock(){if(!enabled)return;const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
  if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.gain.value=.38;master.connect(ctx.destination);
   for(const key of SENET_CUES)loading.set(key,fetch(`assets/egypt/audio/senet/${key}.mp3`).then(r=>{if(!r.ok)throw Error(key);return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(b=>buffers.set(key,b)).catch(()=>{}));
  }if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function cue(key){if(!enabled||document.hidden||!SENET_CUES.includes(key))return;unlock();
  const play=()=>{if(!enabled||document.hidden||ctx?.state!=='running'||!buffers.has(key))return;const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffers.get(key);gain.gain.value=key==='step'?.55:key==='select'?.65:1;source.connect(gain);gain.connect(master);active.add(source);source.onended=()=>{active.delete(source);source.disconnect();gain.disconnect();};source.start();button.dataset.lastCue=key;};
  if(buffers.has(key))play();else loading.get(key)?.then(play);
 }
 function stop(){for(const s of active)try{s.stop();}catch{}active.clear();}
 button.onclick=()=>{enabled=!enabled;try{localStorage.setItem('senet-effects',enabled?'on':'off');}catch{}if(enabled){unlock();cue('select');}else stop();ui();};
 document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();ctx?.suspend();}});ui();
 return{cue,unlock,stop};
}
