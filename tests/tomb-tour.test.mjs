import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runTour} from '../chrome/tomb-tour.mjs';
import {traceData,checklistLines} from '../chrome/tomb-incidents.mjs';
import {throwingAim} from '../chrome/tomb-tour-games.mjs';
import {approveAll,undoApproval,setReviewed} from '../chrome/tomb-photo-review.mjs';
import core from '../pot-game-core.js';
import * as T from './fixtures/three-r170.mjs';

test('approve all keeps annotations, failed checks and flags, and undo respects individual reviews',()=>{
  const shots=[
    {reviewed:true,flagged:true,note:'Keep this',auto:{failed:true}},
    {auto:{failed:true},marks:[{text:'detail'}]},
    {note:'Manual shot'},
    {auto:{step:31}}
  ];
  approveAll(shots);
  assert(shots.every(s=>s.reviewed));
  const data=traceData({},shots,1);
  assert.equal(data.screenshots[1].auto.failed,true);
  assert.equal(data.screenshots[1].annotated,true);
  assert.equal(data.screenshots[2].approvedTogether,true);
  assert.equal(data.screenshots[0].flagged,true);
  assert.equal(data.screenshots[0].approvedTogether,undefined);
  setReviewed(shots[3],true);
  undoApproval(shots);
  assert.deepEqual(shots.map(s=>s.reviewed),[true,false,false,true]);
  assert.equal(shots[0].note,'Keep this');
  assert.equal(shots[1].marks[0].text,'detail');
  assert.equal(shots[2].note,'Manual shot');
});

test('tour aiming uses the real hand offset, spin throw, gravity and moving target positions',()=>{
  const eye=new T.Vector3(-28,1.68,-51.5);
  const cases=core.targets.map(t=>({x:t.x,y:.55,z:t.z,dx:0,dz:0}));
  cases.push({x:1.6,y:.83,z:-15,dx:-.68,dz:0},{x:-1,y:1.8,z:-16,dx:.45,dz:2.1});
  for(const aspect of [4/3,16/9])for(const {x,y,z,dx,dz} of cases){
    const fov=78,view={fov,aspect,eye};
    const target={x:x-28,y,z:z-52},velocity={x:dx,y:0,z:dz};
    const {yaw,pitch}=throwingAim(core,view,target,velocity);
    const camera=new T.PerspectiveCamera(fov,aspect,.01,100);
    camera.position.copy(eye);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
    const hand=core.releasePoint(fov,aspect);
    const origin=new T.Vector3(hand.x,hand.y,hand.z).applyMatrix4(camera.matrixWorld);
    const shot=core.shotFromView(origin,eye,camera.getWorldDirection(new T.Vector3()),1);
    const pot={bounds:new T.Box3()};
    let event;
    for(let frame=0;frame<180&&!event;frame++){
      const center=new T.Vector3(target.x+dx*shot.time,y,target.z+dz*shot.time);
      pot.bounds.setFromCenterAndSize(center,new T.Vector3(.38,1,.38));
      event=core.advance(shot,1/30,[pot],()=>.01);
    }
    assert.equal(event?.type,'hit','Miss at '+x+', '+z+' with aspect '+aspect);
  }
});

