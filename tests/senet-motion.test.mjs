import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMotion,watchTableGraphics} from '../senet-table-view.js';

test('a rule lookup holds the exact frame, then resumes on the classroom budget',async t=>{
 const queued=new Map(),painted=[];
 let id=0,paused=false;
 const raf=globalThis.requestAnimationFrame,cancel=globalThis.cancelAnimationFrame;
 globalThis.requestAnimationFrame=cb=>{queued.set(++id,cb);return id;};
 globalThis.cancelAnimationFrame=id=>queued.delete(id);
 t.after(()=>{
  if(raf)globalThis.requestAnimationFrame=raf;else delete globalThis.requestAnimationFrame;
  if(cancel)globalThis.cancelAnimationFrame=cancel;else delete globalThis.cancelAnimationFrame;
 });
 function frame(ms){
  assert.equal(queued.size,1);
  const [n,cb]=queued.entries().next().value;queued.delete(n);cb(ms);
 }
 const clock=createMotion(()=>paused,true);
 const run=clock.play(100,v=>painted.push(v));
 frame(11);frame(27);frame(51);
 assert.deepEqual(painted,[0,.4]);
 paused=true;clock.syncPause();assert.equal(queued.size,0);
 paused=false;clock.syncPause();clock.syncPause();frame(90000);
 assert.equal(painted.at(-1),.4);
 frame(90035);assert.equal(painted.at(-1),.75);
 paused=true;frame(90085);
 assert.equal(queued.size,0);assert.equal(painted.at(-1),.75);
 paused=false;clock.syncPause();frame(200000);frame(200040);
 await run;assert.equal(queued.size,0);assert.equal(painted.at(-1),1);
 paused=true;
 const reduced=clock.play(0,v=>painted.push(v));
 assert.equal(queued.size,0);
 paused=false;clock.syncPause();frame(222222);await reduced;
 assert.equal(painted.at(-1),1);assert.equal(queued.size,0);
});

test('a graphics interruption pauses one turn and repaints the board before resuming',()=>{
 const canvas=new EventTarget(),events=[];
 watchTableGraphics(canvas,()=>events.push('draw'),paused=>events.push(paused?'pause':'resume'));
 const lost=()=>new Event('webglcontextlost',{cancelable:true});
 const restored=()=>new Event('webglcontextrestored');
 canvas.dispatchEvent(restored());
 for(let n=1;n<=12;n++){
  assert.equal(canvas.dispatchEvent(lost()),false);
  assert.equal(canvas.dispatchEvent(lost()),false);
  assert.equal(events.at(-1),'pause');
  canvas.dispatchEvent(restored());
  canvas.dispatchEvent(restored());
  assert.deepEqual(events.slice(-3),['pause','draw','resume']);
  assert.equal(events.length,n*3);
 }
});

