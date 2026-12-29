'use strict';
const T=window.AFRAME.THREE,$=id=>document.getElementById(id),stage=$('stage'),pane=$('pane'),zoom=$('zoom'),split=$('split'),M=QIN.models.find(v=>v.k===location.hash.slice(1))||QIN.models[0],cart=M.k==='chariot',R=QIN.parts;
let last='',li='';for(let o of QIN.models){if(last!==o.cat)li+='<h3>'+o.cat+'</h3>';last=o.cat;li+='<a href="#'+o.k+'" class="'+(o===M?'on ':'')+(o.k==='chariot'?'big':'')+'"><img src="'+o.img+'" alt=""><span>'+o.title+'<small>'+o.source+'</small></span></a>'}
$('items').innerHTML=li;let active=document.querySelector('#items a.on');if(!cart)active.scrollIntoView({block:'nearest',inline:'center'});
document.title=M.title+' · Qin';$('title').textContent=M.title;$('tag').textContent=M.han+'   /   '+M.source;$('download').hidden=true;$('notes').textContent=M.note;$('partbox').hidden=!cart;
$('links').innerHTML='<a href="Photos.html#'+M.set+'">Reference photographs</a><a href="Credits.csv">Credits</a>';
const installed=window.qinMuseumNumbers?.[M.k];
if(installed){
  const visit=document.createElement('a');
  visit.href='../../china-pit-2-walk.html#displays-'+installed;
  visit.textContent='Visit museum case '+installed+' →';
  $('links').prepend(visit);
}
$('meta').textContent=M.tri.toLocaleString('en-US')+' triangles · '+(cart?'13 separate groups':'Museum study')+' · '+M.height.toFixed(2)+' m display height · Approximate';
let photo=0;function setphoto(n){photo=(n+M.ref.length)%M.ref.length;const o=QIN.pics[M.ref[photo]];PitSite.picture($('actual'),o.k).catch(console.warn);$('refurl').href=o.url;$('cap').textContent=o.cap;$('actual').alt=o.cap}
$('next').onclick=()=>setphoto(photo+1);$('prev').onclick=()=>setphoto(photo-1);setphoto(0);
if(M.ref.length<2)$('prev').hidden=$('next').hidden=true;
$('compare').onclick=()=>{$('compare').setAttribute('aria-pressed',pane.classList.toggle('compare'));size()};
window.onhashchange=()=>location.reload();
function no3d(e){console.error(e);$('tip').textContent='Refresh to try loading this model again.';stage.style.background='center / contain no-repeat url("'+M.img+'")';document.body.dataset.ready='error'}
let scene,renderer,cam,root,groups=[],scale,az,el,drag,dx,dy,focus,flat=false,selected=-1;
async function unpack(raw){
 let bytes=new Uint8Array(raw),n=new DataView(raw).getUint32(12,true),g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+n))),base=n+28;
 const tex=await Promise.all((g.textures||[]).map(async t=>{let im=g.images[t.source],v=g.bufferViews[im.bufferView],from=base+(v.byteOffset||0),url=URL.createObjectURL(new Blob([bytes.subarray(from,from+v.byteLength)],{type:im.mimeType})),a=await new T.TextureLoader().loadAsync(url);URL.revokeObjectURL(url);a.flipY=false;a.anisotropy=4;return a}));
 function attr(i){
  let a=g.accessors[i],v=g.bufferViews[a.bufferView],s={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],C={5126:Float32Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array}[a.componentType];
  if(v.byteStride&&v.byteStride!==C.BYTES_PER_ELEMENT*s)throw Error('unexpected stride');
  return new T.BufferAttribute(new C(raw,base+(v.byteOffset||0)+(a.byteOffset||0),a.count*s),s,!!a.normalized);
 }
 const geo=g.meshes.map(m=>{
  const p=m.primitives[0],q=new T.BufferGeometry(),a=p.attributes,props=g.materials[p.material],s=props.pbrMetallicRoughness||{},f=s.baseColorFactor||[1,1,1,1];
  for(let [k,l] of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'}))if(k in a)q.setAttribute(l,attr(a[k]));
  q.setIndex(attr(p.indices));let mat=new T.MeshStandardMaterial({side:T.DoubleSide,color:new T.Color(f[0],f[1],f[2]),roughness:s.roughnessFactor??1,metalness:s.metallicFactor??1,vertexColors:'COLOR_0' in a});
  if(s.baseColorTexture){mat.map=tex[s.baseColorTexture.index];mat.map.colorSpace=T.SRGBColorSpace}
  if(s.metallicRoughnessTexture)mat.roughnessMap=mat.metalnessMap=tex[s.metallicRoughnessTexture.index];
  if(props.normalTexture)mat.normalMap=tex[props.normalTexture.index];return [q,mat]});
 function rec(i){let nd=g.nodes[i],obj=nd.mesh===undefined?new T.Group():new T.Mesh(...geo[nd.mesh]);obj.name=nd.name||'';
 if(nd.translation)obj.position.fromArray(nd.translation);if(nd.rotation)obj.quaternion.fromArray(nd.rotation);if(nd.scale)obj.scale.fromArray(nd.scale);if(nd.matrix){obj.matrix.fromArray(nd.matrix);obj.matrix.decompose(obj.position,obj.quaternion,obj.scale)}
 if(nd.children)for(let j of nd.children)obj.add(rec(j));return obj}
 const out=new T.Group();for(let i of g.scenes[g.scene||0].nodes)out.add(rec(i));return out
}
const separations=[[-.38,.05,0],[-.39,-.32,0],[-.42,0,.65],[-.42,0,-.65],[.22,-.15,0],[-.66,.65,0],[-.07,.36,0],[.79,0,.81],[.98,0,.31],[.98,0,-.31],[.79,0,-.81],[.45,.79,0],[-.16,.32,-.93]];
function frame(){
 root.updateMatrixWorld(true);let box=new T.Box3();groups.forEach(o=>{if(o.visible)box.expandByObject(o)});if(box.isEmpty())box.setFromObject(root);
 focus=box.getCenter(new T.Vector3());let d=box.getSize(new T.Vector3());scale={h:Math.max(d.y,.05),w:Math.max(d.x,d.z,.06),xz:Math.hypot(d.x,d.z)};dx=dy=0;zoom.value=1;
}
function draw(){
 if(!root||!focus)return;
 let ratio=stage.clientWidth/Math.max(1,stage.clientHeight),elev=scale.h*Math.cos(el)+scale.xz*Math.abs(Math.sin(el))*.75;
 let span=Math.max(scale.h*1.18,elev*1.04,scale.xz*1.035/ratio)*1.025 / Number(zoom.value);
 cam.left=-span*ratio/2;cam.right=-cam.left;cam.top=span/2;cam.bottom=-cam.top;
 let aim=focus.clone().add(new T.Vector3(dx*Math.cos(az),dy,-dx*Math.sin(az)));cam.position.set(Math.sin(az)*Math.cos(el)*12,Math.sin(el)*12,Math.cos(az)*Math.cos(el)*12).add(aim);cam.lookAt(aim);cam.updateProjectionMatrix();renderer.render(scene,cam);stage.dataset.span=span
}
function size(){if(renderer){renderer.setSize(stage.clientWidth,Math.max(1,stage.clientHeight),false);draw()}}
function spread(){groups.forEach((o,i)=>o.position.copy(o.userData.rest).addScaledVector(new T.Vector3(...separations[i]),+split.value));frame();draw()}
function visibility(which){
 selected=which;groups.forEach((obj,i)=>{obj.visible=which===-1||which===i;const c=$('c'+i);c.checked=obj.visible;$('b'+i).classList.toggle('on',which===i)});
 $('badge').textContent=which<0?'No. 1 · Four-horse team':R[which].title;frame();draw()
}
function reset(){az=cart ? .61 : 0;el=cart ? .266 : .035;split.value=0;flat=false;scene.overrideMaterial=null;$('shape').setAttribute('aria-pressed',false);if(cart){visibility(-1);spread()}else{frame();draw()}}
async function load(raw,detail){
 const model=await unpack(raw);
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));stage.append(renderer.domElement);
 scene=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,.01,60);const clay=new T.MeshStandardMaterial({color:0xc4b2a0,roughness:.82,side:T.DoubleSide});
 scene.add(new T.HemisphereLight(0xfff8f0,0xd5c8b9,cart?1.97:1.34));
 for(let [x,y,z,s,c] of [[4,6,3,2.4,0xffeeda],[-3,3,-4,1.42,0xfff0d8],[-4,1,1,.7,0xcbdfff],[1,2,-1,.6,0xfbf8ec]]){let l=new T.DirectionalLight(c,s);l.position.set(x,y,z);scene.add(l)}
 root=model;scene.add(root);groups=root.children;
 if(cart){
 if(groups.length!==13)throw Error('Missing parts');
 $('partlist').innerHTML=R.map((p,i)=>'<div class=part><input type=checkbox id=c'+i+' checked aria-label="Show '+p.title+'"><button id=b'+i+' title="Isolate '+p.title+'">'+p.title.replace(' • ','  ')+'</button><a download title="Save '+p.title+'" aria-label="Save '+p.title+'" href="#">↓</a></div>').join('');
 groups.forEach((o,i)=>{o.userData.rest=o.position.clone();$('b'+i).onclick=()=>visibility(selected===i?-1:i);$('c'+i).onchange=e=>{selected=-1;o.visible=e.target.checked;document.querySelectorAll('.part button').forEach(b=>b.classList.remove('on'));if(!groups.some(o=>o.visible))visibility(-1);else{$('badge').textContent=groups.filter(o=>o.visible).length+' of 13 groups';frame();draw()}}});
 split.oninput=spread;$('together').onclick=()=>{split.value=0;visibility(-1);spread()};
 }
 $('shape').onclick=()=>{flat=!flat;scene.overrideMaterial=flat?clay:null;$('shape').setAttribute('aria-pressed',flat);draw()};
 $('turn').onclick=()=>{az+=Math.PI*.5;draw()};$('reset').onclick=reset;zoom.oninput=draw;
 stage.onpointerdown=e=>{stage.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2}};
 stage.onpointermove=e=>{if(!drag)return;let x=e.clientX-drag.x,y=e.clientY-drag.y;if(drag.pan){dx-=x*stage.dataset.span/stage.clientHeight;dy+=y*stage.dataset.span/stage.clientHeight}else{az-=x*.012;el=Math.max(-1.45,Math.min(1.45,el+y*.008))}drag.x=e.clientX;drag.y=e.clientY;draw()};
 stage.onlostpointercapture=stage.onpointerup=stage.onpointercancel=()=>drag=null;stage.oncontextmenu=e=>e.preventDefault();
 stage.onwheel=e=>{e.preventDefault();zoom.value=Number(zoom.value)*Math.exp(-e.deltaY*.002);draw()};
 new ResizeObserver(size).observe(stage);size();reset();$('tip').textContent=matchMedia('(pointer:coarse)').matches?'Drag to turn':'Drag to turn  ·  Shift + drag to pan';if(!cart)$('badge').textContent=detail?'Full model':'Offline · 1K preview';
 document.body.dataset.ready='true';document.body.dataset.key=M.k;
}

