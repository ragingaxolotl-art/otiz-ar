/* Spatial indexing for exact artifact picking. Visible model buffers stay unchanged. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombPicking=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 function create({THREE:T,bvh,minTriangles=60000}){
  const prepared=new WeakSet();
  function prepare(root,threshold=minTriangles){let meshes=0,triangles=0;root.traverse(mesh=>{
   const geometry=mesh.geometry;if(!mesh.isMesh||mesh.isSkinnedMesh||!geometry?.attributes.position||Object.keys(geometry.morphAttributes||{}).length)return;
   const count=(geometry.index?.count||geometry.attributes.position.count)/3;if(count<threshold)return;
   if(!bvh?.MeshBVH)return;
   if(!prepared.has(geometry)){geometry.boundsTree=new bvh.MeshBVH(geometry,{indirect:true,strategy:bvh.CENTER,maxLeafTris:10});prepared.add(geometry);}
   mesh.raycast=bvh.acceleratedRaycast;meshes++;triangles+=count;
  });return{meshes,triangles};}
  function configure(ray){ray.firstHitOnly=true;return ray;}
  const point=new T.Vector3();
  function candidates(items,ray){return items.filter(e=>{const box=e.pickBounds;if(!box||box.containsPoint(ray.ray.origin))return true;const hit=ray.ray.intersectBox(box,point);return !!hit&&ray.ray.origin.distanceToSquared(hit)<=ray.far*ray.far;});}
  // Sample outward only after the direct ray misses. Stagger successive
  // rings so a narrow diagonal shaft doesn't fall between the same spokes.
  const radius=30,offsets=[];
  for(let r=6;r<=radius;r+=6){
   const spokes=r>=24?16:8,phase=r===12 ? .5 : 0;
   for(let i=0;i<spokes;i++){
    const angle=(i+phase)*2*Math.PI/spokes;
    offsets.push([r*Math.cos(angle),r*Math.sin(angle)]);
   }
  }
  function margin(camera,height,range){
   return 2*radius*range/(height*camera.projectionMatrix.elements[5]);
  }
  function nearby(x,y,camera,height,probe){
   for(const [dx,dy] of offsets){
    const hit=probe(x+2*dx/(height*camera.aspect),y+2*dy/height);
    if(hit)return hit;
   }
   return null;
  }
  return{prepare,configure,candidates,margin,nearby};
 }
 return{create};
});
