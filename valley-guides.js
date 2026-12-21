/* Valley guides and discovery requirements shared by the walking and game UIs. */
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ValleyGuides=api;
})(globalThis,function(root){
 'use strict';
 const figures=[
  ['shawabti-nedjem','Nedjem'],['shawabti-ramose','Ramose'],['shawabti-psamtik','Psamtik'],
  ['shawabti-horudja','Horudja'],['shawabti-nesi-qa-shu','Nesi-qa-Shu'],
  ['shabti-nemes-ai','Nemes headcloth'],['shabti-khepresh-ai','Blue crown']
 ];
 const shieldId=has=>['shield-ai','shield-2-ai'].find(has);
 function missing(id,has,revealed){
  if(id==='entrance')return [];
  if(id==='senet')return has('senet')?[]:['Senet board · Annexe'];
  const needs=[];
  if(!revealed)needs.push('Mummy · open the innermost coffin outside');
  if(!has('throwing-sticks-ai'))needs.push('Throwing sticks · Antechamber');
  if(id==='left'){
   const left=figures.filter(([key])=>!has(key));
   if(left.length)needs.push('Treasury figures · '+(7-left.length)+'/7 found. Still missing '+left.map(f=>f[1]).join(', ')+'.');
  }else if(id==='right'){
   if(!has('anubis-replica'))needs.push('Anubis shrine · Treasury');
   if(!shieldId(has))needs.push('Either ceremonial shield · Annexe');
  }
  return needs;
 }
 function lines(id,needs){
  const list=needs.join('\n');
  if(id==='entrance')return [
   {gesture:'Call_Gesture',text:'Over here! The steps lead into Tutankhamun’s tomb. Want to come inside?'},
   {gesture:'Agree',text:'Look for the curved throwing sticks in the first chamber. Save your finds in the Pixel book and bring them back to the guides outside.'}
  ];
  if(needs.length){
   const wants=needs.map(need=>{
    if(need.startsWith('Mummy'))return 'a mummy';
    if(need.startsWith('Throwing'))return 'something to throw';
    if(need.startsWith('Treasury'))return need.includes('0/7')?'some targets to hit':'the rest of our seven targets';
    if(need.startsWith('Anubis'))return 'the power of Anubis';
    return 'something to block with';
   });
   const wish=id==='senet'?'If only we had a game to play on this table! Look for the Senet board in the Annexe.':
    'If only we had '+(wants.length===1?wants[0]:wants.slice(0,-1).join(', ')+' and '+wants.at(-1))+'!';
   return [{gesture:'Missing',text:wish},{gesture:id==='left'?'Confused_Scratch':'Welcome',
    text:id==='senet'?'Add the board to your Pixel book, then come back for a game.':
     'Here’s what we still need. Record your finds in the Pixel book.',list}];
  }
  return [{gesture:'Ready',text:id==='left'?'You found all seven shabtis! Try knocking over their giant practice copies, smash some pots or take on the mummies. What shall we play?':
   id==='right'?'Anubis has awakened the runners! Race the clock or stop the mummies. Hold a throw too long and they’ll raise their shields. They have to lower them to jump or crawl.':
   'You brought the Senet board! Bring five pieces home in as few throws as you can, or take turns with a friend. Who’s playing?'}];
 }
 // Copies keep the original mesh and textures. Never move the collected source.
 function practiceCopy(T,source,height){
  const group=new T.Group(),model=source.clone(true);
  model.visible=true;model.traverse(o=>o.layers.set(0));
  model.position.set(0,0,0);model.quaternion.identity();group.add(model);
  const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
  if(!(size.y>0))throw Error('Practice model has no height');
  const scale=height/size.y,center=box.getCenter(new T.Vector3());
  model.scale.multiplyScalar(scale);
  model.position.set(-center.x,-box.min.y,-center.z).multiplyScalar(scale);
  return group;
 }
 function figureGame(T,scene,getSource){
  const root=new T.Group(),targets=[];
  root.name='Seven Treasury targets';
  const spots=[[-2.75,-5.3],[2.7,-6.1],[.1,-8.8],[-3.6,-11.5],[3.55,-13.2],[-2,-16.4],[1.94,-18.6]];
  for(const [i,[id,name]] of figures.entries()){
   const copy=practiceCopy(T,getSource(id),1.72);
   copy.name=name;root.add(copy);
   copy.position.set(spots[i][0],.025,spots[i][1]);
   targets.push({copy,name,bounds:new T.Box3()});
  }
  let hits;
  return {title:'Seven shabtis',instruction:'Knock down all seven Treasury figures. Aim higher for the ones at the back.',
   targets,count:targets.length,get ready(){return hits<targets.length;},
   get complete(){return hits===targets.length&&targets.every(t=>t.age>=.6);},
   reset(origin){
    scene.add(root);root.position.copy(origin);hits=0;
    for(const t of targets){
     t.copy.rotation.x=0;t.age=0;t.broken=false;t.copy.position.y=.025;
     t.copy.updateWorldMatrix(true,true);
     t.bounds.setFromObject(t.copy).expandByScalar(.04);
    }
   },
   update(dt){
    for(const t of targets)if(t.broken&&t.age<.6){
     t.age+=dt;
     const p=Math.min(1,t.age/.6);
     t.copy.rotation.x=-Math.PI*.5*p*p;
     t.copy.position.y=.025+.18*Math.sin(p*p*Math.PI/2);
    }
   },
   hit(t){
    if(t.broken)return;
    t.broken=true;hits++;
    return hits===7?'All seven shabtis down!':t.name+' down! '+(7-hits)+' left.';
   },
   miss(){},exit(){root.removeFromParent();}
  };
 }
 function create(options,range,course,{crowd,challenge,dispose}){
  const {T,scene,courseScene,valley,camera,loader,height,isUnlocked:has,mummyRevealed,onVisit,
   message,dialogue,onMummyMenu,onSenet,enterTomb,getSource,canTalk}=options;
  function site(id,model,name,place,x,z,y=height(x,z)){
   const home=new T.Vector3(x,y,z),side=id==='entrance'?-1:1;
   return {id,model,name,place,home,meeting:{x,z:z+side*2.75},look:{x,z,y:y+1.19},retry:0,
    box:new T.Box3(new T.Vector3(x-.57,y-.1,z-.48),new T.Vector3(x+.57,y+1.98,z+.48))};
  }
  const left=site('left','range','Range guide','Left · Throwing range',-25,-50,Math.max(height(-25,-50),height(-28,-52)+.073));
  const right=site('right','run','Running guide','Right · Obstacle course',35.2,-39.6);
  const senet=site('senet','senet','Senet keeper','Senet table',10.5,-57.25);
  const entrance=site('entrance','range','Tomb guide','Tomb entrance',4.02,-17.65);
  const sites=[entrance,left,senet,right],ray=new T.Raycaster(),middle=new T.Vector2();
  const distance=s=>Math.hypot(camera.position.x-s.home.x,camera.position.z-s.home.z);
  const requirements=s=>missing(s.id,has,mummyRevealed());
  let speaking=null,near=null,request=null,busy=false,pool=null;
  const prompt=document.createElement('button');
  prompt.id='talk-guide';prompt.hidden=true;document.body.append(prompt);
  prompt.onclick=()=>{if(near)talk(near);};
  const panel=document.getElementById('outside-transport');
  const toggle=document.createElement('button');
  toggle.id='guides-toggle';toggle.setAttribute('aria-controls','outside-activities course-outside-activities');
  function expand(open){
   toggle.setAttribute('aria-expanded',String(open));
   toggle.textContent=open?'Close guides ×':'Game guides ▾';
  }
  expand(false);toggle.onclick=()=>expand(toggle.getAttribute('aria-expanded')!=='true');
  panel.insertBefore(toggle,document.getElementById('outside-activities'));
  panel.addEventListener('click',e=>{if(e.target.closest('.outside-activities button'))expand(false);});
  const settings=document.createElement('dialog');
  settings.id='mummy-offer';settings.setAttribute('aria-label','Mummy crowd settings');
  settings.innerHTML=`<form method="dialog"><p class="mummy-kicker">Left range</p>
    <h2>Mummy crowd</h2>
    <label>Movement <select name="motion"><option value="walk">Wander</option><option value="stay">Stay in place</option></select></label>
    <label>Obstacles <select name="cover"><option value="clear">Clear range</option><option value="cover">Crates and walls</option></select></label>
    <label>Mummies <select name="size"><option value="0">Auto (4–10)</option>${[4,5,6,7,8,9,10].map(n=>'<option>'+n+'</option>').join('')}</select></label>
    <button value="play"><strong>Start throwing</strong></button><button value="cancel">Maybe later</button></form>`;
  document.body.append(settings);
  settings.addEventListener('close',()=>{
   onMummyMenu(false);
   if(settings.returnValue==='play')play(left,'crowd');
  });
  async function play(site,game){
   if(busy||range.active||course.active||requirements(site).length||!canTalk())return;
   if(game==='settings'){
    settings.returnValue='cancel';onMummyMenu(true);settings.showModal();return;
   }
   busy=true;
   const chase=site===right,session=chase?course:range;
   try{
    if(!session.ready){message('Getting the throwing sticks ready…');await options.prepareGames();}
    if(game==='crowd'||game==='chase'){
     message('Waking the mummies…');
     const file=chase?'tiny-mummy.glb?v=run-5':'orange-mummy.glb?v=3';
     const model=await loader.loadAsync('assets/egypt/games/'+file);
     if(!site.actor||!canTalk()||distance(site)>7){dispose(model);return;}
     pool=crowd(T,model,chase);
     (chase?courseScene:scene).add(pool.host.body);
    }
    if(!site.actor||!canTalk()||distance(site)>7||requirements(site).length)return;
    let target=null;
    if(game==='figures')target=figureGame(T,scene,getSource);
    if(game==='chase')target=root.MummyChase.create(T,pool,Math.random,practiceCopy(T,getSource(shieldId(has)),1.62));
    if(game==='crowd'){
     const data=new FormData(settings.querySelector('form'));
     target=challenge(T,pool,{number:Number(data.get('size')),obstacles:data.get('cover')==='cover',stationary:data.get('motion')==='stay'});
    }
    await session.start({hosted:true,target});
   }catch(err){console.warn('Valley game failed to start',err);message('The game could not load. Talk to the guide to retry.');}
   finally{
    busy=false;
    if(!session.active&&pool){pool.release();pool=null;}
   }
  }
  function choices(s,needs){
   if(s===entrance||needs.length)return [{label:'Enter the tomb',action:enterTomb}];
   if(s===senet)return [1,2].map(n=>({label:n===1?'One player · Solo practice':'Two players · Take turns',action:()=>onSenet(n)}));
   const games=s===left?[['figures','Seven shabtis'],['pots','Smash the pots'],['settings','Mummy crowd']]:
    [['pots','Pot speed run'],['chase','Stop the mummy']];
   return games.map(([game,label])=>({label,action:()=>play(s,game)}));
  }
  function motion(s,key,loop=false){
   const actor=s.actor,action=actor.actions[key]||actor.actions.Welcome;
   if(action===actor.current&&loop)return;
   action.reset().setEffectiveWeight(1).setEffectiveTimeScale(1);
   action.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);
   action.clampWhenFinished=!loop;
   if(actor.current&&action!==actor.current)action.crossFadeFrom(actor.current,.26,false);
   actor.current=action.play();
  }
  function talk(s){
   if(!s.actor||speaking||busy||!canTalk()||distance(s)>7||document.querySelector('dialog[open]'))return;
   expand(false);
   const needs=requirements(s);
   speaking=s;request=null;
   dialogue.open({name:s.name,place:s.place,body:s.actor.model.scene,angle:s===entrance?Math.PI:0,
    lines:lines(s.id,needs),choices:choices(s,needs),gesture:key=>motion(s,key),
    end(){speaking=null;motion(s,'Idle',true);}});
  }
  function visit(s){
   if(!canTalk()||busy)return;
   if(s.actor&&distance(s)<5){talk(s);return;}
   onVisit(s.meeting,s.look,'guide');request=s;
  }
  for(const [id,s,text] of [['outside-pot-game',left,'Left · Throwing range'],['course-outside-pot-game',right,'Right · Run & throw'],['outside-senet-table',senet,'Senet table']]){
   const b=document.getElementById(id);
   b.textContent=text;b.disabled=false;b.onclick=()=>visit(s);
  }
  function unload(s){
   if(!s.actor)return;
   const {model,mixer}=s.actor;
   mixer.stopAllAction();mixer.uncacheRoot(model.scene);
   dispose(model);s.actor=null;
  }
  async function load(s){
   s.pending=true;
   try{
    const url='assets/egypt/games/valley-'+s.model+'.glb?v=guides-1';
    const model=await loader.loadAsync(url);T.Cache?.remove(url);
    if(!s.wanted){dispose(model);return;}
    const body=model.scene,mixer=new T.AnimationMixer(body);
    body.name='Valley guide · '+s.id;body.position.copy(s.home);
    body.traverse(o=>{
     if(!o.isSkinnedMesh)return;
     o.frustumCulled=false;
     if(s===entrance){
      // Recolour just the shirt on the second copy using bind-pose heights.
      const attrs=o.geometry.attributes,colors=new Float32Array(attrs.position.count*3);
      for(let i=0;i<attrs.position.count;i++){
       const y=attrs.position.getY(i),x=Math.abs(attrs.position.getX(i));
       const shirt=y>.98&&y<1.47&&x<.37;
       colors.set(shirt?[.26,.79,1]:[1,1,1],3*i);
      }
      o.geometry.setAttribute('color',new T.BufferAttribute(colors,3));o.material.vertexColors=true;
     }
    });
    const shadow=new T.Mesh(new T.CircleGeometry(.4,20),new T.MeshBasicMaterial({color:0x553419,opacity:.24,transparent:true,depthWrite:false}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;shadow.scale.y=.67;body.add(shadow);
    s.actor={model,mixer,actions:Object.fromEntries(model.animations.map(c=>[c.name,mixer.clipAction(c)]))};
    valley.add(body);motion(s,s===entrance?'Call_Gesture':'Idle',s!==entrance);mixer.update(0);
   }catch(error){
    s.retry=performance.now()+8000;request=null;
    console.warn('Guide unavailable',error);message('The guide is still loading. Try again in a moment.');
   }finally{s.pending=false;}
  }
  function update(dt,{outside,paused}){
   const playing=range.active||course.active;
   if(!playing&&!busy&&pool){pool.release();pool=null;}
   near=null;
   for(const s of sites){
    const d=distance(s);
    s.wanted=outside&&!playing&&d<(s.wanted?13:10);
    if(!s.wanted){
     if(request===s)request=null;
     if(s!==speaking)unload(s);
     continue;
    }
    if(!s.actor){if(!s.pending&&performance.now()>=s.retry)load(s);continue;}
    const {model,mixer,current}=s.actor;
    model.scene.visible=true;
    if(s!==speaking)model.scene.rotation.y=Math.atan2(camera.position.x-s.home.x,camera.position.z-s.home.z);
    if(!paused||speaking===s){
     if(!current.isRunning())motion(s,'Idle',true);
     mixer.update(dt);
    }
    if(d<5&&(!near||d<distance(near)))near=s;
    if(request===s){request=null;talk(s);}
   }
   prompt.hidden=!near||!canTalk()||busy||!!speaking;
   if(near&&!prompt.hidden){
    const text=near===entrance?'Enter the tomb? · Talk to guide':'Talk to '+near.name.toLowerCase();
    if(prompt.textContent!==text)prompt.textContent=text;
   }
  }
  function target(point){
   if(!canTalk()||busy||speaking)return null;
   ray.setFromCamera(point||middle,camera);
   for(const s of sites)if(s.actor&&distance(s)<6&&ray.ray.intersectsBox(s.box))
    return {verb:'Talk',label:'Talk to '+s.name.toLowerCase(),action:()=>talk(s)};
   return null;
  }
  return {left,right,update,target,visitCourse:()=>visit(right),visitRange:()=>visit(left),visitSenet:()=>visit(senet)};
 }
 return {create,figures,figureGame,practiceCopy,missing,lines};
});
