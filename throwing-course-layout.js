/* The same physical course layout is shared by the tomb and standalone preview. */
(function(root){'use strict';root.ThrowingCourseLayout={create({T,scene,origin={x:-28,y:.06,z:-52},textures=null,integrated=false,terrainHeight=null}){const group=new T.Group();group.name='Run and throw obstacle course';scene.add(group);
 const sand=new T.MeshStandardMaterial({color:0xb9a784,roughness:1,map:textures?.gravel}),rock=new T.MeshStandardMaterial({color:0x937c5c,roughness:1,map:textures?.limestone}),wood=new T.MeshStandardMaterial({color:0x92643d,roughness:.9}),teal=new T.MeshStandardMaterial({color:0x41655a,roughness:.8}),gold=new T.MeshStandardMaterial({color:0xd8b15d,roughness:.8}),solids=[],floors=[];
 function box(w,h,d,x,y,z,material=wood,solid=true){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);mesh.position.set(origin.x+x,origin.y+y,origin.z+z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);if(solid){solids.push(mesh);floors.push(mesh);}return mesh;}
 // A shallow visible trench makes missed jumps recoverable. There is no hidden floor hole.
 if(!integrated)box(90,.4,110,0,-1.7,-18,sand);box(11,.22,28.5,0,-.10,-10.25,sand);box(11,.22,9.8,0,-.10,-30.5,sand);
 // Rope boundaries stay visibly open; continuous collision volumes enforce the course edges.
 const boundary=new T.MeshBasicMaterial({visible:false}),ropeMaterial=new T.MeshStandardMaterial({color:0xc6a35e,roughness:1}),ropeGeometry=new T.CylinderGeometry(.024,.024,1,6),ropeUp=new T.Vector3(0,1,0);
 function rope(a,b){const delta=b.clone().sub(a),mesh=new T.Mesh(ropeGeometry,ropeMaterial);mesh.position.copy(a).add(b).multiplyScalar(.5).add(new T.Vector3(origin.x,origin.y,origin.z));mesh.quaternion.setFromUnitVectors(ropeUp,delta.clone().normalize());mesh.scale.y=delta.length();mesh.castShadow=true;mesh.name='Course boundary rope';group.add(mesh);}
 for(const x of[-2.55,2.55]){
  const fence=box(.14,3.2,38.5,x,1.6,-16.25,boundary);fence.name='Course side boundary';
  for(let z=3;z>=-35.5;z-=3.5){
   // Keep the first rope posts below the guardians' shoulders on the approach.
   const entrance=integrated&&z===3,h=entrance?1.72:3.3;
   box(.16,h,.16,x,h/2,z,wood,false);
   if(z>-35.5)for(const y of entrance?[.45,1.5]:[.45,1.5,2.85]){
    const middle=new T.Vector3(x,y-.12,z-1.75);
    rope(new T.Vector3(x,y,z),middle);rope(middle,new T.Vector3(x,y,z-3.5));
   }
  }
 }
 box(5.24,3.2,.14,0,1.6,-35.5,boundary);for(const y of[.45,1.5,2.85]){const middle=new T.Vector3(0,y-.15,-35.5);rope(new T.Vector3(-2.55,y,-35.5),middle);rope(middle,new T.Vector3(2.55,y,-35.5));}
 function sign(text,x,z,y=2.1){const img=document.createElement('canvas');img.width=1024;img.height=160;const ctx=img.getContext('2d');ctx.fillStyle='#17382be8';ctx.fillRect(0,0,img.width,img.height);ctx.strokeStyle='#dab970';ctx.lineWidth=5;ctx.strokeRect(3,3,img.width-6,img.height-6);ctx.font='54px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff2d2';ctx.fillText(text,img.width/2,103);const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(img),depthTest:true}));sprite.position.set(origin.x+x,origin.y+y,origin.z+z);sprite.scale.set(3,.47,1);group.add(sprite);}
 sign('Hurdles · Space to jump',0,-4.2);box(5.1,.55,.2,0,.285,-4.3,wood);box(5.1,.75,.2,0,.385,-7.8,wood);
 sign('Low passage · C to crouch',0,-11,2.2);for(const x of[-2.3,2.3])box(.25,1.4,2.2,x,.7,-11,wood);box(4.85,.25,2.2,0,1.275,-11,wood);
 sign('Steps · keep moving',-.6,-16.1,2.3);for(let i=0;i<4;i++)box(5.1,.2*(i+1),.85,0,.1*(i+1)+.01,-14.5-i*.85,rock);for(let i=0;i<3;i++)box(5.1,.6-i*.2,.85,0,(.6-i*.2)/2+.01,-17.9-i*.85,rock);
 sign('Weave · A / D',0,-21.6,2.3);box(3,1.1,.65,-2.1,.56,-20.4,wood);box(3,1.1,.65,2.1,.56,-22.4,wood);
 sign('Gap · run + Space',0,-24.3,2.25);for(const z of[-24.3,-25.8])box(11,.025,.12,0,.025,z,gold,false);
 sign(integrated?'Finish':'Finish · six pots to break',0,-31,2.25);box(10,.025,.14,0,.025,-30.7,teal,false);
 // The ramp meets the flat deck just in front of the first rope posts.
 // The two plinths are solid. Their display models never enter the collision mesh.
 const guardianMounts=[];
 if(integrated)for(const side of [-1,1]){
  const x=side*2.08,z=3.5;
  box(1.08,.51,.86,x,.265,z,teal).name='Course entrance plinth';
  box(1.10,.045,.88,x,.11,z,gold,false);
  box(1.13,.055,.91,x,.49,z,gold,false);
  box(1.16,.065,.94,x,.5525,z,rock);
  const mount=new T.Group();
  mount.name=side<0?'Course guardian · left':'Course guardian · right';
  mount.position.set(origin.x+x,origin.y+.585,origin.z+z);
  mount.rotation.y=-side*Math.PI/2;
  group.add(mount);guardianMounts.push(mount);
 }
 if(integrated){
  for(const x of[-4.7,4.7])for(let z=2;z>=-33;z-=6){
   const bottom=terrainHeight(origin.x+x,origin.z+z)-origin.y,h=Math.max(.1,.01-bottom);
   box(.16,h,.16,x,bottom+h/2,z,wood,false);
  }
  // Meet the front edge of the deck flush between the two plinths.
  // Upward winding lets the course's floor ray see the same ramp as the player.
  const bottom=terrainHeight(origin.x,origin.z+13)-origin.y+.025,g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([
   -2.5,.01,4, -2.5,bottom,13, 2.5,.01,4,
    2.5,.01,4, -2.5,bottom,13, 2.5,bottom,13
  ],3));
  g.computeVertexNormals();
  const material=wood.clone();material.side=T.DoubleSide;
  const ramp=new T.Mesh(g,material);ramp.name='Course entrance ramp';
  ramp.position.set(origin.x,origin.y,origin.z);ramp.receiveShadow=true;
  group.add(ramp);solids.push(ramp);floors.push(ramp);
  sign('Run & throw course',0,12,1.3+bottom);
 }
 scene.updateMatrixWorld(true);const triangleInput=[],a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(const mesh of solids){const geometry=mesh.geometry,p=geometry.attributes.position,index=geometry.index;for(let i=0;i<(index?index.count:p.count);i+=3){a.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(p,index?index.getX(i+1):i+1).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(p,index?index.getX(i+2):i+2).applyMatrix4(mesh.matrixWorld);triangleInput.push([a.toArray(),b.toArray(),c.toArray()]);}}
 const world=TombCollision.createWorld(triangleInput),floorRay=new T.Raycaster(),down=new T.Vector3(0,-1,0),normal=new T.Vector3(),normalMatrix=new T.Matrix3();
 function floorAt(x,z,ceiling=Infinity){const y=Number.isFinite(ceiling)?ceiling:10;floorRay.set(new T.Vector3(x,y+.025,z),down);floorRay.far=30;for(const hit of floorRay.intersectObjects(floors,false)){normalMatrix.getNormalMatrix(hit.object.matrixWorld);normal.copy(hit.face.normal).applyNormalMatrix(normalMatrix);if(normal.y>.65&&hit.point.y<=y+.03)return hit.point.y;}const terrain=terrainHeight?.(x,z);return Number.isFinite(terrain)&&terrain<=y+.03?terrain:NaN;}
 const barrierRay=new T.Raycaster(),from=new T.Vector3(),direction=new T.Vector3();function barrier(a,b){from.set(a.x,a.y,a.z);direction.set(b.x-a.x,b.y-a.y,b.z-a.z);const length=direction.length();if(length<1e-9)return null;barrierRay.set(from,direction.divideScalar(length));barrierRay.far=length;const hit=barrierRay.intersectObjects(solids,false)[0];return hit?{t:hit.distance/length,point:hit.point.toArray().reduce((p,v,i)=>(p[['x','y','z'][i]]=v,p),{})}:null;}
 return{group,solids,floors,world,floorAt,barrier,origin,guardianMounts};
}};})(window);
