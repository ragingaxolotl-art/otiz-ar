// The tour reads the same targets that the player can hit. It only steers the
// view and operates the controls. The game owns movement, flight and scoring.
export function throwingAim(core,view,target,velocity={x:0,y:0,z:0}){
  const hand=core.releasePoint(view.fov,view.aspect);
  // At full power the stick leaves the right hand towards a point 20 m
  // down the sight line. Solve for the aim angles, allowing for gravity,
  // the hand offset at short range and motion during the flight.
  const speed=-core.velocity(1).z;
  const travel=Math.hypot(hand.x,hand.y,20+hand.z);
  let time=0,yaw=0,pitch=0;
  for(let i=0;i<7;i++){
    const x=target.x-view.eye.x+velocity.x*time;
    const z=target.z-view.eye.z+velocity.z*time;
    const y=target.y-view.eye.y+velocity.y*time+core.gravity*time*time/2;
    const remaining=1-speed*time/travel;
    const side=hand.x*remaining,up=hand.y*remaining;
    const forward=Math.sqrt(Math.max(0,x*x+y*y+z*z-side*side-up*up));
    yaw=Math.atan2(-x,-z)+Math.atan2(side,Math.sqrt(Math.max(0,x*x+z*z-side*side)));
    pitch=Math.atan2(y,Math.sqrt(Math.max(0,x*x+z*z-side*side)))-Math.atan2(up,forward);
    time=Math.max(0,(forward+hand.z)*travel/(speed*(20+hand.z)));
  }
  return {yaw,pitch};
}

