/* Collection uses the existing tomb/book flow; these copies assemble in the exterior scene. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ChariotAssembly=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const scale=.92/0.7220120280981064; // Carter 122: 92 cm wheel diameter (Griffith Institute TAA i.3.8.17).
 const parts=[
  {id:'chariot-basket',node:'chariot-body',name:'Chariot body',size:2.29339610814158,pos:[5.9,-5.4],yaw:Math.PI/2,hint:'Set the body in place; its basket, axle, shaft and harness stay together.',stage:[0,.9],turn:0},
  {id:'chariot-left-wheel',node:'left-wheel',name:'Left wheel',size:.92,pos:[6.85,-3.3],hint:'Slide the left wheel onto the left end of the axle.',stage:[-2.7,-2],turn:Math.PI/2},
  {id:'chariot-right-wheel',node:'right-wheel',name:'Right wheel',size:.9195512158721884,pos:[6.85,-4.35],hint:'Slide the right wheel onto the right end of the axle.',stage:[2.7,-2],turn:Math.PI/2}
 ];
 const record={id:'chariot-ai',name:'Golden chariot',room:'antechamber',credit:'Teacher-supplied Meshy AI; Field Lab part separation',url:'assets/egypt/models/chariot-ai.source.json',license:'User-supplied model record',licenseUrl:'assets/egypt/models/chariot-ai.source.json',note:'Teacher-supplied golden chariot, separated into three collectible teaching parts: two wheels and one body. Shape, details, joints and assembly order are approximate; size calibrated to the 92 cm wheels recorded for Carter 122, while the supplied AI design is not identified as an exact copy of that chariot.'};
 function definitions(){return parts.map(p=>({...record,...p,name:'Chariot · '+p.name,src:'assets/egypt/models/chariot-ai.glb?v=chariot-three-2',floor:.6,stand:false,placement:{room:'antechamber',confidence:'Accessible teaching arrangement; not an ancient findspot'},artworkCredit:'PixelLab pixel art',note:'Antechamber · '+p.hint+' Collect this part, then fit it at the outdoor chariot workshop. '+record.note}));}
 function canFit(id,collected,fitted){
  return parts.some(p=>p.id===id)&&collected.includes(id)&&!fitted.includes(id)&&
   (id===parts[0].id||fitted.includes(parts[0].id));
 }
 function nextPart(fitted,found=[]){
  return parts.find(p=>canFit(p.id,found,fitted))||parts.find(p=>!fitted.includes(p.id))||null;
 }
 function create({chrome=false,T,scene,camera,height,isCollected,onVisit,onFind,onComplete=()=>{},onFit=()=>{},onStudy=null,onRide=null,rideLocked=()=>false,explainRide=()=>{},message=()=>{},canAct=()=>true}){
  // Inside the front right rope, beside the throwing course and clear of Senet.
  const site={x:17.8,z:-57.4},group=new T.Group(),assembled=new T.Group(),staged=new T.Group(),ghosts=new T.Group();group.name='Outdoor chariot workshop';group.position.set(site.x,height(site.x,site.z)+.06,site.z);scene.add(group);group.add(assembled,staged,ghosts);assembled.position.y=ghosts.position.y=.532074*scale+.04;
  const fitted=[],models=new Map(),staging=new Map(),outlines=new Map(),labels=new Map(),ray=new T.Raycaster();let ready=false,anim=null,announced=false,lastCollected='';
  const panel=document.createElement('section');panel.id='chariot-workshop';panel.hidden=true;panel.setAttribute('aria-label','Chariot workshop');panel.innerHTML='<strong>Build the golden chariot</strong><p id="chariot-progress" role="status"></p><p id="chariot-instruction"></p><div id="chariot-parts"></div><button id="chariot-fit">Fit next part</button><button id="chariot-find">Find next part in the tomb</button><button id="chariot-visit">Visit chariot workshop</button><small>92 cm wheels · scale follows Carter 122 · model details approximate</small>';if(chrome){
   panel.className='chariot-compact';
   panel.querySelector('#chariot-find').remove();
   panel.querySelector('#chariot-visit').remove();
   document.body.append(panel);
  }else document.getElementById('outside-transport').append(panel);
  const $=id=>panel.querySelector('#chariot-'+id),buttons=new Map();
  if(chrome){
   const other=document.createElement('button');
   other.id='chariot-fit-other';other.hidden=true;panel.append(other);
  }
  for(const p of parts){const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>fit(p.id);$('parts').append(b);buttons.set(p.id,b);}
  function label(text,w=1.8){const c=document.createElement('canvas');c.width=768;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#162b27ed';ctx.fillRect(0,0,768,128);ctx.strokeStyle='#d8b363';ctx.lineWidth=5;ctx.strokeRect(3,3,762,122);ctx.fillStyle='#fff1cd';ctx.font='bold 42px system-ui';ctx.textAlign='center';ctx.fillText(text,384,80,730);const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthWrite:false}));sprite.scale.set(w,w/6,1);return sprite;}
  const sign=label('Chariot workshop',2.2);sign.position.set(0,1.7,-2.8);group.add(sign);
  const pad=new T.Mesh(new T.PlaneGeometry(8.5,6.5),new T.MeshStandardMaterial({color:0xc2aa77,roughness:1}));pad.rotation.x=-Math.PI/2;pad.position.y=.012;pad.receiveShadow=true;group.add(pad);
  const ring=new T.Mesh(new T.RingGeometry(1.75,1.8,72),new T.MeshBasicMaterial({color:0xe3c477,side:T.DoubleSide,transparent:true,opacity:.7}));ring.rotation.x=-Math.PI/2;ring.position.y=.025;group.add(ring);
  function atSite(){const pos=camera.position;return Math.hypot(pos.x-site.x,pos.z-site.z)<7;}
  function collected(){return parts.filter(p=>isCollected(p.id)).map(p=>p.id);}
  function awaitingStudy(){
   return !!onStudy&&fitted.length===parts.length&&!isCollected(record.id);
  }
  function finishedModel(){
   const copy=new T.Group();
   for(const part of parts)copy.add(models.get(part.id).clone(true));
   return copy;
  }
  function study(){
   if(awaitingStudy()&&atSite()&&canAct())onStudy(record,finishedModel());
  }
  // The study and the book always use the unhitched source. Only the
  // outdoor display moves, after the player has recorded the complete cart.
  let rig=null,preparing=false,elapsed=0,rolling=false,audiblePass=false,lastUI='';
  function prepareHorse(){
   if(rig||preparing||typeof window==="undefined"||!window.TombHorse)return;
   // A cached room can still have the synchronous horse factory.
   if(!window.TombHorse.prepare){rig=window.TombHorse.create(T);return;}
   preparing=true;
   window.TombHorse.prepare(T).then(model=>{
    rig=model;
    preparing=false;
   });
  }
  const replay=document.createElement('button'),ride=document.createElement('button');
  function mount(mode){
   if(!onRide||!rig?.horse.parent||rolling||!atSite()||!canAct()||!isCollected(record.id))return false;
   if(rideLocked()){explainRide();return false;}
   return onRide(assembled,rig,()=>{
    group.add(assembled,rig.horse);
    movePass(0);
   },mode);
  }
  if(onRide){
   ride.hidden=true;ride.id='chariot-mount';ride.textContent='Ride chariot';
   ride.onclick=()=>mount();panel.append(ride);
  }
  if(typeof window!=='undefined'&&window.TombHorse){
   replay.hidden=true;
   replay.id='chariot-replay';replay.textContent='Replay horse and chariot';
   replay.onclick=()=>{if(rig&&canAct()&&atSite()&&!rolling){startPass();}};
   panel.append(replay);
  }
  function startPass(){
   if(!rig.horse.parent){
    group.add(rig.horse);
    sign.visible=ring.visible=false;
    pad.rotation.z=Math.PI/2;
   }
   // Watch from the side of the rotated pad on both the first pass and replay.
   // The right course runs toward -Z. The horse and cart both face local -Z.
   const x=site.x+5.4;
   if(!chrome)onVisit({x,z:site.z,feet:height(x,site.z)},{x:site.x,y:group.position.y+1,z:site.z},'chariot');
   message('Watch the wheels turn as the horse pulls the chariot.');
   elapsed=0;rolling=true;movePass(0);
  }
  function movePass(dt){
   elapsed+=dt;
   const t=Math.max(0,Math.min(1,(elapsed-.4)/3.3));
   // Ease at each end with a steady four-beat walk between them.
   const ramp=.19,edge=Math.min(t,1-t);
   const amount=Math.min(1,edge/ramp);
   const p=(edge<ramp?edge*edge/(2*ramp):edge-ramp/2)/(1-ramp);
   const metres=3.08*(t<.5?p:1-p);
   assembled.rotation.y=rig.horse.rotation.y=0;
   assembled.position.set(0,.532074*scale+.023,3.44-metres);
   rig.horse.position.set(0,.015,assembled.position.z-2.06);
   rig.pose(metres,amount);
   for(const id of ['chariot-left-wheel','chariot-right-wheel'])staging.get(id).rotation.x=-metres/.46;
   rolling=t<1;
  }
  function compact(){
   const foundIds=collected(),near=atSite(),next=nextPart(fitted,foundIds),complete=isCollected(record.id);
   const available=next&&isCollected(next.id),found=foundIds.join();
   const locked=complete&&rideLocked();
   const key=[near,fitted.length,found,complete,locked,!!anim,rolling,!!rig,ready,canAct()].join('/');
   if(lastUI===key)return;
   lastUI=key;
   $('fit').hidden=!near||complete||(!available&&!awaitingStudy());
   $('fit').disabled=!ready||!!anim||!near||!canAct()||complete||(!available&&!awaitingStudy());
   const other=parts.find(p=>p!==next&&canFit(p.id,foundIds,fitted));
   $('fit').textContent=next?'Fit '+next.name.toLowerCase()+(other?'':' · '+(fitted.length+1)+'/3'):'Examine chariot';
   const alternate=$('fit-other');
   alternate.hidden=!other||$('fit').hidden;
   alternate.disabled=$('fit').disabled;
   if(other){
    alternate.textContent='Fit '+other.name.toLowerCase();
    alternate.onclick=()=>fit(other.id);
   }
   replay.hidden=!near||!complete||rolling||!rig;
   ride.hidden=replay.hidden||!rig?.horse.parent;
   ride.textContent=locked?'Why is the ride locked?':'Ride chariot';
  }
  function ui(){if(chrome){compact();return;}const found=collected(),next=nextPart(fitted,found),near=atSite();$('progress').textContent=found.length+' / '+parts.length+' parts collected · '+fitted.length+' / '+parts.length+' fitted';$('instruction').textContent=!ready?'Preparing the chariot…':awaitingStudy()?'Examine the finished chariot and collect it in your Pixel book.':!next?'Chariot complete! Walk around it to inspect your work.':anim?'Fitting '+anim.part.name+'…':!found.includes(next.id)?'Find the '+next.name.toLowerCase()+' in the antechamber.':!near?'Your '+next.name.toLowerCase()+' is waiting outside. Visit the workshop to fit it.':next.hint+' Click its waiting model or choose Fit '+next.name.toLowerCase()+'.';$('fit').textContent=awaitingStudy()?'Examine chariot':next?'Fit '+next.name.toLowerCase():'Chariot complete';$('fit').disabled=!ready||!!anim||!near||(!awaitingStudy()&&(!next||!found.includes(next.id)))||!canAct();$('find').hidden=!next||found.includes(next.id);$('visit').hidden=near;for(const p of parts){const b=buttons.get(p.id),done=fitted.includes(p.id),has=found.includes(p.id);b.textContent=(done?'✓ ':has?'Ready · ':'Find · ')+p.name;b.disabled=!ready||!!anim||!near||!canFit(p.id,found,fitted)||!canAct();b.setAttribute('aria-pressed',String(done));}}
  function visit(){if(chrome||!canAct())return;onVisit({x:site.x,z:site.z+4.7,feet:height(site.x,site.z+4.7)},{x:site.x,y:group.position.y+1,z:site.z},'chariot');}
  if(!chrome){$('visit').onclick=visit;$('find').onclick=()=>{if(canAct()){const p=nextPart(fitted,collected());if(p)onFind(p.id);}};}
  $('fit').onclick=()=>{const p=nextPart(fitted,collected());if(p)fit(p.id);else study();};
  function fit(id){if(!ready||anim||!canAct())return false;if(!atSite()){message('Visit the outdoor chariot workshop to fit your parts.');return false;}if(!canFit(id,collected(),fitted)){const p=nextPart(fitted,collected());message(p?'Fit the '+p.name.toLowerCase()+' first.':'Your chariot is already complete.');return false;}prepareHorse();const part=parts.find(p=>p.id===id),mesh=staging.get(id);group.attach(mesh);anim={part,mesh,time:0,from:mesh.position.clone(),rotation:mesh.quaternion.clone(),target:models.get(id).position.clone().multiplyScalar(scale).add(assembled.position)};ui();return true;}
  function attach(source){for(const p of parts){const node=source.getObjectByName(p.node);if(!node)throw Error('Missing chariot part '+p.node);models.set(p.id,node);const mesh=node.clone(true);mesh.position.set(p.stage[0],0,p.stage[1]);mesh.rotation.z=p.turn;mesh.scale.setScalar(scale);mesh.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(mesh);mesh.position.y=.06-bounds.min.y;mesh.visible=false;staged.add(mesh);staging.set(p.id,mesh);const tag=label(p.name,1.55);tag.position.set(p.stage[0],.2,p.stage[1]+.65);tag.visible=false;group.add(tag);labels.set(p.id,tag);const outline=node.clone(true);outline.position.multiplyScalar(scale);outline.scale.setScalar(scale);outline.traverse(o=>{if(o.isMesh){o.material=new T.MeshBasicMaterial({color:0xffe5a2,wireframe:true,transparent:true,opacity:.055,depthWrite:false});o.castShadow=false;}});outline.visible=false;ghosts.add(outline);outlines.set(p.id,outline);}ready=true;ui();}
  function restore(ids){
   const found=collected();
   announced=found.length>0;
   for(const id of ids){
    if(!canFit(id,found,fitted))continue;
    const mesh=staging.get(id);
    assembled.add(mesh);
    mesh.position.copy(models.get(id).position).multiplyScalar(scale);
    mesh.quaternion.identity();
    mesh.visible=true;
    fitted.push(id);
   }
   ui();
  }
  function target(point=null){if(!ready||!group.visible||anim||!atSite()||!canAct())return null;ray.setFromCamera(point||new T.Vector2(),camera);ray.far=6;
   if(onRide&&isCollected(record.id)&&rig?.horse.parent&&!rolling){
    // A generous volume around the basket avoids raycasting every spoke.
    const center=assembled.getWorldPosition(new T.Vector3());center.z+=.4;
    if(ray.ray.intersectsSphere(new T.Sphere(center,1.15)))return{label:record.name,verb:rideLocked()?'Check ride':'Ride',action:mount};
   }
   if(awaitingStudy()&&(ray.intersectObject(assembled,true).length||ray.intersectObject(sign,true).length)){
    return {label:record.name,verb:'Inspect',action:study};
   }
   const found=collected();
   for(const p of parts){
    if(!canFit(p.id,found,fitted))continue;
    const mesh=staging.get(p.id);
    if(mesh.visible&&ray.intersectObject(mesh,true).length)
     return {label:'Fit '+p.name,verb:'Fit',action:()=>fit(p.id)};
   }
   if(sign.visible&&ray.intersectObject(sign,true).length)return {label:'Chariot workshop',verb:'Build',action:()=>{
    ui();
    const next=nextPart(fitted,found);
    if(parts.filter(p=>canFit(p.id,found,fitted)).length>1)message('Choose either wheel to fit first.');
    else if(next&&isCollected(next.id))fit(next.id);
    else if(next)message('Find the '+next.name.toLowerCase()+' in the tomb.');
    else message('Your chariot is complete.');
   }};
   return null;
  }
  function pausePass(){
   if(!audiblePass)return;
   audiblePass=false;
   globalThis.TombEffects?.gallop(0);
  }
  function update(dt,{outside,paused=false}){group.visible=outside;
   const active=outside&&!paused&&canAct();
   panel.hidden=chrome?(!active||!atSite()):!outside;
   // The classic Mac workshop records the completed cart directly in onComplete.
   // The study version waits until the player saves the assembled cart.
   const finished=fitted.length===parts.length&&!awaitingStudy();
   // Finish a pass that is still visible in the distance. Approaching
   // the workshop starts the next one only for a newly attached horse.
   const nearby=active&&atSite()&&finished;
   if(active&&finished&&rolling)movePass(dt);
   else if(nearby){
    if(!rig)prepareHorse();
    else if(!rig.horse.parent)startPass();
   }
   if(nearby&&rolling&&elapsed>.4&&elapsed<3.7){
    audiblePass=true;
    globalThis.TombEffects?.gallop(2.1);
   }else pausePass();
   if(!chrome)replay.hidden=!active||!atSite()||!finished||rolling||!rig;
   document.body?.classList.toggle('at-chariot-workshop',outside&&atSite());const found=collected(),key=found.join('|');if(key!==lastCollected){lastCollected=key;for(const p of parts)staging.get(p.id)&&(staging.get(p.id).visible=found.includes(p.id)&&!fitted.includes(p.id));if(found.length&&!announced){announced=true;message('Chariot parts wait at the workshop outside. Collect all three and fit them together.');}}for(const p of parts){const tag=labels.get(p.id);if(tag)tag.visible=isCollected(p.id)&&!fitted.includes(p.id)&&anim?.part.id!==p.id;const outline=outlines.get(p.id);if(outline)outline.visible=!anim&&canFit(p.id,found,fitted);}
   if(anim&&!paused){anim.time+=dt;const t=Math.min(1,anim.time/1.25),e=t*t*(3-2*t);anim.mesh.position.lerpVectors(anim.from,anim.target,e);anim.mesh.position.y+=Math.sin(t*Math.PI)*.7;anim.mesh.quaternion.slerpQuaternions(anim.rotation,new T.Quaternion(),e);if(t===1){const p=anim.part;assembled.attach(anim.mesh);fitted.push(p.id);onFit();globalThis.TombEffects?.cue(p===parts[0]?'wood':'snap');outlines.get(p.id).visible=false;anim=null;if(fitted.length===parts.length){
     // Let the last frame of the wheel animation render before moving the canvas.
     if(onStudy){
      $('parts').before($('fit'));
      queueMicrotask(study);
     }
     else{
      onComplete(record,finishedModel());
      message('Chariot assembled! Your complete chariot is now in the pixel book.');
     }
    }else if(p===parts[0])message('Body fitted. Either wheel can go on first.');
    else message(p.name+' fitted. '+(nextPart(fitted,found)?.hint||''));}}
   if(!paused)ui();
  }
  return{attach,restore,finishedModel,update,target,visit,fit,mount,pausePass,get passing(){return rolling;},get rideReady(){return !!rig?.horse.parent&&!rolling&&isCollected(record.id);},get fitted(){return fitted.slice();},get group(){return group;}};
 }
 return{parts,record,scale,definitions,nextPart,canFit,create};
});
