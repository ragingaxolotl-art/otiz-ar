/* User-supplied scraping and credited Foley, activated after a user gesture. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombAudio=api;})(typeof window==='object'?window:globalThis,function(){
 function spinEnvelope(phase,distance=0){return(.12+.88*Math.sin(phase)**2)/(1+.012*Math.max(0,distance)**2);}
 // This 0.24 s whoosh peaks at 0.075 s. Align that peak with each end sweep.
 function spinSampleOffset(phase,duration){return(((phase/Math.PI+.8125)%1+1)%1)*duration;}
 function stride(state,distance,grounded,crouched=false,stepLength=.62){
  if(!grounded||!Number.isFinite(distance)||distance>.5)return{distance:0,step:false};
  const total=state.distance+distance,span=crouched?.45:Math.max(.25,stepLength);return{distance:total>=span?total%span:total,step:distance>.001&&total>=span};
 }
 // The offsets below are seconds in the levelled mono bank. Leave the gaps
 // between clips silent so a resampler cannot play part of the next event.
 const clips={"on":[0.075,0.159],"off":[0.309,0.192],"page":[0.576,0.375],"wood":[1.026,0.448],"chime":[1.549,1.385],"latch":[3.009,0.966],"snap":[4.05,0.248],"pop":[4.373,0.404],"pencil":[4.852,0.547],"shield":[5.474,0.618],"shutter":[6.167,0.328],"jewel":[6.57,0.671],"gallop":[7.316,2.096],"cloth":[9.487,0.524],"signal":[10.086,3.316]};
 const cues={
  on:['on',.54],off:['off',.48],beam:['on',.34,1.14],page:['page',.39],
  wood:['wood',.23],chime:['chime',.26],latch:['latch',.23],snap:['snap',.22],
  pop:['pop',.28],pencil:['pencil',.42],shield:['shield',.25],shutter:['shutter',.38],
  jewel:['jewel',.5],cloth:['cloth',.56],land:['wood',.13,.8],catch:['cloth',.62,1.4],
  signal:['signal',.18],trophy:['chime',.34,1.1],gate:['snap',.18,1.33],lift:['cloth',.42,1.25],
  block:['shield',.27,.86],hit:['wood',.22,.76],slide:['cloth',.44,.88]
 };
 const files={bank:'tomb-effects.mp3?v=1',potShatter:'freesound_community-065361_ceramic-cup-shatters-on-tile-floor-39580.mp3',
  stickClatter:'stick-clatter.mp3',scrape:'coffin-stone-scrape.mp3?v=stone-1',
  drop0:'coffin-drop-0.wav',drop1:'coffin-drop-1.wav',step0:'footstep-0.wav',step1:'footstep-1.wav',step2:'footstep-2.wav',whoosh:'floraphonic-swing-whoosh-6-198499.mp3'};
 const stepFiles=['step0','step1','step2'];
 const minGap={page:110,wood:95,shield:95,hit:95,chime:750,gate:140,step:95,stickClatter:95,scrape:100,drop:70,cloth:130,signal:3450,trophy:850,lift:170,pencil:360};
 function create({button,AudioContextClass=window.AudioContext||window.webkitAudioContext}){
  let enabled=true,stored=true;
  try{enabled=localStorage.getItem('tomb-sound')!=='off';}catch{}
  const settings=document.getElementById('tomb-audio-settings');
  const controls=[button];
  if(settings){
   const copy=document.createElement('button');copy.id='effects-settings';copy.type='button';
   settings.append(copy);controls.push(copy);
  }
  let ctx=null,master=null,walk={distance:0},previous=null,spinVoice=null,horse=null,epoch=0;
  const retryFiles=new Set();
  const bankEnd=Math.max(...Object.values(clips).map(([start,length])=>start+length));
  const buffers=new Map(),loading=new Map(),retryAt=new Map(),playing=new Set(),last=new Map(),waiting=new Map();
  const quiet=()=>!enabled||document.hidden;
  function ui(){
   if(!AudioContextClass)enabled=false;
   for(const control of controls){
    if(!AudioContextClass){
     control.textContent=control===button?'Effects off':'Effects unavailable';
     control.title='This browser could not start sound effects. Reload to try again.';
     control.setAttribute('aria-pressed','false');
     control.disabled=true;
     continue;
    }
    control.textContent=enabled?'Effects on':'Effects off';
    control.setAttribute('aria-pressed',String(enabled));
    control.setAttribute('aria-label','Sound effects');
    control.title='Sound effects · music is separate';
   }
  }
  function load(key){
   if(!ctx||quiet()||!Object.hasOwn(files,key))return;
   if(buffers.has(key))return Promise.resolve(buffers.get(key));
   if(loading.has(key))return loading.get(key);
   if(performance.now()<(retryAt.get(key)||0))return;
   // Chrome may cache a school network notice as a successful response.
   // Only request fresh bytes for the particular file that failed.
   const promise=fetch('assets/egypt/audio/'+files[key],{priority:'low',cache:retryFiles.has(key)?'reload':'default'})
    .then(response=>{if(!response.ok)throw Error(key);return response.arrayBuffer();})
    .then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{
     // Some decoders accept the undamaged beginning of a short MP3.
     if(key==='bank'&&buffer.duration<bankEnd-.015)throw Error('Incomplete effects file');
     retryFiles.delete(key);retryAt.delete(key);
     buffers.set(key,buffer);return buffer;
    })
    .catch(()=>{retryFiles.add(key);retryAt.set(key,performance.now()+15000);console.warn('Sound unavailable:',files[key]);})
    .finally(()=>loading.delete(key));
   loading.set(key,promise);return promise;
  }
  function warm(group){
   const names=group==='range'?['whoosh','stickClatter','potShatter']:group==='opening'?['scrape','drop0','drop1']:['bank',...stepFiles];
   for(const key of names)load(key);
  }
  function unlock(){
   if(quiet()||!AudioContextClass)return;
   if(!ctx){
    try{ctx=new AudioContextClass();master=ctx.createGain();master.gain.value=.6;master.connect(ctx.destination);}
    catch{AudioContextClass=null;ctx=null;ui();return;}
    warm('explore');
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
  }
  function free(voice){
   if(!playing.delete(voice))return;
   voice.source.disconnect();voice.gain.disconnect();voice.panner?.disconnect();
   if(spinVoice===voice)spinVoice=null;
   if(horse===voice)horse=null;
  }
  function voiceFor(buffer,level,rate=1,stereo=false){
   if(quiet()||!buffer||ctx?.state!=='running'||playing.size>=10)return;
   const source=ctx.createBufferSource(),gain=ctx.createGain(),panner=stereo?ctx.createStereoPanner?.():null;
   source.buffer=buffer;source.playbackRate.value=rate;gain.gain.value=level;
   source.connect(gain);
   if(panner){gain.connect(panner);panner.connect(master);}else gain.connect(master);
   const voice={source,gain,panner};
   playing.add(voice);source.onended=()=>free(voice);return voice;
  }
  function fade(voice){
   if(!voice||!playing.has(voice))return;
   const now=ctx.currentTime,param=voice.gain.gain;
   param.cancelScheduledValues(now);param.setTargetAtTime(0,now,.009);
   try{voice.source.stop(now+.05);}catch{}
  }
  function stopSpin(){fade(spinVoice);spinVoice=null;}
  function stop(){
   epoch++;waiting.clear();last.clear();previous=null;walk={distance:0};
   for(const v of playing){try{v.source.stop();}catch{}free(v);}
  }
  function setEffects(next,persist){
   if(!AudioContextClass||next===enabled)return;
   enabled=next;
   if(persist){
    try{localStorage.setItem('tomb-sound',enabled?'on':'off');stored=true;}catch{stored=false;}
   }
   // A deliberate re-enable can follow a network change. Don't make the
   // student wait for an automatic retry or fetch the working files again.
   if(enabled){retryAt.clear();unlock();cue('on');}else stop();
   ui();button.dispatchEvent(new Event('effectschange'));
  }
  for(const control of controls)control.onclick=()=>setEffects(!enabled,true);
  // A class may have both editions open. Mute the other game too, but
  // never start its sound remotely or discard a choice it could not save.
  function applyMute(event){
   if(!settings||!enabled||!stored)return;
   try{if(event?event.storageArea!==localStorage:localStorage.getItem('tomb-sound')!=='off')return;}catch{return;}
   setEffects(false,false);
  }
  window.addEventListener('storage',e=>{if(e.key==='tomb-sound'&&e.newValue==='off')applyMute(e);});
  window.addEventListener('pageshow',e=>{if(e.persisted)applyMute();});
  const welcome=document.getElementById('welcome');
  function activate(event){
   if(controls.includes(event.target))return;
   // Let a class choose silence in the welcome settings before any download.
   if(welcome&&!welcome.hidden){
    if(!event.target.closest?.('#start-landscape,#start-cardboard'))return;
    // Tabbing past Start on the way to the sound settings is navigation.
    if(event.type==='keydown'&&event.key!=='Enter'&&event.key!==' ')return;
   }
   unlock();
  }
  document.addEventListener('pointerdown',activate,{passive:true});
  document.addEventListener('keydown',activate);
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){stop();ctx?.suspend().catch(()=>{});}
   else{applyMute();if(ctx)unlock();}
  });
  window.addEventListener('pagehide',stop);
  function spin({phase=0,omega=0,distance=0,pan=0,active=true}={}){
   if(!active||quiet()||ctx?.state!=='running'){stopSpin();return;}
   const buffer=buffers.get('whoosh');if(!buffer){load('whoosh');return;}
   const rate=Math.max(.5,Math.min(2.8,omega/Math.PI*buffer.duration));
   if(!spinVoice){
    spinVoice=voiceFor(buffer,0,rate,true);if(!spinVoice)return;
    spinVoice.source.loop=true;spinVoice.source.start(0,spinSampleOffset(phase,buffer.duration));
   }
   spinVoice.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.01);
   spinVoice.gain.gain.setTargetAtTime(.24*spinEnvelope(phase,distance),ctx.currentTime,.008);
   spinVoice.panner?.pan.setTargetAtTime(Math.max(-.9,Math.min(.9,pan)),ctx.currentTime,.02);
  }
  function gallop(speed){
   if(quiet()||ctx?.state!=='running'||!Number.isFinite(speed)||Math.abs(speed)<.4){if(horse){fade(horse);horse=null;}return;}
   const pace=Math.min(1,Math.abs(speed)/10),rate=.64+.44*pace;
   if(!horse){
    const buffer=buffers.get('bank');if(!buffer){load('bank');return;}
    horse=voiceFor(buffer,0,rate);if(!horse)return;
    const [offset,length]=clips.gallop;
    horse.source.loop=true;horse.source.loopStart=offset;horse.source.loopEnd=offset+length;
    horse.source.start(0,offset);
   }
   horse.source.playbackRate.setTargetAtTime(rate,ctx.currentTime,.07);
   horse.gain.gain.setTargetAtTime(.16+.13*pace,ctx.currentTime,.055);
  }
  // Only a recent action may survive its first download. A mute, exit,
  // new action of the same kind or tab change invalidates pending sounds.
  function play(key,stage=0,options={}){
   if(quiet()||!ctx)return;
   const spec=Object.hasOwn(cues,key)?cues[key]:null;
   const sample=spec?'bank':key==='step'?stepFiles[Math.floor(Math.random()*3)]:key==='drop'?'drop'+(stage%2):key;
   if(!Object.hasOwn(files,sample))return;
   const time=performance.now();
   if(time-(last.get(key)??-Infinity)<(minGap[key]||50))return;
   last.set(key,time);
   let live=null,cancelled=false;
   const token=epoch;
   function begin(buffer){
    if(!buffer||cancelled||epoch!==token||time!==last.get(key)||quiet())return;
    const clip=spec?clips[spec[0]]:null;
    const rate=spec?(spec[2]||1):key==='scrape'?1:key==='step'?.95+Math.random()*.1:1+stage*.09;
    const level=spec?spec[1]:key==='step'?.25:key==='scrape'?.38:.48;
    live=voiceFor(buffer,level,rate);if(!live)return;
    const requested=clip?clip[1]:Number.isFinite(options.duration)?Math.max(.05,options.duration):key==='scrape'?1.3:key==='step'?.55:1.1;
    const {source,gain}=live;
    source.loop=key==='scrape'&&requested>buffer.duration;
    const offset=Math.max(0,Math.min(buffer.duration-.001,clip?clip[0]:options.offset||0));
    const duration=source.loop?requested:Math.min(buffer.duration-offset,requested),end=ctx.currentTime+duration/rate;
    if(key==='scrape'){gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(level,ctx.currentTime+.025);}
    gain.gain.setValueAtTime(level,Math.max(ctx.currentTime,end-Math.min(.06,duration*.16)));
    gain.gain.linearRampToValueAtTime(0,end);source.start(0,offset,duration);
   }
   const loaded=buffers.get(sample);
   if(loaded&&ctx.state==='running')begin(loaded);
   else{
    const promise=load(sample);if(!promise)return;
    const limit=key==='step'?115:key==='scrape'?650:320;
    waiting.set(key,time);
    promise.then(buffer=>{
     if(waiting.get(key)!==time)return;
     waiting.delete(key);if(performance.now()-time<limit)begin(buffer);
    });
   }
   return ()=>{cancelled=true;fade(live);};
  }
  function cue(key){if(Object.hasOwn(cues,key))return play(key);}
  function potImpact(){stopSpin();return play('potShatter',0,{duration:4.2,offset:.22});}
  function stickClatter(){return play('stickClatter',0,{duration:1.2});}
  function update({x,z,grounded,crouched,active,stepLength=.62}){
   if(!active||quiet()){previous=null;walk={distance:0};return;}
   if(previous){
    const distance=Math.hypot(x-previous.x,z-previous.z);
    walk=stride(walk,distance,grounded,crouched,stepLength);
    if(grounded&&!previous.grounded&&distance<.5)cue('land');
    else if(walk.step)play('step');
   }
   previous={x,z,grounded};
  }
  ui();return{play,update,stop,spin,potImpact,stickClatter,cue,warm,gallop,unlock,get enabled(){return enabled;}};
 }
 return{stride,spinEnvelope,spinSampleOffset,create,clips,cues};
});
