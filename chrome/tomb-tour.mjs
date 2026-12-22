// Runs only in the Chromebook playtester. Use game actions for every find and
// keep mechanical results separate from the player's visual review.
import {tourEntry} from './tomb-tour-entry.mjs?v=chariot-detail-1';
import {tourBurial} from './tomb-tour-burial.mjs?v=stations-1';
import {tourGames} from './tomb-tour-games.mjs?v=stations-1';

export async function runTour({g,doc,checklist,saveView,signal,paused,progress,record,
  routes=[tourEntry,tourBurial,tourGames]}) {
  const tasks=checklist.rows();
  let current,completed=0,issues=0,stepImages=0;
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function check(){
    signal.throwIfAborted();
    if(!doc.defaultView)throw new DOMException('Game closed','AbortError');
  }
  async function wait(predicate,reason='The game did not respond',timeout=35000){
    let last=performance.now(),elapsed=0;
    for(;;){
      check();
      const now=performance.now();
      if(!paused()){
        if(predicate())return;
        elapsed+=now-last;
        if(elapsed>=timeout)throw Error(reason);
      }
      last=now;
      await sleep(paused()?120:36);
    }
  }
  async function delay(ms){
    let left=ms;
    while(left>0 || paused()){
      check();
      const start=performance.now(),hold=paused();
      await sleep(hold?120:Math.min(left,50));
      if(!hold&&!paused())left-=performance.now()-start;
    }
    check();
  }
  function click(id){
    check();
    const button=doc.getElementById(id);
    if(!button||button.disabled||button.hidden)throw Error('Control unavailable · '+id.replaceAll('-',' '));
    button.click();
  }
  async function pick(id){
    await wait(()=>!g.movingRoom&&!g.collection.busy,'Could not approach '+id);
    if(g.held)g.putBack();
    record('action','Approach '+id);
    g.visitExhibit(id);
    await wait(()=>!g.movingRoom,'Loading '+id,100000);
    await delay(110);
    g.pickup();
    if(g.held?.def.id!==id)throw Error('Could not select '+id);
    await wait(()=>g.held?.def.id===id&&!g.held.loadingDetail,'Loading detail for '+id,60000);
    await delay(130);
    return g.held;
  }
  async function shot(title,prompt,failed=false){
    check();
    await delay(70);
    progress(current,title);
    await saveView({step:current,title,prompt:prompt||tasks[current-1].detail,failed});
    check();
    stepImages++;
  }
  async function step(n,fn){
    check();
    const task=tasks[n-1];
    if(!task||n!==completed+1)throw Error('Unexpected checklist order');
    current=n;
    stepImages=0;
    await delay(0);
    checklist.visit(n,'Running');
    progress(n,task.title);
    record('step','Self-test · '+task.title);
    let error='',result;
    try{
      result=await fn();
      if(!stepImages)await shot(task.title,task.detail);
    }catch(e){
      if(signal.aborted||e.name==='AbortError')throw e;
      error=e.message?.slice(0,160)||'This step did not finish.';
      issues++;
      record('error',task.title+' · '+error);
      try{await shot(task.title+' · Needs review',error,true);}
      catch(captureError){
        if(signal.aborted || captureError.name==='AbortError')throw captureError;
        error+=' · Screenshot unavailable';
      }
      // Never unlock a later step by changing inventory or progression state.
      const [,,,yaw,pitch]=g.position();
      g.steer(yaw,pitch,0);
      if(g.held && !g.collection.busy)g.putBack();
    }
    checklist.visit(n,error?'Issue':'Captured',error,!error&&typeof result==='string'?result:undefined);
    completed++;
    await delay(80);
  }
  for(const route of routes)await route({g,doc,wait,delay,click,pick,shot,step,record,signal});
  if(completed!==tasks.length)throw Error('The route ended before the last checklist step.');
  return {completed,issues};
}
