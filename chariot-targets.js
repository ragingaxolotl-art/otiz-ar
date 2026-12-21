/* Moving practice targets belong to the ride only. They never alter the book. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ChariotTargets=api;
})(globalThis,function(){
 'use strict';
 const groups=6,total=groups*3,potScale=1.65;
 function layout(route,length){
  const items=[];
  for(let i=0;i<groups;i++)for(const [j,kind] of ['pedestal','balloon','mummy'].entries()){
   const at=route((9+i*length/groups+6*j)%length);
   const side=((i+j)%2?1:-1)*(j===2?6.4:5.65);
   items.push({kind,i,x:at.x+side*Math.cos(at.yaw),z:at.z-side*Math.sin(at.yaw),yaw:at.yaw});
  }
  return items;
 }
 // Find a low arc at a fixed launch speed relative to the moving basket.
 // Aim at the predicted position only on release. Sticks never home in flight.
 function launch(C,origin,ride,dir,goal,velocity){
  const vx=-ride.speed*Math.sin(ride.yaw),vz=-ride.speed*Math.cos(ride.yaw);
  const speed=23,shot=C.makeShot(origin,1);
  const v=shot.velocity;
  if(!goal){
   // For open sky, cancel motion across the aim ray while preserving
   // the 23 m/s throw speed relative to the moving chariot.
   const along=vx*dir.x+vz*dir.z;
   const rate=along+Math.sqrt(speed*speed+along*along-vx*vx-vz*vz);
   v.x=dir.x*rate;v.y=dir.y*rate;v.z=dir.z*rate;
   return shot;
  }
  const dx=goal.x-origin.x,dy=goal.y-origin.y,dz=goal.z-origin.z;
  let t=Math.max(.06,Math.hypot(dx,dy,dz)/speed);
  for(let i=0;i<12;i++){
   const x=dx+(velocity.x-vx)*t,y=dy+velocity.y*t+C.gravity*t*t/2,z=dz+(velocity.z-vz)*t;
   const d=Math.hypot(x,y,z);
   if(d<.001||t>2.1)break;
   v.x=vx+speed*x/d;v.y=speed*y/d;v.z=vz+speed*z/d;
   t=d/speed;
  }
  return shot;
 }
 function create({T,world,view,height,route,length,loader,practiceLoader,audio,C,crowd}){
  const root=new T.Group();root.name='Chariot throwing challenge';world.add(root);
  const ray=new T.Raycaster(),point=new T.Vector2(),center=new T.Vector3(),expanded=new T.Box3();
  const flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2),up=new T.Vector3(0,1,0);
  const targets=[],boxes=[],flights=[],pieces=[];
  let pool,stick,shards,loading=false,ready=false,failed=false;
  let time=0,cooldown=0,hits=0,throws=0,notice='',until=0;
  function tell(text,seconds=1.35){notice=text;until=time+seconds;}
  function prop(geometry,color){
   return new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.66}));
  }
  function supports(){
   const base=new T.Group(),balloon=new T.Group();
   const column=prop(new T.CylinderGeometry(.29,.38,1.24,12),0xb98445);
   column.position.y=.75;base.add(column);
   for(const y of [.09,1.41]){
    const cap=prop(new T.CylinderGeometry(.54,.57,.18,12),0xf2cc84);
    cap.position.y=y;base.add(cap);
    const band=prop(new T.CylinderGeometry(.39,.4,.11,12),0x106974);
    band.position.y=y===.09?.25:1.26;base.add(band);
   }
   // Two cords sling the vessel from the balloon's knot.
   const skin=new T.SphereGeometry(.68,24,18);
   const a=skin.attributes.position;
   for(let i=0;i<a.count;i++){
    const taper=1+.27*a.getY(i)/.68;
    a.setXYZ(i,a.getX(i)*taper,a.getY(i)*1.22,a.getZ(i)*taper);
   }
   skin.computeVertexNormals();
   const globe=prop(skin,0xe23926);globe.position.y=2.86;balloon.add(globe);
   const stripe=prop(new T.TorusGeometry(.685,.037,6,32),0xffdf74);
   stripe.rotation.x=Math.PI/2;stripe.position.y=2.86;balloon.add(stripe);
   const knot=prop(new T.ConeGeometry(.09,.16,10),0xc8291c);knot.position.y=2.03;balloon.add(knot);
   for(const sign of [-1,1]){
    const cord=prop(new T.CylinderGeometry(.028,.028,1.08,6),0x513724);
    cord.position.set(sign*.11,1.5,0);cord.rotation.z=sign*.21;balloon.add(cord);
   }
   return{base,balloon};
  }
  function box(t,kind,size){
   const b={target:t,kind,size:new T.Vector3(...size),velocity:new T.Vector3(),bounds:new T.Box3(),broken:false};
   boxes.push(b);return b;
  }
  async function load(){
   if(loading||ready)return;
   loading=true;failed=false;
   try{
    const prefix='assets/egypt/games/';
    const [mummy,bat,vase,broken]=await Promise.all([
     loader.loadAsync(prefix+'orange-mummy.glb?v=3'),
     ...['throwing-stick-right','practice-pot-01','practice-pot-01-shards'].map(file=>practiceLoader.loadAsync(prefix+file+'.glb'))
    ]);
    stick=bat.scene;shards=C.shardNodes(broken.scene);
    pool=crowd(T,mummy);root.add(pool.host.body);
    const {base,balloon}=supports();
    for(const def of layout(route,length)){
     const t={...def,ground:height(def.x,def.z),velocity:new T.Vector3()};
     if(t.kind==='mummy'){
      t.actor=pool.get(t.i);t.body=t.actor.body;
      t.hit=box(t,'mummy',[.85,1.88,.85]);
     }else{
      t.body=vase.scene.clone(true);t.body.scale.setScalar(potScale);root.add(t.body);
      t.hit=box(t,'pot',[.53,1.24,.53]);
      if(t.kind==='pedestal'){
       const plinth=base.clone(true);plinth.position.set(t.x,t.ground,t.z);root.add(plinth);
      }else{
       t.balloon=balloon.clone(true);t.balloon.rotation.y=t.yaw;root.add(t.balloon);
       t.air=box(t,'balloon',[1.33,1.58,1.33]);
      }
     }
     targets.push(t);
    }
    ready=true;reset();
   }catch(error){failed=true;console.warn('Chariot targets unavailable',error);}
   finally{loading=false;}
  }
  function clear(){
   for(const item of [...flights,...pieces])item.object.removeFromParent();
   flights.length=pieces.length=0;
   audio.spin({active:false});
  }
  function reset(){
   clear();time=cooldown=throws=hits=until=0;
   if(!ready){load();return;}
   pool.hide();
   for(const t of targets){
    t.hit.broken=false;t.body.visible=true;t.age=0;t.dropping=false;
    if(t.air){t.air.broken=false;t.balloon.visible=true;}
    if(t.actor){t.actor.play('Wander',1,false,0);t.actor.seek(t.i/groups);}
    place(t,0);
   }
  }
  function place(t,dt){
   const p=t.body.position,v=t.hit.velocity;
   if(t.hit.broken){
    t.age+=dt;
    if(t.actor){
     if(!t.actor.ended)t.actor.tick(dt);
     pool.shadow(t.i,t.body,Math.min(1,t.age*1.1));
    }else if(t.dropping){
     p.y=t.dropY-C.gravity*t.age*t.age/2;
     if(p.y<=t.ground){p.y=t.ground;t.dropping=false;shatter(t);}
    }else if(t.balloon?.visible){
     t.balloon.position.y+=dt*3.2;if(t.age>2)t.balloon.visible=false;
    }
    return;
   }
   if(t.actor){
    // Wander around a small oval beside the track. Different phases and
    // rates keep the six walkers independent and match the clip to travel.
    const rate=.38+t.i*.027,a=time*rate+1.1*t.i,dir=t.i%2?1:-1;
    const x=dir*1.35*Math.cos(a),z=1.75*Math.sin(a),u=-dir*1.35*rate*Math.sin(a),w=1.75*rate*Math.cos(a);
    const c=Math.cos(t.yaw),s=Math.sin(t.yaw);
    p.set(t.x+c*x+s*z,0,t.z-s*x+c*z);p.y=height(p.x,p.z);
    v.set(c*u+s*w,0,-s*u+c*w);
    t.body.rotation.set(0,Math.atan2(v.x,v.z),0);
    t.actor.tick(dt*v.length()/.57);pool.shadow(t.i,t.body,0);
    center.copy(p);center.y+=.94;
   }else{
    if(t.air){
     const a=time*.91+t.i*1.7;
     p.set(t.x+.48*Math.sin(a),t.ground+2.62+.36*Math.sin(a*1.4),t.z+.38*Math.cos(a));
     v.set(.48*.91*Math.cos(a),.36*1.4*.91*Math.cos(a*1.4),-.38*.91*Math.sin(a));
     t.balloon.position.copy(p);t.air.velocity.copy(v);
     center.copy(p);center.y+=2.86;t.air.bounds.setFromCenterAndSize(center,t.air.size);
    }else p.set(t.x,t.ground+1.5,t.z);
    center.copy(p);center.y+=.62;
   }
   t.hit.bounds.setFromCenterAndSize(center,t.hit.size);
  }
  function aim(x,y){
   view.updateMatrixWorld(true);ray.setFromCamera(point.set(x,y),view);
   let best=null,near=29;
   for(const b of boxes){
    if(b.broken)continue;
    const distance=b.bounds.distanceToPoint(view.position);
    if(distance>near)continue;
    const pad=Math.min(.42,.075+distance*.014);
    const hit=ray.ray.intersectBox(expanded.copy(b.bounds).expandByScalar(pad),center);
    if(hit&&hit.distanceTo(view.position)<near){best=b;near=hit.distanceTo(view.position);}
   }
   return best;
  }
  const still=new T.Vector3();
  function groundAim(){
   // Find the patch of sand under the pointer at the instant of release.
   const below=d=>{
    ray.ray.at(d,center);
    return center.y<=height(center.x,center.z)+.025;
   };
   for(let d=1;d<=29;d++){
    if(!below(d))continue;
    let lo=d-1,hi=d;
    for(let i=0;i<9;i++){
     const mid=(lo+hi)/2;
     if(below(mid))hi=mid;else lo=mid;
    }
    return ray.ray.at(hi,center);
   }
   return null;
  }
  function plan(x,y,s){
   const b=aim(x,y),dir=ray.ray.direction;
   const goal=b?b.bounds.getCenter(center):groundAim();
   // Start at the basket, below the eye. Keep open-air throws exactly
   // on the pointer's bearing even when looking across the chariot.
   const origin=goal?new T.Vector3(0,-.43,-.68).applyQuaternion(view.quaternion).add(view.position)
    :ray.ray.at(.55,new T.Vector3());
   if(!goal)origin.y-=.43;
   return launch(C,origin,s,dir,goal,b?.velocity||still);
  }
  // Sample the same trajectory as fire(), without advancing the game.
  // Predict moving obstacles by testing in each one's moving frame.
  const a=new T.Vector3(),b=new T.Vector3(),sample=new T.Vector3();
  function preview(x,y,s,visit){
   if(!ready||s.free||hits===total)return;
   const shot=plan(x,y,s);
   let prev=shot.origin,t=0;
   visit(prev);
   for(let i=0;i<80;i++){
    const dt=i<30?1/30:.1,next=C.position(shot,t+dt);
    let stop=1;
    for(const box of boxes){
     if(box.broken)continue;
     a.copy(prev).addScaledVector(box.velocity,-t);
     b.copy(next).addScaledVector(box.velocity,-t-dt);
     const hit=C.segmentBox(a,b,box.bounds);
     if(hit!==null)stop=Math.min(stop,hit);
    }
    const ground=height(next.x,next.z)+.025;
    if(next.y<=ground)stop=Math.min(stop,Math.max(0,(prev.y-ground)/Math.max(.0001,prev.y-next.y)));
    visit(sample.copy(prev).lerp(next,stop));
    if(stop<1||next.y<=ground)break;
    prev=next;t+=dt;
   }
  }
  function fire(x,y,s){
   if(!ready||cooldown>0||hits===total||s.free)return false;
   if(Math.abs(s.speed)<.5){tell('Start moving to throw');return false;}
   const shot=plan(x,y,s);
   shot.object=stick.clone(true);shot.object.scale.setScalar(.72);shot.object.position.copy(shot.origin);
   shot.yaw=Math.atan2(-shot.velocity.x,-shot.velocity.z);
   root.add(shot.object);flights.push(shot);throws++;cooldown=.32;
   return true;
  }
  function shatter(t){
   t.body.visible=false;audio.potImpact();
   for(const [i,shard] of shards.entries()){
    const object=shard.clone(true),angle=i*2.4;
    object.scale.multiplyScalar(potScale);object.position.multiplyScalar(potScale).add(t.body.position);
    root.add(object);
    pieces.push({object,age:0,v:new T.Vector3(1.8*Math.cos(angle),.9+(i%4)*.6,1.8*Math.sin(angle))});
   }
  }
  function hit(b){
   const t=b.target;
   if(t.hit.broken)return;
   t.hit.broken=true;if(t.air)t.air.broken=true;
   hits++;
   if(t.actor){
    t.actor.play(t.i%2?'Tumble':'Fall',1.4,true,.08);audio.stickClatter();tell('Mummy down!');
   }else if(b.kind==='balloon'){
    t.balloon.visible=false;t.dropping=true;t.dropY=t.body.position.y;audio.stickClatter();tell('Balloon popped!');
   }else{shatter(t);tell('Pot smashed!');}
  }
  function update(dt,ride){
   root.visible=!ride.free;
   if(!ready||ride.free)return;
   time+=dt;cooldown=Math.max(0,cooldown-dt);
   for(const t of targets)place(t,dt);
   for(let i=flights.length-1;i>=0;i--){
    const f=flights[i],event=C.advance(f,dt,boxes,height);
    f.object.position.copy(f.position);
    f.object.quaternion.setFromAxisAngle(up,f.yaw+C.spinPhase(f.time,1)).multiply(flat);
    if(!event)continue;
    if(event.type==='hit')hit(event.pot);
    else audio.stickClatter();
    f.object.removeFromParent();flights.splice(i,1);
   }
   if(flights.length){
    const f=flights[flights.length-1];
    audio.spin({active:true,phase:C.spinPhase(f.time,1),omega:C.spinRate(1),distance:f.object.position.distanceTo(view.position)});
   }else audio.spin({active:false});
   for(let i=pieces.length-1;i>=0;i--){
    const piece=pieces[i],p=piece.object.position;
    piece.age+=dt;piece.v.y-=C.gravity*dt;p.addScaledVector(piece.v,dt);
    const floor=height(p.x,p.z)+.045;
    if(p.y<floor){p.y=floor;piece.v.set(0,0,0);}
    else{piece.object.rotation.x+=dt*5;piece.object.rotation.z+=dt*3;}
    if(piece.age>2.4){piece.object.removeFromParent();pieces.splice(i,1);}
   }
  }
  function status(){
   if(failed)return 'Targets unavailable · Restart to retry';
   if(!ready)return 'Loading throwing sticks and targets…';
   if(hits===total)return 'All targets hit in '+throws+' throws! Restart to play again.';
   return time<until?notice:'Aim at a pot, balloon or mummy · Click, tap or press E to throw';
  }
  return{reset,clear,update,fire,preview,status,get score(){return hits+' / '+total+' targets';},get ready(){return ready&&hits<total;},get hits(){return hits;}};
 }
 return{create,layout,launch,total};
});
