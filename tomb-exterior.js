(function(root){'use strict';
 root.TombExterior={async create({T,scene,interior,renderer,prepare=async()=>{},player,teleport,message,rebuild,deferModels=false,loadShrine,onPlaced=()=>{}}){
  const C=root.ExteriorCore,F=root.TombTransport,group=new T.Group();group.name='Carter-era excavation approach';group.position.set(F.anchor.x,F.anchor.y,F.anchor.z);group.rotation.y=Math.PI;
  // The student build requests the fitted, opening shrines only in the clearing.
  let models,shrines;
  function loadShrines(){
   return shrines??=root.ExteriorContainers.create({THREE:T,scene:new T.Group(),baseUrl:'assets/egypt/exterior/models/',includeContents:false,loadShrine})
    .then(result=>models=result).catch(error=>{shrines=null;throw error;});
  }
  if(!deferModels)await loadShrines();
  const outdoors=new T.Group();outdoors.name='Valley and outdoor activities';
  outdoors.add(group);
  let world=null,loading=null;
  function loadWorld(){
   if(!loading)loading=(async()=>{
    const terrain=await root.ExteriorWorld.create({THREE:T,scene:group,renderer,entranceFeatures:false});
    await prepare(group);
    world=terrain;
    return world;
   })().catch(error=>{
    group.clear();
    loading=null;
    throw error;
   });
   return loading;
  }
  let state=F.initial(),exhibits=[],stone=[],assembly=null,packed=null,attached=false,outside=false,lastUI=0;
  const panel=document.createElement('section');
  panel.id='outside-transport';
  panel.hidden=true;
  panel.setAttribute('aria-label','Outdoor activities');
  panel.innerHTML='<div id="outside-study" hidden><strong id="outside-title"></strong><p id="outside-message"></p><button id="outside-place" hidden>Set down in the study clearing</button><button id="outside-guide">Face the study clearing</button><small id="outside-distance"></small></div>';
  document.body.append(panel);
  const $=id=>document.getElementById(id),setState=next=>{state=next;ui();};
  function ui(){
   panel.hidden=!F.panelVisible(state,outside,attached||deferModels);
   const carrying=state.phase==='carrying';
   $('outside-study').hidden=!carrying&&(deferModels||!state.placed);
   if(panel.hidden||$('outside-study').hidden)return;
   const p=player(),goal=state.placed&&!assembly.deferred?assembly.group.position:F.clearing,distance=Math.hypot(p.x-goal.x,p.z-goal.z);
   $('outside-title').textContent=carrying?'Take it outside to open':'Burial assembly in the study clearing';
   $('outside-message').textContent=carrying?'Carry the packed assembly up the stairs to the outdoor study clearing.':'Study all four shrines together. For the stone case and each coffin, choose Study, then Open and collect.';
   $('outside-place').hidden=!carrying;
   $('outside-place').disabled=!F.atClearing(p.x,p.z);
   $('outside-distance').textContent='Study clearing · '+Math.round(distance)+' m';
  }
  function collect(){if(!attached||state.phase!=='inside')return false;state=F.transition(state,'collect');for(const e of exhibits.filter(e=>e.def.interaction==='burial-layer'))e.group.visible=false;for(const mesh of stone)mesh.visible=false;return placeOutside();}
  function place(){if(state.phase!=='carrying'||!F.atClearing(player().x,player().z)){message('Move the packed burial assembly outside before opening.');return false;}return placeOutside();}
  function placeStone(room){
   const pivot=room.getObjectByName('aligned-stone-sarcophagus');
   const center=F.clearing,y=F.anchor.y+C.groundHeight(0,49);
   if(interior&&pivot){
    outdoors.add(pivot);
    for(const object of stone)if(object.userData.stoneLid||object.parent===room)outdoors.add(object);
   }
   if(pivot){
    pivot.updateWorldMatrix(true,true);const before=pivot.getWorldPosition(new T.Vector3()),bottom=new T.Box3().setFromObject(pivot).min.y;
    pivot.position.x=center.x;pivot.position.z=center.z;pivot.position.y+=y+.16-bottom;pivot.updateWorldMatrix(true,true);const delta=pivot.getWorldPosition(new T.Vector3()).sub(before);
    // The separate lid lives outside the stone pivot. Transport it with the
    // case, retaining their relative fit and avoiding a lid left in the tomb.
    for(const object of stone){let inside=false;for(let p=object;p;p=p.parent)if(p===pivot)inside=true;if(inside)continue;const target=object.getWorldPosition(new T.Vector3()).add(delta);object.position.copy(object.parent?object.parent.worldToLocal(target):target);}
   }
  }
  function attachStone(layers,room){
   stone=layers.stoneObjects;
   const granite=stone.flatMap(mesh=>[mesh.material].flat()).find(m=>m.name==='Granite_Brown');
   if(granite?.map)textureInnerStone(layers,granite);
   placeStone(room);
   rebuild();
  }
  function placeLayer(e,offset){
   if(e.group.parent===outdoors)return;
   const center=F.clearing,y=F.anchor.y+C.groundHeight(0,49);
   e.group.position.set(center.x,e.group.position.y+y+offset,center.z);
   if(interior)outdoors.add(e.group);
   e.pickBounds.setFromObject(e.group);
  }
  function placeContents(){
   if(assembly.deferred&&!F.canOpen(state))throw Error('Bring the outer shrine outside first');
   for(const [i,id]of ['237','238','239'].entries()){
    placeLayer(exhibits.find(e=>e.def.id==='burial-shrine-'+id+'-ai'),(i+1)*.04);
   }
   placeLayer(assembly,.16);
  }
  function placedCenter(){return assembly.deferred?F.clearing:assembly.group.position;}
  function placeOutside(){const center=F.clearing,y=F.anchor.y+C.groundHeight(0,49);
   placeLayer(exhibits.find(e=>e.def.id==='burial-shrine-207-ai'),0);
   if(!assembly.deferred){placeContents();placeStone(interior||scene);}
   setState(F.transition(state,'place',true));
   exhibits.find(e=>e.def.id==='burial-shrine-207-ai').group.visible=true;
   for(const mesh of stone)mesh.visible=false;
   // Deferred transport replaces the shell immediately. attachStone rebuilds
   // the collision world once, with the final positions and geometry.
   if(!assembly.deferred)rebuild();
   teleport({x:center.x,z:center.z-6.3,feet:y},{x:center.x,y:y+1.3,z:center.z});
   onPlaced();
   if(!deferModels)message('The packed burial assembly has been moved outside to the study clearing. Interact with the outermost shrine to open all four.');
   return true;
  }
  $('outside-place').onclick=place;$('outside-guide').onclick=()=>{const goal=state.placed&&!assembly.deferred?assembly.group.position:F.clearing;teleport(null,{x:goal.x,y:F.anchor.y+1,z:goal.z});message(state.phase==='carrying'?'Follow the route up the stairs, then continue to the study clearing.':'The study clearing is ahead.');};
  function textureStoneFloor(tomb,layers,room){
   let roomMaterial,stoneMaterial;
   tomb.traverse(mesh=>{if(!mesh.isMesh)return;for(const material of(Array.isArray(mesh.material)?mesh.material:[mesh.material])){if(material.name==='Stone_Brushed_Khaki'&&material.map)roomMaterial=material;if(material.name==='Granite_Brown'&&material.map)stoneMaterial=material;}});
   const material=(roomMaterial||new T.MeshStandardMaterial({color:0xd5c8b0,roughness:1,map:stoneMaterial?.map})).clone();material.name='Textured burial-chamber floor';if(material.map){material.map=material.map.clone();material.map.wrapS=material.map.wrapT=T.RepeatWrapping;material.map.repeat.set(1.4,2.1);material.map.needsUpdate=true;}material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-1;
   const floor=new T.Mesh(new T.PlaneGeometry(2.15,3.25),material);floor.name='textured-floor-beneath-sarcophagus';floor.rotation.x=-Math.PI/2;floor.position.set(-3.3765,.012,-3.3678);floor.receiveShadow=true;(room||interior||scene).add(floor);
   if(stoneMaterial)textureInnerStone(layers,stoneMaterial);
  }
  function textureInnerStone(layers,stoneMaterial){
    scene.updateMatrixWorld(true);const innerMaterial=stoneMaterial.clone();innerMaterial.name='Textured plain stone interior';innerMaterial.map=innerMaterial.map.clone();innerMaterial.map.wrapS=innerMaterial.map.wrapT=T.RepeatWrapping;innerMaterial.map.needsUpdate=true;
    for(const mesh of layers.stoneObjects){if(mesh.name!=='sarcophagus-inner-surfaces')continue;const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,uv=[];const normalMatrix=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
     for(let i=0;i<p.count;i++){const point=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld),normal=new T.Vector3().fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix),axis=Math.abs(normal.y)>Math.max(Math.abs(normal.x),Math.abs(normal.z))?'y':Math.abs(normal.x)>Math.abs(normal.z)?'x':'z';uv.push(axis==='x'?point.z:point.x,axis==='y'?point.z:point.y);}
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.material=innerMaterial;
    }
  }
  return{
   attachStone,placeContents,
   get models(){return models?.items;},loadShrines,loadWorld,get world(){return world;},outdoors,group,get state(){return state;},get inspectionGroup(){return packed;},get center(){const p=state.placed?placedCenter():{x:-3.3765,z:-3.3678};return {x:p.x,z:p.z};},
   openingGate:{canOpen:()=>F.canOpen(state),canTransport:()=>attached&&state.phase==='inside',transport:collect},
   replaceShrine(e){const i=['207','237','238','239'].findIndex(n=>e.def.id==='burial-shrine-'+n+'-ai');if(i<0||!models)return null;const item=models.items[i],copy=item.group.clone(true);copy.position.set(0,-item.dimensions[1]/2,0);copy.rotation.set(0,0,0);return copy;},
   attach(all,layers,tomb,room){exhibits=all;stone=layers.stoneObjects;assembly=all.find(e=>e.def.id==='nested-coffins-ai');if(tomb)textureStoneFloor(tomb,layers,room);attached=true;ui();},
   collect,place,
   isCarrying:()=>state.phase==='carrying',canOpen:()=>F.canOpen(state),
   outside(x,z,feet){if(!world)return false;const p=F.toExterior(x,z),surface=world.surfaceHeight(p.x,p.z);return z< -21.35||Number.isFinite(feet)&&Number.isFinite(surface)&&feet>=F.anchor.y+surface-.5;},
   inView(x,z,feet){return !!world&&(z< -15.68||this.outside(x,z,feet));},
   floorHeight(x,z,maxY=Infinity){if(!world)return NaN;const p=F.toExterior(x,z),surface=world.surfaceHeight(p.x,p.z),y=F.anchor.y+surface;return this.valid(x,z)&&Number.isFinite(y)&&y<=maxY+.04?y:NaN;},
   valid(x,z){const p=F.toExterior(x,z),b=C.site.bounds;return p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ;},
   height(x,z){const p=F.toExterior(x,z);const y=world?.surfaceHeight(p.x,p.z);return F.anchor.y+(Number.isFinite(y)?y:C.groundHeight(p.x,p.z));},
   view(isOutside){
    if(outside===isOutside||!world)return;
    outside=isOutside;
    // Detach the inactive area so it skips matrix updates as well as drawing.
    // Its meshes and collision data remain available for return trips.
    if(outside){interior?.removeFromParent();scene.add(outdoors);}
    else{outdoors.removeFromParent();if(interior)scene.add(interior);}
    scene.fog=outside?group.fog:null;
    ui();
   },
   update(){if(state.phase==='carrying'){for(const e of exhibits.filter(e=>e.def.interaction==='burial-layer'))e.group.visible=false;for(const mesh of stone)mesh.visible=false;}if(outside&&performance.now()-lastUI>200){lastUI=performance.now();ui();}},
   nearBurial(x,z){if(!state.placed)return Math.hypot(x+3.3765,z+3.3678)<4.8&&x<1.2;const p=placedCenter();return Math.hypot(x-p.x,z-p.z)<7;}
  };
 }};
})(window);
