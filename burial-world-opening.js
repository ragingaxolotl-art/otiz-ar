/* Character actions on the actual game objects. The older study viewer is retained. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./burial-character-action.js'));else root.BurialWorldOpening=factory(root.BurialCharacterAction);})(typeof window==='object'?window:globalThis,function(Character){'use strict';
 const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 function create({THREE:T,scene=null,camera,clearing=null,burialLayers,actorProvider,groundHeight=()=>0,pause=()=>{},resume=()=>{},onStatus=()=>{},onComplete=()=>{},sound=()=>{}}){
  let active=false,loading=false,pending=null,resolveOpen,rejectOpen,steps=[],stepIndex=0,elapsed=0,pose=null,focus=null,result=null,lastCamera=null,clock=0,paused=false,speed=1.5,controls=null;const completed=new Map(),snapshots=[],v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),box=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o);};
  const corners=b=>[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.z,b.max.z].map(z=>v(x,y,z))));
  function remember(o){if(snapshots.some(s=>s.o===o))return;snapshots.push({o,parent:o.parent,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),visible:o.visible});}
  function place(o,world){o.position.copy(o.parent?o.parent.worldToLocal(world.clone()):world);o.updateWorldMatrix(false,true);}
  function add(duration,update,begin=()=>{},end=()=>{}){steps.push({duration,update,begin,end});}
  function animateBody(options){pose.pose({...options,clock});}
  const angle=(from,to,t)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*t;
  function turn(goal){let from,to,difference,clip;const step={duration:1,begin(){from=pose.actor.rotation.y;to=typeof goal==='function'?goal():goal;difference=Math.atan2(Math.sin(to-from),Math.cos(to-from));clip=difference>=0?'Idle_Turn_Left':'Idle_Turn_Right';step.duration=Math.abs(difference)<.08?.12:pose.motion.duration(clip);onStatus('Turning toward the next grip…');},update(t){animateBody({position:pose.actor.position.clone(),yaw:angle(from,to,ease(t)),clip,clipTime:t*pose.motion.duration(clip),clipWeight:Math.min(1,Math.abs(difference)/1.6),normalizeHeading:true,curl:.04});},end(){}};steps.push(step);}
  function walk(to,yaw,waypoints=[]){let from,length,curve;turn(()=>{const d=(waypoints[0]||to).clone().sub(pose.actor.position);return Math.atan2(d.x,d.z);});const step={duration:1,begin(){from=pose.actor.position.clone();curve=new T.CatmullRomCurve3([from,...waypoints,to],false,'centripetal');length=curve.getLength();step.duration=Math.max(.5,length/.75+.30);onStatus(waypoints.length?'Walking around the open door to the next grip…':'Walking to the next grip…');},update(t){const amount=travelRamp(t),point=curve.getPointAt(amount),direction=curve.getTangentAt(amount);point.y=groundHeight(point.x,point.z);animateBody({position:point,yaw:Math.atan2(direction.x,direction.z),clip:'Walking',clipTime:length*amount/1.45*1.033333,clipWeight:Math.min(1,t*9,(1-t)*9),loop:true,curl:.04});},end(){}};steps.push(step);turn(yaw);}
  function travelRamp(t){const ramp=.08;return t<ramp?t*t/(2*ramp*(1-ramp)):t>1-ramp?1-(1-t)*(1-t)/(2*ramp*(1-ramp)):(t-ramp/2)/(1-ramp);}
  function cameraView(dt=0){if(!focus)return;const target=focus.target,front=focus.front,side=v(front.z,0,-front.x),distance=focus.distance*Math.max(1,.95/camera.aspect),desired=target.clone().addScaledVector(front,distance*.98).addScaledVector(side,distance*.16);desired.y=target.y+distance*(focus.elevation??.23);camera.position.lerp(desired,dt?1-Math.exp(-dt*4):1);const q=camera.quaternion.clone();camera.lookAt(target);if(dt)camera.quaternion.slerpQuaternions(q,camera.quaternion.clone(),1-Math.exp(-dt*5));camera.updateMatrixWorld(true);}
  function reviewControls(){if(typeof document==='undefined')return;if(!controls){controls=document.createElement('div');controls.style.cssText='position:fixed;bottom:85px;left:50%;transform:translateX(-50%);z-index:1000;display:flex;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);width:max-content;gap:8px;padding:8px;background:#19232de8;border-radius:8px;color:white';controls.setAttribute('aria-label','Opening animation playback');const button=document.createElement('button');button.textContent='Pause';button.onclick=()=>{paused=!paused;button.textContent=paused?'Resume':'Pause';};const select=document.createElement('select');select.setAttribute('aria-label','Animation speed');for(const [value,label]of [[1.5,'1.5× speed'],[1,'Normal speed'],[.5,'Half speed'],[.25,'Quarter speed']]){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}select.onchange=()=>speed=Number(select.value);const skipStep=document.createElement('button');skipStep.textContent='Skip step';skipStep.onclick=()=>skip(false);const skipAll=document.createElement('button');skipAll.textContent='Skip cutscene';skipAll.onclick=()=>skip(true);controls.append(button,select,skipStep,skipAll);document.body.append(controls);}const reveal=active;
   document.body.classList.toggle('shrine-reveal',reveal);
   controls.id='burial-playback';
   controls.style.bottom=reveal?'12px':'85px';
   controls.hidden=!active;controls.style.display=active?'flex':'none';controls.querySelector('button').textContent=paused?'Resume':'Pause';}
  // The clearing runs from the pot range on the left to the course on the
  // right. +Z leads back to the tomb. The open doors face the middle aisle.
  let clearShadows;
  function groundShadows(){
   // Soft ground shadows keep the height of the floating shells readable
   // on devices where real-time shadow maps are disabled.
   const plane=new T.PlaneGeometry(1,1);
   const shade=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 at;
     void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 at;
     void main(){vec2 d=abs(at);float edge=length(d*d);
      gl_FragColor=vec4(.14,.08,.035,.32*(1.-smoothstep(.12,1.,edge)));}`
   });
   const shadows=new T.Group();
   scene?.add(shadows);
   clearShadows=()=>{shadows.removeFromParent();plane.dispose();shade.dispose();};
   function shadow(size){
    const mesh=new T.Mesh(plane,shade);
    shadows.add(mesh);
    mesh.rotation.x=-Math.PI/2;
    mesh.scale.set(size.x*1.6,size.z*1.55,1);
    return (p,yaw=0,visible=true)=>{
     mesh.visible=visible;
     mesh.position.set(p.x,groundHeight(p.x,p.z)+.045,p.z);
     mesh.rotation.z=yaw;
    };
   }
   return shadow;
  }
  function revealShrines(restoring=false){
   const {x,z,length}=clearing,ground=groundHeight(x,z);
   // The range extends into the old clearing. Leave 65 cm between
   // its right edge and the back of the 5.265 m outer shrine.
   const {practiceOrigin,practiceWidth}=typeof window==='undefined'?require('./pot-game-core.js'):window.PotGameCore;
   const near=z+length/2,rowX=practiceOrigin.x+practiceWidth/2+5.265/2+.65;
   // Leave a walking aisle beyond the open door leaves. The coffins
   // and their loose finds subsequently land relative to this case.
   const caseX=rowX+7.5,caseZ=near-3.6;
   const shrines=burialLayers.shrineObjects,stone=burialLayers.stoneObjects;
   const lid=stone.find(o=>o.userData.stoneLid||o.name==='stone-sarcophagus-lid');
   if(shrines.length!==4||!lid)throw Error('Incomplete shrine assembly');
   const cargo=[...stone,burialLayers.coffinObject].map(o=>({o,home:o.getWorldPosition(v())}));
   const caseBox=new T.Box3();
   for(const o of stone)caseBox.union(box(o));
   const caseCenter=caseBox.getCenter(v());
   const caseDelta=v(caseX-caseCenter.x,groundHeight(caseX,caseZ)-caseBox.min.y,caseZ-caseCenter.z);
   const shells=shrines.map((o,i)=>{
    const hinges=['left','right'].map(side=>o.getObjectByName('shrine-door-'+side+'-hinge'));
    if(hinges.some(h=>!h))throw Error('Shrine '+(i+1)+' is missing its hinged doors');
    if(!restoring)hinges.forEach(remember);
    const bounds=box(o),home=o.getWorldPosition(v()),rowZ=near-3.4-i*(length-7)/3;
    const end=v(rowX,groundHeight(rowX,rowZ)+home.y-bounds.min.y,rowZ);
    // The shell has a floor. Slide it off the stack through the doorway
    // before climbing or turning, allowing for the full open door leaves.
    const inner=i<3?box(shrines[i+1]):caseBox;
    const clear=inner.max.z-bounds.min.z+bounds.getSize(v()).x*.55+.4;
    return {o,home,hinges,end,clear,yaw:o.rotation.y};
   });
   if(restoring){
    for(const {o,hinges,end} of shells){
     hinges[0].rotation.y=-Math.PI*.53;
     hinges[1].rotation.y=Math.PI*.53;
     o.rotation.y=Math.PI/2;
     place(o,end);
    }
    for(const {o,home} of cargo)place(o,home.add(caseDelta));
    return;
   }
   const actor=v(x+1.6,0,z-5.25);
   actor.y=groundHeight(actor.x,actor.z);
   const yaw=Math.atan2(x-actor.x,z-actor.z);
   result={kind:'shrines',index:0,next:lid,front:v(0,0,-1),nextStage:4};
   const shadow=groundShadows();
   for(const s of shells)s.shadow=shadow(box(s.o).getSize(v()));
   const caseShadow=shadow(caseBox.getSize(v()));
   shadow(v(.55,0,.48))(actor);
   const spacing=2.65,release=spacing*3+2.45;
   function frame(time){
    const float=.88*ease(time/1.45)+.06*Math.sin(time*2.5)*ease(time/1.45);
    for(const [i,s]of shells.entries()){
     const t=time-i*spacing;
     const open=ease((t-.25)/.95),slide=ease((t-1.2)/1.2);
     const fly=ease((t-2.4)/2.85),land=ease((t-4.35)/.9);
     s.hinges[0].rotation.y=-open*Math.PI*.53;
     s.hinges[1].rotation.y=open*Math.PI*.53;
     s.o.rotation.y=angle(s.yaw,Math.PI/2,ease((t-3.05)/1.55));
     const p=s.home.clone();
     p.x+=(s.end.x-p.x)*fly;
     p.z+=s.clear*slide;
     p.z+=(s.end.z-p.z)*ease((t-3.05)/2.2);
     p.y+=float+2.4*Math.sin(Math.PI*fly);
     p.y+=(s.end.y-p.y)*land;
     place(s.o,p);
     s.shadow(p,s.o.rotation.y,i===0||t>-.8);
    }
    const transfer=ease((time-release)/2.55);
    const delta=caseDelta.clone().multiplyScalar(transfer);
    delta.y+=float*(1-transfer)+.75*Math.sin(Math.PI*transfer);
    for(const {o,home}of cargo)place(o,home.clone().add(delta));
    caseShadow(caseCenter.clone().add(delta),0,time>release-1);
    const look=ease(time/.95)*(1-ease((time-release)/2.2));
    animateBody({position:actor,yaw,curl:.05,lookUp:.48*look,lookSide:-.4*ease((time-2.4)/2)*look});
    // Start at shoulder height, then crane up to show the entire row.
    const reaction=ease((time-.4)/1.45),wide=ease((time-2.1)/5.6),finish=ease((time-release)/2.6);
    const target=v(x+1.5,ground+1.22,z-4.5)
     .lerp(v(x+.4,ground+1.7,z-1.6),reaction)
     .lerp(v((rowX+caseX)/2,ground+1.3,z+1+finish*2),wide);
    const offset=v(2.95,-.15,.15).lerp(v(4.9,0,-5.4),reaction)
     .lerp(v(14,11,-7+finish*5),wide);
    offset.multiplyScalar(Math.max(1,1.35/camera.aspect)*.73/Math.tan(camera.fov*Math.PI/360));
    camera.position.copy(target).add(offset);camera.lookAt(target);camera.updateMatrixWorld(true);
   }
   focus=null;
   frame(0);
   for(let i=0;i<4;i++)add(spacing,t=>frame((i+t)*spacing),()=>onStatus('Opening shrine '+(i+1)+' of 4…'));
   add(3.25,t=>frame(4*spacing+t*3.25),()=>onStatus('The sealed sarcophagus moves to the front of the clearing.'));
  }
  function shrine(index){
   const current=burialLayers.shrineObjects[index],hinges=['shrine-door-left-hinge','shrine-door-right-hinge'].map(n=>current.getObjectByName(n));if(hinges.some(h=>!h))throw Error('Shrine '+(index+1)+' is missing its hinged doors');
   const outer=box(current),center=outer.getCenter(v()),front=v(0,0,1).transformDirection(current.matrixWorld),side=v(front.z,0,-front.x),floor=groundHeight(center.x,center.z),yaw=Math.atan2(-front.x,-front.z);
   focus={target:center.clone().addScaledVector(front,.7),front,distance:Math.max(5,outer.getSize(v()).length()*.95)};focus.target.y=floor+1.3;result={kind:'shrine',index,doors:[],pullClearance:0};
   const starting=center.clone().addScaledVector(front,outer.getSize(v()).z*.5+1.1);starting.y=groundHeight(starting.x,starting.z);animateBody({position:starting,yaw,curl:.04});
   let previousDoor=null;
   for(const [i,hinge]of hinges.entries()){
    remember(hinge);const home=hinge.quaternion.clone(),leaf=box(hinge),contact=leaf.getCenter(v());contact.y=Math.max(leaf.min.y+.25,Math.min(leaf.max.y-.2,floor+1.18));contact.addScaledVector(front,.025);const local=hinge.worldToLocal(contact.clone()),sign=i===0?-1:1,handSide=i===0?'Left':'Right',initial=contact.clone().addScaledVector(front,.46);initial.y=groundHeight(initial.x,initial.z);const route=previousDoor?[previousDoor.tip.clone().addScaledVector(previousDoor.axis,.7).addScaledVector(previousDoor.normal,.5),previousDoor.tip.clone().addScaledVector(previousDoor.axis,.7).addScaledVector(previousDoor.normal,-.5)]:[];route.forEach(p=>p.y=groundHeight(p.x,p.z));walk(initial,yaw,route);
    const hingePoint=hinge.getWorldPosition(v()),arc=initial.clone().sub(hingePoint),arcRadius=Math.hypot(arc.x,arc.z);let handGoal=contact.clone(),actorPoint=initial.clone(),facing=yaw;
    function doorPose(weight,turn,phase,motionTime=0){hinge.quaternion.copy(home).multiply(new T.Quaternion().setFromAxisAngle(v(0,1,0),turn));hinge.updateWorldMatrix(false,true);handGoal=hinge.localToWorld(local.clone());actorPoint=arc.clone().applyAxisAngle(v(0,1,0),turn).add(hingePoint);actorPoint.y=groundHeight(actorPoint.x,actorPoint.z);const look=handGoal.clone().sub(actorPoint);facing=Math.atan2(look.x,look.z);animateBody({position:actorPoint,yaw:facing,clip:phase==='reach'?'Step_Forward_and_Push':'Pull_Heavy_Object',clipTime:phase==='reach'?.15+.62*weight:motionTime,clipWeight:phase==='reach'?.65: .7,loop:phase!=='reach',lean:-.025,curl:.12*weight,contactPlane:{point:handGoal,normal:handGoal.clone().sub(actorPoint).setY(0).normalize()}});pose.hand(handSide,handGoal,'pull',weight);}
    add(.85,t=>doorPose(ease(t),0,'reach'),()=>onStatus('Reaching for the '+(i===0?'left':'right')+' shrine door…'));
    add(.25,()=>doorPose(1,0,'reach'),()=>onStatus('Taking the weight of the door…'));
    const cycles=Math.max(1,Math.round(arcRadius*Math.PI*.56/pose.motion.stride('Pull_Heavy_Object'))),sourceTime=cycles*pose.motion.duration('Pull_Heavy_Object'),sourceDistance=pose.motion.distanceAt('Pull_Heavy_Object',sourceTime);add(sourceTime+.5,t=>{const motionTime=sourceTime*travelRamp(t),amount=Math.max(0,Math.min(1,pose.motion.distanceAt('Pull_Heavy_Object',motionTime)/sourceDistance));doorPose(1,sign*amount*Math.PI*.56,'open',motionTime);},()=>onStatus('Opening the '+(i===0?'left':'right')+' door…'),()=>result.doors.push({side:handSide,angleRadians:sign*Math.PI*.56}));
    add(.5,t=>{animateBody({position:actorPoint,yaw:facing,clip:'Idle_11',curl:.12*(1-ease(t))});pose.hand(handSide,handGoal,'pull',1-ease(t));},()=>onStatus('Releasing the door before changing grip…'));
    const closedAxis=contact.clone().sub(hingePoint).setY(0).normalize(),extent=Math.max(...corners(leaf).map(p=>p.sub(hingePoint).dot(closedAxis))),openAxis=closedAxis.clone().applyAxisAngle(v(0,1,0),sign*Math.PI*.56),normal=front.clone().applyAxisAngle(v(0,1,0),sign*Math.PI*.56);previousDoor={tip:hingePoint.clone().addScaledVector(openAxis,extent),axis:openAxis,normal};
   }
   const contents=[...burialLayers.shrineObjects.slice(index+1),...burialLayers.stoneObjects,burialLayers.coffinObject].filter(Boolean),outerFront=Math.max(...corners(outer).map(p=>p.dot(front))),inner=new T.Box3();contents.forEach(o=>inner.union(box(o)));
   const rear=Math.min(...corners(inner).map(p=>p.dot(front))),travel=Math.max(.5,outerFront-rear+.4),homes=contents.map(o=>o.getWorldPosition(v()));contents.forEach(remember);
   const next=burialLayers.shrineObjects[index+1]||null,nextBox=next?box(next):inner,grip=nextBox.getCenter(v()),near=Math.max(...corners(nextBox).map(p=>p.dot(front)));grip.addScaledVector(front,near-grip.dot(front));grip.y=Math.min(nextBox.max.y-.15,floor+1.16);const fromFocus=focus.target.clone(),initial=grip.clone().addScaledVector(front,.46);initial.y=groundHeight(initial.x,initial.z);const exitRoute=[previousDoor.tip.clone().addScaledVector(previousDoor.axis,.7).addScaledVector(previousDoor.normal,.5),previousDoor.tip.clone().addScaledVector(previousDoor.axis,.7).addScaledVector(previousDoor.normal,-.5)];exitRoute.forEach(p=>p.y=groundHeight(p.x,p.z));walk(initial,yaw,exitRoute);
   let point=initial.clone(),delta=v(),rise=0,lastPullTime=0;
   function pullPose(weight,distance,motionTime=lastPullTime){lastPullTime=motionTime;animateBody({position:point,yaw,clip:'Pull_Heavy_Object',clipTime:motionTime,clipWeight:weight,loop:true,curl:.13*weight,contactPlane:{point:grip.clone().add(delta).add(v(0,rise,0)),normal:front.clone().negate()}});for(const [i,sideName]of ['Left','Right'].entries())pose.hand(sideName,grip.clone().add(delta).add(v(0,rise,0)).addScaledVector(side,i===0?-.22:.22),'pull',weight);}
   add(.9,t=>pullPose(ease(t),0),()=>onStatus('Gripping the enclosed layers before pulling them clear…'));
   add(.35,()=>pullPose(1,0),()=>onStatus('Bracing before the heavy pull…'));
   // Distance drives the Mixamo loop: every authored backward stride moves the load 26.85 cm.
   const pullCycles=Math.ceil(travel/pose.motion.stride('Pull_Heavy_Object')),pullSourceTime=pullCycles*pose.motion.duration('Pull_Heavy_Object'),pullDistance=pose.motion.distanceAt('Pull_Heavy_Object',pullSourceTime),pullDuration=pullSourceTime+.5;
   add(pullDuration,t=>{const motionTime=pullSourceTime*travelRamp(t),amount=Math.max(0,Math.min(1,pose.motion.distanceAt('Pull_Heavy_Object',motionTime)/pullDistance));delta=front.clone().multiplyScalar(travel*amount);const nextCenter=center.clone().add(delta);rise=groundHeight(nextCenter.x,nextCenter.z)-floor;contents.forEach((o,i)=>place(o,homes[i].clone().add(delta).add(v(0,rise,0))));point=initial.clone().add(delta);point.y=groundHeight(point.x,point.z);pullPose(1,travel*amount,motionTime);focus.target.copy(fromFocus).addScaledVector(delta,.65);},()=>onStatus('Pulling the contents fully through the open doors…'),()=>{const moved=new T.Box3();contents.forEach(o=>moved.union(box(o)));result.pullClearance=Math.min(...corners(moved).map(p=>p.dot(front)))-outerFront;result.travel=travel;if(result.pullClearance<.3)throw Error('Contents did not clear the open shrine');});
   add(.7,t=>pullPose(1-ease(t),travel),()=>onStatus('Settling the load and releasing the grip…'));add(.35,()=>animateBody({position:point,yaw,curl:.04}));result.next=next||burialLayers.coffinObject;result.front=front;
  }
  function stone(){
   const lid=burialLayers.stoneObjects.find(o=>o.userData.stoneLid||o.name==='stone-sarcophagus-lid');if(!lid)throw Error('Separate stone lid is missing');remember(lid);const body=new T.Box3();burialLayers.stoneObjects.filter(o=>o!==lid).forEach(o=>body.union(box(o)));const lidBox=box(lid),size=lidBox.getSize(v()),center=lidBox.getCenter(v()),home=lid.getWorldPosition(v()),orientation=lid.getWorldQuaternion(new T.Quaternion()),front=v(0,0,-1),floor=groundHeight(center.x,center.z);
   const near=lidBox.min.z,initial=v(center.x,floor,near-.36),push=.14,rise=.065,tipLine=body.max.z+.035,tipTravel=tipLine-center.z+.035;focus={target:center.clone(),front,distance:5.3};result={kind:'stone',index:4,lidHorizontalTravel:0,lidCleared:false,next:burialLayers.coffinObject,front};
   function hands(t,amount,height){const point=initial.clone().add(v(0,0,amount*.55));point.y=groundHeight(point.x,point.z);animateBody({position:point,yaw:0,clip:'Female_Bend_Over_Pick_Up_Inspect',clipTime:2.65+.65*t,clipWeight:.65,lean:.12,crouch:.045,plantFeet:true,footOrigin:initial,curl:.12*t});for(const [i,s]of ['Left','Right'].entries()){const goal=v(center.x+(i===0?.24:-.24),lidBox.min.y+height,near+.025+amount),rest=point.clone().add(v(i===0?.25:-.25,1.05,.18));pose.hand(s,goal,'lift',t);}}
   add(.85,t=>hands(ease(t),0,0),()=>onStatus('Gripping beneath the stone lid with both hands…'));
   add(1.05,t=>{const y=rise*ease(t);place(lid,home.clone().add(v(0,y,0)));hands(1,0,y);},()=>onStatus('Lifting the stone lid clear of the rim…'));
   add(.8,t=>{const amount=push*ease(t);place(lid,home.clone().add(v(0,rise,amount)));hands(1,amount,rise);},()=>onStatus('Shoving the raised lid away from the opening…'));
   add(1.15,t=>{const amount=push+(tipTravel-push)*ease(t);place(lid,home.clone().add(v(0,rise,amount)));hands(1-ease(t),push,rise);},()=>{onStatus('Hands released · the lid slides over the far rim…');sound('scrape',0);});
   // Swing round to the side as the stone lid tips away. Keep the approach
   // direction for the next interaction independent of the camera orbit.
   function orbit(t){
    const u=ease(t),angle=u*Math.PI/2;
    focus.front=v(Math.sin(angle),0,-Math.cos(angle));
    focus.elevation=.23+.21*u;
   }
   let pivot,local;
   add(1.5,t=>{orbit(t*1.5/2.3);const q=new T.Quaternion().setFromAxisAngle(v(1,0,0),Math.PI*.5*ease(t));lid.quaternion.copy(q.clone().multiply(orientation));place(lid,local.clone().applyQuaternion(q).add(pivot));const b=box(lid);if(b.min.y<floor+.025)place(lid,lid.getWorldPosition(v()).add(v(0,floor+.025-b.min.y,0)));hands(0,push,rise);},()=>{onStatus('The stone lid tips completely off the case…');pivot=v(center.x,lidBox.min.y+rise,tipLine);local=lid.getWorldPosition(v()).sub(pivot);sound('drop',0);});
   let dropStart;
   add(.8,t=>{orbit((1.5+t*.8)/2.3);const point=dropStart.clone();point.z+=size.y*.6*ease(t);point.y-=.65*ease(t);place(lid,point);const b=box(lid);if(b.min.y<floor+.025)place(lid,lid.getWorldPosition(v()).add(v(0,floor+.025-b.min.y,0)));hands(0,push,rise);},()=>{dropStart=lid.getWorldPosition(v());},()=>{const b=box(lid),needed=body.max.z+.12-b.min.z;if(needed>0)place(lid,lid.getWorldPosition(v()).add(v(0,0,needed)));result.lidHorizontalTravel=lid.getWorldPosition(v()).distanceTo(home);result.lidCleared=box(lid).min.z>body.max.z+.1;result.lidRise=rise;if(!result.lidCleared)throw Error('Stone lid has not cleared the case');});
   liftCoffins(body,initial);
  }
  function liftCoffins(stoneBox,actor,restoring=false){
   const coffin=burialLayers.coffinObject,home=coffin.getWorldPosition(v());
   const bounds=box(coffin),size=bounds.getSize(v()),center=bounds.getCenter(v());
   const landing=center.clone();
   // Leave the explorer's side of the case clear. Only move the intact
   // assembly sideways once its base has cleared the rim and the explorer.
   landing.x=actor.x+size.x/2+1.65;
   landing.z=stoneBox.min.z-.55-size.z/2;
   const sand=groundHeight(landing.x,landing.z);
   landing.y=sand+size.y/2+.01;
   if(restoring)return place(coffin,home.add(landing).sub(center));
   const startTarget=focus.target.clone();
   const high=Math.max(stoneBox.max.y+.48,actor.y+2.14)+size.y/2;
   const shadow=groundShadows();
   const shade=shadow(size);
   shadow(stoneBox.getSize(v()))(stoneBox.getCenter(v()));
   shadow(v(.55,0,.48))(actor);
   function frame(rise,travel,descend){
    const point=center.clone().lerp(landing,travel);
    point.y=center.y+(high-center.y)*rise+.12*Math.sin(Math.PI*travel)+(landing.y-high)*descend;
    place(coffin,home.clone().add(point).sub(center));
    shade(point,0,point.x>stoneBox.max.x+size.x*.42);
    animateBody({position:actor,plantFeet:true,crouch:.045,curl:.05,
     lookUp:.52*rise-.95*descend,lookSide:1.12*travel});
    focus.target.copy(startTarget).lerp(point,.45+.45*descend);
    focus.distance=5.3+.55*rise-2.15*descend;
    focus.elevation=.44-.22*rise+.28*descend;
   }
   add(1.05,t=>frame(ease(t),0,0),()=>onStatus('The nested coffins rise above the stone rim.'));
   add(1.32,t=>frame(1,ease(t),0),()=>onStatus('The coffins float clear of the sarcophagus.'));
   add(1.15,t=>frame(1,1,ease(t)),()=>onStatus('The outermost coffin settles on the sand.'),()=>{
    // Return to a three-quarter view of the lid, clear of the nearby table.
    result.front=v(.85,0,-.53).normalize();
    const moved=box(coffin);
    result.coffinClearance=stoneBox.min.z-moved.max.z;
    result.coffinsOutsideStone=result.coffinClearance>.4;
    if(!result.coffinsOutsideStone)throw Error('Nested coffins have not cleared the stone case');
   });
   add(.38,()=>frame(1,1,1));
  }
  function finish(error){if(!pending)return;const index=result?.index;let failure=error;try{if(!failure){const next=box(result.next),center=next.getCenter(v()),size=next.getSize(v()),point=center.clone().addScaledVector(result.front,Math.max(size.x,size.z)*.55+1.5);point.y=groundHeight(point.x,point.z);onComplete(point,center);completed.set(index,result.nextStage??index+1);}}catch(e){failure=e;}try{if(failure)for(const s of snapshots){if(s.o.parent!==s.parent)s.parent?.add(s.o);s.o.position.copy(s.p);s.o.quaternion.copy(s.q);s.o.scale.copy(s.s);s.o.visible=s.visible;}}finally{clearShadows?.();clearShadows=null;pose?.restore();active=false;loading=false;reviewControls();burialLayers.setOpeningActive?.(false);if(lastCamera){camera.position.copy(lastCamera.p);camera.quaternion.copy(lastCamera.q);}const resolve=resolveOpen,reject=rejectOpen;pending=null;resolveOpen=rejectOpen=null;resume();if(failure)reject?.(failure);else resolve?.(completed.get(index));}}
  function beginStep(step){if(!step.started){step.started=true;step.begin();}}
  function skip(all=true){if(!active)return;if(all)result.skipped=true;try{do{const step=steps[stepIndex];beginStep(step);clock+=Math.max(0,step.duration-elapsed);step.update(1);step.end();stepIndex++;elapsed=0;}while(all&&stepIndex<steps.length);if(stepIndex===steps.length)finish();else{beginStep(steps[stepIndex]);steps[stepIndex].update(0);cameraView();}}catch(error){finish(error);}}
  function update(dt){if(!active||paused)return;try{let remaining=Math.max(0,Math.min(dt,.1))*speed;while(remaining>0&&stepIndex<steps.length){const step=steps[stepIndex];beginStep(step);const advance=Math.min(remaining,step.duration-elapsed);elapsed+=advance;clock+=advance;remaining-=advance;step.update(Math.min(1,elapsed/step.duration));if(elapsed>=step.duration-1e-8){step.end();stepIndex++;elapsed=0;}}cameraView(dt);if(stepIndex===steps.length)finish();}catch(error){finish(error);}}
  async function open(index){if(completed.has(index))return completed.get(index);if(pending)return pending;if(index<0||index>4)throw Error('Unknown burial layer');pending=new Promise((resolve,reject)=>{resolveOpen=resolve;rejectOpen=reject;});loading=true;snapshots.length=0;result={index};lastCamera=null;const promise=pending;try{onStatus('Preparing the Adventurer opening animation…');const data=await actorProvider();pose=pose||Character.create({THREE:T,actorData:data});lastCamera={p:camera.position.clone(),q:camera.quaternion.clone()};snapshots.length=0;steps=[];stepIndex=elapsed=clock=0;paused=false;[...burialLayers.shrineObjects,...burialLayers.stoneObjects,burialLayers.coffinObject].filter(Boolean).forEach(remember);burialLayers.setWorldOpening?.(true);burialLayers.setOpeningActive?.(true);pause();active=true;loading=false;if(clearing&&index===0)revealShrines();else if(index<4)shrine(index);else stone();reviewControls();cameraView();}catch(error){finish(error);}return promise;}
  // Reuse the cutscene's landing positions without playing it or changing
  // the camera. The collection puts the empty cases and lids on display.
  function restore(stage){
   if(stage<4)return;
   burialLayers.setWorldOpening(true);
   revealShrines(true);
   completed.set(0,4);
   if(stage<5)return;
   const body=new T.Box3(),actor=v();
   for(const part of burialLayers.stoneObjects){
    if(part.userData.stoneLid)box(part).getCenter(actor);
    else body.union(box(part));
   }
   liftCoffins(body,actor,true);
   completed.set(4,5);
  }
  return{open,restore,update,skip,skipStep:()=>skip(false),get active(){return active;},get busy(){return active||loading;},get lastResult(){return result;},setPaused(value){paused=!!value;},setSpeed(value){if([.25,.5,1,1.5].includes(value))speed=value;},get paused(){return paused;},get usedClips(){return pose?.usedClips||[];},get phase(){return active?stepIndex:loading?'loading':'idle';}};
 }
 return{create};
});
