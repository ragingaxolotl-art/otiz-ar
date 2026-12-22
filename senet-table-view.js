import {getLayout,squareCell} from './senet-layouts.mjs?v=uniform-5';
import {createSenetStick} from './senet-sticks.mjs';
// One throw or one step runs at a time. Pause the animation itself so a
// student can check a rule and return to the same frame, even a minute later.
export function createMotion(paused,limited){
 let task=null,frame=null;
 function syncPause(){
  if(!task)return;
  if(paused()){
   if(frame!==null)cancelAnimationFrame(frame);
   frame=null;task.last=null;
  }else if(frame===null)frame=requestAnimationFrame(tick);
 }
 function tick(now){
  frame=null;
  const current=task;
  if(paused()){current.last=null;return;}
  if(current.last!==null&&limited&&current.duration&&now-current.last<32){
   syncPause();return;
  }
  if(current.last!==null)current.elapsed+=Math.max(0,Math.min(100,now-current.last));
  current.last=now;
  const t=current.duration?Math.min(1,current.elapsed/current.duration):1;
  current.paint(t);
  if(t===1){
   task=null;
   current.finish();
  }else syncPause();
 }
 function play(duration,paint){
  return new Promise((finish,reject)=>{
   if(task)return reject(Error('The preceding Senet move is still active'));
   task={duration,paint,finish,last:null,elapsed:0};syncPause();
  });
 }
 return {play,syncPause};
}
// The board renders on demand. After WebGL resets, even a motionless
// table needs a fresh draw before either player can take another turn.
export function watchTableGraphics(canvas,redraw,onPause){
 let lost=false;
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  if(lost)return;
  lost=true;onPause(true);
 });
 canvas.addEventListener('webglcontextrestored',()=>{
  if(!lost)return;
  redraw();
  lost=false;onPause(false);
 });
}
// Fisherowski's original textured box and pawn geometry, arranged for a fixed classroom view.
export async function createTableView(host,{onPiece,onDestination,onThrow,onCue=()=>{},layoutId='tut-345',quick=()=>false,paused=()=>false,onGraphicsPause=()=>{},limited=false} ) {
 const T=window.AFRAME?.THREE;if(!T?.GLTFLoader)throw Error('The 3D library did not load.');
 const gltf=await new T.GLTFLoader().loadAsync('assets/egypt/models/senet.glb?v=tut-345-uniform-20261129-5'),model=gltf.scene,templates=[];model.updateMatrixWorld(true);
 const motion=createMotion(paused,limited);
 const renderer=new T.WebGLRenderer({antialias:!limited,alpha:true});
 if(!limited)renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.outputColorSpace=T.SRGBColorSpace;
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','Fixed 3D Senet board. Gold rings mark selectable pieces. Use the piece buttons for keyboard play.');host.append(canvas);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,100),look=new T.Vector3(.4,.25,.45);
 scene.add(new T.HemisphereLight(0xffffff,0x80643b,2.8));const sun=new T.DirectionalLight(0xfff4dc,3.2);sun.position.set(-2,7,5);scene.add(sun);
 let layout=getLayout(layoutId),targets=[],stickEnabled=false,selected=null;const pawns=new Map(),rings=new Map();
 function render(){renderer.render(scene,camera);}
 // Frame a constant table footprint. Turns never change the camera or canvas layout.
 const tableBounds={min:[-2.7,-.1,-1.7],max:[3.5,.9,2.7]},viewAngle=1.13;
 // An orthographic camera keeps the same perspective and piece size through every round.
 camera.position.copy(look).add(new T.Vector3(0,Math.sin(viewAngle)*12,Math.cos(viewAngle)*12));camera.lookAt(look);
 function fit(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;if(limited){
  renderer.setDrawingBufferSize(w,h,Math.min(1,devicePixelRatio,Math.sqrt(480000/(w*h))));
  canvas.style.width=w+'px';canvas.style.height=h+'px';
 }else renderer.setSize(w,h);
 const up=new T.Vector3(0,Math.cos(viewAngle),-Math.sin(viewAngle));let halfWidth=0,halfHeight=0;for(const x of [tableBounds.min[0],tableBounds.max[0]])for(const y of [tableBounds.min[1],tableBounds.max[1]])for(const z of [tableBounds.min[2],tableBounds.max[2]]){const point=new T.Vector3(x,y,z).sub(look);halfWidth=Math.max(halfWidth,Math.abs(point.x));halfHeight=Math.max(halfHeight,Math.abs(point.dot(up)));}halfHeight=Math.max(halfHeight,halfWidth/(w/h))/.96;camera.left=-halfHeight*w/h;camera.right=halfHeight*w/h;camera.top=halfHeight;camera.bottom=-halfHeight;camera.updateProjectionMatrix();render();}

 watchTableGraphics(canvas,fit,onGraphicsPause);
 const observer=new ResizeObserver(fit);observer.observe(host);
 model.traverse(o=>{if(!o.isMesh||!o.name.includes('Pawn'))return;const owner=o.name.includes('Circle')?0:1;if(!templates[owner]){const geometry=o.geometry.clone().applyMatrix4(o.matrixWorld);geometry.computeBoundingBox();const box=geometry.boundingBox,size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),s=.27/Math.max(size.x,size.z);geometry.translate(-center.x,-box.min.y,-center.z);geometry.scale(s,s,s);templates[owner]=geometry;}o.visible=false;});
 if(templates.length!==2||!templates[0]||!templates[1])throw Error('The Senet pieces are missing.');model.scale.setScalar(.004);scene.add(model);
 const pieces=new T.Group(),indicators=new T.Group();scene.add(pieces,indicators);
 const materials=[0x34865b,0x357ac4].map(color=>new T.MeshStandardMaterial({color,roughness:.46,metalness:.12}));
 const ringGeometry=new T.TorusGeometry(.185,.021,8,40),gold=new T.MeshBasicMaterial({color:0xffc23e}),teal=new T.MeshBasicMaterial({color:0x82ffc3});
 const destination=new T.Mesh(new T.BoxGeometry(.45,.018,.45),new T.MeshBasicMaterial({color:0xffd771,transparent:true,opacity:.65}));destination.visible=false;destination.userData.destination=true;scene.add(destination);
 const route=new T.Group();scene.add(route);const routeGeo=new T.CircleGeometry(.045,12),routeMat=new T.MeshBasicMaterial({color:0xffdb74,side:T.DoubleSide});
 function squarePosition(n){const {row,col}=squareCell(n,layout.reversed);return new T.Vector3(-2.16+col*.48,.355,-.4+row*.4);}
 function trayPosition(p,home=false){return new T.Vector3(-1.8+Number(p.id.split('-')[1])*.38+p.owner*2.15,.015,home?-1.22:1.2);}
 function position(p){return p.done?trayPosition(p,true):p.pos?squarePosition(p.pos):trayPosition(p);}
 function textPlane(text,w,h,color='#5c482a',plate=false){const image=document.createElement('canvas');image.width=plate?128:256;image.height=96;const ctx=image.getContext('2d');ctx.fillStyle=color;ctx.font=plate?'700 66px system-ui':'600 42px system-ui';ctx.textAlign='center';ctx.fillText(text,plate?64:128,plate?74:65);const label=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:new T.CanvasTexture(image),transparent:true,side:T.DoubleSide}));label.rotation.x=-Math.PI/2;return label;}
 const numberLabels=[];for(let n=1;n<=30;n++){const label=textPlane(String(n),.13,.09,'#342914',true);label.material.depthTest=true;label.material.depthWrite=false;label.renderOrder=4;label.position.copy(squarePosition(n));label.position.y=.3515;label.position.z-=.15;label.position.x-=.11;scene.add(label);numberLabels.push(label);}
 for(let owner=0;owner<2;owner++){const waiting=textPlane(owner?'BLUE · WAITING':'GREEN · WAITING',1.45,.16,owner?'#1d5888':'#245f3b');waiting.position.set(owner?1.1:-1.05,.008,1.58);scene.add(waiting);const home=textPlane('HOME',.8,.15);home.position.set(owner?1.1:-1.05,.008,-1.55);scene.add(home);}
 const sticks=[];
 for(let i=0;i<6;i++){const stick=createSenetStick(T);stick.position.set(-.8+i*.44,.04,2.05);stick.rotation.y=(i%2?1:-1)*.1;scene.add(stick);sticks.push(stick);}
 // Keep scoring highlights separate from the spinning sticks, on the table below them.
 const glowCanvas=document.createElement('canvas');glowCanvas.width=128;glowCanvas.height=512;const glowCtx=glowCanvas.getContext('2d');glowCtx.shadowColor='#ff2417';glowCtx.shadowBlur=22;glowCtx.strokeStyle='#ff4536';glowCtx.lineWidth=7;glowCtx.beginPath();glowCtx.roundRect(30,32,68,448,30);glowCtx.stroke();const glowTexture=new T.CanvasTexture(glowCanvas),glows=[];
 for(let i=0;i<6;i++){const glow=new T.Mesh(new T.PlaneGeometry(.24,.96),new T.MeshBasicMaterial({map:glowTexture,transparent:true,depthWrite:false,side:T.DoubleSide}));glow.rotation.x=-Math.PI/2;glow.rotation.z=(i%2?1:-1)*.1;glow.position.set(sticks[i].position.x,.02,sticks[i].position.z);glow.visible=false;scene.add(glow);glows.push(glow);}
 const scoreCanvas=document.createElement('canvas');scoreCanvas.width=640;scoreCanvas.height=320;const scoreTexture=new T.CanvasTexture(scoreCanvas),scoreCtx=scoreCanvas.getContext('2d'),scoreLabel=new T.Mesh(new T.PlaneGeometry(1.48,.74),new T.MeshBasicMaterial({map:scoreTexture,transparent:true,side:T.DoubleSide,depthWrite:false}));scoreLabel.rotation.x=-Math.PI/2;scoreLabel.position.set(-1.95,.025,2.05);scoreLabel.visible=false;scene.add(scoreLabel);
 function showCount(bits,opening,keeper){const count=bits.filter(Boolean).length;glows.forEach((g,i)=>g.visible=bits[i]);scoreCtx.clearRect(0,0,640,320);scoreCtx.fillStyle='#fff0d5ef';scoreCtx.beginPath();scoreCtx.roundRect(8,20,624,280,25);scoreCtx.fill();scoreCtx.strokeStyle='#a63124';scoreCtx.lineWidth=5;scoreCtx.stroke();scoreCtx.fillStyle='#78291f';scoreCtx.textAlign='center';scoreCtx.font='700 46px system-ui';scoreCtx.fillText(opening?'OPENING SCORE':count?keeper?'BLUE MOVES':'YOU MOVE':'NO RED FACES',320,103);scoreCtx.font='700 68px Papyrus, fantasy';scoreCtx.fillText(opening?String(count):count?count+' '+(count===1?'SPACE':'SPACES'):'PASS TURN',320,199);scoreCtx.font='30px system-ui';scoreCtx.fillText(count+' glowing '+(count===1?'stick':'sticks')+' = '+count+' '+(count===1?'point':'points'),320,255);scoreTexture.needsUpdate=true;scoreLabel.visible=true;canvas.setAttribute('aria-label','Senet board. '+(opening?'Opening score '+count:count?(keeper?'Blue moves ':'You move ')+count+' spaces':'No red faces. Pass turn')+'. Red glows mark the '+count+' scoring sticks.');}
 const throwLabel=textPlane('THROWING STICKS',1.9,.14);throwLabel.position.set(.3,.01,2.6);scene.add(throwLabel);
 function preview(plan){selected=plan?.id??null;for(const[id,ring]of rings)ring.material=id===selected?teal:gold;while(route.children.length)route.remove(route.children[0]);destination.visible=!!plan;if(plan){const p=pawns.get(plan.id).userData.piece;destination.position.copy(plan.home?trayPosition(p,true):plan.to?squarePosition(plan.to):trayPosition(p));destination.position.y+=.012;for(const n of plan.route){if(n==='home'||n==='waiting')continue;const dot=new T.Mesh(routeGeo,routeMat);dot.rotation.x=-Math.PI/2;dot.position.copy(squarePosition(n));dot.position.y+=.023;route.add(dot);}}render();}
 function sync(game,legal=[],canThrow=false){while(pieces.children.length)pieces.remove(pieces.children[0]);pawns.clear();rings.clear();targets=[];stickEnabled=canThrow;destination.visible=false;while(route.children.length)route.remove(route.children[0]);const occupied=new Map();
  for(const p of game.pieces){const mesh=new T.Mesh(templates[p.owner],materials[p.owner]);mesh.userData={pieceId:p.id,piece:{...p}};mesh.position.copy(position(p));if(p.pos&&!p.done){const count=game.pieces.filter(other=>!other.done&&other.pos===p.pos).length,index=occupied.get(p.pos)||0;occupied.set(p.pos,index+1);if(count>1){mesh.scale.setScalar(.55);mesh.position.x+=((index%3)-Math.min(count-1,2)/2)*.12;mesh.position.z+=Math.floor(index/3)*.12;}}
   pawns.set(p.id,mesh);pieces.add(mesh);if(legal.some(l=>l.id===p.id)){const ring=new T.Mesh(ringGeometry,gold);ring.rotation.x=-Math.PI/2;ring.position.copy(mesh.position);ring.position.y+=.015;ring.userData.pieceId=p.id;rings.set(p.id,ring);pieces.add(ring);targets.push(mesh,ring);}}
  sticks.forEach(s=>{s.userData.redFace.material.emissive?.setHex(canThrow?0x2e0c00:0);});render();}
 async function travel(mesh,points,onReach=()=>{}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  for(const [i,goal] of points.entries()){
   const origin=mesh.position.clone();
   await motion.play(reduced?0:quick()?85:165,t=>{
    mesh.position.lerpVectors(origin,goal,t);
    mesh.position.y+=Math.sin(t*Math.PI)*.13;
    render();
   });
   onReach(i);
  }
 }
 async function animate(plan){targets=[];stickEnabled=false;const mesh=pawns.get(plan.id);if(!mesh)return;const piece=mesh.userData.piece;preview(null);mesh.scale.setScalar(1);await travel(mesh,plan.route.map(n=>n==='home'?trayPosition(piece,true):n==='waiting'?trayPosition(piece,false):squarePosition(n)),i=>{const n=plan.route[i];onCue(n==='home'?'home':n===27?'water':plan.landing===27&&i===plan.route.length-1?'rebirth':'step');});for(const id of plan.captures){const captured=pawns.get(id);if(captured){onCue('capture');await travel(captured,[plan.captureTo?squarePosition(plan.captureTo):trayPosition(captured.userData.piece,false)]);}}render();}
 let press=null;canvas.addEventListener('pointerdown',e=>{press={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointercancel',()=>press=null);canvas.addEventListener('pointerup',e=>{if(!press||press.id!==e.pointerId)return;const tap=Math.hypot(e.clientX-press.x,e.clientY-press.y)<10;press=null;if(!tap)return;const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);if(destination.visible&&ray.intersectObject(destination).length){onDestination();return;}const hit=ray.intersectObjects(targets)[0];if(hit){onPiece(hit.object.userData.pieceId);return;}if(stickEnabled&&ray.intersectObjects(sticks,true).length)onThrow();});
 const surface=model.getObjectByName('Carter_345_Teaching_Surface');if(!surface)throw Error('The corrected board surface is missing.');
 async function setLayout(id){const next=getLayout(id),texture=await new T.TextureLoader().loadAsync('assets/egypt/senet-layouts/'+next.id+'.svg?v=1');texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());surface.material.map=texture;surface.material.needsUpdate=true;layout=next;for(let i=0;i<numberLabels.length;i++){const label=numberLabels[i];label.position.copy(squarePosition(i+1));label.position.y=.3515;label.position.z-=.15;label.position.x-=.11;}render();}
 if(layout.id!=='tut-345')await setLayout(layout.id);
 fit();
 async function toss(bits,{opening=false,keeper=false}={}){
  stickEnabled=false;targets=[];glows.forEach(g=>g.visible=false);scoreLabel.visible=false;
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:quick()?340:650;
  await motion.play(duration,t=>{
   sticks.forEach((stick,i)=>{
    stick.rotation.z=(bits[i]?0:Math.PI)+(1-t)*Math.PI*4;
    stick.position.y=.04+Math.sin(t*Math.PI)*(.45+i*.035);
   });
   if(t===1)showCount(bits,opening,keeper);
   render();
  });
 }
 function clearCount(){
  glows.forEach(g=>g.visible=false);scoreLabel.visible=false;
  canvas.setAttribute('aria-label','Senet board. No scoring throw is currently highlighted.');
  render();
 }
 return {sync,preview,animate,setLayout,clearCount,toss,syncPause:motion.syncPause};
}
