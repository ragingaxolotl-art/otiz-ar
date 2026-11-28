// Reuses Fisherowski's CC BY 4.0 Senet box and pawn geometry; attribution is beside the canvas.
export async function createSenetView(host, onMove, status, onThrow) {
  const T = window.AFRAME?.THREE;
  if (!T?.GLTFLoader) throw new Error('3D library unavailable');
  const renderer = new T.WebGLRenderer({antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xe9e2d3, 1);
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','3D Senet box. Drag to rotate; use the accessible board below for keyboard play.');
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(40,1,.01,100);
  scene.add(new T.HemisphereLight(0xffffff,0x726043,2.5));
  const light = new T.DirectionalLight(0xffffff,3); light.position.set(2,7,4); scene.add(light);
  let yaw=.15, pitch=.9, distance=12, current=null;
  function render(){camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(.25,.15,0);renderer.render(scene,camera);}
  const observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();render();});observer.observe(host);
  const gltf=await new T.GLTFLoader().loadAsync('assets/egypt/models/senet.glb');
  const model=gltf.scene; model.updateMatrixWorld(true);
  const templates=[];
  model.traverse(o=>{
    if(!o.isMesh)return;
    if(o.name.includes('Pawn')) {
      const owner=o.name.includes('Circle')?0:1;
      if(!templates[owner]) {
        const geometry=o.geometry.clone().applyMatrix4(o.matrixWorld);
        geometry.computeBoundingBox();const b=geometry.boundingBox, c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
        geometry.translate(-c.x,-b.min.y,-c.z);
        geometry.scale(.24/Math.max(size.x,size.z),.24/Math.max(size.x,size.z),.24/Math.max(size.x,size.z));
        templates[owner]=geometry;
      }
      o.visible=false;
    }
  });
  model.scale.setScalar(.004);scene.add(model);
  const pieces=new T.Group();scene.add(pieces);
  // Six flat throwing sticks, with one red face and one plain wooden face.
  const sticks=[];
  const wood=new T.MeshStandardMaterial({color:0xc99a57,roughness:.85});
  const painted=new T.MeshStandardMaterial({color:0xa84328,roughness:.7});
  for(let i=0;i<6;i++) {
    const stick=new T.Mesh(new T.BoxGeometry(.115,.045,.65),[wood,wood,painted,wood,wood,wood]);
    stick.position.set(-1.1+i*.38,.03,1.85);stick.rotation.y=(i%2?1:-1)*.12;scene.add(stick);sticks.push(stick);
  }
  const colors=[0x337954,0x367bb1];
  const materials=colors.map(color=>new T.MeshStandardMaterial({color,roughness:.45,metalness:.15}));
  const ringGeo=new T.TorusGeometry(.17,.018,8,32), ringMat=new T.MeshBasicMaterial({color:0xffbd38});
  const targets=[];
  // Number labels follow the textured board's three rows; the middle row reverses.
  for(let n=1;n<=30;n++) {
    const row=Math.floor((n-1)/10), col=row===1?19-(n-1):(n-1)%10;
    const canvas=document.createElement('canvas');canvas.width=128;canvas.height=64;
    const ctx=canvas.getContext('2d');ctx.fillStyle='rgba(255,253,247,.9)';ctx.fillRect(0,0,128,64);ctx.fillStyle='#493c26';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.fillText(String(n),64,47);
    const texture=new T.CanvasTexture(canvas), label=new T.Mesh(new T.PlaneGeometry(.19,.095),new T.MeshBasicMaterial({map:texture,transparent:true,side:T.DoubleSide}));
    label.rotation.x=-Math.PI/2;label.position.set(-2.25+col*.5,.405,-.5+row*.5-.17);scene.add(label);
  }
  function sync(game,legal) {
    current={game,legal};host.parentElement.hidden=game.kind!=='senet';
    while(pieces.children.length)pieces.remove(pieces.children[0]);targets.length=0;
    if(game.kind!=='senet')return;
    const occupied=new Map();
    for(const p of game.pieces) {
      const mesh=new T.Mesh(templates[p.owner],materials[p.owner]);let x,z,y=.41;
      if(p.pos===0||p.done) {x=-1.4+Number(p.id.split('-')[1])*.38+p.owner*2.1;z=p.done?-1.2:1.2;y=0;}
      else {
        const row=Math.floor((p.pos-1)/10),col=row===1?20-p.pos:(p.pos-1)%10;
        x=-2.25+col*.5;z=-.5+row*.5;
        const key=p.pos,stack=occupied.get(key)||0;occupied.set(key,stack+1);
        // A shared square displays a compact cluster instead of hiding coincident pieces.
        const count=game.pieces.filter(other=>!other.done&&other.pos===p.pos).length;
        if(count>1){mesh.scale.setScalar(.55);x+=((stack%3)-Math.min(count-1,2)/2)*.115;z+=Math.floor(stack/3)*.12;}
      }
      mesh.position.set(x,y,z);mesh.userData.pieceId=p.id;pieces.add(mesh);
      if(legal.includes(p)) {
        const ring=new T.Mesh(ringGeo,ringMat);ring.rotation.x=-Math.PI/2;ring.position.set(x,y+.01,z);pieces.add(ring);ring.userData.pieceId=p.id;
        targets.push(mesh,ring);
      }
    }
    render();
  }
  const pointers=new Map();let start=null, lastPinch=null;
  host.style.touchAction='none';
  renderer.domElement.addEventListener('pointerdown',e=>{host.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});start={x:e.clientX,y:e.clientY,dragged:false};});
  host.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId);if(!prev)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(lastPinch)distance=Math.max(4,Math.min(14,distance*lastPinch/d));lastPinch=d;start.dragged=true;}
    else {yaw-=(e.clientX-prev.x)*.008;pitch=Math.max(.3,Math.min(1.5,pitch+(e.clientY-prev.y)*.006));if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>5)start.dragged=true;}
    render();
  });
  function release(e){
    const click=start&&!start.dragged&&pointers.size===1&&e.type!=='pointercancel';pointers.delete(e.pointerId);lastPinch=null;
    if(click&&current){const rect=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(targets)[0];if(hit)onMove(hit.object.userData.pieceId);else if(ray.intersectObjects(sticks).length)onThrow?.();}
    if(!pointers.size)start=null;
  }
  host.addEventListener('pointerup',release);host.addEventListener('pointercancel',release);
  host.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(4,Math.min(14,distance+e.deltaY*.008));render();},{passive:false});
  status.textContent='3D box ready. Gold rings mark pieces you can move.';
  render();
  return {sync,reset(){yaw=.15;pitch=.9;distance=Math.max(10,4.2/(Math.tan(Math.PI/9)*camera.aspect));render();},
    toss(bits){
      const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:700;
      return new Promise(resolve=>{const start=performance.now();
        function tick(now){const t=duration?Math.min(1,(now-start)/duration):1;
          sticks.forEach((stick,i)=>{stick.rotation.z=(bits[i]?0:Math.PI)+(1-t)*Math.PI*4;stick.position.y=.03+Math.sin(t*Math.PI)*(.45+i*.035);});
          render();if(t<1)requestAnimationFrame(tick);else resolve();
        }requestAnimationFrame(tick);
      });
    }
  };
}
