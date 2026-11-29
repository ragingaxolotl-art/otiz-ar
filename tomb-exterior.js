(function(root){'use strict';
 root.TombExterior={async create({T,scene,renderer,camera,player,teleport,message,rebuild,onPlaced=()=>{}}){
  const C=root.ExteriorCore,F=root.TombTransport,group=new T.Group();group.name='Carter-era excavation approach';group.position.set(F.anchor.x,F.anchor.y,F.anchor.z);group.rotation.y=Math.PI;scene.add(group);
  const [world,models]=await Promise.all([root.ExteriorWorld.create({THREE:T,scene:group,renderer,entranceFeatures:false}),root.ExteriorContainers.create({THREE:T,scene:new T.Group(),baseUrl:'assets/egypt/exterior/models/',includeContents:false})]);
  let state=F.initial(),exhibits=[],stone=[],assembly=null,packed=null,attached=false,outside=false,lastUI=0;
  const panel=document.createElement('section');panel.id='outside-transport';panel.setAttribute('aria-label','Carry burial assembly outside');panel.innerHTML='<strong id="outside-title">Excavation approach</strong><p id="outside-message">The stair landing now opens onto the excavation approach.</p><button id="outside-place" hidden>Set down in the study clearing</button><button id="outside-guide">Face the study clearing</button><button id="outside-test-inside">Visit burial chamber</button><small id="outside-distance"></small>';document.body.append(panel);
  const $=id=>document.getElementById(id),setState=next=>{state=next;ui();};
  function ui(){const p=player(),distance=Math.hypot(p.x-F.clearing.x,p.z-F.clearing.z);panel.hidden=!attached||(!outside&&state.phase==='inside');$('outside-title').textContent=state.phase==='carrying'?'Take it outside to open':state.placed?'Burial assembly in the study clearing':'Excavation approach';$('outside-message').textContent=state.phase==='carrying'?'Carry the packed assembly up the stairs to the outdoor study clearing.':state.placed?'Open the layers here. The coffin recording, reveal and lid animations continue in this area.':'Walk down the stairs into the tomb, or follow the valley path outside.';$('outside-place').hidden=state.phase!=='carrying';$('outside-place').disabled=!F.atClearing(p.x,p.z);$('outside-distance').textContent='Study clearing · '+Math.round(distance)+' m';$('outside-test-inside').hidden=state.phase!=='inside';}
  function collect(){if(!attached||state.phase!=='inside')return false;setState(F.transition(state,'collect'));for(const e of exhibits.filter(e=>e.def.interaction==='burial-layer'))e.group.visible=false;for(const mesh of stone)mesh.visible=false;packed=exhibits.find(e=>e.def.id==='burial-shrine-207-ai').model.clone(true);packed.traverse(o=>{o.layers.set(3);if(o.isMesh){o.castShadow=false;o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();}});const wrapper=new T.Group();wrapper.layers.set(3);wrapper.add(packed);wrapper.scale.setScalar(.13);wrapper.position.set(.12,-.25,-1.5);wrapper.rotation.y=Math.PI;packed=wrapper;camera.add(packed);rebuild();message('Take it outside to open. Carry the packed burial assembly to the study clearing.');return true;}
  function place(){if(state.phase!=='carrying'||!F.atClearing(player().x,player().z)){message('Take it outside to the marked study clearing before opening.');return false;}const center=F.clearing,y=F.anchor.y+C.groundHeight(0,49),home={x:-3.3765,z:-3.3678};
   for(const [i,id]of['207','237','238','239'].entries()){const e=exhibits.find(e=>e.def.id==='burial-shrine-'+id+'-ai');e.group.position.x=center.x;e.group.position.z=center.z;e.group.position.y+=y+i*.04;e.pickBounds.setFromObject(e.group);}
   const pivot=scene.getObjectByName('aligned-stone-sarcophagus');if(pivot){pivot.position.x=center.x;pivot.position.z=center.z;pivot.position.y+=y+.16;}
   assembly.group.position.x=center.x;assembly.group.position.z=center.z;assembly.group.position.y+=y+.16;assembly.pickBounds.setFromObject(assembly.group);
   if(packed){packed.removeFromParent();packed.traverse(o=>{if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))m.dispose();});packed=null;}setState(F.transition(state,'place',true));exhibits.find(e=>e.def.id==='burial-shrine-207-ai').group.visible=true;for(const mesh of stone)mesh.visible=false;rebuild();teleport({x:center.x,z:center.z-6.3,feet:y},{x:center.x,y:y+1.3,z:center.z});onPlaced();message('Assembly placed outside. Open the outermost shrine to begin.');return true;
  }
  $('outside-place').onclick=place;$('outside-guide').onclick=()=>{const p=player(),goal=state.placed?{x:F.clearing.x,z:F.clearing.z+5}:F.clearing;teleport(null,{x:goal.x,y:F.anchor.y+1,z:goal.z});message(state.phase==='carrying'?'Follow the route up the stairs, then continue to the study clearing.':'The study clearing is ahead.');};
  $('outside-test-inside').onclick=()=>teleport({x:.35,z:-4.35,feet:.6},{x:-3.3765,y:1.3,z:-3.3678});
  function textureStoneFloor(tomb,layers){
   let roomMaterial,stoneMaterial;
   tomb.traverse(mesh=>{if(!mesh.isMesh)return;for(const material of(Array.isArray(mesh.material)?mesh.material:[mesh.material])){if(material.name==='Stone_Brushed_Khaki'&&material.map)roomMaterial=material;if(material.name==='Granite_Brown'&&material.map)stoneMaterial=material;}});
   const material=(roomMaterial||new T.MeshStandardMaterial({color:0xd5c8b0,roughness:1,map:world.textures.limestone})).clone();material.name='Textured burial-chamber floor';material.map=material.map.clone();material.map.wrapS=material.map.wrapT=T.RepeatWrapping;material.map.repeat.set(1.4,2.1);material.map.needsUpdate=true;material.polygonOffset=true;material.polygonOffsetFactor=-1;material.polygonOffsetUnits=-1;
   const floor=new T.Mesh(new T.PlaneGeometry(2.15,3.25),material);floor.name='textured-floor-beneath-sarcophagus';floor.rotation.x=-Math.PI/2;floor.position.set(-3.3765,.012,-3.3678);floor.receiveShadow=true;scene.add(floor);
   if(stoneMaterial){
    scene.updateMatrixWorld(true);const innerMaterial=stoneMaterial.clone();innerMaterial.name='Textured plain stone interior';innerMaterial.map=innerMaterial.map.clone();innerMaterial.map.wrapS=innerMaterial.map.wrapT=T.RepeatWrapping;innerMaterial.map.needsUpdate=true;
    for(const mesh of layers.stoneObjects){if(mesh.name!=='sarcophagus-inner-surfaces')continue;const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,uv=[];const normalMatrix=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
     for(let i=0;i<p.count;i++){const point=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld),normal=new T.Vector3().fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix),axis=Math.abs(normal.y)>Math.max(Math.abs(normal.x),Math.abs(normal.z))?'y':Math.abs(normal.x)>Math.abs(normal.z)?'x':'z';uv.push(axis==='x'?point.z:point.x,axis==='y'?point.z:point.y);}
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.material=innerMaterial;
    }
   }
  }
  return{
   models:models.items,world,group,get state(){return state;},get inspectionGroup(){return packed;},get center(){return state.placed?F.clearing:{x:-3.3765,z:-3.3678};},
   openingGate:{canOpen:()=>F.canOpen(state),canTransport:()=>attached&&state.phase==='inside',transport:collect},
   replaceShrine(e){const i=['207','237','238','239'].findIndex(n=>e.def.id==='burial-shrine-'+n+'-ai');if(i<0)return null;const item=models.items[i],copy=item.group.clone(true);copy.position.set(0,-item.dimensions[1]/2,0);copy.rotation.set(0,0,0);return copy;},
   attach(all,layers,tomb){exhibits=all;stone=layers.stoneObjects;assembly=all.find(e=>e.def.id==='nested-coffins-ai');if(tomb)textureStoneFloor(tomb,layers);attached=true;ui();},
   collect,place,
   isCarrying:()=>state.phase==='carrying',canOpen:()=>F.canOpen(state),
   outside(x,z,feet){const p=F.toExterior(x,z),surface=world.surfaceHeight(p.x,p.z);return z< -21.35||Number.isFinite(feet)&&Number.isFinite(surface)&&feet>=F.anchor.y+surface-.5;},
   inView(x,z,feet){return z< -15.7||this.outside(x,z,feet);},
   floorHeight(x,z,maxY=Infinity){const p=F.toExterior(x,z),surface=world.surfaceHeight(p.x,p.z),y=F.anchor.y+surface;return this.valid(x,z)&&Number.isFinite(y)&&y<=maxY+.04?y:NaN;},
   valid(x,z){const p=F.toExterior(x,z),b=C.site.bounds;return p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ;},
   height(x,z){const p=F.toExterior(x,z);const y=world.surfaceHeight(p.x,p.z);return F.anchor.y+(Number.isFinite(y)?y:C.groundHeight(p.x,p.z));},
   view(isOutside){outside=isOutside;group.visible=isOutside;scene.fog=isOutside?group.fog:null;},
   update(){if(state.phase==='carrying'){for(const e of exhibits.filter(e=>e.def.interaction==='burial-layer'))e.group.visible=false;for(const mesh of stone)mesh.visible=false;}if(performance.now()-lastUI>200){lastUI=performance.now();ui();}},
   nearBurial(x,z){if(!state.placed)return Math.hypot(x+3.3765,z+3.3678)<4.8&&x<1.2;return Math.hypot(x-F.clearing.x,z-F.clearing.z)<7;}
  };
 }};
})(window);
