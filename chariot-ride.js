/* Driving the workshop chariot on the valley terrain. Distances are metres. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ChariotRide=api;
})(globalThis,function(){
 'use strict';
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
 const straight=36,radius=15.35,bend=Math.PI*radius,length=2*(straight+bend);
 // Start on the right-hand straight, facing away from the workshop.
 function route(d){
  const mid=2.45,front=-56,back=front-straight;
  if(d<straight)return{x:mid+radius,z:front-d,yaw:0};
  d-=straight;
  if(d<bend)return{x:mid+radius*Math.cos(d/radius),z:back-radius*Math.sin(d/radius),yaw:d/radius};
  d-=bend;
  if(d<straight)return{x:mid-radius,z:back+d,yaw:Math.PI};
  const a=(d-straight)/radius;
  return{x:mid-radius*Math.cos(a),z:front+radius*Math.sin(a),yaw:Math.PI+a};
 }
 const gates=Array.from({length:12},(_,i)=>route(length*(i+1)/12));
 // The shafts meet the rear of the harness 1.02 m behind the horse's origin.
 // Use the actual hub position once mounted. Full fast steering matches a bend.
 const hitchOffset=1.02,cruise=3.25,topSpeed=8.5;
 const speeds=[cruise,6,topSpeed];
 // Count actual presses, including taps that start and end between frames.
 function pedals(){
  const held=new Map();
  let level=0,released=-Infinity;
  const down=key=>Number([...held.values()].includes(key));
  function press(id,key,now){
   if(held.has(id))return;
   if(key==='w'&&!down('w'))level=now-released<=500?Math.min(level+1,speeds.length-1):0;
   if(key==='s'||key==='stop'){level=0;released=-Infinity;}
   held.set(id,key);
  }
  function release(id,now){
   const key=held.get(id);
   held.delete(id);
   if(key==='w'&&!down('w'))released=down('stop')||down('s')?-Infinity:now;
  }
  function clear(){held.clear();level=0;released=-Infinity;}
  return{press,release,clear,down,get level(){return down('w')?level:0;}};
 }
 const limits={west:-49,east:54,north:-141,south:-27};
 function start(lead=2.816){
  return{...route(0),lead,speed:0,steer:0,angle:0,travel:0,turn:0,strides:0,
   gate:0,laps:0,edge:false,free:false,fast:false,look:0,pitch:0};
 }
 function step(s,dt,{forward=0,side=0,brake=false,fast=false,level=0}={}){
  dt=clamp(dt,0,.05);
  const target=brake?0:clamp(forward,-1,1)*(forward<0?1.4:fast||s.fast?topSpeed:speeds[level]);
  const rate=brake?11:target*s.speed<0?7:target===0?4:3.5;
  s.speed+=clamp(target-s.speed,-rate*dt,rate*dt);
  s.steer+=(clamp(side,-1,1)-s.steer)*(1-Math.exp(-6*dt));
  // The horse runs tangent to a wider circle than the axle. Limit lateral
  // acceleration at speed and harness deflection at a walk. Solve for the
  // articulation angle, then integrate the axle along the exact circular arc.
  const shaft=s.lead-hitchOffset;
  const maxCurve=Math.sin(.58)/(shaft*Math.cos(.58)+hitchOffset);
  const curve=-s.steer*Math.min(maxCurve,topSpeed**2/(radius*Math.max(.01,s.speed*s.speed)));
  const a=Math.atan(shaft*curve);
  s.angle=a+Math.asin(hitchOffset*curve*Math.cos(a));
  const dist=s.speed*dt,angle=curve*dist;
  const chord=Math.abs(angle)<1e-7?dist:2*Math.sin(angle/2)/curve;
  const x=s.x-Math.sin(s.yaw+angle/2)*chord,z=s.z-Math.cos(s.yaw+angle/2)*chord;
  // Leave room for the horse beyond the axle, away from the entrance cut.
  if(x<limits.west||x>limits.east||z<limits.north||z>limits.south){s.speed=0;s.edge=true;return;}
  if(dist!==0)s.edge=false;
  s.x=x;s.z=z;s.turn+=angle;s.yaw+=angle;s.travel+=dist;
  // Lengthen the stride with speed instead of playing the walk six times a second.
  const horseTravel=dist*(Math.cos(s.angle)+shaft*curve*Math.sin(s.angle));
  s.strides+=horseTravel/Math.max(1.3,.8+.395*Math.abs(s.speed));
  if(s.free)return;
  const goal=gates[s.gate];
  if(Math.hypot(x-goal.x,z-goal.z)<4){
   s.gate++;
   if(s.gate===gates.length){s.gate=0;s.laps++;}
  }
 }
 function makeTrail(T,world,height){
  // Follow the same sampled terrain as the wheels, with twin wheel tracks.
  const vertices=[],indices=[];
  for(const offset of [-3.7,-.94,.94,3.7]){
   const width=Math.abs(offset)>2?.085:.16;
   let first=vertices.length/3;
   for(let i=0;i<=240;i++){
    const {x,z,yaw}=route(i*length/240);
    for(const side of [offset-width,offset+width]){
     const u=x+side*Math.cos(yaw),v=z-side*Math.sin(yaw);
     vertices.push(u,height(u,v)+.023,v);
    }
    const k=first+2*i;
    if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
   }
  }
  const path=new T.BufferGeometry();
  path.setAttribute('position',new T.Float32BufferAttribute(vertices,3));path.setIndex(indices);
  world.add(new T.Mesh(path,new T.MeshBasicMaterial({color:0x815325,side:T.DoubleSide,transparent:true,opacity:.46,depthWrite:false})));
  const poles=new T.InstancedMesh(new T.CylinderGeometry(.042,.06,2.6,8),new T.MeshStandardMaterial({color:0x654021}),gates.length*2);
  const banner=new T.Shape();banner.moveTo(0,0);banner.lineTo(1.22,-.31);banner.lineTo(0,-.68);banner.closePath();
  const flags=new T.InstancedMesh(new T.ShapeGeometry(banner),new T.MeshBasicMaterial({side:T.DoubleSide}),gates.length*2);
  const post=new T.Object3D();
  gates.forEach(({x,z,yaw},i)=>{
   for(const side of [-1,1]){
    const u=x+side*4.3*Math.cos(yaw),v=z-side*4.3*Math.sin(yaw),y=height(u,v);
    const index=i*2+(side===1?1:0);
    post.position.set(u,y+1.3,v);post.rotation.y=yaw+(side===1?Math.PI:0);
    post.updateMatrix();poles.setMatrixAt(index,post.matrix);
    post.position.y=y+2.6;post.updateMatrix();flags.setMatrixAt(index,post.matrix);
   }
  });
  world.add(poles,flags);
  return gate=>{
   for(let i=0;i<flags.count;i++)flags.setColorAt(i,new T.Color((i>>1)===gate?0xffb406:0x006066));
   flags.instanceColor.needsUpdate=true;
  };
 }
 function create({T,landscape,details,height,onMount,onExit,createTargets,hasSticks=()=>true}){
  const view=new T.PerspectiveCamera(73,1,.05,950),world=new T.Scene(),axle=new T.Group();
  world.name='Chariot ride';world.add(axle);world.fog=landscape.fog;
  const targets=createTargets?.({T,world,view,height,route,length});
  let throwHeld=true,choosing=false,roundStarted=false,unlocked=false;
  const input=pedals(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const trail=new T.Group();world.add(trail);
  let state=null,horse,cart,home,restore,highlight,padHeld=false,drag=null,shade;
  const panel=document.createElement('dialog');
  panel.id='chariot-ride';panel.setAttribute('aria-label','Drive the golden chariot');
  panel.innerHTML=`<div class="ride-aim" aria-hidden="true">
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none"><path data-flight vector-effect="non-scaling-stroke"/></svg>
    <span data-aim></span>
   </div>
   <section class="ride-choice" aria-labelledby="ride-title">
    <div><h2 id="ride-title">Choose your ride</h2>
     <button data-drive><kbd>1</kbd> Just drive<small>Explore the valley at your own pace.</small></button>
     <button data-play><kbd>2</kbd> Drive &amp; throw<small>Hit 18 targets while you ride.</small></button>
    </div>
   </section>
   <header><div><b data-score>Golden chariot</b><span data-speed></span></div>
    <div class="ride-route"><span data-bearing aria-hidden="true">↑</span><span data-goal></span></div>
    <button data-exit>Dismount <kbd>Esc</kbd></button></header>
   <div class="ride-actions">
    <button data-fast aria-pressed="false">Speed up</button>
    <button data-free>Just drive</button>
    <button data-center hidden>Face forward</button>
   </div>
   <div class="ride-guide"><span data-status role="status"></span>
    <div><kbd>W</kbd> / <kbd>↑</kbd> Hold to ride · Tap again and hold to go faster<br><kbd>A</kbd> <kbd>D</kbd> Steer <kbd>S</kbd> Reverse <kbd>B</kbd> Brake <kbd>Space</kbd> Gallop · Drag to look</div></div>
   <div class="ride-pedals"><div><button data-key="a" aria-label="Steer left">◀</button><button data-key="d" aria-label="Steer right">▶</button></div>
    <div><button data-key="s" aria-label="Brake or reverse">▼</button><button data-key="w" aria-label="Forward, tap again and hold to go faster">▲</button></div></div>
   <button data-reset>Restart ride <kbd>R</kbd></button>`;
  document.body.append(panel);
  const $=name=>panel.querySelector('[data-'+name+']');
  const ring=$('aim'),flight=$('flight'),projected=new T.Vector3();
  let aimX=0,aimY=0,overButton=false;
  function pointAt(e,fromMenu=false){
   if(e&&!fromMenu&&e.target.closest('button')){overButton=true;return;}
   overButton=false;
   aimX=e?2*e.clientX/window.innerWidth-1:0;
   aimY=e?1-2*e.clientY/window.innerHeight:0;
   ring.style.left=(aimX+1)*50+'%';ring.style.top=(1-aimY)*50+'%';
  }
  function drawAim(s){
   const show=!choosing&&!s.free&&targets.ready&&!overButton;
   panel.classList.toggle('aim-stick',show);
   if(!show)return;
   let path='';
   targets.preview(aimX,aimY,s,p=>{
    projected.copy(p).project(view);
    if(projected.z>1||projected.z< -1)return;
    path+=(path?'L':'M')+Math.round(500*(1+projected.x))+' '+Math.round(500*(1-projected.y));
   });
   flight.setAttribute('d',path);
  }
  function clear(){drag=null;input.clear();if(state)state.speed=state.steer=0;}
  function reset(free=state?.free||false){
   clear();
   state=start(2.06-cart.position.z);state.free=free;
   trail.visible=!free;highlight(0);throwHeld=true;
   roundStarted=!free;
   if(roundStarted)targets?.reset();
  }
  function leave(){
   if(!state)return;
   clear();targets?.clear();state=null;panel.close();panel.classList.toggle('aim-stick',false);
   home.add(landscape);if(details)landscape.add(details);
   if(shade){horse.horse.add(shade);shade.position.z=2.68;}
   restore();onExit();
  }
  $('exit').onclick=leave;$('reset').onclick=()=>reset();
  $('fast').onclick=()=>{state.fast=!state.fast;};
  function mode(free,event){
   if(!free&&!unlocked)return;
   choosing=false;panel.classList.toggle('choosing',false);
   state.free=free;trail.visible=!free;
   if(free){panel.classList.toggle('aim-stick',false);targets?.clear();}
   else if(!roundStarted){targets?.reset();roundStarted=true;}
   pointAt(event?.pointerType==='mouse'?event:null,true);
   panel.focus?.();
  }
  $('drive').onclick=e=>mode(true,e);
  $('play').onclick=e=>mode(false,e);
  $('free').onclick=()=>mode(!state.free);
  $('center').onclick=()=>{state.look=state.pitch=0;};
  panel.onpointerdown=e=>{
   if(choosing||drag||e.button!==0||e.target.closest('button'))return;
   pointAt(e);
   panel.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  };
  panel.onpointermove=e=>{
   if(!state||choosing)return;
   if(e.pointerType!=='touch'||drag?.id===e.pointerId)pointAt(e);
   if(drag?.id!==e.pointerId)return;
   if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
   drag.moved=true;
   state.look-=(e.clientX-drag.x)*.007;
   state.pitch=clamp(state.pitch-(e.clientY-drag.y)*.005,-.94,1.3);
   drag.x=e.clientX;drag.y=e.clientY;
  };
  panel.onlostpointercapture=panel.onpointerup=panel.onpointercancel=e=>{
   if(drag?.id!==e.pointerId)return;
   if(state&&targets&&e.type==='pointerup'&&!drag.moved){
    pointAt(e);targets.fire(aimX,aimY,state);
   }
   drag=null;
  };
  panel.onpointerleave=()=>{if(!drag)pointAt();};
  panel.oncancel=e=>{e.preventDefault();leave();};
  window.addEventListener('blur',clear);
  const bindings={w:'w',s:'s',a:'a',d:'d',arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',' ':'boost',b:'stop'};
  panel.onkeydown=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   e.stopPropagation();
   const key=e.key.toLowerCase();
   if(key==='escape'||key==='q'){e.preventDefault();leave();return;}
   if(choosing){
    if(!e.repeat&&(key==='1'||key==='2'))mode(key==='1');
    return;
   }
   if(key==='r'){e.preventDefault();if(!e.repeat)reset();return;}
   if(key==='g'&&!e.repeat)$('fast').onclick();
   if(key==='c')$('center').onclick();
   if(key==='e'&&!e.repeat)targets?.fire(aimX,aimY,state);
   if(bindings[key]){e.preventDefault();if(!e.repeat)input.press(key,bindings[key],e.timeStamp);}
  };
  panel.onkeyup=e=>input.release(e.key.toLowerCase(),e.timeStamp);
  for(const b of panel.querySelectorAll('[data-key]')){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);input.press(e.pointerId,b.dataset.key,e.timeStamp);};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>input.release(e.pointerId,e.timeStamp);
  }
  function mount(assembled,rig,returnTeam,choice){
   if(state||document.querySelector('dialog[open]'))return false;
   highlight??=makeTrail(T,trail,height);
   home=landscape.parent;restore=returnTeam;cart=assembled;horse=rig;
   onMount();details?.removeFromParent();world.add(landscape);
   axle.add(cart,horse.horse);
   const hub=cart.getObjectByName('left-wheel').position;
   cart.position.set(0,.46-hub.y,-hub.z);
   horse.horse.position.set(0,.002,cart.position.z-2.06);
   shade=horse.horse.getObjectByName('Basket shadow');
   if(shade){axle.add(shade);shade.position.z=horse.horse.position.z+2.68;}
   unlocked=!!targets&&hasSticks();
   choosing=unlocked;
   $('free').hidden=!!targets&&!unlocked;
   $('play').hidden=!unlocked;
   panel.classList.toggle('choosing',choosing);
   reset(!!targets);pointAt();panel.showModal();padHeld=true;
   if(choice==='drive'||choice==='play')mode(choice==='drive');
   return true;
  }
  function update(dt,pad,aspect){
   if(!state)return;
   if(pad.putBack&&!padHeld){leave();return;}
   padHeld=pad.putBack;
   if(choosing){
    const pressed=pad.pick||pad.inspect;
    if(pressed&&!throwHeld)mode(!pad.inspect);
    throwHeld=pressed;
    pad={forward:0,side:0};
   }
   const down=input.down;
   const s=state,old=s.gate,boost=!!(down('boost')||pad.jump);
   panel.classList.toggle('throw-mode',!!targets&&!s.free);
   const forward=down('w')-down('s')+pad.forward;
   step(s,dt,{forward:down('boost')&&forward>=0?1:forward,side:down('d')-down('a')+pad.side,
    brake:down('stop'),fast:boost,level:input.level});
   s.look-=(pad.turn||0)*dt*2;
   s.pitch=clamp(s.pitch-(pad.look||0)*dt*1.5,-.94,1.3);
   if(s.gate!==old)highlight(s.gate);
   panel.classList.toggle('moving',Math.abs(s.speed)>.02);
   const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw),y=height(s.x,s.z);
   const shaft=s.lead-hitchOffset;
   const hx=-hitchOffset*Math.sin(s.angle),hz=-shaft-hitchOffset*Math.cos(s.angle);
   const slope=Math.atan2(height(s.x+hx*cos+hz*sin,s.z-hx*sin+hz*cos)-y,-hz);
   const bank=Math.atan2(height(s.x+.94*cos,s.z-.94*sin)-height(s.x-.94*cos,s.z+.94*sin),1.88);
   axle.position.set(s.x,y,s.z);axle.rotation.set(slope,s.yaw,bank,'YXZ');
   horse.horse.position.set(hx,.002,hz);
   horse.horse.rotation.y=s.angle;
   // In a turn the outside wheel travels further than the inside one.
   for(const wheel of cart.children)if(wheel.name==='left-wheel'||wheel.name==='right-wheel')
    wheel.rotation.x=-(s.travel+wheel.position.x*s.turn)/.46;
   horse.poseRide(s.strides,Math.min(1,Math.abs(s.speed)));
   const bob=motion.matches?0:Math.sin(s.strides*4*Math.PI)*.012;
   view.position.set(s.x,y+1.99+bob,s.z);
   view.rotation.set(-.235+slope+s.pitch,s.yaw+s.look,motion.matches?0:bank-.009*s.steer*s.speed,'YXZ');
   if(view.aspect!==aspect){view.aspect=aspect;view.updateProjectionMatrix();}
   if(targets){
    targets.update(dt,s);
    const pressed=pad.pick||pad.inspect;
    if(!choosing){
     if(pad.turn||pad.look)pointAt();
     if(pressed&&!throwHeld){pointAt();targets.fire(0,0,s);}
     throwHeld=pressed;
    }
    drawAim(s);
   }
   const goal=s.free?gates[gates.length-1]:gates[s.gate],dx=goal.x-s.x,dz=goal.z-s.z;
   $('bearing').style.transform='rotate('+(s.yaw+s.look-Math.atan2(-dx,-dz))+'rad)';
   const write=(k,v)=>{const el=$(k);if(el.textContent!==v)el.textContent=v;};
   write('score',targets&&!s.free?targets.score:'Golden chariot');
   write('speed',Math.round(Math.abs(s.speed)*3.6)+' km/h');
   write('goal',(s.free?'Start':'Lap '+(s.laps+1)+' · Gate '+(s.gate+1)+' / '+gates.length)+' · '+Math.round(Math.hypot(dx,dz))+' m');
   write('fast',s.fast?'Slow down':'Speed up');
   $('fast').setAttribute('aria-pressed',String(s.fast));
   write('free',s.free?'Drive & throw':'Just drive');
   $('center').hidden=Math.abs(s.look)+Math.abs(s.pitch)<.01;
   const nearEdge=Math.min(s.x-limits.west,limits.east-s.x,s.z-limits.north,limits.south-s.z)<Math.max(6,Math.abs(s.speed)*2);
   const driveHint=unlocked?'Explore the valley · Drag to look around':'Find the throwing sticks in the antechamber to unlock Drive & throw';
   write('status',s.edge?'Valley edge · Reverse or return to the start':nearEdge?'Valley edge ahead · Slow down and turn':s.free?driveHint:targets?targets.status():'Ride between the gold flags');
  }
  return{mount,update,leave,world,view,get active(){return !!state;}};
 }
 return{create,start,step,pedals,route,gates,length,topSpeed,limits};
});
