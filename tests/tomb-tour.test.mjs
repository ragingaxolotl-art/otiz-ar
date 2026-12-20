import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runTour} from '../chrome/tomb-tour.mjs';
import {traceData,checklistLines} from '../chrome/tomb-incidents.mjs';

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
