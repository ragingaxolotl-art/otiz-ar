/* The same portrait, idle animation and bone mounts serve the book and the
   dressing scene. This script is included only by the guided Tomb books. */
window.RoyalPortrait=(()=>{
 'use strict';
 let active;
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
 const titles={
  'diadem-ai':'Royal diadem','scarab-pectoral':'Winged scarab',
  'pectoral-ai':'Scarab pectoral','scarab-bracelet':'Scarab bracelet','scarab-ring-ai':'Scarab ring'
 };
 function backdrop(event){
  const stage=document.createElement('section');
  stage.id='ceremony';
  stage.setAttribute('aria-label','Putting on royal jewelry');
  stage.innerHTML=`<div class="royal-arch" aria-hidden="true"><i></i></div>
   <div class="royal-floor" aria-hidden="true"></div>
   <div class="royal-caption">
    <svg width="102" height="32" viewBox="-51 -16 102 32" aria-hidden="true">
     <g stroke="currentColor" fill="none" stroke-linecap="round">
     <path d="M-9 1Q-21 -9 -50 -8Q-39 6 -12 6M-47 -5Q-23 -6 -10 3M-40 0Q-25 -2 -12 5M9 1Q21 -9 50 -8Q39 6 12 6M47 -5Q23 -6 10 3M40 0Q25 -2 12 5"/>
     <circle cy="-7" r="4" fill="currentColor"/><ellipse cy="5" rx="7" ry="8"/>
     <path d="M-6 1H6M0 1V13M-8 -2L-12 -7M8 -2L12 -7M-8 7L-13 12M8 7L13 12"/></g>
    </svg>
    <p>Royal jewelry</p><h1></h1><div class="royal-gems" aria-hidden="true"></div><span role="status"></span>
   </div>
   <div class="royal-loading" role="status">Getting ready…</div>
   <button type="button">Skip <span>›</span></button>`;
  const caption=stage.querySelector('.royal-caption');
  const title=caption.querySelector('h1'),status=caption.querySelector('span');
  title.textContent=titles[event.id];
  const gems=caption.querySelector('.royal-gems');
  for(let i=1;i<=event.total;i++){
   const gem=document.createElement('i');
   if(i<=event.count)gem.className='worn';
   gems.append(gem);
  }
  status.textContent=event.count+' of '+event.total+' worn';
  stage.querySelector('button').onclick=()=>regalia.finish(event.id);
  document.body.append(stage);
  stage.querySelector('button').focus({preventScroll:true});
  return stage;
 }
 function flight(mount,event,stage){
  const scene=characterScene,pivot=characterPivot,renderer=characterRenderer,canvas=renderer.domElement;
  const bone=mount.parent,home=new T.Object3D();
  home.position.copy(mount.position);home.quaternion.copy(mount.quaternion);home.scale.copy(mount.scale);
  bone.add(home);
  const camera=new T.PerspectiveCamera(35,1,.01,40);
  const previous=pivot.rotation.y,oldRatio=renderer.getPixelRatio();
  const low=regalia.lowGraphics(),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slot=wearableItems[event.id].slot,hand=slot==='finger'||slot==='wrist';
  const zoom={finger:.55,wrist:1.05,neck:3.07,head:2.48}[slot];
  pivot.rotation.y=0;scene.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(mount);
  const expansion=Math.max(1,.63/Math.max(.01,bounds.getSize(new T.Vector3()).length()));
  scene.attach(mount);
  const origin=new T.Vector3(),end=new T.Vector3(),size=new T.Vector3(),look=new T.Vector3();
  const turn=new T.Quaternion(),goal=new T.Quaternion(),axis=new T.Vector3(0,1,0);
  // The trail is one fading line. Depth testing lets the explorer obscure it.
  const geom=new T.BufferGeometry(),trailLength=32;
  const positions=new T.Float32BufferAttribute(new Float32Array(trailLength*3),3);
  const colors=new T.Float32BufferAttribute(new Float32Array(trailLength*3),3);
  for(let i=0;i<trailLength;i++){
   const k=(1-i/trailLength)**2;colors.setXYZ(i,k,k*.68,k*.17);
  }
  geom.setAttribute('position',positions);geom.setAttribute('color',colors);
  const trail=new T.Line(geom,new T.LineBasicMaterial({vertexColors:true,transparent:true,
   blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  trail.frustumCulled=false;scene.add(trail);
  const glow=new Map(),jewels=new Set();
  if(event.complete)pivot.traverse(o=>{
   if(o.isMesh)for(const material of [o.material].flat()){
    if(material.emissive&&!glow.has(material))glow.set(material,material.emissive.clone());
   }
  });
  for(const item of Object.values(attachedEquipment))item.mount?.traverse(o=>{
   if(o.isMesh)for(const mat of [o.material].flat())jewels.add(mat);
  });
  mount.traverse(o=>{
   if(o.isMesh)for(const material of [o.material].flat()){
    if(material.emissive&&!glow.has(material))glow.set(material,material.emissive.clone());
   }
  });
  const light=new T.Color(1,.54,.075);
  let w,h,distance,elapsed=0,last,landed=false,crowned=false;
  function land(){
   if(landed)return;
   landed=true;
   bone.add(mount);mount.position.copy(home.position);
   mount.quaternion.copy(home.quaternion);mount.scale.copy(home.scale);
   trail.visible=false;
  }
  function resize(){
   w=innerWidth;h=innerHeight;
   const ratio=Math.min(devicePixelRatio,low?1:1.5,Math.sqrt((low?480000:1650000)/Math.max(1,w*h)));
   renderer.setDrawingBufferSize(w,h,ratio);
   camera.aspect=w/h;
   const wide=w/h>1.23;
   camera.setViewOffset(w,h,wide?-w*.11:0,wide?0:-h*.045,w,h);
   distance=Math.max(wide?5.18:6.2,4.6/camera.aspect);
   stage.classList.toggle('wide',wide);
  }
  const loading=stage.querySelector('.royal-loading');
  function draw(now){
   if(document.hidden){last=null;return false;}
   if(renderer.getContext().isContextLost()){
    if(loading.hidden){
     loading.textContent='Waiting for graphics…';
     loading.hidden=false;
    }
    last=null;return false;
   }
   if(!loading.hidden)loading.hidden=true;
   if(last&&low&&now-last<32)return false;
   const dt=last?Math.min(.08,(now-last)/1000):0;
   last=now;elapsed+=dt;
   if(w!==innerWidth||h!==innerHeight)resize();
   const time=still?elapsed+2.3:elapsed;
   const orbit=smooth((time-.16)/1.96),dock=smooth((time-1.58)/.72);
   const close=still?0:smooth((time-2.02)/.76)*(1-smooth((time-3.37)/.67));
   const flash=event.complete?smooth((time-3.86)/.48)*(1-smooth((time-4.44)/.69)):0;
   pivot.rotation.y=(hand?(slot==='finger'?-1.57:-1.10):-.04)*close;
   characterMixer?.update(dt);
   scene.updateMatrixWorld(true);home.matrixWorld.decompose(end,goal,size);
   if(dock===1)land();
   if(!landed){
    const phase=.71+orbit*Math.PI*2;
    origin.set(Math.sin(phase)*1.08,.4+.41*Math.cos(phase-.8),Math.cos(phase));
    mount.position.copy(origin).lerp(end,dock);
    mount.scale.copy(size).multiplyScalar(expansion+(1-expansion)*dock);
    turn.setFromAxisAngle(axis,orbit*2*Math.PI-.22);
    mount.quaternion.copy(turn).slerp(goal,dock);
    const p=positions.array;
    p.copyWithin(3,0,p.length-3);
    mount.position.toArray(p);
    if(!dt)for(let i=1;i<trailLength;i++)mount.position.toArray(p,i*3);
    positions.needsUpdate=true;trail.material.opacity=(1-dock)*.93;
   }
   const focusDistance=Math.max(zoom,zoom*.66/camera.aspect);
   look.set(0,0,0).lerp(end,close);
   if(slot==='head')look.y-=.19*close;
   camera.position.copy(look);camera.position.z+=distance+(focusDistance-distance)*close;
   camera.lookAt(look);
   if(flash&&!crowned){
    crowned=true;stage.classList.add('crowned');
    stage.querySelector('h1').textContent='Fit for royalty';
    stage.querySelector('[role="status"]').textContent='Your royal jewelry is complete';
   }
   for(const [m,c] of glow){
    const k=flash*(jewels.has(m) ? .46 : .065);
    m.emissive.setRGB(c.r+k*light.r,c.g+k*light.g,c.b+k*light.b);
   }
   stage.classList.toggle('radiant',flash>0);
   stage.style.setProperty('--shine',flash);
   stage.style.setProperty('--floor',1-smooth(close*2));
   renderer.render(scene,camera);
   return time>=(event.complete?5.26:4.04);
  }
  function restore(){
   land();home.removeFromParent();trail.removeFromParent();geom.dispose();trail.material.dispose();
   for(const [m,c] of glow)m.emissive.copy(c);
   pivot.rotation.y=previous;
   $('character-stage').append(canvas);renderer.setDrawingBufferSize(1,1,oldRatio);
   characterLastTime=null;
  }
  stage.append(canvas);
  loading.hidden=true;
  stage.classList.add('ready');
  return {draw,restore};
 }
 function stop(){
  if(!active)return;
  cancelAnimationFrame(active.frame);active.motion?.restore();active.stage.remove();active=null;
 }
 async function play(event){
  stop();
  const run=active={stage:backdrop(event)};
  const fail=error=>{
   if(active!==run)return;
   console.warn('Could not show the jewelry scene',error);
   stop();regalia.finish(event.id,true);
  };
  try{
   $('inventory-root').hidden=true;
   cancelAnimationFrame(characterFrame);characterFrame=null;
   if(!characterReady)await ensureCharacter();
   if(active!==run)return;
   if(!characterReady)throw Error('Portrait unavailable');
   syncCharacterEquipment();
   await Promise.all(Object.values(attachedEquipment).map(item=>item.ready));
   if(active!==run)return;
   const entry=attachedEquipment[wearableItems[event.id].slot];
   if(!entry?.mount||entry.id!==event.id)throw Error('Missing jewelry mount');
   run.motion=flight(entry.mount,event,run.stage);
   function tick(now){
    if(active!==run)return;
    try{
     if(run.motion.draw(now)){regalia.finish(event.id);return;}
     run.frame=requestAnimationFrame(tick);
    }catch(error){fail(error);}
   }
   tick(performance.now());
  }catch(error){fail(error);}
 }
 window.addEventListener('keydown',e=>{
  if(!active)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(['Escape','KeyB','Enter','Space'].includes(e.code))regalia.finish(regalia.current?.id);
 },true);
 return {play,stop,get playing(){return !!active;}};
})();
