import {createFlight} from './tomb-flight.mjs?v=trace1';
import {IncidentLog,GAP,timestamp} from './tomb-incidents.mjs?v=trace1';

const prefix='tomb-playtest.recovery.1.';
export function showRecovery(host){
  try{
    const keys=Object.keys(localStorage).filter(k=>k.startsWith(prefix));
    for(const key of keys){
      let data;
      try {data=JSON.parse(localStorage.getItem(key));} catch {continue;}
      if(!data?.saved || !Array.isArray(data.events))continue;
      if(Date.now()-data.saved>86400000){localStorage.removeItem(key);continue;}
      const panel=document.createElement('details'),title=document.createElement('summary');
      title.textContent='Last activity · '+new Date(data.saved).toLocaleString();
      const body=document.createElement('pre');
      body.textContent=['Saved before this session ended or while another test was running.',
        'Last sample at '+timestamp(data.at)+' · '+data.context,data.step,
        ...data.pending.map(p=>'Loading · '+p.file),
        ...data.events.slice(-10).map(e=>timestamp(e.at)+'  '+e.detail)].join('\n');
      const link=document.createElement('a');
      link.className='link';
      link.textContent='Download recovery data';
      link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      link.download='tomb-recovery-'+data.saved+'.json';
      const remove=document.createElement('button');
      remove.textContent='Clear';
      remove.onclick=()=>{localStorage.removeItem(key);URL.revokeObjectURL(link.href);panel.remove();};
      panel.append(title,body,link,' ',remove);
      host.append(panel);
    }
  }catch{}
}

// No media or free text is saved here. Only the tester creates this recorder.
export function createRecorder({started,checklist,reading,active,rendering,onIncident,onStorage}){
  const log=new IncidentLog(),key=prefix+crypto.randomUUID(),origin=performance.now();
  const now=()=>Math.round(performance.now()-origin);
  let lastTick=0,lastWrite=-Infinity,lastSample=-Infinity,lastFrame,previous='Opening the tomb';
  const loads=[];
  let missingFrames=false;
  let storage=true,ended=false,validSince=0,doc,phase='Starting',load=null,lastState;
  const step=()=>checklist.current();
  const flight=createFlight({now,emit(event){
    if(ended)return;
    if(!active() && !['asset','request','error'].includes(event.kind))return;
    log.record(event);
    if(event.kind==='action' && active())previous=context();
    if(!active())return;
    if(event.kind==='task' && event.end-event.at>=GAP && event.at>=validSince){
      mark('Freeze',event.at,event.end,'Browser task · '+(event.end-event.at)+' ms');
    }
    if(event.kind==='action'||event.kind==='request'){
      // Save the requested action before the game gets a chance to hang.
      save(false,true);
    }
  }});
  function context(){
    return flight.context()||phase;
  }
  function save(force=false,action=false){
    const at=now();
    if(!storage || ended || !active() || (!force && at-lastWrite<(action?180:1000)))return;
    lastWrite=at;
    try{
      localStorage.setItem(key,JSON.stringify({started,saved:Date.now(),game:lastState?.version,
        ...log.checkpoint(at,context(),flight.pending(),step())}));
    }catch{storage=false;onStorage(false);}
  }
  function mark(kind,at,end,signal,before=previous){
    if(!active()||ended)return;
    if(kind==='Freeze' && ((load && load.at<end) || loads.some(l=>l.at<end && at<l.end)))kind='Loading pause';
    const result=log.incident({kind,at,end,before,after:context(),pending:flight.pending(),step:step(),signal});
    if(result.fresh)save(true);
    onIncident(result.incident,log.count,rendering());
  }
  function restart(){
    validSince=lastTick=now();lastFrame=null;missingFrames=false;
    if(active())previous=context();
  }
  function sample(at){
    const view=context();
    if(view!==previous){
      log.record({at,kind:'scene',detail:view});
      previous=view;
    }
    const stats=reading();
    const conn=navigator.connection;
    log.sample({at,context:view,step:step(),phase,fps:stats?.fps,draws:stats?.draws,
      textures:stats?.textures,triangles:stats?.triangles,geometries:stats?.geometries,
      size:stats?.size,heap:Math.round((doc?.defaultView?.performance.memory?.usedJSHeapSize||0)/1048576),
      online:navigator.onLine,network:conn?.effectiveType?[conn.effectiveType,conn.downlink!=null?conn.downlink+' Mbps estimate':'',conn.rtt!=null?conn.rtt+' ms RTT estimate':''].filter(Boolean).join(' · '):undefined});
    lastSample=at;
  }
  // The timer catches a blocked page even in a room transition where the 3D
  // renderer is deliberately paused. Timer drift alone is labelled separately.
  const timer=setInterval(()=>{
    const at=now();
    if(active()){
      if(at-lastTick>=GAP+100)mark('Freeze',lastTick+100,at,'Browser timer late by '+(at-lastTick-100)+' ms · '+phase);
      if(!rendering()){lastFrame=null;missingFrames=false;}
      // A render loop can stop while the UI and browser timer stay alive.
      if(lastFrame!=null && !missingFrames && at-lastFrame>=1500){
        missingFrames=true;
        mark('Freeze',lastFrame,at,'No new 3D frame for at least '+(at-lastFrame)+' ms');
      }
      if(at-lastSample>=500)sample(at);
      save();
    }
    lastTick=at;
  },100);
  return {
    attach(document){
      if(!document || document===doc || document.URL==='about:blank')return;
      const start=doc?now():0;
      if(doc)restart();
      doc=document;flight.attach(doc);
      lastState={version:doc.querySelector('script[src*="tomb.js?"]')?.src.split('?v=')[1]};
      if(!load)load={at:start,before:previous};
    },
    now,
    reset:restart,
    event(kind,detail){
      if(ended)return;
      log.record({at:now(),kind,detail});
      if(kind==='step'||kind==='graphics')save(true);
    },
    loading(label){
      if(phase===(label||'Game'))return;
      const at=now();
      if(label && !load)load={at,before:previous};
      if(!label && load){
        loads.push({at:load.at,end:at});
        if(loads.length>10)loads.shift();
        if(at-load.at>=5000 && load.at>=validSince-20)mark('Slow load',load.at,at,phase,load.before);
        load=null;
      }
      phase=label||'Game';
      log.record({at,kind:'scene',detail:phase});
      lastFrame=null;
      save(true);
    },
    frame(ms){
      const at=now();
      if(lastFrame!=null && ms>=GAP && at-ms>=validSince-2){
        mark('Freeze',at-ms,at,'3D frame gap · '+Math.round(ms)+' ms');
      }
      lastFrame=at;missingFrames=false;
    },
    flag(){const at=now();mark('Player flag',at,at,'Marked by the tester');},
    end(){
      if(missingFrames && rendering() && lastFrame!=null)mark('Freeze',lastFrame,now(),'No frame before the test ended');
      if(load && now()-load.at>=GAP)mark('Unfinished load',load.at,now(),phase,load.before);
      clearInterval(timer);
      flight.stop();
      ended=true;
      try{localStorage.removeItem(key);}catch{}
      return {...log.report(),checklist:checklist.rows()};
    }
  };
}
