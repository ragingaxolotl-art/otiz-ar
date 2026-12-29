'use strict';
(() => {
  // The same viewer runs over HTTP or as a single portable file with embedded GLBs.
  const offline = !!document.getElementById('stationGLB');
  if (location.protocol === 'file:' && !offline) {
    location.replace('outputs/china-preproduction/production/dunhuang/Inside-the-fortress.html' + location.hash);
    return;
  }
  const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
  const T = window.AFRAME?.THREE;
  const stage = $('stage'), pi=Math.PI, rad=pi/180;
  const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
  const world=(x,y,z)=>new T.Vector3(x,z,-y);
  const stationMap = `<path d="M-47 -75H149V28H244V161H35V121H-47Z" fill="#936953"/>
    <g data-stop="5"><path d="M-47 -75H149V121H-47Z" class="room tower"/><text x="51" y="26">Lookout</text></g>
    <g data-stop="0"><path class="room" d="M158 83H192V152H181V163H161V151H158V135H146V122H158Z"/><text x="175" y="117">ii</text></g>
    <g data-stop="1"><path class="room" d="M181 35H236V76H195V84H181Z"/><text x="208" y="60">i</text></g>
    <g data-stop="2"><path class="room" d="M43 128H137V131H150V136H137V153H43Z"/><text x="93" y="145">iii</text></g>
    <g data-stop="3"><path class="room" d="M200 84H236V152H222V163H201Z"/><text x="218" y="122">iv</text></g>
    <g data-stop="4"><rect x="155" y="48" width="18" height="35" class="room"/><path d="M156 52h16m-16 6h16m-16 6h16m-16 6h16m-16 6h16" stroke="#685244" stroke-width="1.6"/></g>`;
  const fortMap = `<rect x="66" y="2" width="153" height="167" fill="#966947"/>
   <g data-stop="3"><path class="room" fill-rule="evenodd" d="M72 8H213V163H72Z M86 22V149H199V22Z"/></g>
   <g data-stop="0"><path class="room" d="M91 28H193V143H91Z"/><text x="133" y="92">Yard</text></g>
   <g data-stop="1"><path class="room" d="M63 75H93V99H63Z"/><text x="78" y="91">W</text></g>
   <g data-stop="2"><rect x="174" y="55" width="21" height="100" fill="#f8ecdf" stroke="#8e654f" class="room"/>
   <path d="M175 62h19m-19 8h19m-19 8h19m-19 8h19m-19 8h19m-19 8h19m-19 8h19m-19 8h19m-19 8h19m-19 8h19m-19 8h19m-19 8h19" stroke="#8e654f"/></g>
   <g data-stop="4"><rect class="room" x="132" y="5" width="19" height="25" stroke="#805338" stroke-dasharray="2 2"/><text x="141.5" y="21">N</text></g>`;
  const sites={
    station:{
      name:'Watch station',tag:'Dunhuang  /  After T.XIII',plate:'Plate 38',map:stationMap,
      caution:'The exact tower in the class photo is unknown. The roof, furnishings and uses of the rooms are estimates.',
      exterior:['A solid base','We widened this tower to fit the ruin. Stein measured a 7 m square base at T.XIII. The living spaces sit alongside it. Turn the model to find both south entrances, then open the cutaway.'],
      cutaway:['Two doors, four spaces','The guards could reach rooms i and iii from the entry passage, ii. Room iv had a separate door. The roof and upper walls are hidden.'],
      plan:['From above','North is up. Compare the footprint with Plate 38. The stair runs beside the east wall of the solid tower, just west of room i.'],
      stops:[
        ['ii','Entry',[4.50,-5.215,1.53],[4.38,-1.3,1.24],'The main passage','Walk straight to the stair, turn left into iii or pass through the narrow door to i. Room iv has its own door outside.'],
        ['i','Records',[5.644,-.806,1.51],[6.85,.777,.703],'A place to write','Can you spot the pale bag on the desk? Excavators found two letters on silk sewn into a bag lining here. The desk and bag shape are guesses.'],
        ['iii','Supplies',[2.126,-5.079,1.39],[-.597,-4.435,1.002],'A narrow side room','Find the broom beside the shelves. A worn split-cane broom survived in this long room. The shelves and jars show one possible use.'],
        ['iv','Rest',[7.087,-5.225,1.46],[7.637,-2.679,.68],'Separate quarters','Room iv opens directly onto the south side. Its sleeping bench is based on a find at another station, T.VI.b.'],
        ['↑','Stair',[4.34,-2.955,1.48],[4.37,-.267,1.982],'Steps to the roof','Move forward up the narrow stair. The excavators found wood facing on its treads. On the roof, choose Climb up or press F beside the ladder to reach the lookout.'],
        ['◎','Lookout',[1.965,1.045,11.13],[-.98,-1.065,9.974],'Watch the frontier','The tower could carry signals along the frontier. The lookout height, signal bed, fuel and pennant are illustrative. Go to the gap in the east wall and choose Climb down or press F.']
      ]
    },
    fort:{
      name:'Small Fangpan',tag:'Yumen Pass  /  T.XIV',plate:'Plate 40',map:fortMap,
      caution:'A separate fort at Yumen Pass. The open yard reflects uncertainty about its internal buildings. The north gate is shown sealed.',
      exterior:['Thick earth walls','This 24 × 26.4 m enclosure is shown with a west entrance. Look for the filled opening on the north face. Sources disagree about when it was used.'],
      cutaway:['An open question','The west and north walls are hidden. Only part of the interior was excavated. Ash, animal bones and stable waste survived. Room divisions remain unknown.'],
      plan:['The square enclosure','North is up. Compare the square in the middle of Plate 40. The well and shrine on the neighboring mound were outside these walls.'],
      stops:[
        ['◎','Yard',[-6.61,1.26,1.62],[6.81,-3.86,3.62],'Inside the enclosure','The inner space measured roughly 16 m across. The pots and bound reeds suggest movable supplies. There is no confirmed floor plan of buildings here.'],
        ['W','Gate',[-3.61,-.19,1.59],[-10.3,.01,1.956],'The west gate','Walk west through the timber doorway to the outside. The thickness of the earthen walls turns this gate into a passage.'],
        ['↑','Ascent',[7.08,6.42,1.58],[7.08,.25,3.395],'The southeast ascent','Follow the steps south to the wall walk. An ascent is reported in this corner. The tread count, width and profile are reconstructed.'],
        ['↗','Wall walk',[8.761,-9.882,10.249],[-.49,.84,3.54],'From the wall','Look across the yard and down toward the west gate. The wall-top paths and parapets show one possible restoration.'],
        ['N','North',[1.712,3.31,1.55],[.067,8.21,2.01],'A disputed opening','One heritage account describes an earlier north gate later filled with bricks. Stein interpreted this opening as damage. This view follows the first account.']
      ]
    }
  };
  const routeData=window.createFrontierRoute(window.dunhuangPlan,sites);
  sites.frontier=routeData.spec;
  const eras=window.createFrontierEras(routeData);
  const current=()=>spec===eras.today;
  const inTime=()=>onTrail()&&age>0&&age<1;
  const walkURL=()=>'#frontier/'+(walk()?(current()?'today/':'walk/')+stop:current()?'nowmap':'map');
  function remember(){
    const hash=walkURL();
    if(location.hash!==hash)history.replaceState(null,'',hash);
  }
  let renderer;
  try {renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}
  catch { $('load').textContent='This viewer needs WebGL 2. Open it in a browser with graphics acceleration.'; return; }
  const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.06,610);
  const pov=new T.PerspectiveCamera(70,1,.033,1760), sun=new T.DirectionalLight(0xffebcf,2.6);
  const fill=new T.HemisphereLight(0xfff9ed,0xe7c5a4,1.55);
  const bounce=new T.PointLight(0xffe0bd,0,5,1.55);
  const rim=new T.DirectionalLight(0xe1edff,.65);rim.position.set(-8,7,-7);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.domElement.setAttribute('aria-hidden','true');
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  // A feathered contact shadow only below the terrain. Self-shadowing uses the sun.
  const floor=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 tex;
      void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 tex;
      void main(){
        vec2 p=abs(tex-.5)*2.;
        float d=pow(pow(p.x,4.)+pow(p.y,4.),.25);
        float a=1.-smoothstep(.68,1.,d);
        gl_FragColor=vec4(.205,.124,.071,a*.26);
      }`
  }));
  floor.rotation.x=-pi/2;scene.add(sun,fill,rim,bounce,floor,sun.target);
  stage.append(renderer.domElement);
  let id='',mode='',spec,obj,stop=0,rq=0,zoom=1,yaw=0,pitch=0,span,frame=0,pan=new T.Vector3(),drag=null;
  const eye=[0,0,0],keys=new Set(),cache=new Map(),blobURLs={},ptr=new Map();
  const walk=()=>mode==='walk',atFort=()=>id==='fort';
  const root='assets/china/models/dunhuang/';
  const onTrail=()=>id==='frontier';
  const groundMap=()=>onTrail()&&mode==='map';
  const localFort=()=>onTrail()?eye[0]>68:atFort();
  let lastWalk=null,flat=false,hasty=false,hit=null,activeGroup=0,routeLine=null,marker=null;
  const startOnMap=()=>choose('frontier',age===0?'nowmap':'map');
  function groupStops(group){
    activeGroup=group;
    all('[data-group]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.group===group));
    all('#stops button').forEach(b=>{
      const n=+b.dataset.stop,kind=n<routeData.roomStart?0:n<routeData.fortStart?1:2;
      b.hidden=onTrail()&&!current()&&kind!==group;
    });
  }
  all('[data-group]').forEach(b=>b.onclick=()=>groupStops(+b.dataset.group));
  $('enterMap').onclick=startOnMap;
  function populatePins(){
    $('pins').innerHTML=(current()?eras.legend:routeData.legend).map((l,n)=>'<button class="'+((current()?[1,5]:[1,5,7]).includes(n)?'below':'')+'" aria-label="Walk to '+l+'" title="'+l+'"><b>'+(n+1)+'</b><span>'+l+'</span></button>').join('');
    all('#pins button').forEach((b,j)=>b.onclick=()=>activate('walk',j));
    $('miniPlan').onclick=overview;
    $('pins').classList.toggle('modern',current());
  }
  populatePins();

  // A floor plan takes over at the doorway. The blue marker stays in world
  // coordinates so switching plans or resuming a walk never changes the camera.
  let vicinity=-1;
  function zone(){
    const [x,y]=eye,[fx,fy]=routeData.plan.fort;
    if(!current()&&((x>=-3.55&&x<=9.18&&y>=-6.15&&y<=2.27)||
       (x>=-8.55&&x<=3.55&&y>=-3.55&&y<=8.55)))return 1;
    if(Math.abs(x-fx)<=12.1&&Math.abs(y-fy)<=13.3)return 2;
    return 0;
  }
  function bindStops(root){
    root.querySelectorAll('[data-stop]').forEach(el=>{
      const j=+el.dataset.stop;
      el.onclick=()=>activate('walk',j);
      el.setAttribute('aria-pressed',walk()&&stop===j);
      if(el.tagName.toLowerCase()==='g'){
        el.setAttribute('tabindex','0');el.setAttribute('role','button');
        el.setAttribute('aria-label',spec.stops[j][1]);
        el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick();}};
      }
    });
  }
  function drawPlan(area){
    vicinity=area;
    const site=current()?(area===2?eras.fort:eras.today):[sites.frontier,sites.station,sites.fort][area];
    const offset=onTrail()&&!current()?[0,routeData.roomStart,routeData.fortStart][area]:0;
    const markup=(site.diagram||site.map).replace(/data-stop="(\d+)"/g,(_,n)=>'data-stop="'+(+n+offset)+'"');
    const size=area===1?'-65 -94 332 278':area?'0 -7 269 190':'0 0 242 202';
    const north=area===1?'<g transform="translate(-68 -87)"><text x="12" y="20">N</text><path d="M12 25l5 18-5-4-5 4Z" fill="#944523"/></g>':'<text x="12" y="20">N</text><path d="M12 25l5 18-5-4-5 4Z" fill="#944523"/>';
    const arrow='<path d="M0 -15L8 0H-8Z" fill="#006a99" stroke="white" stroke-width="1.5"/><circle r="5" fill="#0072a4" stroke="white" stroke-width="1.6"/>';
    $('mapMeta').textContent=site.plate;
    $('diagram').classList.toggle('interior',area>0);
    $('diagram').innerHTML='<svg viewBox="'+size+'" role="group" aria-label="'+site.name+', north is up">'+north+markup+'<g id="here" pointer-events="none">'+arrow+'</g></svg>';
    bindStops($('diagram'));
    if(!onTrail())return;
    $('miniPlan').innerHTML='<svg viewBox="'+size+'" aria-hidden="true"><path d="M11 9l6 18-6-4-6 4Z" fill="#884228"/>'+markup.replaceAll('data-stop','data-pin')+
      '<g id="live" pointer-events="none">'+arrow+'</g></svg><span>Map <b>↗</b></span>';
  }
  function placeOnPlan(){
    const [x,y]=eye,[fx,fy]=routeData.plan.fort;
    const area=zone();
    if(area!==vicinity){
      drawPlan(area);groupStops(area);
    }
    const [a,b]=area===1?[92+16.35*x,64-16.35*y]:area===2?[142.5+6.35*(x-fx),85.5-6.35*(y-fy)]:[67+x,100-y];
    const pose='translate('+a+' '+b+') rotate('+yaw/rad+')';
    const here=$('here'),position=[x,y,eye[2]].join(' ');
    if(here.dataset.position!==position)here.dataset.position=position;
    if(here.getAttribute('transform')!==pose){
      here.setAttribute('transform',pose);
      $('live').setAttribute('transform',pose+' scale(1.4)');
    }
  }
  function projectPins(w,h){
    const points=all('#pins button'),narrow=w<740||h<532||zoom<.9;
    $('pins').classList.toggle('compact',narrow);
    for(const [i,p] of (current()?eras.points:routeData.pins).entries()){
      const ndc=world(...p).project(ortho),x=(1+ndc.x)*w/2,y=(1-ndc.y)*h/2;
      const b=points[i];b.style.left=x+'px';b.style.top=y+'px';
      b.hidden=x<9||x>w-9||y<12||y>h-12;
    }
  }
  function fieldAssembly(model,modern){
    const landscape=eras.build(T,model,modern);
    // Mark the route with a segmented guide. The sand track underneath is part of the mesh.
    const guide=new T.Group();
    const steps=routeData.plan.trail;
    const mat=new T.MeshBasicMaterial({color:0x9a371c});
    const rim=new T.MeshBasicMaterial({color:0xffefbc});
    const geo=new T.BoxGeometry(1,.028,1);
    for(let j=1;j<steps.length;j++){
      const [x,y]=steps[j-1],[u,v]=steps[j],dx=u-x,dy=v-y;
      const seg=Math.hypot(dx,dy),count=Math.ceil(seg/2.92);
      for(let i=0;i<count;i++){
        const t=(i+.5)/count;
        for(const outside of [true,false]){
          const m=new T.Mesh(geo,outside?rim:mat);
          m.position.copy(world(x+t*dx,y+t*dy,outside?.142:.158));
          m.scale.set(seg/count*.61+(outside?.17:0),1,outside?.61:.35);
          m.rotation.y=Math.atan2(dy,dx);guide.add(m);
        }
      }
    }
    routeLine=guide;model.add(guide);
    marker=new T.Group();
    const disc=new T.Mesh(new T.CircleGeometry(1.34,26),new T.MeshBasicMaterial({color:0x147baf,depthTest:false}));
    disc.renderOrder=12;disc.rotation.x=-pi/2;marker.add(disc);
    const edge=new T.Mesh(new T.RingGeometry(1.28,1.75,30),new T.MeshBasicMaterial({color:0xffffff,depthTest:false}));
    edge.renderOrder=13;edge.rotation.x=-pi/2;marker.add(edge);
    marker.visible=false;model.add(marker);
    return {pieces:landscape.pieces,advance(t){
      landscape.advance(t);
      routeLine.visible=groundMap()||$('guide').checked;
      for(const dash of routeLine.children){
        dash.scale.z=(dash.material===rim?.62:.36)*(walk()?.36:1);
        dash.position.y=(dash.material===rim?.142:.158)-(walk()?.029:0);
      }
      marker.visible=!!lastWalk&&groundMap();
      if(lastWalk)marker.position.copy(world(...lastWalk.eye));
    }};
  }
  function batchBuildings(model){
    // Combine nearby fixed pieces of the same reveal layer for the walk only.
    // Keep the original files and the individual inspect/cutaway scenes intact.
    if(!T.BufferGeometryUtils?.mergeGeometries)return;
    const batches=new Map();
    model.updateMatrixWorld(true);
    for(const part of model.children){
      const {site,layer}=part.userData;
      if((site!=='fort'&&site!=='station')||!layer||layer==='stakes')continue;
      const zone=[site,layer,Math.round(part.position.x/10),Math.round(part.position.z/10)];
      part.traverse(m=>{
        if(!m.isMesh||m.isInstancedMesh||m.material.transparent)return;
        const key=[...zone,m.material.id].join('/');
        if(!batches.has(key))batches.set(key,[]);
        batches.get(key).push(m);
      });
    }
    for(const parts of batches.values()){
      if(parts.length<2)continue;
      const geometry=T.BufferGeometryUtils.mergeGeometries(
        parts.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld)),false);
      if(!geometry)continue;
      const first=parts[0],batch=new T.Mesh(geometry,first.material);
      batch.userData={...(first.userData.layer?first:first.parent).userData};
      batch.name=first.name+' | group';
      model.add(batch);
      for(const part of parts){
        const parent=part.parent;
        part.removeFromParent();
        if(parent!==model&&!parent.children.length)parent.removeFromParent();
      }
    }
  }
  function addInstancing(model){
    const arr=[];
    model.traverse(n=>{if(n.isMesh&&n.userData.layer==='stakes')arr.push(n)});
    if(!arr.length)return;
    model.updateMatrixWorld(true);
    // Give each stretch its own bounds. A glimpse of the gate used to draw
    // all four sides of both sites, including the tower a hundred metres away.
    const runs=new Map();
    for(const m of arr){
      const [x,,z]=m.matrixWorld.elements.slice(12);
      const key=Math.floor(x/10)+','+Math.floor(z/10);
      if(!runs.has(key))runs.set(key,[]);
      runs.get(key).push(m);
    }
    for(const run of runs.values()){
      const mesh=new T.InstancedMesh(run[0].geometry,run[0].material,run.length);
      mesh.name='Angled posts';mesh.userData.layer='stakes';
      run.forEach((m,i)=>{mesh.setMatrixAt(i,m.matrixWorld);m.removeFromParent();});
      mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.computeBoundingBox();
      model.add(mesh);
    }
  }
  function showGuide(open){
    document.body.classList.toggle('guideOpen',open);
    $('fieldGuide').setAttribute('aria-expanded',open);
    $('reader').inert=walk()&&!open;
    if(open){$('welcome').hidden=true;pauseTravel();release();$('reader').scrollTop=0;$('closeGuide').focus({preventScroll:true});}
    else if(walk())stage.focus({preventScroll:true});
  }
  $('fieldGuide').onclick=()=>showGuide(true);
  $('closeGuide').onclick=()=>showGuide(false);
  $('readMap').onclick=overview;
  $('walkHelp').onclick=()=>$('notesBtn').click();
  function sitePhoto(key){
    const w=witness[key];
    if($('real').dataset.site===key)return;
    $('real').dataset.site=key;
    $('real').src=offline?'data:image/jpeg;base64,'+$(key+'Photo').textContent.trim():w.photo;
    $('real').alt=w.alt;$('photoCredit').textContent=w.credit;$('challenge').textContent=w.challenge;
  }
  function rebuildStops(){
    $('stops').innerHTML=spec.stops.map(([i,name],j)=>'<button data-stop="'+j+'"><b>'+i+'</b>'+name+'</button>').join('');
    bindStops($('stops'));
    if(onTrail())populatePins();
    drawPlan(onTrail()?(walk()?zone():0):atFort()?2:1);
  }
  function fieldControls(){
    const field=onTrail(),map=groundMap(),inside=field&&walk();
    $('view').classList.toggle('field',field);
    document.body.classList.toggle('trail',field);
    document.body.classList.toggle('exploring',inside);
    document.querySelector('[aria-label="Choose view"]').hidden=field;
    for(const k of ['fieldGuide','readerTop','tourLinks','leap','joystick','walkHelp'])$(k).hidden=!inside;
    $('walkNow').hidden=field;
    $('groups').hidden=!field||current();
    $('routeModes').hidden=!field;
    $('routeLabel').hidden=!inside;
    $('pins').hidden=!map;$('miniPlan').hidden=!inside;
    $('reader').inert=inside&&!document.body.classList.contains('guideOpen');
    if(!field)return;
    $('timeBar').hidden=false;
    document.body.classList.toggle('noGuide',inside&&!$('guide').checked);
    $('witness').hidden=!inside||!current();
    if(inside&&current())sitePhoto(localFort()?'fort':'station');
    $('enterMap').hidden=true;
    $('props').parentElement.hidden=$('stakesLabel').hidden=current();
    document.querySelector('.mapBlock').hidden=false;
    $('caution').textContent=spec.caution;
    $('siteTag').textContent=spec.tag;$('modelTitle').textContent=spec.name;
    $('allMap').hidden=map;
    $('routeView').hidden=!map;
    $('routeView').textContent=flat?'Tilt map':'Top view';
    $('pace').hidden=map;$('startWalk').hidden=!map;
    $('startWalk').textContent=lastWalk?'Resume walk':'Start walk';
    $('backModel').textContent=localFort()?'Fort in 3D':'Station in 3D';
    $('topic').textContent=map?(current()?'Today':'Han frontier')+'  /  Class map':current()?'Today  /  '+spec.stops[stop][0]:(stop<routeData.roomStart?'On the trail':stop<routeData.fortStart?'Watch station':'Small Fangpan')+'  /  '+spec.stops[stop][0];
    $('hint').textContent=map?'Select a pin or open ground · Drag to pan · Scroll to zoom':'WASD to walk  ·  Double-tap W to run  ·  Drag to look  ·  Space to jump  ·  M for map';
    if(inside&&age===1)$('hint').textContent='Tap a soldier to meet them  ·  WASD to walk  ·  Drag to look  ·  Space to jump  ·  M for map';
    groupStops(map||current()||stop<routeData.roomStart?0:stop<routeData.fortStart?1:2);
  }
  function overview(){
    if(!walk())return;
    finishClimb();
    lastWalk={eye:[...eye],yaw,pitch,zoom,stop,place:$('place').textContent,title:$('subject').textContent,desc:$('description').textContent};
    activate('map');
  }
  function resume(){
    if(!lastWalk){activate('walk',current()?4:0);return;}
    const p=lastWalk;activate('walk',p.stop,true);
    eye.splice(0,3,...p.eye);yaw=p.yaw;pitch=p.pitch;zoom=p.zoom;
    if(p.place){
      $('place').textContent=p.place;$('subject').textContent=p.title;$('description').textContent=p.desc;
    }
    if(inTime())clearForChange();
    if(current())sitePhoto(localFort()?'fort':'station');
    layers();queue();
  }
  $('allMap').onclick=overview;
  $('startWalk').onclick=resume;
  $('walkNow').onclick=()=>choose('frontier','today',atFort()?4:0);
  $('orbitModel').onclick=$('backModel').onclick=()=>choose(localFort()?'fort':'station',current()?'today':'exterior');
  $('routeView').onclick=()=>{flat=!flat;pitch=(flat?89.999:48)*rad;fieldControls();queue();};
  $('pace').onclick=()=>{hasty=!hasty;$('pace').setAttribute('aria-pressed',hasty);$('pace').textContent=hasty?'Slower':'Faster';};
  function jump(x,y){
    if(!groundMap())return;
    const plan=routeData.plan;
    const near=(a,b,r)=>Math.hypot(x-a,y-b)<r;
    if(current()&&near(...eras.points[1].slice(0,2),1.65))return activate('walk',1);
    if(current()&&near(104,-4,6.8))return activate('walk',6);
    if(current()&&near(104,10,5))return activate('walk',7);
    if(near(0,0,8))return activate('walk',0);
    if(near(104,-4,15))return activate('walk',4);
    if(!current()&&near(106,79,4))return activate('walk',6);
    if(!current()&&near(1,-64,14))return activate('walk',7);
    if(current()?eras.height(x,y)===undefined:routeData.blocked(x,y,$('stakes').checked)){
      let nearest=Infinity,n=0;
      for(const [i,[a,b]] of (current()?eras.points:routeData.pins).entries()){
        const dist=Math.hypot(a-x,b-y);
        if(dist<nearest){nearest=dist;n=i;}
      }
      return activate('walk',n);
    }
    const aim=x<52?plan.station:plan.fort;
    const a=routeData.ground(x,y);
    activate('walk',x<52?0:4);
    eye.splice(0,3,x,y,a);
    if(height(x,y)===undefined){activate('walk',x<52?0:4);return;}
    yaw=Math.atan2(aim[0]-x,aim[1]-y);pitch=-.065;
    $('place').textContent='Free walk';$('subject').textContent='Find your way';
    $('description').textContent='The blue arrow shows where you are facing. Follow the marked path between the two entrances or choose another stop.';
    layers();queue();
  }
  function visitPoint(x,y){
    const b=stage.getBoundingClientRect(),ray=new T.Raycaster();
    ray.setFromCamera({x:(x-b.left)/b.width*2-1,y:1-2*(y-b.top)/b.height},ortho);
    const ground=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
    if(ground)jump(ground.x,-ground.z);
  }
  function setFieldLight(){
    const map=groundMap();
    const cx=map?47:eye[0],cy=map?0:eye[1];
    sun.position.copy(world(cx-47,cy-57,86));
    sun.target.position.copy(world(cx,cy,0));sun.target.updateMatrixWorld();
    const ext=map?126:34;
    Object.assign(sun.shadow.camera,{left:-ext,right:ext,bottom:-ext,top:ext,near:.1,far:280});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.000065;sun.shadow.normalBias=map?.065:.022;
    renderer.shadowMap.needsUpdate=true;
  }
  // The landscape is a setting for first-person views, independent of the surveyed buildings.
  // A low sandy apron, successive irregular ridges and a horizon fixed to the direction of view.
  function terrain(){
    const group=new T.Group(),geometry=new T.BufferGeometry(),v=[],colors=[],uv=[],ix=[];
    const n=288,{cos,sin}=Math;
    const sand=new T.Color(0xfff8ef),rock=new T.Color(0xbe9c8a),far=new T.Color(0x9c9dac);
    for(let j=0;j<=65;j++){
      const r=.01+Math.pow(j/65,1.97)*334;
      for(let i=0;i<=n;i++){
        const a=2*pi*i/n;
        const x=r*cos(a),z=r*sin(a),q=j*.7;
        const wav=.5*sin(x*.104+.32*sin(z*.17)+z*.039)+.3*sin(z*.14-x*.31)+.2*cos(x*.69-z*.34);
        const ridge=(distance,width,f)=>{
          const h=(r-distance-10*sin(a*5+f)-6*sin(12*a-f))/width;
          const rough=.44+.22*sin(6*a+f)+.115*sin(14*a+f*4)+.09*cos(25*a+q*.16)
            +.05*cos(a*39-f*4)+.041*sin(71*a+q)+.026*cos(109*a+q);
          return Math.exp(-h*h)*Math.max(.03,rough+.042*wav);
        };
        const h=5.8*ridge(60,13,1)+16*ridge(112,24,4)+38*ridge(190,34,2)+67*ridge(271,45,5);
        const y=-.091+clamp((r-28)/22,0,1)*(h+1.02*wav);
        v.push(x,y,z);uv.push(x/7,z/7);
        const c=sand.clone().lerp(rock,clamp((r-48)/110,0,1)).lerp(far,clamp((r-145)/133,0,1));
        c.multiplyScalar(.94+wav*.095+.035*cos(.15*r+wav));
        colors.push(c.r,c.g,c.b);
        if(i&&j){const k=v.length/3-1;ix.push(k-n-2,k,k-1,k-n-2,k-n-1,k);}
      }
    }
    geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(ix);geometry.computeVertexNormals();
    const dust=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const ground=new T.Mesh(geometry,dust);ground.receiveShadow=true;
    const sky=new T.Mesh(new T.SphereGeometry(392,44,28),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,
      vertexShader:`varying vec3 direction;
        void main(){direction=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader:`varying vec3 direction;
        void main(){
          vec3 ray=normalize(direction);
          float y=max(0.,ray.y);
          vec3 c=mix(vec3(.96,.868,.737),vec3(.54,.716,.798),smoothstep(.035,.52,y));
          c=mix(c,vec3(.284,.531,.709),smoothstep(.5,1.,y));
          c+=vec3(.12,.10,.044)*pow(max(0.,dot(ray,normalize(vec3(.5,.85,.7)))),9.);
          gl_FragColor=vec4(c,1.);
        }`
    }));
    // Let the foreground fill the depth buffer before shading the distant
    // desert and sky. The close-up terrain already hides most of this mesh.
    ground.renderOrder=1;sky.renderOrder=2;
    group.add(ground,sky);
    const haze=new T.FogExp2(0xf6dec2,.0022);
    ground.scale.set(4.65,3.5,4.65);ground.position.set(54,-1.56,-4);
    group.visible=false;scene.add(group);
    return enabled=>{
      group.visible=enabled;scene.fog=enabled?haze:null;
      if(enabled&&!dust.map){
        obj.traverse(m=>{if(m.isMesh&&m.material.name==='floor'&&m.material.map)dust.map=m.material.map;});
        dust.needsUpdate=true;
      }
    };
  }
  const backdrop=terrain();
  const paths={animated:'outputs/china-preproduction/production/dunhuang/Han-frontier.glb',garrison:root+'garrison.glb',present:root+'present.glb',frontier:root+'frontier.glb',station:root+'station.glb',fort:root+'fort.glb',
    ruin:'assets/china/models/frontier/fortress.glb',enclosure:'assets/china/yumen/enclosure.glb'};
  const witness={
    station:{photo:'assets/china/reference/artifact-3-1.jpg',credit:'Dunhuang · The Real Bear · CC BY 2.0',
      alt:'A worn tower in Dunhuang with a broken face and a dark opening near the ground.',
      prompt:'Compare the broken edge in the photo with the 3D ruin. Drag to turn it, then press Travel back.',
      challenge:'What can you see in the photo? The passage beyond the opening is imagined.',
      note:'The photo gives no station number. For the past we use another Dunhuang watch station, T.XIII, as a comparison.',
      steps:[['A tower takes shape','The tower had a solid base. Its sides narrowed toward the top. Look for the space beside it.'],
        ['Rooms beside the tower','Watch for two doors. One leads to a passage and steps. The other opens into a separate room.'],
        ['Covering the rooms','Timber beams, reeds and packed earth form a flat roof. Where does the stair come out?'],
        ['Watching for a signal','The lookout and its supplies are one way to imagine how guards might have used the tower.']]},
    fort:{photo:'assets/china/library/gt14.jpg',credit:'Yumen Pass · Hiroki Ogawa · CC BY 3.0',
      alt:'The surviving earthen walls and an opening at Yumen Pass.',
      prompt:'Find the gaps in the walls of the ruin. Turn the model, then press Travel back to see which gate stays open.',
      challenge:'How could a guard get up to the wall?',
      note:'The 3D ruin estimates the worn shape. The restoration shows one possible period with the west gate in use.',
      steps:[['A change at the gates','Watch the north opening fill in. Some researchers think people sealed it when they began using the west gate.'],
        ['Earth in layers','Look at the thick base of the wall. Each band represents a layer of packed earth.'],
        ['Getting to the top','Steps rise inside the southeast corner. Their exact shape is uncertain. Find them on the far wall.'],
        ['A path around the fort','The raised edges would help shelter guards on patrol. We can only estimate their original height.']]}
  };
  const towards=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x);};
  renderer.localClippingEnabled=true;
  // Replace eroded and restored surfaces at the same height in 3D. The rooms,
  // rafters and lookout have independent reveal planes. No model files are mutated.
  function assemble(key,model,now){
    const fort=key==='fort',pieces=[],copies=new Map();
    let hideVisitor=()=>{};
    if(!fort){
      const {scale,east,north,lift}=routeData.plan.towerStudy;
      now.scale.setScalar(scale);now.position.set(east,lift,-north);
      // Hide the entire modern figure before the horizontal cut reaches it.
      // Inspect model uses the uncut source surface, including this visitor.
      now.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.geometry.index)return;
        const g=mesh.geometry,p=g.attributes.position,original=g.index,ix=original.array,kept=[];
        const person=i=>p.getX(i)*scale+east>3.26&&Math.abs(p.getZ(i)*scale-.33)<.5&&p.getY(i)*scale+lift>.139;
        for(let j=0;j<ix.length;j+=3){
          if(!person(ix[j])&&!person(ix[j+1])&&!person(ix[j+2]))kept.push(ix[j],ix[j+1],ix[j+2]);
        }
        const bare=new T.BufferAttribute(new ix.constructor(kept),1);
        hideVisitor=hide=>g.setIndex(hide?bare:original);
      });
    }
    const old=new T.Plane(new T.Vector3(0,1,0),.08);
    const up=()=>new T.Plane(new T.Vector3(0,-1,0),0);
    const fence=up(),base=up(),quarters=up(),roof=new T.Plane(new T.Vector3(-1,0,0),0),summit=up(),signal=up();
    function surface(node,plane){
      node.traverse(m=>{
        if(!m.isMesh)return;
        const id=m.material.uuid;
        if(!copies.has(plane))copies.set(plane,new Map());
        const list=copies.get(plane);
        if(!list.has(id)){
          const copy=m.material.clone();
          copy.clippingPlanes=[plane];copy.clipShadows=true;
          list.set(id,copy);
        }
        m.material=list.get(id);
      });
    }
    function slice(layer){
      if(layer==='ground')return null;
      if(layer==='stakes')return fence;
      if(layer==='weather')return signal;
      if(fort)return ['props','walk'].includes(layer)?quarters:base;
      if(layer==='base')return base;
      if(layer==='roof')return roof;
      if(layer==='high')return summit;
      return quarters;
    }
    model.updateMatrixWorld(true);
    model.traverse(node=>{
      const layer=node.userData.layer;if(!layer)return;
      const plane=slice(layer),box=new T.Box3().setFromObject(node);
      const axis=plane===roof?'x':'y';
      if(plane)surface(node,plane);
      pieces.push({node,layer,plane,min:box.min[axis],enabled:true});
    });
    surface(now,old);model.add(now);
    const fillTower=fort?null:eras.towerCap(T,model);
    // The stored contact shading belongs to the finished rooms. Blend it in
    // with the rooms so there is no rectangular shadow on the empty ground.
    const terrainPieces=pieces.filter(p=>p.layer==='ground');
    for(const p of terrainPieces)p.at=p.node.position.clone();
    const loess=terrainPieces.find(p=>p.node.name==='Loess_terrace'||p.node.name==='Loess terrace');
    const shade=loess?.node.geometry?.getAttribute('color'),baked=shade?.array.slice();
    let prevAO=-1;
    const result={pieces,advance(t){
      if(!fort){
        hideVisitor(t>0);
        const ground=smooth(.025,.36,t);
        const size=towards(.71,1,ground);
        for(const {node,at} of terrainPieces){
          node.position.set((at.x-.26)*size+towards(-2.5,.26,ground),at.y,(at.z+1.28)*size-towards(2.5,1.28,ground));
          node.scale.set(size,1,size);
        }
        floor.position.set(towards(-2.5,.26,ground),-.573,-towards(2.5,1.28,ground));
        floor.scale.set(36*size,32*size,1);
        const ao=smooth(.276,.45,t);
        if(shade&&ao!==prevAO){
          const plain=shade.normalized?(shade.array instanceof Uint16Array?61500:239):.94;
          for(let i=0;i<shade.array.length;i+=shade.itemSize)
            for(let c=0;c<3;c++)shade.array[i+c]=towards(plain,baked[i+c],ao);
          shade.needsUpdate=true;prevAO=ao;
        }
      }
      const u=smooth(0,fort?.91:.46,t);
      base.constant=towards(-.13,fort?10.3:routeData.plan.shaft.deck+.1,u);
      old.constant=-base.constant;
      now.visible=t<1&&base.constant<(fort?10.14:7.4);
      fillTower?.(base.constant);
      quarters.constant=fort?towards(-.25,9.27,smooth(.19,.88,t)):towards(-.26,2.93,smooth(.28,.693,t));
      roof.constant=towards(-3.89,9.5,smooth(.695,.85,t));
      summit.constant=towards(2.49,10.65,smooth(.74,.93,t));
      signal.constant=towards(fort?8.58:9.42,fort?14.2:13.48,smooth(.88,1,t));
      // At the end remove all section limits, including buried foundations.
      fence.constant=towards(-.24,1.56,smooth(.51,.85,t));
      if(t===1)for(const plane of [base,quarters,roof,summit,signal,fence])plane.constant=60;
      for(const {node,enabled,plane,min} of pieces){
        node.visible=enabled&&(!plane||t>0&&plane.constant>=min);
      }
    }};
    return result;
  }
  let garrison,dutyLoad;
  function visitDuty(key){
    if(!garrison||!walk()||age!==1)return;
    const [n,p,t]=garrison.meet(key);
    activate('walk',n);
    eye.splice(0,3,...p);
    yaw=Math.atan2(t[0]-p[0],t[1]-p[1]);
    pitch=Math.atan2(t[2]-p[2],Math.hypot(t[0]-p[0],t[1]-p[1]));
    garrison.describe(key);
    layers();
    if(['ji','bow','jian','turn'].includes(key)){
      history.replaceState(null,'','#frontier/practice/'+key+($('bones').checked?'/bones':''));
    }
  }
  all('[data-duty]').forEach(button=>button.onclick=()=>visitDuty(button.dataset.duty));
  $('bones').addEventListener('change',()=>{
    const practice=location.hash.match(/^#frontier\/practice\/(ji|bow|jian|turn)(?:\/bones)?$/);
    if(practice)history.replaceState(null,'','#frontier/practice/'+practice[1]+($('bones').checked?'/bones':''));
  });
  let assembly,age=0,travelFrame=0,lastPanel='',lastDownload='',direction=1;
  function downloadLink(){
    const key=age===0?(onTrail()?'present':atFort()?'enclosure':'ruin'):age===1&&onTrail()&&$('people').checked?'animated':id;
    if(lastDownload===key)return;
    lastDownload=key;
    $('download').href=offline?blobURLs[key]:paths[key];
    $('download').download={animated:'Han-frontier.glb',present:'Dunhuang-ruins-walk.glb',frontier:'Dunhuang-frontier-walk.glb',station:'T-XIII-watch-station.glb',fort:'T-XIV-Small-Fangpan.glb',
      ruin:'Dunhuang-tower-ruin.glb',enclosure:'Small-Fangpan-ruin.glb'}[key];
    $('download').title=age===0?'Download the present-day study':key==='animated'?'Download the Han landscape with animated soldiers':'Download the complete reconstruction';
    $('download').setAttribute('aria-label',$('download').title);
    $('download').hidden=false;
  }
  function clockLabel(){
    $('playIcon').textContent=travelFrame?'Ⅱ':age===1?'↶':'▶';
    $('playLabel').textContent=travelFrame?'Pause':age===1?'Back to today':age===0?'Travel back':'Continue';
  }
  function pauseTravel(){
    if(travelFrame)cancelAnimationFrame(travelFrame);
    travelFrame=0;clockLabel();
  }
  let toastTimer;
  const welcomed=new Set();
  function introduction(){
    const key=(current()?'now':'han')+stop;
    const messages={
      now4:['Small Fangpan · Yumen Pass','Walk through the gate. Can you find a second way out?'],
      now0:['Tower ruin · Dunhuang','Walk straight ahead to duck through the opening. We imagined the path inside.'],
      now1:['Walk through the mound','Move forward. The camera ducks for you. Only this end is visible in the photo.'],
      han0:['Watch station · Han era','Use the left door beside the tower. Walk straight ahead to climb the stairs.'],
    };
    const el=$('welcome'),line=messages[key];
    el.hidden=!(walk()&&line&&!welcomed.has(key));
    if(!el.hidden){
      el.querySelector('b').textContent=line[0];
      el.querySelector('span').textContent=line[1];
      welcomed.add(key);
    }
  }
  function notifyWalk(text){
    $('walkNotice').textContent=text;$('walkNotice').hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('walkNotice').hidden=true,3400);
  }
  function clearForChange(){
    const point=walk()?eye:lastWalk?.eye;
    if(!point)return;
    const shared=eras.shared(point,(x,y)=>hanHeight(x,y,routeData.ground(x,y)));
    const moved=Math.hypot(...point.map((v,i)=>v-shared[i]))>.37;
    if(moved){
      const high=point[2]>6;
      const byDoor=shared[1]===routeData.plan.passage.landing[1];
      point.splice(0,3,...shared);
      if(high){if(walk())pitch=.055;else lastWalk.pitch=.055;}
      if(byDoor){
        if(walk()){yaw=0;pitch=.085;zoom=1;}
        else Object.assign(lastWalk,{yaw:0,pitch:.085,zoom:1});
      }
      notifyWalk(byDoor?'The Han base is solid. Walk straight ahead for the stairs.':'Moved to nearby ground that stays clear in both views.');
    }
    if(lastWalk&&!walk()){
      lastWalk.stop=eras.nearest(...point.slice(0,2),current());
      lastWalk.place='';
    }
  }
  // From the untouched starting point, face the passage in Today and
  // the quarters in the reconstruction. Preserve a student's own bearing.
  function frameOpening(previous){
    if(!walk())return;
    const [,,p,t]=eras.today.stops[0];
    if(Math.hypot(eye[0]-p[0],eye[1]-p[1])>.001)return;
    const dx=t[0]-p[0],dy=t[1]-p[1];
    const a=Math.atan2(dx,dy),b=Math.atan2(t[2]-p[2],Math.hypot(dx,dy));
    const yawAt=v=>towards(a,0,smooth(.18,.76,v));
    const pitchAt=v=>towards(b,Math.atan2(3.55-p[2],-p[1]),smooth(.18,.76,v));
    if(Math.abs(yaw-yawAt(previous))<.0001&&Math.abs(pitch-pitchAt(previous))<.0001){
      yaw=yawAt(age);pitch=pitchAt(age);
    }
  }
  function walkTime(previous,updateURL){
    const final=age===1||age===0;
    if(previous!==age){$('welcome').hidden=true;frameOpening(previous);}
    if(previous!==age&&(previous===0||previous===1)){
      const outsideBack=previous===0&&walk()&&eye[1]>8.2&&eye[1]<13.75&&
        Math.abs(eye[0]-eras.passage.center(eye[1]))<1.2&&Math.abs(yaw-eras.passage.yaw)<.13;
      land();clearForChange();
      if(outsideBack){yaw=-Math.PI;pitch=.39;}
    }
    const changed=final&&(age===0)!==current();
    if(changed){
      spec=age===0?eras.today:sites.frontier;
      stop=walk()?eras.nearest(eye[0],eye[1],current()):0;
      if(!walk()&&lastWalk){
        lastWalk.stop=eras.nearest(lastWalk.eye[0],lastWalk.eye[1],current());
        lastWalk.place='';
      }
      rebuildStops();
      if(age===1&&walk()&&stop===0&&eye[1]<-6.14)introduction();
    }
    const phase=age===0?'Today':age===1?'Han era':age<.3?'Rebuilding':age<.56?'Raising walls':age<.82?'Restoring': 'Adding defenses';
    const token='frontier/'+mode+'/'+phase;
    if(token!==lastPanel){
      lastPanel=token;
      $('period').textContent=phase;
      $('view').classList.remove('before','exterior');
      if(final){
        const [,name,,,subject,desc]=spec.stops[stop];
        if(changed||previous!==age){
          $('place').textContent=name;
          $('subject').textContent=walk()?subject:spec.map[0];
          $('description').textContent=walk()?desc:spec.map[1];
        }
        document.title=(walk()?name:'Frontier map')+' · '+phase+' | Field Lab';
        fieldControls();
        if(updateURL)remember();
      }else{
        fieldControls();
        $('topic').textContent='Changing time';$('subject').textContent=phase;
        $('description').textContent='Keep an eye on the openings. Watch how the tower, walls and rooms line up with the ruins. The sequence is an illustration.';
      }
    }
    $('time').value=Math.round(age*1000);
    $('time').setAttribute('aria-valuetext',phase);
    $('today').setAttribute('aria-pressed',age===0);
    $('past').setAttribute('aria-pressed',age===1);
    document.body.classList.toggle('changing',!final);
    clockLabel();downloadLink();queue();
  }
  function showTime(t,updateURL=true){
    if(t!==1)finishClimb();
    const previous=age;
    age=clamp(t,0,1);
    assembly.advance(age);renderer.shadowMap.needsUpdate=true;
    const before=age<1,modern=age===0;
    $('enterMap').hidden=before||onTrail();$('stakesLabel').hidden=before;
    if(onTrail()){
      walkTime(previous,updateURL);return;
    }
    document.body.classList.remove('changing');
    $('walkNow').hidden=mode!=='exterior'||age!==0;
    $('view').classList.toggle('before',before);
    $('view').classList.toggle('exterior',mode==='exterior');
    $('timeBar').hidden=mode!=='exterior';
    $('witness').hidden=!before;document.querySelector('.mapBlock').hidden=before;
    $('props').parentElement.hidden=before;
    $('time').value=Math.round(age*1000);
    $('today').setAttribute('aria-pressed',modern);
    $('past').setAttribute('aria-pressed',!before);
    const phase=modern?-1:!before?4:age<.32?0:age<.65?1:age<.84?2:3;
    const token=id+'/'+mode+'/'+phase;
    if(lastPanel!==token){
      lastPanel=token;
      const w=witness[id];
      $('modelTitle').textContent=modern?(atFort()?'Small Fangpan':'Tower ruin'):spec.name;
      $('siteTag').textContent=modern?(atFort()?'Yumen Pass':'Dunhuang')+'  /  Today':spec.tag;
      $('caution').textContent=before?w.note:spec.caution;
      $('time').setAttribute('aria-valuetext',modern?'Today':before?w.steps[phase][0]:'Han era reconstruction');
      if(mode==='exterior'){
        const [title,copy]=modern?['What survives?',w.prompt]:before?w.steps[phase]:spec.exterior;
        $('topic').textContent=modern?'Look closely':before?'Reconstruction  /  '+(phase+1)+' of 4':'Han era  /  Reconstruction';
        $('subject').textContent=title;$('description').textContent=copy;
        $('hint').textContent=before?'Drag to turn the model · Slide to compare':'Drag to orbit · Shift-drag to pan · Pinch or scroll to zoom';
        document.title=spec.name+' · '+(modern?'Today':before?'Restoring the site':'Han era')+' | Field Lab';
      }
      if(updateURL&&mode==='exterior'){
        const h='#'+id+'/'+(modern?'today':before?'restore/'+$('time').value:'exterior');
        if(location.hash!==h)history.replaceState(null,'',h);
      }
    }
    clockLabel();downloadLink();queue();
  }
  function playTravel(dir){
    if(!obj||(!onTrail()&&mode!=='exterior'))return;
    pauseTravel();direction=dir;
    const origin=age,target=dir===1?1:0;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){showTime(target);return;}
    // Drive reconstruction by elapsed time. A per-frame limit can make the
    // transition take over a minute on classroom devices with slow rendering.
    const started=performance.now();
    function advance(t){
      const elapsed=Math.max(0,t-started);
      const next=clamp(origin+direction*elapsed/(dir===1?7700:5000),0,1);
      travelFrame=next===target?0:requestAnimationFrame(advance);
      showTime(next);
    }
    travelFrame=requestAnimationFrame(advance);clockLabel();
  }
  function setTime(value){
    if(!obj||(!onTrail()&&mode!=='exterior'))return;
    pauseTravel();direction=1;showTime(value,onTrail());
    if(onTrail())return;
    const h='#'+id+'/'+(age===0?'today':age===1?'exterior':'restore/'+$('time').value);
    if(location.hash!==h)history.replaceState(null,'',h);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&travelFrame)pauseTravel();});
  $('travel').onclick=()=>{
    if(travelFrame){const d=direction;setTime(age);direction=d;return;}
    playTravel(age===1?-1:age===0?1:direction);
  };
  $('today').onclick=()=>setTime(0);
  $('past').onclick=()=>setTime(1);
  $('time').oninput=e=>setTime(Number(e.target.value)/1000);
  $('time').onpointerdown=pauseTravel;
  $('time').onchange=()=>{if(walk()&&$('time').matches(':focus:not(:focus-visible)'))stage.focus({preventScroll:true});};
  $('welcome').onclick=()=>$('welcome').hidden=true;
  $('openPhoto').onclick=()=>{
    pauseTravel();$('fullPhoto').src=$('real').src;$('fullPhoto').alt=$('real').alt;
    $('fullCredit').textContent=$('photoCredit').textContent;$('photoDialog').showModal();
  };
  $('photoDialog').querySelector('.x').onclick=()=>$('photoDialog').close();
  const binary={};
  async function unpack(key){
    const source=$(key+'GLB');
    let zipped;
    if(source.dataset.parts){
      // The public Field Lab page requests just the layers this visit needs.
      const pieces=source.dataset.parts.split(' ');
      const payloads=await Promise.all(pieces.map(async file=>{
        const response=await fetch(file);
        if(!response.ok)throw new Error('Missing scene data for '+key);
        return response.blob();
      }));
      zipped=new Blob(payloads);
    }else{
      const raw=atob(source.textContent.trim()),buf=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i);
      zipped=new Blob([buf]);
    }
    return new Response(zipped.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  async function getScene(key){
    let bytes;
    if(offline){
      bytes=await unpack(key);
      const type='model/gltf-binary',file=new Blob([bytes],{type});
      blobURLs[key]=URL.createObjectURL(file);
      if(key==='frontier'||key==='garrison'){
        binary[key]=file.slice(28+new DataView(bytes).getUint32(12,true));
        if(binary.frontier&&binary.garrison&&!blobURLs.animated){
          const header=await unpack('animatedHeader');
          blobURLs.animated=URL.createObjectURL(new Blob([header,binary.frontier,binary.garrison],{type}));
        }
      }
    }else{
      const r=await fetch(paths[key]);if(!r.ok)throw new Error('Missing model');bytes=await r.arrayBuffer();
    }
    const gltf=await new Promise((ok,fail)=>new T.GLTFLoader().parse(bytes,'',ok,fail));
    if(key==='garrison')return gltf;
    if(key==='frontier')batchBuildings(gltf.scene);
    addInstancing(gltf.scene);
    gltf.scene.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;
      if(m.material.map)m.material.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());}});
    return gltf.scene;
  }
  function queue(){if(!frame)frame=requestAnimationFrame(draw);}
  function layers(){
    if(!obj)return;
    const hide=new Set();
    if(atFort()){
      if(mode==='cutaway')hide.add('foreground');
      if(mode==='plan'||mode==='cutaway')hide.add('weather');
    }else if(mode==='cutaway'||mode==='plan')for(const g of ['roof','upper','high','weather','gate'])hide.add(g);
    if(!$('stakes').checked)hide.add('stakes');
    if(!$('props').checked)for(const g of ['props','weather'])hide.add(g);
    for(const piece of assembly.pieces){
      piece.enabled=!hide.has(piece.layer)&&!(hide.has('upper')&&/niche|seal_pots|stored_tablets/i.test(piece.node.name));
    }
    assembly.advance(age);
    if(onTrail()){setFieldLight();floor.visible=false;backdrop(walk());queue();return;}
    const ext=atFort()?30:18;
    sun.position.copy(atFort()?world(-21,-12,37):world(8,-19,22));
    sun.target.position.copy(atFort()?world(0,0,0):world(2,-1,2));sun.target.updateMatrixWorld();
    Object.assign(sun.shadow.camera,{left:-ext,right:ext,bottom:-ext,top:ext,near:.1,far:95});sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00018;sun.shadow.normalBias=atFort()?.026:.014;
    renderer.shadowMap.needsUpdate=true;
    if(atFort()){floor.position.set(0,-.944,0);floor.scale.set(43,46.44,1);}
    floor.visible=!walk()&&mode!=='plan';
    backdrop(walk());
    queue();
  }
  async function choose(key,view='today',n=0){
    finishClimb();
    pauseTravel();
    if(!Object.hasOwn(sites,key))key='station';
    const modern=key==='frontier'&&(view==='today'||view==='nowmap');
    if(key==='frontier'){
      view=view==='walk'||view==='today'?'walk':'map';
      if(modern&&view==='walk'&&!Number.isInteger(n))n=4;
    }
    if(key!=='frontier'&&view==='walk')return choose('frontier','walk',(key==='fort'?routeData.fortStart:routeData.roomStart)+(sites[key].stops[n]?n:0));
    const ticket=++rq;
    if(key!==id||!obj){
      release();$('welcome').hidden=true;id=key;spec=modern?eras.today:sites[id];
      if(onTrail())age=modern?0:1;
      lastWalk=null;showGuide(false);
      $('load').textContent='Loading '+spec.name+'…';
      if(obj)scene.remove(obj);obj=null;
      $('download').hidden=true;lastDownload='';$('timeBar').hidden=true;
      all('[data-site]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.site===id));
      try {
        if(!cache.has(key)){
          const now=key==='fort'?'enclosure':'ruin';
          if(onTrail())cache.set(key,Promise.all([getScene(key),getScene('present')]).then(([model,now])=>({model,assembly:fieldAssembly(model,now)})));
          else cache.set(key,Promise.all([getScene(key),getScene(now)]).then(([model,modern])=>({
            model,assembly:assemble(key,model,modern)
          })));
        }
        if(!dutyLoad)dutyLoad=getScene('garrison').then(asset=>window.createGarrison(T,scene,asset,renderer,queue))
          .catch(error=>{dutyLoad=null;throw error;});
        const [result,cast]=await Promise.all([cache.get(key),dutyLoad]);
        garrison=cast;
        if(ticket!==rq)return;
        obj=result.model;assembly=result.assembly;scene.add(obj);$('load').textContent='';
      }catch(error){
        cache.delete(key);if(ticket!==rq)return;
        console.error(error);$('load').textContent='The model could not be loaded. ';
        const retry=document.createElement('button');retry.textContent='Try again';retry.onclick=()=>choose(key,modern?(view==='map'?'nowmap':'today'):view,n);$('load').append(retry);return;
      }
      if(!onTrail())sitePhoto(id);
      $('modelTitle').textContent=spec.name;$('siteTag').textContent=spec.tag;$('mapMeta').textContent=spec.plate;$('caution').textContent=spec.caution;
      if(!onTrail())rebuildStops();
    }
    if(onTrail()){
      if(current()!==modern||inTime())lastWalk=null;
      spec=modern?eras.today:sites.frontier;age=modern?0:1;
      rebuildStops();
    }
    activate(view,n);
  }
  function activate(view,n=0,resuming=false){
    if(!obj)return;
    finishClimb();
    $('walkNotice').hidden=true;
    if(view==='walk'&&!onTrail())return choose('frontier','walk',(atFort()?routeData.fortStart:routeData.roomStart)+n);
    garrison?.dismiss();
    pauseTravel();lastPanel='';
    if(!inTime())direction=1;
    land();showGuide(false);
    if(!resuming&&onTrail()&&view==='walk'&&inTime())showTime(current()?0:1,false);
    stop=Number.isInteger(n)&&spec.stops[n]?n:0;mode=onTrail()?(view==='walk'?'walk':'map'):['exterior','plan','cutaway'].includes(view)?view:'exterior';
    zoom=1;pan.set(0,0,0);release();
    const [label,name,p,t,subject,desc]=spec.stops[stop];
    if(walk()){
      eye.splice(0,3,...p);yaw=Math.atan2(t[0]-p[0],t[1]-p[1]);pitch=Math.atan2(t[2]-p[2],Math.hypot(t[0]-p[0],t[1]-p[1]));
    }else if(groundMap()){
      if(vicinity!==0)drawPlan(0);
      yaw=0;pitch=(flat?89.999:48)*rad;
    }else{
      yaw=(mode==='plan'?0:atFort()?-128:mode==='cutaway'?26:35)*rad;
      pitch=(mode==='plan'?89.999:mode==='cutaway'?atFort()?43:56:atFort()?32:25)*rad;
    }
    $('view').classList.toggle('walk',walk());
    $('povNav').hidden=!walk();$('pad').hidden=true;
    $('place').textContent=name;
    $('hint').textContent=walk()?'Drag to look · Move with arrows or WASD':mode==='plan'?'North up · Drag to pan · Pinch to zoom':'Drag to orbit · Shift-drag to pan · Pinch or scroll to zoom';
    $('topic').textContent=walk()?spec.name+'  /  '+label:'Han frontier  /  '+mode;
    $('subject').textContent=walk()?subject:spec[mode][0];
    $('description').textContent=walk()?desc:spec[mode][1];
    all('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===mode));
    all('[data-stop]').forEach(el=>el.setAttribute('aria-pressed',walk()&&Number(el.dataset.stop)===stop));
    document.title=spec.name+' · '+(walk()?name:mode)+' | Field Lab';
    introduction();
    if(onTrail()){
      if(walk())lastWalk=null;
      remember();showTime(age,false);layers();queue();return;
    }
    const time=view==='today'?0:view==='restore'&&Number.isFinite(n)?clamp(n/1000,0,1):1;
    const h='#'+id+'/'+(time===0?'today':time<1?'restore/'+Math.round(time*1000):mode);
    if(location.hash!==h)history.replaceState(null,'',h);
    fieldControls();
    showTime(time,false);layers();queue();
  }


  // Budget the first-person canvas in physical pixels. A high-density screen
  // otherwise quadruples the work on every step. Keep native-sized controls
  // and the full-resolution map, and never resize on individual key presses.
  let bufferWidth=0,bufferHeight=0,bufferScale=0;
  function fitCanvas(w,h){
    const scale=Math.min(devicePixelRatio,2,walk()?Math.sqrt(1600000/(w*h)):2);
    if(w===bufferWidth&&h===bufferHeight&&scale===bufferScale)return;
    renderer.setDrawingBufferSize(w,h,scale);
    bufferWidth=w;bufferHeight=h;bufferScale=scale;
  }
  // Advance the eye and the animation mixer from the same display timestamp.
  // A sleeping tab or a long stall must not teleport the viewer on resumption.
  function draw(now){
    frame=0;if(!obj)return;const w=stage.clientWidth,h=stage.clientHeight;
    if(!w||!h)return;const aspect=w/h;
    const dt=frameTime===null?0:clamp((now-frameTime)/1000,0,1/15);
    frameTime=now;
    if(motion)move(dt);
    $('view').classList.toggle('closeup',!walk()&&zoom>1.27);
    garrison?.update(id,mode,age,eye,$('props').checked,dt);
    updateLadderButton();
    const changing=mode==='exterior'&&age<1;
    fitCanvas(w,h);
    const q=changing?1-smooth(0,.74,age):0;
    const early=changing&&!atFort()?1-smooth(.025,.36,age):0;
    const az=yaw-rad*q*(atFort()?9:44),el=clamp(pitch-rad*q*(atFort()?13:12),.048,1.57);
    const along=Math.cos(walk()?pitch:el),sin=Math.sin(az),cos=Math.cos(az);
    if(walk()){
      // Keep a consistent walking lens through the opening and across eras.
      pov.aspect=aspect;pov.fov=clamp((aspect<1?85:67)/zoom,30,98);pov.updateProjectionMatrix();
      pov.position.copy(world(eye[0],eye[1],eye[2]+(flight?.offset||0)));pov.lookAt(pov.position.clone().add(world(sin*along,cos*along,Math.sin(pitch))));
      if(onTrail()&&Math.hypot(eye[0]-sun.target.position.x,eye[1]+sun.target.position.z)>13)setFieldLight();
      const underground=current()&&eras.passage.near(eye[0],eye[1]);
      const room=underground||eye[2]<2.26&&!current()&&zone()===1;
      bounce.position.copy(pov.position).add(world(.19*sin,.19*cos,.22));bounce.intensity=underground?.72:room?1.8:0;
      fill.intensity=room?1.54:1.78;rim.intensity=room?.16:.45;
      placeOnPlan();
      const label=localFort()?'Fort in 3D':'Station in 3D';
      if($('backModel').textContent!==label)$('backModel').textContent=label;
      renderer.render(scene,pov);
    }else{
      bounce.intensity=0;fill.intensity=1.71;rim.intensity=.48;
      const map=mode==='plan',isCut=mode==='cutaway';
      const focus=groundMap()?world(52,3,0):atFort()?world(0,0,map?0:3.6):world(.26,1.28,map?0:isCut?3.26:4.64);
      if(changing&&!atFort())focus.set(.26-2.76*early,4.64-1.12*q,-1.28-1.22*early);
      focus.add(pan);const distance=groundMap()?257:atFort()?72:40;
      ortho.position.copy(world(sin*along,-cos*along,Math.sin(el)).multiplyScalar(distance)).add(focus);
      ortho.lookAt(focus);ortho.updateMatrixWorld();
      // Refit the visible, fully rotated structure. The upper and lower margins clear the controls.
      const wx=groundMap()?161:atFort()?(map?39:48):(map?29.8:34.5-12*early);
      const wy=groundMap()?(flat?186:137):atFort()?(map?39:36-5*q):(map?25.8:isCut?27.8:24.3-5.7*q-4.2*early);
      const cap=groundMap()?Math.min(45,h*.114):Math.min(72,h*.14);
      const foot=groundMap()?Math.min(124,h*.26):mode==='exterior'?Math.min(h*.323,(w<620?116:151)-q*45):Math.min(94,h*.204);
      const avail=h-cap-foot;
      span=Math.max(wx/(aspect*.94),wy*h/avail)/zoom;
      const v=(foot-cap)*span*.5/h;
      Object.assign(ortho,{left:-span*aspect*.5,right:span*aspect*.5,top:span*.5-v,bottom:-span*.5-v});ortho.updateProjectionMatrix();
      const meters=groundMap()?20:atFort()?5:2;
      if(groundMap())projectPins(w,h);
      $('scale').firstElementChild.textContent=meters+' m';$('scale').lastElementChild.style.width=(h*meters/span)+'px';
      renderer.render(scene,ortho);
    }
    if(groundMap()&&lastWalk)$('here').setAttribute('transform','translate('+(67+lastWalk.eye[0])+' '+(100-lastWalk.eye[1])+') rotate('+lastWalk.yaw/rad+')');
    $('here').style.display=walk()||(groundMap()&&lastWalk)?'':'none';
  }
  // Walkable rectangles use the same east/north metre coordinates as the model.
  // Stairs use a continuous eye path, while the underlying individual treads stay visible.
  function hanHeight(x,y,z){
    return routeData.height(x,y,z,$('stakes').checked,$('props').checked,(a,b,f)=>localHeight(a,b,f,z));
  }
  function height(x,y){
    if(age===0)return eras.height(x,y);
    const then=hanHeight(x,y,eye[2]);
    if(age===1)return then;
    const now=eras.height(x,y);
    if(Math.abs(then-now)<.4)return now+(then-now)*age;
  }
  function localHeight(x,y,fort,level=eye[2]){
    const within=(a,b,c,d)=>x>=a&&x<=b&&y>=c&&y<=d;
    if(fort){
      if(level>8.58 && within(-9.97,9.97,-11.04,11.04)&&!within(-8.72,8.72,-8.94,8.94))return 10.249;
      if(within(6.58,7.68,-9.12,4.78))return 1.599+8.65*clamp((4.745-y)/12.65,0,1);
      if(level>8.58)return;
      if(within(-7.72,7.72,-7.89,7.82)&&!within(5.942,8.1,-8,4.756)){
        // Straw target and easel against the west wall, local to the fort.
        if($('people').checked&&within(-7.7,-6.10,1.63,3.37))return;
        if($('props').checked&&(within(-5.6,.26,-8.2,-6.23)||within(2.82,5.7,-8,-5.83)||within(-7.86,-5.61,-4.81,-2.25)))return;
        return 1.60;
      }
      if(within(-15.8,-7.68,-.741,.741)||within(-15.8,-12.25,-10.4,10.4))return 1.60;
      return;
    }
    if(level>8)return within(-7.135,2.135,-2.155,7.155)?11.13:undefined;
    if(within(4.14,4.58,-1.56,.782))return 1.52+2.59*clamp((y+1.56)/2.26,0,1);
    if(level>3.75){
      if((within(4.14,8.65,.73,1.689)||within(5.032,8.65,-5.405,.773)||within(-3.032,8.65,-5.405,-3.675)||within(3.795,8.65,-4,-1.818)))return 4.11;
      return;
    }
    if(within(-2.97,8.916,-7.628,-6.745)||within(3.85,5.6,-7.48,-6.045)||within(6.366,7.72,-7.48,-6.01)||
       within(4.35,5.066,-6.41,-4.98)||within(6.79,7.52,-6.42,-5.01))return 1.54;
    if(within(4.177,5.723,-5.21,-1.7)||within(4.14,4.56,-1.86,-1.54)||within(5.405,5.883,-2.04,-.717)||
       within(5.439,8.406,-.81,1.422)||within(2.142,4.69,-4.277,-3.897)||
       within(-2.829,2.38,-5.206,-4.12)||within(6.674,8.418,-5.228,-1.716)){
      if($('props').checked&&(
         within(5.619,7.62,.196,1.31)||within(7.293,8.62,.791,1.72)||within(7.799,8.69,-.875,.09)||
         within(-2.91,-1.731,-5.5,-3.92)||within(-1.68,2.01,-4.70,-3.91)||within(5.353,5.939,-4.229,-3.064)||
         within(7.294,8.625,-4.03,-1.59)||within(7.35,8.58,-5.39,-4.438)))return;
      return 1.495;
    }
  }
  let motion=false,frameTime=null,flight=null,fast=false,pressAt=-Infinity;
  document.addEventListener('visibilitychange',()=>{frameTime=null;});
  const joy={x:0,y:0,id:null};
  const forwardKey=k=>k==='KeyW'||k==='ArrowUp';
  // Ladder travel is separate from walking and jumping. The ground checker
  // only accepts the two landings, never an intermediate point on the rails.
  let climbing=null;
  function ladderDirection(){
    return obj&&onTrail()&&walk()&&age===1&&!travelFrame&&!flight&&!climbing
      ?routeData.ladder.direction(eye):0;
  }
  function updateLadderButton(){
    const dir=ladderDirection(),btn=$('climb');
    if(btn.hidden===Boolean(dir))btn.hidden=!dir;
    if(dir&&btn.dataset.direction!==String(dir)){
      btn.dataset.direction=String(dir);
      const label=dir>0?'Climb up':'Climb down';
      btn.querySelector('span').textContent=label;
      btn.title=label+' the ladder (F)';
    }
  }
  function ladderPose(t){
    const p=routeData.ladder.pose(climbing.from,climbing.dir,t);
    eye.splice(0,3,...p.eye);yaw=p.yaw;pitch=p.pitch;zoom=p.zoom;
    queue();
  }
  function finishClimb(){
    if(!climbing)return;
    cancelAnimationFrame(climbing.frame);
    ladderPose(1);climbing=null;
    document.body.classList.remove('onLadder');
    followWalk();updateLadderButton();
  }
  function useLadder(){
    const dir=ladderDirection();
    if(!dir||document.body.classList.contains('guideOpen'))return;
    release();garrison?.dismiss();
    $('welcome').hidden=true;$('walkNotice').hidden=true;
    stage.focus({preventScroll:true});
    const from={eye:[...eye],yaw,pitch,zoom},started=performance.now();
    climbing={dir,from,frame:0};
    document.body.classList.add('onLadder');updateLadderButton();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){finishClimb();return;}
    function step(now){
      const u=clamp((now-started)/4600,0,1);
      if(u>=1){finishClimb();return;}
      ladderPose(u);
      climbing.frame=requestAnimationFrame(step);
    }
    climbing.frame=requestAnimationFrame(step);
  }
  function hitsLadder(x,y){
    const dir=ladderDirection();
    if(!dir)return false;
    // Include the space between the rungs so the touch target is generous.
    const r=stage.getBoundingClientRect(),cast=new T.Raycaster();
    cast.setFromCamera({x:2*(x-r.left)/r.width-1,y:1-2*(y-r.top)/r.height},pov);
    const ladder=routeData.ladder;
    const plane=new T.Plane(new T.Vector3(1,ladder.rail(0)-ladder.rail(1),0),-ladder.rail(0)).normalize();
    const p=cast.ray.intersectPlane(plane,new T.Vector3());
    const {foot,top}=routeData.plan.ladder;
    // The deck hides the lower rungs from someone standing at the top.
    return p&&Math.abs(p.z+foot[1])<.49&&p.y>(dir<0?routeData.plan.shaft.deck:foot[2]-.02)&&p.y<top[2]+.05;
  }
  $('climb').onclick=useLadder;
  function wake(){
    if(!frame&&!motion)frameTime=performance.now();
    motion=true;queue();
  }
  function takeOff(){
    if(!walk()||climbing||flight||!obj||document.body.classList.contains('guideOpen'))return;
    if(current()&&eras.passage.near(...eye))return;
    const limited=!current()&&zone()===1&&eye[2]<3.1;
    flight={offset:0,feet:eye[2],v:limited?2.25:4.2};
    $('leap').classList.add('air');wake();
  }
  function land(){flight=null;$('leap').classList.remove('air');}
  $('leap').onclick=takeOff;
  const stick=$('joystick'),handle=stick.firstElementChild;
  function steer(e){
    if(e.pointerId!==joy.id)return;
    const b=stick.getBoundingClientRect(),dx=e.clientX-b.left-b.width*.5,dy=e.clientY-b.top-b.height*.5;
    const r=b.width*.328,u=Math.max(r,Math.hypot(dx,dy));
    joy.x=dx/u;joy.y=-dy/u;
    handle.style.transform='translate('+r*joy.x+'px,'+(-r*joy.y)+'px)';
    wake();
  }
  function stopStick(){joy.id=null;joy.x=joy.y=0;handle.style.transform='';}
  stick.onpointerdown=e=>{
    if(climbing||joy.id!==null)return;
    stick.setPointerCapture(e.pointerId);joy.id=e.pointerId;steer(e);
  };
  stick.onpointermove=steer;
  stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{if(e.pointerId===joy.id)stopStick();};
  stick.oncontextmenu=e=>e.preventDefault();
  // Update the caption upon entering a room without moving the camera.
  function followWalk(){
    const [x,y,z]=eye,[fx,fy]=routeData.plan.fort;
    const a=zone(),dx=x-fx,dy=y-fy;
    let next=stop;
    if(inTime())return;
    if(current()){
      next=eras.nearest(x,y,true);
      sitePhoto(localFort()?'fort':'station');
    }else if(a===1){
      next=routeData.roomStart+(z>8?5:z>2.6||x<4.7&&y>-1.7?4:y>-.91||y>-1.7&&x>5.34?1:x<3.55?2:x>6.3?3:0);
    }else if(a===2){
      next=routeData.fortStart+(z>9.85?3:dx>6&&dy<5?2:dx<-7.6?1:dy>5.65&&Math.abs(dx)<3?4:0);
    }else if(stop>=routeData.roomStart)next=localFort()?4:0;
    else if(Math.hypot(x-106,y-79)<8)next=6;
    else if(y< -41&&x<24&&x> -24)next=7;
    else if(x<46&&y>4&&y<17)next=2;
    else if(Math.abs(x-59.5)<8&&y>-25&&y<16)next=3;
    else if(x>77&&x<92&&Math.abs(dy)<2.3)next=4;
    else if(x> -1.6&&x<8.4&&y< -6&&y> -17)next=0;
    else if(Math.hypot(x-spec.stops[stop][2][0],y-spec.stops[stop][2][1])>9){
      if($('place').textContent!=='Free walk'){
        $('place').textContent='Free walk';$('topic').textContent='Han frontier';
        $('subject').textContent='Find your way';
        $('description').textContent='The blue arrow shows which way you are facing. The marked path runs east to the fort and west to the watch station. Open the map to choose a stop.';
        all('[data-stop]').forEach(b=>b.setAttribute('aria-pressed','false'));
      }
      return;
    }else if($('place').textContent==='Free walk')return;
    if(next===stop&&$('place').textContent!=='Free walk')return;
    stop=next;
    const [label,name,,,title,text]=spec.stops[stop];
    $('topic').textContent=(current()?'Today':['On the trail','Watch station','Small Fangpan'][a])+'  /  '+label;
    $('place').textContent=name;
    $('subject').textContent=title;$('description').textContent=text;
    all('[data-stop]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.stop)===stop));
    document.title=spec.name+' · '+name+' | Field Lab';
    remember();
  }
  function move(dt){
    if(!walk()||climbing||!obj||(!keys.size&&!flight&&joy.id===null)){
      motion=false;document.body.classList.remove('running');return;
    }
    const dir=(...names)=>Number(names.some(k=>keys.has(k)));
    yaw+=(dir('KeyE')-dir('KeyQ'))*dt*1.43;
    const forward=dir('KeyW','ArrowUp')-dir('KeyS','ArrowDown')+joy.y;
    const across=dir('KeyD','ArrowRight')-dir('KeyA','ArrowLeft')+joy.x;
    const nearStation=eye[0]>-7&&eye[0]<13.1&&eye[1]>-10&&eye[1]<7.6;
    const nearFort=Math.abs(eye[0]-104)<16.5&&Math.abs(eye[1]+4)<17.8;
    const run=hasty||fast||Math.hypot(joy.x,joy.y)>.92||dir('ShiftLeft','ShiftRight');
    document.body.classList.toggle('running',!!(run&&(forward||across)));
    const ducking=current()&&eras.passage.near(...eye);
    const speed=ducking?(run?2.7:1.8):nearStation&&!current()?(run?2.95:1.73):nearFort?(run?5.4:3.42):run?9:4.65;
    const rate=speed*dt/Math.max(1,Math.hypot(forward,across));
    if(forward||across||dir('KeyQ','KeyE'))$('welcome').hidden=true;
    let dx=(forward*Math.sin(yaw)+across*Math.cos(yaw))*rate;
    const dy=(forward*Math.cos(yaw)-across*Math.sin(yaw))*rate;
    // Keep straight keyboard and thumbstick movement centered under the
    // low arch. Looking around, turning back or strafing stays unrestricted.
    if(ducking&&forward&&Math.abs(across)<.24&&Math.abs(Math.sin(yaw-eras.passage.yaw))<.32){
      const offset=eras.passage.center(eye[1]+dy)-eye[0];
      dx=clamp(offset,dx-rate*.59,dx+rate*.59);
    }
    const crest=z=>nearFort?clamp((z-7.5)/2.74,0,1):nearStation?clamp((z-3.16)/.95,0,1):0;
    const before=crest(eye[2]);
    // Subdivide long frames to keep steps continuous and prevent skipping past walls.
    const steps=Math.ceil(Math.hypot(dx,dy)/.043);
    for(let i=0;i<steps;i++)for(const [x,y] of [[dx/steps,0],[0,dy/steps]]){
      if(!(x||y))continue;
      const next=height(eye[0]+x,eye[1]+y);
      if(next!==undefined&&Math.abs(next-eye[2])<.42){eye[0]+=x;eye[1]+=y;eye[2]=next;}
    }
    if(age===1&&nearStation&&before<1&&crest(eye[2])===1){
      notifyWalk('The ladder is on your left. Choose Climb up to reach the lookout.');
    }
    // Bring the horizon back into view as the stair levels out.
    pitch=clamp(pitch-(crest(eye[2])-before)*(nearFort?.57:.48),-1.45,1.565);
    if(flight){
      flight.feet+=flight.v*dt-4.905*dt*dt;
      flight.v-=9.81*dt;
      flight.offset=Math.max(0,flight.feet-eye[2]);
      if(!current()&&zone()===1&&eye[2]<3.1)flight.offset=Math.min(.29,flight.offset);
      if(flight.feet<=eye[2]&&flight.v<0)land();
    }
    if(current()&&eras.passage.near(...eye)&&flight)land();
    if(forward||across)followWalk();
    queue();
  }
  function start(key){
    if(!walk()||climbing)return;
    if(forwardKey(key)&&!keys.has(key)){
      const hit=performance.now();fast=hit-pressAt<330;pressAt=hit;
    }
    keys.add(key);wake();
    document.querySelector('[data-key="'+key+'"]')?.classList.add('pressed');
  }
  function end(key){if(forwardKey(key))fast=false;keys.delete(key);document.querySelector('[data-key="'+key+'"]')?.classList.remove('pressed');}
  function release(){finishClimb();fast=false;pressAt=-Infinity;stopStick();land();document.body.classList.remove('running');keys.clear();ptr.clear();drag=null;all('#pad button').forEach(b=>b.classList.remove('pressed'));}
  function zoomBy(q){if(climbing)return;zoom=clamp(q*zoom,walk()?.77:.71,walk()?2.1:groundMap()?9:4);queue();}
  function panBy(x,y){
    const dx=span*x/stage.clientHeight,dy=span*y/stage.clientHeight;
    pan.addScaledVector(new T.Vector3().setFromMatrixColumn(ortho.matrixWorld,0),-dx);
    pan.addScaledVector(new T.Vector3().setFromMatrixColumn(ortho.matrixWorld,1),dy);
    pan.clampLength(0,groundMap()?118:atFort()?21:10);queue();
  }
  function rotate(x,y){
    $('welcome').hidden=true;
    yaw+=x*(walk()?.0045:-.007);
    pitch=clamp(pitch+y*(walk()?-.0045:.006),walk()?-1.45:.092,1.565);queue();
  }
  stage.oncontextmenu=e=>{e.preventDefault();if(walk())takeOff();};
  stage.onpointerdown=e=>{
    if(!obj||climbing)return;
    if(document.body.classList.contains('guideOpen')){showGuide(false);return;}
    if(walk()&&e.button===2)return;
    hit=(groundMap()||walk()&&age===1)&&!ptr.size?[e.clientX,e.clientY]:null;
    stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);drag=null;
  };
  stage.onpointermove=e=>{
    if(!ptr.has(e.pointerId)||!obj)return;
    if(hit&&Math.hypot(hit[0]-e.clientX,hit[1]-e.clientY)>5)hit=null;
    const point=[e.clientX,e.clientY],prior=ptr.get(e.pointerId);ptr.set(e.pointerId,point);
    if(ptr.size>=2){
      const [a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
      if(drag&&drag.d>2){zoomBy(d/drag.d);if(!walk())panBy(x-drag.x,y-drag.y);}
      drag={d,x,y};
    }else{
      const x=point[0]-prior[0],y=point[1]-prior[1];
      if(groundMap()||mode==='plan'||(!walk()&&(e.shiftKey||e.buttons===2)))panBy(x,y);else rotate(x,y);
    }
  };
  stage.onlostpointercapture=stage.onpointerup=stage.onpointercancel=e=>{
    ptr.delete(e.pointerId);drag=null;
    if(hit&&e.type==='pointerup'&&e.button===0){
      if(groundMap())visitPoint(e.clientX,e.clientY);
      else if(hitsLadder(e.clientX,e.clientY))useLadder();
      else if(walk()&&age===1)garrison?.pick(e.clientX,e.clientY,stage,pov,obj);
    }
    hit=null;
  };
  stage.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-clamp(e.deltaY,-130,130)*.0019));},{passive:false});
  $('plus').onclick=()=>zoomBy(1.23);$('minus').onclick=()=>zoomBy(1/1.23);
  function resetView(){
    if(mode==='exterior')activate(age===0?'today':age<1?'restore':'exterior',Math.round(age*1000));
    else activate(mode,stop);
  }
  $('home').onclick=resetView;
  $('expand').hidden=!document.fullscreenEnabled;
  $('expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  $('guide').onchange=()=>{document.body.classList.toggle('noGuide',!$('guide').checked);layers();};
  $('stakes').onchange=()=>{
    document.body.classList.toggle('noStakes',!$('stakes').checked);
    if(!current()&&lastWalk&&$('stakes').checked&&routeData.blocked(lastWalk.eye[0],lastWalk.eye[1],true))lastWalk=null;
    if(walk()&&height(eye[0],eye[1])===undefined)activate('walk',stop);
    else{layers();if(onTrail())fieldControls();}
  };
  $('props').onchange=()=>{layers();if(walk()&&$('props').checked&&height(eye[0],eye[1])===undefined)activate('walk',stop);};
  all('[data-site]').forEach(b=>b.onclick=()=>{if(b.dataset.site==='frontier'){if(walk())overview();else if(!groundMap())choose('frontier',age===0?'nowmap':'map');}else choose(b.dataset.site);});
  all('[data-mode]').forEach(b=>b.onclick=()=>activate(b.dataset.mode,stop));
  $('prev').onclick=()=>activate('walk',(stop+spec.stops.length-1)%spec.stops.length);
  $('next').onclick=()=>activate('walk',(stop+1)%spec.stops.length);
  $('notesBtn').onclick=$('about').onclick=()=>{pauseTravel();release();$('notes').showModal();};
  $('notes').querySelector('.x').onclick=()=>$('notes').close();
  all('[data-key]').forEach(btn=>{
    btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);start(btn.dataset.key);};
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=()=>end(btn.dataset.key);
    btn.oncontextmenu=e=>e.preventDefault();
  });
  addEventListener('blur',release);
  addEventListener('keyup',e=>{if(keys.has(e.code))end(e.code);});
  addEventListener('keydown',e=>{
    if(!obj||$('notes').open||$('photoDialog').open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Escape'&&document.body.classList.contains('guideOpen')){showGuide(false);return;}
    if(e.code==='Escape')garrison?.dismiss();
    if(walk()&&e.code==='Space'&&!e.target.matches('button:focus-visible,input:focus-visible')){
      if(!e.repeat)takeOff();e.preventDefault();return;
    }
    if(e.code==='KeyF'&&ladderDirection()){
      if(!e.repeat)useLadder();e.preventDefault();return;
    }
    if(e.code==='KeyT'&&onTrail()){if(!e.repeat)$('travel').click();e.preventDefault();return;}
    if(e.target===$('time')&&e.code!=='KeyM'&&!/Key[WASDQE]/.test(e.code)){
      if(e.code.startsWith('Arrow')){
        e.preventDefault();setTime(clamp(Math.round(age*1000)+(['ArrowUp','ArrowRight'].includes(e.code)?25:-25),0,1000)/1000);
      }
      return;
    }
    const k=e.code;
    if(k==='KeyM'){ if(!e.repeat)(groundMap()?resume:walk()?overview:startOnMap)();e.preventDefault();return; }
    if(walk()&&/^(ShiftLeft|ShiftRight|Arrow(Up|Down|Left|Right)|Key[WASDQE])$/.test(k)){
      if(document.body.classList.contains('guideOpen'))showGuide(false);
      start(k);e.preventDefault();return;
    }
    const xy={ArrowLeft:[12,0],ArrowRight:[-12,0],ArrowUp:[0,12],ArrowDown:[0,-12]}[k];
    if(xy)(mode==='plan'||groundMap()?panBy:rotate)(...xy);
    else if(k==='Home')resetView();
    else if(k==='Equal'||k==='NumpadAdd')zoomBy(1.12);
    else if(k==='Minus'||k==='NumpadSubtract')zoomBy(.89);
    else return;
    e.preventDefault();
  });
  new ResizeObserver(queue).observe(stage);
  function route(){
    const [key,v,n,overlay]=location.hash.slice(1).split('/');
    if(key==='frontier'&&v==='practice'&&['ji','bow','jian','turn'].includes(n)){
      $('bones').checked=overlay==='bones';
      return choose('frontier','walk',routeData.fortStart).then(()=>visitDuty(n));
    }
    if(!key)return choose('frontier','today',4);
    choose(key,v,Number(n));
  }
  window.addEventListener('hashchange',route);route();
})();
