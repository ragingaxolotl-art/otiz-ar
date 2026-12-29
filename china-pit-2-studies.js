'use strict';
// Read-only views of the meshes already placed in the pit. A view is a
// camera direction, optional crop and comparison photograph, never a new pose.
const PitStudies=(()=>{
  const exhibits={
    horse:{
      name:'鞍马 / Saddled horse',caseNo:28,features:'Raised saddle · belly strap · clipped mane',
      note:'A single horse stands beside a cavalryman in this part of the formation. Trace the saddle from the ridge on the back to the strap beneath the belly.',
      question:'If you could see only the back of this horse, what clues would tell you someone could ride it?',
      evidence:'The saddle belongs to the riding horse. The pair’s position in the rank is reconstructed.',
      photos:[20,24,117,22,23,118,119,120,121,122],
      views:[['Side',[1,.12,.12]],['Head',[1,.15,.58],'head'],['Pair',[.65,.34,1],'group']]
    },
    draft:{
      name:'车马 / Chariot horse',caseNo:29,features:'Bare back · four horses abreast',
      note:'Compare the smooth back with the raised saddle on a cavalry horse. In the team view, find the pole between the two inner horses.',
      question:'What would you look for on the horses or the cart to work out how they were connected?',
      evidence:'The model leaves out much of the harness. Photographs from other pits show comparable teams.',
      photos:[78,129,123,79,124,125,126,127,128,130],
      views:[['Side',[1,.13,.13]],['Head',[1,.15,.56],'head'],['Team',[.91,.82,.69],'group']]
    },
    cart:{
      name:'战车 / War chariot',caseNo:32,features:'Two wheels · raised platform · long central pole',
      note:'Follow the pole from the platform towards the four horses. Find the driver between the two escorts. The walk places the crew behind the cart to show their positions.',
      question:'Which parts can you match to the bronze vehicle? Which details, like the parasol, would need more evidence before adding them to the war cart?',
      evidence:'The pit cart is a schematic reconstruction of a wooden vehicle. The photos show a separate half-scale bronze chariot from the tomb complex.',
      photos:[25,34,41,26,28,30,32,33,35,36,38,45],
      views:[['Cart',[-.54,.51,1]],['Wheel',[.08,.06,1],'wheel'],['Team',[.57,.92,1],'group']]
    },
    ruin:{
      name:'残马 / Broken horse',caseNo:36,features:'Opening in the flank · broken legs',
      note:'Follow the curve of the nearer body around the hole. The wider trench photographs show another body beside the wall.',
      question:'Use the leg stumps and the edge of the wall to find the same horse in two photographs. Which clue is easiest to follow?',
      evidence:'This group is visible in both close and wide photographs. Its position is approximate.',
      photos:[68,'pit1','qin-19','aug20','aug21'],
      views:[['Flank',[.1,1.24,1]],['Above',[0,1,.055]],['Side',[1,.51,.22]]]
    },
    fallen:{
      name:'倒下的武士俑 / Fallen warrior',caseNo:36,features:'Tilted head · plated chest · scattered clay',
      note:'Start at the head, then follow the rows of armour across the body. Look at where their lines stop and loose pieces begin.',
      question:'Which pieces still touch the body? What evidence would you need to decide whether a nearby fragment belongs to it?',
      evidence:'The original location of this fallen warrior is unknown. The placement on the paving is illustrative.',
      photos:[67,'pit0','aug21','todd164'],
      views:[['Figure',[.08,.78,1]],['Above',[0,1,.07]],['Side',[-1,.47,.36]]]
    },
    shoulder:{
      name:'残肩 / Broken shoulder',caseNo:35,features:'Opening in the shoulder · rows of armour',
      note:'Trace the edge of the opening in the armour. Compare its irregular outline with the repeated shapes of the plates.',
      question:'Which edges look like part of the original design and which suggest a break? What do you see inside the shoulder?',
      evidence:'The close photograph shows the damaged figure. Its original position is unknown. The paving here is an illustrative setting.',
      photos:[66,'aug20','qin-19','todd79',144],
      views:[['Front',[.17,.1,1]],['Side',[1,.16,.42]],['Above',[0,1,.12]]]
    },
    boots:{
      name:'断足 / Broken feet',caseNo:35,features:'Two shoes · fractured ankles · base',
      note:'Follow the line between the shoes and across the base. Compare the smooth toe edges with the uneven breaks above the ankles.',
      question:'If the legs were missing, what could you still tell about the warrior’s stance from these feet?',
      evidence:'The feet are a comparison from the museum case. Their original location is unknown. The trench photograph shows other broken limbs.',
      photos:[65,'aug7','aug5',148,149],
      views:[['Front',[.11,.62,1]],['Above',[0,1,.065]],['Side',[1,.23,.31]]]
    }
  };
  // Each procedural fragment retains the actual transform of the selected
  // instance, even if dozens of fragments use the same source geometry.
  const fragments={
    head:['残首 / Head fragment','Hairline · face · broken neck',
      'Follow the hairline towards the ears. Compare the intact facial details with the edge where the head separated.',
      'What could help you match a head to a body if both were found loose?',146,36],
    torso:['残躯 / Torso fragment','Surface folds · broken edges',
      'Follow a fold or row of plates until it reaches a break. Turn to the cut edge and compare the surface with the inside.',
      'What would have to line up for another fragment to fit here?',66,35],
    lower:['下身残片 / Lower body','Lower garment · broken edges',
      'Follow the lower edge of the garment. Turn the piece to see where the legs or upper body would have continued.',
      'Which edges look deliberately shaped and which look incomplete?',67,36],
    cuff:['袖口残片 / Sleeve fragment','Cuff · open end · clay wall',
      'Look for the change in width near the cuff. Examine the inside of the broken end.',
      'Which details could help you distinguish a sleeve from a broken leg?',66,35],
    shin:['残腿 / Leg fragment','Tapered leg · open break',
      'Compare the width of the two ends. Look through the break to see the wall of the clay model.',
      'What would help you decide which end was nearer the ankle?',65,35],
    neck:['颈部残片 / Neck fragment','Curved wall · open rim',
      'Compare the inner and outer curves of the opening with the necks visible in the comparison photograph.',
      'What could the shape of the rim tell you about the missing piece?',69,35]
  };
  const fragmentViews=[['Piece',[1,.18,-.32]],['Edge',[.18,1,.12]],['Side',[.2,.08,1]]];
  const headViews=[['Face',[1,.025,-.29]],['Break',[.37,-1,.12]],['Profile',[.19,.04,1]]];
  function find(f,station){
    const source=exhibits[f.key];
    let item;
    if(f.fragment){
      const [name,features,note,question,example,caseNo]=fragments[f.key];
      item={name,features,note,question,caseNo,photos:[example,...station.photos],
        evidence:'This is a reconstructed fragment. The photographs show the surrounding site and related objects. Its exact shape and position are estimates.',
        views:f.key==='head'?headViews:fragmentViews};
    }else item={...source};
    if(f.isolated){
      item.evidence='The photograph gives no secure location. This figure is shown separately from the mapped excavation.';
      item.photos=[67,'pit0',66,70];
    }
    const description=f.isolated?'Location unknown':f.key==='ruin'?'Approximate photo match':'Illustrative placement';
    return {...item,id:f.id,key:f.key,find:f,description,position:f.isolated?'UNLOCATED STUDY':'DIG TOUR  /  '+station.en.toUpperCase(),
      models:()=>f.models,local:f.key!=='ruin'&&f.key!=='fallen'};
  }
  const byRole={chariot:'cart',saddle:'horse',team:'draft'};
  function inventory(army){
    const items=new Map(),groups=new Map();
    for(const p of army.items){
      if(!p.group)continue;
      if(!groups.has(p.group))groups.set(p.group,[]);
      groups.get(p.group).push(p);
    }
    for(const p of army.items){
      const key=byRole[p.role];
      if(!key)continue;
      const companions=groups.get(p.group);
      const n=key==='draft'?companions.filter(q=>q.role==='team').indexOf(p)+1:0;
      const position={mixed:'Mixed ranks',cavalry:'Cavalry',chariots:'Chariots'}[p.zone].toUpperCase()+
        '  /  '+p.group+(n?' · Horse '+n:'');
      const description=key==='cart'?'Wooden vehicle · Schematic model':p.scale[1].toFixed(2)+' m model height · Reconstructed';
      const models=i=>(i===2?companions:[p]).map(army.studyModel);
      items.set(p.id,{...exhibits[key],key,id:p.id,p,companions,models,position,description,
        local:key!=='cart'});
    }
    return items;
  }
  // Choose a point on the walkable floor beside the selected vehicle or
  // animal. A centre horse is easier to see from the front of its team.
  function viewpoint(item,G,clear){
    const {p,key}=item,cart=key==='cart',draft=key==='draft';
    const preferred=cart?[1.57,-1.57,2.19,-2.19]:draft?[0,.31,-.31]:[1.15,-1.15,1.57,-1.57];
    const angles=[...preferred,...Array.from({length:40},(_,j)=>Math.PI*j/20)];
    let best=null,score=Infinity;
    for(const r of [2.23,1.94,2.62,1.67,2.97,1.41,3.4,1.14,3.96,4.6,5.38]){
      for(const [i,a] of angles.entries()){
        const dx=Math.cos(a-p.yaw)*r,dz=Math.sin(a-p.yaw)*r;
        const x=p.x+dx,z=p.z+dz;
        if(!clear(x,z)||!G.valid(x,z,false)||G.ground(x,z)>.25)continue;
        let cost=.48*Math.abs(r-2.23)+(i<preferred.length ? .03*i:.55);
        if(cost>=score)continue;
        for(let d=.42;d<r;d+=.16){
          const u=p.x+dx*d/r,v=p.z+dz*d/r;
          if(G.banks.some(([a,b,w,h])=>u>a&&v>b&&u<a+w&&v<b+h)){cost=Infinity;break;}
          if(d>(cart?1.54:1.1)&&!clear(u,v))cost+=.42;
        }
        if(cost>=score)continue;
        score=cost;
        best=['Study',x,z,Math.atan2(-dx,dz),Math.atan2((cart ? .72:p.scale[1]*.59)-1.64,r)];
        if(!score)return best;
      }
    }
    return best;
  }
  // A tight fit uses only triangles drawn in this LOD. UV seams, nearby
  // instances and discarded support geometry must not change the framing.
  function camera(T,item,models,i){
    const [,axis,mode]=item.views[i],first=models[0];
    const dir=new T.Vector3(...axis).normalize(),target=new T.Vector3();
    const lens=new T.PerspectiveCamera(27,1,.005,60);
    if(item.local&&mode!=='group'){
      const axisFrame=new T.Matrix4().extractRotation(first.matrix);
      dir.transformDirection(axisFrame);
      // In the trench these fragments lie at many different angles. Roll
      // the study camera with each piece so the face or clothing reads upright.
      if(item.find)lens.up.transformDirection(axisFrame);
    }
    const slope=Math.tan(lens.fov*Math.PI/360);
    let distance=0;
    if(mode==='head'&&first.key===item.key){
      target.set(0,.805,item.key==='horse' ? .41:.422).applyMatrix4(first.matrix);
      distance=.538*item.p.scale[1]/(2*slope);
    }else if(mode==='wheel'){
      target.set(0,.65,1.195).applyMatrix4(first.matrix);
      distance=1.54/(2*slope);
    }else{
      const right=new T.Vector3().crossVectors(lens.up,dir).normalize();
      const up=new T.Vector3().crossVectors(dir,right);
      const v=new T.Vector3(),extents=new T.Box3(),basis=new T.Matrix4().makeBasis(right,up,dir);
      const inverse=basis.clone().transpose();
      const projected=new T.Matrix4();
      let lowX=-Infinity,highX=-Infinity,lowY=-Infinity,highY=-Infinity;
      const k=1.105/slope;
      for(const {batch,matrix} of models){
        const g=batch.geometry,pos=g.attributes.position;
        projected.multiplyMatrices(inverse,matrix);
        const {start,count}=g.drawRange,end=Math.min(start+count,g.index?.count??pos.count);
        for(let j=start;j<end;j++){
          v.fromBufferAttribute(pos,g.index?g.index.getX(j):j).applyMatrix4(projected);
          extents.expandByPoint(v);
          lowX=Math.max(lowX,v.z-k*v.x);highX=Math.max(highX,v.z+k*v.x);
          lowY=Math.max(lowY,v.z-k*v.y);highY=Math.max(highY,v.z+k*v.y);
        }
      }
      // Centre the perspective silhouette, including the foreshortening
      // of the far end when looking into a long hollow piece.
      target.set((highX-lowX)/(2*k),(highY-lowY)/(2*k),(extents.min.z+extents.max.z)*.5);
      distance=Math.max(lowX+highX,lowY+highY)*.5-target.z;
      target.applyMatrix4(basis);
    }
    lens.position.copy(target).addScaledVector(dir,Math.max(distance,.08));lens.lookAt(target);
    return lens;
  }
  return {inventory,find,viewpoint,camera};
})();
if(typeof module!=='undefined')module.exports=PitStudies;
