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
 const gates=Array.from({length:12},(_,i)=>route(length*(i+1)/12)),lapCount=3;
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
 function start(lead=2.816,kind='play',auto=false){
  return{...route(0),lead,speed:0,steer:0,angle:0,travel:0,turn:0,strides:0,
   kind,auto,gate:0,laps:0,edge:false,free:kind==='drive',fast:false,look:0,pitch:0,
   elapsed:0,lapTimes:[],finished:false};
 }
 function clock(seconds){
  const n=Math.round(seconds*100),two=v=>String(v).padStart(2,'0');
  return Math.floor(n/6000)+':'+two(Math.floor(n/100)%60)+'.'+two(n%100);
 }
 function nextGate(s,crossing=s.elapsed){
  if(++s.gate!==gates.length)return;
  s.gate=0;s.laps++;
  if(!s.auto&&s.kind!=='race')return;
  s.lapTimes.push(crossing);
  if(s.laps===lapCount){s.elapsed=crossing;s.finished=true;s.speed=0;}
 }
 function followTrack(s,dt,boost){
  // Distance along the oval drives the pose, wheels and gate count. Sampling
  // the track analytically avoids drift and keeps the lap seam continuous.
  // Integrate the acceleration ramp, including a possible change to cruise
  // partway through a frame. Interpolate gate times between frames.
  const target=boost||s.fast?topSpeed:6,rate=s.speed>target?4:3.5;
  const ramp=Math.min(dt,Math.abs(target-s.speed)/rate),oldSpeed=s.speed;
  s.speed+=clamp(target-s.speed,-rate*dt,rate*dt);
  const move=s.speed*dt+(oldSpeed-s.speed)*ramp/2;
  const dist=Math.min(move,lapCount*length-s.travel);
  const checkpoint=length*(s.laps+(s.gate+1)/gates.length);
  const crossing=s.elapsed+dt*(checkpoint-s.travel)/move;
  s.elapsed+=dt;
  s.travel+=dist;
  const lap=Math.min(lapCount-1,Math.floor(s.travel/length));
  const p=route(s.travel-lap*length),yaw=p.yaw+lap*2*Math.PI;
  const curve=(yaw-s.yaw)/dist,shaft=s.lead-hitchOffset;
  s.x=p.x;s.z=p.z;s.yaw=s.turn=yaw;
  const a=Math.atan(shaft*curve);
  const angle=a+Math.asin(hitchOffset*curve*Math.cos(a));
  s.angle+=(angle-s.angle)*(1-Math.exp(-dt*10));
  s.steer+=(-radius*curve-s.steer)*(1-Math.exp(-dt*8));
  s.strides+=dist*(Math.cos(s.angle)+shaft*curve*Math.sin(s.angle))/Math.max(1.3,.8+.395*s.speed);
  if(s.travel+1e-8>=checkpoint)nextGate(s,crossing);
 }
 function step(s,dt,{forward=0,side=0,brake=false,fast=false,level=0}={}){
  dt=clamp(dt,0,.05);
  if(!dt||s.finished)return;
  if(s.auto)return followTrack(s,dt,fast);
  const target=brake?0:clamp(forward,-1,1)*(forward<0?1.4:fast||s.fast?topSpeed:speeds[level]);
  if(s.elapsed||target)s.elapsed+=dt;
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
  const prevX=s.x,prevZ=s.z;
  s.x=x;s.z=z;s.turn+=angle;s.yaw+=angle;s.travel+=dist;
  // Lengthen the stride with speed instead of playing the walk six times a second.
  const horseTravel=dist*(Math.cos(s.angle)+shaft*curve*Math.sin(s.angle));
  s.strides+=horseTravel/Math.max(1.3,.8+.395*Math.abs(s.speed));
  if(s.free)return;
  const goal=gates[s.gate];
  if(s.kind!=='race'){
   if(Math.hypot(x-goal.x,z-goal.z)<4)nextGate(s);
   return;
  }
  // A timed checkpoint requires crossing between the two flags in order.
  const sn=Math.sin(goal.yaw),cs=Math.cos(goal.yaw);
  const before=(prevX-goal.x)*sn+(prevZ-goal.z)*cs,after=(x-goal.x)*sn+(z-goal.z)*cs;
  if(before>0&&after<=0){
   const f=before/(before-after);
   const across=(prevX+f*(x-prevX)-goal.x)*cs-(prevZ+f*(z-prevZ)-goal.z)*sn;
   if(Math.abs(across)<=4.3)nextGate(s,s.elapsed-dt*(1-f));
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
 function create({T,audio,landscape,details,height,onMount,onExit,createTargets,hasSticks=()=>true}){
  const view=new T.PerspectiveCamera(73,1,.05,950),world=new T.Scene(),axle=new T.Group();
  world.name='Chariot ride';world.add(axle);world.fog=landscape.fog;
  const targets=createTargets?.({T,world,view,height,route,length});
  let throwHeld=true,choosing=false,unlocked=false,countdown=0,settle=0,strideAmount=0;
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
    <div><span data-kicker></span><h2 id="ride-title" data-title></h2>
     <p data-detail></p><div data-choices></div>
    </div>
   </section>
   <output data-count hidden></output>
   <header><div><b data-score>Golden chariot</b><span data-speed></span></div>
    <div class="ride-route"><span data-bearing aria-hidden="true">↑</span><span data-goal></span></div>
    <button data-exit>Dismount <kbd>Esc</kbd></button></header>
   <div class="ride-actions">
    <button data-effects type="button">Effects on</button>
    <button data-fast aria-pressed="false">Speed up</button>
    <button data-free>Change ride</button>
    <button data-center hidden>Face forward</button>
   </div>
   <div class="ride-guide"><span data-status role="status"></span>
    <div><kbd>W</kbd> / <kbd>↑</kbd> Hold to ride · Tap again and hold to go faster<br><kbd>A</kbd> <kbd>D</kbd> Steer <kbd>S</kbd> Reverse <kbd>B</kbd> Brake <kbd>Space</kbd> Gallop · Drag to look</div></div>
   <div class="ride-pedals"><div><button data-key="a" aria-label="Steer left">◀</button><button data-key="d" aria-label="Steer right">▶</button></div>
    <div><button data-key="s" aria-label="Brake or reverse">▼</button><button data-key="w" aria-label="Forward, tap again and hold to go faster">▲</button></div></div>
   <button data-reset>Restart ride <kbd>R</kbd></button>`;
  document.body.append(panel);
  const $=name=>panel.querySelector('[data-'+name+']');
  const effects=document.querySelector('#tomb-sound');
  $('effects').hidden=!audio||!effects;
  function syncEffects(){
   if(!audio)return;
   $('effects').disabled=!!effects?.disabled;
   $('effects').textContent=audio.enabled?'Effects on':'Effects off';
   $('effects').setAttribute('aria-pressed',String(audio.enabled));
  }
  effects?.addEventListener('effectschange',syncEffects);syncEffects();
  $('effects').onclick=()=>{effects?.click();panel.focus?.({preventScroll:true});};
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
   const show=!choosing&&s.kind==='play'&&!s.finished&&targets.ready&&!overButton;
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
  let stopSignal;
  function clear(){stopSignal?.();stopSignal=null;audio?.gallop(0);drag=null;input.clear();if(state)state.speed=state.steer=0;}
  function write(k,v){const el=$(k);if(el.textContent!==v)el.textContent=v;}
  function reset(kind=state.kind,auto=state.auto){
   clear();
   state=start(2.06-cart.position.z,kind,auto);
   choosing=false;panel.classList.toggle('choosing',false);
   panel.classList.toggle('automatic',auto);
   panel.classList.toggle('throw-mode',kind==='play');
   panel.classList.toggle('aim-stick',false);
   trail.visible=!state.free;highlight(0);throwHeld=true;
   countdown=auto?3:0;settle=0;strideAmount=0;
   if(kind==='play')targets?.reset();else targets?.clear();
   $('count').hidden=true;
   pointAt();panel.focus?.();
  }
  function leave(){
   if(!state)return;
   clear();audio?.stop();targets?.clear();state=null;panel.close();panel.classList.toggle('aim-stick',false);
   home.add(landscape);if(details)landscape.add(details);
   if(shade){horse.horse.add(shade);shade.position.z=2.68;}
   restore();onExit();
  }
  const icons={
   pots:'M8 3H22L20 8Q28 12 22 22L18 27H12L8 22Q2 12 10 8ZM8 11H22M6 16H24M9 21H21',
   flags:'M6 27V3L25 9L6 15M13 6V13M19 8V11M4 27H9',
   roam:'M3 24L12 10L21 24ZM16 17L21 11L28 24H20M6 7a3 3 0 1 0 0-.1',
   easy:'M4 21Q0 14 8 9T25 8M21 3L26 8L21 13M26 17Q22 26 10 25L4 21M10 17L14 20L20 13',
   hard:'M15 3a12 12 0 1 0 .1 0M15 12a3 3 0 1 0 .1 0M15 3V12M15 18V27M3 15H12M18 15H27M7 7L13 13M17 17L23 23M7 23L13 17M17 13L23 7',
   replay:'M4 12A11 11 0 1 1 5 21M4 5V12H11',back:'M26 15H4L13 6M4 15L13 24'
  };
  function menu(kicker,title,detail,items){
   choosing=true;throwHeld=true;clear();targets?.clear();
   panel.classList.toggle('choosing',true);panel.classList.toggle('aim-stick',false);
   write('kicker',kicker);write('title',title);write('detail',detail);
   const list=$('choices');
   list.replaceChildren();
   items.forEach(([key,icon,title,sub,action],i)=>{
    const b=document.createElement('button');
    b.type='button';b.setAttribute('data-'+key,'');
    b.innerHTML='<svg aria-hidden="true" viewBox="0 0 30 30"><path d="'+icons[icon]+'"/></svg><span></span><kbd>'+(i+1)+'</kbd>';
    const label=b.querySelector('span');label.textContent=title;
    if(sub){const hint=document.createElement('small');hint.textContent=sub;label.append(hint);}
    b.onclick=action;list.append(b);
   });
   list.firstElementChild.focus({preventScroll:true});
  }
  function rides(){
   const choices=[];
   if(unlocked)choices.push(['play','pots','Pot challenge','Throw at 18 moving and stationary targets.',()=>difficulty('play')]);
   choices.push(['race','flags','Flag race','Race the clock through 12 gates per lap.',()=>difficulty('race')],
    ['drive','roam','Free range','Explore at your own pace.',()=>reset('drive',false)]);
   menu('Golden chariot','Choose your ride',unlocked?'Start a new ride in the valley.':'Find the wingless crescents to unlock the pot challenge.',choices);
  }
  function difficulty(kind){
   if(kind==='play'&&!unlocked)return rides();
   const pots=kind==='play';
   menu('Golden chariot',pots?'Pot challenge':'Flag race',pots?'Aim with the gold circle. Drag to look and release to throw.':'Pass between the gold flags in order. How fast can you finish three laps?',[
    ['easy','easy','Easy · Auto drive',pots?'The horse runs three laps. You aim and throw.':'The horse follows the flags for three laps. You can speed up.',()=>reset(kind,true)],
    ['hard','hard','Hard · You drive',pots?'Steer and throw until you hit all 18 targets.':'Steer through all 36 gates. The clock starts when you move.',()=>reset(kind,false)],
    ['back','back','Choose another ride','',rides]
   ]);
  }
  function finish(s){
   audio?.cue('trophy');
   const race=s.kind==='race',laps=s.lapTimes;
   const best=Math.min(...laps.map((v,i)=>v-(laps[i-1]||0)));
   const result=race?'Three laps · 36 gates · Best lap '+clock(best):
    targets.throws+' throws · '+(targets.complete?'All targets hit':'Three laps complete');
   menu((race?'Flag race':'Pot challenge')+' · '+(s.auto?'Easy':'Hard'),
    race?clock(s.elapsed):targets.score,result,[
     ['again','replay','Try again','',()=>reset()],['back','back','Choose another ride','',rides],
     ['leave','roam','Dismount','',leave]
    ]);
  }
  $('exit').onclick=leave;$('reset').onclick=()=>reset();
  $('fast').onclick=()=>{state.fast=!state.fast;};
  // Auto drive still runs all three laps. Once there is nothing left
  // to throw at, offer the score without making the player wait.
  const perfect=()=>state?.auto&&state.kind==='play'&&targets?.complete;
  $('free').onclick=()=>{
   if(perfect())finish(state);
   else if(targets)rides();
   else reset(state.free?'race':'drive',false);
  };
  $('center').onclick=()=>{state.look=state.pitch=0;};
  const recovery=document.querySelector('#graphics-recovery');
  function throwStick(){
   if(document.hidden||recovery?.hidden===false)return;
   if(state?.kind==='play'&&!choosing&&!countdown&&!state.finished)targets?.fire(aimX,aimY,state);
  }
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
   if(state&&e.type==='pointerup'&&(!drag.moved||e.pointerType==='mouse')){
    pointAt(e);throwStick();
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
    if(!e.repeat&&/^[1-3]$/.test(key))$('choices').children[Number(key)-1]?.click();
    return;
   }
   if(key==='r'){e.preventDefault();if(!e.repeat)reset();return;}
   if(key==='g'&&!e.repeat)$('fast').onclick();
   if(key==='c')$('center').onclick();
   if(key==='e'&&!e.repeat)throwStick();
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
   reset(targets?'drive':'race',false);panel.showModal();padHeld=true;
   if(choice==='race'||choice==='play')difficulty(choice);
   else if(targets&&choice!=='drive')rides();
   return true;
  }
  function update(dt,pad,aspect){
   if(!state)return;
   if(pad.putBack&&!padHeld){leave();return;}
   padHeld=pad.putBack;
   if(choosing){
    const pressed=pad.pick||pad.inspect||pad.next||pad.previous;
    if(pressed&&!throwHeld){
     const buttons=Array.from($('choices').children);
     const n=buttons.indexOf(document.activeElement);
     if(pad.next||pad.previous)buttons[(n+(pad.next?1:-1)+buttons.length)%buttons.length].focus();
     else (buttons[n]||buttons[0]).click();
    }
    throwHeld=pressed;
    if(!state)return;
    pad={};
   }
   const down=input.down;
   const s=state,old=s.gate,atStart=!s.elapsed,boost=!!(down('boost')||pad.jump);
   const forward=down('w')-down('s')+(pad.forward||0);
   const loading=s.kind==='play'&&!targets?.loaded;
   if(!choosing&&!loading&&countdown>0)countdown=Math.max(0,countdown-dt);
   $('count').hidden=!countdown||loading;
   if(countdown)write('count',String(Math.ceil(countdown)));
   if(!choosing&&!loading&&!countdown&&!s.finished){
    step(s,dt,{forward:down('boost')&&forward>=0?1:forward,side:down('d')-down('a')+(pad.side||0),
     brake:down('stop'),fast:boost,level:input.level});
   }
   s.look-=(pad.turn||0)*dt*2;
   s.pitch=clamp(s.pitch-(pad.look||0)*dt*1.5,-.94,1.3);
   if(atStart&&s.elapsed&&s.kind==='race')stopSignal=audio?.cue('signal');
   if(s.gate!==old){highlight(s.gate);if(!s.finished)audio?.cue('gate');}
   audio?.gallop(choosing||loading||countdown?0:s.speed);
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
   // A hard brake can stop the cart in a single frame. Let the horse
   // settle over a third of a second without changing the axle or race time.
   const targetStride=Math.min(1,Math.abs(s.speed));
   strideAmount+=clamp(targetStride-strideAmount,-3*dt,3*dt);
   const gait=strideAmount*strideAmount*(3-2*strideAmount);
   horse.poseRide(s.strides,gait);
   const bob=motion.matches?0:Math.sin(s.strides*4*Math.PI)*.012*gait;
   view.position.set(s.x,y+1.99+bob,s.z);
   // Leave sky above the track for the suspended pots and their balloons.
   // The race and free ride keep their lower view of the flags and road.
   const basePitch=s.kind==='play'?-.065:-.235;
   view.rotation.set(basePitch+slope+s.pitch,s.yaw+s.look,motion.matches?0:bank-.009*s.steer*s.speed,'YXZ');
   if(view.aspect!==aspect){view.aspect=aspect;view.updateProjectionMatrix();}
   if(targets&&!choosing){
    targets.update(dt,s);
    const pressed=pad.pick||pad.inspect;
    if(pad.turn||pad.look)pointAt();
    if(pressed&&!throwHeld){pointAt();throwStick();}
    throwHeld=pressed;
    if(s.kind==='play'&&!s.auto&&targets.complete){s.finished=true;s.speed=0;}
    drawAim(s);
   }
   if(choosing)return;
   if(s.finished){
    settle+=dt;
    if(s.kind==='race'||settle>=1.25){finish(s);return;}
   }
   const goal=s.free?gates[gates.length-1]:gates[s.gate],dx=goal.x-s.x,dz=goal.z-s.z;
   $('bearing').style.transform='rotate('+(s.yaw+s.look-Math.atan2(-dx,-dz))+'rad)';
   const race=s.kind==='race';
   write('score',race?clock(s.elapsed):s.free?'Free range':targets.score);
   write('speed',Math.round(Math.abs(s.speed)*3.6)+' km/h');
   const lap='Lap '+(s.auto||race?Math.min(s.laps+1,lapCount)+' / '+lapCount:s.laps+1);
   const goalName=s.free?'Start':lap+(race?' · Gate '+(s.gate+1)+' / '+gates.length:'');
   write('goal',goalName+' · '+Math.round(Math.hypot(dx,dz))+' m');
   if(targets)write('free',perfect()?'See score':'Change ride');
   write('fast',s.fast?'Slow down':'Speed up');
   $('fast').setAttribute('aria-pressed',String(s.fast));
   $('center').hidden=Math.abs(s.look)+Math.abs(s.pitch)<.01;
   const nearEdge=Math.min(s.x-limits.west,limits.east-s.x,s.z-limits.north,limits.south-s.z)<Math.max(6,Math.abs(s.speed)*2);
   const message=s.free?'Explore the valley · Drag to look around':
    race?(s.auto?'Auto drive · Speed up to gallop':s.elapsed?'Ride between the gold flags':'Press forward to start the clock'):targets.status();
   write('status',s.finished?'Finish line!':s.edge?'Valley edge · Reverse or return to the start':
    nearEdge?'Valley edge ahead · Slow down and turn':message);
  }
  return{mount,update,leave,world,view,pause:clear,get active(){return !!state;},
   get activity(){
    if(!state)return null;
    if(choosing)return 'Chariot · Menu';
    return state.kind==='play'?'Chariot · Pot challenge':state.kind==='race'?'Chariot · Flag race':'Chariot · Free range';
   }};
 }
 return{create,start,step,pedals,route,gates,length,topSpeed,limits,lapCount,clock};
});
