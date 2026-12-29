PitSite.walk().then(()=>{
'use strict';
(() => {
  const $=id=>document.getElementById(id), view=$('view'), G=PitTwo;
  let renderer, T, scene, camera, hall, army;
  try{
    T=window.AFRAME.THREE;
    renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:false,powerPreference:'high-performance'});
    scene=new T.Scene();
    camera=new T.PerspectiveCamera(66,1,.055,230);
    hall=buildPitHall(T,scene);
    army=createPitArmy(T,scene,hall.noise,request);
  }catch(error){
    $('loading').textContent='Unable to open the hall. This walk needs WebGL 2.';
    console.error(error);return;
  }
  const player={}, keys=new Set(), stick=$('stick');
  let look=null,move=null,side=0,speed=0,last=0,pending=0,active=false;
  const held=k=>Number(keys.has(k));
  const forward=()=>held('KeyW')-held('KeyS')+held('ArrowUp')-held('ArrowDown')+speed;
  let sprint=null;
  // Sample changes at input time so a quick tap between rendered frames counts.
  function trackSprint(e){
    sprint=TombCore.forwardSprint(sprint,forward(),e.timeStamp);
  }
  const constrain=(v,n)=>Math.min(n,Math.max(-n,v));
  let collection;
  const modal=()=>collection?.busy?.()||$('map').open||$('about').open||reader.open||compare.open||study.open;
  const displays=buildPitDisplays(T,scene,hall,army,request);
  const reader=$('reader'),topics=PitDisplays.topics;
  const rankViews={kneeling:1,horse:2,rider:2,standing:3,general:4,plain:4,armored:4,draft:7,driver:8,middle:9};
  let current=0,chapter;
  const route=PitDisplays.route;
  route.forEach(i=>{
    const topic=topics[i];
    if(chapter?.label!==topic.section){
      chapter=document.createElement('optgroup');chapter.label=topic.section;
      $('exhibitList').append(chapter);
    }
    chapter.append(new Option(String(i+1).padStart(2,'0')+'   '+topic.zh+'  /  '+topic.en,i));
  });
  function readExhibit(i){
    stop();
    current=(i+topics.length)%topics.length;
    const topic=topics[current];
    $('exhibitList').value=current;
    $('sectionName').textContent=topic.section.toUpperCase()+'    '+String(current+1).padStart(2,'0')+'  /  '+topics.length;
    $('chinese').textContent=topic.zh;
    $('english').textContent=topic.en;
    $('cn').textContent=topic.cn;
    $('en').textContent=topic.text;
    $('research').href=topic.source;
    const art=$('structure');
    art.hidden=!['structure','map'].includes(topic.art);
    if(!art.hidden&&art.dataset.kind!==topic.art){
      art.dataset.kind=topic.art;
      art.setAttribute('aria-label',topic.zh+' / '+topic.en);
      if(topic.art==='structure')drawPitStructure(art,current);
      else{
        art.width=800;art.height=430;drawPitPlan(art.getContext('2d'),0,0,800,430);
      }
    }
    const study=current>=PitDisplays.studyStart;
    $('modelNote').hidden=topic.caseIndex==null||study;
    $('studyNote').hidden=!study;
    const links=$('caseLinks'),photos=[];
    links.replaceChildren();
    const museumKey=window.qinMuseumCases?.guide(links,current+1);
    for(const [key] of PitDisplays.models[topic.caseIndex]||[]){
      const link=document.createElement('a');
      link.href='china/pit-2/index.html#'+key;
      link.target='_blank';link.rel='noopener';
      link.textContent=(key===museumKey?'照片复原 / Photo study · ':'3D · ')+(key==='chariot'?'铜车马分解 / Explore the 13 parts':PitCaseModels.names[key])+' ↗';links.append(link);
      const find=PitDig.finds.find(f=>f.key===key);
      const floorExample={horse:'mixed-2-saddle-001',draft:'chariots-1-team-001',chariot:'chariots-1-chariot-001'}[key];
      if(floorExample){
        const visit=document.createElement('a');
        visit.href='#study-'+floorExample;
        visit.textContent='坑内 / '+(key==='chariot'?'Compare a wooden war cart':key==='horse'?'See the riding horse':'See a horse in its team')+' →';
        visit.onclick=e=>{e.preventDefault();reader.close();visitObject(floorExample);};
        links.append(visit);
      }else if(rankViews[key]||find){
        const place=document.createElement('a');
        place.href=(find?'#finds-':'#ranks-')+key;
        place.textContent='坑内 / '+(find?PitCaseModels.names[key].split(' / ')[1]:'Visit the ranks')+' →';
        place.onclick=e=>{
          e.preventDefault();reader.close();
          if(find)activateStation(find.station,true);
          else{army.group.visible=true;goToView(rankViews[key]);}
        };
        links.append(place);
      }
      for(const p of window.pitCaseAssets.references?.[key]?.photos||[]){
        photos.push({...p,src:p.image,path:p.image,name:PitCaseModels.names[key]+' · '+p.caption+' · '+p.creator});
      }
    }
    for(const key of topic.photos){
      const p=window.pitDisplayPhotos[key];
      if(!photos.some(entry=>entry.url===p.url))photos.push({...p,name:PitDisplays.captions[key]});
    }
    const strip=$('thumbnails');
    strip.replaceChildren();strip.hidden=photos.length<2;
    photos.forEach(({src,path,url,name,terms,license},j)=>{
      const button=document.createElement('button'),img=new Image();
      img.alt='';img.src=src;
      button.append(img);
      button.setAttribute('aria-label','图片 '+(j+1)+' / '+name);
      button.onclick=()=>{
        for(const b of strip.children)b.setAttribute('aria-pressed',String(b===button));
        $('caption').textContent=name;
        $('primary').alt=name;$('primary').src=path;
        $('original').href=url;
        $('terms').hidden=!terms;
        $('terms').textContent=license||'';
        if(terms)$('terms').href=terms;
      };
      strip.append(button);
      if(!j)button.onclick();
    });
    if(!reader.open)reader.showModal();
    reader.querySelector('.reading').scrollTop=0;
  }
  $('exhibits').onclick=()=>readExhibit(current);
  $('exhibitList').onchange=e=>readExhibit(Number(e.target.value));
  const browse=step=>readExhibit(route[(route.indexOf(current)+step+route.length)%route.length]);
  $('previous').onclick=()=>browse(-1);
  $('next').onclick=()=>browse(1);
  $('visit').onclick=()=>{reader.close();goToView(null,displays.destinations[current]());};
  function enterExhibition(view=G.galleryViews[0]){
    current=view.topic;
    goToView(null,view.point);
  }
  function enterView(){
    if(location.hash.startsWith('#study-')&&visitObject(location.hash.slice(7)))return;
    if(location.hash.startsWith('#soldier-')&&locate(location.hash.slice(9)))return;
    const match=/^#excavation(?:-(\d+))?$/.exec(location.hash);
    const close=PitDig.finds.find(f=>location.hash==='#finds-'+f.key);
    const walk=PitDig.finds.find(f=>location.hash==='#trench-'+f.key);
    const rank=Object.entries(rankViews).find(([key])=>location.hash==='#ranks-'+key);
    if(walk)walkBeside(walk);
    else if(close)activateStation(close.station,true);
    else if(rank||/^#ranks-[1234789]$/.test(location.hash)){
      army.group.visible=true;
      goToView(rank?rank[1]:Number(location.hash.slice(-1)));
    }else if(match){
      const n=Number(match[1]||1);
      activateStation(n>=1&&n<=stations.length?n-1:0);
    }else if(location.hash==='#displays'){
      if(innerWidth<innerHeight){
        current=G.galleryViews[0].topic;
        goToView(null,displays.destinations[current]());
      }else enterExhibition();
    }
    else if(/^#displays-[a-z]+$/.test(location.hash)){
      enterExhibition(G.galleryViews.find(v=>location.hash==='#displays-'+v.key));
    }
    else if(/^#displays-\d+$/.test(location.hash)){
      const id=Number(location.hash.slice(10))-1;
      if(topics[id]){current=id;goToView(null,displays.destinations[id]());}
      else enterExhibition();
    }
    else goToView(1);
  }
  window.addEventListener('hashchange',()=>{
    for(const d of document.querySelectorAll('dialog[open]'))d.close();
    enterView();
  });
  const stations=PitDig.sites,compare=$('compare');
  let dig,shot=null,station=0,panelWidth=0,atCase=false;
  const number=n=>String(n+1).padStart(2,'0');
  for(const s of stations)$('station').add(new Option(number(s.index)+'  '+s.en,s.index));
  function photoFov(fov,aspect){
    return Math.min(106,2*Math.atan(Math.tan(fov*Math.PI/360)*Math.max(1,1.29/aspect))*180/Math.PI);
  }
  function project(){
    camera.fov=shot?photoFov(shot.fov,camera.aspect):camera.aspect<1?79:66;
    if(panelWidth){
      const fit=2*Math.atan(panelWidth*.545/camera.aspect)*180/Math.PI;
      if(atCase)camera.fov=current>=PitDisplays.studyStart?49:47;
      camera.fov=Math.max(camera.fov,fit);
    }
    camera.updateProjectionMatrix();
  }
  function releasePanel(){
    if(!panelWidth)return;
    panelWidth=0;atCase=false;project();refreshMode();
  }
  function activateStation(n,close=false){
    stop();
    station=(n+stations.length)%stations.length;
    const s=stations[station],[x,y,z,u,v,w,fov]=close&&s.find?s.find.shot:s.shot;
    const yaw=Math.atan2(u-x,z-w),pitch=Math.atan2(v-y,Math.hypot(u-x,w-z));
    army.group.visible=false;
    // Standing coordinates remain on a reachable gallery. The study lens
    // may look over a cut from much closer than the public rail.
    const rail=PitDig.findRail(s,G);
    goToView(null,rail);
    shot={x,y,z,yaw,pitch,fov:station===0&&!close?33:fov,close};
    project();placeCamera();camera.updateMatrixWorld();
    $('tour').hidden=false;$('dig').setAttribute('aria-pressed','true');
    $('station').value=station;$('station').title=s.zh+' / '+s.en;
    $('hint').src=window.pitDigPhotos[s.photos[0]].path;
    $('where').textContent=s.isolated?'Unlocated detail':number(station)+' / '+stations.length+'  ·  '+s.zh;
    $('mode').textContent=s.isolated?'Location unknown':'Photo study · approximate';
    $('studyFind').hidden=!s.find&&!s.isolated;
    $('closeFind').hidden=$('walkFind').hidden=!s.find;
    if(s.find){
      $('closeFind').textContent=close?'← 全景 / Wider view':'＋ '+PitCaseModels.names[s.find.key];
      if(s.find.key!=='ruin')$('mode').textContent='示意 / Illustrative placement';
      else $('mode').textContent='照片定位 / Approximate photo match';
    }
    request();
  }
  function walkBeside(f){
    station=f.station;army.group.visible=false;
    goToView(null,['trench',...f.walk]);
  }
  $('walkFind').onclick=()=>walkBeside(stations[station].find);
  $('closeFind').onclick=()=>activateStation(station,!shot.close);
  for(const f of PitDig.finds){
    const b=document.createElement('button');
    b.textContent=PitCaseModels.names[f.key];
    b.onclick=()=>activateStation(f.station,true);
    $('closeList').append(b);
  }
  function leaveShot(){
    if(!shot)return;
    shot=null;project();$('tour').hidden=true;$('dig').setAttribute('aria-pressed','false');
    refreshMode();view.focus({preventScroll:true});request();
  }
  function renderStudy(){
    const s=stations[station];
    $('matchName').textContent=number(station)+'   '+s.zh+' / '+s.en;
    $('matchCN').textContent=s.cn;$('matchEN').textContent=s.note;
    $('matchStatus').textContent=s.isolated?'位置未定 / Location unknown':'位置为推测 / Approximate location';
    const key=s.isolated?'fallen':s.find?.key;
    $('findCase').hidden=!key;
    if(key){
      const c=PitPlacements.models[key][0];
      $('findCase').href='#displays-'+c;
      $('findCase').textContent='展柜 '+c+' / See the fragment photos ↗';
      $('findCase').onclick=e=>{e.preventDefault();compare.close();readExhibit(c-1);};
      if(s.find&&key!=='ruin')$('matchStatus').textContent='残片原位未定 / Illustrative placement';
    }
    const list=$('variants');list.replaceChildren();
    for(const key of s.photos){
      const photo=window.pitDigPhotos[key],b=document.createElement('button'),img=new Image();
      img.src=photo.path;img.alt='';b.append(img);list.append(b);
      b.setAttribute('aria-label','Photo '+list.children.length+' · '+photo.creator);
      b.onclick=()=>{
        $('digPhoto').src=photo.path;$('digPhoto').alt=decodeURIComponent(photo.url.split('File:')[1]).replaceAll('_',' ');
        $('matchCredit').textContent=photo.creator+' · '+photo.license;
        $('photoURL').href=photo.url;
        // Supplementary views may show the same subject from a different
        // camera, or comparable material with no confirmed position.
        const paired=stations.find(t=>t.photos[0]===key);
        const main=key===s.photos[0];
        $('angleCaption').textContent=main?'实景照片 / Site photograph':'参考照片 / Related photograph';
        const angle=$('alignAngle');
        angle.hidden=main||!paired;
        if(!angle.hidden){
          angle.textContent='切换视角 / Match view '+number(paired.index)+' →';
          angle.onclick=()=>{activateStation(paired.index);renderStudy();};
        }
        for(const e of list.children)e.setAttribute('aria-pressed',String(b===e));
      };
      if(key===s.photos[0])b.onclick();
    }
    list.hidden=s.photos.length===1;
    const [x,y,z,u,v,w,fov]=s.shot;
    const aspect=({pit0:2/3,pit1:1.5,'qin-16':1.5,aug25:3/4})[s.photos[0]]||4/3;
    // A second camera always recovers the reference view, even after a drag.
    const lens=new T.PerspectiveCamera(fov,aspect,.046,230);
    lens.position.set(x,y,z);lens.lookAt(u,v,w);
    const width=Math.min(view.width,view.height*aspect),height=width/aspect;
    const temp=document.createElement('canvas');
    temp.width=width;temp.height=height;
    const ratio=renderer.getPixelRatio();
    renderer.setViewport(0,0,width/ratio,height/ratio);
    renderer.render(s.isolated?dig.studio:scene,lens);
    temp.getContext('2d').drawImage(view,0,view.height-height,width,height,0,0,temp.width,temp.height);
    $('digModel').src=temp.toDataURL('image/jpeg',.94);$('digModel').alt=s.en+' · 3D study';
    renderer.setViewport(0,0,view.width/ratio,view.height/ratio);
    draw();
    $('observation').scrollTop=0;
  }
  $('station').onchange=e=>activateStation(Number(e.target.value));
  $('pair').onclick=()=>{stop();renderStudy();compare.showModal();};
  $('goBack').onclick=()=>compare.close();
  $('comparePrev').onclick=()=>{activateStation(station-1);renderStudy();};
  $('compareNext').onclick=()=>{activateStation(station+1);renderStudy();};
  $('backStop').onclick=()=>activateStation(station-1);
  $('nextStop').onclick=()=>activateStation(station+1);
  $('dig').onclick=()=>shot?leaveShot():activateStation(station);
  $('toRail').onclick=leaveShot;
  // Label positions are displaced from the subjects so that one cluster
  // (the horses and the fragments on both sides) can have four tap targets.
  const pins=[[75,54],[57,42],[59,56],[91,50],[79,2],[58,19],[29,13],
    [44,8],[106,5],[113,35],[14,22],[26,85],[3,66],[63,1]];
  let photoMap=false,exhibitMap=false;
  const panels=hall.sites.filter(s=>s.kind!=='kiosk'&&s.index!==null);
  function exhibitionPlan(ctx){
    ctx.lineCap='round';
    for(const {x,z,w,turn,index} of panels){
      ctx.save();ctx.translate(x,z);ctx.rotate(-turn);
      ctx.lineWidth=5.46;ctx.strokeStyle='#ffe2a5';
      const radius=Math.max(.7,w*.43-2.47);
      ctx.beginPath();ctx.moveTo(-radius,0);ctx.lineTo(radius,0);ctx.stroke();
      ctx.fillStyle='#32241e';ctx.font='bold 3.83px system-ui';
      // Orient numbers to the reader, including those on vertical walls.
      ctx.rotate(turn);
      ctx.fillText(number(index),0,.15);
      ctx.restore();
    }
    G.displays.forEach(({x,z},i)=>{
      ctx.beginPath();ctx.arc(x,z,3.61,0,Math.PI*2);
      ctx.fillStyle=PitDisplays.caseStart+i>=PitDisplays.studyStart?'#f8ac7c':'#8df1dc';ctx.fill();
      ctx.lineWidth=.43;ctx.strokeStyle='#182423';ctx.stroke();
      ctx.fillStyle='#13342b';ctx.font='bold 3.9px system-ui';
      ctx.fillText(number(PitDisplays.caseStart+i),x,z+.12);
    });
    for(const {wall,u} of G.portals){
      const {at,turn}=G.wallByName[wall];
      ctx.save();ctx.translate(...at(u));ctx.rotate(-turn);
      ctx.lineWidth=1.05;ctx.strokeStyle='#fff';ctx.beginPath();
      ctx.moveTo(-5.5,0);ctx.lineTo(5.5,0);ctx.stroke();ctx.restore();
    }
    ctx.lineCap='butt';
  }
  function map(canvas){
    const ctx=canvas.getContext('2d'), big=canvas.id==='large', s=canvas.width/150;
    ctx.setTransform(s,0,0,s,13*s,11*s);
    ctx.clearRect(-13,-11,150,120);
    function area([x,z,w,d],fill){ctx.fillStyle=fill;ctx.fillRect(x,z,w,d);}
    ctx.beginPath();
    for(const w of G.walls)ctx.lineTo(w.x,w.z);
    ctx.closePath();ctx.fillStyle='#474947';ctx.fill();
    ctx.strokeStyle='#a79a83';ctx.lineWidth=.47;ctx.stroke();
    for(const r of G.ramps)area(r,'#bb9566');
    for(const r of G.cuts)area(r,'#dfb985');
    const digPlan=big?photoMap:hall.museum.visible;
    if(digPlan){
      for(const r of PitDig.cuts)area(r,'#755a42');
      for(const r of PitDig.baulks)area(r,'#f5d195');
    }else for(const r of G.banks)area(r,'#765a3b');
    if(!digPlan&&army.group.visible&&!(big&&exhibitMap)){
      ctx.fillStyle='#4e3d2d';
      for(const p of army.items){
        if(p.role==='team'||p.role==='saddle')ctx.fillRect(p.x-.85,p.z-.23,1.7,.46);
        else if(p.role==='chariot')ctx.fillRect(p.x-.51,p.z-1.07,1.02,2.14);
        else ctx.fillRect(p.x-.3,p.z-.3,.6,.6);
      }
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 8px system-ui';ctx.fillStyle='#fff';
    ctx.fillText('N',111,78);
    ctx.fillRect(110.5,84,1,7);
    if(big&&exhibitMap){
      exhibitionPlan(ctx);
      collection?.pins?.(ctx,true);
      return;
    }
    if(big&&digPlan){
      pins.forEach(([x,z],i)=>{
        const [,,,u,,w]=stations[i].shot;
        ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(u,w);
        ctx.strokeStyle='#392a21';ctx.lineWidth=.73;ctx.stroke();
        ctx.beginPath();ctx.arc(u,w,1.33,0,Math.PI*2);
        ctx.fillStyle='#fef3d8';ctx.fill();ctx.stroke();
      });
      pins.forEach(([x,z],i)=>{
        const selected=shot&&station===i;
        ctx.beginPath();ctx.arc(x,z,5.75,0,Math.PI*2);
        ctx.fillStyle=selected?'#a9f7d6':'#163c36';ctx.fill();
        ctx.strokeStyle='#f2e7cc';ctx.lineWidth=.5;ctx.stroke();
        ctx.fillStyle=selected?'#17342b':'white';ctx.font='bold 5.8px system-ui';
        ctx.fillText(i+1,x,z+.22);
      });
      return;
    }
    if(big)G.points.forEach(([,x,z],i)=>{
      ctx.beginPath();ctx.arc(x,z,4.8,0,Math.PI*2);ctx.fillStyle='#1d2529';ctx.fill();
      ctx.fillStyle='white';ctx.font='bold 5px system-ui';ctx.fillText(i+1,x,z);
    });
    if(shot&&stations[station].isolated)return;
    if(!digPlan)collection?.pins?.(ctx,false);
    const lens=shot||player;
    ctx.save();ctx.translate(lens.x,lens.z);ctx.rotate(lens.yaw);
    if(big)ctx.translate(0,-11);
    ctx.fillStyle='#88f9ef';ctx.strokeStyle='#132524';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();
    ctx.stroke();ctx.fill();ctx.restore();
  }
  function placeCamera(){
    const lens=shot||player;
    camera.position.set(lens.x,shot?shot.y:G.eyeY(player),lens.z);
    camera.rotation.set(lens.pitch,-lens.yaw,0,'YXZ');
  }
  function draw(){
    if(!shot)collection?.guideSlope?.(player);
    placeCamera();
    if(!shot&&camera.position.y>4)displays.update(camera);
    collection?.update?.(camera,player,!!shot);
    army.update(camera);
    if(hall.museum.visible)dig.update(camera,shot&&stations[station].isolated);
    updateStudy();
    if(queuedSeat&&army.ready.has(PitPlacements.select(queuedSeat.p))){
      const seat=queuedSeat;
      queuedSeat=null;
      showHit({item:seat.p,seat,photo:PitPlacements.select(seat.p),sources:[]});
    }
    const loaded=Array.from(army.ready).join(' ');
    if(view.dataset.ranks!==loaded)view.dataset.ranks=loaded;
    if(dig){
      const finds=Array.from(dig.ready).join(' ');
      if(view.dataset.finds!==finds)view.dataset.finds=finds;
    }
    renderer.render(shot&&stations[station].isolated?dig.studio:scene,camera);
    map($('mini'));
  }
  function update(time){
    pending=0;
    const dt=Math.max(0,Math.min(.085,(time-last)/1000));
    last=time;
    if(study.open&&selectedObject){draw();return;}
    if(modal())return;
    const a=held('KeyD')-held('KeyA')+side, b=forward();
    if(shot&&(a||b))leaveShot();
    if(panelWidth&&(a||b||keys.size))releasePanel();
    const lens=shot||player;
    lens.yaw+=dt*1.85*(held('ArrowRight')-held('ArrowLeft'));
    lens.pitch=constrain(lens.pitch+dt*(held('PageUp')-held('PageDown')),1.52);
    const running=collection?.running?.()||sprint?.boost||held('ShiftLeft')||held('ShiftRight')||Math.hypot(side,speed)>.9;
    $('running').hidden=!(running&&(a||b));
    const step=dt*(running?6.4:2.86)/Math.max(1,Math.hypot(a,b));
    const c=Math.cos(player.yaw),s=Math.sin(player.yaw);
    if(a||b)G.step(player,(a*c+b*s)*step,(a*s-b*c)*step,collection?.clear|| (army.group.visible?army.clear:undefined),
      player.trench?PitDig.walkable:undefined);
    if(player.flight){
      G.advanceJump(player,dt);
      if(!player.flight)$('jump').classList.remove('airborne');
    }
    draw();
    active=keys.size>0||!!move||!!player.flight;
    if(active)pending=requestAnimationFrame(update);
  }
  function request(){
    if(!pending){
      if(!active)last=performance.now();
      pending=requestAnimationFrame(update);
    }
  }
  const labels={
    standing:['Standing archer','The perimeter uses a reposed model with a lighter tunic. The hands are empty.'],
    kneeling:['Kneeling archer','Compare the overlapping armour plates and raised knee with the standing perimeter.'],
    infantry:['Infantry','Look for differences in headwear, armour and sleeve shape across a file of four.'],
    driver:['Chariot driver','The middle position marks the driver. The three crew stand behind the carriage in this diagram.'],
    escort:['Chariot escort','Two escorts flank the driver. This standing pose stands in for a specialist crew figure.'],
    cavalry:['Cavalry','Look for a low cap and the horse behind this dismounted figure. The cap is reconstructed.'],
    team:['Chariot horse','Four horses form a team. The model is adapted from the saddled horse. Harness details are incomplete.'],
    saddle:['Saddled horse','Look for the saddle and the dismounted figure paired with this horse.'],
    chariot:['Chariot','A schematic two-wheeled carriage shows how much space each team takes.']
  };
  let selectedSeat=null,queuedSeat=null,catalogue=null;
  const study=$('soldierStudy');
  function dismiss(){
    selectedObject=selectedSeat=queuedSeat=null;
    $('detail').hidden=true;
  }
  function photoGuide(){
    if(window.QIN)return Promise.resolve(window.QIN);
    catalogue??=new Promise((resolve,reject)=>{
      const file=document.createElement('script');
      file.src='china/pit-2/Viewer/catalogue.js';
      file.onload=()=>resolve(window.QIN);
      file.onerror=()=>{catalogue=null;reject(Error('Photograph guide unavailable'));};
      document.head.append(file);
    });
    return catalogue;
  }
  // Thumbnails only on inspection. Defer larger photographs until the
  // comparison opens and keep a slower request from replacing a newer view.
  async function comparePhoto(index,large=false){
    const img=$(large?'largePhoto':'comparisonPhoto'),credit=$(large?'studyCredit':'photoCredit');
    if(img.dataset.k===String(index))return;
    img.dataset.k=String(index);
    img.removeAttribute('src');img.alt='';credit.textContent='Loading comparison…';
    credit.removeAttribute('href');
    if(large){
      $('sourcePhoto').removeAttribute('href');
      $('photoAngle').textContent='Loading…';
      if($('comparisonPhoto').dataset.k===String(index)&&$('comparisonPhoto').naturalWidth)
        img.src=$('comparisonPhoto').src;
    }
    try{
      if(typeof index==='string'){
        const p=window.pitDigPhotos[index];
        const site=stations.find(s=>s.photos[0]===index);
        img.src=p.path;img.alt=site?.en||'Pit 2 excavation photograph';
        if(large){
          $('sourcePhoto').href=p.url;$('sourcePhoto').title=img.alt+' ↗';
          $('photoAngle').textContent=img.alt;
        }
        credit.href=p.url;credit.textContent=p.creator+' · '+p.license+' ↗';return;
      }
      const guide=await photoGuide(),p=guide.pics[index];
      const src=window.PitSite?(large?await PitSite.photo(index):(await PitSite.data('thumbs'))[index]):
        'china/pit-2/'+p.file;
      if(img.dataset.k!==String(index))return;
      img.src=src;img.alt=p.cap;
      if(large){
        $('sourcePhoto').href=p.url;$('sourcePhoto').title=p.cap+' ↗';
        $('photoAngle').textContent=p.cap;
      }
      credit.href=p.terms;credit.textContent=p.creator+' · '+p.license+' ↗';
    }catch{
      if(img.dataset.k!==String(index))return;
      delete img.dataset.k;
      if(large)$('photoAngle').textContent='Unavailable';
      credit.textContent='Comparison photo unavailable';
    }
  }
  const rankStudies=PitStudies.inventory(army);
  let selectedObject=null,studyAngle=0,studyVersion='';
  const studyMaterial=kind=>kind==='cart'?'Cart study':'Clay study';
  function showObject(item){
    selectedSeat=queuedSeat=null;selectedObject=item;
    if(item.find)dig.demand(item.id);
    $('position').textContent=item.position;
    $('type').textContent=item.name;
    $('measure').textContent=item.description;
    $('studyKind').textContent=studyMaterial(item.key);
    $('features').textContent=item.features;
    $('description').textContent=item.note;
    $('identity').hidden=true;
    $('copyLook').textContent='Copy link';
    $('credits').replaceChildren();
    const link=document.createElement('a');
    link.href='#displays-'+item.caseNo;
    link.textContent='展柜 '+item.caseNo+' / '+(item.key==='cart'?'Compare the bronze chariot':'More museum photos')+' →';
    link.onclick=e=>{e.preventDefault();readExhibit(item.caseNo-1);};
    $('credits').append(link);
    function related(text,action){
      const b=document.createElement('button');
      b.className='relatedStudy';b.textContent=text;b.onclick=action;
      $('credits').append(b);
    }
    if(item.find){
      related('发掘 / Compare the excavation view →',()=>{
        activateStation(item.find.station);$('pair').click();
      });
    }else if(item.key==='draft'||item.key==='cart'){
      const p=item.companions.find(q=>q.role===(item.key==='cart'?'team':'chariot'));
      if(p)related(item.key==='cart'?'Look at a horse from this team →':'Look at this team’s chariot →',()=>visitObject(p.id));
    }
    comparePhoto(item.photos[0]);
    $('variations').hidden=false;
    $('detail').hidden=false;$('detail').scrollTop=0;
    studyVersion='';studyAngle=0;draw();
  }
  function visitObject(id){
    const item=rankStudies.get(id);
    if(item){
      const point=PitStudies.viewpoint(item,G,army.clear);
      if(!point)return false;
      army.group.visible=true;goToView(null,point);showObject(item);
      return true;
    }
    const f=PitDig.finds.find(f=>f.key===id);
    const fragment=/^fragment-([1-9]|1[0-4])-\d+$/.exec(id);
    const n=id==='portrait'?14:f?.station??(fragment?Number(fragment[1])-1:null);
    if(n==null)return false;
    activateStation(n,!!f);
    return inspectFind(id);
  }
  function inspectFind(id){
    const f=dig?.objects.get(id);
    if(!f||!f.models.length)return false;
    showObject(PitStudies.find(f,stations[f.station]));
    return true;
  }
  $('studyFind').onclick=()=>{
    if(inspectFind(stations[station].isolated?'portrait':stations[station].find?.key))$('lookCloser').click();
  };
  // The model can finish loading after a student opens the card. Redraw
  // only when the chosen subject, angle or available detail changes.
  function updateStudy(){
    if(!selectedObject)return;
    const version=[selectedObject.id,studyAngle,study.open,army.ready.size,dig?.ready.size,view.width,view.height].join('/');
    if(version===studyVersion)return;
    studyVersion=version;
    const item=selectedObject;
    const render=(canvas,i)=>{
      const models=item.models(i);
      const lens=PitStudies.camera(T,item,models,i);
      capture(models,lens,canvas);
    };
    render($('portrait'),0);
    if(study.open)render($('largePortrait'),studyAngle);
  }
  function capture(models,lens,canvas){
    const studio=new T.Scene(),batches=new Map();
    studio.background=new T.Color(0x302e2a);
    for(const model of models){
      const {batch}=model;
      if(!batches.has(batch))batches.set(batch,[]);
      batches.get(batch).push(model);
    }
    for(const [batch,entries] of batches){
      const mesh=new T.InstancedMesh(batch.geometry,batch.material,entries.length);
      entries.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      mesh.frustumCulled=false;studio.add(mesh);
    }
    const size=Math.min(canvas.width,view.width,view.height);
    const viewport=renderer.getViewport(new T.Vector4()),w=size/renderer.getPixelRatio();
    try{
      renderer.setViewport(0,0,w,w);
      renderer.render(studio,lens);
      canvas.getContext('2d').drawImage(view,0,view.height-size,size,size,0,0,canvas.width,canvas.height);
    }finally{
      renderer.setViewport(viewport);
      for(const mesh of studio.children)mesh.dispose();
    }
  }
  function closeUp(model,row,canvas=$('portrait'),angle=0){
    const {matrix,key}=model,lens=new T.PerspectiveCamera(25,1,.01,10);
    const [cx,cz,yaw,,,k]=PitFaces.anchors[key];
    const full=angle===2,turn=angle===1?yaw+Math.PI/2:full ? .35 : yaw;
    const target=(full?new T.Vector3(0,.5,0):new T.Vector3(cx,1-.112*k,cz)).applyMatrix4(matrix);
    const dir=new T.Vector3(Math.sin(turn),.035,Math.cos(turn)).transformDirection(matrix);
    lens.position.copy(target).addScaledVector(dir,(full?1.22:.27*k)*row.p.scale[1]/(2*Math.tan(25*Math.PI/360)));
    lens.lookAt(target);
    capture([model],lens,canvas);
  }
  // Different photographed figures may be shown together. Keep them
  // identified as comparisons and separate from each soldier's clay model.
  const comparisons={
    kneeling:[[11,10,8,103,104,101,102],
      'The kneeling archers form the inner files. The standing archers surround them in this reconstruction.',
      'Follow the rows of armour from the chest to the shoulder. Where would the plates need to move as the archer turned?'],
    standing:[[110,18,19,109,111,112],
      'The standing archers face outward around the kneeling files. Look at the spread feet and the turn of the upper body.',
      'Compare the robe with a kneeling archer’s armour. What might be easier to do in each outfit?'],
    general:[[2,0,1,3,90,91],
      'Look at the two raised lobes of the headdress, the knots on the chest and the hands folded in front.',
      'Which details would help you pick this officer out of a row of soldiers if you could not compare their heights?'],
    middle:[[95,81,82,94,97],
      'The cap, ties and layered collar distinguish this officer study. Compare them with the taller headdress on the senior officer.',
      'Which details are part of the clothing? Which belong to the individual face?'],
    rider:[[17,14,15,16,116,117],
      'The cavalryman stands beside a saddled horse. His close-fitting cap and short armour give his head and shoulders a different outline from an archer’s.',
      'What evidence in the pictures links this soldier to riding? Look beyond the figure to the equipment on the horse.'],
    armored:[[72,144,150,146,153,157],
      'Small plates overlap across the chest and shoulders. In these ranks, armoured warriors stand in the infantry files and beside chariot drivers.',
      'Compare the plates and the faces in two photographs. Which parts repeat, and which details change?'],
    plain:[[74,73,154,156,160],
      'A folded robe crosses the chest. Compare the folds and the hands with those on the armoured warriors in the same unit.',
      'How can you tell cloth from armour when both are made of clay? Find two clues in the surfaces.'],
    driver:[[6,4,5,7,113,114],
      'The driver stands between two escorts. Both arms reach towards the four horses in front of the chariot.',
      'What might fit through the hands? Which details support that idea, and what evidence is missing?']
  };
  function showVariation(row){
    const model=army.portrait(row);
    if(!model)return;
    const {face}=row.look;
    $('features').textContent=PitFaces.names[face]+' · '+PitFaces.label(face).toLowerCase();
    $('copyLook').textContent='Copy link';
    closeUp(model,row);
    comparePhoto(PitFaces.refs[model.key][face]);
  }
  let angles=[],photoIndex=0;
  function browsePhoto(step){
    photoIndex=(photoIndex+step+angles.length)%angles.length;
    comparePhoto(angles[photoIndex],true);
  }
  $('photoBack').onclick=()=>browsePhoto(-1);
  $('photoForward').onclick=()=>browsePhoto(1);
  function chooseAngle(i,sync=false){
    const buttons=$('angles').children;
    for(let j=0;j<buttons.length;j++)buttons[j].setAttribute('aria-pressed',String(j===i));
    if(selectedObject){
      studyAngle=i;studyVersion='';
      if(sync&&selectedObject.p){photoIndex=i;browsePhoto(0);}
    }else closeUp(army.portrait(selectedSeat),selectedSeat,$('largePortrait'),i);
    draw();
  }
  Array.from($('angles').children).forEach((button,i)=>button.onclick=()=>chooseAngle(i,true));
  $('openPortrait').onclick=$('lookCloser').onclick=()=>{
    let item=selectedObject;
    if(!item){
      const row=selectedSeat,key=PitPlacements.select(row.p),caseNo=PitPlacements.models[key][0];
      const [photos,note,question]=comparisons[key];
      item={caseNo,photos:[PitFaces.refs[key][row.look.face],...photos],note,question,
        evidence:'The face and position are reconstructed. The photographs show real figures for comparison.',
        views:[['Face'],['Profile'],['Full figure']]};
    }
    angles=[...new Set(item.photos)];photoIndex=0;
    Array.from($('angles').children).forEach((b,i)=>b.textContent=item.views[i][0]);
    $('studyMaterial').textContent=item.key==='cart'?'复原 / CART STUDY':'复原 / CLAY STUDY';
    $('soldierPlace').textContent=$('position').textContent;
    $('soldierName').textContent=$('type').textContent;
    $('largePortrait').setAttribute('aria-label','3D · '+$('type').textContent);
    $('modelFeatures').textContent=$('features').textContent;
    $('soldierNote').textContent=item.note;$('soldierQuestion').textContent=item.question;
    $('evidence').textContent=item.evidence;
    $('morePhotos').textContent='展柜 '+item.caseNo+' / Museum case →';
    $('morePhotos').onclick=()=>{study.close();readExhibit(item.caseNo-1);};
    study.showModal();study.scrollTop=0;
    chooseAngle(0);browsePhoto(0);
  };
  $('copyLook').onclick=async()=>{
    const item=selectedObject||selectedSeat;
    const base=location.hostname==='ragingaxolotl-art.github.io'?location.href:
      'https://ragingaxolotl-art.github.io/otiz-ar/china-pit-2-walk.html';
    const link=new URL(selectedObject?'#study-'+item.id:'#soldier-'+item.key,base);
    try{
      await navigator.clipboard.writeText(link.href);
      if((selectedObject||selectedSeat)===item)$('copyLook').textContent='Copied ✓';
    }catch{
      window.prompt('Copy the link to this study',link.href);
    }
  };
  function locate(value){
    const recipe=PitFaces.parse(value),row=recipe&&army.seats.get(recipe.key);
    if(!row)return false;
    const point=PitFaces.viewpoint(row.p,G,army.clear);
    if(!point)return false;
    army.group.visible=true;goToView(null,point);
    queuedSeat=row;
    return true;
  }
  $('dismiss').onclick=dismiss;
  function inspect(e){
    const x=e.clientX/innerWidth*2-1,y=1-e.clientY/innerHeight*2;
    if(!shot&&collection?.pick?.(camera,x,y))return;
    if(hall.museum.visible){
      const isolated=shot&&stations[station].isolated;
      const hit=isolated?{id:'portrait'}:dig.hitTest(camera,x,y);
      if(hit?.id&&inspectFind(hit.id))return;
      if(shot){
        if(shot.close&&inspectFind(stations[station].find?.key))return;
        $('pair').click();return;
      }
      if(hit?.station!=null){activateStation(hit.station);return;}
    }
    const id=displays.pick(camera,x,y);
    if(id!=null){readExhibit(id);return;}
    const hit=army.pick(camera,x,y);
    if(!hit){dismiss();return;}
    const item=rankStudies.get(hit.item.id);
    if(item){showObject(item);return;}
    showHit(hit);
    if(hit.seat)draw();
  }
  function showHit(hit){
    selectedObject=null;$('studyKind').textContent='Clay study';
    selectedSeat=hit.seat||null;
    $('variations').hidden=!selectedSeat;
    if(selectedSeat)showVariation(selectedSeat);
    const {item:p,sources}=hit,[title,note]=labels[p.job];
    const region={mixed:'Mixed ranks',archers:'Archers',chariots:'Chariots',cavalry:'Cavalry'}[p.zone];
    $('position').textContent=region.toUpperCase()+'  /  '+(p.group||('Row '+p.lane));
    $('type').textContent=p.source==='officer'?'Infantry · Officer model':title;
    $('measure').textContent=p.role==='chariot'?'Schematic vehicle':p.scale[1].toFixed(2)+' m model height';
    $('description').textContent=note;
    $('credits').replaceChildren();
    if(hit.photo){
      const key=hit.photo,caseNo=PitPlacements.models[key][0];
      $('type').textContent=PitCaseModels.names[key];
      $('description').textContent=({
        standing:'Look at how his body turns across his feet. Standing archers face outward around the kneeling files.',
        kneeling:labels.kneeling[1],
        draft:'Look for the absence of a saddle. Four horses share one carriage and a central driver.',
        horse:labels.saddle[1],rider:'Find the saddle on the horse behind this dismounted cavalryman.',
        driver:'Follow the driver’s outstretched hands toward the team. Two escorts flank him.',
        general:'Compare the headdress and folded hands with the soldiers in this file. The officer’s position is illustrative.',
        middle:'Compare the cap and armour with the soldiers in this file. The officer’s position is illustrative.'
      })[key]||note;
      const link=document.createElement('a');
      link.href='#displays-'+caseNo;
      link.textContent='展柜 '+caseNo+' / Compare with museum photos →';
      link.onclick=e=>{e.preventDefault();dismiss();readExhibit(caseNo-1);};
      $('credits').append(link);
      const evidence=hit.record?[{url:hit.record,creator:'Emperor Qinshihuang’s Mausoleum Site Museum',license:'Object record'}]:
        window.pitCaseAssets.references?.[key]?.photos||[];
      for(const p of evidence){
        const a=document.createElement('a');
        a.href=p.url;a.target='_blank';a.rel='noopener';
        a.textContent=(p.caption?p.caption+' · ':'')+p.creator+' · '+(p.license||'Photo')+' ↗';$('credits').append(a);
      }
      $('measure').textContent+=' · Suggested position';
    }
    for(const source of sources){
      const link=document.createElement('a');
      link.textContent=source.id+' · '+source.credit.split(' (')[0]+' ↗';
      link.href=source.record;link.target='_blank';link.rel='noopener';
      $('credits').append(link);
    }
    $('identity').hidden=!!selectedSeat;
    $('identity').textContent=selectedSeat?'':'Study ID  '+p.id;
    $('detail').hidden=false;$('detail').scrollTop=0;
  }
  function stop(){
    if(!study.open)dismiss();
    player.flight=null;
    $('jump').classList.remove('airborne');
    keys.clear();move=look=null;side=speed=0;active=false;
    sprint=null;$('running').hidden=true;
    stick.firstElementChild.style.transform='';
  }
  function jump(){
    if(modal())return;
    leaveShot();releasePanel();
    if(!G.takeOff(player))return;
    dismiss();
    $('jump').classList.add('airborne');
    view.focus({preventScroll:true});
    request();
  }
  $('jump').onclick=jump;
  view.oncontextmenu=e=>{e.preventDefault();jump();};
  function goToView(i,point=G.points[i]){
    stop();
    collection?.reset?.();
    const trench=point[0]==='trench';
    if((shot||hall.museum.visible)&&!point[5]&&!trench)army.group.visible=true;
    leaveShot();
    const [,x,z,yaw,pitch,museum=false]=point;
    atCase=point[0]==='case';
    panelWidth=atCase||point[0]==='panel'?point[6]:0;project();
    Object.assign(player,{x,z,yaw,pitch,museum,trench});
    // A second tap can arrive before the next frame has drawn the new view.
    placeCamera();
    camera.updateMatrixWorld();
    hall.gates.visible=museum;
    refreshMode();
    $('museum').setAttribute('aria-pressed',String(museum));
    $('floor').setAttribute('aria-pressed',String(!museum&&!trench));

    $('map').close();view.focus({preventScroll:true});request();
  }
  function refreshMode(){
    const visible=army.group.visible;
    hall.museum.visible=(player.museum||player.trench)&&!visible;
    if(hall.museum.visible&&!dig)dig=buildExcavation(T,hall,army,()=>{
      if(compare.open)renderStudy();
      else request();
    });
    hall.partitions.visible=!hall.museum.visible;
    hall.excavated.value=Number(hall.museum.visible);
    $('mode').textContent=atCase?'点开展柜 / Tap case to read':panelWidth?'点开展板 / Tap panel to read':visible?'Tap a soldier, horse or cart':player.museum?'Excavation · approximate':'Simulated floor access';
    if(player.trench)$('mode').textContent='模拟发掘 / Dig walk · Tap a fragment';
    $('army').setAttribute('aria-pressed',String(visible));
    $('army').textContent=visible?'Army ✓':'Army off';
  }
  $('army').onclick=()=>{
    dismiss();
    if(player.trench){goToView(1);return;}
    leaveShot();army.group.visible=!army.group.visible;
    if(army.group.visible&&!army.clear(player.x,player.z))goToView(1);
    else {refreshMode();view.focus({preventScroll:true});request();}
  };
  function resize(){
    const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(2600000/(innerWidth*innerHeight)));
    renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=innerWidth/innerHeight;
    project();
    hall.halo.uniforms.size.value=innerHeight*ratio;
    request();
  }
  function switchPlan(show,exhibits=false){
    photoMap=show;exhibitMap=exhibits;
    $('digPins').setAttribute('aria-pressed',String(show));
    $('walkPins').setAttribute('aria-pressed',String(!show&&!exhibits));
    $('exhibitPins').setAttribute('aria-pressed',String(exhibits));
    $('places').hidden=show||exhibits;$('finds').hidden=!show;$('exhibitKey').hidden=!exhibits;
    $('large').setAttribute('aria-label',exhibits?'Wall panels and cases in Pit 2':show?'14 approximate photo locations in Pit 2':'Pit 2 walking viewpoints');
    map($('large'));
  }
  $('digPins').onclick=()=>switchPlan(true);
  $('walkPins').onclick=()=>switchPlan(false);
  $('exhibitPins').onclick=()=>switchPlan(false,true);
  $('studyVisit').onclick=()=>{
    current=PitDisplays.studyStart;goToView(null,displays.destinations[current]());
  };
  for(const v of G.galleryViews){
    const button=document.createElement('button');
    button.textContent=v.title;button.onclick=()=>enterExhibition(v);
    $('galleryViews').append(button);
  }
  for(const s of stations){
    if(s.isolated){$('unlocated').onclick=()=>activateStation(s.index);continue;}
    const b=document.createElement('button'),n=document.createElement('b');
    n.textContent=number(s.index);b.append(n,s.en);
    b.title=s.zh+' / '+s.en;
    b.onclick=()=>activateStation(s.index);$('findList').append(b);
  }
  function openMap(){
    stop();switchPlan(!panelWidth&&hall.museum.visible,!!panelWidth);
    $('map').showModal();$('map').scrollTop=0;
  }
  $('museum').onclick=()=>goToView(0);$('floor').onclick=()=>goToView(1);
  $('plan').onclick=openMap;
  $('help').onclick=()=>{stop();$('about').showModal();};
  for(const d of document.querySelectorAll('dialog')){
    d.querySelector('[data-close]').onclick=()=>d.close();
    d.onclose=()=>{view.focus({preventScroll:true});request();};
    d.onclick=e=>{if(e.target===d)d.close();};
  }
  G.points.forEach(([name],i)=>{
    const button=document.createElement('button');
    const number=document.createElement('b');number.textContent=i+1;
    button.append(number,name);button.onclick=()=>goToView(i);
    $('places').append(button);
  });
  $('large').onclick=e=>{
    const r=e.target.getBoundingClientRect();
    const x=(e.clientX-r.left)*150/r.width-13,z=(e.clientY-r.top)*120/r.height-11;
    if(exhibitMap){
      if(collection?.mapHit?.(x,z))return;
      const distances=G.displays.map(({x:a,z:b},i)=>[Math.hypot(x-a,z-b),PitDisplays.caseStart+i]);
      for(const panel of panels){
        const {turn,w,index}=panel,dx=x-panel.x,dz=z-panel.z;
        const u=dx*Math.cos(turn)-dz*Math.sin(turn),v=dx*Math.sin(turn)+dz*Math.cos(turn);
        distances.push([Math.hypot(Math.max(Math.abs(u)-w*.43,0),v),index]);
      }
      const [distance,index]=distances.sort((a,b)=>a[0]-b[0])[0];
      if(distance<5.5){current=index;goToView(null,displays.destinations[current]());}
      return;
    }
    if(photoMap){
      const d=pins.map(([a,b])=>Math.hypot(x-a,z-b)),best=Math.min(...d);
      if(best<8.3)activateStation(d.indexOf(best));
      return;
    }
    const dist=G.points.map(([,a,b])=>Math.hypot(x-a,z-b));
    if(Math.min(...dist)<11)goToView(dist.indexOf(Math.min(...dist)));
  };
  if(!document.fullscreenEnabled)$('full').hidden=true;
  $('full').onclick=async()=>{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    view.focus({preventScroll:true});
  };
  const controls=['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','PageUp','PageDown'];
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||collection?.busy?.())return;
    if(e.code==='Escape'&&!modal()){dismiss();leaveShot();}
    if(['INPUT','SELECT'].includes(e.target.tagName))return;
    if(e.code==='Space'&&!modal()&&!e.target.closest?.('button,a')){
      e.preventDefault();
      if(!e.repeat)jump();
      return;
    }
    if(e.code==='KeyM'&&!study.open&&!compare.open&&!reader.open&&!e.repeat&&!$('about').open){$('map').open?$('map').close():openMap();return;}
    if(modal()||!controls.includes(e.code))return;
    e.preventDefault();
    if(e.repeat)return;
    dismiss();keys.add(e.code);trackSprint(e);request();
  });
  window.addEventListener('keyup',e=>{
    if(keys.delete(e.code))trackSprint(e);
  });
  window.addEventListener('blur',stop);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{stop();request();});
  let start=null;
  view.onpointerdown=e=>{
    if(look||e.button!==0)return;
    view.setPointerCapture(e.pointerId);look=start=e;
  };
  view.onpointermove=e=>{
    if(look?.pointerId!==e.pointerId)return;
    if(start&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>5){start=null;releasePanel();dismiss();}
    const k=2.45/Math.min(innerWidth,innerHeight);
    const lens=shot||player;
    lens.yaw+=(e.clientX-look.clientX)*k;
    lens.pitch=constrain(lens.pitch-(e.clientY-look.clientY)*k,1.52);
    look=e;request();
  };
  view.onpointerup=e=>{
    if(start?.pointerId===e.pointerId&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<6)inspect(e);
    start=null;
  };
  view.onlostpointercapture=()=>{look=null;};
  function steer(e){
    if(move!==e.pointerId)return;
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
    const length=Math.max(.38*r.width,Math.hypot(x,y));
    side=x/length;speed=-y/length;
    trackSprint(e);
    stick.firstElementChild.style.transform='translate('+side*r.width*.31+'px,'+(-speed*r.height*.31)+'px)';
    request();
  }
  stick.onpointerdown=e=>{dismiss();move=e.pointerId;stick.setPointerCapture(move);steer(e);};
  stick.onpointermove=steer;
  stick.onlostpointercapture=e=>{
    if(e.pointerId!==move)return;
    move=null;side=speed=0;trackSprint(e);
    stick.firstElementChild.style.transform='';
  };
  // The local collection adds cases to this hall and uses its existing camera.
  collection=window.qinMuseumCases?.connect({
    T,scene,view,army,player,request,stop,goToView,
    focus:(id,point)=>{current=id;goToView(null,point);},
    closeReader:()=>{for(const d of [reader,compare,study,$('map'),$('about')])if(d.open)d.close();}
  });
  resize();enterView();
  draw();$('loading').remove();
})();

}).catch(PitSite.fail);
