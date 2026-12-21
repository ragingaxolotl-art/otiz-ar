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
 function start(){return{...route(0),speed:0,steer:0,travel:0,turn:0,gate:0,laps:0,edge:false};}
 function step(s,dt,{forward=0,side=0,brake=false,fast=false}={}){
  dt=clamp(dt,0,.05);
  const target=brake?0:clamp(forward,-1,1)*(forward<0?1.4:fast?5.4:3.25);
  const rate=brake?10:target*s.speed<0?7:target===0?3.4:2.8;
  s.speed+=clamp(target-s.speed,-rate*dt,rate*dt);
  s.steer+=(clamp(side,-1,1)-s.steer)*(1-Math.exp(-10*dt));
  const dist=s.speed*dt,angle=-s.steer*dist/(3.5+Math.abs(s.speed)*.45);
  const x=s.x-Math.sin(s.yaw+angle/2)*dist,z=s.z-Math.cos(s.yaw+angle/2)*dist;
  // Leave room for the whole team to turn, well clear of the stair opening.
  if(x< -26||x>31||z< -124||z> -29){s.speed=0;s.edge=true;return;}
  if(dist!==0)s.edge=false;
  s.x=x;s.z=z;s.turn+=angle;s.yaw+=angle;s.travel+=dist;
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
 function create({T,landscape,details,height,onMount,onExit}){
  const view=new T.PerspectiveCamera(73,1,.05,950),world=new T.Scene(),axle=new T.Group();
  world.name='Chariot ride';world.add(axle);world.fog=landscape.fog;
  const keys=new Set(),presses=new Map(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  let state=null,horse,cart,home,restore,highlight,padHeld=false;
  const panel=document.createElement('dialog');
  panel.id='chariot-ride';panel.setAttribute('aria-label','Drive the golden chariot');
  panel.innerHTML=`<header><div><b>Golden chariot</b><span data-speed></span></div>
    <div class="ride-route"><span data-bearing aria-hidden="true">↑</span><span data-goal></span></div>
    <button data-exit>Dismount <kbd>Esc</kbd></button></header>
   <div class="ride-guide"><span data-status role="status"></span>
    <div><kbd>W</kbd> Forward <kbd>S</kbd> Brake / reverse <kbd>A</kbd> <kbd>D</kbd> Steer <kbd>Shift</kbd> Faster <kbd>Space</kbd> Stop</div></div>
   <div class="ride-pedals"><div><button data-key="a" aria-label="Steer left">◀</button><button data-key="d" aria-label="Steer right">▶</button></div>
    <div><button data-key="s" aria-label="Brake or reverse">▼</button><button data-key="w" aria-label="Forward">▲</button></div></div>
   <button data-reset>Back to start <kbd>R</kbd></button>`;
  document.body.append(panel);
  const $=name=>panel.querySelector('[data-'+name+']');
  function clear(){keys.clear();presses.clear();if(state)state.speed=state.steer=0;}
  function reset(){clear();state=start();highlight(0);}
  function leave(){
   if(!state)return;
   clear();state=null;panel.close();
   home.add(landscape);if(details)landscape.add(details);
   restore();onExit();
  }
  $('exit').onclick=leave;$('reset').onclick=reset;
  panel.oncancel=e=>{e.preventDefault();leave();};
  window.addEventListener('blur',clear);
  const bindings={w:'w',s:'s',a:'a',d:'d',arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',shift:'shift',' ':'stop'};
  panel.onkeydown=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   e.stopPropagation();
   const key=e.key.toLowerCase();
   if(key==='escape'||key==='q'){e.preventDefault();leave();return;}
   if(key==='r'){e.preventDefault();if(!e.repeat)reset();return;}
   if(bindings[key]){e.preventDefault();keys.add(bindings[key]);}
  };
  panel.onkeyup=e=>keys.delete(bindings[e.key.toLowerCase()]);
  for(const b of panel.querySelectorAll('[data-key]')){
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);presses.set(e.pointerId,b.dataset.key);};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>presses.delete(e.pointerId);
  }
  function mount(assembled,rig,returnTeam){
   if(state||document.querySelector('dialog[open]'))return false;
   highlight??=makeTrail(T,world,height);
   home=landscape.parent;restore=returnTeam;cart=assembled;horse=rig;
   onMount();details?.removeFromParent();world.add(landscape);
   axle.add(cart,horse.horse);
   const hub=cart.getObjectByName('left-wheel').position;
   cart.position.set(0,.46-hub.y,-hub.z);
   horse.horse.position.set(0,.002,cart.position.z-2.06);
   reset();panel.showModal();padHeld=true;
   return true;
  }
  function update(dt,pad,aspect){
   if(!state)return;
   if(pad.putBack&&!padHeld){leave();return;}
   padHeld=pad.putBack;
   const held=Array.from(presses.values());
   const down=k=>Number(keys.has(k)||held.includes(k));
   const s=state,old=s.gate;
   step(s,dt,{forward:down('w')-down('s')+pad.forward,side:down('d')-down('a')+pad.side,
    brake:down('stop'),fast:down('shift')||pad.jump});
   if(s.gate!==old)highlight(s.gate);
   panel.classList.toggle('moving',Math.abs(s.speed)>.02);
   const sin=Math.sin(s.yaw),cos=Math.cos(s.yaw),y=height(s.x,s.z);
   const slope=Math.atan2(height(s.x-2.82*sin,s.z-2.82*cos)-y,2.82);
   const bank=Math.atan2(height(s.x+.94*cos,s.z-.94*sin)-height(s.x-.94*cos,s.z+.94*sin),1.88);
   axle.position.set(s.x,y,s.z);axle.rotation.set(slope,s.yaw,bank,'YXZ');
   // In a turn the outside wheel travels further than the inside one.
   for(const wheel of cart.children)if(wheel.name==='left-wheel'||wheel.name==='right-wheel')
    wheel.rotation.x=-(s.travel+wheel.position.x*s.turn)/.46;
   horse.poseRide(s.travel,Math.min(1,Math.abs(s.speed)));
   const bob=motion.matches?0:Math.sin(s.travel*6)*.012;
   view.position.set(s.x,y+1.99+bob,s.z);
   view.rotation.set(-.235+slope,s.yaw,motion.matches?0:bank-.014*s.steer*s.speed,'YXZ');
   if(view.aspect!==aspect){view.aspect=aspect;view.updateProjectionMatrix();}
   const goal=gates[s.gate],dx=goal.x-s.x,dz=goal.z-s.z;
   $('bearing').style.transform='rotate('+(s.yaw-Math.atan2(-dx,-dz))+'rad)';
   const write=(k,v)=>{const el=$(k);if(el.textContent!==v)el.textContent=v;};
   write('speed',Math.round(Math.abs(s.speed)*3.6)+' km/h');
   write('goal','Lap '+(s.laps+1)+' · Gate '+(s.gate+1)+' / '+gates.length+' · '+Math.round(Math.hypot(dx,dz))+' m');
   write('status',s.edge?'Edge of the course. Reverse or return to the start.':s.laps&&s.gate===0?'Lap complete! Keep riding or dismount.':'Ride between the gold flags');
  }
  return{mount,update,leave,world,view,get active(){return !!state;}};
 }
 return{create,start,step,route,gates,length};
});
