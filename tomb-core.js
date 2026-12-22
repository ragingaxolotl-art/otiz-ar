(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombCore=api;})(typeof window==='object'?window:globalThis,function(){
  function deadzone(value,zone=.18){if(!Number.isFinite(value)||Math.abs(value)<=zone)return 0;return Math.sign(value)*(Math.abs(value)-zone)/(1-zone);}
  function input(pad,pickButton=1){
    const axis=i=>deadzone(pad?.axes?.[i]||0);
    const pressed=i=>!!pad?.buttons?.[i]?.pressed;
    // A learned button should perform the assigned action once. In particular,
    // a new pick must not also jump, reopen the controls or return to the stairs.
    const down=i=>i!==pickButton&&pressed(i);
    return{
      side:axis(0)+(down(15)?1:0)-(down(14)?1:0),
      forward:(-axis(1)||0)+(down(12)?1:0)-(down(13)?1:0),turn:axis(2),look:axis(3),
      pick:pressed(pickButton),putBack:down(pickButton===0?1:0),home:down(9),
      spinLeft:down(2),spinRight:down(3),jump:down(3),previous:down(4),next:down(5),
      precision:down(6),inspect:down(7),help:down(8),recenter:down(10),resetObject:down(11)
    };
  }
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
