/* One music player per page. The embedded Senet table shares its parent. */
(function(){
 'use strict';
 if(window.parent!==window)return;
 const settings=document.getElementById('tomb-audio-settings');
 const mount=document.getElementById('mode-controls')||document.querySelector('.game-room-nav');
 if(!mount)return;
 const originals=[
  {file:'ancient-egypt-music-1.mp3',title:'Ancient Egyptian',by:'ElevenLabs',gain:.64},
  {file:'ancient-egypt-music-2.mp3',title:'Dark ancient Egypt',by:'ElevenLabs',gain:.53}
 ];
 const tracks=settings?[
  {file:'tomb-expedition.mp3',title:'Egypt Expedition',by:'SamuelFJohanns'},
  {file:'tomb-faiyum.mp3',title:'Fading Light of the Faiyum',by:'ArizonaGuide'},
  {file:'tomb-pharaoh.mp3',title:'Anguish of the Pharaoh',by:'ArizonaGuide'},
  ...originals
 ]:originals;
 let index=0,enabled=true,stored=true,started=false,volume=.25,pending=false,serial=0,failed=0;
 try{
  enabled=localStorage.getItem('field-lab-music')!=='off';
  const v=localStorage.getItem('field-lab-music-volume');
  if(v!==null&&Number.isFinite(Number(v)))volume=Math.max(0,Math.min(1,Number(v)));
  if(settings)index=Math.max(0,tracks.findIndex(t=>t.file===localStorage.getItem('tomb-song')));
 }catch{}
 function save(key,value){try{localStorage.setItem(key,value);return true;}catch{return false;}}
 function element(tag,cls){const el=document.createElement(tag);if(cls)el.className=cls;return el;}
 function button(id,text){const b=element('button');b.id=id;b.type='button';b.textContent=text||'';return b;}
 const audio=element('audio');audio.id='field-lab-music';audio.preload='none';document.body.append(audio);
 const controls=element('div','music-controls');controls.setAttribute('role','group');controls.setAttribute('aria-label','Music controls');
 const toggle=button('music-toggle'),next=button('music-next','Next song');
 controls.append(toggle,next);mount.append(controls);
 const toggles=[toggle],list=element('select');
 if(settings){
  const second=button('music-settings');toggles.push(second);
  const label=element('label');label.textContent='Soundtrack ';list.id='tomb-tracks';list.setAttribute('aria-label','Soundtrack');
  for(const [i,t] of tracks.entries())list.add(new Option(t.title+' · '+t.by,String(i)));
  label.append(list);settings.append(second,label);
  list.onchange=()=>choose(Number(list.value));
  // On some keyboards Home and End scroll the help panel away from a
  // closed selector. Keep its five choices in reach. The open menu,
  // modifier shortcuts and typing a title stay with the browser.
  list.addEventListener('keydown',event=>{
   if(window.TombMac||event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.isComposing)return;
   if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
   if(!globalThis.CSS?.supports?.('selector(:open)')||list.matches(':open'))return;
   event.preventDefault();
   const last=tracks.length-1;
   const target=event.key==='Home'?0:event.key==='End'?last:
    Math.min(last,Math.max(0,index+(event.key==='ArrowUp'?-1:1)));
   if(target===index)return;
   list.value=String(target);
   list.dispatchEvent(new Event('input',{bubbles:true}));
   list.dispatchEvent(new Event('change',{bubbles:true}));
  });
 }
 const label=element('label','music-volume');label.textContent='Music volume ';
 const slider=element('input');slider.type='range';slider.min='0';slider.max='100';slider.value=String(Math.round(volume*100));slider.setAttribute('aria-label','Music volume');label.append(slider);
 (settings||document.getElementById('help')||mount).append(label);
 function ui(){
  const track=tracks[index],title=track.title+' · '+track.by;
  for(const b of toggles){
   b.textContent=enabled?'Music on':'Music off';
   b.setAttribute('aria-pressed',String(enabled));
   b.setAttribute('aria-label','Music · '+title);
   b.title=title;
  }
  list.value=String(index);audio.volume=volume*(track.gain||1);
  next.title=pending?(enabled?'Playback paused. Use a game control to retry.':'Music unavailable. Turn music on to retry.'):'Next · '+tracks[(index+1)%tracks.length].title;
 }
 // A media element cannot set fetch cache options. After a failed load,
 // give only that song a fresh URL the next time it is selected.
 const revisions=new Map();
 let segment=null;
 function play(){
  if(!enabled||document.hidden||!started)return;
  const id=++serial;
  pending=false;ui();
  // A request may have failed after mute or while the page was hidden.
  // A new play call alone cannot clear a media element's failed source.
  if(audio.error||audio.dataset.track!==String(index)){
   segment=null;
   audio.dataset.track=String(index);
   const revision=revisions.get(index);
   audio.src='assets/egypt/audio/'+tracks[index].file+(revision?'?retry='+revision:'');
  }
  audio.play()?.catch(()=>{
   // A mute, track change or tab switch retires the old play request.
   // Only an interruption of the current request needs a fresh gesture.
   if(serial!==id||!enabled||document.hidden)return;
   pending=true;ui();
  });
 }
 function choose(i,automatic=false){
  serial++;index=i;pending=false;
  if(!automatic){failed=0;save('tomb-song',tracks[index].file);}
  if(enabled&&started)play();else ui();
 }
 function advance(){choose((index+1)%tracks.length,true);}
 function setMusic(nextState,persist){
  enabled=nextState;pending=false;failed=0;
  if(persist)stored=save('field-lab-music',enabled?'on':'off');
  if(enabled){if(!settings)started=true;play();}
  else{serial++;audio.pause();}
  ui();
 }
 for(const b of toggles)b.onclick=()=>setMusic(!enabled,true);
 // Resume a paused tab only if the class did not mute music elsewhere.
 // A blocked write leaves the local choice in force for this visit.
 function applyMute(event){
  if(!settings||!enabled||!stored)return;
  try{if(event?event.storageArea!==localStorage:localStorage.getItem('field-lab-music')!=='off')return;}catch{return;}
  setMusic(false,false);
 }
 window.addEventListener('storage',e=>{if(e.key==='field-lab-music'&&e.newValue==='off')applyMute(e);});
 next.onclick=()=>{started=true;choose((index+1)%tracks.length);};
 function unusable(){
  const song=Number(audio.dataset.track);
  if(!Number.isInteger(song))return;
  revisions.set(song,(revisions.get(song)||0)+1);
  delete audio.dataset.track;
  segment=null;
  if(!enabled||document.hidden)return;
  if(++failed<tracks.length)advance();
  else{enabled=false;pending=true;ui();}
 }
 // Chrome can report the full MP3 duration and even jump its playhead
 // to the end when only the first second was cached. Compare with time
 // actually available since the last play, seek or speed change.
 function markPosition(){
  if(Number.isFinite(audio.currentTime)){
   segment={at:performance.now(),from:audio.currentTime,rate:audio.playbackRate||1};
  }
 }
 audio.addEventListener('playing',()=>{markPosition();pending=false;ui();});
 audio.addEventListener('seeked',markPosition);
 audio.addEventListener('ratechange',markPosition);
 audio.addEventListener('ended',()=>{
  // All five local songs exceed a minute. Allow a few seconds for
  // imprecise timestamps, short pauses and coarse MP3 duration estimates.
  const early=segment&&segment.from+(performance.now()-segment.at)*segment.rate/1000+3<audio.duration;
  if(early||audio.duration<55){unusable();return;}
  failed=0;
  advance();
 });
 audio.addEventListener('error',()=>{if(audio.error)unusable();});
 slider.oninput=()=>{volume=Number(slider.value)/100;ui();save('field-lab-music-volume',String(volume));};
 document.addEventListener('keydown',event=>{
  if(!pending||!enabled||!started||event.repeat||event.isComposing||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.target.closest?.('dialog,input,textarea,select,[contenteditable],#tomb-audio-settings'))return;
  if(event.key===' '&&event.target.closest?.('button,a'))return;
  if(/^(?:[wasdeqrczxl ]|Arrow(?:Up|Down|Left|Right))$/i.test(event.key))play();
 });
 document.addEventListener('click',event=>{
  if(event.target.closest('#start-landscape,#start-cardboard,[data-throw]')){started=true;if(audio.paused)play();}
  else if(pending&&enabled&&started&&!event.target.closest('.music-controls,#tomb-audio-settings'))play();
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden){serial++;audio.pause();}else{applyMute();play();}});
 window.addEventListener('pagehide',()=>{serial++;audio.pause();});
 window.addEventListener('pageshow',event=>{if(event.persisted){applyMute();play();}});
 ui();
})();
