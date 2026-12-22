/* Collected objects unlock practice copies. Throws use flat horizontal spin. */
(function(root){'use strict';
root.TombOutdoorGames={create({T,scene,camera,canvas,loader,height,textures,isUnlocked,getSenet,onSenet,onVisit,onRangeStart,onRangeExit,onImpact=()=>{},onClatter=()=>{},onCue=()=>{},onSpin=()=>{},message=()=>{},course=null,site=null,prefix='',includeTable=true,lowGraphics=()=>false,tableScene=null,courseExitLabel=null,speedRun=false,managed=false,allowed=()=>true}){
 const C=root.PotGameCore,rangeOrigin=site||C.practiceOrigin,tableSite={x:12,z:-57},group=new T.Group(),range=new T.Group(),table=new T.Group();
 group.name='Outdoor games';scene.add(group);range.name='Throwing-stick practice range';range.position.set(rangeOrigin.x,height(rangeOrigin.x,rangeOrigin.z)+(course ? .06 : .11),rangeOrigin.z);group.add(range);table.name='Outdoor Senet table';table.position.set(tableSite.x,height(tableSite.x,tableSite.z),tableSite.z);if(includeTable)(tableScene||group).add(table);
 const keys=new Set(),sources=[],potSources=[],shardSources=[],pots=[],fragments=[],fallen=[],dust=[],colliders=[],ray=new T.Raycaster(),point=new T.Vector2(),up=new T.Vector3(0,1,0),flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
 const chasePitch=-.165;
 const chargeKey=course?'KeyE':'Space',chargeSpeed=C.chargeSpeed;let sprint=null;
 let challenge=null,fromMummy=false,elapsed=0,clockStart=null,timedFinish=null;
 function clock(){return ((elapsed+(clockStart===null?0:performance.now()-clockStart))/1000).toFixed(2);}
 function stopClock(){
  if(clockStart!==null)elapsed+=performance.now()-clockStart;
  clockStart=null;
 }
 function tickRace(moving){
  if(!speedRun||challenge||timedFinish)return;
  if(clockStart===null&&(moving||elapsed))clockStart=performance.now();
  if(finished()&&practice.z<=-30.7){
   stopClock();timedFinish=clock();onCue('trophy');
   feedback('Six pots and the finish line! Time '+timedFinish+' s',3600);
  }
 }
 let announcedWin=false;
 const finished=()=>hits===(challenge?.count??pots.length);
 // A practice copy can be charged as soon as the previous stick leaves the hand.
 const flights=[];
 const canScore=()=>!finished()&&(!challenge||challenge.ready);
 const recovery=document.querySelector('#graphics-recovery');
 const canThrow=()=>!document.hidden&&recovery?.hidden!==false&&canScore()&&!challenge?.defense?.locked;
 let touchHints=false;
 function launchLabel(){
  if(finished()&&(speedRun||challenge))return speedRun&&!challenge&&!timedFinish?'Cross the finish line':'Round complete';
  if(challenge?.defense?.locked)return challenge.defense.blocking?'Lower shield to throw':'Recovering…';
  if(challenge&&!challenge.ready)return course?'Waiting for runners…':'Mummy down!';
  if(touchHints)return charging?'Lift to throw':'Hold to charge · lift to throw';
  return charging?'Release left-click to throw':'Hold left-click to charge · release to throw';
 }
 let predictedDistance=0;const releaseVector=new T.Vector3(),lookDirection=new T.Vector3();
 let active=false,ready=false,unlockSticks=false,unlockSenet=false,board=null,power=0,aim=0,elevation=C.angle,shots=0,hits=0,selected=0,heldStick=null,charging=null,drag=null,previousFov=72,feedbackUntil=0,practice={x:0,z:C.throwingStance};
 const uiRefs=new Map(),$=id=>uiRefs.get(id)||document.getElementById(id),radians=180/Math.PI;function register(element){for(const node of[element,...element.querySelectorAll('[id]')]){if(!node.id)continue;const id=node.id;uiRefs.set(id,node);node.classList.add(id);node.id=prefix+id;}}const activityName=course?'Run & throw course':'Throwing-stick practice';
 function label(text,width=2){const image=document.createElement('canvas');image.width=768;image.height=128;const ctx=image.getContext('2d');ctx.fillStyle='#17251fe8';ctx.fillRect(0,0,768,128);ctx.strokeStyle='#e4c476';ctx.lineWidth=4;ctx.strokeRect(3,3,762,122);ctx.fillStyle='#fff0c8';ctx.font='44px Georgia';ctx.textAlign='center';ctx.fillText(text,384,81);const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(image),depthTest:true}));sprite.scale.set(width,width/6,1);return sprite;}
 const sign=label(activityName,2.4);sign.position.set(0,1.7,1.2);range.add(sign);const tableSign=label('Senet',.65);tableSign.position.set(0,1.6,0);table.add(tableSign);table.visible=includeTable;
 const woodCanvas=document.createElement('canvas');woodCanvas.width=512;woodCanvas.height=128;const woodCtx=woodCanvas.getContext('2d');woodCtx.fillStyle='#755234';woodCtx.fillRect(0,0,512,128);for(let i=0;i<120;i++){woodCtx.strokeStyle=i%3?'#a67c482d':'#33201455';woodCtx.lineWidth=1+i%3;woodCtx.beginPath();for(let x=0;x<=512;x+=16){const y=i*1.13+Math.sin(x*.018+i)*2.2;if(!x)woodCtx.moveTo(x,y);else woodCtx.lineTo(x,y);}woodCtx.stroke();}const wood=new T.MeshStandardMaterial({map:new T.CanvasTexture(woodCanvas),roughness:.92});
 function timber(w,h,d,x,y,z){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),wood);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.outdoorSolid=true;table.add(mesh);colliders.push(mesh);}
 if(includeTable){for(let i=0;i<6;i++)timber(2.15,.065,.18,0,.86,-.48+i*.19);for(const x of[-.9,.9])for(const z of[-.42,.42])timber(.085,.82,.085,x,.41,z);timber(1.9,.12,.07,0,.56,-.43);timber(1.9,.12,.07,0,.56,.43);}
 // Expand toward level ground, keeping the former west edge clear of the dune.
 const pad=new T.Mesh(new T.BoxGeometry(course?10:C.practiceWidth,.22,32),new T.MeshStandardMaterial({color:0xbaa782,roughness:1,map:textures?.gravel}));pad.name='Practice stage';pad.position.set(0,-.10,-13);pad.receiveShadow=true;pad.visible=!course;pad.userData.outdoorSolid=true;range.add(pad);if(!course)colliders.push(pad);
 const line=new T.Mesh(new T.BoxGeometry(course?6:C.practiceWidth,.025,course ? .08 : .14),new T.MeshStandardMaterial({color:0xf0dfb5,roughness:1}));line.name='Throwing line';line.position.set(0,.025,0);range.add(line);
 // The timber platform is part of the chase only. The pot course still
 // uses the regular floor and the full set of movement controls.
 const platform=course?new T.Mesh(new T.BoxGeometry(4.64,1.5,2.3),wood):null;
 if(platform){platform.name='Raised throwing platform';platform.visible=false;platform.position.set(0,.76,.6);range.add(platform);}
 const guideGeometry=new T.BufferGeometry();guideGeometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(64*3),3));const guide=new T.Points(guideGeometry,new T.PointsMaterial({color:0xffdf7d,size:.035,transparent:true,opacity:.95,depthTest:false,depthWrite:false}));guide.renderOrder=20;range.add(guide);
 const landing=new T.Mesh(new T.RingGeometry(.26,.32,32),new T.MeshBasicMaterial({color:0xf4d17a,side:T.DoubleSide,transparent:true,opacity:.85,depthTest:false,depthWrite:false}));landing.rotation.x=-Math.PI/2;landing.renderOrder=21;range.add(landing);
 if(!managed){const activities=document.createElement('div');activities.id='outside-activities';activities.innerHTML='<button id="outside-pot-game" disabled>Find the throwing sticks to practise</button><button id="outside-senet-table" disabled>Collect Senet to set up the table</button><p>Outdoor activities unlock when you collect their objects.</p>';if(!includeTable)activities.querySelector('#outside-senet-table').remove();register(activities);document.getElementById('outside-transport').append(activities);}
 const ui=document.createElement('section');ui.id='throwing-game-ui';ui.hidden=true;ui.setAttribute('aria-label',activityName);ui.innerHTML='<header class="throw-header"><h2>Throwing-stick practice</h2><p id="throw-score" role="status">0 / 6 pots · 0 throws</p><div><button id="throw-exit">Explore outside · Esc</button><button id="throw-reset">Reset pots</button><button id="throw-effects">Effects on</button></div></header><p id="throw-feedback" role="status"></p><div class="throw-aim-reticle" aria-hidden="true">+</div><div class="throw-controls"><p>WASD moves behind the line · drag or use arrow keys to aim<br>Look to aim · hold left-click to set power<br>Arc and circle show full-charge reach · meter sets throw power</p><div class="throw-readout"><span id="throw-stick-name">Stick 1</span><span id="throw-angle">Angle 18°</span><output id="throw-distance">Short throw</output></div><div id="throw-charge" role="progressbar" aria-label="Throw power" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><button id="throw-launch">Hold left-click to charge · release to throw</button></div>';register(ui);document.body.append(ui);
 if(course){ui.classList.add('course-ui');$('throw-exit').textContent=courseExitLabel||'Course menu · Esc';ui.querySelector('h2').textContent='Run & throw course';ui.querySelector('.throw-controls p').textContent='WASD moves · Shift runs · Space jumps · C crouches. Drag or use arrows to aim. The arc shows full power.';const restart=document.createElement('button');restart.textContent='Restart course';restart.hidden=speedRun;restart.onclick=()=>{practice=course.reset();reset();canvas.focus({preventScroll:true});};ui.querySelector('.throw-header div').append(restart);}
 const directions=ui.querySelector('.throw-controls p'),regularHelp=directions.textContent,regularMarkup=directions.innerHTML;
 // Track actual input on convertible Chromebooks, including taps in
 // the station menu just before the player enters a game.
 function describeControls(){
  if(touchHints){
   let tip='Drag to aim. The arc shows your reach at full power.';
   if(course&&challenge)tip='Drag to aim. Move left or right. Runners shield after 3 seconds in your sights.';
   else if(challenge?.defense)tip='Drag to aim. Tap the side arrows to dodge.'+(challenge.defense.shield?' Use the shield to block.':'');
   directions.textContent=tip;
   return;
  }
  if(!course&&challenge?.defense)directions.textContent='Drag or use arrows to aim · Hold left-click and release to throw · A / D to dodge'+(challenge.defense.shield?' · Hold B or right-click to block':'');
  else if(!course&&directions.textContent!==regularHelp)directions.innerHTML=regularMarkup;
  if(course)directions.textContent=challenge?'A / D move · drag or arrows to aim · hold left-click and release to throw. Runners raise shields after 3 seconds in your sights.':regularHelp;
 }
 function inputHints(next){
  if(touchHints===next||root.TombMac)return;
  touchHints=next;
  if(active){describeControls();controls();}
 }
 window.addEventListener('pointerdown',event=>inputHints(event.pointerType==='touch'),true);
 window.addEventListener('keydown',()=>inputHints(false),true);
 if(!managed){$('outside-pot-game').onclick=()=>start();if(includeTable)$('outside-senet-table').onclick=()=>onVisit({x:tableSite.x+1.5,z:tableSite.z+1.5},{x:tableSite.x,y:table.position.y+1,z:tableSite.z});}
 function feedback(text,duration=3){$('throw-feedback').textContent=text;feedbackUntil=performance.now()+duration*1000;}
 let lastPower=-1;
 function controls(){
  const write=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};
  if(power!==lastPower){
   lastPower=power;const percent=Math.round(power*100);
   $('throw-charge').setAttribute('aria-valuenow',String(percent));$('throw-charge').setAttribute('aria-valuetext',percent+' percent power');$('throw-charge').firstElementChild.style.transform='scaleX('+power+')';
  }
  write('throw-distance','Max ~'+predictedDistance.toFixed(1)+' m');write('throw-angle','Angle '+Math.round(elevation*radians)+'°');write('throw-score',(challenge?.score??(hits+(challenge?' / '+challenge.count+(course?' stops':' hits'):' / 6 pots')))+' · '+shots+' '+(shots===1?'throw':'throws'));
  const defense=challenge?.defense;
  write('throw-stick-name',defense?.blocking?'Shield up':defense?.locked?'Hit!':'Stick '+(selected+1)+(charging?' charging':' ready'));
  write('throw-launch',launchLabel());
  const launch=$('throw-launch'),disabled=!canThrow();
  if(launch.disabled!==disabled)launch.disabled=disabled;
  const source=$('tomb-sound'),control=$('throw-effects'),enabled=source?.getAttribute('aria-pressed')!=='false';
  if(control.disabled!==!!source?.disabled)control.disabled=!!source?.disabled;
  if(control.getAttribute('aria-pressed')!==String(enabled))control.setAttribute('aria-pressed',String(enabled));
  write('throw-effects',enabled?'Effects on':'Effects off');
 }
 function chooseStick(){if(heldStick)camera.remove(heldStick);heldStick=sources[selected]?.clone(true)||null;if(!heldStick)return;heldStick.name='Ready throwing stick '+(selected+1);heldStick.traverse(o=>{o.layers.set(3);if(o.isMesh)o.castShadow=false;});if(challenge&&!course)heldStick.position.set(.51,-.48,-1);else heldStick.position.set(.36,-.27,-1);heldStick.rotation.set(-.4,.2,-.7);camera.add(heldStick);}
 function clearTransient(){onSpin({active:false});for(const shot of flights)scene.remove(shot.object);flights.length=0;for(const f of fragments)scene.remove(f.object);fragments.length=0;for(const f of fallen)scene.remove(f.object);fallen.length=0;for(const f of dust){scene.remove(f.object);f.object.geometry.dispose();f.object.material.dispose();}dust.length=0;}
 function reset(){announcedWin=false;charging=null;sprint=null;keys.clear();clearTransient();for(const pot of pots){pot.broken=false;pot.toppled=false;pot.tip=null;pot.object.position.copy(pot.home);pot.object.quaternion.identity();pot.object.visible=group.visible&&!challenge;pot.tag.visible=!challenge;}
  clockStart=timedFinish=null;elapsed=0;drag=null;
  if(challenge||(active&&speedRun)){
   aim=0;elevation=course&&challenge?chasePitch:0;
   practice=course?course.reset():{x:0,z:C.throwingStance};
   challenge?.reset(range.position);
  }
  shots=hits=0;power=0;feedbackUntil=0;$('throw-feedback').textContent='';controls();}
 async function start({target=null,hosted=false}={}){if(managed&&(!hosted||!allowed()))return;if(!ready){message('The practice copies are still loading.');return;}if(!isUnlocked('throwing-sticks-ai')){message('Collect the throwing sticks in the tomb first.');return;}if(active||!await onRangeStart())return;challenge=target;fromMummy=hosted;
  challenge?.defense?.mount({ui,canvas,camera});
  const title=challenge?(course?'Stop the mummy':challenge.title):speedRun?'Pot speed run':(course?'Run & throw course':'Throwing-stick practice');
  if(platform)platform.visible=!!challenge;
  describeControls();
  ui.querySelector('h2').textContent=title;
  ui.setAttribute('aria-label',title);
  $('throw-reset').textContent=challenge?'Play again':speedRun?'Restart run':'Reset pots';
  $('throw-exit').textContent=fromMummy?'Back to valley · Esc':courseExitLabel||(course?'Course menu · Esc':'Explore outside · Esc');
  previousFov=camera.fov;active=true;practice=course?course.reset():{x:0,z:C.throwingStance};aim=0;elevation=C.angle;document.body.classList.add('throwing-practice');ui.hidden=false;sign.visible=false;reset();chooseStick();canvas.focus({preventScroll:true});feedback(challenge?(course?'':challenge.instruction):speedRun?'Six pots and the finish line. Move or charge to start the clock.':course?'Double-tap W or hold Shift + W to run. Space jumps, C crouches. Hold left-click to charge and release to throw while moving.':touchHints?'Drag to aim. Hold to charge and lift to throw.':'Stay behind the line. Aim, hold left-click, then release.',5);}
 function exit(){if(!active)return;if(platform)platform.visible=false;charging=null;keys.clear();drag=null;active=false;ui.hidden=true;document.body.classList.remove('throwing-practice');if(heldStick){camera.remove(heldStick);heldStick=null;}camera.fov=previousFov;camera.updateProjectionMatrix();const hosted=fromMummy;challenge?.exit?.();challenge=null;fromMummy=false;reset();sign.visible=true;guide.visible=landing.visible=false;onRangeExit({x:range.position.x+practice.x,z:range.position.z+practice.z,feet:range.position.y+(course?practice.feet:.01)},{x:2.45,y:height(2.45,-21.8)+1,z:-21.8},hosted);}
 function beginCharge(input){if(!active||!canThrow()||charging||document.querySelector('dialog[open]'))return;tickRace(true);charging={input,started:performance.now()};power=0;controls();}
 function endCharge(cancel=false){if(!charging)return;if(!cancel)power=C.chargePower((performance.now()-charging.started)/1000,chargeSpeed);charging=null;if(!cancel&&!document.hidden&&!document.querySelector('dialog[open]'))launch();else power=0;controls();}
 function shotOrigin(local=false){const p=C.releasePoint(camera.fov,camera.aspect);releaseVector.set(p.x,p.y,p.z).applyMatrix4(camera.matrixWorld);return{x:releaseVector.x-(local?range.position.x:0),y:releaseVector.y-(local?range.position.y:0),z:releaseVector.z-(local?range.position.z:0)};}
 function aimedShot(strength,local=false){camera.getWorldDirection(lookDirection);const eye={x:camera.position.x-(local?range.position.x:0),y:camera.position.y-(local?range.position.y:0),z:camera.position.z-(local?range.position.z:0)};return C.shotFromView(shotOrigin(local),eye,lookDirection,strength);}
 let lastGuide;
 function updateGuide(){
  const show=canThrow();guide.visible=landing.visible=show;
  if(!show){lastGuide=null;return;}
  // A stationary camera on the flat range has an unchanged full-power arc.
  if(!course){
   if(lastGuide&&lastGuide.x===practice.x&&lastGuide.z===practice.z&&lastGuide.yaw===aim&&lastGuide.pitch===elevation&&lastGuide.aspect===camera.aspect)return;
   lastGuide={x:practice.x,z:practice.z,yaw:aim,pitch:elevation,aspect:camera.aspect};
  }
  const shot=aimedShot(1,true);let ground=.035,path;for(let i=0;i<4;i++){path=C.trajectory(shot,64,ground);if(!course)break;const y=course.floorAt(path.landing.x+range.position.x,path.landing.z+range.position.z,path.landing.y+range.position.y+.05)-range.position.y+.025;if(!Number.isFinite(y)||Math.abs(y-ground)<.002)break;ground=y;}path=C.trajectory(shot,64,ground);const positions=guideGeometry.attributes.position;for(const[i,p]of path.points.entries())positions.setXYZ(i,p.x,p.y,p.z);positions.needsUpdate=true;guideGeometry.computeBoundingSphere();landing.position.set(path.landing.x,path.landing.y,path.landing.z);predictedDistance=Math.hypot(path.landing.x-practice.x,path.landing.z-practice.z);controls();}
 function launch(){if(!active||!canThrow())return;updateCamera(camera);const shot=aimedShot(power),object=sources[selected].clone(true),thrown=selected,yaw=Math.atan2(-shot.velocity.x,-shot.velocity.z);object.position.set(shot.origin.x,shot.origin.y,shot.origin.z);object.quaternion.setFromAxisAngle(up,yaw).multiply(flat);object.name='Horizontally spinning practice stick';scene.add(object);flights.push({...shot,object,power,yaw,stick:thrown,phase:0});challenge?.thrown?.(shot);power=0;shots++;selected=1-selected;chooseStick();$('throw-feedback').textContent='';controls();}
 function makeDust(pot){const count=32,positions=new Float32Array(count*3),vel=[];for(let i=0;i<count;i++){positions[i*3]=pot.object.position.x;positions[i*3+1]=pot.object.position.y+.5;positions[i*3+2]=pot.object.position.z;const a=i/count*Math.PI*2;vel.push(new T.Vector3(Math.cos(a)*(1+i%3*.3),.4+i%4*.2,Math.sin(a)*(1+i%3*.3)));}const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));const object=new T.Points(geometry,new T.PointsMaterial({color:0xd6b58c,size:.11,transparent:true,opacity:.55,depthWrite:false}));scene.add(object);dust.push({object,vel,age:0});}
 function breakPot(pot,hit){pot.broken=true;pot.object.visible=false;hits++;const source=shardSources[pot.variant];for(const[i,node]of source.entries()){const object=node.clone(true);object.position.multiplyScalar(pot.scale).add(pot.object.position);object.scale.multiplyScalar(pot.scale);scene.add(object);const center=new T.Box3().setFromObject(object).getCenter(new T.Vector3()),angle=Math.atan2(center.z-pot.object.position.z,center.x-pot.object.position.x);fragments.push({object,age:0,settled:false,v:new T.Vector3(Math.cos(angle)*(1.7+i%3*.4),1.3+i%4*.45,Math.sin(angle)*(1.7+i%3*.4)-.7),spin:new T.Vector3((i%3-1)*5,2.5+i*.2,(i%2?1:-1)*4)});}makeDust(pot);onImpact();feedback(hits===pots.length?(speedRun?'Six pots down! Cross the finish line.':'All six pots down! Reset to play again.'):'Shattered! '+(pots.length-hits)+' left · stick '+(selected+1)+' ready.',hits===pots.length?20:3);}
 function tipPot(pot,velocity){if(pot.broken||pot.toppled)return;pot.toppled=true;hits++;const direction=new T.Vector3(velocity.x,0,velocity.z).normalize();if(!direction.lengthSq())direction.set(0,0,-1);pot.tip={age:0,axis:new T.Vector3().crossVectors(up,direction).normalize(),start:pot.object.quaternion.clone()};feedback(hits===pots.length?(speedRun?'Six pots down! Cross the finish line.':'All six pots down! Reset to play again.'):'Knocked over! '+(pots.length-hits)+' left.');controls();}
 function miss(shot){
  if(challenge){challenge.miss();feedback('Missed! Try another throw.');return;}
  const intact=pots.filter(p=>!p.broken&&!p.toppled);if(!intact.length)return;const nearest=intact.reduce((a,b)=>Math.hypot(a.object.position.x-shot.position.x,a.object.position.z-shot.position.z)<Math.hypot(b.object.position.x-shot.position.x,b.object.position.z-shot.position.z)?a:b);feedback(Math.abs(nearest.object.position.x-shot.position.x)>.8?'Adjust the angle or move sideways, then try again.':shot.position.z>nearest.object.position.z?(touchHints?'Short. Hold a little longer.':'Short. Hold left mouse a little longer.'):(touchHints?'Long. Lift a little earlier.':'Long. Release left mouse a little earlier.'));}
 $('throw-exit').onclick=exit;$('throw-reset').onclick=()=>{reset();canvas.focus({preventScroll:true});};$('throw-effects').onclick=()=>{$('tomb-sound')?.click();controls();canvas.focus({preventScroll:true});};
 const launchButton=$('throw-launch');
 function pressPointer(e,surface){
  if(!active||e.button!==0||drag||charging||document.querySelector('dialog[open]'))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(surface===canvas)canvas.focus({preventScroll:true});
  drag={id:e.pointerId,mouse:e.pointerType==='mouse',aim:surface===canvas,x:e.clientX,y:e.clientY};
  try{surface.setPointerCapture(e.pointerId);}catch{}
  beginCharge(e.pointerId);
 }
 function releasePointer(e){
  if(!drag||e.button!==0)return;
  if(e.type==='mouseup'?!drag.mouse:e.pointerId!==drag.id)return;
  e.preventDefault();e.stopImmediatePropagation();
  const id=drag.id;drag=null;
  if(charging?.input===id)endCharge();
 }
 function cancelPointer(e){
  if(drag?.id!==e.pointerId)return;
  drag=null;
  if(charging?.input===e.pointerId)endCharge(true);
 }
 for(const surface of [canvas,launchButton]){
  surface.addEventListener('pointerdown',e=>pressPointer(e,surface));
  surface.addEventListener('lostpointercapture',cancelPointer);
 }
 // Capture releases over the HUD even if the browser refused pointer capture.
 // With another mouse button held, only mouseup reports the left release.
 window.addEventListener('pointerup',releasePointer,true);
 window.addEventListener('mouseup',releasePointer,true);
 window.addEventListener('pointercancel',cancelPointer,true);
 launchButton.addEventListener('keydown',e=>{if(e.code==='Enter'){e.preventDefault();if(!e.repeat)beginCharge(e.code);}});
 launchButton.addEventListener('keyup',e=>{if(e.code==='Enter'&&charging?.input===e.code){e.preventDefault();endCharge();}});
 window.addEventListener('keydown',e=>{if(!active||document.querySelector('dialog[open]'))return;if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();exit();return;}if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const allowed=['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','KeyR',...(course?['ShiftLeft','ShiftRight','KeyJ','KeyC','KeyE']:[])];if(!allowed.includes(e.code))return;e.preventDefault();e.stopImmediatePropagation();if(course&&challenge&&!['KeyA','KeyD','KeyE','KeyR','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;keys.add(e.code);if(e.code===chargeKey&&!e.repeat)beginCharge(e.code);if(course&&e.code==='KeyW'&&!e.repeat)sprint=root.TombCore.forwardSprint(sprint,1,performance.now());if(e.code==='KeyR'&&!e.repeat)reset();if(course&&!e.repeat){if(e.code==='Space'||e.code==='KeyJ')practice=course.jump(practice);if(e.code==='KeyC')practice=course.crouch(practice);}},true);
 window.addEventListener('keyup',e=>{if(!active)return;if(keys.has(e.code)||e.code===chargeKey){e.preventDefault();e.stopImmediatePropagation();keys.delete(e.code);if(course&&e.code==='KeyW')sprint=root.TombCore.forwardSprint(sprint,0,performance.now());if(e.code===chargeKey&&charging?.input===e.code)endCharge();}},true);
 function clearControls(){challenge?.defense?.release();stopClock();sprint=null;keys.clear();drag=null;endCharge(true);onSpin({active:false});}window.addEventListener('blur',clearControls);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls();});
 function aimAt(yaw,pitch){
  if(!active)return;
  aim=course?yaw:C.clamp(yaw,-1.42,1.42);
  elevation=C.clamp(pitch,-45/radians,60/radians);
  controls();
 }
 canvas.addEventListener('pointermove',e=>{
  if(!active||!drag?.aim||drag.id!==e.pointerId)return;
  aimAt(aim-(e.clientX-drag.x)*.0035,elevation-(e.clientY-drag.y)*.0025);
  drag.x=e.clientX;drag.y=e.clientY;
 });
 function target(p=null){if(active)return null;point.copy(p||new T.Vector2());ray.setFromCamera(point,camera);ray.far=4;const candidates=[];if(includeTable&&(managed||unlockSenet))candidates.push({object:table,label:'Senet table',action:onSenet});if(managed||unlockSticks)candidates.push({object:sign,label:'Throwing-stick practice',action:()=>start()});for(const item of candidates)if(group.visible&&ray.intersectObject(item.object,true).length)return item;return null;}
 function positionCamera(view){const x=range.position.x+practice.x,z=range.position.z+practice.z,motion=practice.motion,eye=course?practice.feet+practice.height-.39:1.68;
  const lift=course&&challenge?1.5:0;
  const side=0,back=0;view.position.set(x+Math.cos(aim)*((motion?.x||0)-side)+Math.sin(aim)*back,range.position.y+eye+lift+(motion?.y||0),z-Math.sin(aim)*((motion?.x||0)-side)+Math.cos(aim)*back);const targetX=x-Math.sin(aim)*10,targetZ=z-Math.cos(aim)*10;view.lookAt(targetX,view.position.y+Math.tan(elevation)*Math.hypot(targetX-view.position.x,targetZ-view.position.z),targetZ);if(course)view.rotateZ(motion?.roll||0);const fov=course?72+(motion?.fov||0):78;if(view.fov!==fov){view.fov=fov;view.updateProjectionMatrix();}view.updateMatrixWorld(true);}
 function updateCamera(view){if(!active)return false;positionCamera(view);updateGuide();return true;}
 // Only the nearest runner directly under the reticle can see the aim.
 const sight=new T.Ray(),contact=new T.Vector3(),nearest=new T.Vector3();
 function aimedRunner(){
  if(!course||!challenge?.ready)return null;
  positionCamera(camera);
  sight.origin.copy(camera.position);camera.getWorldDirection(sight.direction);
  let selected=null,distance=Infinity;
  for(const target of challenge.targets){
   if(target.broken||!sight.intersectBox(target.bounds,contact))continue;
   const d=sight.origin.distanceToSquared(contact);
   if(d<distance){selected=target;distance=d;nearest.copy(contact);}
  }
  return selected&&!course.barrier?.(sight.origin,nearest)?selected:null;
 }
 function updateBoard(){if(!includeTable||!isUnlocked('senet')||board)return;unlockSenet=true;if(!managed){$('outside-senet-table').disabled=false;$('outside-senet-table').textContent='Visit the Senet table';}const source=getSenet();if(!source)return;board=source.clone(true);board.visible=true;board.traverse(o=>o.layers.set(0));board.position.set(0,0,0);const box=new T.Box3().setFromObject(board),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),scale=1.55/Math.max(size.x,size.z);board.scale.multiplyScalar(scale);board.position.sub(center.multiplyScalar(scale));board.position.y+=.9+size.y*scale/2;table.add(board);}
 function shotBarrier(a,b){
  const obstacle=course?.barrier?.(a,b),block=challenge?.barrier?.(a,b);
  return block&&(!obstacle||block.t<obstacle.t)?block:obstacle;
 }
 function update(dt,{outside,paused=false}){group.visible=outside||active;for(const pot of pots)pot.object.visible=(outside||active)&&!challenge&&!pot.broken;const found=isUnlocked('throwing-sticks-ai');if(found!==unlockSticks){unlockSticks=found;if(!managed){$('outside-pot-game').disabled=!ready||!found;$('outside-pot-game').textContent=found?activityName:course?'Find the throwing sticks for the course':'Find the throwing sticks to practise';}}updateBoard();if(!active||paused||document.hidden){if(active)clearControls();return;}
  played+=dt;
  const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
  if(course&&challenge){
   // Always strafe along the platform, even while looking diagonally.
   const lateral=C.clamp(side+(course.strafe?.()||0),-1,1);
   practice.x=C.clamp(practice.x+lateral*dt*2.65,-2.04,2.04);
  }else if(course){
   practice=course.step(practice,{side,forward,yaw:aim,run:keys.has('ShiftLeft')||keys.has('ShiftRight')||!!sprint?.boost,dt});
  }else if(challenge?.defense?.strafe&&!side&&!forward){
   practice=C.movePractice(practice,challenge.defense.strafe,0,0,dt);
  }else practice=C.movePractice(practice,side,forward,aim,dt);
  if(practice.notice)feedback(practice.notice,4);
  const turn=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*.8;aim=course?aim+turn:C.clamp(aim+turn,-1.42,1.42);elevation=C.clamp(elevation+(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt*.4,-45/radians,60/radians);
  const moving=!!(charging||flights.length||side||forward||course?.strafe?.()||practice.motion?.speed||!practice.grounded||practice.crouched);
  const result=challenge?.update(dt,moving,practice,aimedRunner());
  if(challenge?.celebrating&&!drag&&!turn&&!side&&!forward){
   // Ease the view back to the crowd for the applause.
   const follow=1-Math.exp(-dt*2.2);
   aim+=(Math.atan2(practice.x,8+practice.z)-aim)*follow;
   elevation+=(-.08-elevation)*follow;
  }
  if(result?.restart){
   clearControls();clearTransient();power=aim=0;elevation=chasePitch;
   practice=course.reset();
  }
  if(result?.message)feedback(result.message,2);
  tickRace(moving||shots>0);
  if(feedbackUntil&&performance.now()>feedbackUntil&&!finished()){feedbackUntil=0;$('throw-feedback').textContent='';}
  if(charging){power=C.chargePower((performance.now()-charging.started)/1000,chargeSpeed);}if(heldStick){heldStick.visible=!(challenge&&!course&&finished())&&!challenge?.defense?.blocking;heldStick.rotation.x=-.4-(charging?power*.85:0);}controls();
  // Resolve each stick independently. Only the newest airborne stick drives
  // the shared spin sound. Older impacts must never reset the next charge.
  for(let i=0;i<flights.length;){
   const flight=flights[i];
   const event=C.advance(flight,dt,challenge?.targets??pots,course?(x,z)=>course.floorAt(x,z,flight.position.y+.04):()=>range.position.y+.01,shotBarrier);
   flight.phase=C.spinPhase(flight.time,flight.power);
   const {position,object}=flight,yaw=flight.yaw+flight.phase;
   object.position.set(position.x,event&&!course?Math.max(range.position.y+.04,position.y):position.y,position.z);
   object.quaternion.setFromAxisAngle(up,yaw).multiply(flat);
   if(!event){i++;continue;}
   flights.splice(i,1);
   if(canScore()){
    if(event.type==='hit'){
     if(challenge){hits++;feedback(challenge.hit(event.pot),finished()?20:2);onCue('hit');}
     else breakPot(event.pot,event.point);
    }else{
     if(event.catchStick){
      event.catchStick(object);feedback('');
     }else if(event.shield)feedback(course?'Shield block! Aim for less than 3 seconds or switch runners.':'Shield block! Aim above the shield or throw as the mummy turns.');
     else if(event.type==='obstacle')feedback(course&&!challenge?'Hit the obstacle. Move around it, jump, or aim over it.':'Blocked! Aim higher or move sideways.');
     else miss(flight);
     if(event.catchStick)onCue('catch');
     else if(event.shield)onCue('shield');
     else if(event.type==='obstacle')onCue('wood');
     else onClatter();
    }
   }
   if(!event.catchStick)fallen.push({object,age:0,skid:C.makeSkid(flight),yaw,clattered:event.type==='ground'});
   if(!flights.length)onSpin({active:false});
   controls();
  }
  if(flights.length){
   const flight=flights[flights.length-1],dx=flight.position.x-camera.position.x,dz=flight.position.z-camera.position.z;
   const distance=Math.hypot(dx,dz,flight.position.y-camera.position.y);
   onSpin({active:true,phase:flight.phase,omega:C.spinRate(flight.power),distance,pan:(dx*Math.cos(aim)-dz*Math.sin(aim))/Math.max(1,distance)});
  }
  for(const f of fragments){if(f.settled)continue;f.age+=dt;f.v.y-=C.gravity*dt;f.object.position.addScaledVector(f.v,dt);f.object.rotation.x+=f.spin.x*dt;f.object.rotation.y+=f.spin.y*dt;f.object.rotation.z+=f.spin.z*dt;f.object.updateMatrixWorld(true);const bottom=new T.Box3().setFromObject(f.object).min.y;if(bottom<range.position.y+.025){f.object.position.y+=range.position.y+.025-bottom;f.v.y=Math.abs(f.v.y)*.2;f.v.x*=.75;f.v.z*=.75;f.spin.multiplyScalar(.7);}if(f.age>4){f.settled=true;}}
  for(let i=dust.length-1;i>=0;i--){const d=dust[i];d.age+=dt;const pos=d.object.geometry.attributes.position;for(let j=0;j<pos.count;j++){d.vel[j].y-=dt*.5;pos.setXYZ(j,pos.getX(j)+d.vel[j].x*dt,pos.getY(j)+d.vel[j].y*dt,pos.getZ(j)+d.vel[j].z*dt);}pos.needsUpdate=true;d.object.material.opacity=.55*Math.max(0,1-d.age/1.1);if(d.age>1.1){scene.remove(d.object);d.object.geometry.dispose();d.object.material.dispose();dust.splice(i,1);}}
  for(const pot of pots){if(!pot.tip)continue;pot.tip.age+=dt;const t=Math.min(1,pot.tip.age/.65),angle=(100*Math.PI/180)*(1-Math.pow(1-t,3));pot.object.quaternion.setFromAxisAngle(pot.tip.axis,angle).multiply(pot.tip.start);pot.object.position.y=pot.home.y;pot.object.updateMatrixWorld(true);pot.object.position.y+=pot.home.y-new T.Box3().setFromObject(pot.object).min.y;if(t===1)pot.tip=null;}
  // Retire spent practice sticks, never a live throw or a pot-tipping skid.
  if(lowGraphics()){
   for(let i=0;fallen.length>3&&i<fallen.length;){
    if(!fallen[i].skid.done){i++;continue;}
    scene.remove(fallen[i].object);fallen.splice(i,1);
   }
  }
  for(let i=fallen.length-1;i>=0;i--){const f=fallen[i];f.age+=dt;if(!f.skid.done){const events=C.advanceSkid(f.skid,dt,challenge?[]:pots,()=>range.position.y+.01);for(const event of events){if(event.type==='tip')tipPot(event.pot,f.skid.velocity);if(event.type==='clatter'&&!f.clattered){onClatter();f.clattered=true;}}f.object.position.set(f.skid.position.x,f.skid.position.y,f.skid.position.z);f.yaw+=Math.hypot(f.skid.velocity.x,f.skid.velocity.z)*dt*1.8;f.object.quaternion.setFromAxisAngle(up,f.yaw).multiply(flat);}if(f.age>12){scene.remove(f.object);fallen.splice(i,1);}}
  if(charging&&!canThrow())endCharge(true);
  if(speedRun&&!challenge&&finished())tickRace(true);
  const won=challenge?challenge.complete:!speedRun&&finished();
  if(won&&!announcedWin){announcedWin=true;onCue('trophy');}
 }
 async function init(){const prefix='assets/egypt/games/',files=['throwing-stick-left.glb','throwing-stick-right.glb','practice-pot-01.glb','practice-pot-02.glb','practice-pot-01-shards.glb','practice-pot-02-shards.glb'],loaded=await Promise.all(files.map(file=>loader.loadAsync(prefix+file)));sources.push(loaded[0].scene,loaded[1].scene);potSources.push(loaded[2].scene,loaded[3].scene);shardSources.push(C.shardNodes(loaded[4].scene),C.shardNodes(loaded[5].scene));if(shardSources.some(parts=>parts.length!==12))throw Error('The twelve pot fragments did not load.');// Keep timed targets clear of the low roof, stair treads, crates and fences.
 const positions=speedRun?[[0,-6],[-1.45,-9],[1.32,-13.3],[-.95,-17.1],[1.28,-23.6],[-.2,-28.9]]:null;
 for(const[i,base]of C.targets.entries()){
  const def=positions?{...base,x:positions[i][0],z:positions[i][1]}:base;
  const lift=speedRun&&i===3 ? .8 : 0;
  const object=potSources[i%2].clone(true),scale=1.4;object.scale.setScalar(scale);object.position.set(range.position.x+def.x,range.position.y+.025+lift,range.position.z+def.z);scene.add(object);object.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});const tag=label(Math.round(-def.z)+' m',1);tag.position.set(def.x,1.32+lift,def.z);range.add(tag);pots.push({...def,variant:i%2,scale,object,tag,bounds:new T.Box3().setFromObject(object),home:object.position.clone(),broken:false,toppled:false});}ready=true;if(!managed)$('outside-pot-game').disabled=!unlockSticks;guide.visible=landing.visible=false;controls();}
 // Sample the live round on demand. No target, character or score references
 // escape to the playtester. Time advances only on unpaused simulation frames.
 let played=0;
 function readRound(){
  if(!active)return null;
  const targets=[];
  for(const [index,target] of (challenge?.targets??pots).entries()){
   if(target.broken||target.toppled)continue;
   const {min,max}=target.bounds;
   targets.push({index,blocking:!!target.blocking,x:(min.x+max.x)/2,y:(min.y+max.y)/2,z:(min.z+max.z)/2});
  }
  return {played,shots,hits,count:challenge?.count??pots.length,targets,aim,elevation,power,
   defense:challenge?.defense?.status,blocking:challenge?.defense?.blocking,
   charging:!!charging,inFlight:flights.length,ready:canThrow(),state:challenge?.state,wave:challenge?.wave,
   complete:challenge?challenge.complete:speedRun?!!timedFinish:finished(),timedFinish,
   eye:{x:camera.position.x,y:camera.position.y,z:camera.position.z},aspect:camera.aspect,fov:camera.fov,
   x:practice.x,distance:-practice.z,grounded:practice.grounded,crouched:practice.crouched};
 }
 return{init,start,update,updateCamera,target,aimAt,readRound,get touchHints(){return touchHints;},pause:clearControls,get floorY(){return range.position.y+.01;},get ready(){return ready;},get challenge(){return challenge;},get timedFinish(){return timedFinish;},get clock(){return clock();},get potsDone(){return finished();},get ui(){return ui;},get movement(){return course?{...practice,x:range.position.x+practice.x,z:range.position.z+practice.z,feet:range.position.y+practice.feet,yaw:aim}:null;},interact(p){const item=target(p);if(!item)return false;item.action();return true;},get active(){return active;},get inspectionGroup(){return challenge?.defense?.shield?.visible?challenge.defense.shield:heldStick;},colliders,exit,cancelCharge:()=>endCharge(true)};
}};
})(window);
