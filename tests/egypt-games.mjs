import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,throwSticks,movePiece,legalPieces} from '../egypt-games-engine.mjs';
const ready=(kind='senet')=>{const g=createGame(kind);g.opening=[6,1];return g;};
test('opening ties rethrow; an opening throw never moves a counter',()=>{
 const g=createGame();throwSticks(g,[1,1,0,0,0,0]);throwSticks(g,[1,1,0,0,0,0]);assert.deepEqual(g.opening,[]);assert(g.pieces.every(p=>p.pos===0));
 throwSticks(g,[1,1,1,0,0,0]);throwSticks(g,[1,0,0,0,0,0]);assert.equal(g.turn,0);assert.equal(g.roll,null);
});
test('Senet special squares, capture, and restricted exit throws',()=>{
 let g=ready();g.pieces[0].pos=25;g.roll=1;movePiece(g,'0-0');assert.equal(g.turn,0);assert.equal(g.pieces[0].pos,26);
 g.roll=1;movePiece(g,'0-0');assert.equal(g.pieces[0].pos,15);assert.equal(g.turn,1);
 g=ready();g.pieces[0].pos=28;g.roll=2;assert(!legalPieces(g).includes(g.pieces[0]));g.roll=3;movePiece(g,'0-0');assert(g.pieces[0].done);
 g=ready();g.pieces[0].pos=17;g.pieces[5].pos=20;g.roll=3;movePiece(g,'0-0');assert.equal(g.pieces[5].pos,0);assert.match(g.message,/opposing piece returns/);
});
test('zero passes, invalid selections do not consume a throw, and completion wins',()=>{
 let g=ready();throwSticks(g,[0,0,0,0,0,0]);assert.equal(g.turn,1);assert.equal(g.roll,null);
 g=ready();g.roll=4;assert.equal(movePiece(g,'1-0'),false);assert.equal(g.roll,4);
 g.pieces.filter(p=>p.owner===0).forEach(p=>p.done=true);g.pieces[0].done=false;g.pieces[0].pos=30;movePiece(g,'0-0');assert.equal(g.winner,0);assert.equal(legalPieces(g).length,0);
});
test('Mehen counters enter on one, turn at head, and unlock one lion',()=>{
 const g=ready('mehen');g.roll=2;assert.equal(legalPieces(g).length,0);g.roll=1;movePiece(g,'0-0');assert.equal(g.pieces[0].pos,1);
 for(const p of g.pieces.filter(p=>p.owner===0))p.pos=1;g.turn=0;g.roll=6;g.pieces[0].pos=35;movePiece(g,'0-0');assert.equal(g.pieces[0].pos,36);
 g.turn=0;g.roll=6;g.pieces[0].pos=70;movePiece(g,'0-0');assert.equal(g.pieces.filter(p=>p.lion&&p.owner===0).length,1);
});
test('only a returning lion eats opponents; lions cannot eat lions',()=>{
 const g=ready('mehen');g.pieces.forEach(p=>p.pos=10);g.pieces.push({owner:0,id:'0-lion',lion:true,pos:36,done:false,eaten:false},{owner:1,id:'1-lion',lion:true,pos:35,done:false,eaten:false});
 g.pieces[4].pos=35;g.roll=1;movePiece(g,'0-lion');assert(g.pieces[4].eaten);assert.equal(g.scores[0],1);assert.equal(g.pieces.at(-1).eaten,false);
});
test('both games can finish under the documented digital choices',()=>{
 let seed=1421;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
 for(const kind of ['senet','mehen'])for(let run=0;run<20;run++) {
  const g=ready(kind);let n=0;
  while(g.winner===null&&n++<10000){throwSticks(g,Array.from({length:6},()=>rand()<.5));const moves=legalPieces(g);if(moves.length)movePiece(g,moves[Math.floor(rand()*moves.length)].id);}
  assert.notEqual(g.winner,null,kind+' must finish');
 }
});

test('Senet occupancy, protected pairs, blockades and free Rebirth returns',()=>{
 let g=ready();g.roll=3;g.pieces[0].pos=5;g.pieces[1].pos=8;
 assert(!movePiece(g,'0-0'));assert.equal(g.roll,3);
 g.pieces[1].pos=0;g.pieces[5].pos=8;g.pieces[6].pos=9;
 assert(!movePiece(g,'0-0'));
 g.roll=5;assert(movePiece(g,'0-0')); // A pair may be passed.
 g=ready();g.pieces[0].pos=5;g.pieces[5].pos=8;g.pieces[6].pos=9;g.pieces[7].pos=10;g.roll=6;
 assert(!movePiece(g,'0-0')); // A triple may not be passed.
 g=ready();g.pieces[0].pos=26;g.pieces[1].pos=15;g.roll=1;
 assert(movePiece(g,'0-0'));assert.equal(g.pieces[0].pos,14);
 g=ready();g.pieces[5].pos=3;g.roll=3;assert(movePiece(g,'0-0'));assert.equal(g.pieces[5].pos,0);
});

test('a captured Senet piece re-enters from the waiting area',()=>{
 const g=ready();g.pieces[0].pos=17;g.pieces[5].pos=20;g.roll=3;
 assert(movePiece(g,'0-0'));assert.equal(g.pieces[5].pos,0);assert.equal(g.pieces[5].done,false);
 g.roll=2;assert(movePiece(g,'1-0'));assert.equal(g.pieces[5].pos,2);
});
