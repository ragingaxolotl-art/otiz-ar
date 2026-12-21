(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombCore=api;})(typeof window==='object'?window:globalThis,function(){
  function deadzone(value,zone=.18){if(!Number.isFinite(value)||Math.abs(value)<=zone)return 0;return Math.sign(value)*(Math.abs(value)-zone)/(1-zone);}
  function input(pad,pickButton=1){const axis=(i)=>deadzone(pad?.axes?.[i]||0);const down=(i)=>!!pad?.buttons?.[i]?.pressed;return{side:axis(0)+(down(15)?1:0)-(down(14)?1:0),forward:(-axis(1)||0)+(down(12)?1:0)-(down(13)?1:0),turn:axis(2),look:axis(3),pick:down(pickButton),putBack:down(pickButton===0?1:0),home:down(9),spinLeft:down(2),spinRight:down(3),jump:down(3),previous:down(4),next:down(5),precision:down(6),inspect:down(7),help:down(8),recenter:down(10),resetObject:down(11)};}
  function movement(side,forward,yaw,speed,dt){const length=Math.hypot(side,forward);if(length>1){side/=length;forward/=length;}const step=speed*Math.min(Math.max(dt,0),.05);return{x:(side*Math.cos(yaw)-forward*Math.sin(yaw))*step,z:(-side*Math.sin(yaw)-forward*Math.cos(yaw))*step};}
  function rising(now,before){return !!now&&!before;}
  function forwardSprint(state,forward,time,cancel=false){
    if(cancel)return{down:false,lastTap:-Infinity,boost:false,multiplier:1};
    let down=!!state?.down,lastTap=state?.lastTap??-Infinity,boost=!!state?.boost;
    if(forward<=.2){down=false;boost=false;}
    else if(forward>=.55&&!down){down=true;boost=time-lastTap>=0&&time-lastTap<=300;lastTap=boost?-Infinity:time;}
    return{down,lastTap,boost,multiplier:boost?2:1};
  }
  function locomotionSpeed({outside=false,running=false,precision=false,crouched=false}={}){
    if(precision)return .4;
    return running&&!crouched?(outside?4.8:3.2):(outside?2.2:.95);
  }
  // The supplied Adventurer's run has two footfalls in its 0.6333-second loop.
  function runningGait(speed){const rate=Math.max(.85,Math.min(1.25,speed/3.2)),cadence=2/.633333*rate;return{rate,cadence,stride:Math.max(.05,speed/cadence)};}
  function locomotionStep(previous,dt,{distance=0,running=false,grounded=true,crouched=false,enabled=true,immersive=false,reducedMotion=false,holding=false}={}){
    const step=Math.max(0,Math.min(.05,dt)),speed=step>0&&Number.isFinite(distance)&&distance>=0&&distance<.5?distance/step:0;
    const active=enabled&&running&&grounded&&!crouched&&!holding&&speed>.08,gait=runningGait(speed),effects=enabled&&!immersive&&!reducedMotion&&!holding;
    const blend=effects?((previous?.blend||0)+((active?1:0)-(previous?.blend||0))*(1-Math.exp(-14*step))):0;
    const phase=((previous?.phase||0)+(active?distance/gait.stride*Math.PI*2:0))%(Math.PI*4);
    return{speed,running:active,blend,phase,playbackRate:active?gait.rate:Math.max(.55,Math.min(1.7,speed/.95)),stride:active?gait.stride:.62,
      x:Math.sin(phase*.5)*.009*blend,y:Math.sin(phase)*.026*blend,roll:Math.sin(phase*.5)*.004*blend,fov:5*blend};
  }
  // Space distinguishes a crouch hold from a jump tap; release never jumps after a hold.
  function spaceGesture(state,event,time,crouched,holdMs=280){
    if(event==='cancel')return{state:null,action:null};
    if(event==='down')return{state:state?.down?state:{down:true,since:time,held:false,wasCrouched:!!crouched},action:null};
    if(!state?.down)return{state:null,action:null};
    const held=state.held||time-state.since>=holdMs;
    if(event==='tick')return{state:{...state,held},action:held&&!state.held?'crouch':null};
    if(event==='up')return{state:null,action:held?'crouch':state.wasCrouched||crouched?'stand':'jump'};
    return{state,action:null};
  }
  // Shared inverse mapping: a displayed eye coordinate to the undistorted room/HUD.
  function viewerSample(x,y,eye,value){const v=viewerSettings(value),sign=eye?1:-1,px=(x+sign*v.horizontal-.5)*2,py=(y+sign*v.balance*.5-.5)*2,r=px*px+py*py,k=1+v.lens*r+.1*v.lens*r*r;return{x:.5+.5*px*k,y:.5+.5*py*k+v.vertical};}
  function wheelPixels(delta,mode=0,height=800){if(!Number.isFinite(delta))return 0;return delta*(mode===1?16:mode===2?height:1);}
  function viewerWheel(value,key,delta,mode=0,height=800){const v=viewerSettings(value),rates={fov:.025,lens:.0001,eye:.00002,vertical:.00005,horizontal:-.00005,balance:.00005,insetX:.0001,insetY:.0001};if(!(key in rates))return v;const pixels=Math.max(-240,Math.min(240,wheelPixels(delta,mode,height)));return viewerSettings({...v,[key]:v[key]+pixels*rates[key]});}
  function mouseReleaseAction(press,time,holding=false){if(!mouseTap(press,time))return null;return press.button===0?'pick':press.button===2?(holding?'return':'jump'):null;}
  function viewerSettings(value){const v=value||{},limit=(key,def,min,max)=>Number.isFinite(v[key])?Math.max(min,Math.min(max,v[key])):def;return{lens:limit('lens',.12,0,.3),fov:limit('fov',85,55,110),eye:limit('eye',.064,0,.08),vertical:limit('vertical',0,-.15,.15),horizontal:limit('horizontal',0,-.15,.15),balance:limit('balance',0,-.1,.1),insetX:limit('insetX',.12,.06,.23),insetY:limit('insetY',.08,.04,.25),swap:v.swap===true};}
  function mouseRotationAllowed(button,pointerType='mouse'){return pointerType==='touch'||button===0||button===1;}
  function mouseWalk(press,time,holding=false,mode='cardboard'){return mode==='cardboard'&& press?.button===0&&press.walkEligible&&!holding&&time-press.since>=280?1:0;}
  function mouseTap(press,time){return !!press&&!press.moved&&!press.walked&&time-press.since<280;}
  function inspectionClearance(frontOffset,near=.08){return Math.max(.12,frontOffset+near+.05);}
  function inspectionDistance(distance,delta,minDistance=.65,maxDistance=1.8){return Math.max(minDistance,Math.min(Math.max(minDistance,maxDistance),distance+Math.max(-.12,Math.min(.12,delta*.0015))));}
  function walkableStep(current,next,maxStep=.42){return Number.isFinite(next)&&Math.abs(next-current)<=maxStep;}
  function jumpStep(state,dt,ceiling=Infinity){const step=Math.min(Math.max(dt,0),.05);let velocity=state.velocity-8*step,height=state.height+state.velocity*step-4*step*step;if(height>ceiling){height=Math.max(0,ceiling);velocity=Math.min(0,velocity)}if(height<=0)return{height:0,velocity:0};return{height,velocity};}
  function verticalStep(state,dt,support=-Infinity){
    const step=Math.min(Math.max(dt,0),.05),feet=state.feet;
    if(state.grounded&&Number.isFinite(support)&&Math.abs(feet-support)<.07)return{feet:support,velocity:0,grounded:true,origin:support,height:0};
    const velocity=state.velocity-8*step,next=feet+state.velocity*step-4*step*step,origin=state.origin??feet;
    if(velocity<=0&&Number.isFinite(support)&&feet>=support-.07&&next<=support)return{feet:support,velocity:0,grounded:true,origin:support,height:0};
    return{feet:next,velocity,grounded:false,origin,height:Math.max(0,next-origin)};
  }
  return{deadzone,input,movement,rising,forwardSprint,locomotionSpeed,runningGait,locomotionStep,spaceGesture,viewerSettings,viewerSample,wheelPixels,viewerWheel,mouseWalk,mouseRotationAllowed,mouseTap,mouseReleaseAction,inspectionClearance,inspectionDistance,walkableStep,jumpStep,verticalStep};
});

