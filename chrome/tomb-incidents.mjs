// Session times are milliseconds since tab capture started. Asset entries may
// arrive well after a freeze, so correlate by their time range, not arrival.
const BEFORE=10000, AFTER=3000, MAX_INCIDENTS=30;
export const GAP=250;
const overlaps=(e,start,end)=>(e.end??e.at)>=start && e.at<=end;
const ordered=(a,b)=>a.at-b.at;
export function timestamp(ms){
  const n=Math.max(0,Math.round(ms));
  return [Math.floor(n/60000),Math.floor(n/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(n%1000).padStart(3,'0');
}
export class IncidentLog {
  constructor(){
    this.history=[];
    this.incidents=[];
    this.count=0;
    this.samples=[];
    this.serial=0;
    this.seen=new WeakMap();
  }
  sample(snapshot){
    this.samples.push(snapshot);
    while(this.samples.length>32)this.samples.shift();
    for(const i of this.incidents){
      if(snapshot.at>i.end && snapshot.at<=i.end+AFTER && i.samples.length<28)i.samples.push(snapshot);
    }
  }
  record(event){
    if(!Number.isFinite(event.at))return;
    this.history.push(event);
    if(this.history.length>500)this.history.splice(0,50);
    for(const i of this.incidents){
      if(overlaps(event,i.at-BEFORE,i.end+AFTER))this.add(i,event);
    }
  }
  add(i,e){
    // An observed completion supersedes the in-flight estimate.
    if(e.kind==='asset' && e.file){
      i.pending=i.pending.filter(p=>p.file!==e.file || Math.abs(p.at-e.at)>150);
    }
    const seen=this.seen.get(i);
    if(seen.has(e))return;
    seen.add(e);
    if(i.events.length>=256){
      const replace=i.events.findIndex(x=>!overlaps(x,i.at,i.end) && x.kind!=='action');
      if(replace<0 && e.kind!=='action' && !overlaps(e,i.at,i.end)){i.omitted++;return;}
      i.events.splice(Math.max(0,replace),1);
      i.omitted++;
    }
    i.events.push(e);
  }
  incident({kind,at,end,before,after,pending=[],step,signal}){
    at=Math.max(0,Math.round(at));end=Math.max(at,Math.round(end));
    // The frame, browser timer and long task observer may all describe
    // the same pause. Slow loads remain separate from actual freezes.
    const prior=(kind==='Freeze'||kind==='Loading pause') &&
      this.incidents.find(i=>i.kind===kind && i.at<end && at<i.end);
    const i=prior||{id:++this.serial,kind,at,end,step,signals:[],before,after,pending:[],events:[],samples:[],omitted:0};
    if(!prior)this.seen.set(i,new WeakSet());
    i.at=Math.min(i.at,at);
    i.end=Math.max(i.end,end);
    i.ms=i.end-i.at;
    if(end>=i.end)i.after=after;
    if(signal && !i.signals.includes(signal) && i.signals.length<6)i.signals.push(signal);
    for(const p of pending){
      if(p.at<=i.end && !i.pending.some(x=>x.at===p.at && x.file===p.file) && i.pending.length<40)i.pending.push(p);
    }
    for(const e of this.history)if(overlaps(e,i.at-BEFORE,i.end+AFTER))this.add(i,e);
    for(const s of this.samples)if(s.at>=i.at-BEFORE && s.at<=i.end+AFTER && !i.samples.includes(s))i.samples.push(s);
    if(!prior){
      this.count++;
      this.incidents.push(i);
      if(this.incidents.length>MAX_INCIDENTS){
        const min=this.incidents.slice(0,-1).sort((a,b)=>a.ms-b.ms)[0];
        this.incidents.splice(this.incidents.indexOf(min),1);
      }
    }
    return {incident:i,fresh:!prior};
  }
  report(){
    return {incidentCount:this.count,incidents:this.incidents.slice().sort(ordered).map(i=>({
      ...i,events:i.events.slice().sort(ordered),samples:i.samples.slice().sort(ordered)
    }))};
  }
  checkpoint(at,context,pending,step){
    return {at,context,step,pending:pending.slice(0,30),samples:this.samples.slice(-5),
      events:this.history.filter(e=>(e.end??e.at)>=at-BEFORE).slice(-55).sort(ordered),
      lastIncident:this.incidents.at(-1)};
  }
}

export function incidentTitle(i){
  return timestamp(i.at)+' · '+i.kind+(i.ms?' · '+i.ms.toLocaleString('en-US')+' ms':'');
}
export function routeSummary(rows=[]){
  if(rows.some(x=>x.status==='Captured'||x.status==='Running'||x.status==='Stopped'))return rows.filter(x=>x.status==='Captured').length+' of '+rows.length+' captured · '+
    rows.filter(x=>x.status==='Issue').length+' test issues · '+rows.filter(x=>x.status==='Unchecked'||x.status==='Running'||x.status==='Stopped').length+' unfinished';
  return rows.filter(x=>x.status!=='Unchecked').length+' of '+rows.length+' checked · '+
    rows.filter(x=>x.status==='Issue').length+' flagged';
}
export function runSummary(m){
  if(!m?.incidents)return '';
  const freezes=m.incidents.filter(i=>i.kind==='Freeze');
  return m.incidentCount+(m.incidentCount===1?' recorded event':' recorded events')+(freezes.length?' · longest freeze '+Math.max(...freezes.map(i=>i.ms))+' ms':'')+
    ' · '+routeSummary(m.checklist);
}
function moment(e){return timestamp(e.at)+'  '+e.detail;}
function readings(s){
  return timestamp(s.at)+'  '+[s.fps!=null?s.fps+' FPS':'',s.heap?s.heap+' MB JS heap':'',
    s.draws!=null?s.draws+' draws':'',s.triangles!=null?s.triangles+' triangles':'',s.textures!=null?s.textures+' textures':'',
    s.online===false?'offline':'',s.network].filter(Boolean).join(' · ');
}
function compact(events,max){
  return [...(events.length>max?['… '+(events.length-max)+(events.length-max===1?' earlier entry in the data file':' earlier entries in the data file')]:[]),...events.slice(-max).map(moment)];
}
export function incidentLines(i,shots=[]){
  const actions=i.events.filter(e=>['action','step','marker'].includes(e.kind)&&e.at<=i.end);
  const scenes=i.events.filter(e=>e.kind==='scene' && e.at>=i.at-3000 && e.at<=i.end);
  const assets=i.events.filter(e=>e.kind==='asset');
  const active=assets.filter(e=>overlaps(e,i.at,i.end));
  const before=assets.filter(e=>e.end<i.at && e.end>=i.at-3000);
  const concurrent=i.events.filter(e=>['task','error','input','graphics','network'].includes(e.kind)&&overlaps(e,i.at-1000,i.end+1000));
  const animation=i.events.filter(e=>e.kind==='animation'&&overlaps(e,i.at-100,i.end+100));
  const after=i.events.filter(e=>['action','scene','step','marker','asset'].includes(e.kind)&&e.at>i.end);
  const sample=i.samples.filter(s=>s.at<=i.at).at(-1);
  const resumed=i.samples.find(s=>s.at>=i.end);
  const related=shots.flatMap((s,n)=>Number.isFinite(s.at)&&s.at>=i.at-10000&&s.at<=i.end+15000?['#'+(n+1)+' at '+s.time]:[]);
  return [incidentTitle(i),i.step?'Checklist · '+i.step:'',i.signals.join(' · '),
    'Before · '+i.before,'After · '+i.after,
    'Recent controls',...(actions.length?compact(actions,9):['No recent controls recorded.']),
    ...(scenes.length?['Game activity',...compact(scenes,3)]:[]),
    'Loading during this event',
    ...compact(active,8),...i.pending.slice(0,8).map(p=>timestamp(p.at)+'  '+p.file+' · pending when sampled'),
    ...(i.pending.length>8?[String(i.pending.length-8)+' additional pending files in the data file.']:[]),
    ...(!active.length&&!i.pending.length?['No overlapping file request observed.']:[]),
    ...(before.length?['Recently finished',...compact(before,3)]:[]),
    ...(animation.length?['Slow animation frames',...compact(animation,3)]:[]),
    ...(concurrent.length?['Browser activity',...compact(concurrent,5)]:[]),
    ...(sample||resumed?['Performance samples']:[]),
    ...(sample?[readings(sample)]:[]),...(resumed?[readings(resumed)]:[]),
    ...(after.length?['Next activity',...compact(after,3)]:[]),
    related.length?'Nearby screenshots · '+related.join(', '):'',
    i.omitted?i.omitted+(i.omitted===1?' entry':' entries')+' omitted in a busy interval.':''].filter(Boolean);
}
export function traceLines(m,shots=[],limit=30){
  if(!m?.incidents)return [];
  const all=[...m.incidents].sort((a,b)=>b.ms-a.ms);
  const selected=all.slice(0,limit);
  return ['The tester records pauses of at least 250 ms and loads of at least 5 seconds. Timing alone cannot establish the cause.',
    ...(!all.length?['No freezes, slow loads or manual markers recorded.']:[]),
    ...(m.incidentCount>all.length?['Kept '+all.length+' of '+m.incidentCount+' events.']:[]),
    ...(all.length>selected.length?['Showing the '+selected.length+' longest events. See the full text and data file for the rest.']:[]),
    ...selected.flatMap(i=>['',...incidentLines(i,shots)])];
}
export function checklistLines(rows=[]){
  return rows.length?[routeSummary(rows),...rows.map((r,n)=>(n+1)+'. '+r.title+' · '+r.status+
    (r.error?' · '+r.error:r.result?' · '+r.result:''))]:[];
}
export function traceData(m,shots=[],started){
  return {format:'tomb-playtest-1',recorder:'trace1',started:new Date(started).toISOString(),timeUnit:'milliseconds from session start',
    version:m.version,device:m.device,settings:m.settings,loads:m.loads,errors:m.errors,events:m.events,areas:m.areas,
    mode:m.mode,edition:m.edition,incidentCount:m.incidentCount,incidents:m.incidents,checklist:m.checklist,gameEvents:m.gameEvents,
    screenshots:shots.map((s,n)=>({number:n+1,at:s.at,trigger:s.trigger,reviewed:!!s.reviewed,
      ...(s.approvedTogether?{approvedTogether:true}:{}),
      ...(s.auto?{auto:s.auto,flagged:!!s.flagged,annotated:!!s.marks?.length}:{})}))};
}
