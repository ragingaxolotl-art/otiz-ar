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
 const throwingStance=.5,practiceWidth=20,practiceOrigin={x:-23,z:-52};
 function movePractice(position,side,forward,yaw,dt){
  const step=1.65*clamp(dt,0,.05)/Math.max(1,Math.hypot(side,forward));
  return {
   x:clamp(position.x+(side*Math.cos(yaw)-forward*Math.sin(yaw))*step,.8-practiceWidth/2,practiceWidth/2-.8),
   z:clamp(position.z+(-side*Math.sin(yaw)-forward*Math.cos(yaw))*step,throwingStance,2.5)
  };
 }
 function shardNodes(root){const parts=[];root.traverse(node=>{if(/-shard-\d{2}$/.test(node.name||''))parts.push(node);});return parts;}
 return{throwingStance,practiceWidth,practiceOrigin,chargeSpeed,chargeRate,chargeDuration,trajectory,releasePoint,shotFromView,shardNodes,makeSkid,advanceSkid,chargePower,spinRate,spinPhase,movePractice,gravity,angle,releaseHeight,releaseForward,targets,clamp,velocity,position,landingDistance,segmentBox,firstHit,makeShot,advance};
});
