(async()=>{
 'use strict';
 const $=id=>document.getElementById(id),buttons=[...document.querySelectorAll('[data-game]')];
 try{
  const T=AFRAME.THREE,loader=new T.GLTFLoader();
  const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Throwing games. Press Escape to return to the menu.');
  $('view').append(canvas);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.05,160);
  camera.layers.enable(3);scene.add(camera);
  scene.fog=new T.FogExp2(0xffdda4,.009);
  const sky=new T.Mesh(new T.SphereGeometry(130,36,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,fog:false,
   vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 dir;
   void main(){vec3 n=normalize(dir);
    vec3 c=mix(vec3(1.,.69,.34),vec3(.07,.46,.64),smoothstep(.0,.48,n.y));
    float d=length(n- normalize(vec3(.53,.21,-1.)));
    c=mix(c,vec3(1.,.9,.56),.36*exp(-6.*d));
    c=mix(c,vec3(1.,.98,.72),1.-smoothstep(.087,.089,d));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
  }));scene.add(sky);
  scene.add(new T.HemisphereLight(0xfff1db,0xc69164,1.95));
  const sun=new T.DirectionalLight(0xffebc2,2.32);sun.position.set(-10,14,7);scene.add(sun);
  const sand=new T.MeshStandardMaterial({color:0xe0ad72,roughness:1});
  const floor=new T.Mesh(new T.PlaneGeometry(240,260),sand);floor.rotation.x=-Math.PI/2;floor.position.set(0,-.02,-48);scene.add(floor);
  const dunes=new T.Group();scene.add(dunes);
  for(let i=0;i<26;i++){
   const dune=new T.Mesh(new T.SphereGeometry(1,16,8),new T.MeshStandardMaterial({color:[0xd89d5c,0xe7b577,0xd39554][i%3],flatShading:true}));
   dune.scale.set(9+i%4*4,3+(i%7)*.64,7);dune.position.set(i%13*11-66,-1,i<13?-38:-106);dunes.add(dune);
  }
  const blocks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({color:0xdca562}),4*47);
  let index=0;
  for(const [x,z,w] of [[13,-29,15],[-3,-31,10],[-10,-105,25],[13,-107,36]]){
   for(let i=0;i<47;i++){
    const width=w*(1-i/47),h=.68*w/47;
    const dummy=new T.Object3D();dummy.position.set(x,(i+.5)*h,z);dummy.scale.set(width,h+.028,width);dummy.rotation.y=.53;
    dummy.updateMatrix();blocks.setMatrixAt(index,dummy.matrix);blocks.setColorAt(index++,new T.Color(i>42?0xffdf8c:0xffffff).multiplyScalar(.83+.17*Math.abs(Math.sin(i*7))));
   }
  }
  dunes.add(blocks);
  const texture=document.createElement('canvas');texture.width=texture.height=256;
  const ctx=texture.getContext('2d'),gradient=ctx.createRadialGradient(128,128,0,128,128,128);
  gradient.addColorStop(0,'#4319099c');gradient.addColorStop(1,'#43190900');ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
  const shade=new T.Mesh(new T.PlaneGeometry(1.8,1.05),new T.MeshBasicMaterial({map:new T.CanvasTexture(texture),transparent:true,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;scene.add(shade);
  let seed=357;
  const grain=ctx.createImageData(256,256);
  for(let i=0;i<grain.data.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   grain.data[i]=grain.data[i+1]=grain.data[i+2]=185+(seed>>>26);grain.data[i+3]=255;
  }
  const grainCanvas=document.createElement('canvas');grainCanvas.width=grainCanvas.height=256;
  grainCanvas.getContext('2d').putImageData(grain,0,0);
  const gravel=new T.CanvasTexture(grainCanvas);gravel.wrapS=gravel.wrapT=T.RepeatWrapping;gravel.repeat.set(5,11);
  const audio=TombAudio.create({button:$('tomb-sound')});
  const assets=new Map(),cached={loadAsync(file){
   if(!assets.has(file))assets.set(file,loader.loadAsync(file));return assets.get(file);
  }};
  const shadow2=shade.clone();scene.add(shadow2);shadow2.visible=false;
  let actor,pool,runners,mode=-1,busy=false;
  const games=TombOutdoorActivities.create({T,scene,camera,canvas,loader:cached,height:()=>0,textures:{gravel,limestone:gravel},
   isUnlocked:id=>id==='throwing-sticks-ai',getSenet:()=>null,onVisit(){},onSenet(){},
   onRangeStart:async()=>true,onRangeExit:menu,onImpact:()=>audio.potImpact(),onClatter:()=>audio.stickClatter(),
   onSpin:o=>audio.spin(o),message:text=>$('ready').textContent=text});
  function resize(){
   const ratio=Math.min(1,Math.sqrt(1152000/(innerWidth*innerHeight)));
   renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight);
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  }
  function menu(){
   mode=-1;audio.stop();$('menu').hidden=false;
   camera.fov=42;camera.updateProjectionMatrix();camera.position.set(0,1.25,3.9);camera.lookAt(0,.99,0);
   pool.hide();pool.host.body.visible=true;pool.host.play('Idle',1,false,0);
   pool.host.body.rotation.set(0,-.22,0);pool.host.body.scale.setScalar(1);
   actor.body.visible=true;actor.body.scale.setScalar(1);actor.fade(1);actor.play('Idle',1,false,0);
   actor.body.rotation.set(0,-.45,0);shade.visible=shadow2.visible=true;
   buttons[0].focus({preventScroll:true});
  }
  async function launch(n){
   if(busy||games.active||!actor||buttons[n].disabled)return;
   busy=true;mode=n;$('menu').hidden=true;shade.visible=shadow2.visible=false;pool.hide();
   const right=n>1,withMummy=n%2===1;
   actor.body.visible=right&&withMummy;
   const target=withMummy?(right?MummyChase.create(T,runners):RangeActor.challenge(T,pool,{number:Number($('size').value),obstacles:$('cover').value==='cover',stationary:$('motion').value==='stay'})):null;
   await games.play(right,target);
   document.querySelectorAll('.throw-exit').forEach(button=>button.textContent='Games · Esc');
   if(!games.active)menu();
   busy=false;
  }
  for(const button of buttons)button.onclick=()=>launch(Number(button.dataset.game));
  window.addEventListener('keydown',e=>{
   if(e.target.tagName!=='SELECT'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[1-4]$/.test(e.key)&&mode<0)launch(+e.key-1);
  });
  window.addEventListener('resize',resize);resize();
  let previous=0;
  function frame(now){
   requestAnimationFrame(frame);
   if(document.hidden||now-previous<(mode<0?1000/26:1000/62))return;
   const dt=Math.min(.05,(now-previous)/1000);previous=now;
   games.update(dt,{outside:games.active,paused:false});
   if(games.active){
    games.updateCamera(camera);
    const m=games.movement;
    if(m)audio.update({x:m.x,z:m.z,grounded:m.grounded,crouched:m.crouched,active:true,stepLength:m.motion?.stride});
   }else if(actor){
    const half=3.9*Math.tan(Math.PI*42/360)*camera.aspect;
    const pair=camera.aspect>1.25;
    actor.body.visible=shade.visible=pair;
    actor.body.position.set(half*.72,0,0);
    pool.host.body.position.set(half*(pair?.27:.53),0,0);
    shadow2.position.copy(pool.host.body.position);shadow2.position.y=.002;pool.host.tick(dt);
    shade.position.copy(actor.body.position);shade.position.y=.002;actor.tick(dt);
   }
   sky.position.copy(camera.position);
   renderer.render(scene,camera);
  }
  camera.position.set(0,1.25,3.9);camera.lookAt(0,.99,0);
  requestAnimationFrame(frame);
  const [model,orange]=await Promise.all([loader.loadAsync('mummy/tiny-mummy.glb?v=5'),loader.loadAsync('mummy/orange-mummy.glb?v=3'),games.init()]);
  pool=RangeActor.crowd(T,orange);scene.add(pool.host.body);
  runners=RangeActor.crowd(T,model,true);actor=runners.host;scene.add(actor.body);
  document.querySelectorAll('.throw-exit').forEach(button=>button.textContent='Games · Esc');
  for(const button of buttons)button.disabled=false;
  $('ready').textContent='Press 1–4 to play. Esc returns to this menu.';
  menu();
 }catch(e){
  console.error(e);$('ready').textContent='Could not load the games. Check your connection and WebGL, then reload.';
  const retry=document.createElement('button');retry.textContent='Reload';retry.onclick=()=>location.reload();$('ready').append(retry);
 }
})();