function tour(route){
  const statuses=[],captures=[],commands=[],events=[],controller=new AbortController();
  let waiting=false;
  const g={position:()=>[1,2,3,4,5],steer:(...p)=>commands.push(p),collection:{busy:false},
    visitExhibit:id=>commands.push(id),pickup(){this.held={def:{id:'trumpet'}};},putBack(){this.held=null;}};
  const run=()=>runTour({g,doc:{defaultView:{},getElementById:id=>id==='collect'?{click:()=>commands.push(id)}:null},
    checklist:{rows:()=>['Look','Collect'].map(title=>({title,detail:'Check '+title})),
      visit:(n,status,error)=>statuses.push([n,status,error])},
    saveView:async meta=>{captures.push(meta);},paused:()=>waiting,progress(){},signal:controller.signal,
    routes:[route],record:(kind,detail)=>events.push({kind,detail})});
  return {run,statuses,captures,commands,events,controller,pause:v=>waiting=v};
}
test('automated views keep the step and prompt and distinguish a captured view from a passed visual check',async()=>{
  const t=tour(async({step,shot,click,pick})=>{
    await step(1,async()=>{await pick('trumpet');await shot('Trumpet','Is the insert separate?');});
    await step(2,async()=>click('collect'));
  });
  assert.deepEqual(await t.run(),{completed:2,issues:0});
  assert.deepEqual(t.commands,['trumpet','collect']);
  assert.deepEqual(t.captures.map(x=>[x.step,x.title,x.prompt]),[[1,'Trumpet','Is the insert separate?'],[2,'Collect','Check Collect']]);
  assert.equal(t.statuses.filter(s=>s[1]==='Captured').length,2);
});
test('a failed control gets evidence and a later independent step still runs',async()=>{
  const t=tour(async({step,click})=>{
    await step(1,async()=>click('missing'));
    await step(2,async()=>click('collect'));
  });
  assert.deepEqual(await t.run(),{completed:2,issues:1});
  assert.equal(t.captures[0].failed,true);
  assert.match(t.captures[0].prompt,/unavailable/);
  assert.equal(t.captures[1].failed,false);
  assert(t.events.find(x=>x.kind==='error'));
  assert(t.statuses.find(s=>s[1]==='Issue'));
});
test('a paused tour can stop without new shots or changing inventory',async()=>{
  const t=tour(async({step,click})=>step(1,async()=>click('collect')));
  t.pause(true);
  const run=t.run();
  t.controller.abort();
  await assert.rejects(run,{name:'AbortError'});
  assert.equal(t.captures.length+t.statuses.length+t.commands.length,0);
});
test('a truncated self-test cannot report the whole checklist as completed',async()=>{
  const t=tour(async({step})=>step(1,async()=>{}));
  await assert.rejects(t.run(),/before the last checklist step/);
});
test('game score and throw evidence survive even when no freeze was detected',()=>{
  const checklist=[{title:'Stop the mummy',status:'Captured',result:'Caught, retried and won · 3/3 in 5 throws'}];
  const gameEvents=[{at:123,activity:'Stop the mummy',action:'Finish',hits:3,goal:3,shots:5,complete:true}];
  const data=traceData({mode:'self-test',checklist,gameEvents,incidentCount:0},[],1);
  assert.deepEqual(data.gameEvents,gameEvents);
  assert.match(checklistLines(data.checklist).join(' '),/3\/3 in 5 throws/);
});
test('diagnostic data describes photo status and deliberately excludes labels and free text',()=>{
  const rows=[{title:'Cabinet',status:'Captured'},{title:'Coffin',status:'Stopped'}];
  const shot={auto:{step:1,title:'Blue headrest'},marks:[{text:'private label'}],flagged:true,reviewed:true,note:'private note'};
  const data=traceData({mode:'self-test',checklist:rows},[shot],1);
  assert.equal(data.screenshots[0].annotated,true);
  assert.equal(data.screenshots[0].flagged,true);
  assert.equal(data.screenshots[0].auto.title,'Blue headrest');
  assert.doesNotMatch(JSON.stringify(data),/private/);
  assert.match(checklistLines(rows)[0],/1 of 2 captured.*1 unfinished/);
});

import {tourBurial} from '../chrome/tomb-tour-burial.mjs';
test('the Treasury crossing resumes after focus clears movement and still waits for all four shrines',async()=>{
  const shrines=['207','237','238','239'].map(n=>'burial-shrine-'+n+'-ai');
  let movement=0;
  const g={collection:{collected:shrines.slice(1)},motion:{crouched:false},visit(name){this.room=name;},reset(){},
    toggleCrouch(){this.motion.crouched=true;},steer(x,y,forward){if(forward&&++movement===2)this.room='treasury';}};
  const exercise=()=>tourBurial({g,doc:{getElementById(){}},delay:async()=>{},step:async(n,fn)=>{if(n===21)await fn();},
    wait:async predicate=>{for(let i=0;i<5;i++)if(predicate())return;throw Error('stuck');},
    shot:async()=>{throw Error('reached Treasury photo');}});
  await assert.rejects(exercise(),/Treasury requires/);
  assert.equal(movement,0);
  g.collection.collected=shrines;
  await assert.rejects(exercise(),/reached Treasury photo/);
  assert(g.motion.crouched&&movement===2&&g.room==='treasury');
});
