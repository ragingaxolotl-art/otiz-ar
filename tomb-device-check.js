/* Opt-in measurements from actual play. No telemetry is sent anywhere. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombDeviceCheck=api;})(typeof window==='object'?window:globalThis,()=>{'use strict';
 function measure(times){
  const elapsed=times.at(-1)-times[0];
  if(times.length<2||!(elapsed>0))return{fps:null,longFrames:0,frames:times.length};
  const gaps=times.slice(1).map((time,i)=>time-times[i]);
  return{fps:Math.round((times.length-1)*10000/elapsed)/10,longFrames:gaps.filter(ms=>ms>50).length,frames:times.length};
 }
 // Retain only ten seconds of timestamps. The per-activity totals are
 // constant in size even when an entire class shares a long session.
 function tracker(){
  const totals=new Map(),times=[];
  let area=null,last=null,still=false;
  function pause(){times.length=0;last=null;still=false;}
  function frame(time,name,drawn=true){
   if(!Number.isFinite(time))return;
   if(name!==area){pause();area=name;}
   if(!totals.has(area))totals.set(area,{area,frames:0,intervals:0,ms:0,longFrames:0,worst:0,stillChecks:0});
   const row=totals.get(area);
   if(!drawn){
    if(!still)pause();
    still=true;row.stillChecks++;
    return;
   }
   still=false;
   row.frames++;
   if(last!==null&&time>last){
    const ms=time-last;
    row.ms+=ms;row.intervals++;
    if(ms>50)row.longFrames++;
    row.worst=Math.max(row.worst,ms);
   }
   last=time;
   times.push(time);
   while(times.length>1&&times[0]<time-10000)times.shift();
  }
  function report(){
   const areas=Array.from(totals.values(),r=>({
    area:r.area,frames:r.frames,longFrames:r.longFrames,stillChecks:r.stillChecks,
    fps:r.ms?Math.round(r.intervals*10000/r.ms)/10:null,
    activeSeconds:Math.round(r.ms/100)/10,worstGapMs:Math.round(r.worst*10)/10
   }));
   return{area,still,...measure(times),areas};
  }
  return{frame,pause,report};
 }
 function create({canvas,settings,search=location.search,device=navigator,viewport=()=>({width:innerWidth,height:innerHeight}),
  assets=()=>document.getElementById('asset-status')?.textContent,activity=()=>assets()||'Tomb'}){
  if(new URLSearchParams(search).get('deviceCheck')!=='1')return{frame(){}};
  const stats=tracker();
  let contextLosses=0;
  canvas.addEventListener('webglcontextlost',()=>{contextLosses++;stats.pause();});
  document.addEventListener('visibilitychange',stats.pause);
  const panel=document.createElement('section'),text=document.createElement('span'),
   button=document.createElement('button'),result=document.createElement('textarea');
  panel.id='device-stats';panel.setAttribute('aria-label','Device performance check');
  const hud=document.getElementById('hud');
  panel.style.cssText='width:max-content;max-width:100%;margin-top:6px;pointer-events:auto;text-shadow:none;font:12px system-ui;'+
   (hud?'':'position:fixed;top:8px;left:8px;z-index:2000;');
  button.type='button';button.setAttribute('aria-label','Copy performance report');
  button.style.cssText='display:flex;align-items:center;gap:8px;min-height:34px;max-width:100%;padding:5px 9px;font-size:12px;background:#19232df2;color:white;border:1px solid #e6ce9a;border-radius:7px';
  const action=document.createElement('span');
  action.textContent='Copy report';action.style.color='#ffe09b';
  button.append(text,action);
  result.hidden=true;result.readOnly=true;result.setAttribute('aria-label','Performance report');
  result.style.cssText='pointer-events:auto;width:100%;height:6rem;display:none;font:12px monospace;color:#111;background:#fff';
  panel.append(button,result);(hud||document.body).append(panel);
  function report(){
   const profile=settings();
   return{target:'HP Fortis G1m B5JJ9UT · 4 GB · Mali-G52 MP2',browser:device.userAgent,memoryGB:device.deviceMemory||null,
    viewport:viewport(),canvas:{width:canvas.width,height:canvas.height},graphics:profile.id,frameCap:profile.maxFPS,
    ...stats.report(),pageVisible:!document.hidden,contextLosses,assets:assets()};
  }
  let feedback;
  button.onclick=async()=>{
   clearTimeout(feedback);
   if(!result.hidden){result.hidden=true;result.style.display='none';action.textContent='Copy report';return;}
   const value=JSON.stringify(report(),null,2);
   try{
    await navigator.clipboard.writeText(value);action.textContent='Copied';
    feedback=setTimeout(()=>{action.textContent='Copy report';},1800);
   }catch{
    result.value=value;result.hidden=false;result.style.display='block';
    result.focus();result.select();action.textContent='Close report';
   }
  };
  function update(){
   const r=stats.report();
   text.textContent=(r.still?'Still':r.fps===null?'Measuring…':r.fps+' fps')+(contextLosses?' · '+contextLosses+' resets':'');
   button.title='Copy local performance report · '+(r.area||'Starting');
  }
  update();setInterval(update,1000);
  return{frame(time,name,drawn){if(!document.hidden)stats.frame(time,name||activity(),drawn);},pause:stats.pause};
 }
 return{measure,tracker,create};
});