;
/* Static capsule collision against the tomb's actual triangles. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombCollision=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,t)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t],clamp=(v)=>Math.max(0,Math.min(1,v));
 const distanceSq=(a,b)=>{const d=sub(a,b);return dot(d,d)};
 function pointTriangleSq(p,a,b,c){
  const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);if(d1<=0&&d2<=0)return distanceSq(p,a);
  const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return distanceSq(p,b);
  const vc=d1*d4-d3*d2;if(vc<=0&&d1>=0&&d3<=0)return distanceSq(p,add(a,ab,d1/(d1-d3)));
  const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return distanceSq(p,c);
  const vb=d5*d2-d1*d6;if(vb<=0&&d2>=0&&d6<=0)return distanceSq(p,add(a,ac,d2/(d2-d6)));
  const va=d3*d6-d5*d4;if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0)return distanceSq(p,add(b,sub(c,b),(d4-d3)/((d4-d3)+(d5-d6))));
  const inverse=1/(va+vb+vc),v=vb*inverse,w=vc*inverse;return distanceSq(p,[a[0]+ab[0]*v+ac[0]*w,a[1]+ab[1]*v+ac[1]*w,a[2]+ab[2]*v+ac[2]*w]);
 }
 function segmentSegmentSq(p1,q1,p2,q2){
  const d1=sub(q1,p1),d2=sub(q2,p2),r=sub(p1,p2),a=dot(d1,d1),e=dot(d2,d2),f=dot(d2,r);let s=0,t=0;
  if(a<=1e-12&&e<=1e-12)return distanceSq(p1,p2);
  if(a<=1e-12)t=clamp(f/e);else{const c=dot(d1,r);if(e<=1e-12)s=clamp(-c/a);else{const b=dot(d1,d2),den=a*e-b*b;s=den!==0?clamp((b*f-c*e)/den):0;t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a)}else if(t>1){t=1;s=clamp((b-c)/a)}}}return distanceSq(add(p1,d1,s),add(p2,d2,t));
 }
 function segmentTriangleSq(p,q,t){
  const denominator=dot(t.normal,sub(q,p));if(Math.abs(denominator)>1e-12){const fraction=(t.plane-dot(t.normal,p))/denominator;if(fraction>=0&&fraction<=1){const crossing=add(p,sub(q,p),fraction);if(pointTriangleSq(crossing,t.a,t.b,t.c)<1e-12)return 0}}
  return Math.min(pointTriangleSq(p,t.a,t.b,t.c),pointTriangleSq(q,t.a,t.b,t.c),segmentSegmentSq(p,q,t.a,t.b),segmentSegmentSq(p,q,t.b,t.c),segmentSegmentSq(p,q,t.c,t.a));
 }
 function createWorld(input,cellSize=1){
  const triangles=[],grid=new Map();for(const raw of input){const [a,b,c]=raw.points||raw,ab=sub(b,a),ac=sub(c,a),n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],length=Math.sqrt(dot(n,n));if(length<1e-9)continue;const normal=n.map(v=>v/length),t={a,b,c,normal,plane:dot(normal,a),minY:Math.min(a[1],b[1],c[1]),maxY:Math.max(a[1],b[1],c[1])},id=triangles.push(t)-1;const minX=Math.floor(Math.min(a[0],b[0],c[0])/cellSize),maxX=Math.floor(Math.max(a[0],b[0],c[0])/cellSize),minZ=Math.floor(Math.min(a[2],b[2],c[2])/cellSize),maxZ=Math.floor(Math.max(a[2],b[2],c[2])/cellSize);for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(id)}}
  // Reuse the same spatial index for floor support instead of raycasting the
  // entire rendered scene at every capsule substep. Geometry stays unchanged.
  function floorAt(x,z,ceiling,maxDrop=200){
   if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(ceiling)||!(maxDrop>=0))return NaN;
   let best=-Infinity;const low=ceiling-maxDrop;
   for(const id of grid.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize))||[]){
    const t=triangles[id];if(Math.abs(t.normal[1])<=.65||t.maxY<low-1e-7||t.minY>ceiling+1e-7)continue;
    const y=(t.plane-t.normal[0]*x-t.normal[2]*z)/t.normal[1];if(y>ceiling+1e-7||y<low-1e-7||y<=best)continue;
    const {a,b,c}=t,den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(den)<1e-14)continue;
    const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den;
    if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)best=y;
   }
   return best===-Infinity?NaN:best===0?0:best;
  }
  function clear(x,z,feet,height=1.75,radius=.24){
   const start=[x,feet+radius,z],end=[x,feet+Math.max(radius,height-radius),z],seen=new Set();for(let gx=Math.floor((x-radius)/cellSize);gx<=Math.floor((x+radius)/cellSize);gx++)for(let gz=Math.floor((z-radius)/cellSize);gz<=Math.floor((z+radius)/cellSize);gz++)for(const id of grid.get(gx+','+gz)||[]){if(seen.has(id))continue;seen.add(id);const t=triangles[id];if(t.maxY<feet-.02||t.minY>feet+height+.02)continue;
    // A sloping walking surface can touch the capsule's rounded base.
    if(Math.abs(t.normal[1])>.65){const surfaceY=(t.plane-t.normal[0]*x-t.normal[2]*z)/t.normal[1];if(surfaceY<=feet+.045)continue}
    if(segmentTriangleSq(start,end,t)<(radius-.001)*(radius-.001))return false;
   }return true;
  }
  function move(start,dx,dz,options={}){
   const radius=options.radius||.24,height=options.height||1.75,jump=options.jump||0,floorAt=options.floorAt||(()=>start.feet),stepLimit=options.stepLimit??.42,result={...start},count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/(radius*.25)));for(let i=0;i<count;i++)for(const [sx,sz]of [[dx/count,0],[0,dz/count]]){if(!sx&&!sz)continue;const x=result.x+sx,z=result.z+sz,f=floorAt(x,z,result.feet);let feet=result.feet;if(!options.airborne){if(Number.isFinite(f)&&Math.abs(f-result.feet)<=stepLimit)feet=f;else if(!options.allowDrop||f>result.feet+stepLimit)continue;}if(clear(x,z,feet+jump,height,radius)){result.x=x;result.z=z;result.feet=feet}}if(options.autoCrouchHeight&&height>options.autoCrouchHeight&&Math.hypot(result.x-start.x,result.z-start.z)<.001&&Math.hypot(dx,dz)>.001){const lower=move(start,dx,dz,{...options,height:options.autoCrouchHeight,autoCrouchHeight:null});if(Math.hypot(lower.x-start.x,lower.z-start.z)>.001)return{...lower,crouched:true};}return result;
  }
  return{clear,move,floorAt,triangles:triangles.length};
 }
 return{createWorld,pointTriangleSq,segmentSegmentSq,segmentTriangleSq};
});

;
/* Deterministic throwing-range physics; the practice pots never alter inventory. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PotGameCore=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const gravity=9.81,angle=0,releaseHeight=1.45,releaseForward=.65;
 const targets=[{id:'pot-1',x:0,z:-7},{id:'pot-2',x:-2.1,z:-11},{id:'pot-3',x:2.1,z:-15},{id:'pot-4',x:-1.3,z:-19},{id:'pot-5',x:2.5,z:-23},{id:'pot-6',x:0,z:-27}];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function velocity(power,yaw=0,elevation=angle){const speed=3.5+17.5*clamp(power,0,1),flat=speed*Math.cos(elevation);return{x:-Math.sin(yaw)*flat,y:speed*Math.sin(elevation),z:-Math.cos(yaw)*flat};}
 function position(shot,time){return{x:shot.origin.x+shot.velocity.x*time,y:shot.origin.y+shot.velocity.y*time-gravity*time*time/2,z:shot.origin.z+shot.velocity.z*time};}
 function landingDistance(power,height=releaseHeight,elevation=angle){const v=velocity(power,0,elevation),t=(v.y+Math.sqrt(v.y*v.y+2*gravity*height))/gravity;return -v.z*t+releaseForward;}
 function segmentBox(a,b,box,radius=.18){let near=0,far=1;for(const axis of ['x','y','z']){const d=b[axis]-a[axis],lo=box.min[axis]-radius,hi=box.max[axis]+radius;if(Math.abs(d)<1e-10){if(a[axis]<lo||a[axis]>hi)return null;continue;}let u=(lo-a[axis])/d,v=(hi-a[axis])/d;if(u>v)[u,v]=[v,u];near=Math.max(near,u);far=Math.min(far,v);if(near>far)return null;}return near;}
 function firstHit(a,b,pots){let hit=null;for(const pot of pots){if(pot.broken||pot.toppled)continue;const t=segmentBox(a,b,pot.bounds);if(t!==null&&(!hit||t<hit.t))hit={pot,t,point:{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}};}return hit;}
 function makeShot(origin,power,yaw=0,elevation=angle){return{origin:{...origin},velocity:velocity(power,yaw,elevation),time:0,position:{...origin},done:false};}
 function advance(shot,dt,pots,floor,barrier=null){if(shot.done)return null;let remaining=clamp(dt,0,.25);while(remaining>1e-8){const step=Math.min(remaining,1/120),a=shot.position;shot.time+=step;const b=position(shot,shot.time),potHit=firstHit(a,b,pots),block=barrier?.(a,b),hit=block&&(!potHit||block.t<potHit.t)?{...block,obstacle:true}:potHit;shot.position=b;remaining-=step;if(hit){shot.position=hit.point;shot.done=true;return{type:hit.obstacle?'obstacle':'hit',...hit};}const ground=floor(b.x,b.z);if(b.y<=ground+.025||shot.time>6){shot.position.y=Math.max(b.y,ground+.025);shot.done=true;return{type:'ground',point:{...shot.position}};}}return null;}
 function makeSkid(shot){return{position:{...shot.position,y:shot.position.y+.025},velocity:{x:shot.velocity.x*.2,y:.65,z:shot.velocity.z*.2},age:0,bounces:0,done:false};}
 function advanceSkid(skid,dt,pots,floor){const events=[];if(skid.done)return events;let remaining=clamp(dt,0,.25);while(remaining>1e-8){const step=Math.min(remaining,1/120),a={...skid.position};remaining-=step;skid.age+=step;skid.velocity.y-=gravity*step;const b={x:a.x+skid.velocity.x*step,y:a.y+skid.velocity.y*step,z:a.z+skid.velocity.z*step},hit=firstHit(a,b,pots);if(hit){events.push({type:'tip',...hit});skid.velocity.x*=.3;skid.velocity.z*=.3;/* Each target can be contacted only once during this update. */pots=pots.filter(p=>p!==hit.pot);}const ground=floor(b.x,b.z)+.045;if(b.y<=ground&&skid.velocity.y<=0){b.y=ground;if(skid.velocity.y<-.35&&skid.bounces<2){skid.velocity.y=-skid.velocity.y*.24;skid.bounces++;events.push({type:'clatter',point:{...b}});}else skid.velocity.y=0;}const damping=Math.exp(-(b.y<=ground+.001?5:1.4)*step);skid.velocity.x*=damping;skid.velocity.z*=damping;skid.position=b;if(skid.age>2||Math.hypot(skid.velocity.x,skid.velocity.z)<.035&&b.y<=ground+.001){skid.done=true;break;}}return events;}
 const chargeSpeed=8.5,chargeDuration=4.32/chargeSpeed;
 function chargeRate(value){const n=value===null||value===''?NaN:Number(value);return Number.isFinite(n)?Math.round(clamp(n,.25,10)*4)/4:chargeSpeed;}
 function chargePower(seconds,rate=chargeSpeed){return Math.pow(clamp((seconds*chargeRate(rate)-.12)/4.2,0,1),2);}
 function trajectory(shot,count=64,ground=0){const v=shot.velocity,end=(v.y+Math.sqrt(v.y*v.y+2*gravity*Math.max(0,shot.origin.y-ground)))/gravity,points=[];for(let i=0;i<count;i++)points.push(position(shot,end*i/(count-1)));points[points.length-1].y=ground;return{points,end,landing:{...points[points.length-1]}};}
 function releasePoint(fov,aspect,depth=.85){const half=Math.tan(fov*Math.PI/360)*depth;return{x:.5*half*aspect,y:-.25*half,z:-depth};}
 function shotFromView(origin,eye,look,power,distance=20){const x=eye.x+look.x*distance-origin.x,y=eye.y+look.y*distance-origin.y,z=eye.z+look.z*distance-origin.z;return makeShot(origin,power,Math.atan2(-x,-z),Math.atan2(y,Math.hypot(x,z)));}
 function spinRate(power){return Math.PI*2*(2.2+2.6*clamp(power,0,1));}
 function spinPhase(time,power){return spinRate(power)*Math.max(0,time);}
 // The left pad's stripe is at local z=0. Keep half a metre for the
 // player's stance, including when aiming sideways or moving diagonally.
 const throwingStance=.5;
 function movePractice(position,side,forward,yaw,dt){
  const step=1.65*clamp(dt,0,.05)/Math.max(1,Math.hypot(side,forward));
  return {
   x:clamp(position.x+(side*Math.cos(yaw)-forward*Math.sin(yaw))*step,-4.2,4.2),
   z:clamp(position.z+(-side*Math.sin(yaw)-forward*Math.cos(yaw))*step,throwingStance,2.5)
  };
 }
 function shardNodes(root){const parts=[];root.traverse(node=>{if(/-shard-\d{2}$/.test(node.name||''))parts.push(node);});return parts;}
 return{throwingStance,chargeSpeed,chargeRate,chargeDuration,trajectory,releasePoint,shotFromView,shardNodes,makeSkid,advanceSkid,chargePower,spinRate,spinPhase,movePractice,gravity,angle,releaseHeight,releaseForward,targets,clamp,velocity,position,landingDistance,segmentBox,firstHit,makeShot,advance};
});

