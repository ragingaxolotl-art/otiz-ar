'use strict';
// Each roster entry owns its transform. Batches are disposable render buffers,
// never the source of an identity, team, or pose.
function createPitArmy(T,scene,noise,redraw){
  const pkg=window.pitTwoRanks,group=new T.Group();
  group.name='Pit 2 • reconstructed ranks';
  scene.add(group);
  const clay=new T.ShaderMaterial({
    uniforms:{sand:{value:noise}},
    vertexShader:`
      attribute float ao;
      varying vec3 P,N,tint;
      varying float shade;
      void main(){
        P=(instanceMatrix*vec4(position,1.)).xyz;
        N=normalize(mat3(instanceMatrix)*normal);
        tint=instanceColor;
        shade=ao;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      uniform sampler2D sand;
      varying vec3 P,N,tint;
      varying float shade;
      void main(){
        vec3 n=normalize(N),eye=normalize(cameraPosition-P);
        vec2 uv=vec2(P.x+P.z*.68,P.y+P.z*.56-P.x*.38);
        vec3 earth=texture2D(sand,uv*.87).xyz-.5;
        vec3 grit=texture2D(sand,uv*4.3).xyz-.5;
        float variation=earth.x*.33+earth.z*.19+grit.x*.2+grit.y*.19+grit.z*.18;
        float pool=.25*(1.+cos((P.x+4.)*.524))*(1.+cos((P.z+3.)*.524));
        vec3 lightDir=normalize(vec3(.48-.34*sin(P.x*.524),.87,-.49+.26*cos(P.z*.524)));
        float diffuse=max(0.,dot(n,lightDir));
        float bounced=.46+.135*n.y+.14*max(0.,dot(n,eye));
        float light=(bounced+diffuse*.59+.07*pow(max(0.,dot(reflect(-lightDir,n),eye)),8.))*(.93+.28*pool);
        vec3 colour=tint*vec3(1.06,1.,.95)*light*(1.+variation)*(.26+.74*shade);
        colour+=vec3(.115,.093,.065)*pow(max(0.,1.-dot(n,eye)),3.)*max(n.y,0.);
        colour+=vec3(.115,.079,.049)*smoothstep(.1,.38,earth.x+grit.x*.45);
        vec3 view=P-cameraPosition;
        gl_FragColor=vec4(mix(colour,vec3(.337,.296,.29),1.-exp(-dot(view,view)*.000047)),1.);
      }`
  });
  const binary=atob(pkg.data),bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  delete pkg.data;
  const reader=new DataView(bytes.buffer),batches={},groups=[];
  let cursor=0;
  const key=p=>p.source+':'+p.variant;
  const counts={};
  for(const item of pkg.items)counts[key(item)]=(counts[key(item)]||0)+1;
  for(const [name,levels] of Object.entries(pkg.shapes)){
    batches[name]=levels.map(([nv,ni])=>{
      const geo=new T.BufferGeometry(),pos=new Float32Array(nv*3),normal=new Int8Array(nv*3),ao=new Uint8Array(nv);
      for(let i=0;i<nv;i++){
        for(let j=0;j<3;j++){
          pos[3*i+j]=reader.getInt16(cursor+2*j,true)/10000;
          normal[3*i+j]=reader.getInt8(cursor+6+j);
        }
        ao[i]=bytes[cursor+9];cursor+=10;
      }
      geo.setAttribute('position',new T.BufferAttribute(pos,3));
      geo.setAttribute('normal',new T.BufferAttribute(normal,3,true));
      geo.setAttribute('ao',new T.BufferAttribute(ao,1,true));
      geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,cursor,ni),1));cursor+=2*ni;
      const m=new T.InstancedMesh(geo,clay,counts[name]);
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.frustumCulled=false;
      group.add(m);groups.push(m);return m;
    });
  }
  const shadowMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){
      float d=dot(v,v);
      gl_FragColor=vec4(.102,.066,.037,.53*exp(-3.7*d)+.26*exp(-16.*d));
    }`});
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shadowMat,pkg.items.length);
  shadows.frustumCulled=false;group.add(shadows);
  const cells=new Map();
  function obstacle(x,z,w,d){
    const box=[x-w,z-d,x+w,z+d];
    for(let a=Math.floor(box[0]);a<=box[2];a++)for(let b=Math.floor(box[1]);b<=box[3];b++){
      const k=a*160+b;
      if(!cells.has(k))cells.set(k,[]);
      cells.get(k).push(box);
    }
  }
  const members=pkg.items.map((p,i)=>{
    const cart=p.role==='chariot',horse=p.role==='team'||p.role==='saddle';
    const M=new T.Matrix4().makeRotationY(p.yaw);
    M.scale(new T.Vector3(...p.scale));M.setPosition(p.x,0,p.z);
    const color=new T.Color(cart?'#835f42':pkg.palette[p.tone]).convertLinearToSRGB();
    const shadow=new T.Matrix4().makeRotationY(p.yaw);
    shadow.scale(new T.Vector3(cart?2.7:horse?3.6:1.65,1,cart?3.8:1.48));
    shadow.setPosition(p.x-.08,.009,p.z+.05);shadows.setMatrixAt(i,shadow);
    if(cart){obstacle(p.x,p.z,.78,1.5);obstacle(p.x+1.85,p.z,1.24,.16);}
    else if(horse)obstacle(p.x,p.z,1.09,.42);
    else obstacle(p.x,p.z,.385,.402);
    const sphere=new T.Sphere(new T.Vector3(p.x+(cart?1:0),.88,p.z),cart?2.75:horse?1.55:1.2);
    return {p,matrix:M,color,sphere,lods:batches[key(p)]};
  });
  // Replace a matching seat in the draw list, never superimpose two armies.
  // If a detail file fails the original figure stays visible and selectable.
  const field=typeof PitPlacements!=='undefined'?PitPlacements.library(T,noise):null;
  const faces=field&&typeof PitFaces!=='undefined'?PitFaces:null;
  const seats=faces?faces.plan(pkg.items):new Map(),soldiers=new Map();
  const assignments=new Map(),started=new Set(),ready=new Set(),masters=new Map();
  if(field)for(const m of members){
    const id=PitPlacements.select(m.p);
    if(!id)continue;
    // The study faces are fitted to the same photographic models on every
    // device. Museum object records and their unmodified meshes stay in cases.
    m.key=id;
    if(faces?.anchors[id]){
      m.seat=seats.get(faces.seat(m.p));
      soldiers.set(m.seat.key,m);
    }
    assignments.set(id,1+(assignments.get(id)||0));
  }
  async function install(id){
    started.add(id);
    try{
      const master=await field(id);
      masters.set(id,{...master,batches:new Map(),poses:new Map()});
      ready.add(id);
      redraw?.();
    }catch(e){console.warn('Using original ranks for '+id,e);}
  }
  // No per-soldier mesh files. A shared shape is made the first time it
  // actually enters the view at this level of detail.
  function modelFor(m,master,lod){
    const {levels,mat,dims,source,batches,poses}=master,id=m.key,look=m.seat?.look;
    const form=look?look.face:PitPlacements.variant(m.p,source);
    const key=form*2+lod;
    let batch=batches.get(key);
    if(!batch){
      let g=levels[lod];
      if(form&&look){
        const data=lod?(master.far??=faces.distant(T,levels)):(master.close??=faces.refine(T,levels,id));
        g=faces.sculpt(T,data,id,form);
      }else if(form){
        if(!poses.has(form))poses.set(form,PitPlacements.pose(T,levels,id,form));
        g=poses.get(form)[lod];
      }
      batch=new T.InstancedMesh(g,mat,assignments.get(id));
      batch.name='Ranks · '+id+' · '+form+' · '+lod;
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      batch.count=0;batch.visible=false;batch.frustumCulled=false;
      group.add(batch);groups.push(batch);batches.set(key,batch);
    }
    if(!m.fit||look!==m.fit.look){
      const matrix=look?faces.matrix(T,m.p,dims,look):PitPlacements.transform(T,m.p,dims);
      const color=look?faces.tone(T,m.color,look):m.color;
      m.fit={look,matrix,color,key:id,source};
    }
    return {batch,...m.fit};
  }
  function portrait(row){
    const m=soldiers.get(row.key),master=masters.get(m.key);
    return master?modelFor(m,master,0):null;
  }
  // Reuse the individual's mesh and world transform in the study camera.
  // A cart has no photo replacement. Its detailed wooden frame lives in
  // the original formation, independent of the bronze model in case 32.
  const byItem=new Map(members.map(m=>[m.p,m]));
  function studyModel(item){
    const m=byItem.get(item);
    if(!m)return null;
    if(m.key&&!started.has(m.key))install(m.key);
    const master=masters.get(m.key);
    if(master)return modelFor(m,master,0);
    return {matrix:m.matrix,color:m.color,batch:m.lods[0],key:item.source};
  }
  // A whole silhouette below a solid earth partition cannot be in view.
  // Allow extra clearance at each end for the width of the visible figure.
  function hiddenByBank(eye,m){
    const {x,z,scale}=m.p,h=Math.max(eye.y,scale[1]);
    if(h>=2.4||typeof PitTwo==='undefined')return false;
    const pad=m.p.role==='kneeling' ? .85 : m.seat ? .68 : 1.55;
    for(const [a,b,w,d,y] of PitTwo.banks){
      if(h>=y)continue;
      const across=w>d,t=across?(b+d/2-eye.z)/(z-eye.z):(a+w/2-eye.x)/(x-eye.x);
      if(!(t>0&&t<1))continue;
      const u=across?eye.x+t*(x-eye.x)-a:eye.z+t*(z-eye.z)-b;
      if(u>pad&&u<(across?w:d)-pad)return true;
    }
    return false;
  }
  function representation(m,d){
    const master=d<625&&masters.get(m.key);
    if(master)return modelFor(m,master,d<4.8*4.8?0:1);
    return {batch:m.lods[d<36?0:d<361?1:2],color:m.color,matrix:m.matrix};
  }

  function clear(x,z){
    return !(cells.get(Math.floor(x)*160+Math.floor(z))||[]).some(([a,b,c,d])=>x>a&&z>b&&x<c&&z<d);
  }
  const frustum=new T.Frustum(),vp=new T.Matrix4();
  function update(camera){
    if(!group.visible)return;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const batch of groups)batch.count=0;
    for(const m of members){
      m.display=null;
      if(!frustum.intersectsSphere(m.sphere))continue;
      const distance=camera.position.distanceToSquared(m.sphere.center);
      if(m.key&&hiddenByBank(camera.position,m))continue;
      if(distance<625&&m.key&&!started.has(m.key))install(m.key);
      const model=representation(m,distance);
      m.display=model;
      const batch=model.batch;
      batch.setMatrixAt(batch.count,model.matrix);
      batch.setColorAt(batch.count++,model.color);
    }
    for(const batch of groups){
      batch.visible=batch.count>0;
      if(!batch.visible)continue;
      batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true;
    }
  }
  const pickRay=new T.Raycaster(),probe=new T.Mesh();
  probe.matrixAutoUpdate=false;
  function pick(camera,x,y){
    if(!group.visible)return null;
    pickRay.setFromCamera({x,y},camera);
    pickRay.far=32;
    let selected=null,photo=null;
    for(const m of members){
      if(!pickRay.ray.intersectsSphere(m.sphere))continue;
      const d=camera.position.distanceToSquared(m.sphere.center);
      if(d>36*36)continue;
      const model=m.display;
      if(!model)continue;
      probe.geometry=model.batch.geometry;
      probe.material.side=model.key?T.DoubleSide:T.FrontSide;
      probe.matrixWorld.copy(model.matrix);
      const hit=pickRay.intersectObject(probe,false)[0];
      if(hit&&hit.distance<pickRay.far){selected=m.p;photo=model.key?model:null;pickRay.far=hit.distance;}
    }
    if(!selected)return null;
    // Reject hits through an earth bank or a gallery lip.
    const v=new T.Vector3();
    for(let i=.08;i<pickRay.far-.05;i+=.11){
      pickRay.ray.at(i,v);
      if(v.y<PitTwo.ground(v.x,v.z)||PitTwo.banks.some(([a,b,w,d,h])=>
        v.y<h&&v.x>a&&v.z>b&&v.x<a+w&&v.z<b+d))return null;
    }
    if(photo)return {item:selected,photo:photo.key,record:photo.source,seat:faces&&seats.get(faces.seat(selected)),sources:[]};
    const donor=selected.source==='archer'||(selected.source==='bowman'&&selected.variant%2===0)?'warrior-4':
      selected.source==='rider'&&selected.variant%2===1?'officer':null;
    const base=({bowman:'mint-warrior',rider:'warrior-1',draught:'horse'})[selected.source]||selected.source;
    return {item:selected,sources:[base,donor].filter(id=>pkg.asset.extras.sources[id]).map(id=>({id,...pkg.asset.extras.sources[id]}))};
  }
  // Share the detailed geometry without placing extra entries in the roster.
  const sculpture=name=>batches[name+':0'][0].geometry;
  return {group,update,clear,pick,items:pkg.items,sculpture,field,ready,seats,portrait,studyModel};
}
