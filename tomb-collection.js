/* The burial collection sequence operates on the tomb's original nested objects. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombCollection=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const coffins=[
  {id:'outer-coffin-ai',name:'Outermost coffin',node:'coffin-assembly',lid:'outer-lid',body:'outer-hollow-case',content:'middle-coffin-group'},
  {id:'middle-coffin-ai',name:'Middle coffin',node:'middle-coffin-group',lid:'middle-lid',body:'middle-hollow-case',content:'innermost-coffin'},
  {id:'inner-coffin-ai',name:'Innermost gold coffin',node:'innermost-coffin',lid:'inner-lid',body:'inner-hollow-case',content:'fully-wrapped-mummy'}
 ];
 const cardArtwork={'cow-head-264-user':'cow-head-264-user','sandals-decorated-user':'sandals-decorated-user','sandals-beaded-user':'sandals-beaded-user','sandals-strapped-user':'sandals-strapped-user','carter-50-chest-user':'carter-50-chest-user','canopic-heads':'canopic-head-stoppers','canopic-chest':'canopic-calcite-chest','canopic-wood':'canopic-wooden-shrine'};
 const timingSpecs=[['cameraFadeOut','Fade out of first person',.35,.05,2,.05],['cameraFadeIn','Fade into third person',.4,.05,2,.05],['cardDelay','Delay before card appears',0,0,3,.05],['slamDuration','Pixel slam duration',.35,.05,2,.05],['collectDelay','Collect appears after slam',.25,0,3,.05],['cardHold','Extra time on collection card',2,0,5,.1],['animationDelay','Pause after clicking Collect',0,0,2,.05],['speed','Push animation speed',1,.25,2,.05],['releaseHold','Pause before lid tips',.12,0,2,.02],['stepBackDuration','Hands release / step back',.55,.1,2,.05],['tipDuration','Tip over the rim',.65,.15,2,.05],['dropDuration','Fall to the floor',.9,.2,3,.05],['fadeStart','Disappear starts into fall',.2,0,1,.05],['fadeDuration','Disappear fade duration',.35,.05,2,.05],['bottomFadeDuration','Bottom / box disappears',.35,.05,2,.05]];
 function readTiming(storage){let saved={};try{saved=JSON.parse((storage||globalThis.localStorage).getItem('adventurer-lid-timing-v1'))||{};}catch{}return Object.fromEntries(timingSpecs.map(([key,,value,min,max])=>[key,Number.isFinite(saved[key])?Math.max(min,Math.min(max,saved[key])):value]));}
 function visible(object){for(let o=object;o;o=o.parent)if(!o.visible)return false;return true;}
 function create({THREE:T,scene,camera,picking,loader,burialLayers,notebook,studyWornFinds=false,colliders=null,burialLayersSkipped=()=>false,loadExplorer=()=>loader.loadAsync('assets/egypt/chrome-v1/adventurer.glb'),pause=()=>{},resume=()=>{},aimAt=()=>{},approach=()=>{},openEnclosure=()=>{},openLayers=null,onCoffinOpened=()=>0,contentsFor=()=>[],changed=()=>{},checkpoint=()=>{},sound=()=>{},message=()=>{},nameForCard=name=>name,labelFor=e=>nameForCard(e.name),openingGate=null,groundHeight=()=>0}){
  const $=id=>document.getElementById('collection-'+id),timing=readTiming(),collected=new Set(),snapshots=new Map();
  const host=document.createElement('section');host.id='tomb-collection';host.hidden=true;host.setAttribute('aria-label','Burial collection');
  host.innerHTML='<p id="collection-progress"></p><p id="collection-status" role="status">Loading burial collection…</p><button id="collection-action" type="button">Open outermost shrine</button><button id="collection-skip" type="button" hidden>Skip cutscene</button><div id="collection-aim-tools" hidden><button id="collection-aim-mask" type="button">Look at mask</button><button id="collection-aim-staff" type="button">Look at crook and flail</button></div><button id="collection-analyze" type="button" hidden>Analyze in book</button><details><summary>Sequence timing</summary><p>Saved timing from the test. Changes save automatically.</p><div id="collection-timings"></div></details>';
  document.body.append(host);
  const overlay=document.createElement('div');overlay.id='collection-overlay';overlay.innerHTML='<div id="collection-fade" aria-hidden="true"></div><section id="collection-card" hidden aria-label="Collect item"><img id="collection-art" width="128" height="128" alt=""><h2 id="collection-name"></h2><p id="collection-card-action">COLLECT</p><button id="collection-confirm" type="button" hidden>Collect</button></section>';document.body.append(overlay);
  for(const [key,label,,min,max,step]of timingSpecs){const row=document.createElement('label'),out=document.createElement('output'),input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.step=step;input.value=timing[key];input.id='collection-timing-'+key;row.htmlFor=input.id;row.append(label+' ',out);const display=()=>out.textContent=key==='fadeStart'?Math.round(timing[key]*100)+'%':timing[key].toFixed(2)+(key==='speed'?'×':'s');display();input.oninput=()=>{timing[key]=Number(input.value);display();try{localStorage.setItem('adventurer-lid-timing-v1',JSON.stringify(timing));}catch{}};$('timings').append(row,input);}
  let exhibits=[],assembly=null,items=[],index=0,state='idle',time=0,ready=false,near=false,enabled=false,current=null,lastCollected=null,lastCollectedName='',push=null,actorData=null,actorLoading=null,bodyFade=null,revealDuration=0;
  const ray=new T.Raycaster(),aimPoint=new T.Vector2(),aimBox=new T.Box3(),cameraHome=new T.Vector3();let third=false,aimed=null;
  const api={attach,attachCoffins,restore,warmOuterLid,update,interact,studyFind,open:()=>{if(!ready)return;host.hidden=false;refresh();},get busy(){return state!=='idle'&&state!=='done';},get thirdPerson(){return third;},get aimedItem(){return aimed;},get ready(){return ready;},get stage(){return index;},
   get nextLayer(){return ready&&enabled&&near&&!api.busy?entry():null;},
   collectArtifact(entry,node,onDone=()=>{},options={}){
    if(api.busy||collected.has(entry.id))return false;
    snapshot(entry.id,node);
    const artifact={...entry,node,kind:'artifact',onDone,autoConfirm:!!options.autoConfirm};
    // The inspection page already confirmed collection. No second card or fade.
    if(options.instant){add(artifact);onDone();changed();refresh();}
    else startCard(artifact);
    return true;
   },preloadActor:cacheActor,prepareActor:loadActor,get collected(){return [...collected];},get state(){return state;}};
  function status(text){$('status').textContent=text;}
  function snapshot(id,node,exclude=[]){const copy=node.clone(true);copy.visible=true;copy.position.set(0,0,0);copy.quaternion.copy(node.quaternion);copy.scale.copy(node.getWorldScale(new T.Vector3()));for(const name of exclude)copy.getObjectByName(name)?.removeFromParent();snapshots.set(id,copy);return copy;}
  function bookEntry(entry){
   const source=snapshots.get(entry.id);
   return {...entry,...(entry.kind==='artifact'?{}:{room:'burial'}),analysisRotation:entry.analysisRotation||(entry.restRotation?new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...entry.restRotation)).invert()).toArray().slice(0,3):[0,0,0]),source:()=>source};
  }
  function add(entry){
   if(collected.has(entry.id))return;
   collected.add(entry.id);
   notebook.add(bookEntry(entry));
   lastCollected=entry.id;lastCollectedName=entry.name;$('analyze').hidden=false;
  }
  // Capture the closed objects before moving their lids. Credit all IDs
  // together so the inner reveal only puts uncollected finds back outside.
  function restore({found,stage},artifacts){
   const containers=[...burialLayers.layers.slice(0,5),...coffins];
   const entries=found.map(id=>{
    const source=artifacts.get(id);
    if(source){
     snapshot(id,source.model);
     return bookEntry({...source.def,kind:'artifact'});
    }
    const item=items.find(e=>e.id===id);
    const layer=containers.find(e=>e.id===id);
    if(!snapshots.has(id)||(!item&&!layer))throw Error('Missing saved find '+id);
    if(item)return bookEntry({...item,kind:'item'});
    const observation=containers.indexOf(layer)<4?{observationId:'burial-shrines'}:{};
    return bookEntry({...layer,...observation,kind:'container'});
   });
   for(const id of found)collected.add(id);
   if(stage>=4){
    index=4;
    shrineNotes=!collected.has(containers[3].id);
    burialLayers.reveal('stone-sarcophagus');
    while(index<stage){
     const layer=containers[index];
     if(index===4)burialLayers.openContainer();
     else{
      assembly.model.getObjectByName(layer.content).visible=true;
      onCoffinOpened(layer.id,{skip:true});
     }
     placeOpened(layer,index-4,true);
     index++;
    }
    for(const item of items)if(collected.has(item.id))item.node.visible=false;
    if(items.every(item=>collected.has(item.id)))assembly.model.getObjectByName('fully-wrapped-mummy').visible=false;
   }
   notebook.restore(entries);
   changed();refresh();
  }
  function attach(all){
   exhibits=all;assembly=all.find(e=>e.def.id==='nested-coffins-ai');
   if(assembly?.deferred){
    if(!all.find(e=>e.def.id==='burial-shrine-207-ai')?.ready)throw Error('Outer shrine is not ready');
   }else if(!assembly?.ready)throw Error('Nested coffin assembly is not ready');
   scene.updateMatrixWorld(true);
   if(!assembly.deferred)attachCoffins();
   ready=true;refresh();
  }
  function attachCoffins(geometryFor){
   if(!assembly?.model)throw Error('Load the nested coffins before opening');
   for(const layer of burialLayers.layers.slice(0,5)){const exhibit=exhibits.find(e=>e.def.id===layer.id);if(exhibit)snapshot(layer.id,exhibit.model);else{const stone=new T.Group();for(const o of burialLayers.stoneObjects){o.updateWorldMatrix(true,false);const copy=o.clone(true);copy.visible=true;o.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);stone.add(copy);}snapshots.set(layer.id,stone);}}
   for(const c of coffins){
    const node=assembly.model.getObjectByName(c.node);
    if(!node)throw Error('Missing coffin: '+c.node);
    // Copy the closed case and lid before the opening animation. Reuse the
    // original buffers for inspection even when the valley displays a LOD.
    const copy=snapshot(c.id,node,[c.content]);
    if(geometryFor){
     const originals=new Map();
     node.traverse(mesh=>{if(mesh.isMesh)originals.set(mesh.geometry,geometryFor(mesh));});
     copy.traverse(mesh=>{if(mesh.isMesh)mesh.geometry=originals.get(mesh.geometry);});
    }
   }
   const mummy=assembly.model.getObjectByName('fully-wrapped-mummy');items=[{id:'mask',name:'Gold funerary mask',node:mummy.getObjectByName('gold-mask-over-wrapped-head-and-shoulders')},{id:'crook-staff-ai',name:'Crook and flail',node:mummy.getObjectByName('crook-and-flail-on-wrappings')}];
   // Both finds fall below the usual 60k triangle cutoff. Index them for
   // repeated aiming probes without changing the visible or notebook mesh.
   for(const item of items){
    if(!item.node)throw Error('Final burial item is missing');
    snapshot(item.id,item.node);
    picking?.prepare(item.node,10000);
   }
   // The mask belongs inside the coffin. Remove the separate old comparison display.
   const duplicate=exhibits.find(e=>e.def.id==='mask');if(duplicate)duplicate.group.visible=false;
   // The book copies include their complete decoration. Draw the contents in
   // the scene only when the lid above them starts to slide.
   for(const c of coffins){
    assembly.model.getObjectByName(c.content).visible=false;
    const lid=assembly.model.getObjectByName(c.lid);
    lidFades.set(lid,makeLidFade(lid));
   }
   assembly.deferred=false;
  }
  // Use one blend and depth configuration for the whole opening. Switching
  // from opaque to double-sided blending on the first falling frame can
  // stall a driver even if it has already linked the shaders.
  const lidFades=new WeakMap();
  function makeLidFade(lid){
   const materials=[];
   function copy(source){
    const m=source.clone();
    m.transparent=true;
    m.forceSinglePass=true;
    materials.push({m,opacity:m.opacity});
    return m;
   }
   lid.traverse(mesh=>{
    if(mesh.isMesh)mesh.material=Array.isArray(mesh.material)?mesh.material.map(copy):copy(mesh.material);
   });
   return alpha=>{
    lid.visible=alpha>0;
    for(const {m,opacity}of materials)m.opacity=opacity*alpha;
   };
  }
  // Render the exact fading lid and the newly exposed middle coffin under
  // the loading screen. Keep the cloned fade materials for the real push,
  // separate from the intact snapshots used by the book.
  function warmOuterLid(draw){
   const outer=coffins[0],lid=assembly.model.getObjectByName(outer.lid);
   const inside=assembly.model.getObjectByName(outer.content);
   const lidVisible=lid.visible,insideVisible=inside.visible;
   // An occluded draw can leave the first visible pixels for the driver to
   // process later. Uncover the lid for this one frame behind the loading UI.
   const covers=burialLayers.layers.slice(0,4).map(layer=>exhibits.find(e=>e.def.id===layer.id).group);
   const blockers=[...covers,...burialLayers.stoneObjects].filter(o=>o.visible);
   const outerFade=lidFades.get(lid);
   try{
    for(const object of blockers)object.visible=false;
    outerFade(.5);
    inside.visible=true;
    draw();
   }finally{
    outerFade(1);
    lid.visible=lidVisible;
    inside.visible=insideVisible;
    for(const object of blockers)object.visible=true;
   }
  }
  // Keep the actual emptied case and lid in the clearing. Only detach the
  // two parts of this layer. The next layer rests on the sand.
  let arrival=null;
  function placeOpened(layer,slot,skip){
   const shrine=burialLayers.shrineObjects[slot];
   const site=shrine.getWorldPosition(new T.Vector3());
   const parent=assembly.group.parent;
   const display=new T.Group();
   display.name='opened-'+layer.id;
   parent.add(display);
   const body=new T.Group(),lidHolder=new T.Group();
   display.add(body,lidHolder);
   const stone=slot===0;
   const lid=stone?burialLayers.stoneObjects.find(o=>o.userData.stoneLid):push?.lid||assembly.model.getObjectByName(layer.lid);
   const rotation=closedLid||lid.getWorldQuaternion(new T.Quaternion());
   if(stone){
    for(const piece of burialLayers.stoneObjects)if(piece!==lid)body.attach(piece);
   }else{
    body.attach(assembly.model.getObjectByName(layer.body));
    lidFades.get(lid)(1);
   }
   lidHolder.attach(lid);
   lid.quaternion.copy(rotation);
   lid.visible=true;
   const bounds=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o);};
   const bodyBox=bounds(body),lidBox=bounds(lidHolder);
   const width=b=>b.max.x-b.min.x;
   const x=site.x+8;
   function align(object,b,dx){
    const center=b.getCenter(new T.Vector3());
    object.position.set(x+dx-center.x,groundHeight(x+dx,site.z)+.015-b.min.y,site.z-center.z);
   }
   align(body,bodyBox,-(width(lidBox)+.25)/2);
   align(lidHolder,lidBox,(width(bodyBox)+.25)/2);
   const target=bounds(display).getCenter(new T.Vector3());
   // Keep walking collisions cheap even for the full-detail coffin models.
   if(colliders){
    for(const half of [body,lidHolder]){
     const b=bounds(half),size=b.getSize(new T.Vector3());
     const solid=new T.Mesh(new T.BoxGeometry(size.x,size.y,size.z),new T.MeshBasicMaterial({visible:false}));
     solid.name=display.name+'-collision';
     solid.position.copy(b.getCenter(new T.Vector3()));
     display.add(solid);
     colliders.push(solid);
    }
   }
   if(!stone){
    const next=assembly.model.getObjectByName(layer.content);
    const b=bounds(next),p=assembly.group.position;
    p.y+=groundHeight(p.x,p.z)+.01-b.min.y;
    assembly.group.updateWorldMatrix(true,true);
   }
   if(!skip)arrival={display,target,slot};
  }
  function playback(active){document.body.classList?.toggle?.('coffin-playback',active);}
  function showArrival(){
   playback(!!arrival);
   if(!arrival){changed();refresh();return;}
   state='placing';time=0;third=true;
   $('skip').hidden=false;
   updateArrival(0);
  }
  function updateArrival(t){
   const {display,target,slot}=arrival;
   const u=1-t*t*(3-2*t);
   display.position.set(1.4*u,1.25*u,0);
   camera.position.copy(target).add(new T.Vector3(3.8,4.4,-2.6).multiplyScalar(Math.max(1,1.15/camera.aspect)));
   camera.lookAt(target.x-.6,target.y+.4,target.z+(slot===3 ? .85 : 0));
   camera.updateMatrixWorld(true);
   if(t<1)return;
   display.updateWorldMatrix(true,true);
   arrival=null;playback(false);third=false;state='idle';$('skip').hidden=true;
   changed();refresh();
  }
  let closedLid=null;
  function reviewLayer(){
   const layer=entry(),stage=index;
   const lid=layer.lid?assembly.model.getObjectByName(layer.lid):burialLayers.stoneObjects.find(o=>o.userData.stoneLid);
   closedLid=lid.getWorldQuaternion(new T.Quaternion());
   notebook.studyLayer(layer,snapshots.get(layer.id),()=>{
    if(index!==stage||api.busy)return;
    if(stage===4)openWorldLayer();
    else startCoffin();
   });
   // The next lid is already in memory. Fetch just its artwork during the
   // previous study, before the player can open the next observation page.
   const next=coffins[stage-4];
   if(next)notebook.prepareCoffin?.(snapshots.get(next.id),next.id);
  }
  let shrineNotes=false;
  function reviewShrines(){
   const layers=burialLayers.layers.slice(0,4);
   notebook.studyShrines(layers.map(layer=>({...layer,model:snapshots.get(layer.id)})),()=>{
    if(!shrineNotes)return;
    shrineNotes=false;
    for(const layer of layers)add({...layer,kind:'container',observationId:'burial-shrines'});
    changed();refresh();
    message('Four shrines added to your book. The stone sarcophagus is ready to open.');
   });
  }
  function showShrines(){
   index=4;
   shrineNotes=true;
   burialLayers.reveal('stone-sarcophagus');
   state='idle';
   openEnclosure();changed();refresh();
   reviewShrines();
  }
  function entry(){return shrineNotes?{name:'Four burial shrines',study:true}:index<5?burialLayers.layers[index]:coffins[index-5]||null;}
  // Credit only the completed layer. Snapshots were taken before the doors
  // moved and exclude the contents, which still have their own activities.
  function recordOpening(skip=false){
   const layer=entry();
   add({...layer,kind:'container'});
   if(index>=4&&notebook.studyLayer){
    if(index===4)burialLayers.openContainer();
    placeOpened(layer,index-4,skip);
   }else if(index<5){
    burialLayers.openContainer();
    burialLayers.remove(layer.id);
   }else if(layer.content!=='fully-wrapped-mummy'){
    // Keep the final tray under the mask and staff until they are picked up.
    assembly.model.getObjectByName(layer.body).visible=false;
   }
   index++;
   checkpoint();
   message(labelFor(layer)+' added to your book.');
  }
  function refresh(){
   if(!ready)return;
   $('progress').textContent='Opened containers: '+index+' · Collected items: '+collected.size;
   const both=items.every(i=>collected.has(i.id));
   $('aim-tools').hidden=index<8||both;
   $('aim-mask').disabled=collected.has('mask');
   $('aim-staff').disabled=collected.has('crook-staff-ai');
   const e=entry();
   $('action').hidden=false;$('action').disabled=false;
   if(shrineNotes){
    $('action').textContent='Review the four shrines';
    status('Use one page of notes to collect all four shrines.');
   }else if(index===0&&openLayers&&openingGate?.canOpen()){
    $('action').textContent='Open all four shrines';
    status('Watch the shrines separate, then study them together in your book.');
   }else if(index===0&&openingGate&&!openingGate.canOpen()){$('action').textContent=openingGate.canTransport()?'Move burial assembly outside':'Take it outside to open';$('action').disabled=!openingGate.canTransport();status(openingGate.canTransport()?'Move the packed burial assembly straight to the outdoor study clearing. You will arrive beside it, ready to open the layers.':'Take it outside to open. Set the packed assembly down in the outdoor study clearing.');
   }else if(index>=4&&index<8&&notebook.studyLayer){
    $('action').textContent='Study '+labelFor(e);
    status('Turn the model and record your observations before opening it.');
   }else if(index<5){
    $('action').textContent='Open '+labelFor(e);
    status('Open this layer to add it to your book and reveal what’s inside.');
   }else if(index<8){
    $('action').textContent=(index===5?'Record':'Open next · Record')+' '+labelFor(e);
    status('Record → Reveal item → Open lid. The coffin goes into your book when the lid opens.');
   }else{
    const remaining=contentsFor('inner-coffin-ai').filter(id=>!collected.has(id));
    $('action').textContent=aimed?(studyWornFinds?'Study ':'Collect ')+labelFor(aimed):both?'All layers collected':'Look at the mask or crook and flail';
    $('action').disabled=!aimed;
    status(both?(remaining.length?'Look beside the coffin for the remaining finds.':'All burial items are in your book. Analyze them or continue exploring.'):aimed?labelFor(aimed)+(studyWornFinds?' · click or E to inspect':' · click or E to collect'):'Aim at the mask or crook and flail to examine each one.');
   }
   if(lastCollected)$('analyze').textContent='Analyze '+(lastCollectedName||'item')+' in book';
  }
  function startCard(e){current=e;state='card';time=0;third=!!push;$('action').hidden=true;$('card').hidden=true;$('card').classList.remove('slam');$('confirm').hidden=true;$('name').textContent=labelFor(e);$('confirm').textContent=e.kind==='open-lid'?'Open lid':'Collect';$('card-action').textContent=e.kind==='open-lid'?'OPEN LID':'COLLECT';$('card').setAttribute('aria-label','Collect '+labelFor(e));$('art').hidden=e.id==='stone-sarcophagus';if(!$('art').hidden){const icon=cardArtwork[e.id];$('art').src=icon?'paper-inventory/icons/'+icon+'.png':'assets/egypt/notebook/'+e.id+'.png'+(e.id.startsWith('chariot-')?'?v=chariot-pixel-scale-2':'');$('art').alt=(e.artworkCredit||'PixelLab illustration')+' of '+nameForCard(e.name);$('art').onerror=()=>{$('art').hidden=true;};}pause({preserveInspection:e.kind==='artifact'&&e.autoConfirm});}
  async function transport(){
   state='loading';
   $('action').disabled=true;
   status('Preparing the outdoor study clearing…');
   let moved=false;
   try{
    const result=openingGate.transport();
    moved=result?.then?await result:result;
   }catch(error){console.error('Burial transport unavailable',error);}
   state='idle';
   if(moved)changed();
   refresh();
   if(!moved)message('The burial assembly is still inside. Try moving it again.');
  }
  // The three loose finds stay in the clearing until their own notebook
  // page is confirmed. Aiming across the mummy must not steal their click.
  function studyFind(item){
   if(index!==8||api.busy||!item?.ready||item.discoveryLocked||!item.group.visible)return false;
   const {id}=item.def;
   if(!contentsFor('inner-coffin-ai').includes(id)||collected.has(id))return false;
   const entry={...item.def,room:'burial',name:nameForCard(item.def.name)};
   notebook.studyFind(entry,item.model,model=>{
    api.collectArtifact(entry,model,()=>{
     item.group.visible=false;
     if(item.text)item.text.visible=false;
     message('Added to Pixel book · '+labelFor(entry));
    },{instant:true});
   });
   return true;
  }
  function interact(lookingAtLayer=false,point){
   if(api.busy){
    if(state==='card'&&!$('confirm').hidden)$('confirm').click();
    else if(state==='reveal')reveal();
    return true;
   }
   if(!enabled||!near||!ready)return false;
   if(shrineNotes&&lookingAtLayer){reviewShrines();return true;}
   if(index>=8){
    const item=findAimed(point);
    if(!item)return false;
    if(studyWornFinds){
     // Keep the originals on the wrappings until the player accepts the notes.
     // The same pre-fade snapshot supplies both the study page and the book.
     notebook.studyFind(item,snapshots.get(item.id),()=>{
      if(index!==8||api.busy||collected.has(item.id))return;
      aimed=null;
      beginRemoval({...item,kind:'item'});
      message('Added to Pixel book · '+labelFor(item));
     });
    }else startCard({...item,kind:'item'});
    return true;
   }
   if(!lookingAtLayer)return false;
   if(index>=4&&notebook.studyLayer){
    reviewLayer();
   }else if(index>=5){
    startCoffin();
   }else if(openingGate&&!openingGate.canOpen()){
    if(openingGate.canTransport())transport();
    else message('Take it outside to open.');
   }else if(openLayers){
    openWorldLayer();
   }else{
    recordOpening();openEnclosure();changed();refresh();
   }
   return true;
  }
  function openWorldLayer(){
    state='opening-layers';$('action').disabled=true;status('Opening the burial layers…');
    openLayers(index).finally(leaveCutscene).then(next=>{
     if(index===0&&next===4)return showShrines();
     while(index<Math.min(5,next))recordOpening(burialLayersSkipped());
     state='idle';openEnclosure();showArrival();
    }).catch(error=>{
     state='idle';resume();refresh();
     message('The burial models or animation could not load. Try Open again.');
     console.error(error);
    });
  }
  async function startCoffin(){
   const e=entry();
   pause();state='loading';status('Preparing '+labelFor(e)+'…');
   try{
    await loadActor();
    push=preparePush(e);if(!notebook.studyLayer)burialLayers.setCutaway(true);cameraHome.copy(camera.position);
    playback(true);state='to-third';time=0;$('action').hidden=true;
    status('Recording · moving to the third-person view…');
   }catch(error){
    leaveCutscene();state='idle';push=null;resume();
    message('Could not prepare the opening. Try Open again.');
    console.error(error);
   }
  }
  // The automatic test still uses the original action element.
  $('action').onclick=()=>{
   if(api.busy||!ready)return;
   if(index>=5&&index<8&&!notebook.studyLayer)return startCoffin();
   interact(true);
  };
  function beginRemoval(entry){
   current=entry;
   add(entry);
   checkpoint();
   time=0;
   state='remove';
   current.fade=makeFade(entry.node);
  }
  $('confirm').onclick=()=>{if(state!=='card'||$('confirm').hidden)return;$('card').hidden=true;time=0;if(current.kind==='transport'){transport().finally(resume);}else if(current.kind==='open-lid'){state='anticipation';}else beginRemoval(current);};
  $('analyze').onclick=()=>{if(lastCollected&&!api.busy)notebook.open(lastCollected);};
  function readyToPush(){
   $('fade').style.opacity=0;time=0;
   if(notebook.studyLayer){state='anticipation';return;}
   state='reveal';$('action').hidden=false;$('action').textContent='Reveal item';
   $('action').onclick=reveal;$('skip').hidden=true;
   status('Third-person view ready. Click Reveal item to slam in the card.');
  }
  $('skip').onclick=()=>{
   if(state==='placing'){updateArrival(1);return;}
   if(state==='to-third'&&!notebook.studyLayer){
    third=true;actorData.actor.visible=true;readyToPush();thirdCamera();return;
   }
   if(push&&['to-third','anticipation','push','release','fall','reveal-finds','to-first'].includes(state)){
    push.stopScrape?.();
    if(!push.pivot){posePush(push.releaseTime);release();}
    falling(timing.tipDuration+timing.dropDuration);
    push.fadeLid(0);returnFromCoffin(true);
   }
  };

  function makeFade(...objects){const materials=[];for(const object of objects){object.traverse(mesh=>{if(!mesh.isMesh)return;mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>m.clone()):mesh.material.clone();for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])materials.push({m,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite});});}return alpha=>{for(const object of objects)object.visible=alpha>0;for(const {m,opacity,transparent,depthWrite}of materials){m.opacity=opacity*alpha;const next=alpha<1||transparent;if(m.transparent!==next){m.transparent=next;m.needsUpdate=true;}m.depthWrite=alpha<1?false:depthWrite;}};}
  // Keep the decoded clips for the next opening without walking the rig on every frame.
  function leaveCutscene(){
   if(!actorData)return;
   actorData.actor.visible=false;
   actorData.actor.removeFromParent();
  }
  async function loadActor(){
   const data=await cacheActor();
   if(!data.actor.parent)scene.add(data.actor);
   return data;
  }
  // Download and bind during transport. Only a cutscene attaches the actor.
  async function cacheActor(){
   if(actorData)return actorData;
   if(actorLoading)return actorLoading;
   actorLoading=(async()=>{const g=await loadExplorer();const actor=new T.Group();actor.name='Adventurer collecting burial coffins';actor.add(g.scene);actor.visible=false;const bindPose=[];g.scene.traverse(o=>bindPose.push({o,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}));const mixer=new T.AnimationMixer(g.scene),clip=g.animations.find(c=>c.name==='Step_Forward_and_Push'),idle=g.animations.find(c=>c.name==='Idle_11');if(!clip||!idle)throw Error('Native push animation missing');const action=mixer.clipAction(clip),idleAction=mixer.clipAction(idle);action.play();action.paused=true;idleAction.play();idleAction.paused=true;idleAction.setEffectiveWeight(0);const bone=part=>{let found;g.scene.traverse(o=>{if(o.name.replace(/[^a-z0-9]/gi,'').toLowerCase()==='mixamorig'+part.toLowerCase())found=o;});return found;};
    const arms=['Left','Right'].map(side=>({upper:bone(side+'Arm'),lower:bone(side+'ForeArm'),hand:bone(side+'Hand')}));
    const hands=['LeftHand','RightHand'].map(bone);
    const legs=['Left','Right'].map(side=>({upper:bone(side+'UpLeg'),lower:bone(side+'Leg'),foot:bone(side+'Foot'),toe:bone(side+'ToeBase')}));
    // AnimationMixer skips unchanged tracks. Always sample from the unadjusted
    // rotations so a held pose cannot accumulate another floor correction.
    const authored=[...legs,...arms].flatMap(Object.values).filter(Boolean).map(joint=>({joint,q:joint.quaternion.clone()}));
    function pose(t,recovery=0){
     for(const {joint,q} of authored)joint.quaternion.copy(q);
     action.time=t;action.setEffectiveWeight(1-recovery);idleAction.setEffectiveWeight(recovery);
     mixer.update(0);
     for(const {joint,q} of authored)q.copy(joint.quaternion);
     actor.updateMatrixWorld(true);
    }
    actorData={actor,bindPose,animations:g.animations,model:g.scene,mixer,clip,action,idleAction,bone,legs,arms,pose,
     handCenter(){return hands.reduce((v,h)=>v.add(h.getWorldPosition(new T.Vector3())),new T.Vector3()).multiplyScalar(.5);}};
    return actorData;
   })();try{return await actorLoading;}finally{actorLoading=null;}}
  function solveLimb(upper,lower,end,target,pole){
   const a=upper.getWorldPosition(new T.Vector3()),b=lower.getWorldPosition(new T.Vector3()),c=end.getWorldPosition(new T.Vector3()),l1=a.distanceTo(b),l2=b.distanceTo(c),axis=target.clone().sub(a),distance=T.MathUtils.clamp(axis.length(),Math.abs(l1-l2)+.0002,l1+l2-.002);axis.normalize();const bend=pole.clone().addScaledVector(axis,-pole.dot(axis));if(bend.lengthSq()<1e-8)bend.copy(b).sub(a).addScaledVector(axis,-b.clone().sub(a).dot(axis));bend.normalize();const along=(l1*l1-l2*l2+distance*distance)/(2*distance),knee=a.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
   function rotate(joint,from,to){const world=joint.getWorldQuaternion(new T.Quaternion()),parent=joint.parent.getWorldQuaternion(new T.Quaternion());world.premultiply(new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()));joint.quaternion.copy(parent.invert().multiply(world));joint.updateWorldMatrix(false,true);}
   rotate(upper,b.clone().sub(a),knee.sub(a));const next=lower.getWorldPosition(new T.Vector3());rotate(lower,end.getWorldPosition(new T.Vector3()).sub(next),target.clone().sub(next));
  }
  function preparePush(e){
   const a=actorData,{actor}=a,lid=assembly.model.getObjectByName(e.lid),bottom=assembly.model.getObjectByName(e.body);
   scene.updateMatrixWorld(true);
   const box=new T.Box3().setFromObject(lid),center=box.getCenter(new T.Vector3()),bodyBox=new T.Box3().setFromObject(bottom),contact=.8,floor=groundHeight();
   actor.position.set(0,0,0);actor.rotation.set(0,Math.PI/2,0);
   // Sample the rig's standing ankle height and boot orientation once per lid.
   a.pose(0,1);
   const stance=a.legs.map(({foot,toe})=>({toes:toe?.quaternion.clone(),ankle:foot.getWorldPosition(new T.Vector3()),orientation:foot.getWorldQuaternion(new T.Quaternion())}));
   a.pose(contact);
   const hand=a.handCenter();
   actor.position.set(box.min.x-hand.x,center.y-hand.y,center.z-hand.z);
   a.pose(contact);
   const start=a.handCenter(),home=actor.position.clone(),lidStart=lid.getWorldPosition(new T.Vector3()),travel=(box.max.x-box.min.x)/2+.025;
   a.pose(a.clip.duration);const nativeTravel=a.handCenter().x-start.x;if(nativeTravel<travel)throw Error('Push cannot reach the rim');let low=contact,high=a.clip.duration;for(let i=0;i<24;i++){const mid=(low+high)/2;a.pose(mid);if(a.handCenter().x-start.x<travel)low=mid;else high=mid;}
   const fadeLid=lidFades.get(lid);
   const p={e,lid,bottom,home,start,lidStart,travel,releaseTime:high,elapsed:0,rimX:Math.max(bodyBox.max.x,box.max.x)+.025,rimY:Math.max(box.min.y,bodyBox.max.y+.025),center,fadeLid,pivot:null,fallOrigin:null,
    floor,stance,contact,contents:assembly.model.getObjectByName(e.content)};
   posePush(0,p);actor.visible=false;return p;
  }
  // Straighten the arms as the push develops. The wrists keep their recorded
  // contact points while the hips stay back clear of the rim.
  function brace(p,t,weight=1){
   const {arms,actor}=actorData;
   const reach=T.MathUtils.smoothstep(t,.72,1.25)*weight;
   if(!reach||!arms.every(arm=>arm.upper))return;
   const offset=new T.Vector3(-.14,Math.min(.045,Math.max(0,p.floor-p.home.y-.16)*.19),0).multiplyScalar(reach);
   actor.position.add(offset);
   actor.updateMatrixWorld(true);
   arms.forEach(({upper,lower,hand})=>{
    const target=hand.getWorldPosition(new T.Vector3()).sub(offset);
    const orientation=hand.getWorldQuaternion(new T.Quaternion());
    const pole=lower.getWorldPosition(new T.Vector3()).sub(upper.getWorldPosition(new T.Vector3()));
    solveLimb(upper,lower,hand,target,pole);
    hand.quaternion.copy(lower.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation));
   });
   actor.updateMatrixWorld(true);
  }
  function plantFeet(p,t,back=0){
   // The explorer faces +X. Keep the supporting boot fixed, then step the
   // other boot in for the push and back out as the lid tips.
   const stride=T.MathUtils.smoothstep(t,.27,1.02);
   const lift=.11*Math.sin(Math.PI*stride)**2+.05*Math.sin(Math.PI*back)**2;
   actorData.legs.forEach(({upper,lower,foot,toe},i)=>{
    const {ankle,orientation}=p.stance[i];
    const x=i===0 ? .16 : T.MathUtils.lerp(-.15,.44,stride)-.14*back;
    if(toe)toe.quaternion.copy(p.stance[i].toes);
    const target=new T.Vector3(p.home.x+x,p.floor+ankle.y+(i===0?0:lift),p.center.z+ankle.z);
    solveLimb(upper,lower,foot,target,new T.Vector3(1,0,ankle.z));
    foot.quaternion.copy(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation));
   });
   actorData.actor.updateMatrixWorld(true);
  }
  function posePush(t,p=push){
   const a=actorData;
   a.actor.position.copy(p.home);
   a.actor.position.y=T.MathUtils.lerp(p.floor,p.home.y,T.MathUtils.smoothstep(t,.23,p.contact));
   a.pose(t);
   brace(p,t);
   plantFeet(p,t);
   const amount=Math.max(0,Math.min(p.travel,a.handCenter().x-p.start.x)),target=p.lidStart.clone();
   if(t>=p.contact)p.contents.visible=true;
   target.x+=amount;p.lid.parent.worldToLocal(target);p.lid.position.copy(target);
  }
  function stepBack(p,weight){
   const a=actorData;
   a.actor.position.copy(p.home);
   a.actor.position.y=T.MathUtils.lerp(p.home.y,p.floor,weight);
   a.pose(p.releaseTime,weight);
   brace(p,p.releaseTime,1-weight);
   const hips=a.bone('Hips').getWorldPosition(new T.Vector3());
   a.actor.position.x+=T.MathUtils.lerp(p.releaseHip.x,p.home.x+.23,weight)-hips.x;
   a.actor.position.z+=T.MathUtils.lerp(p.releaseHip.z,p.center.z,weight)-hips.z;
   a.actor.updateMatrixWorld(true);
   plantFeet(p,p.releaseTime,weight);
  }
  function release(){const p=push;state='fall';time=0;p.releaseHip=actorData.bone('Hips').getWorldPosition(new T.Vector3());p.pivot=new T.Group();p.fallOrigin=new T.Vector3(p.rimX,p.rimY,p.center.z);p.pivot.position.copy(p.fallOrigin);scene.add(p.pivot);p.pivot.attach(p.lid);const bottom=new T.Box3().setFromObject(p.lid).min.y;if(bottom<p.rimY)p.lid.position.y+=p.rimY-bottom;sound('drop',index-5);}
  function falling(t){const p=push,tip=t<=timing.tipDuration,q=tip?t/timing.tipDuration:Math.min(1,(t-timing.tipDuration)/timing.dropDuration),ease=q*q*(3-2*q);p.pivot.position.copy(p.fallOrigin);p.pivot.rotation.z=tip?-Math.PI*.5*ease:-Math.PI*.5-Math.PI*.5*ease;if(!tip)p.pivot.position.y-=4.9*(t-timing.tipDuration)**2;p.pivot.updateMatrixWorld(true);let box=new T.Box3().setFromObject(p.lid);if(!tip&&box.min.x<p.rimX){p.pivot.position.x+=p.rimX-box.min.x;p.pivot.updateMatrixWorld(true);box.setFromObject(p.lid);}if(box.min.y<groundHeight()+.015)p.pivot.position.y+=groundHeight()+.015-box.min.y;p.pivot.updateMatrixWorld(true);}
  function thirdCamera(){if(!push)return;const c=push.center;camera.position.set(c.x+2.15,groundHeight()+2.35,c.z-2.65);camera.lookAt(c.x-.3,c.y,c.z);camera.updateMatrixWorld(true);}
  function aimItem(i){if(index<8||api.busy||collected.has(items[i].id))return;const item=items[i],meshes=[];item.node.updateWorldMatrix(true,true);item.node.traverse(o=>{if(o.isMesh)meshes.push(o);});for(const mesh of meshes){const p=mesh.geometry.attributes.position,index=mesh.geometry.index,count=index?index.count:p.count,step=Math.max(3,Math.floor(count/160/3)*3);for(let n=0;n<count-2;n+=step){const goal=new T.Vector3();for(let k=0;k<3;k++)goal.add(new T.Vector3().fromBufferAttribute(p,index?index.getX(n+k):n+k));goal.multiplyScalar(1/3);mesh.localToWorld(goal);aimAt(goal);if(findAimed()===item)return;}}aimAt(new T.Box3().setFromObject(item.node).getCenter(new T.Vector3()));}
  $('aim-mask').onclick=()=>aimItem(0);$('aim-staff').onclick=()=>aimItem(1);
  function findAimed(point){
   if(index<8||api.busy||!enabled||!near)return null;
   const candidates=items.filter(i=>!collected.has(i.id)&&visible(i.node));
   if(!candidates.length)return null;
   camera.updateMatrixWorld(true);
   const nodes=candidates.map(i=>i.node),mummy=assembly.model.getObjectByName('fully-wrapped-mummy');
   const occluders=mummy.children.filter(c=>!nodes.includes(c));
   const range=3.5,x=point?.x||0,y=point?.y||0;
   ray.firstHitOnly=true;
   function probe(u,v){
    ray.setFromCamera(aimPoint.set(u,v),camera);ray.far=range;
    const hit=ray.intersectObjects(nodes,true).find(h=>visible(h.object));
    if(!hit)return null;
    ray.far=Math.max(0,hit.distance-.008);
    if(ray.intersectObjects(occluders,true).some(h=>visible(h.object)))return null;
    return candidates.find(i=>{for(let o=hit.object;o;o=o.parent)if(o===i.node)return true;return false;})||null;
   }
   const exact=probe(x,y);
   if(exact||!picking)return exact;
   const height=globalThis.innerHeight||720,margin=picking.margin(camera,height,range);
   if(!nodes.some(node=>aimBox.setFromObject(node).distanceToPoint(camera.position)<=range&&
    ray.ray.intersectsBox(aimBox.expandByScalar(margin))))return null;
   return picking.nearby(x,y,camera,height,probe);
  }
  function returnFromCoffin(skip=false){
   const layer=push.e;
   onCoffinOpened(layer.id,{skip:true});
   $('fade').style.opacity=0;third=false;leaveCutscene();
   recordOpening(skip);
   push.pivot?.removeFromParent();
   const target=assembly.model.getObjectByName(layer.content);
   if(target){
    const focus=layer.content==='innermost-coffin'?target.getObjectByName('inner-lid'):target;
    const goal=new T.Box3().setFromObject(focus).getCenter(new T.Vector3());
    approach(goal,layer.content);aimAt(goal);
   }
   $('action').onclick=defaultAction;$('skip').hidden=true;
   push=null;burialLayers.setCutaway(false);state='idle';time=0;resume();
   showArrival();
  }
  function update(dt,{near:nearby,enabled:active,paused=false}){near=nearby;enabled=active;$('skip').hidden=!['to-third','anticipation','push','release','fall','reveal-finds','to-first','placing'].includes(state);host.hidden=!ready||(!enabled||!near)&&!api.busy;if((!ready&&!api.busy)||(!enabled&&!api.busy)||paused)return;time+=dt;
   if(state==='placing'){updateArrival(Math.min(1,time/1.25));return;}
   if(state==='idle'){if(index>=8){const next=findAimed();if(next!==aimed){aimed=next;refresh();}}}
   else if(state==='to-third'){if(time<timing.cameraFadeOut)$('fade').style.opacity=time/timing.cameraFadeOut;else{third=true;actorData.actor.visible=true;$('fade').style.opacity=Math.max(0,1-(time-timing.cameraFadeOut)/timing.cameraFadeIn);}if(time>=timing.cameraFadeOut+timing.cameraFadeIn)readyToPush();}
   else if(state==='card'){if(time>=timing.cardDelay&&$('card').hidden){$('card').hidden=false;$('card').style.setProperty('--slam-duration',timing.slamDuration+'s');$('card').classList.add('slam');}if(time>=timing.cardDelay+timing.slamDuration+timing.collectDelay+timing.cardHold){$('confirm').hidden=false;if(current.autoConfirm)$('confirm').onclick();}}
   else if(state==='remove'){current.fade(Math.max(0,1-time/timing.bottomFadeDuration));if(time>=timing.bottomFadeDuration){current.onDone?.();state='idle';resume();if(current.kind==='item'&&items.every(i=>collected.has(i.id)))bodyFade={time:0,fade:makeFade(...['fully-wrapped-mummy','inner-hollow-case'].map(name=>assembly.model.getObjectByName(name)).filter(Boolean))};changed();refresh();}}
   else if(state==='anticipation'){if(time>=timing.animationDelay){state='push';time=0;}}
   else if(state==='push'){push.elapsed=Math.min(push.releaseTime,push.elapsed+dt*timing.speed);posePush(push.elapsed);if(push.elapsed>=.8&&!push.scrapeStarted){push.scrapeStarted=true;push.stopScrape=sound('scrape',index-5,{duration:Math.max(.05,(push.releaseTime-.8)/timing.speed)});}status('Pushing '+push.e.name+' to the halfway tipping point…');if(push.elapsed>=push.releaseTime){push.stopScrape?.();state='release';time=0;}}
   else if(state==='release'){if(time>=timing.releaseHold)release();}
   else if(state==='fall'){const p=push,recovery=Math.min(1,time/timing.stepBackDuration),weight=recovery*recovery*(3-2*recovery);stepBack(p,weight);falling(Math.min(time,timing.tipDuration+timing.dropDuration));p.fadeLid(1-Math.max(0,Math.min(1,(time-timing.tipDuration-timing.fadeStart*timing.dropDuration)/timing.fadeDuration)));if(time>=Math.max(timing.tipDuration+timing.dropDuration,timing.tipDuration+timing.fadeStart*timing.dropDuration+timing.fadeDuration)){revealDuration=onCoffinOpened(push.e.id)||0;state=revealDuration>0?'reveal-finds':'to-first';time=0;}}
   else if(state==='reveal-finds'){status('Finds are flying clear. Search beside the opened coffin when the scene finishes.');if(time>=revealDuration){state='to-first';time=0;}}
   else if(state==='to-first'){if(time<timing.cameraFadeOut)$('fade').style.opacity=time/timing.cameraFadeOut;else{third=false;actorData.actor.visible=false;$('fade').style.opacity=Math.max(0,1-(time-timing.cameraFadeOut)/timing.cameraFadeIn);}if(time>=timing.cameraFadeOut+timing.cameraFadeIn){returnFromCoffin();}}
   if(third&&push)thirdCamera();if(bodyFade){bodyFade.time+=dt;bodyFade.fade(Math.max(0,1-bodyFade.time/timing.bottomFadeDuration));if(bodyFade.time>=timing.bottomFadeDuration)bodyFade=null,revealDuration=0;}
  }
  const defaultAction=$('action').onclick;function reveal(){if(state==='reveal')startCard({...entry(),kind:'open-lid'});}
  return api;
 }
 return{coffins,timingSpecs,readTiming,visible,create};
});
