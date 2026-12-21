(function(root){'use strict';
 async function create({THREE:T,scene,renderer,entranceFeatures=true}){
  const C=root.ExteriorCore,colliders=[],features=[];let seed=6201923;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const urls=root.EXTERIOR_ASSETS?.textures||{},loader=new T.TextureLoader();
  const [limestone,gravel]=await Promise.all([loader.loadAsync(urls.limestone||'assets/egypt/exterior/textures/limestone.png'),loader.loadAsync(urls.gravel||'assets/egypt/exterior/textures/gravel.png')]);
  for(const texture of[limestone,gravel]){texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(renderer.userData?.textureAnisotropy||8,renderer.capabilities.getMaxAnisotropy());}
  function strataMaterial(color=0xf4e8ce){
   const material=new T.MeshStandardMaterial({map:limestone,color,roughness:1,vertexColors:true});
   material.customProgramCacheKey=()=>renderer.userData?.graphicsQuality==='low'?'terrain-fast':'terrain-detailed';
   material.onBeforeCompile=shader=>{if(renderer.userData?.graphicsQuality==='low')return;
    shader.uniforms.valleyGravel={value:gravel};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 valleyPosition;varying vec3 valleyNormal;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvalleyPosition=(modelMatrix*vec4(transformed,1.0)).xyz;valleyNormal=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 valleyPosition;varying vec3 valleyNormal;uniform sampler2D valleyGravel;').replace('#include <map_fragment>',`
     vec3 n=normalize(valleyNormal);vec3 w=pow(abs(n),vec3(5.0));w/=max(.001,w.x+w.y+w.z);
     vec4 rock=texture2D(map,valleyPosition.zy*.24)*w.x+texture2D(map,valleyPosition.xz*.24)*w.y+texture2D(map,valleyPosition.xy*.24)*w.z;
     vec4 grit=texture2D(valleyGravel,valleyPosition.xz*.64);
     diffuseColor*=mix(grit,rock,smoothstep(.12,.62,1.0-abs(n.y)));
    `);
   };return material;
  }
  const groundMaterial=strataMaterial(),rockMaterial=strataMaterial(0xe8dcc3);
  function colorGeometry(geometry,amount=.04){const a=geometry.attributes.position,colors=[];for(let i=0;i<a.count;i++){const v=.93+C.noise(a.getX(i),a.getZ(i))*amount;colors.push(v,v*.985,v*.965);}geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));}
  const terrainCut=entranceFeatures?C.defaultCut:C.integratedCut,{xs,zs}=C.groundGrid(terrainCut);
  const positions=[],uvs=[],indices=[];for(const z of zs)for(const x of xs){positions.push(x,C.groundHeight(x,z),z);uvs.push(x*.64,z*.64);}
  const width=xs.length;for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
   const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;if(C.inCut(x,z,terrainCut))continue;
   const a=j*width+i,b=a+1,c=a+width,d=c+1;indices.push(a,c,b,b,c,d);
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();colorGeometry(geometry);
  const terrain=new T.Mesh(geometry,groundMaterial);terrain.name='original-valley-terrain';terrain.receiveShadow=true;scene.add(terrain);
  // Range play keeps the original ground, cliffs, sky and lights. The
  // scattered rocks and excavation props return when the round ends.
  const exploration=new T.Group();
  exploration.name='Valley exploration details';
  scene.add(exploration);
  function box(w,h,d,x,y,z,material=rockMaterial,jitter=0){
   const g=new T.BoxGeometry(w,h,d,2,Math.max(1,Math.floor(h/1.3)),2),p=g.attributes.position;
   if(jitter)for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i);p.setXYZ(i,a+C.noise(b*1.1+x,c*2+z)*jitter,b+C.noise(a*3+x,c*2+z)*jitter*.35,c+C.noise(a*1.4+x,b*1.7+z)*jitter);}
   g.computeVertexNormals();colorGeometry(g,.07);const mesh=new T.Mesh(g,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;exploration.add(mesh);return mesh;
  }
  // One continuous, fractured limestone face. Irregular vertical joints interrupt
  // broad bedding planes; there is no repeated row of freestanding pillars.
  const faceX=[],cuts=[0,.08,.24,.43,.61,.78,.91,1];
  for(let x=-116;x<116;x+=1.1+random()*2.2)faceX.push(x);faceX.push(116);
  const fp=[],fi=[];
  for(let j=0;j<cuts.length;j++)for(let i=0;i<faceX.length;i++){
   const x=faceX[i],t=cuts[j],front=43+Math.sin(x*.045)*3+Math.sin(x*.137)*1.2;
   const bottom=C.groundHeight(x,-front+4.8),top=C.groundHeight(x,-front-5);
   const fracture=(Math.sin(x*1.41)*.5+Math.sin(x*.71)*.3)*(1-Math.abs(t-.5)*.5);
   const y=bottom+(top-bottom)*t+Math.sin(x*.61+j*.6)*.22*Math.sin(t*Math.PI);
   const z=-front+4.8-t*9.8+fracture+Math.sin(j*2.7+x*.13)*.22*Math.sin(t*Math.PI);
   fp.push(x+Math.sin(j*.8+x*.4)*.15*Math.sin(t*Math.PI),y,z);
   if(j<cuts.length-1&&i<faceX.length-1){const a=j*faceX.length+i,b=a+1,c=a+faceX.length,d=c+1;fi.push(a,b,c,b,d,c);}
  }
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(fp,3));fg.setAttribute('uv',new T.Float32BufferAttribute(fp.flatMap((_,i)=>i%3===0?[fp[i]*.24,fp[i+1]*.24]:[]),2));fg.setIndex(fi);fg.computeVertexNormals();colorGeometry(fg,.09);
  const cliffFace=new T.Mesh(fg,rockMaterial);cliffFace.name='continuous-fractured-limestone';cliffFace.castShadow=cliffFace.receiveShadow=true;scene.add(cliffFace);
  // Loose scree: sparse, low limestone chips rather than sand dunes.
  const pebbleMaterial=new T.MeshStandardMaterial({map:limestone,color:0xc9bfa8,roughness:1});
  const pebbles=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),pebbleMaterial,1800),dummy=new T.Object3D();let placed=0;
  while(placed<1800){const x=(random()-.5)*190,z=-25+random()*155;if(Math.abs(x)<3&&z<6&&z> -8)continue;if(Math.abs(x)<22&&Math.abs(z-49)<17)continue;const radius=.035+random()**3*.29;dummy.position.set(x,C.groundHeight(x,z)+radius*.3,z);dummy.rotation.set(random(),random()*6.28,random());dummy.scale.set(radius*(.8+random()),radius*.52,radius);dummy.updateMatrix();pebbles.setMatrixAt(placed++,dummy.matrix);}
  pebbles.receiveShadow=true;exploration.add(pebbles);
  // Preserve every boulder's tessellation, position and shadow in one draw.
  const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),pebbleMaterial,90);
  stones.name='Valley boulders';
  for(let i=0;i<stones.count;i++){
   const sign=i%2?-1:1,x=sign*(28+random()*54),z=-21+random()*135,r=.3+random()*1.4;
   dummy.position.set(x,C.groundHeight(x,z)+r*.35,z);
   dummy.scale.set(1.2*r,.65*r,.85*r);
   dummy.rotation.set(random()*.5,random()*6.28,random()*.5);
   dummy.updateMatrix();stones.setMatrixAt(i,dummy.matrix);
  }
  stones.castShadow=stones.receiveShadow=true;exploration.add(stones);
  const cutRock=new T.MeshStandardMaterial({map:limestone,color:0xd7cbb2,roughness:1});
  const stepMaterial=new T.MeshStandardMaterial({map:limestone,color:0xc9c0ad,roughness:1});
  const darkness=new T.MeshBasicMaterial({color:0x171510}),wood=new T.MeshStandardMaterial({color:0x67513a,roughness:1});
  if(entranceFeatures){
  for(let i=0;i<16;i++){const drop=C.site.stairDrop/16,y=-(i+1)*drop;box(1.92,.29,.365,0,y-.145,2.9-(i+.5)*.350625,stepMaterial,.022);}
  box(2.30,.18,3.1,0,-C.site.stairDrop-.09,-4.25,cutRock,.025);
  for(const sign of[-1,1]){
   box(.42,4.05,8.9,sign*1.36,-1.72,-1.2,cutRock,.045);
   colliders.push({minX:sign<0?-1.66:1.13,maxX:sign<0?-1.13:1.66,minZ:-5.8,maxZ:3.35});
   for(let course=0;course<3;course++)for(let z=-5.6;z<3.2;z+=.6+random()*.18){const w=.37+random()*.14,h=.18+random()*.13;box(w,h,.53+random()*.14,sign*(1.47+random()*.03),course*.21+h/2-.04,z,rockMaterial,.035);}
  }
  for(let course=0;course<3;course++)for(let x=-1.55;x<1.55;x+=.55)box(.56,.24,.45,x,course*.21+.1,-5.9,rockMaterial,.035);
  colliders.push({minX:-1.8,maxX:1.8,minZ:-6.2,maxZ:-5.0});
  // A plain rock-cut opening at the foot of the stair trench; no monumental facade.
  box(1.65,2.15,.12,0,-C.site.stairDrop+1.075,-5.02,darkness);
  box(.42,2.24,.48,-1.02,-C.site.stairDrop+1.12,-5.14,cutRock,.025);box(.42,2.24,.48,1.02,-C.site.stairDrop+1.12,-5.14,cutRock,.025);box(2.4,1.9,.7,0,-.72,-5.45,cutRock,.07);
  for(const x of[-.53,-.36,-.18,0,.18,.36,.53])box(.15,1.7,.04,x,-C.site.stairDrop+.86,-4.96,wood,.008);
  }
  // KV9 is close uphill; its detailed facade and exact horizontal registration are approximate.
  const n=C.site.neighbor;
  box(.45,2.7,.85,n.x-1.17,n.y+1.35,n.z,cutRock,.07);box(.45,2.7,.85,n.x+1.17,n.y+1.35,n.z,cutRock,.07);box(2.8,.55,.9,n.x,n.y+2.7,n.z,cutRock,.06);box(1.9,2.5,.08,n.x,n.y+1.25,n.z-.34,darkness);
  colliders.push({minX:n.x-1.6,maxX:n.x+1.6,minZ:n.z-.7,maxZ:n.z+.7});
  features.push({name:'KV62 stair entrance',x:0,z:0},{name:'KV9 uphill approach',x:n.x,z:n.z},{name:'Outdoor study clearing',x:0,z:49});
  // A winding path is a subtle change in gravel tone, not a modern paved surface.
  const pathMaterial=new T.MeshStandardMaterial({map:gravel,color:0xeee4d1,roughness:1,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const points=[[0,6],[5,13],[3,25],[-2,35],[0,49],[4,65],[1,82],[-5,106]];
  const path=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z))),verts=[],puv=[],ix=[];
  for(let i=0;i<=150;i++){const t=i/150,p=path.getPoint(t),d=path.getTangent(t),side=new T.Vector3(d.z,0,-d.x).normalize();for(const sign of[-1,1]){const q=p.clone().addScaledVector(side,sign*1.1);verts.push(q.x,C.groundHeight(q.x,q.z)+.018,q.z);puv.push(sign>0?1:0,t*55);}if(i<150){const a=i*2;ix.push(a,a+2,a+1,a+1,a+2,a+3);}}
  const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(verts,3));pg.setAttribute('uv',new T.Float32BufferAttribute(puv,2));pg.setIndex(ix);pg.computeVertexNormals();exploration.add(new T.Mesh(pg,pathMaterial));
  const c=C.site.clearing,ropeMaterial=new T.MeshStandardMaterial({color:0x7a6541,roughness:1});
  for(const x of[-c.width/2,c.width/2])for(const z of[c.z-c.length/2,c.z,c.z+c.length/2])box(.06,.55,.06,x,.275,z,wood,.005);
  for(const z of[c.z-c.length/2,c.z+c.length/2])for(const x of[-10,0,10])box(.06,.55,.06,x,.275,z,wood,.005);
  function rope(a,b){const v=new T.Vector3().subVectors(b,a),m=new T.Mesh(new T.CylinderGeometry(.009,.009,v.length(),5),ropeMaterial);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());exploration.add(m);}
  for(const sign of[-1,1])rope(new T.Vector3(sign*20,.34,34),new T.Vector3(sign*20,.34,64));
  // Leave the middle of both short edges open as a clear carrying route.
  for(const z of[34,64])for(const sign of[-1,1])rope(new T.Vector3(sign*5,.34,z),new T.Vector3(sign*20,.34,z));
  const timber=new T.MeshStandardMaterial({color:0x907451,roughness:.94});
  for(const [x,z,s]of[[4.3,-1,.7],[4.7,-.3,.46],[-5,6,.65]]){const y=C.groundHeight(x,z);box(s,s*.75,s*.8,x,y+s*.375,z,timber,.015);for(const dx of[-s*.35,s*.35])box(.06,s*.8,.035,x+dx,y+s*.4,z+s*.42,wood);}
  const sky=new T.Mesh(new T.SphereGeometry(700,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{zenith:{value:new T.Color(0x82b5c5)},horizon:{value:new T.Color(0xe8dfcc)}},vertexShader:'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec3 direction;uniform vec3 zenith;uniform vec3 horizon;void main(){float h=pow(max(0.,normalize(direction).y),.55);gl_FragColor=vec4(mix(horizon,zenith,h),1.);}',fog:false}));sky.renderOrder=-10;scene.add(sky);
  scene.fog=new T.FogExp2(0xd8cbb0,.0021);
  scene.add(new T.HemisphereLight(0xe8f0ef,0xb3a07e,1.65));
  const sun=new T.DirectionalLight(0xfff0cf,2.7);sun.position.set(-65,110,55);sun.target.position.set(0,0,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-85;sun.shadow.camera.right=85;sun.shadow.camera.top=95;sun.shadow.camera.bottom=-80;sun.shadow.camera.near=1;sun.shadow.camera.far=260;sun.shadow.bias=-.00012;sun.shadow.normalBias=.06;scene.add(sun,sun.target);
  return{terrain,colliders,features,exploration,floorAt:C.floorAt,groundHeight:C.groundHeight,surfaceHeight:(x,z)=>C.terrainHeight(x,z,terrainCut),terrainCut,site:C.site,textures:{limestone,gravel}};
 }
 root.ExteriorWorld={create};
})(window);
