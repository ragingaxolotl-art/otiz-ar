/* Opt-in measurements from actual play; no telemetry is sent anywhere. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombDeviceCheck=api;})(typeof window==='object'?window:globalThis,()=>{'use strict';
 function measure(times){if(times.length<2)return{fps:null,longFrames:0,frames:times.length};const gaps=times.slice(1).map((time,i)=>time-times[i]);return{fps:Math.round((times.length-1)*10000/(times.at(-1)-times[0]))/10,longFrames:gaps.filter(ms=>ms>50).length,frames:times.length};}
 function create({canvas,settings,search=location.search,device=navigator,viewport=()=>({width:innerWidth,height:innerHeight}),assets=()=>document.getElementById('asset-status')?.textContent}){
  if(new URLSearchParams(search).get('deviceCheck')!=='1')return{frame(){}};
  const times=[];let contextLosses=0;canvas.addEventListener('webglcontextlost',()=>contextLosses++);const panel=document.createElement('section');panel.setAttribute('aria-label','Device performance check');panel.style='position:fixed;bottom:12px;right:12px;z-index:2000;max-width:24rem;background:#19232df2;color:#fff;padding:.7rem;border-radius:8px;font:14px system-ui';const text=document.createElement('div'),button=document.createElement('button'),result=document.createElement('textarea');button.textContent='Copy performance report';result.hidden=true;result.readOnly=true;result.setAttribute('aria-label','Performance report');panel.append(text,button,result);document.body.append(panel);
  function report(){return{target:'HP Fortis G1m B5JJ9UT · 4 GB · Mali-G52 MP2',browser:device.userAgent,memoryGB:device.deviceMemory||null,viewport:viewport(),canvas:{width:canvas.width,height:canvas.height},graphics:settings().id,frameCap:settings().maxFPS,...measure(document.hidden?[]:times),pageVisible:!document.hidden,contextLosses,assets:assets()};}
  button.onclick=async()=>{const value=JSON.stringify(report(),null,2);try{await navigator.clipboard.writeText(value);button.textContent='Report copied';}catch{result.value=value;result.hidden=false;result.select();button.textContent='Select and copy the report';}};
  setInterval(()=>{const r=report();text.textContent=(r.fps===null?'Measuring…':r.fps+' fps')+' · graphics interruptions: '+contextLosses+' · '+(r.assets||'Loading');},1000);
  return{frame(time){times.push(time);while(times.length>1&&times[0]<time-10000)times.shift();}};
 }
 return{measure,create};
});
