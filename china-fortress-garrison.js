'use strict';
// Duty names match the animated root nodes in garrison.glb. All coordinates use the
// same east, north and height datum as the archaeological models. The duty routes
// are an interpretation. They are independent of the student's navigation.
window.createGarrison=function(T,scene,gltf,renderer,queue){
  const $=id=>document.getElementById(id);
  const roles={
    gate:['West gate guard','Who is coming through the narrow passage? Guards at frontier gates checked people coming and going.'],
    slips:['Gate records','Look at the strips of wood tied together. A guard could check a written record before letting a traveler through.'],
    march:['Road patrol','Watch where this soldier turns. Walking the approach gave guards a different view from the one on the wall.'],
    ji:['Halberd practice','Watch the feet as the pole turns. Which boot stays planted? This exercise is our interpretation of a modern demonstration.'],
    bow:['Crossbow practice','Watch the red feathers as the soldier loads the crossbow. Can you follow the bolt all the way to the straw target?'],
    jian:['Jian · balance','The jian is a straight sword. Watch the soldier step forward. What does his free arm do to keep him balanced?'],
    turn:['Jian · turning','Look at the straight sword as it rises and falls. Which turns first, the head or the shoulders?'],
    rampart:['Wall patrol','Follow this guard along the wall. How much farther can you see from up here than from the gate?'],
    dispatch:['Message carrier','A message could travel from one post to the next on thin wooden slips. Can you spot the cords holding them together?'],
    stores:['Checking supplies','Grain was issued to the soldiers. How could a guard keep track of how much food was left?'],
    yard:['Courtyard supplies','Watch the soldier carrying reeds. Look for more bundles beside the pots. What else could the guards use reeds for?'],
    lookout:['Tower lookout','Look across the desert. If a guard saw trouble, a signal fire could warn the next tower.'],
    station:['Station guard','Find both doors behind the guard. One leads to the stairs and the other opens into a separate room.'],
    reeds:['Beacon fuel','Reeds and wood fueled warning fires. Soldiers had to gather dry bundles before anyone needed to send a signal.'],
    tracks:['Looking for tracks','Watch this guard stop and bend down. Soldiers checked smooth sand for footprints that might show someone had crossed.'],
    patrol:['Long wall patrol','Look at the path running beside the wall. What could a soldier spot here that a lookout might miss?']
  };
  const people=gltf.scene, mixer=new T.AnimationMixer(people);
  for(const clip of gltf.animations)mixer.clipAction(clip).play();
  const actors=new Map(),parts=new Map(),prints=[],feet=[], ray=new T.Raycaster(),v=new T.Vector3();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let timer=0, shadowAge=0, paused=reduce.matches, selected='', shown=false;
  // The GLB keeps the original editable body, garments and accessories.
  // Submit same-material pieces on the same rig in one in-memory draw.
  // Their rest transforms and skinning attributes must agree exactly.
  function batchUniform(person){
    const meshes=[];
    person.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)});
    const first=meshes[0];
    if(meshes.length<2||!T.BufferGeometryUtils?.mergeGeometries)return;
    if(!meshes.every(m=>m.parent===first.parent&&m.material===first.material&&
      m.skeleton===first.skeleton&&m.bindMatrix.equals(first.bindMatrix)&&
      m.matrix.equals(first.matrix)&&!m.children.length&&!m.morphTargetInfluences))return;
    const geo=T.BufferGeometryUtils.mergeGeometries(meshes.map(m=>m.geometry),false);
    if(!geo)return;
    first.geometry=geo;
    for(const m of meshes.slice(1))m.removeFromParent();
    // The local envelope travels on the actor's route. It covers the longest
    // stride, crouch and outstretched hands. Spears and loads cull separately.
    first.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.6);
  }
  for(const person of people.children)if(person.userData.duty)batchUniform(person);
  people.traverse(n=>{
    if(n.userData.fieldOnly)prints.push(n);
    const key=n.userData.duty;
    if(!key||!roles[key])return;
    actors.set(key,n);
    n.traverse(m=>{
      if(m.userData.contact)feet.push([n,m]);
      if(!m.isMesh)return;
      if(m.isSkinnedMesh)m.frustumCulled=!!m.boundingSphere;
      m.receiveShadow=m.castShadow=true;
      parts.set(m,key);
    });
  });
  scene.add(people);people.visible=false;
  // Read the practice rigs after the same mixer tick as their clothing.
  // No second clock or duplicate animation. Allocate the overlay only on request.
  let overlay;
  function practiceOverlay(){
    const finger=b=>b.userData.fingerTip||/^(Thumb|Index|Middle|Ring|Little)[123]/.test(b.name);
    const rigs=[];
    for(const key of ['ji','bow','jian','turn']){
      const actor=actors.get(key);
      let skeleton;
      actor.traverse(m=>{if(m.isSkinnedMesh)skeleton=m.skeleton});
      const bones=skeleton.bones.filter(b=>b.parent.isBone);
      actor.traverse(o=>{if(o.userData.fingerTip)bones.push(o)});
      rigs.push({actor,bones,links:bones.filter(b=>b.parent.parent.isBone)});
    }
    const group=new T.Group(),p=new T.Vector3(),q=new T.Vector3(),axis=new T.Vector3(0,1,0);
    const dot=new T.SphereGeometry(1,10,7),line=new T.CylinderGeometry(1,1,1,7);
    const mark=new T.Object3D(),count=rigs.reduce((sum,r)=>sum+r.bones.length,0);
    function layer(geometry,color,order){
      const mat=new T.MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false,fog:false});
      const mesh=new T.InstancedMesh(geometry,mat,count);
      mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh);
      return mesh;
    }
    const edge=layer(line,0x14332c,11),limbs=layer(line,0xfff8da,12);
    const rim=layer(dot,0x14332c,13),joints=layer(dot,0x6affce,14);
    scene.add(group);
    function stamp(mesh,r,h=r){
      mark.scale.set(r,h,r);mark.updateMatrix();mesh.setMatrixAt(mesh.count++,mark.matrix);
    }
    function sync(eye){
      for(const mesh of group.children)mesh.count=0;
      for(const {actor,bones,links} of rigs){
        if(!actor.visible||Math.hypot(actor.position.x-eye[0],actor.position.z+eye[1])>6.5)continue;
        for(const b of links){
          p.setFromMatrixPosition(b.matrixWorld);q.setFromMatrixPosition(b.parent.matrixWorld);
          mark.position.addVectors(p,q).multiplyScalar(.5);
          q.sub(p);const h=q.length();if(!h)continue;
          mark.quaternion.setFromUnitVectors(axis,q.normalize());
          stamp(edge,finger(b)?.0032:.016,h);stamp(limbs,finger(b)?.00175:.009,h);
        }
        mark.quaternion.identity();
        for(const b of bones){
          mark.position.setFromMatrixPosition(b.matrixWorld);const scale=finger(b)?.19:b.name.startsWith('Hand')?.57:1;
          stamp(rim,.029*scale);stamp(joints,.021*scale);
        }
      }
      for(const mesh of group.children)mesh.instanceMatrix.needsUpdate=true;
    }
    return {group,sync};
  }
  $('bones').onchange=queue;
  // Soft contact under each planted boot also reads in the shade of the rampart.
  const patch=document.createElement('canvas');patch.width=patch.height=64;
  const ctx=patch.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#331906ba');fade.addColorStop(.45,'#31160555');fade.addColorStop(1,'#31160500');
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  const contact=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(patch),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }),feet.length);
  contact.frustumCulled=false;contact.visible=false;
  scene.add(contact);
  const stamp=new T.Object3D(),bootForward=new T.Vector3();
  stamp.rotation.order='YXZ';stamp.rotation.x=-Math.PI/2;
  function groundFeet(){
    contact.count=0;people.updateMatrixWorld(true);
    for(const [person,boot] of feet){
      if(!person.visible)continue;
      v.setFromMatrixPosition(boot.matrixWorld);
      bootForward.setFromMatrixColumn(boot.matrixWorld,2).normalize();
      const level=person.position.y;
      // Follow the ball or heel as the ankle rises on a rolling contact.
      const roll=Math.min(1,Math.max(-.4,-bootForward.y*2.8));
      const strength=Math.max(0,Math.min(1,(level+.211-v.y+.058*Math.max(0,roll))*10.5));
      if(strength<.08)continue;
      const along=.058+.122*roll;
      stamp.position.set(v.x+along*bootForward.x,level+.008,v.z+along*bootForward.z);
      stamp.rotation.y=Math.atan2(bootForward.x,bootForward.z);
      stamp.scale.set(.28*strength,(.47-.17*Math.abs(roll))*strength,1);
      stamp.updateMatrix();
      contact.setMatrixAt(contact.count++,stamp.matrix);
    }
    contact.instanceMatrix.needsUpdate=true;
  }
  function dismiss(){
    selected='';
    $('dutyCard').hidden=true;
  }
  function describe(key){
    if(!roles[key])return;
    selected=key;
    // Jumping to a soldier can also trigger the stop's introductory note.
    $('welcome').hidden=true;
    const [title,story]=roles[key];
    const hand={ji:'right',bow:'right',jian:'left',turn:'left'}[key];
    $('studyHands').hash=hand?key+'/'+hand:'';
    $('dutyName').textContent=title;
    $('dutyText').textContent=story;
    $('dutyCard').hidden=false;
  }
  $('dutyCard').onclick=dismiss;
  function pause(value){
    paused=value;
    $('freeze').textContent=paused?'Resume motion':'Pause motion';
    $('freeze').setAttribute('aria-pressed',paused);
    queue();
  }
  pause(paused);
  $('freeze').onclick=()=>pause(!paused);
  $('people').onchange=()=>{
    $('freeze').disabled=!$('people').checked;
    if(!$('people').checked)dismiss();
    queue();
  };
  function update(site,mode,age,eye,props,dt){
    const walk=mode==='walk', han=age===1;
    const available=han&&(walk||mode==='exterior'||mode==='cutaway');
    if($('onDuty').hidden===available)$('onDuty').hidden=!available;
    if($('meet').hidden===walk)$('meet').hidden=!walk;
    if(selected&&(!available||!walk))dismiss();
    const wasShown=shown;
    shown=available&&$('people').checked;
    const showRig=shown&&walk&&site==='frontier'&&$('bones').checked&&
      eye[2]<2.3&&Math.abs(eye[0]-104)<7.8&&Math.abs(eye[1]+4)<8;
    if(showRig&&!overlay)overlay=practiceOverlay();
    if(overlay)overlay.group.visible=showRig;
    contact.visible=people.visible=shown;
    if(wasShown!==shown)renderer.shadowMap.needsUpdate=true;
    clearTimeout(timer);
    if(!shown)return;
    for(const marks of prints)marks.visible=site==='frontier';
    people.position.set(site==='fort'?-104:0,0,site==='fort'?-4:0);
    if(!wasShown)dt=0;
    if(!paused)mixer.update(dt);
    let nearby=false, close=false;
    for(const [key,actor] of actors){
      let visible=site==='frontier'||actor.userData.cluster===site;
      if(mode==='cutaway'&&(key==='rampart'||key==='lookout'))visible=false;
      if(!props&&key==='stores')visible=false;
      if(walk){
        const p=actor.position;
        const d=Math.hypot(p.x-eye[0],-p.z-eye[1],p.y+1.57-eye[2]);
        // Leave narrow paths open even if a child stops in the middle of a patrol.
        visible=visible&&d<65&&d>.57;
        if(visible&&d<19)close=true;
        if(key===selected&&(d>17||!visible))dismiss();
      }
      if(visible!==actor.visible)renderer.shadowMap.needsUpdate=true;
      actor.visible=visible;
      nearby=nearby||visible;
    }
    groundFeet();
    if(showRig)overlay.sync(eye);
    if(!paused&&nearby){
      // Interpolate the baked poses on display frames at walking distance.
      // The 2048 px shadow pass and distant patrols can update less often.
      shadowAge+=dt;
      if(shadowAge>=1/30){
        renderer.shadowMap.needsUpdate=true;
        shadowAge%=1/30;
      }
      if(close)queue();
      else timer=setTimeout(queue,1000/30);
    }
  }
  function pick(x,y,canvas,camera,buildings){
    if(!shown)return;
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(x-r.left)*2/r.width-1,y:1-(y-r.top)*2/r.height},camera);
    ray.far=24;
    // Test the animated surfaces, then give small touch targets a little tolerance.
    const targets=[];
    people.traverseVisible(m=>{if(parts.has(m))targets.push(m)});
    const hit=ray.intersectObjects(targets,false)[0];
    let key=hit?parts.get(hit.object):null, distance=hit?.distance||24;
    if(!key){
      for(const [id,actor] of actors){
        if(!actor.visible)continue;
        actor.getWorldPosition(v);v.y+=1.02;
        const d=v.distanceTo(camera.position);
        if(d<distance&&ray.ray.distanceToPoint(v)<Math.max(.34,d*18/r.height)){
          key=id;distance=d;
        }
      }
    }
    if(key){
      // Only the current time's visible architecture can block a tap.
      ray.far=distance-.04;
      const blockers=[];
      buildings.traverseVisible(n=>{if(n.isMesh&&n.userData.layer)blockers.push(n)});
      if(!ray.intersectObjects(blockers,false).length){describe(key);return;}
    }
    dismiss();
  }
  // Jump to an observation point on a walkable surface. The camera stays still
  // when the soldier walks past and students keep full control of it.
  function meet(key){
    const actor=actors.get(key);
    if(!actor)return;
    $('people').checked=true;$('freeze').disabled=false;
    const {x,y:h,z}=actor.position,y=-z;
    const aspect=$('stage').clientWidth/$('stage').clientHeight;
    const gateX=87.25-Math.max(3.44,Math.min(5.8,2.12/aspect));
    const narrow=Math.min(1,Math.max(0,(.89-aspect)/.42));
    const point={
      gate:[4,[gateX,-4.02,1.57],[87.3,-4,1.1]],
      slips:[4,[84.83,-3.64,1.57],[87.16,-2.65,1.02]],
      march:[4,[76.54,y+1.05,1.57],[x,y,1.14]],
      ji:[14,[x-.62,y-Math.max(3.52,Math.min(5.75,2.68/aspect)),1.60],[x+.18,y,1.19]],
      // Look over the loading hand. Keep the target and the hip case in frame.
      bow:[14,[x-.36+1.41*narrow,y+3.31+1.43*narrow,1.71],[x-1.37+.19*narrow,y-.08,1.10]],
      // The supply carrier passes behind these two viewing points at y=-8.21.
      jian:[14,[x+.51+1.57*narrow,-7.16,1.60],[x-.10-.19*narrow,y-.21,1.08]],
      turn:[14,[x+.29+.78*narrow,-7.16,1.60],[x-.20-.44*narrow,y-.21,1.07]],
      rampart:[17,[94.33,y+(y< -4?3.4:-3.4),10.249],[x,y,9.91]],
      dispatch:[14,[x-2.69,y+1.65,1.60],[x,y,1.19]],
      yard:[14,[x+(x>104?-1.2:1.2),-5.27,1.60],[x,y,1.07]],
      lookout:[13,[-1.97,-1.79,h+1.51],[x,y,h+1.21]],
      reeds:[0,[2.78,y+1.17,1.57],[x,y,h+1.13]],
      tracks:[2,[x+(x>23?1.5:-1.5),3.24,1.57],[x,y,h+.91]]
    }[key];
    return point;
  }
  return {update,pick,meet,describe,dismiss};
};
