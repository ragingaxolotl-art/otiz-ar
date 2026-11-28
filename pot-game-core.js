/* Deterministic throwing-range physics; the practice pots never alter inventory. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PotGameCore=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const gravity=9.81,angle=28*Math.PI/180,releaseHeight=1.45,releaseForward=.65;
 const targets=[{id:'pot-1',x:0,z:-7},{id:'pot-2',x:-2.1,z:-11},{id:'pot-3',x:2.1,z:-15},{id:'pot-4',x:-1.3,z:-19},{id:'pot-5',x:2.5,z:-23},{id:'pot-6',x:0,z:-27}];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function velocity(power,yaw=0){const speed=5+14.5*clamp(power,.1,1),flat=speed*Math.cos(angle);return{x:-Math.sin(yaw)*flat,y:speed*Math.sin(angle),z:-Math.cos(yaw)*flat};}
 function position(shot,time){return{x:shot.origin.x+shot.velocity.x*time,y:shot.origin.y+shot.velocity.y*time-gravity*time*time/2,z:shot.origin.z+shot.velocity.z*time};}
 function landingDistance(power,height=releaseHeight){const v=velocity(power),t=(v.y+Math.sqrt(v.y*v.y+2*gravity*height))/gravity;return -v.z*t+releaseForward;}
 function segmentBox(a,b,box,radius=.18){let near=0,far=1;for(const axis of ['x','y','z']){const d=b[axis]-a[axis],lo=box.min[axis]-radius,hi=box.max[axis]+radius;if(Math.abs(d)<1e-10){if(a[axis]<lo||a[axis]>hi)return null;continue;}let u=(lo-a[axis])/d,v=(hi-a[axis])/d;if(u>v)[u,v]=[v,u];near=Math.max(near,u);far=Math.min(far,v);if(near>far)return null;}return near;}
 function firstHit(a,b,pots){let hit=null;for(const pot of pots){if(pot.broken)continue;const t=segmentBox(a,b,pot.bounds);if(t!==null&&(!hit||t<hit.t))hit={pot,t,point:{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}};}return hit;}
 function makeShot(origin,power,yaw=0){return{origin:{...origin},velocity:velocity(power,yaw),time:0,position:{...origin},done:false};}
 function advance(shot,dt,pots,floor){if(shot.done)return null;let remaining=clamp(dt,0,.25);while(remaining>1e-8){const step=Math.min(remaining,1/120),a=shot.position;shot.time+=step;const b=position(shot,shot.time),hit=firstHit(a,b,pots);shot.position=b;remaining-=step;if(hit){shot.position=hit.point;shot.done=true;return{type:'hit',...hit};}const ground=floor(b.x,b.z);if(b.y<=ground+.025||shot.time>6){shot.position.y=Math.max(b.y,ground+.025);shot.done=true;return{type:'ground',point:{...shot.position}};}}return null;}
 return{gravity,angle,releaseHeight,releaseForward,targets,clamp,velocity,position,landingDistance,segmentBox,firstHit,makeShot,advance};
});
