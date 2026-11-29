/* User-supplied scraping and credited Foley, activated after a user gesture. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombAudio=api;})(typeof window==='object'?window:globalThis,function(){
 function spinEnvelope(phase,distance=0){return(.12+.88*Math.sin(phase)**2)/(1+.012*Math.max(0,distance)**2);}
 // This 0.24 s whoosh peaks at 0.075 s. Align that peak with each end sweep.
 function spinSampleOffset(phase,duration){return(((phase/Math.PI+.8125)%1+1)%1)*duration;}
 function stride(state,distance,grounded,crouched=false,stepLength=.62){
  if(!grounded||!Number.isFinite(distance)||distance>.5)return{distance:0,step:false};
  const total=state.distance+distance,span=crouched?.45:Math.max(.25,stepLength);return{distance:total>=span?total%span:total,step:distance>.001&&total>=span};
 }
 function create({button,AudioContextClass=window.AudioContext||window.webkitAudioContext}){
  let enabled=true;try{enabled=localStorage.getItem('tomb-sound')!=='off';}catch{}
  let ctx=null,master=null,loading=null,walk={distance:0},previous=null,spinVoice=null;const buffers=new Map(),playing=new Set();
  const files={potShatter:'freesound_community-065361_ceramic-cup-shatters-on-tile-floor-39580.mp3',stickClatter:'stick-clatter.mp3',scrape:'coffin-stone-scrape.mp3?v=stone-1',drop0:'coffin-drop-0.wav',drop1:'coffin-drop-1.wav',step0:'footstep-0.wav',step1:'footstep-1.wav',step2:'footstep-2.wav',whoosh:'floraphonic-swing-whoosh-6-198499.mp3'};
  function ui(){button.textContent=enabled?'Sound on':'Sound off';button.setAttribute('aria-pressed',String(enabled));}
  function unlock(){if(!enabled||!AudioContextClass)return;if(!ctx){ctx=new AudioContextClass();master=ctx.createGain();master.gain.value=.6;master.connect(ctx.destination);loading=Promise.all(Object.entries(files).map(async([key,file])=>{try{const r=await fetch('assets/egypt/audio/'+file);if(!r.ok)throw Error(file);buffers.set(key,await ctx.decodeAudioData(await r.arrayBuffer()));}catch(e){console.warn('Sound unavailable:',file);}}));}if(ctx.state==='suspended')ctx.resume().catch(()=>{});}
  function stopSpin(){if(!spinVoice)return;const v=spinVoice;spinVoice=null;try{v.gain.gain.setTargetAtTime(0,ctx.currentTime,.008);v.source.stop(ctx.currentTime+.035);}catch{}}
  function stop(){stopSpin();for(const source of playing){try{source.stop();}catch{}}playing.clear();}
  function spin({phase=0,omega=0,distance=0,pan=0,active=true}={}){
   if(!active||!enabled||!ctx||ctx.state!=='running'||document.hidden){stopSpin();return;}const buffer=buffers.get('whoosh');if(!buffer)return;
   if(!spinVoice){const source=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner?.();source.buffer=buffer;source.loop=true;source.playbackRate.value=Math.max(.5,Math.min(2.8,omega/Math.PI*buffer.duration));gain.gain.value=0;source.connect(gain);if(panner){gain.connect(panner);panner.connect(master);}else gain.connect(master);const voice={source,gain,panner};spinVoice=voice;playing.add(source);source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect();panner?.disconnect();if(spinVoice===voice)spinVoice=null;};source.start(0,spinSampleOffset(phase,buffer.duration));}
   spinVoice.source.playbackRate.setTargetAtTime(Math.max(.5,Math.min(2.8,omega/Math.PI*buffer.duration)),ctx.currentTime,.01);
   spinVoice.gain.gain.setTargetAtTime(.24*spinEnvelope(phase,distance),ctx.currentTime,.008);spinVoice.panner?.pan.setTargetAtTime(Math.max(-.9,Math.min(.9,pan)),ctx.currentTime,.02);
  }
  function potImpact(){stopSpin();return play('potShatter',0,{duration:4.2,offset:.22});}
  function stickClatter(){return play('stickClatter',0,{duration:1.2});}
  button.onclick=()=>{enabled=!enabled;try{localStorage.setItem('tomb-sound',enabled?'on':'off');}catch{}if(!enabled)stop();else unlock();ui();};
  document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',()=>{previous=null;walk={distance:0};if(document.hidden){stop();ctx?.suspend();}});
  function play(key,stage=0,options={}){if(!enabled||!ctx||ctx.state!=='running'||document.hidden)return;const sample=key==='step'?'step'+Math.floor(Math.random()*3):key==='drop'?'drop'+(stage%2):key;if(!buffers.has(sample))return;const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffers.get(sample);source.playbackRate.value=key==='scrape'?1:key==='step'?.95+Math.random()*.1:1+stage*.09;const level=key==='step'?.25:key==='scrape'?.38:.48;gain.gain.value=level;source.connect(gain);gain.connect(master);playing.add(source);source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect();};const requested=Number.isFinite(options.duration)?Math.max(.05,options.duration):key==='scrape'?1.3:key==='step'?.55:1.1;source.loop=key==='scrape'&&requested>source.buffer.duration;const offset=Math.max(0,Math.min(source.buffer.duration-.001,options.offset||0)),duration=source.loop?requested:Math.min(source.buffer.duration-offset,requested),end=ctx.currentTime+duration/source.playbackRate.value;if(key==='scrape'){gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(level,ctx.currentTime+.025);}gain.gain.setValueAtTime(level,Math.max(ctx.currentTime,end-.06));gain.gain.linearRampToValueAtTime(0,end);source.start(0,offset,duration);return()=>{const now=ctx.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(level,now);gain.gain.linearRampToValueAtTime(0,now+.06);try{source.stop(now+.065);}catch{}};}
  function update({x,z,grounded,crouched,active,stepLength=.62}){if(!active||!enabled){previous=null;walk={distance:0};return;}if(previous){walk=stride(walk,Math.hypot(x-previous.x,z-previous.z),grounded,crouched,stepLength);if(walk.step)play('step');}previous={x,z};}
  ui();return{play,update,stop,spin,potImpact,stickClatter};
 }
 return{stride,spinEnvelope,spinSampleOffset,create};
});
