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
 function practiceCopy(T,source,height,shield=false){
  const group=new T.Group(),model=source.clone(true);
  model.visible=true;model.traverse(o=>o.layers.set(0));
  model.position.set(0,0,0);model.quaternion.identity();group.add(model);
  const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3());
  // Collected shields are nested inside a rotated Annexe display.
  // Stand the copy upright before scaling so thickness never becomes height.
  if(shield&&size.z>size.y){
   model.rotation.x=-Math.PI/2;
   box.setFromObject(model).getSize(size);
  }
  if(!(size.y>0))throw Error('Practice model has no height');
  const scale=height/size.y,center=box.getCenter(new T.Vector3());
  model.scale.multiplyScalar(scale);
  model.position.set(-center.x,-box.min.y,-center.z).multiplyScalar(scale);
  return group;
 }
 // Broad outer walls and lower inner ledges keep the seven silhouettes apart.
 // Each row gives the centre X, depth, height and width in metres.
 const ledges=[
  [-8.05,-8.55,2.42,3.18],[8.05,-8.55,2.42,3.18],
  [-5.88,-12.12,1.24,3.06],[5.88,-12.12,1.24,3.06],
  [-3.05,-15.25,1.67,2.86],[3.05,-15.25,1.67,2.86],
  [0,-18.2,2.22,3.36]
 ];
 // One draw call for all the stone courses, caps and painted bands. Use the
 // same ledge footprints for collision, steering and target placement.
 function rangeWalls(T,parent){
  const pieces=[],pose=new T.Object3D(),walls=[];
  function block(x,y,z,w,h,d,color,angle=0){
   pose.position.set(x,y,z);pose.rotation.z=angle;pose.scale.set(w,h,d);pose.updateMatrix();
   pieces.push([pose.matrix.clone(),new T.Color(color)]);
  }
  for(const [x,z,h,w] of ledges){
   const d=1.06,rows=Math.round((h-.3)/.38),rh=(h-.34)/rows;
   const local=new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2));
   walls.push({x,z,w,d,local,box:new T.Box3()});
   block(x,.075,z,w,.15,d,0xb68b57);
   for(let r=0;r<rows;r++){
    const n=3+r%2,span=(w-.17)/n;
    for(let i=0;i<n;i++)block(x+span*(i-(n-1)/2),.15+rh*(r+.5),z,span-.013,rh-.012,d-.16,
     [0xe0bc83,0xcba368,0xdbb079,0xd3a36e][(r+i*3)%4]);
   }
   block(x,h-.205,z,w-.045,.155,d-.04,0x166c71);
   block(x,h-.285,z,w-.04,.024,d-.024,0xf3bd56);
   block(x,h-.068,z,w,.136,d,0xf2cf89);
   for(let j=-3;j<=3;j++)block(x+j*.39,h-.202,z+d/2-.018,.075,.075,.024,0xffcc59,Math.PI/4);
  }
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.91}),pieces.length);
  mesh.name='Painted sandstone walls';
  pieces.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
  parent.add(mesh);
  const physics=root.PotGameCore||(typeof require==='function'&&require('./pot-game-core.js'));
  return {
   place(origin){for(const wall of walls)wall.box.copy(wall.local).translate(origin);},
   clearance(x,z){
    let dist=Infinity;
    for(const w of walls){
     const dx=Math.max(0,Math.abs(x-w.x)-w.w/2),dz=Math.max(0,Math.abs(z-w.z)-w.d/2);
     dist=Math.min(dist,dx*dx+dz*dz);
    }
    return dist;
   },
   barrier(a,b){
    let t=Infinity;
    for(const w of walls){
     const hit=physics.segmentBox(a,b,w.box,.08);
     if(hit!==null)t=Math.min(t,hit);
    }
    return t===Infinity?null:{t,point:{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}};
   },
   dispose(){mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}
  };
 }
 function figureGame(T,scene,getSource){
  const stage=new T.Group(),targets=[];
  stage.name='Seven Treasury targets';
  for(const [i,[id,name]] of figures.entries()){
   const copy=practiceCopy(T,getSource(id),1.36);
   const [x,z,h]=ledges[i],home=new T.Vector3(x,h+.012,z);
   copy.name=name;stage.add(copy);
   targets.push({copy,name,home,bounds:new T.Box3(),figure:true});
  }
  const walls=rangeWalls(T,stage);
  let hits=0;
  return {title:'Seven shabtis',instruction:'Knock all seven shabtis off their ledges. Aim above the taller walls at the sides.',
   targets,count:targets.length,get ready(){return hits<targets.length;},get hits(){return hits;},
   barrier:walls.barrier,clearance:walls.clearance,
   get complete(){return hits===targets.length&&targets.every(t=>t.age>=.6);},
   reset(origin){
    scene.add(stage);stage.position.copy(origin);walls.place(origin);hits=0;
    for(const t of targets){
     const {copy,home}=t;
     t.age=0;t.broken=false;copy.visible=true;copy.position.copy(home);
     copy.rotation.set(0,Math.atan2(-home.x,-home.z),0,'YXZ');
     copy.updateWorldMatrix(true,true);
     t.bounds.setFromObject(copy).expandByScalar(.04);
    }
   },
   update(dt){
    for(const t of targets)if(t.broken&&t.age<.6){
     t.age+=dt;
     const p=Math.min(1,t.age/.6);
     // The stick tips the figure backwards, past the cap, then gravity takes over.
     t.copy.rotation.x=-Math.PI*.58*p;
     t.copy.position.z=t.home.z-1.25*p;
     t.copy.position.y=t.home.y+.18*Math.sin(Math.PI*p)-4.905*Math.max(0,t.age-.24)**2;
     if(p===1)t.copy.visible=false;
    }
   },
   hit(t){
    if(t.broken)return;
    t.broken=true;hits++;
    return hits===7?'All seven shabtis down!':t.name+' down! '+(7-hits)+' left.';
   },
   miss(){},exit(){stage.removeFromParent();walls.dispose();}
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
  const left=site('left','range','Range guide','Left · Throwing range',-25,-50,range.floorY??height(-25,-50));
  const right=site('right','run','Running guide','Right · Obstacle course',35.2,-39.6);
  const senet=site('senet','senet','Table keeper',clues?'Games table':'Senet table',10.5,-57.25);
  const entrance=site('entrance','range','Tomb guide','Tomb entrance',3.94,-19.4);
  const chariot=site('chariot','course','Course ranger',clues?'Riding course':'Chariot workshop',19.65,-58.45,height(17.8,-57.4)+.072);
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
    <p>Knock down every mummy and all seven shabtis on the walls. ${guides?'Watch for ducks, dives and catches.':'Watch for spin jumps.'} Throw when a shield turns away.</p>
    <label>Movement <select name="motion"><option value="walk">Wander</option><option value="stay">Stay in place</option></select></label>
    <label>Mummies <select name="size"><option value="0">Random (8–10)</option>${[8,9,10].map(n=>'<option>'+n+'</option>').join('')}</select></label>
    <button value="play"><strong>Start throwing</strong></button><button value="cancel">Maybe later</button></form>`;
  document.body.append(settings);
  settings.addEventListener('close',()=>{
   onMummyMenu(false);
   if(settings.returnValue==='play')play(left,'crowd');
  });
  async function play(site,game){
   if(busy||range.active||course.active||requirements(site).length||!canTalk())return;
   if(game==='settings'){
    if(guides)settings.querySelector('h2 + p').textContent=
     'Hit every mummy and all seven shabtis. Mummies can throw a caught stick back! '+
     (shieldId(has)?'Dodge with A or D, or hold B or the right mouse button to block.':'Dodge with A or D. Find a shield in the tomb to block.');
    settings.returnValue='cancel';onMummyMenu(true);settings.showModal();return;
   }
   busy=true;
   const chase=site===right,session=chase?course:range;
   let reactions;
   try{
    if(!session.ready){message('Getting the throwing sticks ready…');await options.prepareGames();}
    if(game==='crowd'||game==='chase'){
     message('Waking the mummies…');
     const file=chase?'tiny-mummy.glb?v=run-5':'orange-mummy.glb?v=3';
     const model=await loader.loadAsync('assets/egypt/games/'+file);
     if(guides&&game==='crowd'){
      try{
       const module=await import('./mummy-reactions.mjs?v=2-fx1');
       reactions=await module.prepare(T,loader,model);
      }catch(error){
       console.warn('Extra mummy animations unavailable. Using regular crowd.',error);
      }
     }
     if(!available(site)||!canTalk()||distance(site)>reach){dispose(model);return;}
     pool=crowd(T,model,chase);
     (chase?courseScene:scene).add(pool.host.body);
    }
    if(!available(site)||!canTalk()||distance(site)>reach||requirements(site).length)return;
    let target=null;
    if(game==='figures')target=figureGame(T,scene,getSource);
    if(game==='chase')target=root.MummyChase.create(T,pool,Math.random,practiceCopy(T,getSource(shieldId(has)),1.12,true));
    if(game==='crowd'){
     const data=new FormData(settings.querySelector('form'));
     // A borrowed crowd shield never counts as a player's discovery.
     const shield=has('shield-ai')&&getSource('shield-ai')||
      (await (options.practiceLoader||loader).loadAsync('assets/egypt/models/shield-ai.glb')).scene;
     if(!available(site)||!canTalk()||distance(site)>reach||requirements(site).length)return;
     const shieldTemplate=practiceCopy(T,shield,1.28,true);
     const found=reactions&&shieldId(has);
     const owned=found&&getSource(found);
     const playerShield=owned?practiceCopy(T,owned,.82,true):null;
     const stage=figureGame(T,scene,getSource);
     target=challenge(T,pool,{number:Number(data.get('size')),stage,shieldTemplate,playerShield,reactions,stationary:data.get('motion')==='stay'});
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
    const model=options.loadGuide?await options.loadGuide(url):await loader.loadAsync(url);
    if(!options.loadGuide)T.Cache?.remove(url);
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
    const shadow=new T.Mesh(new T.CircleGeometry(.4,20),new T.MeshBasicMaterial({color:0x553419,opacity:.24,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=.003;shadow.scale.y=.67;body.add(shadow);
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
     if(s!==speaking){
      unload(s);
      // A missing actor leaves a working sign until the player walks
      // away. Retry once on a new visit, never once per frame.
      s.failed=false;
     }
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
