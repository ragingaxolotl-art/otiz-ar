/* Valley guides and discovery requirements shared by the walking and game UIs. */
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ValleyGuides=api;
})(globalThis,function(root){
 'use strict';
 const rangerConfig=root.RangerConfig||(typeof require==='function'&&require('./ranger-config.js'));
 const say=rangerConfig.choose;
 const figures=[
  ['shawabti-nedjem','Nedjem'],['shawabti-ramose','Ramose'],['shawabti-psamtik','Psamtik'],
  ['shawabti-horudja','Horudja'],['shawabti-nesi-qa-shu','Nesi-qa-Shu'],
  ['shabti-nemes-ai','Nemes headcloth'],['shabti-khepresh-ai','Blue crown']
 ];
 const shieldId=has=>['shield-ai','shield-2-ai'].find(has);
 const guardians=[['guardian-statue-ai','Nemes'],['guardian-khat-ai','Khat']];
 // The same discoveries unlock both editions. Only the guide-free signs
 // name the finds, even if a ranger's model fails to load.
 function missing(id,has,revealed,clues=true){
  if(id==='entrance'||id==='chariot')return [];
  if(id==='senet')return has('senet')?[]:[clues?
   say(id,'board'):'Senet board · Annexe'];
  const needs=[];
  if(!revealed)needs.push(clues?say(id,'sleeper'):
   'Mummy · open the innermost coffin outside');
  if(!has('throwing-sticks-ai'))needs.push(clues?say(id,'crescents'):
   'Throwing sticks · Antechamber');
  if(id==='left'){
   const left=figures.filter(([key])=>!has(key));
   if(left.length)needs.push(clues?
    say(id,'helpers',{found:7-left.length}):
    'Treasury figures · '+(7-left.length)+'/7 found. Still missing '+left.map(f=>f[1]).join(', ')+'.');
  }else if(id==='right'){
   if(!has('anubis-replica'))needs.push(clues?say(id,'guard'):'Anubis shrine · Treasury');
   if(!shieldId(has))needs.push(clues?say(id,'block'):'Either ceremonial shield · Annexe');
   const absent=guardians.filter(([key])=>!has(key));
   if(absent.length)needs.push(clues?
    say(id,'doorway',{found:guardians.length-absent.length}):
    'Doorway guardians · Antechamber · '+(guardians.length-absent.length)+'/2 found. Still missing '+absent.map(([,name])=>name).join(' and ')+'.');
  }
  return needs;
 }
 function lines(id,needs){
  if(id==='entrance')return [
   {gesture:'Call_Gesture',text:say(id,'hello')},
   {gesture:'Agree',slot:'celebrate',text:say(id,'return')}
  ];
  if(needs.length){
   const intro=say(id,'intro');
   const hint=needs.length===1?{text:needs[0]}:{text:say(id,'hint'),list:needs.map(c=>c.replace(/\s*\n\s*/g,' ')).join('\n')};
   return [{gesture:'Missing',text:intro},{gesture:id==='left'?'Confused_Scratch':'Welcome',...hint}];
  }
  if(id==='chariot')return [];
  return [{gesture:'Ready',text:say(id,'ready')}];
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
 // The notebook already owns the meshes. Share their geometry and textures
 // and keep each find on the same side regardless of collection order.
 function showGuardians(T,mounts,camera,has,getSource){
  for(const [i,mount] of mounts.entries()){
   mount.visible=mount.position.distanceToSquared(camera.position)<32*32;
   if(!mount.visible||mount.children.length)continue;
   const [id,name]=guardians[i];
   const source=has(id)&&getSource(id);
   if(!source)continue;
   const statue=practiceCopy(T,source,2.2);
   statue.name=name+' doorway guardian';
   // The valley has open sky instead of the chamber's reflective lighting.
   // Let the gold catch diffuse light without changing the book's materials.
   statue.traverse(o=>{
    if(!o.isMesh)return;
    const finish=material=>{
     const copy=material.clone();
     if(copy.isMeshStandardMaterial)copy.metalness=Math.min(copy.metalness,.58);
     return copy;
    };
    o.material=Array.isArray(o.material)?o.material.map(finish):finish(o.material);
   });
   mount.add(statue);
  }
 }
 function create(options,range,course,{crowd,challenge,dispose}){
  const {T,scene,courseScene,valley,camera,loader,height,isUnlocked:has,mummyRevealed,
   message,dialogue,onMummyMenu,onSenet,getSource,canTalk,workshop,parts,guardianMounts=[]}=options;
  function site(id,model,name,place,x,z,y=height(x,z)){
   const home=new T.Vector3(x,y,z);
   return {id,model,name,place,home,
    box:new T.Box3(new T.Vector3(x-.57,y-.1,z-.48),new T.Vector3(x+.57,y+1.98,z+.48))};
  }
  const clues=options.guides!==false;
  const guides=!!root.GuideMotion&&clues;
  const left=site('left','range','Range guide','Left · Throwing range',-25,-50,Math.max(height(-25,-50),height(-28,-52)+.073));
  const right=site('right','run','Running guide','Right · Obstacle course',35.2,-39.6);
  const senet=site('senet','senet','Table keeper',clues?'Games table':'Senet table',10.5,-57.25);
  const entrance=site('entrance','range','Tomb guide','Tomb entrance',3.94,-19.4);
  const chariot=site('chariot','course','Course ranger',clues?'Riding course':'Chariot workshop',19.65,-58.45,height(19.65,-58.45)+.07);
  const sites=guides?[entrance,left,senet,chariot,right]:[left,senet,chariot,right];
  const ray=new T.Raycaster(),middle=new T.Vector2();
  const distance=s=>Math.hypot(camera.position.x-s.home.x,camera.position.z-s.home.z,camera.position.y-s.home.y-1.55);
  const requirements=s=>missing(s.id,has,mummyRevealed(),clues);
  const available=s=>!!s.actor||!guides||s.failed;
  const reach=3.9;
  let speaking=null,near=null,busy=false,pool=null,welcomed=false,welcomeTime=0;
  const welcome=document.createElement('aside');
  welcome.id='guide-welcome';welcome.setAttribute('role','status');welcome.hidden=true;
  if(guides)document.body.append(welcome);
  const prompt=document.createElement('button');
  prompt.id='talk-guide';prompt.hidden=true;document.body.append(prompt);
  prompt.onclick=()=>{if(near)talk(near);};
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
     if(!available(site)||!canTalk()||distance(site)>reach){dispose(model);return;}
     pool=crowd(T,model,chase);
     (chase?courseScene:scene).add(pool.host.body);
    }
    if(!available(site)||!canTalk()||distance(site)>reach||requirements(site).length)return;
    let target=null;
    if(game==='figures')target=figureGame(T,scene,getSource);
    if(game==='chase')target=root.MummyChase.create(T,pool,Math.random,practiceCopy(T,getSource(shieldId(has)),1.62));
    if(game==='crowd'){
     const data=new FormData(settings.querySelector('form'));
     target=challenge(T,pool,{number:Number(data.get('size')),obstacles:data.get('cover')==='cover',stationary:data.get('motion')==='stay'});
    }
    await session.start({hosted:true,target});
   }catch(err){console.warn('Valley game failed to start',err);message('The game could not load. Try again here in a moment.');}
   finally{
    busy=false;
    if(!session.active&&pool){pool.release();pool=null;}
   }
  }
  function choices(s,needs){
   const label=key=>say(s.id,key);
   if(s===entrance)return [{label:label('go')}];
   if(s===chariot)return [];
   if(needs.length)return [{label:label('keep')}];
   if(s===senet)return [1,2].map(n=>({label:label(n===1?'solo':'pair'),action:()=>onSenet(n)}));
   const games=s===left?['figures','pots','settings']:['pots','chase'];
   return games.map(game=>({label:label(game),action:()=>play(s,game)}));
  }
  function talk(s){
   if(!s||!s.wanted||!available(s)||speaking||busy||!canTalk()||distance(s)>reach||document.querySelector('dialog[open]'))return;
   const actor=s.actor,needs=requirements(s);
   let replies=choices(s,needs),speech=lines(s.id,needs);
   if(s===chariot){
    const w=workshop();
    const info=root.CourseRanger.conversation({parts,has,fitted:w?.fitted||[],ready:w?.rideReady,clues});
    speech=info.lines;
    replies=info.choices.map(({label,id})=>({label,action:()=>{
     if(id==='drive'||id==='play'||id==='race'){
      if(!workshop()?.mount(id))message('Wait for the horse to return to the workshop.');
     }
    }}));
   }
   if(!clues){
    speech=[{text:needs.length?'Record these finds in your Pixel book before playing.':s===chariot?speech.at(-1).text:'Choose a game to play here.',list:needs.join('\n')}];
   }
   welcomeTime=0;welcome.hidden=true;speaking=s;
   const angle=Math.atan2(camera.position.x-s.home.x,camera.position.z-s.home.z);
   dialogue.open({name:actor?s.name:s.place,place:actor?s.place:'Outdoor games',body:actor?.body,angle,turnTime:actor?.face(angle),
    lines:rangerConfig.pages(speech),choices:replies,gesture:(key,slot)=>actor?.gesture(key,slot),
    end(){speaking=null;actor?.idle();}});
  }
  function unload(s){
   if(s.marker){
    s.marker.removeFromParent();
    s.marker.material.map.dispose();s.marker.material.dispose();
    s.marker=null;
   }
   if(!s.actor)return;
   s.actor.release();dispose(s.modelData);s.modelData=s.actor=null;
  }
  function gameSign(s){
   const canvas=document.createElement('canvas');
   canvas.width=512;canvas.height=108;
   const c=canvas.getContext('2d');
   c.fillStyle='#153732';c.fillRect(0,0,512,108);
   c.strokeStyle='#deb967';c.lineWidth=4;c.strokeRect(5,5,502,98);
   c.textAlign='center';c.fillStyle='#ffecbf';c.font='bold 38px Georgia';
   c.fillText(s.place.replace(/^(Left|Right) · /,''),256,53,470);
   c.fillStyle='#ebc173';c.font='bold 21px system-ui';c.fillText('GAME OPTIONS',256,86);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const sign=new T.Sprite(new T.SpriteMaterial({map}));
   sign.name='Game sign · '+s.id;sign.position.copy(s.home);sign.position.y+=1.36;
   sign.scale.set(1.86,.394,1);valley.add(sign);s.marker=sign;
  }
  async function load(s){
   s.pending=true;
   try{
    const url=s===chariot?'assets/egypt/games/course-ranger.glb?v=walk-1':'assets/egypt/games/valley-'+s.model+'.glb?v=guides-1';
    await rangerConfig.ready;
    const model=await loader.loadAsync(url);T.Cache?.remove(url);
    if(!s.wanted){dispose(model);return;}
    const body=model.scene;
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
    s.modelData=model;
    s.actor=root.GuideMotion.create(T,model,s.id);
    valley.add(body);s.actor.update(0,camera);
   }catch(error){
    if(s.modelData)dispose(s.modelData);
    s.modelData=s.actor=null;s.failed=true;
    console.warn('Using the local game menu without the guide',error);
   }finally{s.pending=false;}
  }
  function update(dt,{outside,paused}){
   const playing=range.active||course.active;
   if(outside&&!range.active)showGuardians(T,guardianMounts,camera,has,getSource);
   if(!playing&&!busy&&pool){pool.release();pool=null;}
   if(!outside)welcomeTime=0;
   near=null;
   for(const s of sites){
    const d=distance(s);
    s.wanted=outside&&!playing&&d<(s.wanted?12:9.8);
    if(!s.wanted){
     if(s!==speaking)unload(s);
     continue;
    }
    if(!available(s)){
     if(!s.pending)load(s);
     continue;
    }
    if(s===entrance&&!s.actor)continue;
    if(!s.actor&&!s.marker)gameSign(s);
    if(s===entrance&&!welcomed&&!paused&&canTalk()&&d<9){
     const title=document.createElement('strong');title.textContent=say('entrance','title');
     welcome.replaceChildren(title,say('entrance','directions'));
     welcomed=true;welcomeTime=6.4;s.actor.welcome();
    }
    if(s.actor&&(!paused||speaking===s))s.actor.update(dt,camera,speaking===s);
    if(d<=reach&&(!near||d<distance(near)))near=s;
   }
   const free=canTalk()&&!busy&&!speaking&&!paused;
   if(free)welcomeTime=Math.max(0,welcomeTime-dt);
   welcome.hidden=!(free&&welcomeTime>0&&entrance.actor&&entrance.wanted&&near!==entrance);
   prompt.hidden=!near||!free;
   if(near&&!prompt.hidden){
    const text=near.actor?'Talk to '+near.name.toLowerCase():near.place+' · Options';
    if(prompt.textContent!==text)prompt.textContent=text;
   }
  }
  function target(point){
   if(!canTalk()||busy||speaking)return null;
   ray.setFromCamera(point||middle,camera);
   for(const s of sites)if(s.wanted&&s.actor&&distance(s)<=reach&&ray.ray.intersectsBox(s.box))
    return {verb:'Talk',label:'Talk to '+s.name.toLowerCase(),action:()=>talk(s)};
   // Match the keyboard/controller aim area of a standing host. Pointer
   // clicks can also reach either end of the wider game sign.
   for(const s of sites)if(s.marker&&distance(s)<=reach&&
    (ray.ray.intersectsBox(s.box)||ray.intersectObject(s.marker).length))
    return {verb:'Choose',label:s.place,action:()=>talk(s)};
   return null;
  }
  return {update,target};
 }
 return {create,figures,figureGame,practiceCopy,missing,lines};
});
