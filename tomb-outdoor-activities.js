/* Both activities share the exterior scene and the throwing-stick unlock. */
(function(root){'use strict';root.TombOutdoorActivities={create(options){
 const {T,scene,canvas,height,textures}=options,site={x:32,z:-52};let deck=-Infinity;for(const x of[-5.5,0,5.5])for(const z of[3,-15,-33])deck=Math.max(deck,height(site.x+x,site.z+z));
 const right=options.isolateRange?new T.Group():scene;
 if(right!==scene){right.name='Right throwing course';scene.add(right);}
 const origin={...site,y:deck+1.55},layout=root.ThrowingCourseLayout.create({T,scene:right,origin,textures,integrated:true,terrainHeight:height}),movement=root.ThrowingCourseCore.create({world:layout.world,floorAt:layout.floorAt,origin,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches});movement.barrier=layout.barrier;
 for(const mesh of layout.solids)mesh.userData.outdoorSolid=true;
 // The game only renders the active range during a round. Move the
 // range and camera together, preserving the valley and all collected items.
 const left=options.isolateRange?new T.Group():scene;
 if(left!==scene){left.name='Left throwing range';scene.add(left);}
 // Both sides reuse the valley terrain, sky and lights. Exhibits,
 // the other course and the workshop remain outside the active scene.
 const landscape=options.rangeLandscape,details=options.rangeDetails;
 let arena=null,cameraHome=null,playing=null;
 // Fallback for older pages that do not supply the landscape.
 function arenaScene(){
  const world=new T.Scene(),y=height(-28,-52);
  world.name='Throwing range only';
  world.background=new T.Color(0xb9d9e7);
  world.fog=new T.FogExp2(0xecd4ae,.012);
  const sun=new T.DirectionalLight(0xffedcb,2.45);
  sun.position.set(-8,14,6);
  world.add(sun,new T.HemisphereLight(0xfff6e9,0xc0996d,1.85));
  const floor=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({color:0xd9af79,roughness:1}));
  floor.position.set(-28,y,-52);floor.rotation.x=-Math.PI/2;
  // One draw for the horizon. No valley models, shadow maps or extra downloads.
  const dunes=new T.InstancedMesh(new T.SphereGeometry(1,14,7),new T.MeshStandardMaterial({color:0xd5a16b,flatShading:true}),24);
  const pose=new T.Object3D();
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12;
   pose.position.set(-28+Math.sin(a)*61,y-2,-52-Math.cos(a)*61);
   pose.rotation.y=-a;pose.scale.set(14+i%5,6+3*Math.sin(i*2.8),10+i%7);
   pose.updateMatrix();dunes.setMatrixAt(i,pose.matrix);
  }
  world.add(floor,dunes);
  return world;
 }
 function focusRange(next){
  if(left===scene||next===playing)return;
  const camera=options.camera;
  if(playing){
   if(landscape){
    if(details)landscape.add(details);
    scene.add(landscape);
   }
   scene.add(playing);cameraHome.add(camera);cameraHome=null;
  }
  playing=next;
  if(!playing)return;
  if(landscape){
   arena??=new T.Scene();
   arena.fog=landscape.fog;
   details?.removeFromParent();
   arena.add(landscape);
  }else{
   arena??=arenaScene();
   const offset=playing===right?site.x+28:0;
   for(const child of arena.children)if(child.isMesh){
    child.userData.homeX??=child.position.x;
    child.position.x=child.userData.homeX+offset;
   }
  }
  cameraHome=camera.parent;
  arena.add(playing,camera);
 }
 // Both games clone the same six sources. Keep the separately disposable
 // mummy actors on the ordinary loader.
 const games=side=>({...options,managed:!!root.ValleyGuides,
  allowed:()=>!root.ValleyGuides||!root.ValleyGuides.missing(side,options.isUnlocked,options.mummyRevealed()).length,
  loader:options.practiceLoader||options.loader,onRangeExit(position,goal,hosted){
  focusRange(null);
  // The player's walking position stays put throughout an isolated game.
  if(hosted)options.onRangeExit();
  else options.onRangeExit(position,goal);
 }});
 const range=root.TombOutdoorGames.create({...games('left'),scene:left,tableScene:scene}),course=root.TombOutdoorGames.create({...games('right'),scene:right,speedRun:!!root.MummyChase,site,prefix:'course-',includeTable:false,course:movement,height:()=>origin.y-.06,courseExitLabel:'Explore outside · Esc'}),status=document.createElement('aside');status.className='throw-course-status';status.hidden=true;status.setAttribute('aria-label','Course progress');status.innerHTML='<strong id="course-stage" role="status">Start · run and throw</strong><p id="course-instruction">Double-tap W / Shift runs · Space jumps · C crouches</p><small id="course-progress"></small>';course.ui.append(status);
 // Only announce changes of stage. The distance and clock are updated ten
 // times per second, and should be readable without interrupting the player.
 const stage=status.querySelector('#course-stage'),hint=status.querySelector('#course-instruction'),progress=status.querySelector('#course-progress');
 const write=(element,value)=>{if(element.textContent!==value)element.textContent=value;};
 const pressed=(element,on)=>{if(element.getAttribute('aria-pressed')!==String(on))element.setAttribute('aria-pressed',String(on));};
 const buttons=document.createElement('div');buttons.className='throw-course-movement';buttons.innerHTML='<button data-course-action="run" aria-pressed="false">Hold to run</button><button data-course-action="jump">Jump · Space</button><button data-course-action="crouch" aria-pressed="false">Crouch · C</button>';course.ui.querySelector('.throw-header').append(buttons);
 // Dragging on the field also charges a stick. Give players a way to
 // look ahead between targets without adding a throw to their score.
 if(!root.TombMac){
  const center=document.createElement('button');
  center.type='button';center.setAttribute('data-course-action','center');
  center.textContent='Face forward';
  center.onclick=()=>{
   if(!course.active||course.challenge)return;
   course.aimAt(0,0);
   canvas.focus({preventScroll:true});
  };
  buttons.append(center);
 }
 const run=buttons.querySelector('[data-course-action="run"]'),jump=buttons.querySelector('[data-course-action="jump"]'),crouch=buttons.querySelector('[data-course-action="crouch"]'),touch={forward:0,run:false,jump:false,crouch:false},step=movement.step;
 // A second finger on Jump while Run is held gets a pointer event but
 // Chrome does not synthesize a click for that contact. Consume it once.
 let runPointer=null,fingerRun=false,underBeam=false;
 const queueJump=()=>{touch.jump=true;canvas.focus({preventScroll:true});};
 const tap=e=>e.pointerType==='touch'&&!root.TombMac;
 jump.style.touchAction=run.style.touchAction='none';
 jump.addEventListener('pointerdown',e=>{
  if(e.button===0&&tap(e)){e.preventDefault();queueJump();}
 });
 jump.onclick=e=>{if(!tap(e))queueJump();};
 crouch.onclick=()=>{touch.crouch=true;canvas.focus({preventScroll:true});};
 run.addEventListener('pointerdown',e=>{
  if(e.button!==0||runPointer!==null)return;
  e.preventDefault();run.setPointerCapture(e.pointerId);
  runPointer=e.pointerId;fingerRun=tap(e);touch.run=true;touch.forward=1;
 });
 function releaseRun(){
  runPointer=null;fingerRun=false;touch.run=false;touch.forward=0;
 }
 function clearTouch(){releaseRun();touch.jump=touch.crouch=false;strafe=0;}
 for(const event of ['pointerup','pointercancel','lostpointercapture']){
  run.addEventListener(event,e=>{if(e.pointerId===runPointer)releaseRun();});
 }
 window.addEventListener('blur',clearTouch);
 movement.step=(state,input)=>{
  if(touch.jump){state=movement.jump(state);touch.jump=false;}
  if(touch.crouch){state=movement.crouch(state);touch.crouch=false;}
  // The classroom version has no on-screen crouch button. A held touch
  // run can fit under the low beam. Use the normal clearance check to rise.
  const passage=state.z<=-9.4&&state.z>=-12.5&&Math.abs(state.x)<2.2;
  if(!state.crouched)underBeam=false;
  if(fingerRun&&state.grounded&&!state.crouched&&passage){
   state=movement.crouch(state);underBeam=state.crouched;
  }else if(underBeam&&!passage){
   state=movement.crouch(state);underBeam=state.crouched;
  }
  return step(state,{...input,forward:input.forward+touch.forward,run:input.run||touch.run});
 };
 const arrows=document.createElement('div');arrows.className='throw-course-movement';arrows.hidden=true;
 arrows.innerHTML='<button data-side="-1">← Left · A</button><button data-side="1">Right · D →</button>';
 course.ui.querySelector('.throw-header').append(arrows);
 let strafe=0;
 for(const side of [-1,1]){
  const control=arrows.querySelector('[data-side="'+side+'"]');
  control.style.touchAction='none';
  control.addEventListener('pointerdown',e=>{
   if(e.button!==0||!course.challenge)return;
   e.preventDefault();control.setPointerCapture(e.pointerId);strafe=side;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])control.addEventListener(type,()=>{if(strafe===side)strafe=0;});
 }
 movement.strafe=()=>strafe;
 const guides=root.TombMummy?.create({...options,scene:left,courseScene:right,valley:scene,guardianMounts:layout.guardianMounts},range,course);
 // Keep the distant runner visible behind the low passage and stairs.
 const signs=layout.group.children.filter(child=>child.isSprite);
 const screen=new T.Vector3();
 const markers=Array.from({length:3},()=>{
  const marker=document.createElement('span');
  marker.hidden=true;
  marker.setAttribute('aria-hidden','true');
  marker.style.cssText='position:absolute;transform:translate(-50%,-100%);line-height:0;pointer-events:none';
  marker.innerHTML='<svg width="22" height="16" viewBox="0 0 24 18"><path d="M2 2H22L12 16Z" fill="#ffdb65" stroke="#302116" stroke-width="2.5" stroke-linejoin="round"/></svg>';
  course.ui.append(marker);return marker;
 });
 function locateRunner(camera){
  const race=course.challenge;
  for(let i=0;i<markers.length;i++){
   const marker=markers[i],target=race?.targets[i];
   marker.hidden=true;
   if(!race?.ready||!target||target.broken)continue;
   const box=target.bounds;
   box.getCenter(screen);
   if(screen.distanceToSquared(camera.position)<49)continue;
   screen.y=box.max.y+.2;screen.project(camera);
   if(Math.abs(screen.z)>1||Math.abs(screen.x)>1||Math.abs(screen.y)>1)continue;
   // Stack close pointers above one another without moving their tips sideways.
   const x=(1+screen.x)*.5*window.innerWidth;
   let y=(1-screen.y)*.5*window.innerHeight;
   for(let j=0;j<i;j++){
    const prior=markers[j];
    if(!prior.hidden&&Math.abs(x-prior.px)<22&&Math.abs(y-prior.py)<17){
     y=prior.py-17;j=-1;
    }
   }
   marker.px=x;marker.py=y;marker.hidden=false;
   marker.style.left=(1+screen.x)*50+'%';
   marker.style.top=y+'px';
  }
 }
 let paused=false,lastReport=0;
 return{
  async init(){await Promise.all([range.init(),course.init()]);},
  colliders:[...range.colliders,...course.colliders,...layout.solids],
  get playingRange(){return (range.active||course.active)&&left!==scene;},
  get activity(){
   if(course.active)return course.challenge?'Stop the mummy':'Pot speed run';
   if(range.active)return range.challenge?.title||'Throwing-stick practice';
   return null;
  },
  get round(){return (course.active?course:range).readRound();},
  aimAt(yaw,pitch){(course.active?course:range).aimAt(yaw,pitch);},
  pause(){clearTouch();if(this.active)(course.active?course:range).pause();},
  get playScene(){return cameraHome?arena:null;},
  get active(){return range.active||course.active;},get movement(){return course.active?course.movement:null;},get inspectionGroup(){return course.active?course.inspectionGroup:range.inspectionGroup;},
  update(dt,state){
   paused=state.paused;
   if(paused||document.hidden)clearTouch();
   if(!course.active)range.update(dt,state);
   if(!range.active)course.update(dt,state);
   guides?.update(dt,state);
   const leftLive=range.active&&!(range.challenge?range.challenge.complete:range.potsDone);
   const rightLive=course.active&&!(course.challenge?course.challenge.complete:course.timedFinish);
   focusRange(leftLive?left:rightLive?right:null);
   if(leftLive)return;
   layout.group.visible=state.outside||this.active;
   for(const sign of signs)sign.visible=!course.challenge;
   status.hidden=!course.active;
   if(!course.active){clearTouch();underBeam=false;return;}
   arrows.hidden=!course.challenge;buttons.hidden=!!course.challenge;
   if(performance.now()-lastReport<100)return;
   lastReport=performance.now();
   const touchGuide=course.touchHints;
   if(course.challenge){
    write(stage,'Wave '+course.challenge.wave+' of 3');
    write(hint,course.challenge.hint);
    write(progress,touchGuide?'Hold Left or Right to move sideways':'Raised platform · A / D to move sideways');
    return;
   }
   const m=course.movement,z=m.z-origin.z;
   write(stage,z>-3?'Start · run and throw':z>-9?(touchGuide?'Hurdles · tap Jump':'Hurdles · Space to jump'):z>-12.5?(touchGuide?'Low passage · keep running':'Low passage · C to crouch'):z>-19.5?'Steps · climb and descend':z>-23.5?(touchGuide?'Weave · aim between the barriers':'Weave · A / D'):z>-27?(touchGuide?'Gap · run and tap Jump':'Gap · run and Space'):'Finish');
   write(hint,course.timedFinish?'Finished in '+course.timedFinish+' s':z<=-30.7?'Finish the remaining pots. The clock is still running.':course.potsDone?'All pots down! Cross the finish line.':touchGuide?'Hold Run and tap Jump. You duck under the beam automatically.':'Shift or double-tap W to run · Space to jump · C to crouch');
   write(progress,(!root.MummyChase?'':course.clock+' s · ')+(m.crouched?'Crouching':!m.grounded?'Airborne':m.running?'Running':'Walking')+' · '+(m.motion?.speed||0).toFixed(1)+' m/s · '+Math.max(0,-z).toFixed(1)+' m');
   pressed(run,m.running);pressed(crouch,m.crouched);
   write(crouch,m.crouched?'Stand · C':'Crouch · C');
   write(jump,m.crouched?'Stand · Space':'Jump · Space');},
  updatePlayer(avatar,audio,dt){if(!course.active)return;const m=course.movement;avatar.update(dt,{x:m.x,z:m.z,feet:m.feet,height:m.height,grounded:m.grounded,crouched:m.crouched,started:true,paused,running:m.running,animationSpeed:m.motion?.speed,playbackRate:m.motion?.playbackRate,bodyEyeOffset:.24});audio.update({x:m.x,z:m.z,grounded:m.grounded,crouched:m.crouched,active:!paused,stepLength:m.motion?.stride});},
  updateCamera(camera){
   const active=(course.active?course:range).updateCamera(camera);
   if(course.active)locateRunner(camera);
   return active;
  },
  leaveValley(){guides?.update(0,{outside:false,paused:true});},
  target(point){
   if(this.active)return null;
   if(guides)return guides.target(point);
   return range.target(point)||course.target(point);
  },
  interact(point){const item=this.target(point);if(!item)return false;item.action();return true;},
  exit(){if(range.active)range.exit();if(course.active)course.exit();},cancelCharge(){range.cancelCharge();course.cancelCharge();}
 };
}};})(window);
