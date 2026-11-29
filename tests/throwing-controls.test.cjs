const test=require('node:test'),assert=require('node:assert/strict'),C=require('../pot-game-core.js'),{spinEnvelope,spinSampleOffset}=require('../tomb-audio.js');
test('the Space charge grows slowly with extra control at its short-distance end',()=>{
 assert.equal(C.chargePower(0),0);assert.equal(C.chargePower(.1),0);assert(C.chargePower(1)<.05);assert(C.chargePower(2)>.18&&C.chargePower(2)<.22);assert(C.chargePower(3)<.5);assert.equal(C.chargePower(4.32),1);assert.equal(C.chargePower(100),1);
 assert(C.landingDistance(0)<3.1);assert(C.landingDistance(1)>27);
});
test('charge speed tuning changes hold time while keeping throw strength and reach unchanged',()=>{
 for(const speed of[.25,.5,1,1.5,2]){assert(Math.abs(C.chargePower(2/speed,speed)-C.chargePower(2))<1e-10);assert.equal(C.chargePower(4.32/speed,speed),1);}
 assert(C.chargePower(2,.5)<C.chargePower(2));assert(C.chargePower(2,2)>C.chargePower(2));assert.equal(C.chargePower(2,NaN),C.chargePower(2));
});
test('WASD strafes relative to the aim and stays within the clear practice area',()=>{
 assert(C.movePractice({x:0,z:0},1,0,0,1/60).x>0);assert(C.movePractice({x:0,z:0},0,1,0,1/60).z<0);assert(C.movePractice({x:0,z:0},1,0,Math.PI/2,1/60).z<0);
 const diagonal=C.movePractice({x:0,z:0},1,1,0,.05);assert(Math.abs(Math.hypot(diagonal.x,diagonal.z)-1.65*.05)<1e-8);assert.equal(C.movePractice({x:4.2,z:-4},1,1,0,.05).x,4.2);
});
test('visual spin and the two end-sweep sound pulses share one phase',()=>{
 const power=.5,t=.27,phase=C.spinPhase(t,power);assert(Math.abs(phase-C.spinRate(power)*t)<1e-10);assert(spinEnvelope(Math.PI/2)>spinEnvelope(0)*8);assert(Math.abs(spinEnvelope(Math.PI/2)-spinEnvelope(Math.PI*1.5))<1e-10);assert(spinEnvelope(phase,20)<spinEnvelope(phase,2));assert(C.spinRate(1)>C.spinRate(0));assert(Math.abs(spinSampleOffset(Math.PI/2,.24)-.075)<1e-8);assert(Math.abs(spinSampleOffset(Math.PI*1.5,.24)-.075)<1e-8);
});
test('an uncharged flat throw can break a close pot after walking forward',()=>{
 const pot={id:'close',broken:false,bounds:{min:{x:-.15,y:.025,z:-7.15},max:{x:.15,y:1.075,z:-6.85}}},shot=C.makeShot({x:0,y:1.45,z:-4.65},0,0);let event;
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
