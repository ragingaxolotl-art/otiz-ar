/* Focused teaching view: cloned existing shrines slide through their open doors.
   The room stays intact; collection advances only after each animation completes. */
(function(root){'use strict';
 function create({THREE:T,burialLayers,pause=()=>{},resume=()=>{}}){
  const dialog=document.createElement('dialog');dialog.id='burial-opening-dialog';dialog.setAttribute('aria-labelledby','burial-opening-title');
  dialog.innerHTML='<header><h2 id="burial-opening-title">Open the burial layers</h2><button type="button" data-close>Return to tomb</button></header><p class="opening-note">Teaching animation using our existing models. Open each shrine’s doors, then slide its contents fully out. The separate stone lid is a teaching reconstruction and lifts from the top. These movements illustrate the layers; they are not a reconstruction of ancient dismantling.</p><p data-status role="status" aria-live="polite"></p><div data-view aria-label="Interactive 3D opening of the nested burial shrines"></div><div class="opening-actions"><button type="button" data-open>Open outermost shrine</button><button type="button" data-reset>Reset view</button></div><p class="opening-note">Drag to turn the view. Scroll or pinch to zoom. The empty shrines stay behind while their contents slide forward.</p>';
  document.body.append(dialog);
  const $=s=>dialog.querySelector(s),view=$('[data-view]'),status=$('[data-status]'),button=$('[data-open]'),close=$('[data-close]');
  let renderer,scene,camera,shrines=[],stone,coffins,lid,doorSets=[],stage=0,busy=false,resolveOpen=null,focus=new T.Vector3(0,1.3,0),distance=10,yaw=2.5,pitch=.8;
  const origins=new T.Vector3(-3.3765,0,-3.3678);
  function draw(){if(!renderer)return;camera.position.set(focus.x+Math.sin(yaw)*Math.cos(pitch)*distance,focus.y+Math.sin(pitch)*distance,focus.z+Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(focus);renderer.render(scene,camera);}
  function resize(){if(!renderer||!view.clientWidth)return;renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix();draw();}
  function cloneGroup(group){const copy=group.clone(true);group.updateWorldMatrix(true,true);group.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale);copy.position.sub(origins);copy.visible=true;copy.traverse(o=>{if(!o.isMesh)return;o.material=Array.isArray(o.material)?o.material.map(copyMaterial):copyMaterial(o.material);o.visible=true;});scene.add(copy);return copy;}
  function copyMaterial(m){const c=m.clone();c.clippingPlanes=null;c.transparent=false;c.opacity=1;c.depthWrite=true;return c;}
  function initialize(){
   renderer=new T.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x242b29);renderer.outputColorSpace=T.SRGBColorSpace;view.append(renderer.domElement);
   scene=new T.Scene();camera=new T.PerspectiveCamera(42,1,.05,200);scene.add(new T.HemisphereLight(0xffffff,0x5e4b2e,2.3));const light=new T.DirectionalLight(0xfff4d4,3);light.position.set(3,9,-4);scene.add(light);
   shrines=burialLayers.shrineObjects.map(cloneGroup);
   stone=new T.Group();scene.add(stone);
   for(const object of burialLayers.stoneObjects){const copy=cloneGroup(object);stone.attach(copy);}
   lid=stone.children.find(o=>o.name==='stone-sarcophagus-lid');
   if(!lid)throw Error('Stone lid not found');
   coffins=cloneGroup(burialLayers.coffinObject);
   doorSets=shrines.map((group,index)=>index===0?['shrine-door-left-hinge','shrine-door-right-hinge'].map((name,i)=>({hinge:group.getObjectByName(name),home:group.getObjectByName(name)?.quaternion.clone(),sign:i===0?-1:1})):splitDoors(group));
   if(doorSets.some(set=>set.length!==2||set.some(d=>!d.hinge)))throw Error('Shrine doors could not be prepared');
   new ResizeObserver(resize).observe(view);bindOrbit();resize();
  }
  // Partition only the front door area. Preserve original vertex attributes and UVs.
  function splitDoors(group){
   group.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(group),size=box.getSize(new T.Vector3()),mid=(box.min.x+box.max.x)/2,panels=[[],[]];
   const meshes=[];group.traverse(o=>{if(o.isMesh)meshes.push(o);});
   const edges=[[0,box.min.x+.06*size.x,1],[0,box.max.x-.06*size.x,-1],[1,box.min.y+.025*size.y,1],[1,box.max.y-.1*size.y,-1],[2,box.min.z+.13*size.z,-1]];
   function cut(poly,axis,bound,sign){const inside=[],outside=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a.position[axis]-bound)*sign,db=(b.position[axis]-bound)*sign;const ia=da>=0,ib=db>=0;(ia?inside:outside).push(a);if(ia!==ib){const t=da/(da-db),v={};for(const k of Object.keys(a))v[k]=a[k].map((n,j)=>n+(b[k][j]-n)*t);inside.push(v);outside.push(v);}}return[inside,outside];}
   function triangles(poly,out){for(let j=1;j<poly.length-1;j++)out.push(poly[0],poly[j],poly[j+1]);}
   function geometry(vertices,attributes){const g=new T.BufferGeometry();for(const [key,a]of Object.entries(attributes))g.setAttribute(key,new T.Float32BufferAttribute(vertices.flatMap(v=>v[key]),a.itemSize));g.computeBoundingBox();g.computeBoundingSphere();return g;}
   for(const mesh of meshes){
    const world=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld),attrs=world.attributes,index=world.index,count=index?index.count:attrs.position.count,body=[],halves=[[],[]];
    for(let n=0;n<count;n+=3){let polygon=[0,1,2].map(k=>{const id=index?index.getX(n+k):n+k,v={};for(const[key,a]of Object.entries(attrs))v[key]=Array.from(a.array.slice(id*a.itemSize,(id+1)*a.itemSize));return v;});
     for(const [axis,bound,sign]of edges){if(polygon.length<3)break;const [inside,outside]=cut(polygon,axis,bound,sign);triangles(outside,body);polygon=inside;}
     if(polygon.length>=3){const [left,right]=cut(polygon,0,mid,-1);triangles(left,halves[0]);triangles(right,halves[1]);}
    }
    if(halves.every(h=>!h.length)){world.dispose();continue;}
    const inverse=mesh.matrixWorld.clone().invert();mesh.geometry=geometry(body,attrs).applyMatrix4(inverse);
    halves.forEach((vertices,i)=>{if(!vertices.length)return;const leaf=new T.Mesh(geometry(vertices,attrs),mesh.material);scene.add(leaf);panels[i].push(leaf);});world.dispose();
   }
   return panels.map((parts,i)=>{if(!parts.length)return{hinge:null};const hinge=new T.Group();hinge.position.set(i===0?box.min.x+.06*size.x:box.max.x-.06*size.x,box.min.y,box.min.z);scene.add(hinge);for(const part of parts)hinge.attach(part);group.attach(hinge);return{hinge,home:hinge.quaternion.clone(),sign:i===0?1:-1};});
  }
  function updateUI(){view.dataset.stage=String(stage);button.disabled=busy||stage>=5;close.disabled=busy;button.textContent=busy?'Opening…':stage<4?'Open '+['outermost','second','third','innermost'][stage]+' shrine':'Lift the stone lid';status.textContent=stage===5?'The stone lid is open. The three nested coffins are revealed. Return to the tomb to continue collecting.':stage<4?'Layer '+(stage+1)+' of 5: open the doors, then watch the contents slide all the way clear.':'Layer 5 of 5: lift the stone sarcophagus lid straight up.';}
  function animate(duration,step){const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;return new Promise(resolve=>{let elapsed=0,last=null;function tick(now){if(last!==null&&!document.hidden)elapsed+=Math.min(.05,(now-last)/1000);last=now;const t=reduced?1:Math.min(1,elapsed/duration);step(t*t*(3-2*t));draw();if(t<1)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});}
  async function advance(){if(busy||stage>=5)return;busy=true;updateUI();try{
   if(stage<4){const current=shrines[stage],doors=doorSets[stage];await animate(.85,t=>doors.forEach(d=>d.hinge.quaternion.copy(d.home).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),d.sign*t*Math.PI*.56))));
    const contents=[...shrines.slice(stage+1),stone,coffins],outerBox=new T.Box3().setFromObject(current),innerBox=new T.Box3();contents.forEach(g=>innerBox.union(new T.Box3().setFromObject(g)));const travel=Math.max(.5,innerBox.max.z-outerBox.min.z+.35),homes=contents.map(g=>g.position.clone()),from=focus.clone(),target=innerBox.getCenter(new T.Vector3());target.z-=travel;
    status.textContent='Doors open. Sliding all enclosed layers fully out through the doorway…';
    await animate(2.1,t=>{contents.forEach((g,i)=>g.position.copy(homes[i]).add(new T.Vector3(0,0,-travel*t)));focus.copy(from).lerp(target,t);});
    const movedBox=new T.Box3();contents.forEach(g=>movedBox.union(new T.Box3().setFromObject(g)));view.dataset.clearance=String(outerBox.min.z-movedBox.max.z);
   }else{const home=lid.position.clone(),stoneBox=new T.Box3().setFromObject(stone),rise=stoneBox.getSize(new T.Vector3()).y+.45;status.textContent='Lifting the stone lid straight up from the top…';await animate(1.7,t=>{lid.position.copy(home);lid.position.y+=rise*t;});view.dataset.lidRise=String(lid.position.y-home.y);view.dataset.lidHorizontalTravel=String(Math.hypot(lid.position.x-home.x,lid.position.z-home.z));}
   stage++;
  }catch(error){console.error(error);status.textContent='This layer could not open. Return to the tomb and try again.';}finally{busy=false;updateUI();draw();}}
  function bindOrbit(){const pointers=new Map();let pinch=null;view.style.touchAction='none';view.addEventListener('pointerdown',e=>{view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});});view.addEventListener('pointermove',e=>{const last=pointers.get(e.pointerId);if(!last)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const[a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)distance=Math.max(5,Math.min(45,distance*pinch/d));pinch=d;}else{yaw-=(e.clientX-last.x)*.008;pitch=Math.max(.1,Math.min(1.5,pitch+(e.clientY-last.y)*.006));}draw();});for(const type of ['pointerup','pointercancel'])view.addEventListener(type,e=>{pointers.delete(e.pointerId);pinch=null;});view.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(5,Math.min(45,distance+e.deltaY*.01));draw();},{passive:false});}
  button.onclick=advance;$('[data-reset]').onclick=()=>{yaw=2.5;pitch=.8;distance=10;draw();};close.onclick=()=>dialog.close();dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});dialog.addEventListener('close',()=>{resume();resolveOpen?.(stage);resolveOpen=null;});
  return{open(index){pause();try{if(!renderer)initialize();stage=Math.max(stage,index);updateUI();dialog.showModal();resize();return new Promise(resolve=>{resolveOpen=resolve;});}catch(error){resume();console.error(error);return Promise.reject(error);}}};
 }
 root.BurialOpening={create};
})(window);