;
/* Separate movement course, using the tomb's capsule, pace and gravity. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./tomb-core.js'));else root.ThrowingCourseCore=factory(root.TombCore);})(typeof window==='object'?window:globalThis,function(C){
 'use strict';
 function create({world,floorAt,origin={x:-28,z:-52,y:.06},bounds={minX:-5.3,maxX:5.3,minZ:-32,maxZ:3},reducedMotion=false}){
  const reset=()=>({x:0,z:.5,feet:.01,height:1.75,velocity:0,grounded:true,crouched:false,running:false,motion:C.locomotionStep(null,0),reducedMotion});
  function supportAt(x,z,ceiling){let best=-Infinity;for(const[dx,dz]of[[0,0],[.24,0],[-.24,0],[0,.24],[0,-.24]]){const y=floorAt(x+dx,z+dz,ceiling);if(Number.isFinite(y))best=Math.max(best,y);}return best===-Infinity?NaN:best;}
  function jump(state){
   if(state.crouched)return crouch(state);
   return state.grounded?{...state,velocity:4.2,grounded:false}:state;
  }
  function crouch(state){const stand=world.clear(origin.x+state.x,origin.z+state.z,origin.y+state.feet,1.75,.24);return state.crouched&&!stand?state:{...state,crouched:!state.crouched,height:state.crouched?1.75:1};}
  function step(state,{side=0,forward=0,yaw=0,run=false,dt=0}){
   const running=run&&forward>.2&&!state.crouched,speed=C.locomotionSpeed({outside:true,running,crouched:state.crouched}),delta=C.movement(side,forward,yaw,speed,dt),old={x:origin.x+state.x,z:origin.z+state.z,feet:origin.y+state.feet};
   const next=world.move(old,delta.x,delta.z,{radius:.24,height:state.height,airborne:!state.grounded,allowDrop:true,floorAt:(x,z,previous)=>supportAt(x,z,previous+.42)});
   next.x=Math.max(origin.x+bounds.minX,Math.min(origin.x+bounds.maxX,next.x));next.z=Math.max(origin.z+bounds.minZ,Math.min(origin.z+bounds.maxZ,next.z));
   const support=supportAt(next.x,next.z,next.feet+.04);let vertical=C.verticalStep({...state,feet:next.feet},dt,support);
   if(vertical.feet>next.feet&&!world.clear(next.x,next.z,vertical.feet,state.height,.24))vertical={...vertical,feet:next.feet,velocity:0};
   if(vertical.feet<origin.y-1.25)return{...reset(),notice:'Back at the start. Run and press Space to clear the gap.'};
   const distance=Math.hypot(next.x-old.x,next.z-old.z),motion=C.locomotionStep(state.motion,dt,{distance,running,grounded:vertical.grounded,crouched:state.crouched,reducedMotion:state.reducedMotion});
   return{...state,x:next.x-origin.x,z:next.z-origin.z,feet:vertical.feet-origin.y,velocity:vertical.velocity,grounded:vertical.grounded,running:motion.running,motion,notice:null};
  }
  return{reset,jump,crouch,step,floorAt};
 }
 return{create};
});

;
/* The same physical course layout is shared by the tomb and standalone preview. */
(function(root){'use strict';root.ThrowingCourseLayout={create({T,scene,origin={x:-28,y:.06,z:-52},textures=null,integrated=false,terrainHeight=null}){const group=new T.Group();group.name='Run and throw obstacle course';scene.add(group);
 const sand=new T.MeshStandardMaterial({color:0xb9a784,roughness:1,map:textures?.gravel}),rock=new T.MeshStandardMaterial({color:0x937c5c,roughness:1,map:textures?.limestone}),wood=new T.MeshStandardMaterial({color:0x92643d,roughness:.9}),teal=new T.MeshStandardMaterial({color:0x41655a,roughness:.8}),gold=new T.MeshStandardMaterial({color:0xd8b15d,roughness:.8}),solids=[],floors=[];
 function box(w,h,d,x,y,z,material=wood,solid=true){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(origin.x+x,origin.y+y,origin.z+z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);if(solid){solids.push(mesh);floors.push(mesh);}return mesh;}
 // A shallow visible trench makes missed jumps recoverable. There is no hidden floor hole.
 if(!integrated)box(90,.4,110,0,-1.7,-18,sand);box(11,.22,28.5,0,-.10,-10.25,sand);box(11,.22,9.8,0,-.10,-30.5,sand);
 // Rope boundaries stay visibly open; continuous collision volumes enforce the course edges.
 const boundary=new T.MeshBasicMaterial({visible:false}),ropeMaterial=new T.MeshStandardMaterial({color:0xc6a35e,roughness:1}),ropeGeometry=new T.CylinderGeometry(.024,.024,1,6),ropeUp=new T.Vector3(0,1,0);
 function rope(a,b){const delta=b.clone().sub(a),mesh=new T.Mesh(ropeGeometry,ropeMaterial);mesh.position.copy(a).add(b).multiplyScalar(.5).add(new T.Vector3(origin.x,origin.y,origin.z));mesh.quaternion.setFromUnitVectors(ropeUp,delta.clone().normalize());mesh.scale.y=delta.length();mesh.castShadow=true;mesh.name='Course boundary rope';group.add(mesh);}
 for(const x of[-2.55,2.55]){const fence=box(.14,3.2,38.5,x,1.6,-16.25,boundary);fence.name='Course side boundary';for(let z=3;z>=-35.5;z-=3.5){box(.16,3.3,.16,x,1.65,z,wood,false);if(z>-35.5)for(const y of[.45,1.5,2.85]){const middle=new T.Vector3(x,y-.12,z-1.75);rope(new T.Vector3(x,y,z),middle);rope(middle,new T.Vector3(x,y,z-3.5));}}}
 box(5.24,3.2,.14,0,1.6,-35.5,boundary);for(const y of[.45,1.5,2.85]){const middle=new T.Vector3(0,y-.15,-35.5);rope(new T.Vector3(-2.55,y,-35.5),middle);rope(middle,new T.Vector3(2.55,y,-35.5));}
 function sign(text,x,z,y=2.1){const img=document.createElement('canvas');img.width=1024;img.height=160;const ctx=img.getContext('2d');ctx.fillStyle='#17382be8';ctx.fillRect(0,0,img.width,img.height);ctx.strokeStyle='#dab970';ctx.lineWidth=5;ctx.strokeRect(3,3,img.width-6,img.height-6);ctx.font='54px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff2d2';ctx.fillText(text,img.width/2,103);const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(img),depthTest:true}));sprite.position.set(origin.x+x,origin.y+y,origin.z+z);sprite.scale.set(3,.47,1);group.add(sprite);}
 sign('Hurdles · Space to jump',0,-4.2);box(5.1,.55,.2,0,.285,-4.3,wood);box(5.1,.75,.2,0,.385,-7.8,wood);
 sign('Low passage · C to crouch',0,-11,2.2);for(const x of[-2.3,2.3])box(.25,1.4,2.2,x,.7,-11,wood);box(4.85,.25,2.2,0,1.275,-11,wood);
 sign('Steps · keep moving',-.6,-16.1,2.3);for(let i=0;i<4;i++)box(5.1,.2*(i+1),.85,0,.1*(i+1)+.01,-14.5-i*.85,rock);for(let i=0;i<3;i++)box(5.1,.6-i*.2,.85,0,(.6-i*.2)/2+.01,-17.9-i*.85,rock);
 sign('Weave · A / D',0,-21.6,2.3);box(3,1.1,.65,-2.1,.56,-20.4,wood);box(3,1.1,.65,2.1,.56,-22.4,wood);
 sign('Gap · run + Space',0,-24.3,2.25);for(const z of[-24.3,-25.8])box(11,.025,.12,0,.025,z,gold,false);
 sign(integrated?'Finish':'Finish · six pots to break',0,-31,2.25);box(10,.025,.14,0,.025,-30.7,teal,false);
 if(integrated){for(const x of[-4.7,4.7])for(let z=2;z>=-33;z-=6){const bottom=terrainHeight(origin.x+x,origin.z+z)-origin.y,h=Math.max(.1,.01-bottom);box(.16,h,.16,x,bottom+h/2,z,wood,false);}const bottom=terrainHeight(origin.x,origin.z+13)-origin.y+.025,g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-2.5,.01,3,2.5,.01,3,-2.5,bottom,13,2.5,.01,3,2.5,bottom,13,-2.5,bottom,13],3));g.computeVertexNormals();const material=wood.clone();material.side=T.DoubleSide;const ramp=new T.Mesh(g,material);ramp.name='Course entrance ramp';ramp.position.set(origin.x,origin.y,origin.z);ramp.receiveShadow=true;group.add(ramp);solids.push(ramp);floors.push(ramp);sign('Run & throw course',0,12,1.3+bottom);}
 scene.updateMatrixWorld(true);const triangleInput=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(const mesh of solids){const geometry=mesh.geometry,p=geometry.attributes.position,index=geometry.index;for(let i=0;i<(index?index.count:p.count);i+=3){a.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(p,index?index.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(p,index?index.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld);triangleInput.push([a.toArray(),b.toArray(),c.toArray()]);}}
 const world=TombCollision.createWorld(triangleInput),floorRay=new T.Raycaster(),down=new T.Vector3(0,-1,0),normal=new T.Vector3(),normalMatrix=new T.Matrix3();
 function floorAt(x,z,ceiling=Infinity){const y=Number.isFinite(ceiling)?ceiling:10;floorRay.set(new T.Vector3(x,y+.025,z),down);floorRay.far=30;for(const hit of floorRay.intersectObjects(floors,false)){normalMatrix.getNormalMatrix(hit.object.matrixWorld);normal.copy(hit.face.normal).applyNormalMatrix(normalMatrix);if(normal.y>.65&&hit.point.y<=y+.03)return hit.point.y;}const terrain=terrainHeight?.(x,z);return Number.isFinite(terrain)&&terrain<=y+.03?terrain:NaN;}
 const barrierRay=new T.Raycaster(),from=new T.Vector3(),direction=new T.Vector3();function barrier(a,b){from.set(a.x,a.y,a.z);direction.set(b.x-a.x,b.y-a.y,b.z-a.z);const length=direction.length();if(length<1e-9)return null;barrierRay.set(from,direction.divideScalar(length));barrierRay.far=length;const hit=barrierRay.intersectObjects(solids,false)[0];return hit?{t:hit.distance/length,point:hit.point.toArray().reduce((p,v,i)=>(p[['x','y','z'][i]]=v,p),{})}:null;}
 return{group,solids,floors,world,floorAt,barrier,origin};
}};})(window);

