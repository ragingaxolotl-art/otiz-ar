/* Course positions are measured from the throwing line, in metres. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.MummyChase=api;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const finish=30.7;
 const clamp=t=>Math.max(0,Math.min(1,t));
 const smooth=t=>clamp(t)**2*(3-2*clamp(t));
 // Each pass has its own stride, steering rhythm and sequence of jumps.
 const styles=[
  {stride:'Running',rate:1,jumps:[1,2,1]},
  {stride:'LooseRun',rate:1.15,jumps:[3,1,2]},
  {stride:'BankedRun',rate:1.2,jumps:[2,3,4]}
 ];
 const leaps=['','Jump_Over_Obstacle_1_inplace','Jump_Over_Obstacle_2_inplace','Jump_Over_Obstacle','Run_and_Jump'];
 // The two staggered barriers must be passed on the left and then the right.
 function lane(d,run,route){
  const q=d-2,offset=Math.floor(run/3)*1.91;
  let wave;
  switch(run%3){
   case 0:wave=1.52*Math.sin(q*.87+offset);break;
   case 1:wave=1.36*Math.sin(q*.64+2+offset)+.33*Math.sin(q*1.77+offset);break;
   case 2:wave=1.49*Math.tanh(1.85*Math.sin(q*.73+4.2+offset));break;
  }
  if(route){
   // Each approach has its own fake-out. Ease it away at the narrow gates.
   const offset=(d-route.cut)/1.65;
   wave=wave*route.mirror*(1-.44*Math.exp(-offset*offset))+
    route.side*.85*Math.exp(-offset*offset)*Math.sin(offset*3.2);
   // Commit to a crossing before jumping. No mid-air steering on the vault.
   if(route.roof){
    const straight=route.takeoff+(route.landing-route.takeoff)*clamp((14.25-d)/8.25);
    wave+=(straight-wave)*smooth((16.8-d)/2.55)*smooth((d-4.5)/1.5);
   }
  }
  if(d<17)return wave;
  if(d<20)return wave+(1.38-wave)*smooth((d-17)/3);
  if(d<20.88)return 1.38;
  if(d<21.96)return 1.38-2.76*smooth((d-20.88)/1.08);
  if(d<23)return -1.38;
  return -1.38+(wave+1.38)*smooth((d-23)/2);
 }
 function pose(distance,run,route){
  const d=distance,x=lane(d,run,route);
  const style=styles[run%3];
  let y=0,clip=style.stride,phase=null,height=1.82;
  let vaultSpeed=0;
  // The roof runs from 12.1 to 9.9 m, with a 1.4 m top. Plant both
  // feet on it, then take the spinning vault over the 7.8 m hurdle.
  if(route?.roof&&d<=14.25&&d>=6){
   if(d>11.55){
    const t=(14.25-d)/2.7;
    clip=leaps[2];phase=.04+.74*t;
    const step=.8*(14.25-13.65)/2.55;
    y=step*(1-t)+1.4*t+3.38*t*(1-t);
    vaultSpeed=3.25;
   }else if(d>=10.4){
    y=1.4;vaultSpeed=2.9;
   }else{
    const t=(10.4-d)/4.4;
    clip=leaps[3];phase=.17+.55*t;
    y=1.4*(1-t)+4.88*t*(1-t);
    vaultSpeed=4.4;
   }
  }else if(d>8.9&&d<13.3){
   clip='Crawl_and_Look_Back';phase=(13.3-d)/4.4;height=.95;
  }else if(d>=13.3&&d<=20.1){
   y=.8*Math.min(clamp((d-13.65)/2.55),clamp((20.1-d)/2.55));
  }else{
   for(const [center,span,rise,index] of [[4.3,1.3,.57,0],[7.8,1.08,.77,1],[25.05,1.63,.53,2]]){
    const jump=style.jumps[index];
    const delta=d-center;
    if(Math.abs(delta)>span)continue;
    const arc=.5-delta/(2*span);
    // The original jump clips have different amounts of run-up and landing.
    // Place their take-off, apex and recovery at the actual obstacle.
    if(jump===3)phase=.09+arc*.60;
    else if(jump===4)phase=arc<.5?.12+arc*.52:.38+(arc-.5)*1.24;
    else phase=arc;
    clip=leaps[jump];
    y=rise*4*arc*(1-arc);
    break;
   }
   if(run%3===2&&d<3){
    clip='Sprint_and_Sudden_Stop';
    phase=clamp((3-d)/2.6)*.52;
   }
  }
  const slope=(lane(d+.12,run,route)-lane(d-.12,run,route))/.24;
  return {x,y,z:-d,clip,phase,height,yaw:-Math.atan(slope),slope,vaultSpeed,rate:style.rate};
 }
 // Use all three styles before repeating. A new game also changes the
 // starting style, even if the player presses Play again immediately.
 let previous=-1;
 function create(T,player,random=Math.random){
  const body=player.body,target={bounds:new T.Box3()},size=new T.Vector3(),center=new T.Vector3();
  let origin,stops,attempt,d,age,state,distance,rate,route,order,pace;
  const crossings=[];
  function pickRoute(first=false){
   if(first)order=random()<.5?1:2;
   const style=first?(previous<0?Math.floor(random()*3):(previous+1+Math.floor(random()*2))%3):(attempt+order)%3;
   previous=style;
   attempt=style+3*Math.floor(random()*256);
   // Mix both crossings in each set of three approaches, including retries.
   if(!crossings.length)crossings.push(true,false,random()<.35);
   const roof=crossings.splice(Math.floor(random()*crossings.length),1)[0];
   route={roof,cut:random()<.5?26+random()*3:5+random()*10,
    side:random()<.5?-1:1,mirror:random()<.5?-1:1,
    takeoff:random()*2.3-1.15,landing:random()*2.3-1.15,
    beat:random()*Math.PI*2,tempo:.76+random()*.65};
   // A fast vault can save several seconds over crawling. Budget the
   // open stretches for this route so each successive chase gets faster.
   let fixed=0,running=0;
   for(let z=.7;z<finish;z+=.25){
    const p=pose(z+.125,attempt,route);
    if(p.vaultSpeed||p.height<1)fixed+=.25/velocity(z,p,1);
    else running+=.25/velocity(z,p,1);
   }
   const duration=[14.9,12.65,10.7][stops]+(random()-.5)*.8;
   pace=running/(duration-fixed);
  }
  function velocity(z,p,speed){
   if(p.vaultSpeed)return p.vaultSpeed;
   const rhythm=1+.22*Math.sin(z*route.tempo+route.beat)+.09*Math.sin(2.1*z+route.beat);
   return (p.height<1?1.55+.13*stops:speed*rhythm)/Math.sqrt(1+.46*p.slope*p.slope);
  }
  function position(dt,runner={x:0,z:.5}){
   const p=pose(d,attempt,route);
   body.position.set(origin.x+p.x,origin.y+.02+p.y,origin.z+p.z);
   // Steer the last few metres towards the player, including a sidestep.
   const gap=d+runner.z;
   const homeIn=smooth((5-gap)/4);
   const openLane=1-Math.max(smooth((d-8.3)/1.2)*smooth((13.5-d)/1.2),
                             smooth((d-18.4)/1.4)*smooth((24.4-d)/1.4));
   body.position.x+=(origin.x+runner.x-body.position.x)*homeIn*openLane;
   const dx=origin.x+runner.x-body.position.x;
   distance=Math.hypot(dx,gap);
   body.rotation.y=p.yaw+(Math.atan2(dx,Math.max(.1,gap))-p.yaw)*homeIn;
   player.play(p.clip,p.phase===null?p.rate*rate:0,false,.09);
   if(p.phase!==null)player.seek(p.phase);
   player.tick(dt);
   // The sideways vault tucks the feet and spreads the limbs. Keep the
   // target over the moving torso instead of the air below the runner.
   const tuck=p.clip===leaps[3]?smooth((p.phase-.24)/.14)*smooth((.59-p.phase)/.14):0;
   const landing=p.clip===leaps[3]?smooth((p.phase-.47)/.18):0;
   size.set(.84+.64*tuck,p.height-.87*tuck-.8*landing,p.height<1?1.42:.7);
   center.copy(body.position);center.y+=size.y/2+.68*tuck-.08*landing;
   target.bounds.setFromCenterAndSize(center,size);
  }
  function lineUp(automatic=false){
   state=automatic?'countdown':'waiting';age=0;rate=.92+stops*.11;d=finish;target.broken=false;
   body.visible=true;body.scale.setScalar(1);player.fade?.(1);position(0);player.play('Idle',1,false,0);player.tick(0);
  }
  function update(dt,moving,runner={x:0,z:.5}){
   age+=dt;
   if(state==='down'&&age>1.57)player.fade?.(1-smooth((age-1.57)/.38));
   if(state==='countdown')body.scale.setScalar(.12+.88*smooth(age/.36));
   if(state==='waiting'||state==='countdown'){
    if(!moving&&(state==='waiting'||age<1.5)){player.tick(dt);return;}
    body.scale.setScalar(1);state='running';
   }
   if(state==='running'){
    const p=pose(d,attempt,route);
    d-=dt*velocity(d,p,pace);
    position(dt,runner);
    if(distance<=1.2||d+runner.z<=.4){
     target.broken=true;state='reached';age=0;player.play('Clap');
     return {message:'He reached you! Try that run again.'};
    }
   }else{
    // Return to the surface if struck in mid-jump.
    if(state==='down'||state==='won'){
     const roof=route.roof&&d>=9.9&&d<=12.1;
     const steps=d>13.65&&d<20.1?.8*Math.min(1,(d-13.65)/2.55,(20.1-d)/2.55):0;
     const level=roof?1.4:steps;
     body.position.y=Math.max(origin.y+.02+level,body.position.y-9.81*age*dt);
    }
    player.tick(dt);
    if(state!=='won'&&age>=1.96){
     const automatic=state==='down';
     pickRoute();lineUp(automatic);if(automatic)body.scale.setScalar(.12);
     return {restart:true,message:automatic?'Get ready for run '+(stops+1)+'!':'Move or charge to try again.'};
    }
   }
  }
  return {
   count:3,targets:[target],update,
   reset(at){origin=at;stops=0;crossings.length=0;pickRoute(true);lineUp();},
   miss(){},
   hit(){
    stops++;age=0;target.broken=true;state=stops===3?'won':'down';
    player.play('falling_down',1.45,true,.08);
    return stops===3?'Three stops! You won the chase.':'Stopped! Back to the line for run '+(stops+1)+'.';
   },
   get complete(){return state==='won'&&age>1.65;},
   get state(){return state;},
   get ready(){return !target.broken;},
   get hint(){
    if(state==='waiting')return 'Move or charge to start. Stop him before he reaches you.';
    if(state==='countdown')return 'Next run in '+Math.ceil(1.5-age)+'…';
    if(state==='won')return 'Three stops · Chase complete';
    if(state!=='running')return 'Returning to the starting line…';
    return 'Mummy approaching · '+distance.toFixed(1)+' m away';
   }
  };
 }
 return {create,pose,finish};
});