// Turn the installed near mesh into a standard GLB on demand. Single-part
// exports keep the same origin and axes as the assembled chariot.
async function caseGLB(asset,height,selected=-1){
  const {key,parts,texture,dims}=asset;
  const doc={asset:{version:'2.0',generator:'Field Lab · Pit 2 museum study'},scene:0,
    scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[],materials:[]};
  const pieces=[];let offset=0;
  function add(bytes,target){
    const data=new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const id=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:data.length,target})-1;
    pieces.push(data);offset+=data.length;
    const pad=(4-offset%4)%4;
    if(pad)pieces.push(new Uint8Array(pad));
    offset+=pad;return id;
  }
  function attribute(data,type,componentType,extra={}){
    const bufferView=add(data,type==='SCALAR'?34963:34962);
    const count=data.length/({SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type]);
    return doc.accessors.push({bufferView,componentType,count,type,...extra})-1;
  }
  const pbr={metallicFactor:texture?0:.26,roughnessFactor:texture?.9:.62};
  if(texture){
    const img=new Image();img.src=texture;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
    canvas.getContext('2d').drawImage(img,0,0);
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    doc.images=[{mimeType:'image/png',bufferView:add(new Uint8Array(await png.arrayBuffer()))}];
    doc.textures=[{source:0}];pbr.baseColorTexture={index:0};
  }
  doc.materials.push({doubleSided:true,pbrMetallicRoughness:pbr});
  for(const [i,part] of parts.entries()){
    if(selected>=0&&i!==selected)continue;
    const {xyz,normals,detail,indices,near}=PitCaseModels.unpack(part,dims,!!texture);
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    const normal=new Float32Array(normals.length);
    for(let j=0;j<xyz.length;j+=3){
      const n=Math.hypot(normals[j],normals[j+1],normals[j+2]);
      for(let a=0;a<3;a++){
        xyz[j+a]*=height;
        min[a]=Math.min(min[a],xyz[j+a]);max[a]=Math.max(max[a],xyz[j+a]);
        normal[j+a]=n?normals[j+a]/n:Number(a===1);
      }
    }
    const attributes={POSITION:attribute(xyz,'VEC3',5126,{min,max}),NORMAL:attribute(normal,'VEC3',5126)};
    if(texture)attributes.TEXCOORD_0=attribute(detail,'VEC2',5123,{normalized:true});
    else attributes.COLOR_0=attribute(Float32Array.from(detail,x=>x/255),'VEC3',5126);
    const mesh=doc.meshes.push({name:part.name,primitives:[{attributes,indices:attribute(indices.subarray(0,near),'SCALAR',5123),material:0}]})-1;
    doc.scenes[0].nodes.push(doc.nodes.push({name:part.name,mesh})-1);
  }
  if(!doc.nodes.length)throw Error('Missing part for '+key);
  doc.buffers=[{byteLength:offset}];
  const json=new TextEncoder().encode(JSON.stringify(doc)),size=Math.ceil(json.length/4)*4;
  const header=new Uint32Array([0x46546c67,2,28+size+offset,size,0x4e4f534a]);
  const tail=new Uint32Array([offset,0x004e4942]);
  return new Blob([header,json,new Uint8Array(size-json.length).fill(32),tail,...pieces],{type:'model/gltf-binary'});
}
async function openCase(){
  const models=await PitSite.data('c'+installed);
  const obj=models.find(v=>v.key===M.k);
  const file=await caseGLB(obj,M.height);
  await load(await file.arrayBuffer(),true);
  $('download').href=URL.createObjectURL(file);
  $('download').download='Qin-'+M.k+'-study.glb';$('download').hidden=false;
  if(cart)for(const [i,link] of [...document.querySelectorAll('#partlist a')].entries()){
    link.href='#';link.download='Qin-No-1-part-'+String(i+1).padStart(2,'0')+'.glb';
    link.onclick=async e=>{
      e.preventDefault();
      const single=await caseGLB(obj,M.height,i);
      link.href=URL.createObjectURL(single);link.onclick=null;link.click();
    };
  }
}
openCase().catch(no3d);