;
/* Course positions are measured from the throwing line, in metres. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.MummyChase=api;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const finish=30.7;
 const clamp=t=>Math.max(0,Math.min(1,t));
 const smooth=t=>clamp(t)**2*(3-2*clamp(t));
 // Each pass has its own stride, steering rhythm and sequence of jumps.
 const styles=[
  {stride:'Running',rate:1,jumps:[1,2,1]},
  {stride:'LooseRun',rate:1.15,jumps:[3,1,2]},
  {stride:'BankedRun',rate:1.2,jumps:[2,3,4]}
 ];
 const leaps=['','Jump_Over_Obstacle_1_inplace','Jump_Over_Obstacle_2_inplace','Jump_Over_Obstacle','Run_and_Jump'];
 // The two staggered barriers must be passed on the left and then the right.
 function lane(d,run,route){
  const q=d-2,offset=Math.floor(run/3)*1.91;
  let wave;
  switch(run%3){
   case 0:wave=1.52*Math.sin(q*.87+offset);break;
   case 1:wave=1.36*Math.sin(q*.64+2+offset)+.33*Math.sin(q*1.77+offset);break;
   case 2:wave=1.49*Math.tanh(1.85*Math.sin(q*.73+4.2+offset));break;
  }
  if(route){
   // Each approach has its own fake-out. Ease it away at the narrow gates.
   const offset=(d-route.cut)/1.65;
   wave=wave*route.mirror*(1-.44*Math.exp(-offset*offset))+
    route.side*.85*Math.exp(-offset*offset)*Math.sin(offset*3.2);
   // Commit to a crossing before jumping. No mid-air steering on the vault.
   if(route.roof){
    const straight=route.takeoff+(route.landing-route.takeoff)*clamp((14.25-d)/8.25);
    wave+=(straight-wave)*smooth((16.8-d)/2.55)*smooth((d-4.5)/1.5);
   }
  }
  // Give each runner a lane bias on open ground. Merge at the gates,
  // then split again before the low passage and last hurdles.
  if(route?.startX!==undefined){
   if(route.group){
    const spread=smooth((d-24)/2)+smooth((19-d)/2);
    wave+=(route.startX*.78-wave*.62)*spread;
   }
   wave+=(route.startX-wave)*smooth((d-28.7)/2);
  }
  if(d<17)return wave;
  if(d<20)return wave+(1.38-wave)*smooth((d-17)/3);
  if(d<20.88)return 1.38;
  if(d<21.96)return 1.38-2.76*smooth((d-20.88)/1.08);
  if(d<23)return -1.38;
  return -1.38+(wave+1.38)*smooth((d-23)/2);
 }
 function pose(distance,run,route){
  const d=distance,x=lane(d,run,route);
  const style=styles[run%3];
  let y=0,clip=style.stride,phase=null,height=1.82;
  let vaultSpeed=0;
  // The roof runs from 12.1 to 9.9 m, with a 1.4 m top. Plant both
  // feet on it, then take the spinning vault over the 7.8 m hurdle.
  if(route?.roof&&d<=14.25&&d>=6){
   if(d>11.55){
    const t=(14.25-d)/2.7;
    clip=leaps[2];phase=.04+.74*t;
    const step=.8*(14.25-13.65)/2.55;
    y=step*(1-t)+1.4*t+3.38*t*(1-t);
    vaultSpeed=3.25;
   }else if(d>=10.4){
    y=1.4;vaultSpeed=2.9;
   }else{
    const t=(10.4-d)/4.4;
    clip=leaps[3];phase=.17+.55*t;
    y=1.4*(1-t)+4.88*t*(1-t);
    vaultSpeed=4.4;
   }
  }else if(d>8.9&&d<13.3){
   clip='Crawl_and_Look_Back';phase=(13.3-d)/4.4;height=.95;
  }else if(d>=13.3&&d<=20.1){
   y=.8*Math.min(clamp((d-13.65)/2.55),clamp((20.1-d)/2.55));
  }else{
   for(const [center,span,rise,index] of [[4.3,1.3,.57,0],[7.8,1.08,.77,1],[25.05,1.63,.53,2]]){
    const jump=style.jumps[index];
    const delta=d-center;
    if(Math.abs(delta)>span)continue;
    const arc=.5-delta/(2*span);
    // The original jump clips have different amounts of run-up and landing.
    // Place their take-off, apex and recovery at the actual obstacle.
    if(jump===3)phase=.09+arc*.60;
    else if(jump===4)phase=arc<.5?.12+arc*.52:.38+(arc-.5)*1.24;
    else phase=arc;
    clip=leaps[jump];
    y=rise*4*arc*(1-arc);
    break;
   }
   if(run%3===2&&d<3){
    clip='Sprint_and_Sudden_Stop';
    phase=clamp((3-d)/2.6)*.52;
   }
  }
  const slope=(lane(d+.12,run,route)-lane(d-.12,run,route))/.24;
  return {x,y,z:-d,clip,phase,height,yaw:-Math.atan(slope),slope,vaultSpeed,rate:style.rate};
 }
 // Use all three styles before repeating. A new game also changes the
 // starting style, even if the player presses Play again immediately.
 let previous=-1;
 function create(T,pool,random=Math.random){
  const size=new T.Vector3(),center=new T.Vector3(),targets=[],members=[];
  let origin,stops,wave,age,state,order,lead,leadRoof;
  const standing={x:0,z:.5},crossings=[];
  function nextCrossing(){
   return crossings.splice(Math.floor(random()*crossings.length),1)[0];
  }
  function makeRunner(i,count){
   const attempt=(lead+i*order)%3+3*Math.floor(random()*256);
   const roof=i%2===0?leadRoof:!leadRoof;
   const route={group:count>1,roof,cut:random()<.5?26+random()*3:5+random()*10,
    side:random()<.5?-1:1,mirror:random()<.5?-1:1,
    takeoff:random()*2.3-1.15,landing:random()*2.3-1.15,
    startX:count===1?random()*2-1:(i-(count-1)/2)*(count===2?2.55:1.55)*(order===1?1:-1),
    beat:random()*Math.PI*2,tempo:.76+random()*.65};
   // A fast vault can save several seconds over crawling. Budget the
   // open stretches for this route so each successive chase gets faster.
   let fixed=0,running=0;
   for(let z=.7;z<finish;z+=.25){
    const p=pose(z+.125,attempt,route);
    if(p.vaultSpeed||p.height<1)fixed+=.25/velocity(z,p,1,route);
    else running+=.25/velocity(z,p,1,route);
   }
   const duration=[14.9,12.9,11.35][wave-1]+i*.48+(random()-.5)*.5;
   return {player:pool.get(i),target:{bounds:new T.Box3(),broken:false},attempt,route,
    pace:running/(duration-fixed),rate:(.92+(wave-1)*.11)*(1+i*.047),
    delay:i*(1.08+random()*.18),d:finish,fallAge:0,distance:finish};
  }
  function velocity(z,p,speed,route){
   if(p.vaultSpeed)return p.vaultSpeed;
   const rhythm=1+.22*Math.sin(z*route.tempo+route.beat)+.09*Math.sin(2.1*z+route.beat);
   return (p.height<1?1.55+.13*(wave-1):speed*rhythm)/Math.sqrt(1+.46*p.slope*p.slope);
  }
  function position(m,dt,runner){
   const {player,target,d,route,attempt,rate}=m,body=player.body;
   const p=pose(d,attempt,route);
   body.position.set(origin.x+p.x,origin.y+.02+p.y,origin.z+p.z);
   // Steer the last few metres towards the player, including a sidestep.
   const gap=d+runner.z;
   const homeIn=smooth((5-gap)/4);
   const openLane=1-Math.max(smooth((d-8.3)/1.2)*smooth((13.5-d)/1.2),
                             smooth((d-18.4)/1.4)*smooth((24.4-d)/1.4));
   body.position.x+=(origin.x+runner.x-body.position.x)*homeIn*openLane;
   const dx=origin.x+runner.x-body.position.x;
   m.distance=Math.hypot(dx,gap);
   body.rotation.y=p.yaw+(Math.atan2(dx,Math.max(.1,gap))-p.yaw)*homeIn;
   player.play(p.clip,p.phase===null?p.rate*rate:0,false,.09);
   if(p.phase!==null)player.seek(p.phase);
   player.tick(dt);
   // The sideways vault tucks the feet and spreads the limbs. Keep the
   // target over the moving torso instead of the air below the runner.
   const tuck=p.clip===leaps[3]?smooth((p.phase-.24)/.14)*smooth((.59-p.phase)/.14):0;
   const landing=p.clip===leaps[3]?smooth((p.phase-.47)/.18):0;
   size.set(.84+.64*tuck,p.height-.87*tuck-.8*landing,p.height<1?1.42:.7);
   center.copy(body.position);center.y+=size.y/2+.68*tuck-.08*landing;
   target.bounds.setFromCenterAndSize(center,size);
  }
  function lineUp(automatic){
   state=automatic?'countdown':'waiting';age=0;
   pool.hide();members.length=targets.length=0;
   // Only runners that escaped return for a retry.
   const count=wave*(wave+1)/2-stops;
   for(let i=0;i<count;i++){
    const m=makeRunner(i,count),p=m.player;
    members.push(m);targets.push(m.target);
    p.body.visible=true;p.body.scale.setScalar(1);p.fade(1);
    position(m,0,standing);p.play('Idle',1,false,0);p.tick(0);
    if(automatic)p.body.scale.setScalar(.12);
   }
  }
  function fall(m,dt){
   const {player,d,route}=m,body=player.body;
   if(!body.visible)return;
   m.fallAge+=dt;
   const roof=route.roof&&d>=9.9&&d<=12.1;
   const steps=d>13.65&&d<20.1?.8*Math.min(1,(d-13.65)/2.55,(20.1-d)/2.55):0;
   body.position.y=Math.max(origin.y+.02+(roof?1.4:steps),body.position.y-9.81*m.fallAge*dt);
   if(m.fallAge<=1.96)player.tick(dt);
   if(!m.last&&m.fallAge>1.57){
    player.fade(1-smooth((m.fallAge-1.57)/.38));
    if(m.fallAge>=1.95)body.visible=false;
   }
  }
  function update(dt,moving,runner=standing){
   age+=dt;
   if(state==='waiting'||state==='countdown'){
    const wait=!moving&&(state==='waiting'||age<1.5);
    for(const {player} of members){
     player.body.scale.setScalar(wait&&state==='countdown' ? .12+.88*smooth(age/.36) : 1);
     if(wait)player.tick(dt);
    }
    if(wait)return;
    state='running';age=0;
   }
   let ahead=null;
   for(const m of members){
    if(m.target.broken){fall(m,dt);continue;}
    if(state!=='running'||age<m.delay){m.player.tick(dt);continue;}
    const p=pose(m.d,m.attempt,m.route);
    let next=m.d-dt*velocity(m.d,p,m.pace,m.route);
    // Keep space through the narrow weave and when a vaulter catches a crawler.
    if(ahead)next=Math.min(m.d,Math.max(next,ahead.d+1.65));
    m.d=next;ahead=m;
    position(m,dt,runner);
    if(m.distance<=1.2||m.d+runner.z<=.4){
     state='reached';age=0;
     for(const o of members)if(!o.target.broken)o.player.play('Clap');
     return {message:'Caught! Try the remaining runners again.'};
    }
   }
   if((state==='down'||state==='reached')&&age>=1.96){
    const automatic=state==='down';
    if(automatic){wave++;lead=(lead+order)%3;previous=lead;leadRoof=nextCrossing();}
    else{leadRoof=!leadRoof;}
    lineUp(automatic);
    return {restart:true,message:automatic?'Wave '+wave+' · '+wave+' mummies':'Move sideways or charge to retry.'};
   }
  }
  return {
   count:6,targets,update,exit:pool.hide,
   reset(at){
    origin=at;stops=0;wave=1;order=random()<.5?1:2;
    lead=previous<0?Math.floor(random()*3):(previous+order)%3;
    previous=lead;crossings.length=0;crossings.push(true,false,random()<.35);
    leadRoof=nextCrossing();lineUp(false);
   },
   miss(){},
   hit(target){
    const m=members.find(o=>o.target===target);
    if(!this.ready||!m||target.broken)return;
    target.broken=true;stops++;m.last=stops===6;m.player.play('falling_down',1.45,true,.08);
    const left=members.filter(o=>!o.target.broken).length;
    if(left)return left+' more in this wave!';
    age=0;state=stops===6?'won':'down';
    return state==='won'?'Six stops! You won the chase.':'Wave '+wave+' cleared!';
   },
   get wave(){return wave;},
   get complete(){return state==='won'&&age>1.65;},
   get state(){return state;},
   get ready(){return state==='running'||state==='waiting'||state==='countdown';},
   get hint(){
    if(state==='waiting')return 'Move sideways or charge to start.';
    if(state==='countdown')return 'Next wave in '+Math.ceil(1.5-age)+'…';
    if(state==='won')return 'Six stops · Chase complete';
    if(state==='reached')return 'Caught! Your stops are saved.';
    if(state==='down')return 'Wave cleared!';
    let nearest=Infinity,left=0;
    for(const m of members)if(!m.target.broken){left++;nearest=Math.min(nearest,m.distance);}
    return left+' approaching · nearest '+nearest.toFixed(1)+' m';
   }
  };
 }
 return {create,pose,finish};
});

;
/* User-supplied scraping and credited Foley, activated after a user gesture. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombAudio=api;})(typeof window==='object'?window:globalThis,function(){
 function spinEnvelope(phase,distance=0){return(.12+.88*Math.sin(phase)**2)/(1+.012*Math.max(0,distance)**2);}
 // This 0.24 s whoosh peaks at 0.075 s. Align that peak with each end sweep.
 function spinSampleOffset(phase,duration){return(((phase/Math.PI+.8125)%1+1)%1)*duration;}
 function stride(state,distance,grounded,crouched=false,stepLength=.62){
  if(!grounded||!Number.isFinite(distance)||distance>.5)return{distance:0,step:false};
  const total=state.distance+distance,span=crouched?.45:Math.max(.25,stepLength);return{distance:total>=span?total%span:total,step:distance>.001&&total>=span};
 }
 function create({button,AudioContextClass=window.AudioContext||window.webkitAudioContext}){
  let enabled=true;try{enabled=localStorage.getItem('throw-preview-sound')!=='off';}catch{}
  let ctx=null,master=null,loading=null,walk={distance:0},previous=null,spinVoice=null;const buffers=new Map(),playing=new Set();
  const files={potShatter:'freesound_community-065361_ceramic-cup-shatters-on-tile-floor-39580.mp3',stickClatter:'stick-clatter.mp3',step0:'footstep-0.wav',step1:'footstep-1.wav',step2:'footstep-2.wav',whoosh:'floraphonic-swing-whoosh-6-198499.mp3'};
  function ui(){button.textContent=enabled?'Sound on':'Sound off';button.setAttribute('aria-pressed',String(enabled));}
  function unlock(){if(!enabled||!AudioContextClass)return;if(!ctx){ctx=new AudioContextClass();master=ctx.createGain();master.gain.value=.6;master.connect(ctx.destination);loading=Promise.all(Object.entries(files).map(async([key,file])=>{try{const r=await fetch('assets/egypt/audio/'+file);if(!r.ok)throw Error(file);buffers.set(key,await ctx.decodeAudioData(await r.arrayBuffer()));}catch(e){console.warn('Sound unavailable:',file);}}));}if(ctx.state==='suspended')ctx.resume().catch(()=>{});}
  function stopSpin(){if(!spinVoice)return;const v=spinVoice;spinVoice=null;try{v.gain.gain.setTargetAtTime(0,ctx.currentTime,.008);v.source.stop(ctx.currentTime+.035);}catch{}}
  function stop(){stopSpin();for(const source of playing){try{source.stop();}catch{}}playing.clear();}
  function spin({phase=0,omega=0,distance=0,pan=0,active=true}={}){
   if(!active||!enabled||!ctx||ctx.state!=='running'||document.hidden){stopSpin();return;}const buffer=buffers.get('whoosh');if(!buffer)return;
   if(!spinVoice){const source=ctx.createBufferSource(),gain=ctx.createGain(),panner=ctx.createStereoPanner?.();source.buffer=buffer;source.loop=true;source.playbackRate.value=Math.max(.5,Math.min(2.8,omega/Math.PI*buffer.duration));gain.gain.value=0;source.connect(gain);if(panner){gain.connect(panner);panner.connect(master);}else gain.connect(master);const voice={source,gain,panner};spinVoice=voice;playing.add(source);source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect();panner?.disconnect();if(spinVoice===voice)spinVoice=null;};source.start(0,spinSampleOffset(phase,buffer.duration));}
   spinVoice.source.playbackRate.setTargetAtTime(Math.max(.5,Math.min(2.8,omega/Math.PI*buffer.duration)),ctx.currentTime,.01);
   spinVoice.gain.gain.setTargetAtTime(.24*spinEnvelope(phase,distance),ctx.currentTime,.008);spinVoice.panner?.pan.setTargetAtTime(Math.max(-.9,Math.min(.9,pan)),ctx.currentTime,.02);
  }
  function potImpact(){stopSpin();return play('potShatter',0,{duration:4.2,offset:.22});}
  function stickClatter(){return play('stickClatter',0,{duration:1.2});}
  button.onclick=()=>{enabled=!enabled;try{localStorage.setItem('throw-preview-sound',enabled?'on':'off');}catch{}if(!enabled)stop();else unlock();ui();};
  document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('keydown',unlock);document.addEventListener('visibilitychange',()=>{previous=null;walk={distance:0};if(document.hidden){stop();ctx?.suspend();}});
  function play(key,stage=0,options={}){if(!enabled||!ctx||ctx.state!=='running'||document.hidden)return;const sample=key==='step'?'step'+Math.floor(Math.random()*3):key==='drop'?'drop'+(stage%2):key;if(!buffers.has(sample))return;const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffers.get(sample);source.playbackRate.value=key==='scrape'?1:key==='step'?.95+Math.random()*.1:1+stage*.09;const level=key==='step'?.25:key==='scrape'?.38:.48;gain.gain.value=level;source.connect(gain);gain.connect(master);playing.add(source);source.onended=()=>{playing.delete(source);source.disconnect();gain.disconnect();};const requested=Number.isFinite(options.duration)?Math.max(.05,options.duration):key==='scrape'?1.3:key==='step'?.55:1.1;source.loop=key==='scrape'&&requested>source.buffer.duration;const offset=Math.max(0,Math.min(source.buffer.duration-.001,options.offset||0)),duration=source.loop?requested:Math.min(source.buffer.duration-offset,requested),end=ctx.currentTime+duration/source.playbackRate.value;if(key==='scrape'){gain.gain.setValueAtTime(0,ctx.currentTime);gain.gain.linearRampToValueAtTime(level,ctx.currentTime+.025);}gain.gain.setValueAtTime(level,Math.max(ctx.currentTime,end-.06));gain.gain.linearRampToValueAtTime(0,end);source.start(0,offset,duration);return()=>{const now=ctx.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setValueAtTime(level,now);gain.gain.linearRampToValueAtTime(0,now+.06);try{source.stop(now+.065);}catch{}};}
  function update({x,z,grounded,crouched,active,stepLength=.62}){if(!active||!enabled){previous=null;walk={distance:0};return;}if(previous){walk=stride(walk,Math.hypot(x-previous.x,z-previous.z),grounded,crouched,stepLength);if(walk.step)play('step');}previous={x,z};}
  ui();return{play,update,stop,spin,potImpact,stickClatter};
 }
 return{stride,spinEnvelope,spinSampleOffset,create};
});

;
/* Collected objects unlock practice copies. Throws use flat horizontal spin. */
(function(root){'use strict';
root.TombOutdoorGames={create({T,scene,camera,canvas,loader,height,textures,isUnlocked,getSenet,onSenet,onVisit,onRangeStart,onRangeExit,onImpact=()=>{},onClatter=()=>{},onSpin=()=>{},message=()=>{},course=null,site=null,prefix='',includeTable=true,tableScene=null,courseExitLabel=null,speedRun=false}){
 const C=root.PotGameCore,rangeOrigin=site||{x:-28,z:-52},tableSite={x:12,z:-57},group=new T.Group(),range=new T.Group(),table=new T.Group();
 group.name='Outdoor games';scene.add(group);range.name='Throwing-stick practice range';range.position.set(rangeOrigin.x,height(rangeOrigin.x,rangeOrigin.z)+.06,rangeOrigin.z);group.add(range);table.name='Outdoor Senet table';table.position.set(tableSite.x,height(tableSite.x,tableSite.z),tableSite.z);if(includeTable)(tableScene||group).add(table);
 const keys=new Set(),sources=[],potSources=[],shardSources=[],pots=[],fragments=[],fallen=[],dust=[],colliders=[],ray=new T.Raycaster(),point=new T.Vector2(),up=new T.Vector3(0,1,0),flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);
 const chasePitch=-.165;
 const chargeKey=course?'KeyE':'Space',chargeLabel='left mouse',chargeSpeed=C.chargeSpeed;let sprint=null;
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
   stopClock();timedFinish=clock();
   feedback('Six pots and the finish line! Time '+timedFinish+' s',3600);
  }
 }
 const finished=()=>hits===(challenge?.count??pots.length);
 // A practice copy can be charged as soon as the previous stick leaves the hand.
 const flights=[];
 const canThrow=()=>!finished()&&(!challenge||challenge.ready);
 function launchLabel(){
  if(finished()&&(speedRun||challenge))return speedRun&&!challenge&&!timedFinish?'Cross the finish line':'Round complete';
  if(challenge&&!challenge.ready)return course?'Waiting for runners…':'Mummy down!';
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
 const pad=new T.Mesh(new T.PlaneGeometry(10,32),new T.MeshStandardMaterial({color:0xbaa782,roughness:1,map:textures?.gravel}));pad.rotation.x=-Math.PI/2;pad.position.set(0,.01,-13);pad.receiveShadow=true;pad.visible=!course;pad.userData.outdoorSolid=true;range.add(pad);if(!course)colliders.push(pad);
 const line=new T.Mesh(new T.BoxGeometry(course?6:10,.025,course ? .08 : .14),new T.MeshStandardMaterial({color:0xf0dfb5,roughness:1}));line.position.set(0,.025,0);range.add(line);
 // The timber platform is part of the chase only. The pot course still
 // uses the regular floor and the full set of movement controls.
 const platform=course?new T.Mesh(new T.BoxGeometry(4.64,1.5,2.3),wood):null;
 if(platform){platform.name='Raised throwing platform';platform.visible=false;platform.position.set(0,.76,.6);range.add(platform);}
 const guideGeometry=new T.BufferGeometry();guideGeometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(64*3),3));const guide=new T.Points(guideGeometry,new T.PointsMaterial({color:0xffdf7d,size:.035,transparent:true,opacity:.95,depthTest:false,depthWrite:false}));guide.renderOrder=20;range.add(guide);
 const landing=new T.Mesh(new T.RingGeometry(.26,.32,32),new T.MeshBasicMaterial({color:0xf4d17a,side:T.DoubleSide,transparent:true,opacity:.85,depthTest:false,depthWrite:false}));landing.rotation.x=-Math.PI/2;landing.renderOrder=21;range.add(landing);
 const activities=document.createElement('div');activities.id='outside-activities';activities.innerHTML='<button id="outside-pot-game" disabled>Find the throwing sticks to practise</button><button id="outside-senet-table" disabled>Collect Senet to set up the table</button><p>Outdoor activities unlock when you collect their objects.</p>';if(!includeTable)activities.querySelector('#outside-senet-table').remove();register(activities);document.getElementById('outside-transport').append(activities);
 const ui=document.createElement('section');ui.id='throwing-game-ui';ui.hidden=true;ui.setAttribute('aria-label',activityName);ui.innerHTML='<header class="throw-header"><h2>Throwing-stick practice</h2><p id="throw-score" role="status">0 / 6 pots · 0 throws</p><div><button id="throw-exit">Explore outside · Esc</button><button id="throw-reset">Reset pots</button><button id="throw-effects">Effects on</button></div></header><p id="throw-feedback" role="status"></p><div class="throw-aim-reticle" aria-hidden="true">+</div><div class="throw-controls"><div class="throw-readout"><span id="throw-stick-name">Stick 1</span><span id="throw-angle">Angle 18°</span><output id="throw-distance">Short throw</output></div><div id="throw-charge" role="progressbar" aria-label="Throw power" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><button id="throw-launch">Hold left-click to charge · release to throw</button><p>WASD moves behind the line · drag or use arrow keys to aim<br>Look to aim · hold left-click to set power<br>Arc and circle show full-charge reach · meter sets throw power</p></div>';register(ui);document.body.append(ui);
 if(course){ui.classList.add('course-ui');$('throw-exit').textContent=courseExitLabel||'Course menu · Esc';ui.querySelector('h2').textContent='Run & throw course';ui.querySelector('.throw-controls p').textContent='WASD moves · double-tap W / Shift runs · Space jumps · C crouches · drag / arrows aim · hold left-click, release to throw. Arc and circle show full-charge reach; meter sets throw power.';const restart=document.createElement('button');restart.textContent='Restart course';restart.hidden=speedRun;restart.onclick=()=>{practice=course.reset();reset();canvas.focus({preventScroll:true});};ui.querySelector('.throw-header div').append(restart);}
 const directions=ui.querySelector('.throw-controls p'),regularHelp=directions.textContent;
 $('outside-pot-game').onclick=()=>start();if(includeTable)$('outside-senet-table').onclick=()=>onVisit({x:tableSite.x+1.5,z:tableSite.z+1.5},{x:tableSite.x,y:table.position.y+1,z:tableSite.z});
 function feedback(text,duration=3){$('throw-feedback').textContent=text;feedbackUntil=performance.now()+duration*1000;}
 function controls(){const write=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};const percent=Math.round(power*100);$('throw-charge').setAttribute('aria-valuenow',String(percent));$('throw-charge').setAttribute('aria-valuetext',percent+' percent power');$('throw-charge').firstElementChild.style.transform='scaleX('+power+')';write('throw-distance','Max ~'+predictedDistance.toFixed(1)+' m');write('throw-angle','Angle '+Math.round(elevation*radians)+'°');write('throw-score',hits+(challenge?' / '+challenge.count+(course?' stops · ':' hits · '):' / 6 pots · ')+shots+' '+(shots===1?'throw':'throws'));write('throw-stick-name','Stick '+(selected+1)+(charging?' charging':' ready'));write('throw-launch',launchLabel());$('throw-launch').disabled=!canThrow();const enabled=$('tomb-sound')?.getAttribute('aria-pressed')!=='false';write('throw-effects',enabled?'Effects on':'Effects off');}
 function chooseStick(){if(heldStick)camera.remove(heldStick);heldStick=sources[selected]?.clone(true)||null;if(!heldStick)return;heldStick.name='Ready throwing stick '+(selected+1);heldStick.traverse(o=>{o.layers.set(3);if(o.isMesh)o.castShadow=false;});if(challenge&&!course)heldStick.position.set(.51,-.48,-1);else heldStick.position.set(.36,-.27,-1);heldStick.rotation.set(-.4,.2,-.7);camera.add(heldStick);}
 function clearTransient(){onSpin({active:false});for(const shot of flights)scene.remove(shot.object);flights.length=0;for(const f of fragments)scene.remove(f.object);fragments.length=0;for(const f of fallen)scene.remove(f.object);fallen.length=0;for(const f of dust){scene.remove(f.object);f.object.geometry.dispose();f.object.material.dispose();}dust.length=0;}
 function reset(){charging=null;sprint=null;keys.clear();clearTransient();for(const pot of pots){pot.broken=false;pot.toppled=false;pot.tip=null;pot.object.position.copy(pot.home);pot.object.quaternion.identity();pot.object.visible=group.visible&&!challenge;pot.tag.visible=!challenge;}
  clockStart=timedFinish=null;elapsed=0;drag=null;
  if(challenge||(active&&speedRun)){
   aim=0;elevation=course&&challenge?chasePitch:0;
   practice=course?course.reset():{x:0,z:C.throwingStance};
   challenge?.reset(range.position);
  }
  shots=hits=0;power=0;$('throw-feedback').textContent='';controls();}
 async function start({target=null,hosted=false}={}){if(!ready){message('The practice copies are still loading.');return;}if(!isUnlocked('throwing-sticks-ai')){message('Collect the throwing sticks in the tomb first.');return;}if(active||!await onRangeStart())return;challenge=target;fromMummy=hosted;
  const title=challenge?(course?'Stop the mummy':challenge.title):speedRun?'Pot speed run':(course?'Run & throw course':'Throwing-stick practice');
  if(platform)platform.visible=!!challenge;
  if(course)directions.textContent=challenge?'A / D move sideways · drag or use arrows to aim · hold left-click to charge, release to throw.':regularHelp;
  ui.querySelector('h2').textContent=title;
  ui.setAttribute('aria-label',title);
  // Keep the clear strip above the roof for the airborne target.
  const notice=$('throw-feedback');
  notice.style.top=course&&challenge?'2%':'';
  notice.style.maxWidth=course&&challenge?'max(200px, calc(100vw - 770px))':'';
  $('throw-reset').textContent=challenge?'Play again':speedRun?'Restart run':'Reset pots';
  $('throw-exit').textContent=fromMummy?'Back to mummy · Esc':courseExitLabel||(course?'Course menu · Esc':'Explore outside · Esc');
  previousFov=camera.fov;active=true;practice=course?course.reset():{x:0,z:C.throwingStance};aim=0;elevation=C.angle;document.body.classList.add('throwing-practice');ui.hidden=false;sign.visible=false;reset();chooseStick();canvas.focus({preventScroll:true});feedback(challenge?(course?'':challenge.instruction):speedRun?'Six pots and the finish line. Move or charge to start the clock.':course?'Double-tap W or hold Shift + W to run. Space jumps, C crouches. Hold left-click to charge and release to throw while moving.':'Stay behind the line. Aim, hold left-click, then release.',5);}
 function exit(){if(!active)return;if(platform)platform.visible=false;charging=null;keys.clear();drag=null;active=false;ui.hidden=true;document.body.classList.remove('throwing-practice');if(heldStick){camera.remove(heldStick);heldStick=null;}camera.fov=previousFov;camera.updateProjectionMatrix();const hosted=fromMummy;challenge?.exit?.();challenge=null;fromMummy=false;reset();sign.visible=true;guide.visible=landing.visible=false;onRangeExit({x:range.position.x+practice.x,z:range.position.z+practice.z,feet:range.position.y+(course?practice.feet:.01)},{x:2.45,y:height(2.45,-21.8)+1,z:-21.8},hosted);}
 function beginCharge(input){if(!active||!canThrow()||charging||document.querySelector('dialog[open]'))return;tickRace(true);charging={input,started:performance.now()};power=0;controls();}
 function endCharge(cancel=false){if(!charging)return;if(!cancel)power=C.chargePower((performance.now()-charging.started)/1000,chargeSpeed);charging=null;if(!cancel&&!document.hidden&&!document.querySelector('dialog[open]'))launch();else power=0;controls();}
 function shotOrigin(local=false){const p=C.releasePoint(camera.fov,camera.aspect);releaseVector.set(p.x,p.y,p.z).applyMatrix4(camera.matrixWorld);return{x:releaseVector.x-(local?range.position.x:0),y:releaseVector.y-(local?range.position.y:0),z:releaseVector.z-(local?range.position.z:0)};}
 function aimedShot(strength,local=false){camera.getWorldDirection(lookDirection);const eye={x:camera.position.x-(local?range.position.x:0),y:camera.position.y-(local?range.position.y:0),z:camera.position.z-(local?range.position.z:0)};return C.shotFromView(shotOrigin(local),eye,lookDirection,strength);}
 function updateGuide(){const show=canThrow();guide.visible=landing.visible=show;if(!show)return;const shot=aimedShot(1,true);let ground=.035,path;for(let i=0;i<4;i++){path=C.trajectory(shot,64,ground);if(!course)break;const y=course.floorAt(path.landing.x+range.position.x,path.landing.z+range.position.z,path.landing.y+range.position.y+.05)-range.position.y+.025;if(!Number.isFinite(y)||Math.abs(y-ground)<.002)break;ground=y;}path=C.trajectory(shot,64,ground);const positions=guideGeometry.attributes.position;for(const[i,p]of path.points.entries())positions.setXYZ(i,p.x,p.y,p.z);positions.needsUpdate=true;guideGeometry.computeBoundingSphere();landing.position.set(path.landing.x,path.landing.y,path.landing.z);predictedDistance=Math.hypot(path.landing.x-practice.x,path.landing.z-practice.z);controls();}
 function launch(){if(!active||!canThrow())return;updateCamera(camera);const shot=aimedShot(power),object=sources[selected].clone(true),thrown=selected,yaw=Math.atan2(-shot.velocity.x,-shot.velocity.z);object.position.set(shot.origin.x,shot.origin.y,shot.origin.z);object.quaternion.setFromAxisAngle(up,yaw).multiply(flat);object.name='Horizontally spinning practice stick';scene.add(object);flights.push({...shot,object,power,yaw,stick:thrown,phase:0});power=0;shots++;selected=1-selected;chooseStick();$('throw-feedback').textContent='';controls();}
 function makeDust(pot){const count=32,positions=new Float32Array(count*3),vel=[];for(let i=0;i<count;i++){positions[i*3]=pot.object.position.x;positions[i*3+1]=pot.object.position.y+.5;positions[i*3+2]=pot.object.position.z;const a=i/count*Math.PI*2;vel.push(new T.Vector3(Math.cos(a)*(1+i%3*.3),.4+i%4*.2,Math.sin(a)*(1+i%3*.3)));}const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));const object=new T.Points(geometry,new T.PointsMaterial({color:0xd6b58c,size:.11,transparent:true,opacity:.55,depthWrite:false}));scene.add(object);dust.push({object,vel,age:0});}
 function breakPot(pot,hit){pot.broken=true;pot.object.visible=false;hits++;const source=shardSources[pot.variant];for(const[i,node]of source.entries()){const object=node.clone(true);object.position.multiplyScalar(pot.scale).add(pot.object.position);object.scale.multiplyScalar(pot.scale);scene.add(object);const center=new T.Box3().setFromObject(object).getCenter(new T.Vector3()),angle=Math.atan2(center.z-pot.object.position.z,center.x-pot.object.position.x);fragments.push({object,age:0,settled:false,v:new T.Vector3(Math.cos(angle)*(1.7+i%3*.4),1.3+i%4*.45,Math.sin(angle)*(1.7+i%3*.4)-.7),spin:new T.Vector3((i%3-1)*5,2.5+i*.2,(i%2?1:-1)*4)});}makeDust(pot);onImpact();feedback(hits===pots.length?(speedRun?'Six pots down! Cross the finish line.':'All six pots down! Reset to play again.'):'Shattered! '+(pots.length-hits)+' left · stick '+(selected+1)+' ready.',hits===pots.length?20:3);}
 function tipPot(pot,velocity){if(pot.broken||pot.toppled)return;pot.toppled=true;hits++;const direction=new T.Vector3(velocity.x,0,velocity.z).normalize();if(!direction.lengthSq())direction.set(0,0,-1);pot.tip={age:0,axis:new T.Vector3().crossVectors(up,direction).normalize(),start:pot.object.quaternion.clone()};feedback(hits===pots.length?(speedRun?'Six pots down! Cross the finish line.':'All six pots down! Reset to play again.'):'Knocked over! '+(pots.length-hits)+' left.');controls();}
 function miss(shot){
  if(challenge){challenge.miss();feedback('Missed! Try another throw.');return;}
  const intact=pots.filter(p=>!p.broken&&!p.toppled);if(!intact.length)return;const nearest=intact.reduce((a,b)=>Math.hypot(a.object.position.x-shot.position.x,a.object.position.z-shot.position.z)<Math.hypot(b.object.position.x-shot.position.x,b.object.position.z-shot.position.z)?a:b);feedback(Math.abs(nearest.object.position.x-shot.position.x)>.8?'Adjust the angle or move sideways, then try again.':shot.position.z>nearest.object.position.z?'Short. Hold '+chargeLabel+' a little longer.':'Long. Release '+chargeLabel+' a little earlier.');}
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
 function clearControls(){stopClock();sprint=null;keys.clear();drag=null;endCharge(true);onSpin({active:false});}window.addEventListener('blur',clearControls);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls();});
 function aimAt(yaw,pitch){
  if(!active)return;
  aim=course?yaw:C.clamp(yaw,-1.05,1.05);
  elevation=C.clamp(pitch,-45/radians,60/radians);
  controls();
 }
 canvas.addEventListener('pointermove',e=>{
  if(!active||!drag?.aim||drag.id!==e.pointerId)return;
  aimAt(aim-(e.clientX-drag.x)*.0035,elevation-(e.clientY-drag.y)*.0025);
  drag.x=e.clientX;drag.y=e.clientY;
 });
 function target(p=null){if(active)return null;point.copy(p||new T.Vector2());ray.setFromCamera(point,camera);ray.far=4;const candidates=[];if(unlockSenet)candidates.push({object:table,label:'Senet table',action:onSenet});if(unlockSticks)candidates.push({object:sign,label:'Throwing-stick practice',action:()=>start()});for(const item of candidates)if(group.visible&&ray.intersectObject(item.object,true).length)return item;return null;}
 function updateCamera(view){if(!active)return false;const x=range.position.x+practice.x,z=range.position.z+practice.z,motion=practice.motion,eye=course?practice.feet+practice.height-.39:1.68;
  const lift=course&&challenge?1.5:0;
  const side=0,back=0;view.position.set(x+Math.cos(aim)*((motion?.x||0)-side)+Math.sin(aim)*back,range.position.y+eye+lift+(motion?.y||0),z-Math.sin(aim)*((motion?.x||0)-side)+Math.cos(aim)*back);const targetX=x-Math.sin(aim)*10,targetZ=z-Math.cos(aim)*10;view.lookAt(targetX,view.position.y+Math.tan(elevation)*Math.hypot(targetX-view.position.x,targetZ-view.position.z),targetZ);if(course)view.rotateZ(motion?.roll||0);const fov=course?72+(motion?.fov||0):78;if(view.fov!==fov){view.fov=fov;view.updateProjectionMatrix();}view.updateMatrixWorld(true);updateGuide();return true;}
 function updateBoard(){if(!includeTable||!isUnlocked('senet')||board)return;unlockSenet=true;$('outside-senet-table').disabled=false;$('outside-senet-table').textContent='Visit the Senet table';const source=getSenet();if(!source)return;board=source.clone(true);board.visible=true;board.traverse(o=>o.layers.set(0));board.position.set(0,0,0);const box=new T.Box3().setFromObject(board),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),scale=1.55/Math.max(size.x,size.z);board.scale.multiplyScalar(scale);board.position.sub(center.multiplyScalar(scale));board.position.y+=.9+size.y*scale/2;table.add(board);}
 function update(dt,{outside,paused=false}){group.visible=outside||active;for(const pot of pots)pot.object.visible=(outside||active)&&!challenge&&!pot.broken;const found=isUnlocked('throwing-sticks-ai');if(found!==unlockSticks){unlockSticks=found;$('outside-pot-game').disabled=!ready||!found;$('outside-pot-game').textContent=found?activityName:course?'Find the throwing sticks for the course':'Find the throwing sticks to practise';}updateBoard();if(!active||paused||document.hidden){if(active)clearControls();return;}
  played+=dt;
  const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
  if(course&&challenge){
   // Always strafe along the platform, even while looking diagonally.
   const lateral=C.clamp(side+(course.strafe?.()||0),-1,1);
   practice.x=C.clamp(practice.x+lateral*dt*2.65,-2.04,2.04);
  }else if(course){
   practice=course.step(practice,{side,forward,yaw:aim,run:keys.has('ShiftLeft')||keys.has('ShiftRight')||!!sprint?.boost,dt});
  }else practice=C.movePractice(practice,side,forward,aim,dt);
  if(practice.notice)feedback(practice.notice,4);
  const turn=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*.8;aim=course?aim+turn:C.clamp(aim+turn,-1.05,1.05);elevation=C.clamp(elevation+(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt*.4,-45/radians,60/radians);
  const moving=!!(charging||flights.length||side||forward||course?.strafe?.()||practice.motion?.speed||!practice.grounded||practice.crouched);
  const result=challenge?.update(dt,moving,practice);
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
  if(feedbackUntil&&performance.now()>feedbackUntil&&!finished())$('throw-feedback').textContent='';if(charging){power=C.chargePower((performance.now()-charging.started)/1000,chargeSpeed);}if(heldStick){heldStick.visible=!(challenge&&!course&&finished());heldStick.rotation.x=-.4-(charging?power*.85:0);}controls();
  // Resolve each stick independently. Only the newest airborne stick drives
  // the shared spin sound. Older impacts must never reset the next charge.
  for(let i=0;i<flights.length;){
   const flight=flights[i];
   const event=C.advance(flight,dt,challenge?.targets??pots,course?(x,z)=>course.floorAt(x,z,flight.position.y+.04):()=>range.position.y+.01,course?.barrier||challenge?.barrier);
   flight.phase=C.spinPhase(flight.time,flight.power);
   const {position,object}=flight,yaw=flight.yaw+flight.phase;
   object.position.set(position.x,event&&!course?Math.max(range.position.y+.04,position.y):position.y,position.z);
   object.quaternion.setFromAxisAngle(up,yaw).multiply(flat);
   if(!event){i++;continue;}
   flights.splice(i,1);
   if(canThrow()){
    if(event.type==='hit'){
     if(challenge){hits++;feedback(challenge.hit(event.pot),finished()?20:2);onClatter();}
     else breakPot(event.pot,event.point);
    }else{
     if(event.type==='obstacle')feedback(course&&!challenge?'Hit the obstacle. Move around it, jump, or aim over it.':'Blocked! Aim higher or move sideways.');
     else miss(flight);
     onClatter();
    }
   }
   fallen.push({object,age:0,skid:C.makeSkid(flight),yaw,clattered:event.type==='ground'});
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
  for(let i=fallen.length-1;i>=0;i--){const f=fallen[i];f.age+=dt;if(!f.skid.done){const events=C.advanceSkid(f.skid,dt,challenge?[]:pots,()=>range.position.y+.01);for(const event of events){if(event.type==='tip')tipPot(event.pot,f.skid.velocity);if(event.type==='clatter'&&!f.clattered){onClatter();f.clattered=true;}}f.object.position.set(f.skid.position.x,f.skid.position.y,f.skid.position.z);f.yaw+=Math.hypot(f.skid.velocity.x,f.skid.velocity.z)*dt*1.8;f.object.quaternion.setFromAxisAngle(up,f.yaw).multiply(flat);}if(f.age>12){scene.remove(f.object);fallen.splice(i,1);}}
  if(charging&&!canThrow())endCharge(true);
  if(speedRun&&!challenge&&finished())tickRace(true);
 }
 async function init(){const prefix='assets/egypt/games/',files=['throwing-stick-left.glb','throwing-stick-right.glb','practice-pot-01.glb','practice-pot-02.glb','practice-pot-01-shards.glb','practice-pot-02-shards.glb'],loaded=await Promise.all(files.map(file=>loader.loadAsync(prefix+file)));sources.push(loaded[0].scene,loaded[1].scene);potSources.push(loaded[2].scene,loaded[3].scene);shardSources.push(C.shardNodes(loaded[4].scene),C.shardNodes(loaded[5].scene));if(shardSources.some(parts=>parts.length!==12))throw Error('The twelve pot fragments did not load.');// Keep timed targets clear of the low roof, stair treads, crates and fences.
 const positions=speedRun?[[0,-6],[-1.45,-9],[1.32,-13.3],[-.95,-17.1],[1.28,-23.6],[-.2,-28.9]]:null;
 for(const[i,base]of C.targets.entries()){
  const def=positions?{...base,x:positions[i][0],z:positions[i][1]}:base;
  const lift=speedRun&&i===3 ? .8 : 0;
  const object=potSources[i%2].clone(true),scale=1.4;object.scale.setScalar(scale);object.position.set(range.position.x+def.x,range.position.y+.025+lift,range.position.z+def.z);scene.add(object);object.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});const tag=label(Math.round(-def.z)+' m',1);tag.position.set(def.x,1.32+lift,def.z);range.add(tag);pots.push({...def,variant:i%2,scale,object,tag,bounds:new T.Box3().setFromObject(object),home:object.position.clone(),broken:false,toppled:false});}ready=true;$('outside-pot-game').disabled=!unlockSticks;guide.visible=landing.visible=false;controls();}
 // Sample the live round on demand. No target, character or score references
 // escape to the playtester. Time advances only on unpaused simulation frames.
 let played=0;
 function readRound(){
  if(!active)return null;
  const targets=[];
  for(const [index,target] of (challenge?.targets??pots).entries()){
   if(target.broken||target.toppled)continue;
   const {min,max}=target.bounds;
   targets.push({index,x:(min.x+max.x)/2,y:(min.y+max.y)/2,z:(min.z+max.z)/2});
  }
  return {played,shots,hits,count:challenge?.count??pots.length,targets,aim,elevation,power,
   charging:!!charging,inFlight:flights.length,ready:canThrow(),state:challenge?.state,wave:challenge?.wave,
   complete:challenge?challenge.complete:speedRun?!!timedFinish:finished(),timedFinish,
   eye:{x:camera.position.x,y:camera.position.y,z:camera.position.z},aspect:camera.aspect,fov:camera.fov,
   x:practice.x,distance:-practice.z,grounded:practice.grounded,crouched:practice.crouched};
 }
 return{init,start,update,updateCamera,target,aimAt,readRound,pause:clearControls,get challenge(){return challenge;},get timedFinish(){return timedFinish;},get clock(){return clock();},get potsDone(){return finished();},get ui(){return ui;},get movement(){return course?{...practice,x:range.position.x+practice.x,z:range.position.z+practice.z,feet:range.position.y+practice.feet,yaw:aim}:null;},interact(p){const item=target(p);if(!item)return false;item.action();return true;},get active(){return active;},get inspectionGroup(){return heldStick;},colliders,exit,cancelCharge:()=>endCharge(true)};
}};
})(window);