export async function tourGames({g,doc,step,wait,delay,shot,pick,click,record,signal}){
  const games=g.games,win=doc.defaultView,core=win.PotGameCore;
  const $=id=>doc.getElementById(id);
  const sticks='throwing-sticks-ai';
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const round=()=>{
    const view=games.round;
    check(view,'The game closed before the round finished.');
    return view;
  };
  const course=()=>games.activity==='Pot speed run'||games.activity==='Stop the mummy';
  const button=id=>(course()?'course-':'')+'throw-'+id;
  function log(action){
    const r=round();
    record('action',games.activity+' · '+action+' · '+r.hits+'/'+r.count,{
      activity:games.activity,action,shots:r.shots,hits:r.hits,goal:r.count,
      state:r.state,complete:r.complete,finishSeconds:r.timedFinish?Number(r.timedFinish):undefined,
      distanceMetres:course()?Math.round(r.distance*100)/100:undefined
    });
  }
  const keyNames={KeyW:'w',KeyD:'d',KeyA:'a',KeyC:'c',KeyE:'e',Space:' ',ShiftLeft:'Shift'};
  function key(code,down,repeat=false){
    if(signal.aborted)return;
    g.renderer.domElement.dispatchEvent(new win.KeyboardEvent(down?'keydown':'keyup',{
      code,key:keyNames[code],repeat,bubbles:true,cancelable:true
    }));
  }
  function tap(code){key(code,true);key(code,false);}

  await step(27,async()=>{
    check(games,'The outdoor activities could not load.');
    await pick(sticks);
    await shot('Throwing sticks in the Annexe','Are both sticks visible before collecting them?');
    click('study-collect');
    await wait(()=>g.collection.collected.includes(sticks)&&!g.collection.busy&&!g.held,
      'The throwing sticks did not enter the collection.');
    g.visit('outside');
    await wait(()=>g.room==='outside'&&!g.movingRoom,'Could not return to the Valley.',90000);
    await wait(()=>!$('outside-pot-game').disabled&&!$('course-outside-pot-game').disabled,
      'Practice or the timed course did not unlock.',60000);
    await shot('Both ranges unlocked','Can you find the practice and course shortcuts?');
    return 'Sticks collected · both ranges available';
  });

  async function openGame(activity,right,choice){
    check(games&&g.room==='outside'&&g.collection.collected.includes(sticks),'Collect the sticks and return outside first.');
    if(choice){
      check(g.collection.stage>=8,'Open the inner coffin to meet the mummies.');
      const menu=$('mummy-offer');
      click(right?'course-outside-pot-game':'visit-mummy');
      // Returning from a hosted race may open the offer immediately.
      await wait(()=>menu.open||games.target()?.verb==='Talk','The mummy did not arrive at the range.',30000);
      if(!menu.open)g.pickup();
      await wait(()=>menu.open,'The mummy did not offer a game.',4000);
      if(!right){
        menu.querySelector('[name="motion"]').value='walk';
        menu.querySelector('[name="size"]').value='6';
      }
      menu.querySelector('button[value="'+choice+'"]').click();
    }else click('outside-pot-game');
    await wait(()=>games.active,'The selected game did not start.',8000);
    check(games.activity===activity,'The wrong game started · '+games.activity);
    const start=round().played;
    await wait(()=>round().played>start,'The round never drew a playable frame.',5000);
    check(round().hits===0&&round().shots===0,'Score carried over from the previous game.');
    log('Start');
  }

  // Keep the failure screen in view until step() takes its evidence photo.
  // Then release input and return to the host, even after an unsuccessful run.
  async function play(n,activity,right,choice,fn){
    await step(n,async()=>{
      await openGame(activity,right,choice);
      const result=await fn();
      log('Finish');
      click(button('reset'));
      await delay(120);
      const fresh=round();
      check(!fresh.hits&&!fresh.shots&&!fresh.inFlight&&!fresh.complete&&!fresh.timedFinish&&fresh.ready&&
        fresh.targets.length===(choice==='mummy'?(right?1:12):6)&&$(button('score')).textContent.startsWith('0 / '),
        'Replay did not reset the targets and score.');
      log('Replay');
      click(button('exit'));
      await wait(()=>!games.active&&!$('mummy-offer').open,'Could not exit the round.',4000);
      return result+' · replay and exit checked';
    });
    if(games?.active)games.exit();
    if($('mummy-offer')?.open)$('mummy-offer').close('cancel');
  }

  // Charge through the ordinary Space/E bindings. Re-press after a blur
  // cancels a held key. Measure motion over game time, excluding pauses.
  async function throwStick(index,{height=0,within=Infinity,miss=false}={}){
    const code=course()?'KeyE':'Space',samples=[];
    let view,target;
    try{
      await wait(()=>{
        view=round();
        target=view.targets.find(t=>t.index===index);
        if(!view.ready||!target)return true;
        if(!view.charging)key(code,true);
        samples.push({at:view.played,target});
        while(samples.length>1&&view.played-samples[1].at>=.12)samples.shift();
        return view.power===1&&view.eye.z-target.z<=within;
      },'The stick did not charge or the runner stopped approaching.',30000);
      if(!view.ready||!target){games.cancelCharge();return;}
      const first=samples[0],dt=view.played-first.at;
      const velocity={x:0,y:0,z:0};
      if(dt>.03)for(const axis of ['x','y','z'])velocity[axis]=(target[axis]-first.target[axis])/dt;
      const aim=miss?{yaw:1.1,pitch:0}:throwingAim(core,view,{...target,y:target.y+height},velocity);
      games.aimAt(aim.yaw,aim.pitch);
    }catch(error){
      games.cancelCharge();
      throw error;
    }finally{key(code,false);}
    check(round().shots===view.shots+1,'Releasing a charged stick did not launch it.');
    await wait(()=>!round().inFlight,'A thrown stick never landed.',10000);
    log('Throw '+round().shots);
  }

  async function pot(index,height=0){
    for(let attempt=0;attempt<3;attempt++){
      if(!round().targets.some(t=>t.index===index))return;
      await throwStick(index,{height:height+[0,.13,-.1][attempt]});
      await delay(120);
    }
    check(!round().targets.some(t=>t.index===index),'Pot '+(index+1)+' is still standing after three throws.');
  }
  function score(count){
    const r=round();
    check(r.hits===count&&r.count===count&&r.shots>0&&r.complete,'The game did not register a completed round.');
    check($(button('score')).textContent.startsWith(count+' / '+count+' '),'The score on screen disagrees with the result.');
    return r.hits+'/'+count+' in '+r.shots+' throws';
  }

  await play(28,'Throwing-stick practice',false,null,async()=>{
    for(let i=0;i<6;i++){
      await pot(i);
      if(i===0)await shot('First practice hit','Did the pot break or fall and the score increase?');
    }
    const result=score(6);
    await shot('Practice · '+result,'Are all six pots down?');
    return result;
  });
  await play(29,'Mummy crowd',false,'mummy',async()=>{
    const start=round();
    check(start.count===6,'The chosen crowd size was ignored.');
    await shot('Six wandering mummies','Can you see the different distances and walking directions?');
    await wait(()=>round().targets.some(t=>t.index%2===1&&Math.hypot(t.x-start.targets[t.index].x,t.z-start.targets[t.index].z)>.1),
      'The wandering targets did not move.',6000);
    for(let attempt=0;attempt<30&&round().ready;attempt++){
      const r=round();
      // Each live mummy presents a head and a torso. Follow the torso,
      // which moves with the feet and is less affected by head animation.
      const target=r.targets.filter(t=>t.index%2===1).sort((a,b)=>b.z-a.z)[0];
      check(target,'The game still expects a hit but there is no live target.');
      await throwStick(target.index,{height:.28});
      if(r.hits===0&&round().hits>0)await shot('First mummy down','Does the hit mummy fall while the others keep moving?');
    }
    check(round().hits===6,'The wandering crowd was not cleared in 30 throws.');
    await wait(()=>round().complete,'The crowd never finished rising and clapping.',20000);
    const result=score(6);
    await shot('Applause · '+result,'Are all six mummies standing and clapping?');
    return result+' · applause reached';
  });

  async function move(codes,done,where){
    games.aimAt(0,0);
    let pressed=false;
    try{
      await wait(()=>{
        if(done(round()))return true;
        for(const code of codes)key(code,true,pressed);
        pressed=true;
        return false;
      },'Movement stopped at '+where+'.',9000);
    }finally{for(const code of codes)key(code,false);}
  }
  const walk=distance=>move(['KeyW'],r=>r.distance>=distance,distance+' m');
  async function jumpTo(distance,run=false){
    check(round().grounded&&!round().crouched,'Could not jump from the course surface.');
    tap('Space');
    check(!round().grounded,'The jump control did not lift the player.');
    await move(run?['ShiftLeft','KeyW']:['KeyW'],r=>r.distance>=distance&&r.grounded,'the jump to '+distance+' m');
  }
  await play(30,'Pot speed run',true,'pots',async()=>{
    await pot(0,.12);
    await walk(3.05);
    await jumpTo(5.4);
    await pot(1,.22);
    await walk(6.55);
    await jumpTo(8.95);
    tap('KeyC');
    await walk(10.6);
    check(round().crouched,'The low passage was crossed without crouching.');
    log('Cleared both hurdles and crouched under the roof');
    await shot('Under the low roof','Is the low passage clear while crouching?');
    await pot(2);
    await walk(12.75);
    tap('KeyC');
    check(!round().crouched,'Could not stand after the low passage.');
    await pot(3,.1);
    await walk(19.5);
    await move(['KeyD'],r=>r.x>=1,'the first weave');
    await walk(21.35);
    await move(['KeyA'],r=>r.x<=-1.1,'the second weave');
    await walk(23.4);
    log('Cleared the steps and weave');
    await pot(4);
    await pot(5);
    check(round().hits===6&&!round().timedFinish,'The clock must keep running until the finish line.');
    games.aimAt(0,-.18);
    await shot('Six pots down before the gap','Is the clock still running before the finish?');
    await jumpTo(27,true);
    log('Landed across the gap');
    await move(['ShiftLeft','KeyW'],r=>r.distance>=30.7&&r.timedFinish,'the finish line');
    const result=score(6)+' · '+round().timedFinish+' s';
    await wait(()=>$('course-instruction').textContent.includes(round().timedFinish),'The finish time never appeared.',3000);
    await shot('Finish · '+result,'Is the final time visible after crossing the line?');
    return result;
  });
  await play(31,'Stop the mummy',true,'mummy',async()=>{
    await throwStick(0,{miss:true});
    games.aimAt(0,-.095);
    await wait(()=>round().state==='reached','The runner never reached the player after a miss.',40000);
    check(round().hits===0,'A miss incorrectly scored a stop.');
    log('Caught');
    await shot('Caught on purpose','Does the game prompt you to try the run again?');
    await wait(()=>round().state==='waiting','The chase did not return to the starting line.',8000);
    log('Retry');
    for(let stop=1;stop<=3;stop++){
      let tries=0;
      while(round().hits<stop&&tries++<12){
        await wait(()=>round().ready,'No runner appeared for stop '+stop+'.',9000);
        // Allow a clear view of the next approach. Shoot over the steps,
        // then take closer shots if the runner dodges the first throw.
        const r=round(),gap=r.eye.z-r.targets[0].z;
        const within=gap>18?17:gap>10?8.8:Infinity;
        await throwStick(0,{within});
      }
      check(round().hits===stop,'Could not register stop '+stop+' after 12 throws.');
      if(stop<3){
        await shot('Stop '+stop+' of 3','Does the runner fall before returning for another run?');
        await wait(()=>round().ready,'The runner did not return.',9000);
        check(round().hits===stop,'The stop count changed between runs.');
      }
    }
    await wait(()=>round().complete,'Three stops did not trigger a win.',8000);
    const result=score(3);
    await shot('Chase won · '+result,'Are the three stops and the win visible?');
    return 'Caught, retried and won · '+result;
  });
}
