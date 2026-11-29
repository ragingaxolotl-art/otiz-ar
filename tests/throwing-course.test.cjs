const test=require('node:test'),assert=require('node:assert/strict'),Physics=require('../throwing-course-core.js'),Collision=require('../tomb-collision.js'),Pots=require('../pot-game-core.js');
const origin={x:0,y:0,z:0};
function box(x,y,z,w,h,d){const v=[[x-w/2,y-h/2,z-d/2],[x+w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z-d/2],[x-w/2,y+h/2,z-d/2],[x-w/2,y-h/2,z+d/2],[x+w/2,y-h/2,z+d/2],[x+w/2,y+h/2,z+d/2],[x-w/2,y+h/2,z+d/2]],faces=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,6,2],[3,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]];return faces.map(f=>f.map(i=>v[i]));}
test('the moving course uses the tomb run pace and jump gravity',()=>{
 const course=Physics.create({world:Collision.createWorld([]),floorAt:()=>.01,origin});let state=course.reset();for(let i=0;i<60;i++)state=course.step(state,{forward:1,run:true,dt:1/60});assert(Math.abs(state.z-(.5-4.8))<.01);assert(state.running);
 state=course.jump(state);let peak=0;for(let i=0;i<100;i++){state=course.step(state,{dt:1/60});peak=Math.max(peak,state.feet);}assert(peak>1.05&&peak<1.15);assert(state.grounded);assert.equal(state.feet,.01);
});
test('a real low roof blocks standing movement and crouching permits passage',()=>{
 const world=Collision.createWorld(box(0,1.275,-1,4.8,.25,1.6)),course=Physics.create({world,floorAt:()=>.01,origin});let state=course.reset();for(let i=0;i<90;i++)state=course.step(state,{forward:1,dt:1/60});assert(state.z>-.21);state=course.crouch(state);assert(state.crouched);for(let i=0;i<30;i++)state=course.step(state,{forward:1,dt:1/60});assert(state.z<-.7);assert(course.crouch(state).crouched,'cannot stand inside the roof');for(let i=0;i<50;i++)state=course.step(state,{forward:1,dt:1/60});assert.equal(course.crouch(state).crouched,false);
});
test('running jumps clear a one-metre gap; a fall returns to the safe start',()=>{
 const floorAt=(_x,z)=>z<0&&z>-1.1?-1.6:.01,course=Physics.create({world:Collision.createWorld([]),floorAt,origin});let state=course.jump(course.reset());for(let i=0;i<60;i++)state=course.step(state,{forward:1,run:true,dt:1/60});assert(state.z< -3);assert(state.feet>-.1);
 state={...course.reset(),z:-.5,feet:-1.3,grounded:false};state=course.step(state,{dt:1/60});assert.equal(state.z,.5);assert(state.notice);
});
test('a course barrier stops a stick before a pot behind it',()=>{
 const shot=Pots.makeShot({x:0,y:1.4,z:0},.7),pot={bounds:{min:{x:-1,y:0,z:-3},max:{x:1,y:3,z:-2.9}}};let event;for(let i=0;i<100&&!shot.done;i++)event=Pots.advance(shot,1/60,[pot],()=>0,(a,b)=>a.z> -1&&b.z<=-1?{t:(-1-a.z)/(b.z-a.z),point:{x:0,y:1.4,z:-1}}:null)||event;assert.equal(event.type,'obstacle');assert.equal(shot.position.z,-1);
});
test('capsule foot samples climb short steps before the toes hit the riser',()=>{
 const world=Collision.createWorld([...box(0,.11,-1,3,.2,.85),...box(0,.21,-1.85,3,.4,.85)]),floorAt=(_x,z,ceiling)=>{const y=z<=-1.425&&z>=-2.275?.41:z<=-.575&&z>-1.425?.21:.01;return y<=ceiling+.025?y:.01;},course=Physics.create({world,floorAt,origin});let state=course.reset(),peak=0;
 for(let i=0;i<120;i++){state=course.step(state,{forward:1,dt:1/60});peak=Math.max(peak,state.feet);}assert(state.z< -3);assert(peak>=.41);
});
