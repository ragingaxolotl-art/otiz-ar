/* The game's collection is authoritative; the shared pixel book displays it. */
(function(root){'use strict';
 const coffins=[['outer-coffin-ai','Outermost coffin'],['middle-coffin-ai','Middle coffin'],['inner-coffin-ai','Innermost gold coffin']].map(([id,name])=>({id,name,room:'burial'}));
 const canopic=[['canopic-heads','Four head-shaped canopic stoppers'],['canopic-chest','Calcite canopic chest and lid'],['canopic-wood','Gilded wooden canopic shrine']].map(([id,name])=>({id,name,room:'treasury'}));
 function roomOf(e){if(e.room)return e.room;if(e.placement?.room)return e.placement.room;const n=(e.note||'').toLowerCase();return ['burial','treasury','annexe','antechamber'].find(room=>n.startsWith(room))||'entrance';}
 root.TombNotebook={coffins,canopic,create({THREE:T,renderer,catalog=[],onOpen=()=>{},onClose=()=>{}}){
 const $=id=>document.getElementById(id),dialog=$('field-notebook'),button=$('notebook-open'),frame=$('pixel-book-frame');
 const entries=new Map();let ready=false,pending=null;
 const extraNumbers={'diadem-ai':'256,4,o','stone-sarcophagus':'240','canopic-heads':'266b','canopic-chest':'266b','canopic-wood':'266a'};
 const numberOf=entry=>entry.carterNumber||entry.placement?.comparison||root.EgyptCatalog?.names[entry.id]?.[0]||extraNumbers[entry.id]||entry.name?.match(/\bCarter\s+([0-9][0-9A-Za-z,–.\-]*)/i)?.[1]||null;
 for(const entry of [...catalog,...canopic])if(!entries.has(entry.id))entries.set(entry.id,{...entry,carterNumber:numberOf(entry),room:roomOf(entry),collected:false});
 const origin=root.location.origin;
 const send=data=>{if(ready)frame.contentWindow.postMessage(data,origin);};
 function count(){return [...entries.values()].filter(e=>e.collected).length;}
 function sync(){button.textContent='Pixel book ('+count()+'/'+entries.size+')';send({kind:'tomb-book-sync',entries:[...entries.values()].map(e=>({id:e.id,name:e.name,carterNumber:e.carterNumber,credit:e.credit,source:e.url?new URL(e.url,root.location.href).href:undefined,license:e.license,room:e.room,note:e.collected?e.note:undefined,collected:e.collected,observationId:e.observationId,analysisRotation:e.analysisRotation}))});}
 // Sources never travel through postMessage. Only collected originals can be inspected.
 root.TombBookBridge={getSource(id){const e=entries.get(id);return e?.collected?e.source?.():null;}};
 // Draw each model only on demand, using the paused game's graphics context.
 // Each canvas keeps its last frame, so a drag redraws just one shrine.
 function miniature(canvas,model,single=false){
  const scene=new T.Scene(),turn=new T.Group(),copy=model.clone(true);
  copy.traverse(o=>o.layers.set(0));
  const bounds=new T.Box3().setFromObject(copy);
  copy.position.sub(bounds.getCenter(new T.Vector3()));
  const radius=bounds.getSize(new T.Vector3()).length()*(single ? .515 : .49);
  const camera=new T.OrthographicCamera(-radius,radius,radius,-radius,.01,40);
  camera.position.z=12;
  scene.background=new T.Color(0x15353e);
  const sun=new T.DirectionalLight(0xfff0d4,2.7);
  sun.position.set(-4,6,5);
  scene.add(turn,sun,new T.HemisphereLight(0xfff8ed,0xb4b1a6,1.9));
  turn.add(copy);
  turn.rotation.set(single ? .16 : .28,single ? -.42 : -.65,0,'XYZ');
  const ctx=canvas.getContext('2d');
  function draw(){
   const source=renderer.domElement,ratio=renderer.getPixelRatio();
   const pixels=Math.min(canvas.width,source.width,source.height);
   const viewport=renderer.getViewport(new T.Vector4());
   try{
    renderer.setViewport(0,0,pixels/ratio,pixels/ratio);
    renderer.render(scene,camera);
    ctx.drawImage(source,0,source.height-pixels,pixels,pixels,0,0,canvas.width,canvas.height);
   }finally{renderer.setViewport(viewport);}
  }
  function rotate(dx,dy){
   turn.rotation.y+=dx;
   turn.rotation.x=Math.max(-Math.PI/2,Math.min(Math.PI/2,turn.rotation.x+dy));
   draw();
  }
  let x,y;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;};
  canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId))return;
   rotate((e.clientX-x)*.018,(e.clientY-y)*.018);x=e.clientX;y=e.clientY;
  };
  canvas.onkeydown=e=>{
   const delta={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2]}[e.key];
   if(delta){e.preventDefault();rotate(...delta);}
  };
  draw();
 }
 // Wait for the dialog's close event before starting the clip. The main
 // loop has to resume first, and Escape should leave the layer untouched.
 let afterClose=null;
 function studyLayer(layer,model,begin){
  if(page||dialog.open)return;
  page=document.createElement('section');
  page.id='layer-study';
  page.innerHTML=`
   <header><small>Field notebook &nbsp; / &nbsp; Burial chamber</small>
    <h2></h2>
   </header>
   <figure>
    <canvas width="640" height="640" tabindex="0"></canvas>
    <figcaption>Drag or use the arrow keys to turn the model.</figcaption>
   </figure>
   <label for="layer-observation">My observations</label>
   <textarea id="layer-observation" rows="4"></textarea>
   <button id="open-layer" type="button">Open and collect</button>`;
  dialog.classList.add('studying-layer');
  dialog.append(page);
  const canvas=page.querySelector('canvas'),notes=$('layer-observation');
  canvas.setAttribute('aria-label','Rotate '+layer.name);
  page.querySelector('h2').textContent=layer.name;
  notes.placeholder=layer.lid?'Which details on the lid stand out?':'What do you notice about the stone and its decoration?';
  bindNotes(notes,layer.id);
  $('open-layer').onclick=()=>{
   if(!dialog.open)return;
   afterClose=begin;
   close();
  };
  onOpen({study:true});
  dialog.showModal();
  miniature(canvas,model,true);
  canvas.focus();
 }
 function bindNotes(notes,id){
  const key='tomb-observation:'+id;
  try{notes.value=localStorage.getItem(key)||'';}catch{}
  notes.oninput=()=>{try{localStorage.setItem(key,notes.value);}catch{}};
 }
 let page=null;
 function studyShrines(layers,collect){
  if(page)return;
  page=document.createElement('section');
  page.id='shrine-study';
  page.innerHTML=`
   <header><small>Field notebook &nbsp; / &nbsp; Burial chamber</small>
    <h2>Four nested shrines</h2>
    <p>Drag each shrine or use the arrow keys to turn it.</p>
   </header>
   <div id="shrine-row"></div>
   <label for="shrine-observation">My observations</label>
   <textarea id="shrine-observation" rows="3" placeholder="What changes from the outermost shrine to the innermost?"></textarea>
   <footer><span>The stone sarcophagus opens separately.</span>
    <button id="collect-shrines" type="button">Collect all four shrines</button>
   </footer>`;
  dialog.classList.add('studying-shrines');
  dialog.append(page);
  bindNotes($('shrine-observation'),'burial-shrines');
  $('collect-shrines').onclick=()=>{collect();sync();close();};
  if(!dialog.open){onOpen({study:true});dialog.showModal();}
  for(const layer of layers){
   const cell=document.createElement('figure'),canvas=document.createElement('canvas');
   canvas.width=canvas.height=440;canvas.tabIndex=0;
   canvas.setAttribute('aria-label','Rotate '+layer.name);
   const caption=document.createElement('figcaption');
   caption.textContent=layer.name;
   cell.append(canvas,caption);$('shrine-row').append(cell);
   miniature(canvas,layer.model);
  }
  page.querySelector('canvas').focus();
 }
 function open(id){if(page||document.body?.classList.contains('shrine-reveal')||document.body?.classList.contains('coffin-playback'))return;pending=entries.has(id)?id:null;if(!dialog.open){onOpen();dialog.showModal();}if(!frame.getAttribute('src'))frame.src='paper-inventory/?tomb=1&v=shrines-1';sync();send({kind:'tomb-book-open',id:pending});if(ready)pending=null;frame.focus();}
 function close(){if(dialog.open)dialog.close();}
 root.addEventListener('message',event=>{if(event.origin!==origin||event.source!==frame.contentWindow)return;const kind=event.data?.kind;if(kind==='tomb-book-ready'){ready=true;$('pixel-book-loading').hidden=true;sync();send({kind:dialog.open?'tomb-book-open':'tomb-book-hide',id:pending});pending=null;}else if(kind==='tomb-book-close')close();});
 dialog.addEventListener('close',()=>{
  if(page){page.remove();page=null;dialog.classList.remove('studying-shrines','studying-layer');}
  send({kind:'tomb-book-hide'});onClose();
  const begin=afterClose;
  afterClose=null;
  begin?.();
 });
 button.onclick=()=>open();$('notebook-close').onclick=close;
 document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.code==='KeyB'&&!document.querySelector('dialog[open]:not(#field-notebook)')){e.preventDefault();if(dialog.open)close();else open();}});
 sync();return{studyShrines,studyLayer,add(entry){const prior=entries.get(entry.id),fresh=!prior?.collected;entries.set(entry.id,{...prior,...entry,room:prior?.room||roomOf(entry),collected:true});if(!page)sync();return fresh;},open,get count(){return count();},get total(){return entries.size;}};
 }};
})(window);