;
/* Load just the nearby range host. Both games share geometry across their active characters. */
(function(root){
 'use strict';
 const loadAt=14, unloadAt=19, talkAt=4;

 function dispose(model){
  model.scene.removeFromParent();
  const textures=new Set(),materials=new Set(),geometries=new Set(),skeletons=new Set();
  model.scene.traverse(node=>{
   if(node.skeleton)skeletons.add(node.skeleton);
   if(!node.isMesh)return;
   geometries.add(node.geometry);
   for(const m of [node.material].flat())materials.add(m);
  });
  for(const m of materials)for(const t of Object.values(m))if(t?.isTexture)textures.add(t);
  for(const item of [...skeletons,...geometries,...materials,...textures])item.dispose();
  for(const t of textures)t.image?.close?.();
 }

 function actor(T,model){
  const body=model.scene,mixer=new T.AnimationMixer(body);
  body.name='Throwing range mummy';
  // No dynamic shadow pass or per-frame skinned triangle picking.
  body.traverse(n=>{if(n.isMesh){n.castShadow=false;n.frustumCulled=false;}});
  const actions=new Map(model.animations.map(c=>[c.name,mixer.clipAction(c)]));
  let current;
  function play(name,speed=1,once=false,blend=.16){
   const next=actions.get(name);
   if(current===next&&(next.isRunning()||speed===0))return;
   next.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1);
   next.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);
   next.clampWhenFinished=once;
   if(current&&current!==next){
    if(blend)next.crossFadeFrom(current,blend,false);
    else current.stop();
   }
   current=next.play();
  }
  play('Idle');mixer.update(0);
  let alpha=1;
  function fade(value){
   if(value===alpha)return;
   alpha=value;
   body.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of [o.material].flat()){
     if(m.transparent!==(value<1)){m.transparent=value<1;m.needsUpdate=true;}
     m.opacity=value;
    }
   });
  }
  return {body,play,fade,get ended(){return current?.clampWhenFinished&&current.paused;},seek:f=>{current.time=f*current.getClip().duration;},tick:dt=>mixer.update(dt),release(){
   mixer.stopAllAction();mixer.uncacheRoot(body);dispose(model);
  }};
 }

 // Clone the skeleton and mixer, sharing the GLB's geometry and atlas.
 function crowd(T,model,runners=false){
  const members=[],source=model.scene;
  function copy(){
   const body=source.clone(true),originals=[],clones=[];
   source.traverse(o=>originals.push(o));body.traverse(o=>clones.push(o));
   const map=new Map(originals.map((o,i)=>[o,clones[i]]));
   for(const o of originals)if(o.isSkinnedMesh){
    const mesh=map.get(o),skeleton=o.skeleton.clone();
    skeleton.bones=o.skeleton.bones.map(b=>map.get(b));
    mesh.bind(skeleton,o.bindMatrix);
    // Runner opacity changes independently. Keep the textures shared.
    if(runners)mesh.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();
   }
   return {scene:body,animations:model.animations};
  }
  function get(i){
   if(members[i])return members[i];
   const player=actor(T,i?copy():model);
   if(i)source.parent.add(player.body);
   player.body.name=runners?(i?'Chase runner '+(i+1):'Throwing range mummy'):'Range mummy '+(i+1);player.body.visible=false;
   members.push(player);return player;
  }
  // A single transparent draw call grounds the whole crowd. No shadow pass.
  let shade;
  const pose=new T.Object3D();
  function shadow(i,body,down){
   if(!shade){
    const pixels=new Uint8Array(32*32*4);
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
     const d=((x-15.5)**2+(y-15.5)**2)/256;
     pixels.set([255,255,255,Math.round(140*Math.max(0,1-d)**2)],4*(y*32+x));
    }
    const texture=new T.DataTexture(pixels,32,32);
    texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
    shade=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
     map:texture,color:0x442510,transparent:true,depthWrite:false}),10);
    shade.frustumCulled=false;shade.count=0;
   }
   if(!shade.parent)source.parent.add(shade);
   pose.position.copy(body.position);pose.position.y+=.004;
   pose.rotation.set(-Math.PI/2,body.rotation.y,0,'YXZ');
   pose.translateY(-.55*down);pose.scale.set(1.7,1.15+2*Math.abs(down),1);pose.updateMatrix();
   shade.setMatrixAt(i,pose.matrix);shade.count=Math.max(shade.count,i+1);shade.instanceMatrix.needsUpdate=true;
  }
  function hide(){
   if(shade)shade.count=0;
   for(const p of members)p.body.visible=false;
  }
  function release(){
   // All clones share the original's textures and buffers.
   for(const p of members.slice(1)){
    p.body.removeFromParent();
    p.body.traverse(o=>{
     o.skeleton?.dispose();
     if(runners&&o.isSkinnedMesh)for(const m of [o.material].flat())m.dispose();
    });
   }
   if(shade){
    shade.removeFromParent();shade.geometry.dispose();shade.material.map.dispose();shade.material.dispose();shade.dispose();
   }
   members[0].release();members.length=0;
  }
  const host=get(0);
  return {get,host,hide,shadow,release,runners};
 }

 // One instanced mesh for the optional cover. The same footprints drive
 // stick collisions, starting positions and the walkers' steering.
 function buildCover(T,parent){
  const group=new T.Group(),pieces=[],blocks=[];
  group.name='Range crates and stone walls';
  function part(x,y,z,w,h,d,color,angle=0){
   const pose=new T.Object3D();
   pose.position.set(x,y,z);pose.rotation.z=angle;pose.scale.set(w,h,d);pose.updateMatrix();
   pieces.push({matrix:pose.matrix,color:new T.Color(color)});
  }
  function add(x,z,w,h,d,crate){
   const box=new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2));
   blocks.push({x,z,w,d,box,world:new T.Box3()});
   if(crate){
    part(x,h/2,z,w-.04,h,d-.04,0x8a5029);
    for(const sign of [-1,1]){
     part(x+sign*(w/2-.056),h/2,z,.112,h,d,0xc58b4b);
     part(x,h/2+sign*(h/2-.055),z,w,.11,d,0xc58b4b);
    }
    const a=w-.2,b=h-.2;
    for(const sign of [-1,1])part(x,h/2,z+d/2,.94*Math.hypot(a,b),.085,.04,0xb77b3c,sign*Math.atan2(b,a));
   }else{
    for(let row=0;row<3;row++){
     const n=row===1?2:3;
     for(let j=0;j<n;j++)part(x+w*((j+.5)/n-.5),h*(row+.5)/3,z,w/n-.018,h/3-.015,d,
      [0xb89c77,0xa6825f,0xc2a785][(j+row)%3]);
    }
    part(x,h-.055,z,w,.11,d+.04,0xe2c391);
   }
  }
  add(.25,-6.8,2.1,1.04,.6,false);
  add(-3.1,-9.85,1.16,1.15,1.14,true);
  add(1.86,-12.7,1.15,1.15,1.12,true);
  add(-.92,-16.1,2.6,1.12,.65,false);
  add(.68,-20.5,1.18,1.16,1.14,true);
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:1}),pieces.length);
  pieces.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
  group.add(mesh);parent.add(group);
  return {
   place(origin){
    group.position.copy(origin);
    for(const b of blocks)b.world.copy(b.box).translate(origin);
   },
   clearance(x,z){
    let r=Infinity;
    for(const b of blocks){
     const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);
     r=Math.min(r,dx*dx+dz*dz);
    }
    return r;
   },
   barrier(a,b){
    let t=Infinity;
    for(const block of blocks){
     const u=root.PotGameCore.segmentBox(a,b,block.world,.08);
     if(u!==null)t=Math.min(t,u);
    }
    return t===Infinity?null:{t,point:{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}};
   },
   release(){group.removeFromParent();mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}
  };
 }

 function challenge(T,pool,{number=0,stationary=false,obstacles=false,random=Math.random}={}){
  let cover;
  // Coordinates are relative to the throwing line, with negative Z downrange.
  // The first four span the whole pad even on lower-powered devices.
  // Offset sightlines so short throws don't hide all the longer targets.
  const slots=[[-1.97,-4.45],[3.35,-9.8],[-3.48,-16.25],[.72,-23.8],
   [3.65,-5.54],[-.56,-12.3],[3.32,-19.35],[-2.39,-7.16],[-1.73,-21.6],[1.69,-14.34]];
  const members=[],targets=[];
  const headSize=new T.Vector3(.92,.92,.9),torsoSize=new T.Vector3(.58,1.08,.5);
  const center=new T.Vector3();
  const between=(lo,hi)=>lo+random()*(hi-lo);
  const pick=list=>list[Math.floor(random()*list.length)];
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  // Keep overlapping roaming areas, so the whole crowd can't drift to
  // the middle of the pad after a few changes of direction.
  const inside=(x,z,m)=>Math.abs(x)<=4.26&&z<=-3.65&&z>=-25&&Math.abs(z-m.home)<=3.65;
  const rests=['Idle','Sway','Reel'];
  // Clip speed in metres per second. Negative strides travel backwards.
  const gaits={Wander:.57,Retreat:-.58,Hurry:1.36,Veer:1.25,Backpedal:-1.16};
  const strides=Object.keys(gaits);
  let origin,hits,adding,sample,frames,phase,wait,flip,firstGait,firstRest,falls,lastFall;
  function bounds(m){
   const body=m.player.body;
   body.updateMatrixWorld(true);
   center.set(0,.43,0).applyMatrix4(m.head.matrixWorld);
   m.boxes[0].bounds.setFromCenterAndSize(center,headSize);
   center.set(0,.53,0).add(body.position);
   m.boxes[1].bounds.setFromCenterAndSize(center,torsoSize);
  }
  // A standing target is a point. From the moment it is hit, reserve the
  // whole segment from its feet to the final position of its head.
  function distanceSq(x,z,o){
   let dx=x-o.x,dz=z-o.z;
   if(o.state!=='live'){
    const t=Math.max(0,Math.min(o.length,dx*o.sx+dz*o.sz));
    dx-=t*o.sx;dz-=t*o.sz;
   }
   return dx*dx+dz*dz;
  }
  function space(x,z,m){
   let r=cover?cover.clearance(x,z):Infinity;
   for(const o of members)if(o!==m)r=Math.min(r,distanceSq(x,z,o));
   return r;
  }
  function motion(m,clip,first){
   m.clip=clip;
   m.player.play(clip,m.rate,false,first?0:.23);
   m.player.seek(random());
  }
  function rest(m,first){
   m.time=between(.65,2.85)*(stationary?2:1);
   m.speed=0;
   motion(m,first?rests[(firstRest+m.i)%3]:pick(rests.filter(c=>c!==m.clip)),first);
  }
  function travel(m,first){
   // Pick a new destination independently. Favour a return towards the
   // starting depth after a long excursion, keeping near and far throws.
   let x,z;
   for(let tries=0;tries<16;tries++){
    x=between(-4.21,4.21);z=m.home+between(-3.3,3.3);
    if(inside(x,z,m)&&space(x,z,m)>1.55&&(x-m.x)**2+(z-m.z)**2>3)break;
    x=0;z=m.home;
   }
   m.goalX=x;m.goalZ=z;
   const choices=strides.filter(c=>c!==m.clip&&Math.sign(gaits[c])===Math.sign(z-m.z));
   const clip=first?strides[(firstGait+m.i)%strides.length]:
    pick(choices.length&&random()<.72?choices:strides.filter(c=>c!==m.clip));
   m.speed=Math.abs(gaits[clip])*m.rate;
   m.time=between(1.7,4.3)/Math.max(.85,m.speed);
   m.angle=Math.atan2(x-m.x,z-m.z);m.steerIn=0;
   motion(m,clip,first);
  }
  // Look ahead a few times a second. Prefer a clear tangent around a
  // fallen body over walking straight at it and reversing on contact.
  function steer(m){
   const goal=Math.atan2(m.goalX-m.x,m.goalZ-m.z);
   let best=-Infinity;
   for(const offset of [0,.44,-.44,.88,-.88,1.32,-1.32,1.85,-1.85,2.45,-2.45,Math.PI]){
    const a=goal+offset,dx=Math.sin(a),dz=Math.cos(a);
    let score=Math.cos(offset)+.56*Math.cos(a-m.angle);
    for(const step of [.35,.8,1.35]){
     const x=m.x+step*dx,z=m.z+step*dz;
     if(!inside(x,z,m)){score-=1.85/step;break;}
     const clearance=space(x,z,m);
     if(clearance<1.05){score-=2/step;break;}
     if(clearance<1.85)score-=.36*(1.85-clearance);
    }
    if(score>best){best=score;m.desired=a;}
   }
   m.steerIn=between(.12,.21);
  }
  function walk(m,dt){
   const body=m.player.body;
   m.time-=dt;
   if(m.time<=0){
    if(stationary||(m.speed&&random()<.53))rest(m);
    else travel(m);
   }
   let yaw=Math.atan2(-m.x,-m.z);
   if(m.speed){
    m.steerIn-=dt;
    if(m.steerIn<=0)steer(m);
    const turn=wrap(m.desired-m.angle);
    m.angle+=Math.sign(turn)*Math.min(Math.abs(turn),dt*4.8);
    yaw=m.angle+(gaits[m.clip]<0?Math.PI:0);
    const step=dt*m.speed*Math.max(.13,Math.cos(turn));
    const x=m.x+step*Math.sin(m.angle),z=m.z+step*Math.cos(m.angle);
    if(inside(x,z,m)&&space(x,z,m)>=1){
     m.x=x;m.z=z;m.blocked=0;
    }else if((m.blocked+=dt)>.34){
     m.blocked=0;rest(m);
    }
    if((m.goalX-m.x)**2+(m.goalZ-m.z)**2<.12)m.time=0;
   }
   body.position.set(origin.x+m.x,origin.y+.012,origin.z+m.z);
   body.rotation.y=dt?body.rotation.y+wrap(yaw-body.rotation.y)*(1-Math.exp(-dt*6)):yaw;
   m.player.tick(dt);bounds(m);pool.shadow(m.i,body,0);
  }
  function add(){
   const i=members.length,player=pool.get(i),slot=slots[i];
   let x=slot[0]*flip+between(-.42,.42),z=slot[1]+between(-.65,.65);
   // Automatic scaling can add a pair after walkers have left their starts.
   if(space(x,z)<1.82){
    let best=0;
    for(const [u,v] of slots){
     const r=space(u*flip,v);
     if(r>best){best=r;x=u*flip;z=v;}
    }
   }
   const boxes=[{bounds:new T.Box3()},{bounds:new T.Box3()}];
   const m={i,x,z,home:z,player,boxes,head:player.body.getObjectByName('Head'),state:'live',
    rate:between(.81,1.22),blocked:0};
   members.push(m);targets.push(...boxes);
   // A clone of a turned host can inherit half turns around X and Z.
   // Clear all axes before controlling its heading with Y alone.
   player.body.rotation.set(0,0,0);
   player.body.visible=true;player.body.scale.setScalar(1);
   if(stationary||i%4===3)rest(m,true);else travel(m,true);
   walk(m,0);
  }
  function reset(at){
   pool.hide();members.length=targets.length=0;
   if(obstacles){
    cover??=buildCover(T,pool.host.body.parent);
    cover.place(at);
   }
   origin=at;hits=wait=frames=sample=0;phase='play';adding=!number;
   flip=random()<.5?-1:1;firstGait=Math.floor(random()*strides.length);
   firstRest=Math.floor(random()*3);falls=[];lastFall=null;
   const count=number?Math.min(10,Math.max(4,Math.floor(number))):4;
   while(members.length<count)add();
  }
  function fall(m){
   if(!falls.length)falls=['Fall','Stumble','Tumble'];
   const clip=pick(falls.filter(name=>name!==lastFall));
   falls.splice(falls.indexOf(clip),1);lastFall=clip;
   m.back=clip==='Stumble';m.length=m.back?1.38:1.23;
   // Local head offsets measured from the last frame of each clip.
   const lean=m.back?-3.11:clip==='Tumble'?.23:-.23;
   const yaw=m.player.body.rotation.y;
   const preferred=yaw+lean+between(-.67,.67);
   let best=-Infinity;
   for(let j=0;j<16;j++){
    const a=preferred+j*Math.PI/8,sx=Math.sin(a),sz=Math.cos(a);
    const x=m.x+m.length*sx,z=m.z+m.length*sz;
    const gap=Math.min(space(x,z,m),space(m.x+.64*sx,m.z+.64*sz,m));
    const score=Math.cos(a-preferred)+Math.min(2,gap)*.25
     -Math.max(0,1.16-gap)*12-(Math.abs(x)>4.5?4:0);
    if(score>best){best=score;m.sx=sx;m.sz=sz;m.turn=wrap(a-lean-yaw);}
   }
   m.state='fall';m.age=0;m.yaw=yaw;
   m.player.play(clip,(m.back?1.26:1)*between(.91,1.12),true,.11);
   for(const o of members)o.steerIn=0;
  }
  function celebrate(){
   phase='rise';
   // Shuffle independently of distance and hit order. Space out the starts
   // even in a small crowd, with no extra mixer ticks while waiting.
   const order=members.slice(),tempos=members.map((_,i)=>.72+.62*i/(members.length-1));
   const span=.78+.06*(members.length-4);
   for(let i=0;i<members.length;i++){
    const m=order.splice(Math.floor(random()*order.length),1)[0];
    m.age=0;
    m.delay=i===0?0:span*(i+between(-.18,.18))/(members.length-1);
    m.riseRate=between(1.33,1.63);
    m.clapRate=tempos.splice(Math.floor(random()*tempos.length),1)[0]+between(-.02,.02);
   }
  }
  function update(dt){
   // Measure real rendered frames, including the cost of the current crowd.
   // A slow window or the first hit fixes the goal for the rest of the round.
   if(adding){
    const now=performance.now();
    if(!sample)sample=now;
    else frames++;
    if(now-sample>=700){
     // The Chromebook low profile is capped at 30 rendered frames per second.
     if(frames*1000/(now-sample)>=28){add();add();}
     else adding=false;
     if(members.length>=10)adding=false;
     sample=now;frames=0;
    }
   }
   for(const m of members){
    const {player}=m;
    if(phase==='rise'&&m.state==='down'){
     m.delay-=dt;
     if(m.delay>0)continue;
     m.state='rise';player.play(m.back?'SitUp':'Rise',m.riseRate,true,.28);
    }
    if(m.state==='live')walk(m,dt);
    else if(m.state==='fall'){
     m.age+=dt;
     const turn=Math.min(1,m.age/.4);
     player.body.rotation.y=m.yaw+m.turn*turn*turn*(3-2*turn);
     player.tick(dt);pool.shadow(m.i,player.body,(m.back?-1:1)*Math.min(1,m.age*1.3));
     if(player.ended)m.state='down';
    }else if(m.state==='rise'){
     m.age+=dt*m.riseRate;player.tick(dt);
     // Turn in the final step of getting up, before the applause starts.
     const u=Math.min(1,Math.max(0,(m.age-3.14)/1.4));
     const yaw=m.yaw+m.turn;
     player.body.rotation.y=yaw+wrap(Math.atan2(-m.x,-m.z)-yaw)*u*u*(3-2*u);
     pool.shadow(m.i,player.body,(m.back?-1:1)*Math.max(0,1-m.age/4));
     if(player.ended){
      m.state='clap';player.play('Clap',m.clapRate,false,.17);
      player.seek(random());
     }
    }else if(m.state==='clap'){
     player.tick(dt);
    }
   }
   // No mixer updates or picking on downed mummies while others are in play.
   if(phase==='play'&&hits===members.length&&members.every(m=>m.state==='down')){
    wait+=dt;
    if(wait>=.55)celebrate();
   }else if(phase==='rise'&&members.every(m=>m.state==='clap')){
    phase='clap';return {message:'A round of applause! You got all '+hits+'.'};
   }
  }
  function hit(target){
   const m=members.find(m=>m.boxes.includes(target));
   if(!m||m.state!=='live')return;
   adding=false;hits++;fall(m);
   for(const box of m.boxes)box.broken=true;
   const left=members.length-hits;
   return left?left+' still standing.':'All '+hits+' down!';
  }
  return {targets,reset,update,hit,miss(){},get barrier(){return cover?.barrier;},
   exit(){pool.hide();cover?.release();cover=null;},
   get count(){return members.length;},get ready(){return hits<members.length;},
   get complete(){return phase==='clap';},
   get celebrating(){return phase==='rise';},
   get title(){return stationary?'Swaying mummies':'Wandering mummies';},
   get instruction(){return obstacles?'Aim over the walls or step sideways for a clear shot.':stationary?'Aim higher and use full power for distant mummies.':'Lead the walkers. Aim higher for long throws.';}};
 }

 root.RangeActor={actor,crowd,challenge};})(window);
