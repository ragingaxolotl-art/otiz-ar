/* Sample original Mixamo keyframes without changing or replacing their clips. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BurialMotionLibrary=api;})(typeof window==='object'?window:globalThis,function(){'use strict';
 function create({THREE:T,model,clips,rest}){
  const library=new Map(),used=new Set(),idle=rest.map(r=>({p:r.p.clone(),q:r.q.clone(),s:r.s.clone()}));
  for(const clip of clips||[]){const tracks=clip.tracks.map(track=>{const parsed=T.PropertyBinding.parseTrackName(track.name);let node=T.PropertyBinding.findNode(model,parsed.nodeName);if(!node)model.traverse(o=>{if(T.PropertyBinding.sanitizeNodeName(o.name)===parsed.nodeName)node=o;});if(!node||!['position','quaternion','scale'].includes(parsed.propertyName))throw Error('Unsupported source animation binding: '+track.name);return{node,property:parsed.propertyName,interpolant:track.createInterpolant()};});library.set(clip.name,{clip,tracks});}
  function apply(name,time,loop=false){const entry=library.get(name);if(!entry)throw Error('Existing animation is missing: '+name);const duration=entry.clip.duration,t=loop?((time%duration)+duration)%duration:Math.max(0,Math.min(duration-.000001,time));for(const track of entry.tracks)track.node[track.property].fromArray(track.interpolant.evaluate(t));used.add(name);}
  function sample(name,time,{weight=1,loop=false,idleTime=0}={}){
   for(const r of rest){r.o.position.copy(r.p);r.o.quaternion.copy(r.q);r.o.scale.copy(r.s);}apply('Idle_11',idleTime,true);
   rest.forEach((r,i)=>{idle[i].p.copy(r.o.position);idle[i].q.copy(r.o.quaternion);idle[i].s.copy(r.o.scale);});
   if(name&&name!=='Idle_11')apply(name,time,loop);
   const alpha=Math.max(0,Math.min(1,weight));rest.forEach((r,i)=>{r.o.position.lerpVectors(idle[i].p,r.o.position,alpha);r.o.quaternion.slerpQuaternions(idle[i].q,r.o.quaternion.clone(),alpha);r.o.scale.lerpVectors(idle[i].s,r.o.scale,alpha);});
  }
  function rootStride(name){const entry=library.get(name),track=entry?.tracks.find(t=>t.property==='position'&&t.node.name.replace(/[^a-z0-9]/gi,'').toLowerCase()==='mixamorighips');if(!track)return null;const start=Array.from(track.interpolant.evaluate(0)),end=Array.from(track.interpolant.evaluate(entry.clip.duration)),delta=new T.Vector3(end[0]-start[0],0,end[2]-start[2]),length=delta.length();if(length<.001)return null;return{entry,track,start,axis:delta.normalize(),length};}
  function distanceAt(name,time){const stride=rootStride(name);if(!stride)return 0;const duration=stride.entry.clip.duration,cycles=Math.floor(Math.max(0,time)/duration),phase=Math.max(0,time)-cycles*duration,p=stride.track.interpolant.evaluate(phase);return cycles*stride.length+(p[0]-stride.start[0])*stride.axis.x+(p[2]-stride.start[2])*stride.axis.z;}
  return{sample,distanceAt,stride:name=>rootStride(name)?.length||0,has:name=>library.has(name),duration:name=>library.get(name)?.clip.duration||0,get usedClips(){return [...used];}};
 }
 return{create};
});
