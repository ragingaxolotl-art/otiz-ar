const test=require('node:test'),assert=require('node:assert/strict'),C=require('../tomb-core.js'),P=require('../tomb-player.js'),{stride}=require('../tomb-audio.js');
test('running has a distinct pace, and crouch/precision cannot sprint',()=>{
 assert.equal(C.locomotionSpeed(),.95);assert.equal(C.locomotionSpeed({running:true}),3.2);assert.equal(C.locomotionSpeed({outside:true,running:true}),4.8);
 assert.equal(C.locomotionSpeed({running:true,precision:true}),.4);assert.equal(C.locomotionSpeed({running:true,crouched:true}),.95);
 assert.equal(P.motion(2.2,true,false,false),'walk');assert.equal(P.motion(3.2,true,false,true),'run');assert.equal(P.motion(0,true,false,true),'idle');assert.equal(P.motion(3.2,false,false,true),'jump');
});
test('run feedback follows real travel and honours immersive/reduced-motion views',()=>{
 let s=null;for(let i=0;i<30;i++)s=C.locomotionStep(s,1/60,{distance:3.2/60,running:true});assert(s.running);assert(s.blend>.99);assert(Math.abs(s.y)<=.026);assert(s.fov>4.9);assert.equal(s.playbackRate,1);
 const blocked=C.locomotionStep(s,1/60,{distance:0,running:true});assert.equal(blocked.running,false);assert.equal(blocked.speed,0);assert(blocked.blend<s.blend);
 for(const option of [{immersive:true},{reducedMotion:true}]){const q=C.locomotionStep(s,1/60,{distance:3.2/60,running:true,...option});assert(q.running);for(const key of ['x','y','roll','fov'])assert.equal(Math.abs(q[key]),0);}
 assert.equal(C.locomotionStep(s,1/60,{distance:20,running:true}).running,false);assert.equal(C.locomotionStep(s,1/60,{distance:3.2/60,running:true,enabled:false}).fov,0);
});
test('the running footfall distance matches the supplied run loop, without rapid-fire steps',()=>{
 const gait=C.runningGait(3.2);assert(Math.abs(gait.cadence-3.158)<.01);let state={distance:0},count=0;
 for(let i=0;i<120;i++){state=stride(state,3.2/60,true,false,gait.stride);count+=Number(state.step);}assert.equal(count,6);
});
