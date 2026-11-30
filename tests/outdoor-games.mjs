import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createTable,startTable,rollTable,selectPiece,beginMove,finishMove,continueTable,legalPieces,movePlan,named} from '../senet-table-core.mjs';
const require=createRequire(import.meta.url),C=require('../pot-game-core.js');
const t=createTable();assert.equal(startTable(t,[' ','B']),false);assert.equal(startTable(t,[' Ada ','Ben']),true);assert.deepEqual(t.names,['Ada','Ben']);
assert.equal(selectPiece(t,'0-0'),false);assert.equal(rollTable(t,[true,false,false,false,false,false]),true);assert.equal(t.phase,'review');assert.equal(rollTable(t,[true,true,false,false,false,false]),false);continueTable(t);rollTable(t,[true,true,false,false,false,false]);continueTable(t);assert.equal(t.game.turn,1);assert.equal(t.phase,'throw');
rollTable(t,[true,true,true,false,false,false]);assert.equal(t.phase,'choose');assert.equal(legalPieces(t.game).length,5);assert.equal(selectPiece(t,'0-0'),false);assert.equal(selectPiece(t,'1-0'),true);assert.equal(t.game.pieces[5].pos,0);const p=beginMove(t);assert.deepEqual(p.route,[1,2,3]);assert.equal(t.game.pieces[5].pos,3);assert.equal(beginMove(t),null);finishMove(t);assert.equal(t.phase,'review');continueTable(t);assert.equal(t.phase,'throw');assert.equal(t.game.turn,0);
rollTable(t,[false,false,false,false,false,false]);assert.equal(t.phase,'review');assert.equal(t.game.turn,1);
const edge=createTable();startTable(edge,['Green name','Blue name']);edge.game.opening=[2,1];edge.phase='throw';edge.game.pieces[0].pos=25;rollTable(edge,[true,true,false,false,false,false]);assert.equal(selectPiece(edge,'0-0'),true);assert.deepEqual(edge.plan.route,[26,27,15]);beginMove(edge);finishMove(edge);assert.equal(edge.game.pieces[0].pos,15);
edge.game.turn=0;edge.game.roll=3;edge.game.pieces[0].pos=28;assert.deepEqual(movePlan(edge.game,'0-0').route,[29,30,'home']);edge.game.roll=2;assert.equal(movePlan(edge.game,'0-0'),null);
edge.game.roll=2;edge.game.pieces[0].pos=20;edge.game.pieces[5].pos=22;edge.phase='choose';selectPiece(edge,'0-0');assert.deepEqual(edge.plan.captures,['1-0']);beginMove(edge);finishMove(edge);assert.equal(edge.game.pieces[5].pos,0);
edge.game.turn=0;edge.game.roll=1;edge.phase='choose';edge.game.pieces.filter(p=>p.owner===0).forEach(p=>{p.done=true;p.pos=31;});edge.game.pieces[0].done=false;edge.game.pieces[0].pos=30;selectPiece(edge,'0-0');beginMove(edge);finishMove(edge);assert.equal(edge.phase,'finished');assert.equal(edge.game.winner,0);assert.equal(continueTable(edge),false);
assert.equal(named(t,'Green to play.'),'Ada (Green) to play.');
const tie=createTable();startTable(tie,['A','B']);for(let i=0;i<2;i++){rollTable(tie,[true,false,false,false,false,false]);continueTable(tie);}assert.deepEqual(tie.game.opening,[]);assert.equal(tie.phase,'opening');
const box=(x,z)=>({min:{x:x-.15,y:0,z:z-.15},max:{x:x+.15,y:1.05,z:z+.15}});
assert.equal(C.segmentBox({x:2,y:.5,z:0},{x:2,y:.5,z:-40},box(0,-7)),null);
assert.ok(C.landingDistance(.1)<7);assert.ok(C.landingDistance(1,C.releaseHeight,18*Math.PI/180)>27);
const solutions=[];
for(const target of C.targets){let solution=null;for(const degrees of[0,18,35]){for(let power=.1;power<=1&&!solution;power+=.002){const yaw=Math.atan2(-target.x,-target.z),pot={...target,broken:false,bounds:box(target.x,target.z)},shot=C.makeShot({x:-Math.sin(yaw)*C.releaseForward,y:C.releaseHeight,z:-Math.cos(yaw)*C.releaseForward},power,yaw,degrees*Math.PI/180);let event;for(let i=0;i<360&&!shot.done;i++)event=C.advance(shot,1/60,[pot],()=>0)||event;if(event?.type==='hit')solution={id:target.id,power:Number(power.toFixed(3)),yaw,degrees};}if(solution)break;}assert.ok(solution,'Reachable pot '+target.id);solutions.push(solution);}
const first={id:'first',broken:false,bounds:box(0,-7)},second={id:'second',broken:false,bounds:box(0,-11)};assert.equal(C.firstHit({x:0,y:.7,z:0},{x:0,y:.7,z:-30},[second,first]).pot.id,'first');first.broken=true;assert.equal(C.firstHit({x:0,y:.7,z:0},{x:0,y:.7,z:-30},[first,second]).pot.id,'second');
console.log('Outdoor games: guided phases, names, legal moves, tie, capture, water, home, winner, swept collisions and all six reachable targets passed.');console.log(JSON.stringify({throwSolutions:solutions},null,2));

const water=createTable();startTable(water,['A','B']);water.game.opening=[2,1];water.game.roll=1;water.game.pieces[0].pos=26;water.game.pieces[1].pos=15;
assert.equal(movePlan(water.game,'0-0').to,14);
water.game.pieces[0].pos=15;water.game.roll=12;water.game.pieces[1].pos=0;water.game.pieces[5].pos=27;
const waterPlan=movePlan(water.game,'0-0');assert.equal(waterPlan.to,15);assert.equal(waterPlan.captureTo,0);
water.phase='choose';selectPiece(water,'0-0');beginMove(water);assert.equal(water.game.pieces[0].pos,waterPlan.to);assert.equal(water.game.pieces[5].pos,0);