;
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
 const games=side=>({...options,loader:options.practiceLoader||options.loader,onRangeExit(position,goal,hosted){
  focusRange(null);
  if(hosted)options.onRangeExit(mummy[side].meeting,mummy[side].look,'mummy');
  else options.onRangeExit(position,goal);
 }});
 const range=root.TombOutdoorGames.create({...games('left'),scene:left,tableScene:scene}),course=root.TombOutdoorGames.create({...games('right'),scene:right,speedRun:!!root.MummyChase,site,prefix:'course-',includeTable:false,course:movement,height:()=>origin.y-.06,courseExitLabel:'Explore outside · Esc'}),status=document.createElement('aside');status.className='throw-course-status';status.hidden=true;status.setAttribute('aria-label','Course progress');status.innerHTML='<strong id="course-stage">Start · run and throw</strong><p id="course-instruction">Double-tap W / Shift runs · Space jumps · C crouches</p><small id="course-progress" role="status"></small>';document.body.append(status);
 const buttons=document.createElement('div');buttons.className='throw-course-movement';buttons.innerHTML='<button data-course-action="run" aria-pressed="false">Hold to run</button><button data-course-action="jump">Jump · Space</button><button data-course-action="crouch" aria-pressed="false">Crouch · C</button>';course.ui.querySelector('.throw-header').append(buttons);
 const run=buttons.querySelector('[data-course-action="run"]'),jump=buttons.querySelector('[data-course-action="jump"]'),crouch=buttons.querySelector('[data-course-action="crouch"]'),touch={forward:0,run:false,jump:false,crouch:false},step=movement.step;
 movement.step=(state,input)=>{if(touch.jump){state=movement.jump(state);touch.jump=false;}if(touch.crouch){state=movement.crouch(state);touch.crouch=false;}return step(state,{...input,forward:input.forward+touch.forward,run:input.run||touch.run});};
 jump.onclick=()=>{touch.jump=true;canvas.focus({preventScroll:true});};crouch.onclick=()=>{touch.crouch=true;canvas.focus({preventScroll:true});};run.addEventListener('pointerdown',e=>{e.preventDefault();run.setPointerCapture(e.pointerId);touch.run=true;touch.forward=1;});function clearTouch(){touch.run=false;touch.forward=0;touch.jump=touch.crouch=false;strafe=0;}for(const event of['pointerup','pointercancel','lostpointercapture'])run.addEventListener(event,clearTouch);window.addEventListener('blur',clearTouch);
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
 const mummy=root.TombMummy?.create({...options,scene:left,courseScene:right},range,course);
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
 if(mummy?.right)document.getElementById('course-outside-pot-game').onclick=mummy.visitCourse;
 let paused=false,lastReport=0;
 return{
  async init(){await Promise.all([range.init(),course.init()]);},
  play(right,target){return (right?course:range).start({target});},
  colliders:[...range.colliders,...course.colliders,...layout.solids],
  get playingRange(){return (range.active||course.active)&&left!==scene;},
  get activity(){
   if(course.active)return course.challenge?'Stop the mummy':'Pot speed run';
   if(range.active)return range.challenge?'Mummy crowd':'Throwing-stick practice';
   return null;
  },
  get round(){return (course.active?course:range).readRound();},
  aimAt(yaw,pitch){(course.active?course:range).aimAt(yaw,pitch);},
  pause(){if(this.active)(course.active?course:range).pause();},
  get playScene(){return cameraHome?arena:null;},
  get active(){return range.active||course.active;},get movement(){return course.active?course.movement:null;},get inspectionGroup(){return course.active?course.inspectionGroup:range.inspectionGroup;},
  update(dt,state){
   paused=state.paused;
   if(!course.active)range.update(dt,state);
   if(!range.active)course.update(dt,state);
   mummy?.update(dt,state);
   const leftLive=range.active&&!(range.challenge?range.challenge.complete:range.potsDone);
   const rightLive=course.active&&!(course.challenge?course.challenge.complete:course.timedFinish);
   focusRange(leftLive?left:rightLive?right:null);
   if(leftLive)return;
   layout.group.visible=state.outside||this.active;
   for(const sign of signs)sign.visible=!course.challenge;
   status.hidden=!course.active;
   if(!course.active){clearTouch();return;}
   arrows.hidden=!course.challenge;buttons.hidden=!!course.challenge;
   if(performance.now()-lastReport<100)return;
   lastReport=performance.now();
   if(course.challenge){
    status.querySelector('#course-stage').textContent='Wave '+course.challenge.wave+' of 3';
    status.querySelector('#course-instruction').textContent=course.challenge.hint;
    status.querySelector('#course-progress').textContent='Raised platform · A / D to move sideways';
    return;
   }
   const m=course.movement,z=m.z-origin.z;
   status.querySelector('#course-stage').textContent=z>-3?'Start · run and throw':z>-9?'Hurdles · Space to jump':z>-12.5?'Low passage · C to crouch':z>-19.5?'Steps · climb and descend':z>-23.5?'Weave · A / D':z>-27?'Gap · run and Space':'Finish';
   status.querySelector('#course-instruction').textContent=course.timedFinish?'Finished in '+course.timedFinish+' s':z<=-30.7?'Finish the remaining pots. The clock is still running.':course.potsDone?'All pots down! Cross the finish line.':'Double-tap W / Shift runs · Space jumps · C crouches · hold left-click to charge · release to throw';
   status.querySelector('#course-progress').textContent=(!root.MummyChase?'':course.clock+' s · ')+(m.crouched?'Crouching':!m.grounded?'Airborne':m.running?'Running':'Walking')+' · '+(m.motion?.speed||0).toFixed(1)+' m/s · '+Math.max(0,-z).toFixed(1)+' m along course';run.setAttribute('aria-pressed',String(m.running));crouch.setAttribute('aria-pressed',String(m.crouched));crouch.textContent=m.crouched?'Stand · C':'Crouch · C';
   const action=m.crouched?'Stand · Space':'Jump · Space';
   if(jump.textContent!==action)jump.textContent=action;},
  updatePlayer(avatar,audio,dt){if(!course.active)return;const m=course.movement;avatar.update(dt,{x:m.x,z:m.z,feet:m.feet,height:m.height,grounded:m.grounded,crouched:m.crouched,started:true,paused,running:m.running,animationSpeed:m.motion?.speed,playbackRate:m.motion?.playbackRate,bodyEyeOffset:.24});audio.update({x:m.x,z:m.z,grounded:m.grounded,crouched:m.crouched,active:!paused,stepLength:m.motion?.stride});},
  updateCamera(camera){
   const active=(course.active?course:range).updateCamera(camera);
   if(course.active)locateRunner(camera);
   return active;
  },
  target(point){
   if(this.active)return null;
   const item=mummy?.target(point)||range.target(point);
   if(item)return item;
   const entrance=course.target(point);
   if(entrance&&mummy?.right)entrance.action=mummy.visitCourse;
   return entrance;
  },
  interact(point){const item=this.target(point);if(!item)return false;item.action();return true;},
  exit(){if(range.active)range.exit();if(course.active)course.exit();},cancelCharge(){range.cancelCharge();course.cancelCharge();}
 };
}};})(window);
