/* The hall, antechamber and burial chamber share an open floor.
   Only the valley and side rooms use black loading thresholds. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TombRooms=api;
})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const labels={antechamber:'Antechamber',corridor:'Entrance corridor',burial:'Burial chamber',treasury:'Treasury',annexe:'Annexe',outside:'Valley'};
 // Negative and positive side, including a clear arrival beyond the lintel.
 // The packed shrine leaves a narrow walking strip along its north edge.
 const doors=[
  {axis:'z',at:-15.68,min:1.58,max:3.32,bottom:1.65,top:5.45,
   low:['outside',2.45,-16.42],high:['corridor',2.45,-14.95]},
  {axis:'z',at:-6.77,min:-5.16,max:-3.95,bottom:-.05,top:1.46,
   low:['treasury',-4.55,-7.5],high:['burial',.25,-4.35]},
  {axis:'z',at:-2.26,min:5.30,max:6.28,bottom:-.38,top:2.16,
   low:['antechamber',5.80,-3.15],high:['annexe',5.80,-1.26]}
 ];
 const bounds={
  antechamber:[-1.18,7.8,-7.05,-2.24],corridor:[1.56,3.46,-15.72,-6.98],
  burial:[-5.9,1.27,-6.8,.2],treasury:[-7.5,-2.35,-11.4,-6.74],annexe:[2.1,7.8,-2.29,2.1]
 };
 function loadingLabel(from,to){
  return from==='outside'&&to!=='outside'?'Loading tomb…':'Loading '+labels[to]+'…';
 }
 function roomAt(x,z){
  if(x< -1.16)return z< -6.77?'treasury':'burial';
  if(z> -2.26)return 'annexe';
  if(z< -7.02)return z< -15.68?'outside':'corridor';
  return 'antechamber';
 }
 const main=['corridor','antechamber','burial'];
 function connected(room){return main.includes(room)?main:[room];}
 function walkRoom(room,x,z){
  if(!main.includes(room))return room;
  if(z< -7.02&&x>1.5)return 'corridor';
  // The shrine fills the chamber up to the ramp. Include the landing in
  // the interaction area so it is reachable while the shrine is packed.
  if(x< -1.16||x<1.2&&z>=-6.50&&z<=-2.28)return 'burial';
  return 'antechamber';
 }
 // The shrine and the raised floor leave less clearance than the player
 // capsule. While packed, begin the Treasury crossing at the passage mouth.
 const passage={axis:'x',at:-1.16,min:-6.50,max:-5.73,bottom:0,top:2.38,
  low:['treasury',-4.55,-7.5],high:['burial',.25,-4.35]};
 const allDoors=[...doors,passage];
 function approach(room,from,to,packed=true){
  for(const d of allDoors){
   if(d===passage&&(!packed||room!=='burial'))continue;
   const sign=room===d.low[0]?1:room===d.high[0]?-1:0;
   if(!sign||sign*(to[d.axis]-from[d.axis])<=0)continue;
   const across=to[d.axis==='x'?'z':'x'];
   if(across<d.min+.08||across>d.max-.08)continue;
   if(room==='outside'&&from.feet>3)continue; // above the tunnel, on the valley floor
   const distance=sign*(d.at-to[d.axis]);
   if(distance<-.05||distance>1.35)continue;
   const [name,x,z]=sign>0?d.high:d.low;
   return {name,x,z,passage:d===passage,enter:distance<=(d.axis==='x'?.53:.43)};
  }
  return null;
 }
 function create(T,interior){
  const groups={},walls={},thresholds=[];
  for(const [key,label]of Object.entries(labels)){
   if(key==='outside')continue;
   const group=groups[key]=new T.Group();group.name=label;
  }
  const black=new T.MeshBasicMaterial({color:0,side:T.DoubleSide,toneMapped:false,fog:false});
  for(const d of allDoors){
   const pane=new T.Mesh(new T.PlaneGeometry(d.max-d.min,d.top-d.bottom),black);
   const center=(d.min+d.max)/2;
   pane.position.set(d.axis==='x'?d.at:center,(d.bottom+d.top)/2,d.axis==='z'?d.at:center);
   if(d.axis==='x')pane.rotation.y=Math.PI/2;
   pane.name='Black threshold · '+d.low[0]+' / '+d.high[0];thresholds.push(pane);
  }
  let active=null;
  function show(name,packed=true){
   const visible=connected(name);
   active=name;
   for(const [room,group] of Object.entries(groups)){
    if(visible.includes(room)){
     if(group.parent!==interior)interior.add(group);
    }else group.removeFromParent();
   }
   for(const [i,pane]of thresholds.entries()){
    const d=allDoors[i];
    pane.visible=d===passage?packed&&visible.includes('burial'):visible.includes(d.low[0])||visible.includes(d.high[0]);
   }
  }
  // Reuse the original vertex buffers. Each triangle in the connected
  // rooms needs just one draw, even if it crosses a room boundary.
  function shell(tomb){
   tomb.updateWorldMatrix(true,true);
   const mainTriangles=new WeakMap();
   for(const [name,region]of Object.entries(bounds)){
    if(walls[name]){
     walls[name].removeFromParent();
     walls[name].traverse(o=>o.geometry?.dispose());
    }
    const group=walls[name]=new T.Group();group.name=labels[name]+' walls';groups[name].add(group);
    const [xmin,xmax,zmin,zmax]=region,point=new T.Vector3();
    tomb.traverseVisible(o=>{
     if(!o.isMesh)return;
     let drawn;
     if(main.includes(name)){
      if(!mainTriangles.has(o))mainTriangles.set(o,new Set());
      drawn=mainTriangles.get(o);
     }
     const src=o.geometry,p=src.attributes.position,ix=src.index,ids=[];
     for(let i=0;i<(ix?.count??p.count);i+=3){
      if(drawn?.has(i))continue;
      let left=Infinity,right=-Infinity,front=Infinity,back=-Infinity;
      for(let k=i;k<i+3;k++){
       point.fromBufferAttribute(p,ix?ix.getX(k):k).applyMatrix4(o.matrixWorld);
       left=Math.min(left,point.x);right=Math.max(right,point.x);
       front=Math.min(front,point.z);back=Math.max(back,point.z);
      }
      if(right<xmin||left>xmax||back<zmin||front>zmax)continue;
      drawn?.add(i);
      for(let k=i;k<i+3;k++)ids.push(ix?ix.getX(k):k);
     }
     if(!ids.length)return;
     const geometry=new T.BufferGeometry();
     for(const [key,attr]of Object.entries(src.attributes))geometry.setAttribute(key,attr);
     geometry.setIndex(ids);
     const mesh=new T.Mesh(geometry,o.material);mesh.applyMatrix4(o.matrixWorld);
     mesh.castShadow=mesh.receiveShadow=true;mesh.name=o.name;group.add(mesh);
    });
   }
  }
  return {groups,thresholds,shell,show,get active(){return active;}};
 }
 return {create,labels,doors,roomAt,walkRoom,connected,approach,loadingLabel};
});
