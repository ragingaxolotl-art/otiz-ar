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
  let last=0, timer=0, lastShadow=0, paused=reduce.matches, selected='', shown=false;
  people.traverse(n=>{
    if(n.userData.fieldOnly)prints.push(n);
    const key=n.userData.duty;
    if(!key||!roles[key])return;
    actors.set(key,n);
    n.traverse(m=>{
      if(m.userData.contact)feet.push([n,m]);
      if(!m.isMesh)return;
      // The patrol can move well outside its pose at the first keyframe.
      if(m.isSkinnedMesh)m.frustumCulled=false;
      m.receiveShadow=m.castShadow=true;
      parts.set(m,key);
    });
  });
  scene.add(people);people.visible=false;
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
    $('dutyName').textContent=title;
    $('dutyText').textContent=story;
    $('dutyCard').hidden=false;
  }
  $('dutyCard').onclick=dismiss;
  function pause(value){
    paused=value;last=0;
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
  function update(site,mode,age,eye,props){
    const walk=mode==='walk', han=age===1;
    const available=han&&(walk||mode==='exterior'||mode==='cutaway');
    $('onDuty').hidden=!available;
    $('meet').hidden=!walk;
    if(selected&&(!available||!walk))dismiss();
    const wasShown=shown;
    shown=available&&$('people').checked;
    contact.visible=people.visible=shown;
    if(wasShown!==shown)renderer.shadowMap.needsUpdate=true;
    clearTimeout(timer);
    if(!shown){last=0;return;}
    for(const marks of prints)marks.visible=site==='frontier';
    people.position.set(site==='fort'?-104:0,0,site==='fort'?-4:0);
    const now=performance.now(), dt=last?Math.min((now-last)/1000,.14):0;
    last=now;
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
    if(!paused&&nearby){
      // Interpolate the baked poses on display frames at walking distance.
      // The 2048 px shadow pass and distant patrols can update less often.
      if(now-lastShadow>=32){
        renderer.shadowMap.needsUpdate=true;
        lastShadow=now;
      }
      if(close)queue();
      else timer=setTimeout(queue,1000/30);
    }else last=0;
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
    const point={
      gate:[4,[gateX,-4.02,1.57],[87.3,-4,1.1]],
      slips:[4,[84.83,-3.64,1.57],[87.16,-2.65,1.02]],
      march:[4,[76.54,y+1.05,1.57],[x,y,1.14]],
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
