import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IncidentLog,traceData,traceLines,incidentLines,runSummary,checklistLines,timestamp} from '../chrome/tomb-incidents.mjs';

const pause={kind:'Freeze',at:12000,end:12800,step:'Painted chest',before:'Left click',after:'Open lid',signal:'Frame gap'};
const asset={kind:'asset',file:'chest.glb',at:3500,detail:'chest.glb · 12000 ms',end:15500};
test('overlapping signals form one incident with before and after context, including late file sizes',()=>{
  const log=new IncidentLog();
  log.record({kind:'action',at:1800,detail:'Out of range'});
  log.record({kind:'action',at:11900,detail:'Clicked lid'});
  log.sample({at:11950,fps:30});
  log.incident({...pause,pending:[{at:3500,file:'chest.glb'}]});
  const merge=log.incident({...pause,at:11998,end:12750,signal:'Main thread busy'});
  assert.equal(merge.fresh,false);
  log.sample({at:13000,fps:17});
  log.record({kind:'action',at:13200,detail:'Mouse up'});
  log.record({kind:'action',at:16500,detail:'Outside window'});
  log.record(asset);
  const {incidentCount,incidents:[i]}=log.report();
  assert.equal(incidentCount,1);
  assert.equal(i.ms,802);
  assert.equal(i.signals.length,2);
  assert.deepEqual(i.pending,[]);
  assert.deepEqual(i.events.map(e=>e.at),[3500,11900,13200]);
  assert.deepEqual(i.samples.map(s=>s.fps),[30,17]);
  const lines=incidentLines(i,[{at:13200,time:'00:13'},{at:65000,time:'01:05'}]).join('\n');
  assert.match(lines,/chest.glb/);assert.match(lines,/Clicked lid/);assert.match(lines,/Mouse up/);
  assert.match(lines,/#1 at 00:13/);assert.doesNotMatch(lines,/#2 at/);
});
test('an earlier download is distinct from an overlapping or pending request',()=>{
  const log=new IncidentLog();
  log.record({...asset,end:11000});
  log.incident({...pause,pending:[{at:11500,file:'awaiting.glb'}]});
  const lines=traceLines(log.report()).join('\n');
  assert.match(lines,/awaiting.glb · pending when sampled/);
  assert.match(lines,/Recently finished\n.*chest.glb/);
  assert.doesNotMatch(lines,/No overlapping/);
});
test('a load, a loading pause and a manual flag have separate labels and no implied game freeze',()=>{
  const log=new IncidentLog();
  for(const kind of ['Loading pause','Slow load','Player flag'])log.incident({...pause,kind});
  const report={...log.report(),checklist:[{title:'Walk',status:'Done'},{title:'Box',status:'Issue'}]};
  assert.match(runSummary(report),/3 recorded events · 2 of 2 checked · 1 flagged/);
  assert.match(checklistLines(report.checklist).join(' '),/Box · Issue/);
  const clean=JSON.stringify(traceData(report,[{at:7,trigger:'Screenshot',note:'private',blob:'sensitive',place:'personal'}],123456));
  assert.doesNotMatch(clean,/private|sensitive|personal/);
  assert.match(clean,/Loading pause/);
});
test('history stays bounded, merging never double counts evictions, and busy rooms retain actions',()=>{
  const log=new IncidentLog();
  log.record({kind:'action',at:11990,detail:'Open'});
  for(let n=0;n<311;n++)log.record({kind:'scene',at:3000+n,detail:String(n)});
  const {incident}=log.incident(pause);
  log.incident(pause);
  assert.equal(incident.events.length,256);
  assert.equal(incident.omitted,56);
  assert(incident.events.some(e=>e.kind==='action'));
  for(let n=1;n<=37;n++)log.incident({...pause,at:n*20000,end:n*20000+300});
  const r=log.report();
  assert.equal(r.incidents.length,30);
  assert.equal(r.incidentCount,38);
  assert.equal(r.incidents[0].ms,800);
  assert.equal(timestamp(3609181),'60:09.181');
});
test('the recovery record retains recent activity even without a completed frame',()=>{
  const log=new IncidentLog();
  log.record({kind:'action',at:20,detail:'Enter'});
  log.record({kind:'action',at:15200,detail:'Look down'});
  const data=log.checkpoint(16000,'Corridor',[{file:'new.glb'}],'Entrance');
  assert.equal(data.events.length,1);
  assert.equal(data.events[0].detail,'Look down');
  assert.equal(data.pending[0].file,'new.glb');
  assert.equal(data.context,'Corridor');
});

import {createRecorder} from '../chrome/tomb-recorder.mjs';
test('the watchdog distinguishes missing frames, loading, editor pauses and storage restrictions',t=>{
  let now=0,playing=true,rendering=true,tick,storage;
  t.mock.method(performance,'now',()=>now);
  t.mock.method(globalThis,'setInterval',f=>{tick=f;return 5;});
  t.mock.method(globalThis,'clearInterval',()=>{});
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('Storage disabled');}});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
  const reporter=createRecorder({started:Date.now(),checklist:{current:()=>'Load room',rows:()=>[]},active:()=>playing,
    rendering:()=>rendering,reading:()=>null,onIncident:()=>{},onStorage:ok=>storage=ok});
  function run(ms){for(let n=0;n<ms;n+=100){now+=100;tick();}}
  reporter.loading('');reporter.frame(0);run(1800);
  assert.equal(storage,false);
  reporter.frame(1800);
  playing=false;run(2400);playing=true;reporter.reset();
  rendering=false;reporter.loading('Treasury');run(5600);reporter.loading('');
  rendering=true;reporter.frame(0);run(100);
  reporter.flag();
  const log=reporter.end();
  assert.deepEqual(log.incidents.map(i=>[i.kind,i.ms]),[['Freeze',1800],['Slow load',5600],['Player flag',0]]);
});
