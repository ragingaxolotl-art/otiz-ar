/* Teacher workspace. Edited dialogue is always handled as plain text. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),C=window.RangerConfig,T=window.AFRAME.THREE;
 const paths={
  expand:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14',collapse:'M10 4V10H4M20 10H14V4M14 20V14H20M4 14H10V20',
  undo:'M9 5L4 10L9 15M4 10H14A6 6 0 0 1 20 16V19',redo:'M15 5L20 10L15 15M20 10H10A6 6 0 0 0 4 16V19',
  files:'M5 11A1 1 0 1 0 5 13A1 1 0 1 0 5 11 M12 11A1 1 0 1 0 12 13A1 1 0 1 0 12 11 M19 11A1 1 0 1 0 19 13A1 1 0 1 0 19 11',
  share:'M10 14L14 10M8 9L6 9A5 5 0 0 0 6 19L9 19A5 5 0 0 0 13 15M16 15H18A5 5 0 0 0 18 5H15A5 5 0 0 0 11 9',
  apply:'M5 12L10 17L20 6',front:'M3 10A9 9 0 1 1 5 18M3 4V10H9',lineTab:'M4 4H20V17H10L4 21ZM8 9H16M8 13H13',
  poseTab:'M12 2A2 2 0 1 0 12 6A2 2 0 1 0 12 2M3 8L12 10L21 8M12 10V14L7 22M12 14L17 22',
  play:'M6 4L20 12L6 20Z',pause:'M7 5H10V19H7ZM14 5H17V19H14Z',up:'M6 15L12 9L18 15',down:'M6 9L12 15L18 9',
  close:'M6 6L18 18M18 6L6 18',search:'M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10M15 15L21 21',add:'M12 5V19M5 12H19',
  idle:'M12 3A3 3 0 1 1 12 9A3 3 0 1 1 12 3M5 20V17Q5 13 12 13T19 17V20Z',
  celebrate:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
  copy:'M9 9H20V21H9ZM15 5V3H3V15H5',eye:'M2 12Q12 -3 22 12Q12 27 2 12M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12'
 };
 const icon=name=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','i');svg.setAttribute('aria-hidden','true');
  p.setAttribute('d',paths[name]);if(['play','pause'].includes(name))p.setAttribute('fill','currentColor');svg.append(p);return svg;
 };
 const el=(tag,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text;return n;};
 function button(name,tip,action,cls='icon',text=''){
  const b=el('button',cls,text);if(name)b.prepend(icon(name));b.title=tip;b.setAttribute('aria-label',tip);b.onclick=action;return b;
 }
 for(const id of ['undo','redo','front','apply','poseTab','lineTab','close','share','expand'])$(id).prepend(icon(id));
 function expand(value){
  $('poses').classList.toggle('browse',value);
  $('expand').replaceChildren(icon(value?'collapse':'expand'));
  $('expand').setAttribute('aria-expanded',value);
  $('expand').title=value?'Show sequence':'Expand library';
  $('expand').setAttribute('aria-label',$('expand').title);
 }
 $('expand').onclick=()=>expand(!$('poses').classList.contains('browse'));
 document.querySelector('summary').append(icon('files'));
 $('test').prepend(icon('play'));$('copyLink').prepend(icon('copy'));$('searchWrap').prepend(icon('search'));
 let role='chariot',slot='idle',mode='pose',draft=C.current,history=[],future=[],lastEdit=null,toastTimer;
 const stamp=data=>JSON.stringify(data);
 const current=(id=role)=>draft.roles[id]??={motion:{},lines:{}};
 const seq=()=>C.sequence(role,slot,draft);
 function notify(s){clearTimeout(toastTimer);$('toast').textContent=s;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,4300);}
 function saved(){
  try{return stamp(C.clean(draft))===stamp(C.load());}catch{return false;}
 }
 function state(){
  $('state').textContent=saved()?'Saved on this browser':'Unapplied changes';
  $('undo').disabled=!history.length;$('redo').disabled=!future.length;
 }
 function edit(change,field=null){
  if(!field||field!==lastEdit){history.push(C.copy(draft));if(history.length>60)history.shift();}
  future=[];lastEdit=field;change();state();
 }
 function travel(from,to){
  if(!from.length)return;
  to.push(draft);draft=from.pop();lastEdit=null;render();previewSequence();
 }
 $('undo').onclick=()=>travel(history,future);$('redo').onclick=()=>travel(future,history);
 window.addEventListener('beforeunload',e=>{if(!saved()&&history.length){e.preventDefault();e.returnValue=true;}});
 function safe(action){return async()=>{try{await action();}catch(e){notify(e.message);}};}
 $('apply').onclick=safe(()=>{
  draft=C.save(draft);state();render();
  notify('Saved for this browser. Open or reload the ranger version of the Tomb to play.');
 });
 $('share').onclick=safe(async()=>{
  const url=await C.link(draft);$('link').value=url;$('openGame').href=url;
  $('link').previousElementSibling.textContent='Student game link';$('editLink').textContent='Copy editor link';
  $('copyLink').textContent='Copy link';$('copyLink').prepend(icon('copy'));$('sharing').showModal();
 });
 $('close').onclick=()=>$('sharing').close();
 $('link').onfocus=()=>$('link').select();
 async function copy(editor=false){
  const url=await C.link(draft,editor?'ranger-studio.html':'tomb.html');
  try{await navigator.clipboard.writeText(url);$(editor?'editLink':'copyLink').textContent=editor?'Editor link copied':'Copied';}
  catch{$('link').value=url;$('link').previousElementSibling.textContent=editor?'Editor link':'Student game link';$('link').select();}
 }
 $('copyLink').onclick=safe(()=>copy());$('editLink').onclick=safe(()=>copy(true));
 document.addEventListener('click',e=>{if(!e.target.closest('summary'))$('files').open=false;});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')$('files').open=false;});
 $('export').onclick=safe(()=>{
  const data=JSON.stringify(C.clean(draft),null,2),a=el('a');
  a.download='tomb-rangers.json';a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 });
 $('import').onclick=()=>$('file').click();
 $('file').onchange=safe(async()=>{
  const file=$('file').files[0];$('file').value='';if(!file)return;
  if(file.size>1500000)throw Error('This settings file is too large.');
  const value=C.clean(JSON.parse(await file.text()));edit(()=>draft=value);render();previewSequence();notify('Imported. Choose Apply to Tomb to save.');
 });
 function reset(all){
  edit(()=>{if(all)draft=C.blank();else delete draft.roles[role];});
  render();previewSequence();notify('Defaults restored in your preview. You can undo this change.');
 }
 $('reset').onclick=()=>reset(false);$('resetAll').onclick=()=>reset(true);
 const stage=$('stage'),scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.04,60);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.outputColorSpace=T.SRGBColorSpace;
 stage.append(renderer.domElement);
 const sun=new T.DirectionalLight(0xffeed1,2.18),rim=new T.DirectionalLight(0xffeaaf,2.5);
 sun.position.set(-3,5,4);rim.position.set(4,2,-3);
 scene.add(new T.HemisphereLight(0xfffcf3,0xffe5cc,1.8),sun,rim);
 const shadow=el('canvas');shadow.width=shadow.height=128;
 const ctx=shadow.getContext('2d'),gradient=ctx.createRadialGradient(64,64,4,64,64,63);
 gradient.addColorStop(0,'#532a11a6');gradient.addColorStop(.68,'#45220f51');gradient.addColorStop(1,'#48251400');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 const disc=new T.Mesh(new T.PlaneGeometry(1.68,1.12),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}));
 disc.rotation.x=-Math.PI/2;scene.add(disc);
 const loader=new T.GLTFLoader(),actors=new Map(),roleBtns=new Map();
 let actor=null,active=null,spin=-.08,zoom=1,pitch=0,paused=false,previewing=true,request=0,scrubbing=false;
 function size(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
 }
 new ResizeObserver(size).observe(stage);size();
 function frame(){
  const d=Math.max(4.34,2.18/camera.aspect)/zoom,y=.985+Math.min(.55,(zoom-1)*.62);
  camera.position.set(Math.sin(spin)*d,y+.06+pitch*d,Math.cos(spin)*d);camera.lookAt(0,y,0);
 }
 let drag=null;
 stage.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId);};
 stage.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  spin-=(e.clientX-drag.x)*.013;pitch=Math.max(-.3,Math.min(.45,pitch+(e.clientY-drag.y)*.003));
  drag.x=e.clientX;drag.y=e.clientY;
 };
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=()=>drag=null;
 stage.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.min(3,Math.max(.65,zoom*Math.exp(-e.deltaY*.0018)));},{passive:false});
 $('front').onclick=()=>{spin=pitch=0;zoom=1;};
 function colorShirt(body){
  body.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   const pos=o.geometry.attributes.position,colors=new Float32Array(pos.count*3);
   for(let i=0;i<pos.count;i++)colors.set(pos.getY(i)>.98&&pos.getY(i)<1.47&&Math.abs(pos.getX(i))<.37?[.26,.79,1]:[1,1,1],3*i);
   o.geometry.setAttribute('color',new T.BufferAttribute(colors,3));o.material.vertexColors=true;
  });
 }
 async function getActor(id){
  if(!actors.has(id))actors.set(id,(async()=>{
   const r=C.roles[id],ver=id==='chariot'?'walk-1':'guides-1';
   const model=await loader.loadAsync('assets/egypt/games/'+r.file+'.glb?v='+ver);
   if(id==='entrance')colorShirt(model.scene);
   const a=GuideMotion.create(T,model,id);
   a.body.rotation.y=0;a.body.visible=false;scene.add(a.body);
   // Use a live head-and-shoulders render of this exact guide for the selector.
   const sub=new T.PerspectiveCamera(32,1,.02,8),target=new T.WebGLRenderTarget(128,128);
   target.texture.colorSpace=T.SRGBColorSpace;
   a.run('idle',{steps:[C.entry('relaxed')]});a.update(.4,camera);
   const head=a.body.getObjectByName('mixamorigHead').getWorldPosition(new T.Vector3());
   const focus=head.clone();focus.y+=.075;
   sub.position.copy(focus).add(new T.Vector3(.1,.03,1.22));sub.lookAt(focus);
   if(actor)actor.body.visible=false;a.body.visible=true;
   renderer.setRenderTarget(target);renderer.render(scene,sub);
   const pixels=new Uint8Array(128*128*4);renderer.readRenderTargetPixels(target,0,0,128,128,pixels);
   renderer.setRenderTarget(null);target.dispose();a.body.visible=false;if(actor)actor.body.visible=true;
   const img=el('canvas');img.width=img.height=128;const c=img.getContext('2d'),rgb=c.createImageData(128,128);
   for(let row=0;row<128;row++)rgb.data.set(pixels.subarray(row*512,row*512+512),(127-row)*512);
   c.putImageData(rgb,0,0);
   const portrait=el('img');portrait.src=img.toDataURL();portrait.alt='';
   roleBtns.get(id).querySelector('.portrait').replaceChildren(portrait);
   return a;
  })().catch(e=>{actors.delete(id);throw e;}));
  return actors.get(id);
 }
 async function selectRole(id){
  const token=++request;
  role=id;if(id!=='entrance'&&slot==='welcome')slot='idle';
  if(actor)actor.body.visible=false;actor=null;$('bubble').hidden=true;
  $('roleName').textContent=C.roles[id].name;$('load').textContent='Loading ranger…';$('load').hidden=false;
  render();$('script').scrollTop=0;$('steps').scrollTop=0;
  try{
   const a=await getActor(id);
   if(request!==token)return;
   actor=a;a.body.visible=true;$('load').hidden=true;
   previewSequence();
  }catch(e){console.error(e);$('load').textContent='Could not load this ranger. Select the ranger to retry.';}
 }
 function pause(value){
  paused=value;$('pause').replaceChildren(icon(paused?'play':'pause'));
  $('pause').title=paused?'Play':'Pause';$('pause').setAttribute('aria-label',$('pause').title);
 }
 $('pause').onclick=()=>pause(!paused);
 function preview(sequence,phase=slot,full=false){
  if(!actor)return;
  active={sequence:C.copy(sequence),phase};previewing=full;
  actor.run(phase,active.sequence);
  pause(false);if(mode==='pose')$('bubble').hidden=true;
  refreshPlaying();
 }
 function previewSequence(){preview(seq(),slot,true);}
 function playOne(id){
  const group=C.byId.get(id).group;
  preview({steps:[C.entry(id)]},group==='Idle'?'idle':group==='Celebrating'?'celebrate':'talk');
 }
 $('test').onclick=previewSequence;
 function refreshPlaying(){
  const status=actor?.status;
  for(const row of document.querySelectorAll('[data-motion]')){
   const playing=row.dataset.motion===status?.id&&(!previewing||!row.classList.contains('step')||Number(row.dataset.index)===status.index);
   row.classList.toggle('playing',playing);
  }
 }
 let last=performance.now(),previous='';
 function tick(now){
  requestAnimationFrame(tick);const dt=Math.min(.06,(now-last)/1000);last=now;
  if(document.hidden||!actor)return;
  frame();
  actor.update(paused?0:dt*Number($('rate').value),camera,active?.phase!=='idle');
  const status=actor.status,info=C.byId.get(status.id);
  const tag=[status.id,status.index,status.loading,status.failed].join('/');
  if(previous!==tag){
   previous=tag;$('clipName').textContent=info.label;
   $('load').hidden=!status.loading&&!status.failed;
   $('load').textContent=status.failed?'Could not load motion. Try again.':'Loading motion…';
   refreshPlaying();
  }
  $('time').textContent=status.age.toFixed(1)+' / '+status.seconds.toFixed(1)+' s';
  if(!scrubbing)$('scrub').value=1000*status.age/status.seconds;
  renderer.render(scene,camera);
 }
 requestAnimationFrame(tick);
 $('scrub').oninput=e=>{
  if(!actor||actor.status.loading)return;
  const s=actor.status;
  scrubbing=true;pause(true);
  actor.seek(Number(e.target.value)/1000*s.seconds,camera);
 };
 $('scrub').onchange=()=>{scrubbing=false;};
 for(const [id,r] of Object.entries(C.roles)){
  const b=button('',r.name+' · '+r.place,()=>selectRole(id),'');
  const label=el('span');label.append(el('b','',r.place),el('small','',r.name));
  b.append(el('span','portrait',r.name[0]),label);roleBtns.set(id,b);$('guides').append(b);
 }
 function listChange(fn,rerender=true){
  edit(()=>{const next=C.copy(seq());fn(next);current().motion[slot]=next;});
  if(rerender)renderSteps();
  previewSequence();
 }
 function assign(id,only){
  if(!only&&seq().steps.length>=150){notify('A sequence can contain up to 150 movements.');return;}
  expand(false);
  listChange(q=>{if(only)q.steps=[];q.steps.push(C.entry(id));});
  if(!only){$('steps').scrollTop=$('steps').scrollHeight;playOne(id);}
  notify((only?'Using ':'Added ')+C.byId.get(id).label+' · '+C.slots[slot]);
 }
 $('defaultSet').onclick=()=>{
  edit(()=>delete current().motion[slot]);renderSteps();previewSequence();
 };
 $('order').onchange=e=>listChange(q=>q.order=e.target.value);
 function renderSteps(){
  const list=seq(),steps=list.steps,host=$('steps'),top=host.scrollTop;
  $('setTitle').textContent=C.slots[slot]+(steps.length===1?' pose':' sequence');
  $('order').value=list.order;$('order').hidden=steps.length===1;
  host.replaceChildren();
  for(const [i,item] of steps.entries()){
   const info=C.byId.get(item.id),row=el('div','step');
   row.dataset.motion=info.id;row.dataset.index=i;
   const play=button('play','Preview '+info.label,()=>preview({steps:[item]}),'listen icon');
   row.append(play,el('span','moveName',info.label));
   const timing=el('select');
   timing.setAttribute('aria-label',info.label+' timing');
   timing.append(new Option('Fixed','fixed'),new Option('Random','range'));
   timing.value=item.min===item.max?'fixed':'range';
   timing.onchange=()=>listChange(s=>{const val=s.steps[i];val.max=timing.value==='fixed'?val.min:Math.min(600,val.min+3);if(timing.value==='range'&&val.min===600)val.min=597;});
   row.append(timing);
   const field=(prop,label)=>{
    const input=el('input');
    Object.assign(input,{type:'number',min:'.25',max:'600',step:'any',value:item[prop]});
    input.setAttribute('aria-label',info.label+' '+label+' seconds');
    input.onchange=()=>{
     const val=Number(input.value),range=timing.value==='range';
     if(!input.checkValidity()||!val||(range&&(prop==='max'?val<item.min:val>item.max))){
      notify('Use 0.25 to 600 seconds, shortest time first.');input.value=item[prop];return;
     }
     listChange(s=>{const e=s.steps[i];e[prop]=val;if(!range)e.max=e.min;});
    };
    return input;
   };
   row.append(field('min',timing.value==='fixed'?'duration':'minimum'));
   if(timing.value==='range')row.append(el('small','','to'),field('max','maximum'));
   row.append(el('small','','s'));
   if(steps.length>1){
    const arrows=el('div','position');
    for(const [dir,n] of [['up',-1],['down',1]]){
     const b=button(dir,'Move '+info.label+' '+dir,()=>listChange(s=>{
      s.steps.splice(i+n,0,...s.steps.splice(i,1));
     }),'icon move');
     b.disabled=i+n<0||i+n>=steps.length;arrows.append(b);
    }
    row.append(arrows,button('close','Remove '+info.label,()=>listChange(s=>s.steps.splice(i,1)),'icon remove'));
   }
   host.append(row);
  }
  host.scrollTop=top;refreshPlaying();
 }
 function renderCatalog(){
  const query=$('search').value.trim().toLowerCase(),group=$('group').value;
  const items=C.clips.filter(c=>(!group||group===c.group)&&[c.label,c.id,c.group,c.source].join(' ').toLowerCase().includes(query));
  const priority=['Idle','Talking','Celebrating','Moving','Action','Other'];
  const preferred=slot==='idle'?'Idle':slot==='celebrate'?'Celebrating':'Talking';
  const score=c=>c.group===preferred?-1:priority.indexOf(c.group);
  items.sort((a,b)=>score(a)-score(b));
  $('total').textContent=items.length;
  const host=$('catalog');host.replaceChildren();host.scrollTop=0;
  if(!items.length)host.append(el('p','note','No movements found. Try another name or category.'));
  for(const c of items){
   const row=el('div','movement');row.dataset.motion=c.id;
   const tag=el('div','moveName',c.label);
   tag.append(el('small','',c.group+' · '+c.duration.toFixed(1)+' s · '+c.source));
   row.append(button('play','Preview '+c.label,()=>playOne(c.id),'listen icon'),tag,
    button('','Use only '+c.label,()=>assign(c.id,true),'plain','Use only'),
    button('add','Add '+c.label,()=>assign(c.id,false),'add','Add'));
   host.append(row);
  }
  refreshPlaying();
 }
 $('search').oninput=renderCatalog;$('group').onchange=renderCatalog;
 function renderSlots(){
  $('slots').replaceChildren();
  for(const [id,title] of Object.entries(C.slots)){
   if(id==='welcome'&&role!=='entrance')continue;
   const b=button(({talk:'lineTab',welcome:'poseTab'})[id]||id,title,()=>{
    slot=id;expand(false);$('group').value='';$('search').value='';renderSlots();renderSteps();renderCatalog();previewSequence();
   },'',title);
   b.setAttribute('aria-pressed',id===slot);$('slots').append(b);
  }
 }
 function displayLine(text,phase){
  $('bubble').textContent=text.replaceAll('{found}',role==='chariot'?'1':'4');$('bubble').hidden=false;
  const cue=phase==='reply'?'idle':phase;
  preview(C.sequence(role,cue,draft),cue,true);
 }
 function renderScript(){
  const host=$('script'),filter=$('filter').value,top=host.scrollTop;
  host.replaceChildren();let count=0;
  for(const [id,[label,line,phase='talk']] of Object.entries(C.script[role])){
   const custom=draft.roles[role]?.lines?.[id],variations=custom||[line];
   if(filter&&(filter==='edited'?!custom:filter!==phase))continue;
   count+=variations.length;
   const card=el('article');card.dataset.cue=id;
   const title=el('div','row');
   title.append(el('b','',label),el('span','pill',phase==='reply'?'Player':C.slots[phase]));
   card.append(title);
   if(line.includes('{found}'))card.append(el('p','hint','{found} shows the student’s current count.'));
   function change(fn,field){
    edit(()=>{const lines=current().lines;lines[id]??=[line];fn(lines[id]);},field);
   }
   const variationsHost=el('div');
   for(const [index,text] of variations.entries()){
    const row=el('div','editline'),box=el('textarea');
    box.value=text;box.maxLength=phase==='reply'?80:650;box.required=true;
    box.setAttribute('aria-label',label+' variation '+(index+1));box.rows=phase==='reply'?1:3;
    box.oninput=()=>{change(lines=>lines[index]=box.value,box);$('bubble').hidden=false;$('bubble').textContent=box.value.replaceAll('{found}',role==='chariot'?'1':'4');};
    const tip='Preview '+label+' variation '+(index+1);
    row.append(box,button('eye',tip,()=>displayLine(box.value,phase)));
    if(variations.length>1)row.append(button('close','Remove variation '+(index+1),()=>{
     change(lines=>lines.splice(index,1));renderScript();
    },'icon remove'));
    variationsHost.append(row);
   }
   card.append(variationsHost);
   card.append(button('add','Add variation to '+label,()=>{
    if(variations.length===50){notify('Each line can have up to 50 variations.');return;}
    change(lines=>lines.push(''));renderScript();
    host.querySelector('article[data-cue="'+id+'"] .editline:last-child textarea')?.focus();
   },'plain','Add variation'));
   card.append(button('front','Restore '+label,()=>{
    edit(()=>delete current().lines[id]);renderScript();$('bubble').hidden=true;
   },'plain','Restore'));
   host.append(card);
  }
  $('lineCount').textContent=count;
  if(!count)host.append(el('p','note','No lines in this group. Choose All lines to see this ranger’s conversations.'));
  host.scrollTop=top;
 }
 $('filter').onchange=()=>{renderScript();$('script').scrollTop=0;};
 function tab(next){
  mode=next;
  $('bubble').hidden=true;
  $('poses').hidden=mode!=='pose';$('dialogue').hidden=mode==='pose';
  $('poseTab').setAttribute('aria-pressed',mode==='pose');$('lineTab').setAttribute('aria-pressed',mode!=='pose');
  if(mode==='pose'){renderSlots();renderSteps();renderCatalog();}else renderScript();
 }
 $('poseTab').onclick=()=>tab('pose');$('lineTab').onclick=()=>tab('line');
 function render(){for(const [id,b] of roleBtns)b.setAttribute('aria-pressed',id===role);state();tab(mode);}
 C.ready.then(async error=>{
  draft=C.current;if(error)notify(error.message);
  await selectRole(role);
  for(const id of Object.keys(C.roles))try{await getActor(id);}catch(e){console.warn(e);}
 });
})();
