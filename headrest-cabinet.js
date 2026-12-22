/* Cabinet 403 and its four headrests. Shared by the game and collection viewer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.HeadrestCabinet=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const rootWindow=typeof window==='object'?window:{};
 const items=[
  {id:'headrest-blue',carter:'403a',name:'Carter 403a · Turquoise glass headrest',file:'403a-turquoise-glass-headrest.glb'},
  {id:'headrest-azure',carter:'403b',name:'Carter 403b · Dark-blue faience headrest',file:'403b-dark-blue-faience-headrest.glb'},
  {id:'headrest-ai',carter:'403c',name:'Carter 403c · Ivory headrest with Shu and lions',file:'403c-ivory-headrest-shu-and-lions.glb'},
  {id:'headrest-folding',carter:'403d',name:'Carter 403d · Folding ivory headrest with Bes faces',file:'403d-folding-ivory-headrest.glb'}
 ];
 function transition(state,action,id,allowedItems=items){
  if(action==='close')return{open:false,selected:'box'};
  if(action==='open')return{open:true,selected:'box'};
  if(action==='select'&&state.open&&(id==='box'||allowedItems.some(item=>item.id===id)))return{open:true,selected:id};
  return state;
 }
 function create({THREE:T,loader=new T.GLTFLoader(),baseUrl='assets/egypt/models/',onChange=()=>{},onStatus=()=>{},contents=items,boxFile='403-headrest-cabinet.glb',boxId='headrest-cabinet',boxName='Carter 403 · Headrest cabinet',lidNode='lid-hinge',lidMotion='hinge'}){
  const items=contents;
  const liftFromTray=boxId==='headrest-cabinet'&&loader.isCabinetItem?.('headrest-blue');
  const liftOrder=[0,2,3,1]; // Let the front pair clear the tray first.
  const root=new T.Group(),boxHolder=new T.Group(),floating=new T.Group(),mainHolder=new T.Group();root.name=boxName+' collection';root.add(boxHolder,floating,mainHolder);boxHolder.userData.cabinetItem='box';
  const collected=new Set(),entries=new Map(),requests=new Map(),ray=new T.Raycaster();ray.layers.enableAll();
  let state={open:false,selected:'box'},lidHome=null,hinge=null,loaded=false,lastTime=0,revealAt=0,main=null,disposed=false;
  const boxDetail={def:{id:boxId},group:boxHolder};
  function changed(){onChange({...state,ready:loaded,items:items.map(i=>({...i,ready:entries.has(i.id)}))});}
  function load(file,id){
   if(!requests.has(file)){
    const url=baseUrl+file;
    // Let the Chromebook loader resolve its floating preview first. Expanding
    // a .parts.json here would fetch and parse the entire desktop source.
    const task=loader.isCabinetItem?.(id)||!rootWindow.ArtifactModelLoader
     ?loader.loadAsync(url):rootWindow.ArtifactModelLoader.load(loader,url);
    requests.set(file,task.catch(e=>{requests.delete(file);throw e;}));
   }
   return requests.get(file);
  }
  function normalize(source,length){const holder=new T.Group(),model=source.clone(true);model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model,true),dims=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());model.position.sub(center);holder.add(model);holder.scale.setScalar(length/Math.max(dims.x,dims.y,dims.z));holder.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return holder;}
  function showMain(id){mainHolder.visible=true;mainHolder.clear();main=null;if(id==='box')return;const entry=entries.get(id);if(!entry)return;const group=normalize(entry.source,.58);mainHolder.add(group);mainHolder.position.set(.1,.50,.35);mainHolder.rotation.set(0,0,0);mainHolder.scale.setScalar(1);mainHolder.userData.cabinetItem=id;main={def:entry.def,group:mainHolder};}
  async function loadContents(){await Promise.all(items.map(async(def,index)=>{if(entries.has(def.id))return;try{const gltf=await load(def.file,def.id);if(disposed||entries.has(def.id))return;const group=normalize(gltf.scene,.245);group.userData.cabinetItem=def.id;group.visible=false;floating.add(group);const ring=new T.Mesh(new T.RingGeometry(.115,.125,40),new T.MeshBasicMaterial({color:0xe8c77e,side:T.DoubleSide,transparent:true,opacity:.7}));ring.rotation.x=-Math.PI/2;ring.position.y=-.095;group.add(ring);entries.set(def.id,{def,source:gltf.scene,group,index,readyAt:lastTime,progress:0,scale:group.scale.x,ring});changed();}catch(e){onStatus(def.name+' could not load. Select the box to retry.');console.error(e);}}));}
  async function init(){if(loaded)return root;onStatus('Loading '+boxName+'…');const gltf=await load(boxFile);if(disposed)return root;boxHolder.add(gltf.scene);hinge=gltf.scene.getObjectByName(lidNode);if(!hinge)throw Error('Cabinet hinge is missing');hinge.rotation.x=0;lidHome=hinge.position.clone();loaded=true;onStatus('Select the box to reveal its contents.');changed();return root;}
  function open(){if(!loaded)return false;const wasOpen=state.open;state=transition(state,'open');if(!wasOpen)revealAt=lastTime+(liftFromTray?1100:1250);showMain('box');loadContents();changed();return true;}
  function select(id){if(id==='box')return open();if(!state.open||!entries.has(id)||collected.has(id))return false;state=transition(state,'select',id,items);showMain(id);onStatus(items.find(i=>i.id===id).name+' · drag to turn and scroll to zoom.');changed();return true;}
  function close(){state=transition(state,'close');showMain('box');changed();}
  function visible(object){for(let o=object;o;o=o.parent)if(!o.visible)return false;return true;}
  function hit(point,camera){root.updateWorldMatrix(true,true);ray.setFromCamera(point,camera);for(const h of ray.intersectObject(root,true)){if(!visible(h.object))continue;for(let o=h.object;o&&o!==root;o=o.parent)if(o.userData.cabinetItem)return o.userData.cabinetItem;}return null;}
  // Use the full outline so a click through the open centre of a headrest
  // still selects it. Only the floating copies participate in this test.
  const bounds=new T.Box3(),contact=new T.Vector3();
  function floatingHit(point,camera){
   root.updateWorldMatrix(true,true);
   ray.setFromCamera(point,camera);
   let nearest=Infinity,selected=null;
   for(const [id,entry] of entries){
    if(!entry.group.visible||collected.has(id))continue;
    bounds.setFromObject(entry.group);
    if(!ray.ray.intersectBox(bounds,contact))continue;
    const distance=contact.distanceToSquared(ray.ray.origin);
    if(distance<nearest){nearest=distance;selected=id;}
   }
   return selected;
  }
  function update(time,dt){lastTime=time;const ease=1-Math.exp(-Math.min(.1,dt)*8);if(hinge){if(lidMotion==='lift'){hinge.position.lerp(lidHome.clone().add(new T.Vector3(state.open?.32:0,state.open?.28:0,0)),ease);}else hinge.rotation.x+=((state.open?-105*Math.PI/180:0)-hinge.rotation.x)*ease;}
   const inspecting=state.selected!=='box',boxScale=inspecting?.58:1;boxHolder.scale.lerp(new T.Vector3(boxScale,boxScale,boxScale),ease);boxHolder.position.lerp(new T.Vector3(inspecting?-.36:0,0,inspecting?-.12:0),ease);
   for(const e of entries.values()){
    const offset=liftFromTray?liftOrder[e.index]*245:e.index*140;
    const t=state.open?Math.max(0,Math.min(1,(time-Math.max(revealAt+offset,e.readyAt))/(liftFromTray?1120:700))):0;
    const desired=t*t*(3-2*t);
    e.progress+=(desired-e.progress)*ease;
    e.group.visible=!collected.has(e.def.id)&&e.progress>.005;
    const p=e.progress,x=(e.index-(items.length-1)/2)*.31,bob=p>.99?Math.sin(time*.0018+e.index)*.012:0;
    if(liftFromTray){
     // Carter 403's tray spans y=.46 to its rim at .663. Each miniature
     // clears the rim before spreading out to its usual selection point.
     const startX=e.index<2?-.084:.084,startZ=e.index===0||e.index===3?.065:-.065;
     const u=Math.max(0,(p-.4)/.6),spread=u*u*(3-2*u);
     const y=.535+.315*(1-Math.pow(1-p,3));
     e.group.position.set(startX+(x-startX)*spread,y+bob,startZ+(.1-startZ)*spread);
     e.group.scale.setScalar(e.scale*(.46+.54*spread));
     e.ring.visible=spread>.95;
    }else{
     e.group.position.set(x,.43+.42*p+bob,.10);
     e.group.scale.setScalar(e.scale*Math.max(.001,p));
    }
    e.ring.material.color.set(e.def.id===state.selected?0xffffff:0xe8c77e);
   }
   // Loaded copies inherit the inspection pass when the cabinet is carried.
   root.traverse(o=>o.layers.mask=root.layers.mask);
  }
  function rotate(dx,dy){if(main){mainHolder.rotation.y+=dx;mainHolder.rotation.x+=dy;return true;}return false;}
  function zoom(delta){if(!main)return false;mainHolder.scale.setScalar(Math.max(.4,Math.min(2.2,mainHolder.scale.x*Math.exp(-delta*.001))));return true;}
  function dispose(){disposed=true;root.removeFromParent();requests.clear();entries.clear();}
  return{root,init,open,select,close,hit,floatingHit,update,
   async savedItems(ids){
    if(!items.some(item=>ids.has(item.id)))return [];
    await loadContents();
    return items.filter(item=>ids.has(item.id)).map(def=>{
     const entry=entries.get(def.id);
     if(!entry)throw Error('Missing cabinet item '+def.id);
     return {def,model:normalize(entry.source,.58)};
    });
   },
   // A failed opening also closes the lid and returns the tray to its
   // original position. Let those transitions finish before pausing.
   get resting(){
    if(!loaded||state.open||Math.abs(hinge.rotation.x)>1e-6||hinge.position.distanceToSquared(lidHome)>1e-12)return false;
    if(Math.abs(boxHolder.scale.x-1)>1e-6||boxHolder.position.lengthSq()>1e-12)return false;
    for(const entry of entries.values())if(entry.progress>1e-6)return false;
    return true;
   },
   get revealed(){return state.open&&items.every(item=>entries.get(item.id)?.progress>=.99);},
   collect(id){if(!entries.has(id)||collected.has(id))return false;collected.add(id);entries.get(id).group.visible=false;state={...state,selected:'box'};showMain('box');changed();return true;},sourceBox(){const copy=boxHolder.clone(true);copy.position.set(0,0,0);copy.scale.setScalar(1);const lid=copy.getObjectByName(lidNode);if(lid){lid.position.copy(lidHome);lid.rotation.x=0;}return copy;},get empty(){return items.every(i=>collected.has(i.id));},rotate,zoom,dispose,inspectTarget:()=>main||boxDetail,get state(){return{...state}},get ready(){return loaded},get selectedName(){return state.selected==='box'?boxName:items.find(i=>i.id===state.selected)?.name;},get items(){return items.map(i=>({...i,ready:entries.has(i.id),collected:collected.has(i.id)}));}};
 }
 return{items,transition,create};
});
