/* Convert one selected portable movement to the current guide's local joints.
   The shared, compressed movement sets are fetched on demand. */
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./ranger-catalog.js'):root.RangerCatalog);
 if(node)module.exports=api;else root.RangerClips=api;
})(globalThis,function(catalog){
 'use strict';
 const packs=new Map();
 async function load(info){
  if(!packs.has(info.pack)){
   const url='assets/egypt/games/ranger-motions/set-'+info.pack+'.json?v=hands-2';
   packs.set(info.pack,fetch(url).then(res=>{
    if(!res.ok)throw Error('Could not load '+info.label);
    return res.json();
   }).catch(error=>{packs.delete(info.pack);throw error;}));
  }
  return (await packs.get(info.pack))[info.id];
 }
 function bind(T,bones){
  const keys=[...catalog.base,...catalog.fingers],rest={},joints={};
  const q=()=>new T.Quaternion(),v=()=>new T.Vector3();
  const height=bones.Hips.position.clone();
  const bases={},parentName=name=>bones[name].parent.name.replace(/^mixamorig:?/,'');
  for(const name of keys){
   const bone=bones[name],aligned=bone.getWorldQuaternion(q());
   const side=name.startsWith('Left')?'Left':'Right',part=name.slice(side.length);
   const tip=bones[side+({Arm:'ForeArm',ForeArm:'Hand',Hand:'HandMiddle1',UpLeg:'Leg',Leg:'Foot'}[part])];
   if(tip){
    const dir=tip.position.clone().normalize().applyQuaternion(aligned);
    const axis=part.endsWith('Leg')?v().set(0,-1,0):v().set(side==='Left'?1:-1,0,0);
    const basis=q().setFromUnitVectors(axis,dir);
    if(part==='ForeArm'||part==='Hand'){
     const index=bones[side+'HandIndex1'],pinky=bones[side+'HandPinky1'];
     const across=index.getWorldPosition(v()).sub(pinky.getWorldPosition(v()));
     across.addScaledVector(dir,-dir.dot(across)).normalize();
     basis.premultiply(q().setFromUnitVectors(v().set(0,0,1).applyQuaternion(basis),across));
    }
    aligned.premultiply(basis.invert());
   }
   if(catalog.fingers.includes(name)){
    // Use the palm's basis for the entire chain, not the scene axes.
    const hand=side+'Hand';
    aligned.premultiply(bones[hand].getWorldQuaternion(q()).invert()).premultiply(rest[hand]);
   }
   rest[name]=aligned;joints[name]=q();bases[name]=v();
  }
  function build(info,base64){
   const data=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
   const values=new Int16Array(data.buffer),times=[],tracks=[],arrays={},positions=[];
   const names=info.hand?keys:catalog.base;
   if(values.length!==info.frames*(names.length*4+3))throw Error('Incomplete movement');
   const local=q(),inv=q(),prior=q();
   let idx=0;
   for(let i=0;i<info.frames;i++){
    times.push(i*info.duration/(info.frames-1));
    const x=values[idx++]/16000,y=values[idx++]/16000,z=values[idx++]/16000;
    positions.push(height.x+Math.max(-.16,Math.min(.16,x)),height.y+y,height.z+Math.max(-.16,Math.min(.16,z)));
    for(const name of names){
     joints[name].fromArray(values,idx).normalize().multiply(rest[name]);idx+=4;
    }
    // Keep the lower boot on the stage for standing poses. A jump retains
    // the source clearance, and a fall can rest on a shoulder or hand.
    let floor=Infinity;
    for(const name of catalog.base){
     const p=parentName(name),at=bases[name];
     if(!bases[p])at.copy(height);
     else at.copy(bones[name].position).applyQuaternion(joints[p]).add(bases[p]);
     const padding=name.endsWith('ToeBase')?.046:name.endsWith('Foot')?.095:name==='Head'?.17:.064;
     floor=Math.min(floor,at.y-padding);
    }
    positions[positions.length-2]-=floor;
    for(const name of names){
     const parent=joints[parentName(name)];
     local.copy(joints[name]);
     if(parent)local.premultiply(inv.copy(parent).invert());
     const a=arrays[name]??=[];
     if(i&&prior.fromArray(a,a.length-4).dot(local)<0)local.set(-local.x,-local.y,-local.z,-local.w);
     a.push(...local.toArray());
    }
   }
   for(const name of names)tracks.push(new T.QuaternionKeyframeTrack(bones[name].name+'.quaternion',times,arrays[name]));
   tracks.push(new T.VectorKeyframeTrack(bones.Hips.name+'.position',times,positions));
   return new T.AnimationClip('Studio_'+info.id,info.duration,tracks);
  }
  return build;
 }
 return {bind,load};
});
