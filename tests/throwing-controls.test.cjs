const test=require('node:test'),assert=require('node:assert/strict'),C=require('../pot-game-core.js'),{spinEnvelope,spinSampleOffset}=require('../tomb-audio.js');
test('the normal charge uses the chosen 2.25x timing with precise short throws',()=>{
 assert.equal(C.chargeSpeed,2.25);assert(Math.abs(C.chargeDuration-1.92)<1e-12);assert.equal(C.chargePower(0),0);assert.equal(C.chargePower(.05),0);assert(C.chargePower(.1)<.001);assert(C.chargePower(.5)>.05&&C.chargePower(.5)<.06);assert(C.chargePower(1)>.25&&C.chargePower(1)<.27);assert(C.chargePower(1.5)>.59&&C.chargePower(1.5)<.61);assert.equal(C.chargePower(1.92),1);assert.equal(C.chargePower(100),1);
 assert(C.landingDistance(0)<3.1);assert(C.landingDistance(1,C.releaseHeight,18*Math.PI/180)>27);
});
test('the aiming arc keeps its ballistic shape and shares the landing circle endpoint',()=>{
 for(const yaw of[-1.05,0,.7])for(const power of[0,.3,1]){const shot=C.makeShot({x:1,y:1.45,z:-2},power,yaw),path=C.trajectory(shot,64,.005);assert.equal(path.points.length,64);assert.deepEqual(path.points[0],shot.origin);assert.deepEqual(path.points.at(-1),path.landing);assert.equal(path.landing.y,.005);for(let i=1;i<63;i++){const actual=C.position(shot,path.end*i/63);assert.deepEqual(path.points[i],actual);}assert(Math.abs((path.landing.x-shot.origin.x)*Math.cos(yaw)-(path.landing.z-shot.origin.z)*Math.sin(yaw))<1e-9);}
});
test('looking higher and lower changes distance and the shot follows that same angle',()=>{
 const degrees=v=>v*Math.PI/180,power=.5,flat=C.landingDistance(power,C.releaseHeight,0),low=C.landingDistance(power,C.releaseHeight,degrees(-20)),high=C.landingDistance(power,C.releaseHeight,degrees(35));assert(low<flat);assert(high>flat*1.5);
 for(const elevation of[degrees(-20),0,degrees(35)]){const shot=C.makeShot({x:0,y:C.releaseHeight,z:-C.releaseForward},power,0,elevation);assert(Math.abs(Math.atan2(shot.velocity.y,-shot.velocity.z)-elevation)<1e-10);const path=C.trajectory(shot,64);assert(Math.abs(-path.landing.z-C.landingDistance(power,C.releaseHeight,elevation))<1e-9);}
});
test('the course side view preserves the arc shape and its fixed landing point',()=>{
 const path=C.trajectory(C.makeShot({x:0,y:1.45,z:-.65},.5,0,.3)),view=C.angledTrajectory(path,-Math.PI/6);assert.deepEqual(view.points.at(-1),path.landing);assert(Math.abs(view.points[0].x)>.5);
 for(let i=0;i<path.points.length;i++){const a=path.points[i],b=view.points[i];assert.equal(b.y,a.y);assert(Math.abs(Math.hypot(a.x-path.landing.x,a.z-path.landing.z)-Math.hypot(b.x-path.landing.x,b.z-path.landing.z))<1e-9);}
});
test('the arc starts at the right quarter as power, view angle and screen width change',()=>{
 for(const power of[0,.5,1])for(const elevation of[-.3,0,.6])for(const aspect of[1.34,16/9]){const path=C.trajectory(C.makeShot({x:0,y:1.45,z:-.65},power,0,elevation)),fov=72,eye=1.36,angle=C.rightQuarterAngle(path,{fov,aspect,elevation,eye}),view=C.angledTrajectory(path,angle),p=view.points[0],depth=-p.z*Math.cos(elevation)+(p.y-eye)*Math.sin(elevation),ndc=p.x/depth/(Math.tan(fov*Math.PI/360)*aspect);assert(Math.abs(ndc-.5)<1e-8);assert.deepEqual(view.points.at(-1),path.landing);}
});
test('WASD strafes relative to the aim and stays within the clear practice area',()=>{
 assert(C.movePractice({x:0,z:0},1,0,0,1/60).x>0);assert(C.movePractice({x:0,z:0},0,1,0,1/60).z<0);assert(C.movePractice({x:0,z:0},1,0,Math.PI/2,1/60).z<0);
 const diagonal=C.movePractice({x:0,z:0},1,1,0,.05);assert(Math.abs(Math.hypot(diagonal.x,diagonal.z)-1.65*.05)<1e-8);assert.equal(C.movePractice({x:4.2,z:-4},1,1,0,.05).x,4.2);
});
test('visual spin and the two end-sweep sound pulses share one phase',()=>{
 const power=.5,t=.27,phase=C.spinPhase(t,power);assert(Math.abs(phase-C.spinRate(power)*t)<1e-10);assert(spinEnvelope(Math.PI/2)>spinEnvelope(0)*8);assert(Math.abs(spinEnvelope(Math.PI/2)-spinEnvelope(Math.PI*1.5))<1e-10);assert(spinEnvelope(phase,20)<spinEnvelope(phase,2));assert(C.spinRate(1)>C.spinRate(0));assert(Math.abs(spinSampleOffset(Math.PI/2,.24)-.075)<1e-8);assert(Math.abs(spinSampleOffset(Math.PI*1.5,.24)-.075)<1e-8);
});
test('an uncharged flat throw can break a close pot after walking forward',()=>{
 const pot={id:'close',broken:false,bounds:{min:{x:-.15,y:.025,z:-7.15},max:{x:.15,y:1.075,z:-6.85}}},shot=C.makeShot({x:0,y:1.45,z:-4.65},0,0,18*Math.PI/180);let event;
 for(let i=0;i<120&&!shot.done;i++)event=C.advance(shot,1/60,[pot],()=>0)||event;assert.equal(event?.type,'hit');
});
test('both real GLBs expose twelve fragments below their wrapper, rather than one whole pot',()=>{
 const fs=require('node:fs');for(const file of['practice-pot-01-shards.glb','practice-pot-02-shards.glb']){const data=fs.readFileSync(require.resolve('../assets/egypt/games/'+file)),g=JSON.parse(data.subarray(20,20+data.readUInt32LE(12))),nodes=g.nodes.map(n=>({...n})),root={name:'Scene',children:g.scenes[0].nodes};root.traverse=fn=>{fn(root);const visit=i=>{fn(nodes[i]);for(const child of nodes[i].children||[])visit(child);};for(const i of root.children)visit(i);};const parts=C.shardNodes(root);assert.equal(parts.length,12);assert(parts.every(n=>Number.isInteger(n.mesh)));assert(!parts.includes(nodes[g.scenes[0].nodes[0]]));}
});
test('ground contact produces a short decelerating skid and a bounce',()=>{
 const shot={position:{x:0,y:.025,z:0},velocity:{x:0,y:-4,z:-12}},skid=C.makeSkid(shot);let clatters=0;
 for(let i=0;i<180&&!skid.done;i++)clatters+=C.advanceSkid(skid,1/60,[],()=>0).filter(e=>e.type==='clatter').length;
 assert(skid.done);assert(skid.position.z<-.15&&skid.position.z>-1.5);assert(skid.position.y>=.045);assert(clatters>0);
});
test('a swept sliding contact tips a pot while fallen pots cannot be hit again',()=>{
 const pot={id:'slide-target',bounds:{min:{x:-.2,y:0,z:-.65},max:{x:.2,y:1,z:-.45}}},skid=C.makeSkid({position:{x:0,y:.045,z:0},velocity:{x:0,y:-3,z:-16}});let tip;
 for(let i=0;i<120&&!skid.done&&!tip;i++)tip=C.advanceSkid(skid,1/60,[pot],()=>0).find(e=>e.type==='tip');
 assert.equal(tip?.pot.id,'slide-target');pot.toppled=true;assert.equal(C.firstHit({x:0,y:.1,z:0},{x:0,y:.1,z:-1},[pot]),null);
});
