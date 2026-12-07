/* Rapier rigid bodies for the three chariot assemblies. Display meshes remain editable. */
(function(root){
 'use strict';
 async function create({T,scene,exhibits,solids,ramps=[],isCollected=()=>false,geometryFor=mesh=>mesh.geometry,R=null}){
  R=R||(await import('./vendor/rapier-0.17.3.mjs')).default;await R.init();
  const world=new R.World({x:0,y:-9.81,z:0});world.timestep=1/60;world.numSolverIterations=8;
  const parts=exhibits.filter(e=>e.ready&&['chariot-basket','chariot-left-wheel','chariot-right-wheel'].includes(e.def.id)),dynamic=[],fixed=[];
  const v=new T.Vector3(),matrix=new T.Matrix4(),bounds=new T.Box3();scene.updateMatrixWorld(true);
  function meshData(mesh,relative){matrix.copy(mesh.matrixWorld);if(relative)matrix.premultiply(relative);const geometry=geometryFor(mesh),a=geometry.attributes.position,vertices=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(matrix);v.toArray(vertices,i*3);}const index=geometry.index,indices=index?Uint32Array.from(index.array):Uint32Array.from({length:a.count},(_,i)=>i);return{vertices,indices};}
  function addStatic(mesh,owner=null){if(!mesh.isMesh||!mesh.geometry?.attributes.position)return;bounds.setFromObject(mesh);if(bounds.max.x<4.7||bounds.min.x>7.5||bounds.max.z< -7||bounds.min.z> -2.4)return;const {vertices,indices}=meshData(mesh);const collider=world.createCollider(R.ColliderDesc.trimesh(vertices,indices).setFriction(.85).setRestitution(0));fixed.push({collider,owner,enabled:true});}
  for(const mesh of new Set([...solids,...ramps]))addStatic(mesh);
  for(const e of exhibits)if(e.ready&&!parts.includes(e)&&(e.def.room||e.def.placement?.room)==='antechamber')e.group.traverse(m=>addStatic(m,e));
  // Seed a slight lean next to the real end wall, with no unsupported raised placements.
  const wallRay=new T.Raycaster();
  for(const e of parts){
   e.group.rotation.z=-.2;e.group.updateMatrixWorld(true);bounds.setFromObject(e.group,true);e.group.position.y+=.615-bounds.min.y;
   wallRay.set(new T.Vector3(6,1.3,e.group.position.z),new T.Vector3(1,0,0));wallRay.far=2;const hit=wallRay.intersectObjects(solids,false)[0];
   if(hit){bounds.setFromObject(e.group,true);e.group.position.x+=hit.point.x-.015-bounds.max.x;}
   e.group.updateMatrixWorld(true);
   const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...e.group.position.toArray()).setRotation(e.group.quaternion).setLinearDamping(.5).setAngularDamping(.8).setCcdEnabled(true));
   const inverse=e.group.matrixWorld.clone().invert();let count=0;e.model.traverse(m=>{if(!m.isMesh)return;const {vertices}=meshData(m,inverse),desc=R.ColliderDesc.convexHull(vertices);if(desc){world.createCollider(desc.setFriction(.85).setRestitution(0).setDensity(4),body);count++;}});if(!count)throw Error('Missing chariot collision geometry');dynamic.push({e,body,active:true});
  }
  let accumulator=0;
  function sync(){for(const item of dynamic){const {e,body}=item;if(!body.isEnabled()||body.isSleeping()&&item.syncedSleeping)continue;item.syncedSleeping=body.isSleeping();e.group.position.copy(body.translation());e.group.quaternion.copy(body.rotation());e.group.updateMatrixWorld(true);e.pickBounds=new T.Box3().setFromObject(e.group);e.def.pos=[e.group.position.x,e.group.position.z];}}
  function update(dt,paused=false){
   for(const f of fixed)if(f.owner){const enabled=f.owner.group.visible&&f.owner.group.parent===scene&&!isCollected(f.owner.def.id);if(enabled!==f.enabled){f.enabled=enabled;f.collider.setEnabled(enabled);for(const item of dynamic)if(item.active)item.body.wakeUp();}}
   for(const item of dynamic){const {e,body}=item,active=e.group.visible&&e.group.parent===scene&&!isCollected(e.def.id);if(active!==item.active){item.active=active;body.setEnabled(active);if(active){body.setTranslation(e.group.position,true);body.setRotation(e.group.quaternion,true);body.setLinvel({x:0,y:0,z:0},true);body.setAngvel({x:0,y:0,z:0},true);body.wakeUp();}}}
   if(paused||!dynamic.some(item=>item.active&&!item.body.isSleeping())){accumulator=0;return;}accumulator+=Math.min(dt,.1);while(accumulator>=1/60){world.step();accumulator-=1/60;}sync();
  }
  // Settle before the first visit; subsequent returns resume the same simulation.
  for(let i=0;i<240;i++)world.step();sync();
  return{update,world,dynamic,dispose:()=>world.free()};
 }
 const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.ChariotPhysics=api;
})(typeof window==='object'?window:globalThis);
