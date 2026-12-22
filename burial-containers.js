/* Existing textured burial equipment, adapted only for the separate outdoor study preview.
 * Source credits, copied-file hashes and teaching modifications: container-assets.json. */
(function(root){'use strict';
 async function create({THREE:T,scene,baseUrl='models/',modelUrls={},includeContents=true,loadShrine=(decoder,src)=>decoder.loadAsync(src),onStatus=()=>{}}){
  const loader=new T.GLTFLoader(),items=[],animations=[];
  const url=name=>modelUrls[name]||baseUrl.replace(/\/?$/,'/')+name;
  const goldInside=new T.MeshStandardMaterial({color:0x8e672c,metalness:.45,roughness:.72,side:T.DoubleSide});
  const stoneInside=new T.MeshStandardMaterial({color:0xb17c60,roughness:.94,side:T.DoubleSide});
  const layerDefs=[
   ['207','Outermost burial shrine',[3.63,2.98,5.265]],
   ['237','Second burial shrine',[2.75,2.35,4.03]],
   ['238','Third burial shrine',[2.29,2.08,3.565]],
   ['239','Innermost burial shrine',[1.81,1.92,3.09]]
  ];
  // These are reconstruction clearances, not surveyed ancient wall thicknesses.
  // The following full-size enclosure must fit inside the body, below the roof.
  const nextDimensions={'207':[2.75,2.35,4.03],'237':[2.29,2.08,3.565],'238':[1.81,1.92,3.09],'239':[1.62,1.48,2.76]};
  function cavityFor(number){const [w,h,l]=nextDimensions[number];return{width:w+.06,ceiling:h+.065,length:l+.06,floor:.025,childFloor:.04,wall:.02};}
  function bounds(group){group.updateWorldMatrix(true,true);return new T.Box3().setFromObject(group);}
  function finishMeshes(group){group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});}
  function makeItem({id,name,kind,group,footprint,pose,clearance}){
   let opened=false,busy=false,value=0,target=0,home=null;
   group.name=id;group.userData.containerId=id;finishMeshes(group);scene.add(group);
   const item={id,name,kind,group,footprint,clearance,
    get opened(){return opened;},get busy(){return busy;},
    open(){if(busy||opened)return false;opened=true;target=1;busy=true;return true;},
    close(){if(busy||!opened)return false;opened=false;target=0;busy=true;return true;},
    resetOpen(){value=target=0;opened=busy=false;pose(0);},
    setPosition(x,y,z,yaw=0){group.position.set(x,y,z);group.rotation.y=yaw;if(!home)home={x,y,z,yaw};},
    resetHome(){item.resetOpen();if(home)item.setPosition(home.x,home.y,home.z,home.yaw);},
    bounds(){return bounds(group);},
    update(dt){if(!busy)return;const speed=Math.min(.1,Math.max(0,dt||0))/1.35;value=target>value?Math.min(target,value+speed):Math.max(target,value-speed);const eased=value*value*(3-2*value);pose(eased);if(value===target)busy=false;}
   };
   item.resetOpen();items.push(item);return item;
  }
  // Flatten static glTF transforms while preserving all source UVs and materials.
  function flatten(source,dimensions,filter=()=>true){
   source.updateMatrixWorld(true);const selected=[];source.traverse(o=>{if(o.isMesh&&filter(o))selected.push(o);});
   if(!selected.length)throw Error('Container source has no matching surfaces');
   const box=new T.Box3();for(const mesh of selected){mesh.geometry.computeBoundingBox();box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));}
   const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
   const fit=new T.Matrix4().makeScale(dimensions[0]/size.x,dimensions[1]/size.y,dimensions[2]/size.z).multiply(new T.Matrix4().makeTranslation(-center.x,-box.min.y,-center.z));
   const group=new T.Group();for(const mesh of selected){const geometry=mesh.geometry.clone();geometry.applyMatrix4(fit.clone().multiply(mesh.matrixWorld));const copy=new T.Mesh(geometry,mesh.material);copy.name=mesh.name;group.add(copy);}return group;
  }
  function vertex(mesh,index){const a=mesh.geometry.attributes,p=new T.Vector3().fromBufferAttribute(a.position,index),n=a.normal?new T.Vector3().fromBufferAttribute(a.normal,index):new T.Vector3(0,1,0),uv=a.uv?new T.Vector2().fromBufferAttribute(a.uv,index):new T.Vector2();return{p,n,uv};}
  function mix(a,b,t){return{p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),uv:a.uv.clone().lerp(b.uv,t)};}
  function splitPolygon(poly,normal,constant){
   const inside=[],outside=[];for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=normal.dot(a.p)+constant,db=normal.dot(b.p)+constant,ia=da>=-1e-7,ib=db>=-1e-7;
    (ia?inside:outside).push(a);
    if(ia!==ib){const v=mix(a,b,da/(da-db));inside.push(v);outside.push(v);}
   }return{inside,outside};
  }
  function subtractBox(triangle,box){
   const planes=[[1,0,0,-box.min.x],[-1,0,0,box.max.x],[0,1,0,-box.min.y],[0,-1,0,box.max.y],[0,0,1,-box.min.z],[0,0,-1,box.max.z]];
   let inside=triangle;const outside=[];for(const[x,y,z,d]of planes){if(inside.length<3)break;const cut=splitPolygon(inside,new T.Vector3(x,y,z),d);if(cut.outside.length>=3)outside.push(cut.outside);inside=cut.inside;}return{inside,outside};
  }
  function emit(pool,poly){for(let k=1;k+1<poly.length;k++)for(const v of [poly[0],poly[k],poly[k+1]]){pool.positions.push(v.p.x,v.p.y,v.p.z);pool.normals.push(v.n.x,v.n.y,v.n.z);pool.uvs.push(v.uv.x,v.uv.y);}}
  function pool(){return{positions:[],normals:[],uvs:[]};}
  function meshFrom(data,material,name){if(!data.positions.length)return null;const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(data.normals,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uvs,2));geometry.computeBoundingBox();geometry.computeBoundingSphere();const mesh=new T.Mesh(geometry,material);mesh.name=name;return mesh;}
  function eachTriangle(mesh,callback){const geometry=mesh.geometry,index=geometry.index,count=index?index.count:geometry.attributes.position.count;for(let i=0;i<count;i+=3){const ids=[0,1,2].map(k=>index?index.getX(i+k):i+k);let material=mesh.material;if(Array.isArray(material)){const group=geometry.groups.find(g=>i>=g.start&&i<g.start+g.count);material=material[group?.materialIndex||0];}callback(ids.map(id=>vertex(mesh,id)),material);}}
  function addBox(group,width,height,depth,x,y,z,material=goldInside,name='added-interior-liner'){const mesh=new T.Mesh(new T.BoxGeometry(width,height,depth),material);mesh.position.set(x,y,z);mesh.name=name;group.add(mesh);return mesh;}
  function addLiner(group,[width,height,depth],material=goldInside){
   const wall=.035,back=-depth/2+.06,bottom=.055;
   addBox(group,width-.12,wall,depth-.12,0,bottom,0,material);
   addBox(group,width-.12,height-.25,wall,0,(height-.25)/2+bottom,back,material);
   for(const sign of [-1,1])addBox(group,wall,height-.25,depth-.15,sign*(width/2-.065),(height-.25)/2+bottom,-.015,material);
  }
  function shrineLiner(group,c){
   const h=c.ceiling-c.floor,w=c.wall;
   addBox(group,c.width+w*2,c.floor,c.length+w*2,0,c.floor/2,0,goldInside,'added-interior-floor');
   addBox(group,c.width+w*2,w,c.length+w*2,0,c.ceiling+w/2,0,goldInside,'added-interior-ceiling');
   addBox(group,c.width+w*2,h,w,0,c.floor+h/2,-c.length/2-w/2,goldInside,'added-interior-back');
   for(const sign of[-1,1])addBox(group,w,h,c.length,sign*(c.width/2+w/2),c.floor+h/2,0,goldInside,'added-interior-side');
  }
  function prepareShrine(flat,number,dimensions,cavity){
   const [width,height]=dimensions;
   // Preserve maximum roof extents. Raise the generated roof spring line where
   // it intruded into the next shell, and reduce the innermost body's excessive
   // cornice overhang. UVs remain attached to the original textured triangles.
   const breakY=number==='237'?height*.8:number==='238'?height*.8:null;
   const targetY=cavity.ceiling+cavity.wall+.008;
   for(const mesh of flat.children){
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++){
     let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     if(breakY&&targetY>breakY)y=y<=breakY?y*targetY/breakY:targetY+(y-breakY)*(height-targetY)/(height-breakY);
     if(number==='239'){
      const ax=Math.abs(x),oldBody=width*.45,newBody=(cavity.width+cavity.wall*2+.02)/2,edge=width/2;
      x=Math.sign(x)*(ax<=oldBody?ax*newBody/oldBody:newBody+(ax-oldBody)*(edge-newBody)/(edge-oldBody));
     }
     p.setXYZ(i,x,y,z);
    }
    mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingBox();
   }
   // Remove all generated surfaces that intrude into the reserved hollow cavity,
   // including triangles which span it without a vertex inside.
   const hole=new T.Box3(new T.Vector3(-cavity.width/2,cavity.floor,-cavity.length/2),new T.Vector3(cavity.width/2,cavity.ceiling,cavity.length/2));
   for(const mesh of [...flat.children]){
    const byMaterial=new Map();eachTriangle(mesh,(triangle,material)=>{if(!byMaterial.has(material))byMaterial.set(material,pool());const out=byMaterial.get(material);subtractBox(triangle,hole).outside.forEach(poly=>emit(out,poly));});
    flat.remove(mesh);for(const[material,data]of byMaterial){const clean=meshFrom(data,material,mesh.name);if(clean)flat.add(clean);}
   }
   return flat;
  }
  function hingeLeaf(parent,leaf,sign){
   const box=bounds(leaf),pivot=new T.Group();pivot.name=leaf.name+'-hinge';pivot.position.set(sign<0?box.min.x:box.max.x,0,box.min.z+.012);parent.add(pivot);pivot.attach(leaf);return pivot;
  }
  function splitShrine(flat,dimensions,cavity){
   const [width,height,depth]=dimensions,shell=new T.Group(),left=new T.Group(),right=new T.Group();
   const doorBox=new T.Box3(new T.Vector3(-width*.40,height*.035,cavity.length/2+.005),new T.Vector3(width*.40,Math.min(height*.90,cavity.ceiling+.025),depth*.5+.08));
   for(const mesh of [...flat.children]){
    const byMaterial=new Map();eachTriangle(mesh,(triangle,material)=>{if(!byMaterial.has(material))byMaterial.set(material,{shell:pool(),left:pool(),right:pool()});const out=byMaterial.get(material),cut=subtractBox(triangle,doorBox);cut.outside.forEach(poly=>emit(out.shell,poly));if(cut.inside.length>=3){const sides=splitPolygon(cut.inside,new T.Vector3(1,0,0),0);if(sides.inside.length>=3)emit(out.right,sides.inside);if(sides.outside.length>=3)emit(out.left,sides.outside);}});
    for(const[material,pools]of byMaterial)for(const[name,holder]of[['shell',shell],['left',left],['right',right]]){const part=meshFrom(pools[name],material,'shrine-'+name);if(part)holder.add(part);}
   }
   // The added backs are on newly exposed surfaces only; exterior decoration stays intact.
   const leafWidth=width*.4,leafHeight=doorBox.max.y-doorBox.min.y,z=cavity.length/2+.018;
   for(const[holder,sign]of[[left,-1],[right,1]])addBox(holder,leafWidth,leafHeight,.02,sign*leafWidth*.5,(doorBox.min.y+doorBox.max.y)/2,z,goldInside,'added-door-back');
   const group=new T.Group();group.add(shell);left.name='shrine-door-left';right.name='shrine-door-right';group.add(left,right);shrineLiner(group,cavity);
   return{group,hinges:[hingeLeaf(group,left,-1),hingeLeaf(group,right,1)]};
  }
  async function shrine(def){
   const[number,name,dimensions]=def;onStatus('Loading '+name.toLowerCase()+'…');const gltf=await loadShrine(loader,url('shrine-'+number+'.glb')),cavity=cavityFor(number),flat=prepareShrine(flatten(gltf.scene,dimensions),number,dimensions,cavity);let group,hinges;
   if(number==='207'){
    group=flat;const left=group.getObjectByName('shrine-door-left'),right=group.getObjectByName('shrine-door-right');if(!left||!right)throw Error('Outer shrine source doors are missing');
    hinges=[hingeLeaf(group,left,-1),hingeLeaf(group,right,1)];shrineLiner(group,cavity);
   }else({group,hinges}=splitShrine(flat,dimensions,cavity));
   const item=makeItem({id:'burial-shrine-'+number+'-ai',name,kind:'shrine',group,footprint:[dimensions[0],dimensions[2]],clearance:[dimensions[0]+.5,dimensions[2]+dimensions[0]*.55+.5],pose:t=>{hinges[0].rotation.y=-Math.PI*.55*t;hinges[1].rotation.y=Math.PI*.55*t;}});item.cavity=cavity;item.dimensions=dimensions;return item;
  }
  async function sarcophagus(){
   onStatus('Loading the stone sarcophagus…');const gltf=await loader.loadAsync(url('stone-source.glb'));
   const materialNames=mesh=>(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>m.name||'');
   const group=flatten(gltf.scene,[1.62,1.48,2.76],mesh=>materialNames(mesh).some(n=>n.startsWith('King-tut-stone_sarc')||n==='Granite_Brown'));
   let faceTop=0;for(const mesh of group.children)if(materialNames(mesh).some(n=>n.startsWith('King-tut-stone_sarc')))faceTop=Math.max(faceTop,bounds(mesh).max.y);
   const cutY=Math.max(.85,Math.min(1.29,faceTop-.025)),lid=new T.Group(),body=new T.Group();
   for(const mesh of [...group.children]){
    const splitMaterials=new Map();eachTriangle(mesh,(triangle,material)=>{if(!splitMaterials.has(material))splitMaterials.set(material,{upper:pool(),lower:pool()});const p=splitMaterials.get(material),cut=splitPolygon(triangle,new T.Vector3(0,1,0),-cutY);if(cut.inside.length>=3)emit(p.upper,cut.inside);if(cut.outside.length>=3)emit(p.lower,cut.outside);});
    for(const[material,p]of splitMaterials){const low=meshFrom(p.lower,material,'stone-decorated-body'),high=meshFrom(p.upper,material,'stone-lid-cap');if(low)body.add(low);if(high)lid.add(high);}
    group.remove(mesh);
   }
   // Complete the newly exposed interior and the underside of the cap in plain stone.
   addLiner(body,[1.62,cutY+.18,2.76],stoneInside);
   addBox(lid,1.50,.065,2.63,0,cutY+.015,0,stoneInside,'added-cap-underside');
   addBox(body,1.53,.045,2.66,0,.075,0,stoneInside,'added-stone-floor');
   group.add(body,lid);const home=lid.position.clone();
   return makeItem({id:'stone-sarcophagus',name:'Stone sarcophagus',kind:'sarcophagus',group,footprint:[1.62,2.76],clearance:[4.0,3.2],pose:t=>{lid.position.copy(home);lid.position.y+=Math.sin(Math.min(1,t/.35)*Math.PI/2)*1.05;lid.position.x+=Math.max(0,(t-.25)/.75)*2.0;}});
  }
  async function coffins(){
   onStatus('Loading the three coffin copies…');const gltf=await loader.loadAsync(url('coffins.glb'));
   const defs=[['outer','coffin-assembly','middle-coffin-group',2.24],['middle','middle-coffin-group','innermost-coffin',2.04],['inner','innermost-coffin',null,1.88]];
   for(const[name,node,remove,length]of defs){
    const source=gltf.scene.getObjectByName(node);if(!source)throw Error('Missing '+name+' coffin source');
    const model=source.clone(true);model.position.set(0,0,0);model.quaternion.identity();model.scale.set(1,1,1);if(remove)model.getObjectByName(remove)?.removeFromParent();
    const oriented=new T.Group();oriented.rotation.x=-Math.PI/2;oriented.add(model);const group=new T.Group();group.add(oriented);group.updateMatrixWorld(true);
    let box=bounds(group),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),scale=length/size.z;oriented.scale.setScalar(scale);oriented.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);group.updateMatrixWorld(true);box=bounds(group);size=box.getSize(new T.Vector3());
    const lid=model.getObjectByName(name+'-lid');if(!lid)throw Error('Missing '+name+' coffin lid');const home=lid.position.clone(),worldScale=lid.getWorldScale(new T.Vector3()),slide=(size.x+.23)/worldScale.x;
    makeItem({id:name+'-coffin-ai',name:({outer:'Outermost coffin',middle:'Middle coffin',inner:'Innermost gold coffin'})[name],kind:'coffin',group,footprint:[size.x,size.z],clearance:[size.x*2+.55,size.z+.4],pose:t=>{lid.position.copy(home);lid.position.z+=Math.min(1,t/.25)*.11/worldScale.z;lid.position.x+=Math.max(0,(t-.18)/.82)*slide;}});
   }
  }
  // Load independent sources concurrently; return a stable outside-to-inside item order.
  await Promise.all([...layerDefs.map(shrine),...(includeContents?[sarcophagus(),coffins()]:[])]);
  const order=['burial-shrine-207-ai','burial-shrine-237-ai','burial-shrine-238-ai','burial-shrine-239-ai','stone-sarcophagus','outer-coffin-ai','middle-coffin-ai','inner-coffin-ai'];
  items.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));onStatus(includeContents?'Eight full-size container copies ready.':'Four fitted burial shrines ready.');
  return{items,update(dt){for(const item of items)item.update(dt);},resetAll(){for(const item of items)item.resetHome();}};
 }
 root.ExteriorContainers={create};
})(window);
