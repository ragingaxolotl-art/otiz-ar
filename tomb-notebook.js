/* The game's collection is authoritative; the shared pixel book displays it. */
(function(root){'use strict';
 const coffins=[['outer-coffin-ai','Outermost coffin'],['middle-coffin-ai','Middle coffin'],['inner-coffin-ai','Innermost gold coffin']].map(([id,name])=>({id,name,room:'burial'}));
 const canopic=[['canopic-heads','Four head-shaped canopic stoppers'],['canopic-chest','Calcite canopic chest and lid'],['canopic-wood','Gilded wooden canopic shrine']].map(([id,name])=>({id,name,room:'treasury'}));
 function roomOf(e){if(e.room)return e.room;if(e.placement?.room)return e.placement.room;const n=(e.note||'').toLowerCase();return ['burial','treasury','annexe','antechamber'].find(room=>n.startsWith(room))||'entrance';}
 root.TombNotebook={coffins,canopic,create({THREE:T,renderer,loadFindDetail=null,loadSavedDetail=null,canOpen=()=>true,canSave=()=>true,stoneStudy=null,coffinStudy=false,loadCoffinMaps=true,labelFor=entry=>entry.name,catalog=[],onOpen=()=>{},onClose=()=>{}}){
 const $=id=>document.getElementById(id),dialog=$('field-notebook'),button=$('notebook-open'),frame=$('pixel-book-frame');
 const entries=new Map();let ready=false,pending=null,restoreSize=null;
 const stoneView=id=>id==='stone-sarcophagus'?stoneStudy:null;
 const extraNumbers={'diadem-ai':'256,4,o','stone-sarcophagus':'240','canopic-heads':'266b','canopic-chest':'266b','canopic-wood':'266a'};
 const numberOf=entry=>entry.carterNumber||entry.placement?.comparison||root.EgyptCatalog?.names[entry.id]?.[0]||extraNumbers[entry.id]||entry.name?.match(/\bCarter\s+([0-9][0-9A-Za-z,–.\-]*)/i)?.[1]||null;
 for(const entry of [...catalog,...canopic])if(!entries.has(entry.id))entries.set(entry.id,{...entry,carterNumber:numberOf(entry),room:roomOf(entry),collected:false});
 const origin=root.location.origin;
 const send=data=>{if(ready)frame.contentWindow.postMessage(data,origin);};
 function count(){return [...entries.values()].filter(e=>e.collected).length;}
 function sync(){
  const n=count(),complete=n>0&&n===entries.size;
  const caption=(complete?'✓ Book':'Pixel book')+' ('+n+'/'+entries.size+')';
  if(button.textContent!==caption){
   button.textContent=caption;
   button.toggleAttribute?.('data-complete',complete);
   button.ariaLabel=complete?'Pixel book complete. All '+n+' objects collected.':null;
  }
  send({kind:'tomb-book-sync',entries:[...entries.values()].map(e=>({id:e.id,name:e.name,displayLabel:labelFor(e),carterNumber:e.carterNumber,credit:e.credit,source:e.url?new URL(e.url,root.location.href).href:undefined,license:e.license,room:e.room,note:e.collected?e.note:undefined,collected:e.collected,observationId:e.observationId,analysisRotation:stoneView(e.id)?.rotation||e.analysisRotation}))});}
 // Sources never travel through postMessage. Only collected originals can be inspected.
 const unsavedNotes=new Map();
 // The book borrows the game's meshes. Notice which resources the game
 // itself releases at the end of inspection. They still have CPU copies,
 // but their next GPU upload only needs to last for that book view.
 const retired=new WeakSet();
 let bookGroup=null,bookLights=null;
 function bookResources(model){
  const resources=new Set();
  model?.traverse?.(o=>{
   if(!o.isMesh)return;
   resources.add(o.geometry);
   for(const m of [o.material].flat()){
    if(!m)continue;
    resources.add(m);
    for(const t of Object.values(m))if(t?.isTexture)resources.add(t);
   }
  });
  return resources;
 }
 function markRetired({target}){
  target.removeEventListener('dispose',markRetired);
  // Recovery disposes shared room resources too. They are still in use.
  if(!renderer.getContext?.()?.isContextLost())retired.add(target);
 }
 function watchSnapshot(entry){
  if(root.TombMac||renderer?.userData?.graphicsQuality!=='low'||entry.kind!=='artifact')return;
  for(const r of bookResources(entry.source?.()))if(r&&!retired.has(r))r.addEventListener?.('dispose',markRetired);
 }
 function releaseBook(model){
  bookGroup=bookLights=null;
  if(root.TombMac||renderer.userData?.graphicsQuality!=='low')return;
  for(const r of bookResources(model))if(retired.has(r))r.dispose();
 }
 root.TombBookBridge={
  bindNotes,canSave,
  // Restored finds start with their walking meshes. Upgrade only the one
  // the student actually reopens, using the normal inspection loader.
  async prepareSource(id,current){
   const entry=entries.get(id);
   if(!entry?.restored)return;
   if(entry.kind==='container')prepareCoffin(entry.source(),id);
   if(entry.kind!=='artifact'||!loadSavedDetail)return;
   try{
    await loadSavedDetail(entry,entry.source().clone(true),current,model=>{
     // Watch for disposal before the inspection loader releases its copy.
     entry.source=()=>model;
     entry.restored=false;
     watchSnapshot(entry);
    });
   }catch(error){console.warn('Showing the saved preview for '+id,error);}
  },
  getSource(id){const e=entries.get(id);return e?.collected?e.source?.():null;},
  whenDetailed(id){
   const model=this.getSource(id);
   if(!model)return;
   return id==='canopic'||id==='canopic-wood'?canopicDetail:coffinDetails.get(model);
  },
  // The embedded finds page can reuse the paused game's GPU buffers. It
  // owns the pose and lights, and only receives the finished pixels.
  display:stoneStudy?.restore?{THREE:T,draw:drawBook,release:releaseBook,
   get limited(){return renderer.userData?.graphicsQuality==='low';}
  }:null
 };
 // The existing canvas retains the last good image during context loss.
 // Refresh a resized view or a changed pose once the renderer can draw again.
 let repaintStudy=null;
 // The book renderer draws a temporary scene outside the tomb. Detach its
 // resources while the lost context still owns the graphics handles.
 renderer?.domElement?.addEventListener?.('webglcontextlost',()=>{
  bookLights?.release();
  if(bookGroup)root.TombGraphicsRecovery?.release([bookGroup]);
 });
 renderer?.domElement?.addEventListener?.('webglcontextrestored',()=>{
  if(!dialog.open)return;
  const repaint=repaintStudy;
  if(!repaint){send({kind:'tomb-book-redraw'});return;}
  // Wait for the game's recovery handler to restore its pixel limits.
  // The user may close or switch views before the next paint.
  root.requestAnimationFrame(()=>{if(repaint===repaintStudy)repaint();});
 });
 function drawBook(canvas,scene,camera,group,lights){
  if(!dialog.open||page||!canvas.isConnected||renderer.getContext?.().isContextLost())return;
  bookGroup=group;bookLights=lights;
  const source=renderer.domElement;
  if(source.width!==canvas.width||source.height!==canvas.height){
   restoreSize=stoneStudy.restore;
   renderer.setDrawingBufferSize(canvas.width,canvas.height,1);
  }
  const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
  try{
   const id=canvas.parentElement?.dataset?.findId;
   renderer.setClearColor(root.TombDisplay?.studyColor?.(id)??0x15353e);
   renderer.clear();
   lights.render(renderer,scene,camera,[group]);
   canvas.getContext('2d').drawImage(source,0,0);
  }finally{renderer.setClearColor(color,alpha);}
 }
 // Preserve the authored UV mapping and share one painting across parts.
 async function paint(surfaces,url){
  const original=surfaces.values().next().value.map;
  const texture=await new T.TextureLoader().loadAsync(url);
  texture.flipY=original.flipY;
  texture.colorSpace=original.colorSpace;
  texture.wrapS=original.wrapS;
  texture.wrapT=original.wrapT;
  texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  for(const surface of surfaces.values())surface.map=texture;
  return true;
 }
 // The canopy and wooden shrine share the same scan. Their study and book
 // copies share materials too, so a single upgrade follows them into the book.
 let canopicDetail,canopicArtwork='preview';
 function prepareCanopic({parts}){
  if(canopicDetail)return;
  const surfaces=new Set();
  for(const part of [parts.canopy,parts.wood])part.traverse(mesh=>{
   if(mesh.isMesh&&mesh.material.map)surfaces.add(mesh.material);
  });
  if(!surfaces.size)return;
  if([...surfaces].every(m=>m.map.image?.width>=2048)){canopicArtwork='detail';return;}
  canopicArtwork='loading';
  canopicDetail=paint(surfaces,'assets/egypt/detail/canopic-upload-1.jpg')
   .then(()=>{canopicArtwork='detail';return true;})
   .catch(()=>{canopicArtwork='preview';canopicDetail=null;return false;});
 }
 // The lid and case share a painted surface. Keep the room's material
 // separate from the snapshot used by the notes page and the Pixel book.
 const coffinDetails=new WeakMap();
 function prepareCoffin(model,id){
  const link=root.navigator?.connection;
  if(!model||!coffinStudy||!loadCoffinMaps||!/^(outer|middle)-coffin-ai$/.test(id)||
     link?.saveData||/2g$/.test(link?.effectiveType||''))return;
  detailFor(model,id);
 }
 function detailFor(model,id){
  if(coffinDetails.has(model))return coffinDetails.get(model);
  const surfaces=new Map();
  model.traverse(mesh=>{
   const source=mesh.material;
   if(!source?.map)return;
   if(!surfaces.has(source))surfaces.set(source,source.clone());
   mesh.material=surfaces.get(source);
  });
  if(!surfaces.size)return;
  const task=paint(surfaces,'assets/egypt/chrome-v1/'+id+'.webp?v=1')
   .catch(()=>{coffinDetails.delete(model);return false;});
  coffinDetails.set(model,task);
  return task;
 }
 // Draw each model only on demand, using the paused game's graphics context.
 function miniature(canvas,model,shrine=false,stone=null,coffin=false){
  const supersample=stone||coffin&&stoneStudy;
  const scene=new T.Scene(),turn=new T.Group(),copy=model.clone(true);
  copy.traverse(o=>o.layers.set(0));
  const bounds=new T.Box3().setFromObject(copy);
  copy.position.sub(bounds.getCenter(new T.Vector3()));
  const radius=bounds.getSize(new T.Vector3()).length()*.515;
  const camera=new T.OrthographicCamera(-radius,radius,radius,-radius,.01,40);
  camera.position.z=12;
  scene.background=new T.Color(0x15353e);
  const sun=new T.DirectionalLight(0xfff0d4,2.7);
  sun.position.set(-4,6,5);
  scene.add(turn,sun,new T.HemisphereLight(0xfff8ed,0xb4b1a6,1.9));
  if(coffin){
   // Raking light catches the relief along the side of the gilded lid.
   const edge=new T.DirectionalLight(0xfff4dc,.8);
   edge.position.set(5,1,1);scene.add(edge);
  }
  turn.add(copy);
  function reset(){
   if(stone)turn.rotation.set(...stone.rotation);
   else if(coffin)turn.rotation.set(.07,-.16,0,'XYZ');
   else turn.rotation.set(shrine ? .28 : .16,shrine ? -.65 : -.42,0,'XYZ');
   camera.zoom=1;turn.position.set(0,0,0);
   draw();
  }
  const ctx=canvas.getContext('2d');
  function draw(){
   // Assigning width or height clears the last good image. Preserve it
   // across a screen rotation while WebGL is unavailable.
   if(renderer.getContext?.()?.isContextLost())return;
   const source=renderer.domElement;
   const aspect=canvas.clientWidth/canvas.clientHeight;
   if(!Number.isFinite(aspect)||aspect<=0)return;
   // Keep a wide viewing area for the long shrine roofs, including at close zoom.
   const halfHeight=radius/Math.min(aspect,stone ? 1.36 : shrine ? 1.28 : 1);
   camera.right=halfHeight*aspect;camera.left=-camera.right;
   camera.top=halfHeight;camera.bottom=-halfHeight;
   camera.updateProjectionMatrix();
   let height=Math.min(960,source.height,Math.floor(Math.min(1280,source.width)/aspect));
   if(supersample){
    // Supersample the stationary case on the paused game's context. Limit
    // the buffer to about two megapixels, including on high-DPI screens.
    height=Math.max(1,Math.floor(Math.min(2*canvas.clientHeight,1440,2048/aspect,Math.sqrt(1920000/aspect))));
   }
   const width=Math.max(1,Math.round(height*aspect));
   if(supersample&&(source.width!==width||source.height!==height)){
    restoreSize=supersample.restore;
    renderer.setDrawingBufferSize(width,height,1);
   }
   const ratio=renderer.getPixelRatio();
   if(canvas.width!==width||canvas.height!==height){
    canvas.width=width;canvas.height=height;
   }
   const viewport=renderer.getViewport(new T.Vector4());
   try{
    renderer.setViewport(0,0,width/ratio,height/ratio);
    renderer.render(scene,camera);
    ctx.drawImage(source,0,source.height-height,width,height,0,0,canvas.width,canvas.height);
   }finally{renderer.setViewport(viewport);}
  }
  function rotate(dx,dy){
   turn.rotation.y+=dx;
   turn.rotation.x=Math.max(-Math.PI/2,Math.min(Math.PI/2,turn.rotation.x+dy));
   draw();
  }
  // Anchor zoom to the detail under the cursor or the midpoint of a pinch.
  // The plane scale is in world units per CSS pixel for this orthographic view.
  function zoom(factor,from,to=from){
   const r=canvas.getBoundingClientRect(),units=2*camera.top/r.height;
   const oldScale=units/camera.zoom;
   camera.zoom=Math.max(.7,Math.min(6,camera.zoom*factor));
   const scale=units/camera.zoom;
   if(from){
    const cx=r.left+r.width/2,cy=r.top+r.height/2;
    turn.position.x+=(to.x-cx)*scale-(from.x-cx)*oldScale;
    turn.position.y-=(to.y-cy)*scale-(from.y-cy)*oldScale;
   }
   const limit=radius*Math.max(0,1-1/camera.zoom);
   turn.position.clampScalar(-limit,limit);
   draw();
  }
  const pointers=new Map();
  function gesture(){
   const [a,b]=pointers.values();
   return b ? {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))} : a;
  }
  canvas.onpointerdown=e=>{
   if(pointers.size>=2)return;
   if(e.button===1)e.preventDefault();
   canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,vertical:e.button===1});
  };
  canvas.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return;
   const before=gesture();
   const point=pointers.get(e.pointerId);
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,vertical:point.vertical});
   const after=gesture();
   if(pointers.size===2)zoom(after.span/before.span,before,after);
   else if(point.vertical){
    const dy=(after.y-before.y)*2*camera.top/(canvas.clientHeight*camera.zoom);
    const limit=Math.max(.5*radius,radius*(1-1/camera.zoom));
    turn.position.y=Math.max(-limit,Math.min(limit,turn.position.y-dy));
    draw();
   }
   else if(e.shiftKey||e.buttons&2)zoom(1,before,after);
   else rotate((after.x-before.x)*.014,(after.y-before.y)*.014);
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onauxclick=e=>{if(e.button===1)e.preventDefault();};
  canvas.onwheel=e=>{
   e.preventDefault();
   const rate=e.ctrlKey ? .012 : e.deltaMode ? .05 : .002;
   zoom(Math.exp(-e.deltaY*rate),{x:e.clientX,y:e.clientY});
  };
  canvas.onkeydown=e=>{
   const delta={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key];
   if(delta)rotate(...delta);
   else if(e.key==='+'||e.key==='=')zoom(1.25);
   else if(e.key==='-')zoom(.8);
   else if(e.key==='0')reset();
   else return;
   e.preventDefault();
  };
  reset();
  return {draw,reset,zoom};
 }
 function modelView(id){
  return `<section class="notebook-view" aria-label="3D viewer">
    ${id==='shrine' ? '<div id="shrine-row" role="group" aria-label="Choose a shrine to inspect"></div>' : ''}
    <div class="notebook-stage">
     <canvas id="${id}-model" tabindex="0" aria-describedby="${id}-hint"></canvas>
    </div>
    <div class="notebook-controls">
     <span id="${id}-hint">Drag to rotate · Scroll to zoom · Hold the wheel and drag to pan vertically</span>
     <button type="button" id="${id}-out">Zoom out</button>
     <button type="button" id="${id}-in">Zoom in</button>
     <button type="button" id="${id}-reset">Reset view</button>
    </div>
   </section>`;
 }
 function modelPicker(id){
  const canvas=$(id+'-model');
  let viewer;
  $(id+'-in').onclick=()=>viewer.zoom(1.25);
  $(id+'-out').onclick=()=>viewer.zoom(.8);
  $(id+'-reset').onclick=()=>viewer.reset();
  const repaint=()=>{if(dialog.open&&canvas.isConnected)viewer?.draw();};
  repaintStudy=repaint;
  const resize=new ResizeObserver(repaint);
  resize.observe(canvas);
  dialog.addEventListener('close',()=>{
   resize.disconnect();
   if(repaintStudy===repaint)repaintStudy=null;
  },{once:true});
  return (layer,model)=>{
   const title=labelFor(layer),coffin=coffinStudy&&/^(outer|middle)-coffin-ai$/.test(layer.id);
   page.querySelector('h2').textContent=title;
   canvas.setAttribute('aria-label','Rotate '+title);
   // Supersample both editions, but keep the full Mac textures intact.
   const upgrade=coffin&&loadCoffinMaps&&detailFor(model,layer.id);
   viewer=miniature(canvas,model,id==='shrine',stoneView(layer.id),coffin);
   const current=viewer;
   if(coffin)canvas.setAttribute('data-artwork',loadCoffinMaps?'preview':'detail');
   canvas.setAttribute('aria-busy',String(!!upgrade));
   if(upgrade)upgrade.then(changed=>{
    if(!dialog.open||!canvas.isConnected||viewer!==current)return;
    if(changed)current.draw();
    canvas.setAttribute('aria-busy','false');
    canvas.setAttribute('data-artwork',changed?'detail':'preview');
   });
  };
 }
 // Wait for the dialog's close event before starting the clip. The main
 // loop has to resume first, and Escape should leave the layer untouched.
 let afterClose=null;
 function studyFind(entry,source,collect){
  studyLayer(entry,source,collect,true);
 }
 function studyLayer(layer,model,begin,find=false){
  if(page||dialog.open)return;
  page=document.createElement('section');
  page.id='layer-study';
  page.innerHTML=`
   ${modelView('layer')}
   <section class="notebook-notes">
    <header><small>Burial chamber</small><h2></h2></header>
    <label for="layer-observation">My observations</label>
    <textarea id="layer-observation" rows="4"></textarea>
    <button id="open-layer" type="button">Open and collect</button>
   </section>`;
  dialog.classList.add('studying-layer');
  dialog.append(page);
  const notes=$('layer-observation'),action=$('open-layer');
  notes.placeholder=find?'What details do you notice?':layer.lid?'Which details on the lid stand out?':'What do you notice about the stone and its decoration?';
  bindNotes(notes,layer.id);
  root.TombPhotos?.show(notes.previousElementSibling,layer.id);
  // Inspect a separate copy. Closing without collecting leaves the actual
  // find in place, including when the detailed model is still loading.
  const item=find?{def:layer,model:model.clone(true)}:null;
  let accepted=false;
  if(find)action.textContent='Collect item';
  action.onclick=()=>{
   if(!dialog.open||accepted||action.disabled)return;
   accepted=true;
   afterClose=find?()=>begin(item.model):begin;
   close();
  };
  onOpen({study:true});
  dialog.showModal();
  const show=modelPicker('layer');
  function display(){
   if(!find)return show(layer,model);
   const view=new T.Group();
   view.add(item.model.clone(true));
   if(layer.inspectRotation)view.rotation.set(...layer.inspectRotation);
   else if(layer.restRotation)view.quaternion.setFromEuler(new T.Euler(...layer.restRotation)).invert();
   show(layer,view);
  }
  display();
  $('layer-model').focus();
  if(find&&loadFindDetail){
   const current=()=>dialog.open&&action.isConnected;
   action.disabled=true;
   action.textContent='Loading detail…';
   dialog.addEventListener('close',()=>{if(!accepted)item.releaseOriginal?.();},{once:true});
   loadFindDetail(item,current).then(()=>{
    if(current()&&item.releaseOriginal)display();
   }).catch(error=>console.warn('Using the available coffin find model',error)).finally(()=>{
    if(current()){action.disabled=false;action.textContent='Collect item';}
   });
  }
 }
 function bindNotes(notes,id){
  const key='tomb-observation:'+id;
  // Keep the book and the study in sync even when a school blocks storage.
  // Only unsaved edits live here. A saved note can still change in another tab.
  let notice=notes.nextElementSibling?.classList.contains('note-lifetime')?notes.nextElementSibling:null;
  function temporary(show){
   if(show&&!notice){
    notice=notes.ownerDocument.createElement('span');
    notice.className='note-lifetime';
    notice.setAttribute('role','status');
    notes.after(notice);
    notice.textContent='Changes last until you reload or close the game.';
   }
   if(notice)notice.hidden=!show;
  }
  let pending=unsavedNotes.has(key);
  notes.value=unsavedNotes.get(key)??'';
  if(!pending)try{notes.value=root.localStorage.getItem(key)||'';}catch{pending=true;}
  temporary(pending);
  notes.oninput=()=>{
   try{
    if(!canSave())throw Error('Save changed in another tab');
    if(notes.value)root.localStorage.setItem(key,notes.value);
    else root.localStorage.removeItem(key);
    unsavedNotes.delete(key);
    temporary(false);
   }catch{
    unsavedNotes.set(key,notes.value);
    temporary(true);
   }
  };
 }
 let page=null;
 function studyShrines(layers,collect){
  if(page)return;
  page=document.createElement('section');
  page.id='shrine-study';
  page.innerHTML=`
   ${modelView('shrine')}
   <section class="notebook-notes">
    <header><small>Burial chamber</small>
     <h2 aria-live="polite"></h2>
    </header>
    <div><label for="shrine-observation">My observations</label>
     <p>One page of notes for all four shrines.</p></div>
    <textarea id="shrine-observation" rows="4" placeholder="What changes from the outermost shrine to the innermost?"></textarea>
    <button id="collect-shrines" type="button">Collect all four shrines</button>
   </section>`;
  dialog.classList.add('studying-shrines');
  dialog.append(page);
  bindNotes($('shrine-observation'),'burial-shrines');
  $('collect-shrines').onclick=()=>{collect();sync();close();};
  const row=$('shrine-row'),show=modelPicker('shrine');
  let active;
  function select(layer,icon){
   if(active===icon)return;
   active?.setAttribute('aria-pressed','false');
   if(active)root.TombEffects?.cue('page');
   active=icon;
   icon.setAttribute('aria-pressed','true');
   root.TombPhotos?.show($('shrine-observation').previousElementSibling,layer.id);
   show(layer,layer.model);
  }
  for(const layer of layers){
   const icon=document.createElement('button'),image=document.createElement('img');
   icon.type='button';
   const title=labelFor(layer);
   icon.setAttribute('aria-label',title);
   icon.setAttribute('aria-pressed','false');
   icon.setAttribute('aria-controls','shrine-model');
   image.src='paper-inventory/icons/'+layer.id+'.png';
   image.alt='';image.draggable=false;
   icon.append(image,title.replace(/ shrine$/i,''));
   icon.onclick=()=>select(layer,icon);
   row.append(icon);
  }
  if(!dialog.open){onOpen({study:true});dialog.showModal();}
  select(layers[0],row.firstElementChild);
 }
 function open(id){if(!canOpen()||page||document.body?.classList.contains('shrine-reveal')||document.body?.classList.contains('coffin-playback'))return;pending=entries.has(id)?id:null;if(!dialog.open){onOpen();dialog.showModal();}if(!frame.getAttribute('src'))frame.src='paper-inventory/?tomb=1&v=photos-2';sync();send({kind:'tomb-book-open',id:pending});if(ready)pending=null;
  // Keep focus on the dialog's close button until the book has handled
  // its open message. A hidden frame swallows a quick Escape or B.
 }
 function close(){if(dialog.open)dialog.close();}
 root.addEventListener('message',event=>{if(event.origin!==origin||event.source!==frame.contentWindow)return;const kind=event.data?.kind;if(kind==='tomb-book-ready'){ready=true;$('pixel-book-loading').hidden=true;sync();send({kind:dialog.open?'tomb-book-open':'tomb-book-hide',id:pending});pending=null;}else if(kind==='tomb-book-close')close();});
 dialog.addEventListener('close',()=>{
  // Chrome queues this event. A new visit may already be using the book.
  if(dialog.open)return;
  if(page){page.remove();page=null;dialog.classList.remove('studying-shrines','studying-layer');}
  if(restoreSize){restoreSize();restoreSize=null;}
  send({kind:'tomb-book-hide'});onClose();
  const begin=afterClose;
  afterClose=null;
  begin?.();
 });
 button.onclick=()=>open();$('notebook-close').onclick=close;
 document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.code==='KeyB'&&!document.querySelector('dialog[open]:not(#field-notebook)')){e.preventDefault();if(dialog.open)close();else open();}});
 let celebrated=false;
 sync();return{studyShrines,studyLayer,studyFind,prepareCoffin,prepareCanopic,get canopicArtwork(){return canopicArtwork;},
  get ids(){return [...entries.keys()];},
  restore(found){
   for(const entry of found){
    const prior=entries.get(entry.id);
    entries.set(entry.id,{...prior,...entry,room:prior.room,collected:true,restored:true});
   }
   celebrated=count()===entries.size;
   sync();
  },
  add(entry){const prior=entries.get(entry.id),fresh=!prior?.collected;entries.set(entry.id,{...prior,...entry,room:prior?.room||roomOf(entry),collected:true});if(!page)sync();
   if(fresh){
    watchSnapshot(entry);
    const jewelry=/^(scarab-(bracelet|ring-ai|pectoral)|pectoral-ai|diadem-ai)$/.test(entry.id);
    // Use a single brighter note on the last new discovery, even when the
    // final piece is worn. Opening the book or reading a duplicate stays quiet.
    const finish=!celebrated&&count()===entries.size;
    if(finish)celebrated=true;
    root.TombEffects?.cue(finish?'trophy':jewelry?'jewel':'chime');
   }
   return fresh;},open,get count(){return count();},get total(){return entries.size;}};
 }};
})(window);
