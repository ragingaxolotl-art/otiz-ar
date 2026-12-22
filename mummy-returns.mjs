// The ranger crowd reuses the very stick caught by the animated hand.
// A single wind-up or flight keeps the warning and dodge direction unambiguous.
export function createReturns(T,C,shield){
 const target=new T.Vector3(),from=new T.Vector3(),velocity=new T.Vector3();
 const player=new T.Box3(),size=new T.Vector3(.55,1.68,.48),point=new T.Vector3();
 const current=new T.Vector3(),aim=new T.Vector3(),parent=new T.Quaternion(),rotation=new T.Quaternion();
 const held=new Set(),windup=.62;
 let stepLeft=0,side=0;
 const path=new T.BufferGeometry(),samples=new T.Float32BufferAttribute(new Float32Array(18),3);
 path.setAttribute('position',samples);
 const trail=new T.Line(path,new T.LineBasicMaterial({color:0xffcc45,toneMapped:false}));
 trail.frustumCulled=false;
 let pending=null,flight=null,stun=0,outcome='',linger=0,view=null,raise=0;
 const blocking=()=>!!shield&&held.size>0&&stun<=0;
 const busy=()=>!!(pending||flight||stun);
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 function pose(bone,child,body,x,y,z,u){
  if(!bone||!child)return;
  bone.parent.getWorldQuaternion(parent).invert();
  aim.set(x,y,z).normalize().applyQuaternion(body.quaternion).applyQuaternion(parent);
  current.copy(child.position).normalize().applyQuaternion(bone.quaternion);
  rotation.setFromUnitVectors(current,aim).multiply(bone.quaternion);
  bone.quaternion.slerp(rotation,u);
 }
 function start(m,origin,practice){
  // Commit on the catch. Stepping out of this lane works throughout the wind-up.
  target.set(origin.x+practice.x,origin.y+1.32,origin.z+practice.z);
  pending=m;m.action.wind=0;outcome='';linger=0;
 }
 function cancel(m){
  if(pending===m)pending=null;
 }
 function arm(m,dt){
  const a=m.action,{arm,fore,hand}=m.reactor,body=m.player.body;
  a.wind+=dt;
  const back=smooth(a.wind/.37),forward=smooth((a.wind-.37)/.27);
  const weight=back*(1-smooth((a.wind-.64)/.22));
  // Draw the elbow out past the bandages, then extend the arm towards the line.
  pose(arm,fore,body,.94-.47*forward,.21-.37*forward,-.36+1.26*forward,weight);
  pose(fore,hand,body,.35-.85*forward,.92-.48*forward,-.2+1.12*forward,weight);
  if(!a.caught||a.wind<windup)return;
  const object=a.caught;
  body.parent.attach(object);object.name='Returning throwing stick';
  a.caught=null;pending=null;
  globalThis.TombEffects?.cue('slide');
  from.copy(object.position);
  const duration=C.clamp(.65+.023*from.distanceTo(target),.82,1.12);
  velocity.subVectors(target,from).multiplyScalar(1/duration);
  velocity.y+=C.gravity*duration/2;
  flight={object,duration,time:0};
  body.parent.add(trail);trail.visible=false;
 }
 function clearFlight(){
  flight?.object.removeFromParent();flight=null;
  trail.removeFromParent();
 }
 function finish(value){
  clearFlight();
  outcome=value;linger=1.25;
  globalThis.TombEffects?.cue(value==='blocked'?'block':value==='hit'?'hit':'cloth');
  if(value==='hit'){stun=1.15;held.clear();}
 }
 function update(dt,practice,origin){
  stepLeft=Math.max(0,stepLeft-dt);
  stun=Math.max(0,stun-dt);linger=Math.max(0,linger-dt);
  if(flight){
   const {object,duration}=flight;
   const t=flight.time+=dt;
   // Reuse one short trail so a stick flying edge-on is still easy to see.
   for(let i=0;i<6;i++){
    const s=Math.max(0,t-(5-i)*.03);
    point.copy(from).addScaledVector(velocity,s);
    point.y-=.5*C.gravity*s*s;
    samples.setXYZ(i,point.x,point.y,point.z);
   }
   samples.needsUpdate=true;trail.visible=true;
   // Sweep at low frame rates too. Only the player's actual position matters.
   current.set(origin.x+practice.x,origin.y+.84,origin.z+practice.z);
   player.setFromCenterAndSize(current,size);
   const contact=C.segmentBox(object.position,point,player);
   object.position.copy(point);
   object.rotation.set(-Math.PI/2+.34,0,t*17,'XYZ');
   if(contact!==null)finish(blocking()?'blocked':'hit');
   else if(t>=duration+.22||point.y<=origin.y)finish('dodged');
  }
  if(shield){
   raise=C.clamp(raise+(blocking()?1:-1)*dt*8,0,1);
   shield.visible=raise>0;
   shield.position.set(-.23,-1.01+.40*smooth(raise),-.76);
   shield.rotation.set(.14,.18,.045);
  }
  view?.paint();
 }
 function release(){
  held.clear();raise=stepLeft=0;
  if(shield)shield.visible=false;
 }
 function reset(){
  release();
  pending?.action?.caught?.removeFromParent();pending=null;
  clearFlight();
  stun=linger=0;outcome='';view?.paint();
 }
 function exit(){
  reset();view?.dispose();view=null;shield?.removeFromParent();
  path.dispose();trail.material.dispose();
 }
 function hold(source,pressed){
  if(pressed&&shield&&!stun)held.add(source);
  else held.delete(source);
  view?.paint();
 }
 function mount({ui,canvas,camera}){
  if(shield){
   shield.name='Player shield';shield.visible=false;
   shield.traverse(o=>o.layers.set(3));camera.add(shield);
  }
  const wrapper=document.createElement('div');
  wrapper.className='stick-defense';
  wrapper.innerHTML='<div class="stick-warning" hidden><strong role="status"></strong><span></span><i></i></div>'+
   (shield?'<button type="button" class="stick-block" aria-pressed="false"><b>B</b> Hold to block</button>':'');
  ui.append(wrapper);
  const notice=wrapper.querySelector('.stick-warning'),button=wrapper.querySelector('.stick-block');
  const label=notice.querySelector('strong'),tip=notice.querySelector('span'),bar=notice.querySelector('i');
  const abort=new AbortController(),options={signal:abort.signal,capture:true};
  // A short tap moves the player an actual step. A late dodge can still miss.
  if(window.matchMedia('(any-pointer: coarse)').matches){
   for(const direction of [-1,1]){
    const dodge=document.createElement('button');
    dodge.type='button';dodge.className='stick-dodge';
    dodge.textContent=direction<0?'← Dodge':'Dodge →';
    dodge.addEventListener('pointerdown',e=>{
     e.preventDefault();side=direction;stepLeft=.5;
    },options);
    wrapper.append(dodge);
   }
  }
  const info={
   wind:['Caught! Throwing back…',shield?'A / D to dodge · Hold B to block':'Move with A or D to dodge'],
   flight:['Incoming stick!',shield?'A / D to dodge · Hold B to block':'Move with A or D to dodge'],
   blocked:['Blocked!','Your shield stopped the stick.'],
   dodged:['Dodged!','You stepped clear.'],
   hit:['Hit!','Throwing paused for a moment.']
  };
  // Reserve B only during this game, even without a shield. Otherwise it
  // opens the field notebook in the middle of a return.
  const key=e=>{
   if(e.code!=='KeyB')return;
   if(e.type==='keydown'&&(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')))return;
   e.preventDefault();e.stopPropagation();hold('key',e.type==='keydown');
  };
  window.addEventListener('keydown',key,options);window.addEventListener('keyup',key,options);
  if(shield){
   function press(e){
    if(e.button!==0)return;
    e.preventDefault();e.stopPropagation();
    try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
    hold(e.pointerId,true);
   }
   function up(e){if(held.has(e.pointerId))hold(e.pointerId,false);}
   button.addEventListener('pointerdown',press,options);
   for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,up,options);
   window.addEventListener('mouseup',e=>{if(e.button===2)hold('mouse',false);},options);
   // Mouse chord presses can dispatch mousedown without a second pointerdown.
   canvas.addEventListener('mousedown',e=>{if(e.button===2){e.preventDefault();hold('mouse',true);}},options);
  }
  let last='',pressed=false;
  function paint(){
   const state=pending?'wind':flight?'flight':linger?outcome:'';
   if(state!==last){
    last=state;notice.hidden=!state;notice.dataset.state=state;
    if(state){label.textContent=info[state][0];tip.textContent=info[state][1];}
   }
   if(button&&pressed!==blocking()){
    pressed=blocking();button.setAttribute('aria-pressed',String(pressed));
   }
   if(state){
    const u=pending?1-.38*pending.action.wind/windup:flight? .62*(1-flight.time/flight.duration):stun/1.15;
    bar.style.transform='scaleX('+C.clamp(u,0,1)+')';
   }
  }
  view={paint,dispose(){abort.abort();wrapper.remove();}};
 }
 return {start,arm,cancel,update,hold,mount,exit,reset,release,
  get strafe(){return stepLeft?side:0;},
  get shield(){return shield;},get busy(){return busy();},get blocking(){return blocking();},
  get locked(){return blocking()||stun>0;},
  get status(){return pending?'windup':flight?'incoming':stun?'hit':linger?outcome:'idle';}};
}
