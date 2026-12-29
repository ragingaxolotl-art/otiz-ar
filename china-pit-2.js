'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const buttons = name => [...document.querySelectorAll('[data-'+name+']')];
  const press = (name,value) => buttons(name).forEach(b => b.setAttribute('aria-pressed',b.dataset[name]===value));
  const stage = $('stage');
  const museumRefs=['qin-15','qin-11','ms721','qin-19'].map(id=>window.chinaLibraryPhotos.find(p=>p.id===id));
  const photos=museumRefs.map(p=>[p.title,p.path]);
  const notes = {
    all:['Four groups','Where do the rows change?',
      'Find the horses in the photograph. Choose Plan and trace the teams of four. Where do horses stand one to a person?',
      'Use the section buttons to isolate a group. Switch off Colour key to test whether you can still recognise it.'],
    archers:['Northeast · Four passages','Who stands at the edge?',
      'Follow one pair of kneeling rows. Look around the outside. How might you distinguish a standing archer from another standing figure?',
      '160 kneeling and 172 standing places. The sketch simplifies the outer ranks. Generic standing figures mark their positions.'],
    chariots:['South · Eight passages','Why leave so much space?',
      'Count the teams across one passage and compare them with the next. What space would four horses and a wheeled vehicle need?',
      'Eight rows of eight. Each team has four horses and three crew positions. These saddled horses and cart frames are temporary.'],
    mixed:['Centre · Three passages','Which pattern repeats?',
      'Follow the blue-green figures to the next cart. Are the gaps the same length? Check both western ends for horses with handlers.',
      'Six, seven and six carts share the passages with 264 infantry and eight cavalry pairs. The gaps are estimates.'],
    cavalry:['North · Three passages','Where is each rider?',
      'Look beside the saddle horses. Count the people standing with them, then trace a line east to a team of four. What changes?',
      '108 horse and handler pairs with six chariots. The handlers stand on the ground. Their exact poses are uncertain.']
  };
  const observations = {
    front:['Look above the helmets.','Horse heads rise behind the soldiers. In the photograph of Pit 3, trace a neck back to a horse’s body. Can you do that here? Check the back view.'],
    angle:['Follow the shared base.','The soldiers stand shoulder to shoulder on a single slab. Compare those tight gaps with the broad earthen partitions visible in the museum photographs.'],
    plan:['Count the positions.','There are six rows of nine positions. A repeated rectangle cannot show the four different groups, the separate passages or the bend in the outline of Pit 2.'],
    back:['Follow the necks down.','Several horse heads merge directly into armoured human torsos. The model creates the impression of horses in the distance, but those forms cannot be separated into usable horse teams.']
  };
  const references={
    all:['pit12','Compare covered and open areas in Pit 2'],
    archers:['mc41','Inspect a kneeling archer'],
    chariots:['qin-15','Compare four horses from Pit 3'],
    mixed:['qin-11','Compare spacing in Pit 1'],
    cavalry:['ms721','Inspect a cavalryman and his horse']
  };
  buttons('photo').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.photo);
    press('photo',String(i));
    $('photo').alt=photos[i][0]; $('photo').src=photos[i][1];
    $('photo-label').textContent=i===4?'FORMATION':i===3?'EXCAVATION':'MUSEUM · PHOTO '+(i+1);
    $('caption').textContent=museumRefs[i].title+' · '+museumRefs[i].creator+' · CC0';
  });
  $('expand').onclick = () => {
    $('photolink').href=museumRefs[Number(document.querySelector('[data-photo][aria-pressed=true]').dataset.photo)].url;$('photolink').hidden=false;
    $('large').src=$('photo').src; $('large').alt=$('photo').alt;
    $('by').textContent=$('caption').textContent;
    $('zoom-photo').showModal();
  };
  $('close').onclick=()=>$('zoom-photo').close();
  buttons('side').forEach(b => b.onclick = () => {
    const key=b.dataset.side;
    press('side',key);
    $('army').src='assets/china/pit-2/army-'+key+'.webp';
    $('army').alt=key+' view of the supplied Meshy army';
    $('finding').textContent=observations[key][0];$('detail').textContent=observations[key][1];
  });
  buttons('photo')[0].click();

  let current='all', cameraMode='angle', coloured=true, view;
  function choose(key,mode='angle') {
    current=key;
    cameraMode=mode;
    press('zone',key);
    ['part','question','cue','limit'].forEach((id,i)=>$(id).textContent=notes[key][i]);
    const [id,label]=references[key];
    const ref=window.chinaLibraryPhotos?.find(p=>p.id===id);
    $('related').hidden=!ref;
    if(ref){
      $('related').textContent=label+' ↗';
      $('related').onclick=()=>{
        $('large').src=ref.path; $('large').alt=ref.title;
        $('by').textContent=ref.title+' · '+ref.creator+' · '+ref.license;
        $('photolink').href=ref.url; $('photolink').hidden=false;
        $('zoom-photo').showModal();
      };
    }
    view?.preset(mode);
  }
  buttons('zone').forEach(b=>b.onclick=()=>choose(b.dataset.zone,cameraMode==='plan'?'plan':'angle'));
  buttons('camera').forEach(b=>b.onclick=()=>{
    if(!view)return;
    const mode=b.dataset.camera;
    if(mode==='close'&&current==='all') choose('archers',mode);
    else view.preset(mode);
  });
  $('tint').onclick=()=>{
    coloured=!coloured;
    $('tint').setAttribute('aria-pressed',coloured);
    $('legend').classList.toggle('muted',!coloured);
    view?.palette();
  };
  const fail=err=>{
    console.warn('Using the still Pit 2 preview',err);
    $('notice').textContent='Still preview · 3D is unavailable on this device.';
    document.querySelector('.panel').classList.add('static');
    $('poster').hidden=false;
    const canvas=stage.querySelector('canvas');if(canvas)canvas.hidden=true;
    buttons('zone').forEach(b=>b.disabled=true);
  };

  async function start() {
    const {glb,units,colours}=window.pit2Study;
    const binary=atob(glb),bytes=new Uint8Array(binary.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
    $('download').href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
    $('download').hidden=false;
    const T=window.AFRAME.THREE;
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    stage.prepend(renderer.domElement);
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.2,600);
    const sun=new T.DirectionalLight(0xfff1d9,2.49);
    const sky=new T.HemisphereLight(0xfff9ed,0xd2a580,1.72);
    sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.normalBias=.025; sun.shadow.bias=-.00016;
    const shadow=new T.Mesh(new T.PlaneGeometry(500,500),new T.ShadowMaterial({opacity:.17}));
    shadow.rotation.x=-Math.PI/2;shadow.position.y=-1.06;shadow.receiveShadow=true;
    scene.add(sun,sun.target,sky,shadow);
    const loaded=await new Promise((ok,no)=>new T.GLTFLoader().parse(bytes.buffer,'',ok,no));
    // Batch repeated mesh/role pairs per unit. The download preserves every
    // transform as an individually editable node, including the 89 cart groups.
    const batches=new Map(), corners=[];
    loaded.scene.updateMatrixWorld(true);
    loaded.scene.traverse(m=>{
      if(!m.isMesh)return;
      const {role,zone,shape}=m.userData,key=zone+'/'+role+'/'+shape;
      // The two wings of the pit leave a large open corner. Fit the actual
      // footprint of the floor slabs and approaches, not its bounding box.
      if (role==='soil'||role==='passage') {
        for (const dx of [-.5,.5]) for (const dz of [-.5,.5]) {
          corners.push([m.position.x+dx*m.scale.x,m.position.z+dz*m.scale.z]);
        }
      }
      if(!batches.has(key)) batches.set(key,{zone,role,shape,geometry:m.geometry,mat:m.material,transforms:[]});
      batches.get(key).transforms.push(m.matrixWorld.clone());
    });
    const meshes=[], centre=new T.Vector3(), offset=new T.Vector3();
    for(const {zone,role,shape,geometry,mat,transforms} of batches.values()){
      const inst=new T.InstancedMesh(geometry,mat.clone(),transforms.length);
      transforms.forEach((m,i)=>inst.setMatrixAt(i,m));
      inst.castShadow=inst.receiveShadow=true;
      inst.frustumCulled=false;
      inst.userData={zone,role,shape,base:mat.color.clone()};
      scene.add(inst);meshes.push(inst);
    }
    let yaw=0, tilt=0, zoom=1, width=1, height=1, span=0, frame=0, focus;
    const clamp=T.MathUtils.clamp, deg=Math.PI/180;
    const close = {
      archers:[102.6,18,12,33,17],chariots:[59.8,62.65,15,51,17],
      mixed:[38.9,36.25,15,37,19],cavalry:[55,19,15,44,17]
    };
    function render(){
      frame=0;
      const [x,z,w,d]=focus, a=yaw*deg,b=tilt*deg;
      const near=cameraMode==='close';
      centre.set(x,near ? .79 : .34,z).add(offset);
      camera.position.set(220*Math.sin(a)*Math.cos(b),220*Math.sin(b),220*Math.cos(a)*Math.cos(b)).add(centre);
      camera.lookAt(centre);
      let X=Math.abs(w*Math.cos(a))+Math.abs(d*Math.sin(a));
      let Y=(Math.abs(w*Math.sin(a))+Math.abs(d*Math.cos(a)))*Math.sin(b)+3.1*Math.cos(b);
      let midX=0,midY=0;
      if(current==='all'&&!near){
        const u=corners.map(([px,pz])=>(px-x)*Math.cos(a)-(pz-z)*Math.sin(a));
        const v=corners.map(([px,pz])=>-((px-x)*Math.sin(a)+(pz-z)*Math.cos(a))*Math.sin(b));
        X=Math.max(...u)-Math.min(...u); Y=Math.max(...v)-Math.min(...v)+3.1*Math.cos(b);
        midX=(Math.max(...u)+Math.min(...u))/2;midY=(Math.max(...v)+Math.min(...v))/2;
      }
      const pad=near?64:width<560?117:135;
      span=Math.max(X/(width-22),Y/(height-pad))*1.02/zoom;
      const right=width*span*.5, top=height*span*.5;
      Object.assign(camera,{left:midX-right,right:midX+right,top:midY+top,bottom:midY-top});
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
    }
    function queue(){ if(!frame)frame=requestAnimationFrame(render); }
    function resize(){
      width=Math.max(125,stage.clientWidth);height=Math.max(145,stage.clientHeight);
      renderer.setSize(width,height,false);queue();
    }
    function palette(){
      meshes.forEach(m=>{
        const {base,role,shape}=m.userData;
        m.material.color.copy(base);
        if(coloured&&shape!=='block')m.material.color.set(colours[role]);
      });
      queue();
    }
    function preset(mode){
      cameraMode=mode;
      press('camera',mode);
      $('north').hidden=mode!=='plan';
      zoom=1;offset.set(0,0,0);
      const all=current==='all';
      const [x,z,x2,z2]=all?[0,0,124,98]:units[current].box;
      const middleX=(x+x2)/2, middleZ=(z+z2)/2;
      focus=[middleX,middleZ,x2-x,z2-z];
      yaw=all?25:22; tilt=all?43:36;
      if(mode==='plan'){yaw=0;tilt=89.99}
      if(mode==='close'){
        const [cx,cz,w,a,b]=close[current];
        focus=[cx,cz,w,w*.8];yaw=a;tilt=b;
      }
      for(const m of meshes)m.visible=all||m.userData.zone===current;
      const radius=all?82:Math.hypot(x2-x,z2-z)*.53;
      sun.target.position.set(middleX,0,middleZ);
      sun.position.copy(sun.target.position).add(new T.Vector3(-82,118,65));
      Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:1,far:350});
      sun.shadow.camera.updateProjectionMatrix();
      renderer.shadowMap.needsUpdate=true;
      queue();
    }
    function move(dx,dy,scale=1,pan=false) {
      const a=yaw*deg;
      if(pan){
        const side=-dx*span,back=-dy*span/Math.max(.3,Math.sin(tilt*deg));
        offset.x=clamp(offset.x+side*Math.cos(a)+back*Math.sin(a),-focus[2]*.6,focus[2]*.6);
        offset.z=clamp(offset.z-side*Math.sin(a)+back*Math.cos(a),-focus[3]*.6,focus[3]*.6);
      }else {
        yaw-=dx*.33;tilt=clamp(tilt+dy*.26,7,89.99);
        if(dx||dy){press('camera','');$('north').hidden=true}
      }
      zoom=clamp(zoom*scale,.68,9);queue();
    }
    const pointers=new Map();
    const distance=()=>{
      const [a,b]=pointers.values();
      return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY));
    };
    stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
    stage.onpointermove=e=>{
      const prev=pointers.get(e.pointerId);if(!prev)return;
      const before=pointers.size===2?distance():0;
      pointers.set(e.pointerId,e);
      const div=before?2:1;
      move((e.clientX-prev.clientX)/div,(e.clientY-prev.clientY)/div,before?distance()/before:1,e.shiftKey||!!before);
    };
    stage.onpointerup=stage.onlostpointercapture=stage.onpointercancel=e=>pointers.delete(e.pointerId);
    stage.addEventListener('wheel',e=>{
      e.preventDefault();move(0,0,Math.exp(clamp(-e.deltaY*(e.deltaMode ? .04 : .0018),-.32,.32)));
    },{passive:false});
    stage.onkeydown=e=>{
      const keys={ArrowLeft:[24,0],ArrowRight:[-24,0],ArrowDown:[0,-21],ArrowUp:[0,21],'+':[0,0,1.25],'=':[0,0,1.25],'-':[0,0,.8]};
      if(e.key==='Home'){e.preventDefault();preset('angle')}
      if(Object.hasOwn(keys,e.key)){e.preventDefault();move(...keys[e.key])}
    };
    $('reset').onclick=()=>preset('angle');
    $('plus').onclick=()=>move(0,0,1.27);
    $('minus').onclick=()=>move(0,0,1/1.27);
    view={preset,palette};
    resize();palette();preset(cameraMode);
    new ResizeObserver(resize).observe(stage);
    render();
    $('poster').hidden=true; $('notice').textContent='';
  }
  const key=location.hash.slice(1);
  choose(Object.hasOwn(notes,key)?key:'all');
  start().catch(fail);
})();
