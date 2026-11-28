/* User-supplied ElevenLabs music. One player in the tomb also serves the embedded game. */
(function(){
  'use strict';
  if(window.parent!==window)return;
  const mount=document.getElementById('mode-controls')||document.querySelector('.game-room-nav');
  if(!mount)return;
  const tracks=[
    {src:'assets/egypt/audio/ancient-egypt-music-1.mp3',title:'Ancient Egyptian · track 1'},
    {src:'assets/egypt/audio/ancient-egypt-music-2.mp3',title:'Dark ancient Egypt · track 2'}
  ];
  let index=0,enabled=true,started=false,volume=.25,pending=false;
  try{enabled=localStorage.getItem('field-lab-music')!=='off';const saved=Number(localStorage.getItem('field-lab-music-volume'));if(localStorage.getItem('field-lab-music-volume')!==null&&Number.isFinite(saved))volume=Math.max(0,Math.min(1,saved));}catch{}
  const audio=document.createElement('audio');audio.id='field-lab-music';audio.preload='none';audio.src=tracks[index].src;audio.volume=volume;document.body.append(audio);
  const toggle=document.createElement('button');toggle.type='button';toggle.id='music-toggle';
  const next=document.createElement('button');next.type='button';next.id='music-next';next.textContent='Next song';
  const controls=document.createElement('div');controls.className='music-controls';controls.setAttribute('role','group');controls.setAttribute('aria-label','Music controls');controls.append(toggle,next);mount.append(controls);
  const label=document.createElement('label');label.className='music-volume';label.textContent='Music volume ';
  const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.value=String(Math.round(volume*100));slider.setAttribute('aria-label','Music volume');label.append(slider);
  (document.getElementById('help')||mount).append(label);
  function ui(){toggle.textContent=enabled?(pending?'Play music':'Music on'):'Music off';toggle.setAttribute('aria-pressed',String(enabled));toggle.setAttribute('aria-label',(enabled&&!pending?'Mute music':'Play music')+' · '+tracks[index].title);toggle.title=tracks[index].title;}
  function save(key,value){try{localStorage.setItem(key,value);}catch{}}
  function play(){if(!enabled||document.hidden)return;started=true;pending=false;const attempt=audio.play();attempt?.catch(()=>{pending=true;ui();});ui();}
  toggle.onclick=()=>{if(enabled&&(!started||pending)){play();return;}enabled=!enabled;save('field-lab-music',enabled?'on':'off');if(enabled)play();else audio.pause();ui();};
  function advance(){index=(index+1)%tracks.length;audio.src=tracks[index].src;if(enabled&&started)play();ui();}
  next.onclick=()=>{started=true;advance();};audio.addEventListener('ended',advance);
  audio.addEventListener('error',()=>{pending=true;toggle.textContent='Retry music';toggle.title='Music could not load. Tap to retry.';});
  slider.oninput=()=>{volume=Number(slider.value)/100;audio.volume=volume;save('field-lab-music-volume',String(volume));};
  document.addEventListener('click',event=>{if(event.target.closest('#start-landscape,#start-cardboard,[data-throw]')&&enabled&&(!started||pending))play();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause();else if(started&&enabled)play();});
  ui();
})();
