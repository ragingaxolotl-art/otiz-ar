/* Nested canopic equipment: removable wooden enclosures and a lift-off calcite lid. */
(function(root){'use strict';
 const names=['Carter 266 · Canopy and four protective goddesses','Carter 266a · Gilded wooden canopic shrine','Carter 266b · Calcite canopic chest','Carter 266b · Four head-shaped canopic stoppers'];
 function create({THREE:T,loader,study=false,chrome=false,message=()=>{},onChange=()=>{}}){
  const root=new T.Group();root.name='nested-canopic-equipment';
  const parts={},homes={},starts={},targets={},collected=new Set();let maxStage=0,stage=0,opened=false,animationStart=0,moving=false,ready=false;
  const $=id=>document.getElementById(id),panel=$('canopic-contents'),status=$('canopic-status'),next=$('canopic-next'),previous=$('canopic-previous');
  function collect(scene,prefix){const g=new T.Group();g.name=prefix;const meshes=[];scene.traverse(o=>{if(o.isMesh&&o.name.startsWith(prefix))meshes.push(o)});meshes.forEach(o=>g.attach(o));return g;}
  function fit(group,dimensions,bottom=0){const box=new T.Box3().setFromObject(group),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());group.scale.set(...dimensions.map((n,i)=>n/size.getComponent(i)));group.position.set(-center.x*group.scale.x,bottom-box.min.y*group.scale.y,-center.z*group.scale.z);return group;}
  function save(){for(const[k,p]of Object.entries(parts)){root.add(p);homes[k]=p.position.clone();targets[k]=p.position.clone();}}
  function ui(){if(!panel)return;panel.hidden=study||!opened;status.textContent=names[stage];next.textContent=['Open outer canopy','Open wooden shrine','Lift calcite lid','Four stoppers revealed'][stage];next.disabled=stage===3||moving;previous.disabled=stage===0||moving;$('canopic-reset').disabled=moving;$('canopic-hint').textContent=stage===3?'The four head-shaped stoppers closed the compartments holding the king’s internal organs.':stage===2?'The stone lid lifts off; it has no hinges.':stage===1?'The wooden shrine is bottomless and lifts away from the calcite chest.':'The canopy and four goddesses surround the gilded wooden shrine. Remove the enclosures in order.';}
  function setStage(value,instant=false){
   if(!ready||moving&&!instant)return;stage=Math.max(0,Math.min(3,value));maxStage=Math.max(maxStage,stage);
   if(chrome&&study){
    // Skip the enclosed stone meshes until their covering lifts. Keep the
    // wood visible through the canopy and preserve all captured layers.
    parts.chest.visible=parts.lid.visible=stage>=2&&!collected.has('chest');
    parts.heads.visible=stage>=3&&!collected.has('heads');
   }
   const shifts={canopy:stage>=1?[-1.55,.35,0]:[0,0,0],wood:stage>=2?[1.25,.45,0]:[0,0,0],chest:[0,0,0],heads:stage>=3?[0,.16,0]:[0,0,0],lid:stage>=3?[0,.72,.55]:[0,0,0]};
   if(study&&stage===3){
    // Separate the stoppers from the lid in the smaller inspection pane.
    shifts.heads=[0,chrome ? .43 : .50,0];shifts.lid=[0,.93,-.08];
   }
   for(const[k,p]of Object.entries(parts)){starts[k]=p.position.clone();targets[k]=homes[k].clone().add(new T.Vector3(...shifts[k]));if(instant)p.position.copy(targets[k]);}
   // Start both rows inside the stone box as the lid lifts away.
   if(chrome&&study&&stage===3&&!instant)starts.heads.y=homes.heads.y-.35;
   moving=!instant;animationStart=performance.now();ui();onChange();if(!instant)message(names[stage]);
  }
  function alignHeads(group,display=false){
   // The source scan shows three stoppers, with the fourth opening empty.
   // Reuse one facing left to illustrate the missing fourth in its seat.
   if(group.children.length!==3)return;
   const fourth=group.children[2].clone();
   fourth.name='canopic-head-stoppers-4';
   group.add(fourth);
   group.children.forEach((mesh,i)=>{
    mesh.position.set(0,0,0);
    mesh.rotation.y=display?(i<2?-1:1)*Math.PI/2:0;
    mesh.updateMatrix();
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    const b=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrix),center=b.getCenter(new T.Vector3());
    const x=i<2?1.05:2.26;
    const y=6.76+(display&&i%2?1.00:0);
    const z=display ? .34 : (i%2 ? -.24 : .95);
    mesh.position.set(x-center.x,y-b.min.y,z-center.z);
   });
  }
  async function init(){
   // Chrome uses the same compact source for every view including the book.
   // Neither opening nor revisiting a layer downloads another copy.
   const load=(compact,original)=>loader.loadAsync('assets/egypt/'+(chrome?'chrome-v1/'+compact:'models/'+original)+'.glb');
   const [gold,stone]=await Promise.all([load('canopic-shrine','canopic-shrine-ai'),load('canopic-chest','canopic-chest-opening')]);
   parts.canopy=fit(collect(gold.scene,'canopic-canopy'),[1.22,1.98,1.65]);
   parts.wood=fit(collect(gold.scene,'canopic-wooden-shrine'),[.90,1.36,.90],.11);
   parts.chest=collect(stone.scene,'calcite-chest-body');parts.heads=collect(stone.scene,'canopic-head-stoppers');parts.lid=collect(stone.scene,'calcite-chest-lid');
   if(chrome)alignHeads(parts.heads,study);
   const box=new T.Box3().setFromObject(parts.chest),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),scale=new T.Vector3(.80/size.x,.82/size.y,.80/size.z);
   for(const k of ['chest','heads']){parts[k].scale.copy(scale);parts[k].position.set(-center.x*scale.x,.13-box.min.y*scale.y,-center.z*scale.z);}
   // In the museum display the stoppers are raised above the box. Seat them
   // beneath its lid for the closed teaching assembly, then raise them to study.
   parts.heads.position.y-=.22;
   fit(parts.lid,[.80,.15,.80],chrome ? .938 : .96);save();ready=true;setStage(0,true);return root;
  }
  if(!study){
   next.onclick=()=>setStage(stage+1);previous.onclick=()=>setStage(stage-1);$('canopic-reset').onclick=()=>setStage(0);$('canopic-close').onclick=()=>$('put-back').click();
  }
  const defs=[{key:'heads',id:'canopic-heads',name:'Four head-shaped canopic stoppers',parts:['heads']},{key:'chest',id:'canopic-chest',name:'Calcite canopic chest and lid',parts:['chest','lid']},{key:'wood',id:'canopic-wood',name:'Gilded wooden canopic shrine',parts:['wood']},{key:'canopy',id:'canopic',name:'Canopy and four protective goddesses',parts:['canopy']}];
  function nextKey(){
   if(study&&(moving||stage!==3))return null;
   return maxStage===3?defs.find(d=>!collected.has(d.key))?.key:null;
  }
  function studyTarget(key){
   const def=defs.find(d=>d.key===key);
   if(!def||collected.has(key)||!nextKey())return null;
   const source=new T.Group();
   for(const name of def.parts){
    const copy=parts[name].clone(true);
    if(study)copy.position.copy(homes[name]);
    source.add(copy);
   }
   return{...def,room:'treasury',source};
  }
  function collectTarget(){return studyTarget(nextKey());}
  const ray=new T.Raycaster(),bounds=new T.Box3(),point3=new T.Vector3();
  function hit(point,camera){
   if(moving||stage!==3)return null;
   root.updateWorldMatrix(true,true);
   ray.setFromCamera(point,camera);
   let best=Infinity,key=null;
   for(const def of defs){
    if(collected.has(def.key))continue;
    for(const name of def.parts){
     bounds.setFromObject(parts[name]);
     if(!ray.ray.intersectBox(bounds,point3))continue;
     const d=point3.distanceToSquared(ray.ray.origin);
     if(d<best){best=d;key=def.key;}
    }
   }
   return key;
  }
  return{root,parts,init,collectTarget,studyTarget,hit,get moving(){return moving;},get nextKey(){return nextKey();},
   get layer(){return defs[3-stage];},get openedStage(){return maxStage;},
   get remaining(){return defs.filter(d=>!collected.has(d.key));},
   collect(key){const target=defs.find(d=>d.key===key);if(!target||nextKey()!==key)return false;collected.add(key);for(const k of target.parts)parts[k].visible=false;onChange();return true;},get empty(){return collected.has('heads')&&collected.has('chest')&&collected.has('wood');},get complete(){return collected.has('canopy');},open(){opened=true;if(study&&maxStage)setStage(maxStage,true);ui();},close(){opened=false;moving=false;setStage(0,true);ui();},update(time){if(!moving)return;const t=Math.min(1,(time-animationStart)/650),ease=t*t*(3-2*t);for(const[k,p]of Object.entries(parts))p.position.lerpVectors(starts[k],targets[k],ease);if(t===1){moving=false;ui();onChange();}},get stage(){return stage;},get selectedName(){return names[stage];},get ready(){return ready;},setStage};
 }
 root.CanopicAssembly={create,names};
})(window);
