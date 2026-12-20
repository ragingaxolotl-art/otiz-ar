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
