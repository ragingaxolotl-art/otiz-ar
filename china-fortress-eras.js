'use strict';
// Both GLBs have the same ground and origins in metres. Keep only one copy of
// the terrain in the renderer and use world-space planes for the material change.
window.createFrontierEras=function(route){
  const plan=route.plan,[fx,fy]=plan.fort;
  const {mouth:[mx,my],back,eye:stoop}=plan.passage;
  const [ax,ay]=plan.towerApproach;
  const slope=(ax-mx)/(ay-my);
  const center=y=>mx+slope*(y-my);
  const smoothStep=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
  // Both viewpoints aim along the opening cut in the classroom copy.
  const passage={
    center, yaw:Math.atan(slope),
    near(x,y){return y>=-4.65&&y<=back+1.7&&Math.abs(x-center(y))<1.35;},
    inside(x,y){return y>=-2.25&&y<=back+.26&&Math.abs(x-center(y))<.55;},
    walkHeight(y){
      const duck=smoothStep((y+4.52)/2.02)*smoothStep((back+1.64-y)/1.62);
      return 1.57-(1.57-stoop)*duck;
    }
  };
  const todayStops=[
    ['1','Tower ruin',plan.towerApproach,[mx,my,2.66],'Walk through the mound','Go straight to the low opening. Your view lowers as you duck inside. The photograph shows one opening. We imagined the passage and the far exit for this walk.'],
    ['2','Opening',[center(-5.42),-5.42,1.57],[mx,my,1.29],'Inside the mound','Keep moving forward to reach daylight. The depth and second exit are imagined. In the Han view the tower is solid and doors lead to the rooms beside it.'],
    ['3','Wall layers',[32.7,10.8,1.58],[21.4,15.5,1.43],'A broken line','Look along the uneven top of the wall. Can you follow the bands of earth across a gap? Try the same view in the Han era.'],
    ['4','West wall',[54.15,-20.63,1.58],[60,-13.35,1.2],'West of the fort','These short fragments follow the line of the separate wall on the survey. Their shapes come from a study of a surviving stretch nearby.'],
    ['5','West gate',[74.3,-4,1.59],[104,-4,6.43],'Find the way inside','Walk straight through the opening and look for a second way out. Press Travel back to watch the fort change around you.'],
    ['6','Outer wall',[86,-11.25,1.59],[92,-14.75,2.19],'Look along the wall','Follow the worn edge to the corner. Look down at the ground beside the wall. What appears there as you move back in time?'],
    ['7','Courtyard',[100.25,-4.5,1.6],[104,8,4.5],'Inside the surviving walls','Find the opening in the north wall. Face it and press Travel back. In this interpretation, one of the two openings closes.'],
    ['8','North opening',[104,15.2,1.59],[104,9,2.4],'Two ways in','Try walking through this gap. We show it sealed in the earlier view. Archaeologists have offered different explanations for the opening.']
  ];
  const points=[[-2.5,2.5,7.32],[mx,my,.86],[32,15.5,2.5],[59.5,-4,2.2],[89,-4,2.3],[99,-17.8,1],[106,-4,1.5],[104,10,8.8]];
  const legend=['Tower ruin','Opening','Wall layers','West wall','West gate','Outer wall','Courtyard','North opening'];
  const layout='<g transform="translate(67 100) scale(1 -1)" pointer-events="none">'+
    '<rect x="-48" y="-93" width="204" height="194" fill="#f2e7d2" rx="16"/><ellipse cx="119" cy="70" rx="31" ry="19" fill="#ddc49a"/>'+
    plan.marshes.map(([x,y,w,h])=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="#89b5b4"/>').join('')+
    '<polyline class="trailPath" points="'+plan.trail.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#b2532a" stroke-width="2.8" stroke-linejoin="round"/>'+
    '<path stroke-width="4.5" stroke="#986a44" fill="none" stroke-dasharray="8 2" d="M-39 15.5H44 M59 -16V12"/>'+
    '<path d="M92 -7V-17H116V9H107M101 9H92V-1" fill="none" stroke="#825c3a" stroke-width="4"/></g>';
  const marks=[[-2.5,2.5],[2,-16],[32,15.5],[59,-5],[85,-4],[104,-24],[104,-4],[104,16]];
  const diagram=layout+marks.map(([x,y],i)=>'<g data-stop="'+i+'" transform="translate('+(67+x)+' '+(100-y)+')"><circle r="8" class="room" style="stroke:#fffdf7;stroke-width:1.6"/><text y="3.7">'+(i+1)+'</text></g>').join('');
  const fort={name:'Small Fangpan today',plate:'North up',map:
    '<path fill="#9f7351" d="M65 80V2H136V33H97V80ZM149 2H220V169H65V92H97V138H188V33H149Z"/>'+
    '<g data-stop="6"><rect class="room" x="97" y="33" width="91" height="105"/><text x="142" y="89">Yard</text></g>'+
    '<g data-stop="4"><rect class="room" x="65" y="80" width="32" height="12"/><text x="53" y="89">W</text></g>'+
    '<g data-stop="7"><rect class="room" x="136" y="2" width="13" height="31"/><text x="143" y="22">N</text></g>'};
  const today={name:'Frontier today',tag:'Dunhuang  /  Today',plate:'North up',diagram,stops:todayStops,
    map:['Explore the ruins','Pick a marker or tap the ground. Walk around the tower and fort as they survive today. Use Travel back to compare the same place with the reconstruction.'],
    caution:'The photograph shows one opening. The walk through the mound is imagined. The Han station uses a survey of T.XIII for comparison. For a short class walk, the tower and the fort are closer together. The surrounding landscape is illustrative.'};
  function height(x,y){
    const a=x-fx,b=y-fy;
    if(x< -39||x>146||y< -84||y>91)return;
    if(plan.marshes.some(([u,v,w,h])=>Math.hypot((x-u)/w,(y-v)/h)<1.10))return;
    // A visible breach in the surviving wall lines up with the north exit.
    const breach=x>=-.71&&x<=.3;
    if(!breach&&x>=-39&&x<=44.7&&Math.abs(y-plan.walls[0][1])<2.03||Math.abs(x-59.5)<2.05&&y> -16.7&&y<12.6)return;
    // The approach narrows gradually to leave room for the student's shoulders.
    const dx=Math.abs(x-center(y));
    if(y>=-4.65&&y<=back+1.7&&dx<.32+.52*Math.max(0,-2.25-y,y-back-.24))
      return passage.walkHeight(y);
    if(Math.hypot(x-2.85,y+2.38)<.44)return;
    if(Math.hypot(Math.max(0,Math.abs(x+2.50)-5.46),Math.max(0,Math.abs(y-2.68)-5.08))<.67)return;
    if(x>82.57&&x<91.94){
      const edge=Math.abs(b);
      if(edge>.595&&edge<1.081)return;
      if(edge<=.595)return 1.70;
    }
    if(Math.abs(a)<12.53&&Math.abs(b)<13.52){
      const yard=Math.abs(a)<6.86&&Math.abs(b)<7.86;
      const gate=a<0&&Math.abs(b)<.624||b>0&&Math.abs(a)<.624;
      if(!yard&&!gate)return;
    }
    return route.ground(x,y);
  }
  function nearest(x,y,modern){
    if(modern){
      if(x>90&&x<118&&y>=7&&y<21&&Math.abs(x-fx)<5.4)return 7;
      if(Math.abs(x-fx)<7.33&&Math.abs(y-fy)<8.65)return 6;
      if(x>82&&Math.abs(y-fy)>3)return 5;
      if(x>68)return 4;
      if(x>48)return 3;
      if(y>3&&x>9)return 2;
      return y>=-7.2&&y<=back+1.84&&Math.abs(x-center(y))<1.1?1:0;
    }
    if(x>91.8&&Math.abs(x-fx)<12.1&&Math.abs(y-fy)<13.25)return x<96.4?15:14;
    if(x>91&&y>45)return 6;
    if(y< -38&&x<25)return 7;
    if(x>78&&x<118&&y< -6.2)return 5;
    if(x>68)return 4;
    if(x>48)return 3;
    if(y>3&&x>9)return 2;
    if(x>=3.8&&x<9&&y> -6.14&&y<1.7)return x>6.3?11:8;
    if(Math.abs(x-plan.towerApproach[0])<.45&&y< -6.14&&y> -11.4)return 0;
    return y< -6&&y> -11.4&&x>1.5&&x<8?1:0;
  }
  // When a gate closes, a wall rises, or a floor disappears, use the nearest
  // ground legal in both scenes. Keep the bearing and never move a valid walker.
  function shared(p,hanHeight){
    const [x,y,z]=p;
    function both(a,b){
      const now=height(a,b),then=hanHeight(a,b);
      return now!==undefined&&Number.isFinite(then)&&Math.abs(now-then)<.4?[a,b,now]:null;
    }
    const same=both(x,y);
    if(same&&Math.abs(z-same[2])<.36)return p.slice();
    // A walk through the opening must end outside before the solid shaft rises.
    if(y>=-7.22&&y<=back+1.84&&Math.abs(x-center(y))<1.1){
      if(y>back+.2)return [x,12.62,1.57];
      return plan.passage.landing.slice();
    }
    for(let i=0;i<=115;i++){
      const r=i*.118,steps=Math.max(1,Math.ceil(r*35));
      for(let k=0;k<steps;k++){
        const a=2*Math.PI*k/steps;
        const valid=both(x+Math.cos(a)*r,y+Math.sin(a)*r);
        if(valid)return valid;
      }
    }
    return todayStops[4][2].slice();
  }
  // Fill the horizontal cut in the solid shaft in both the walk and the
  // rotating study. The slight taper follows tower_walls in dunhuang-build.py.
  function towerCap(T,model){
    let earth;
    model.traverse(m=>{
      if(!earth&&m.isMesh&&m.material?.name?.startsWith('floor')&&m.material.map)earth=m.material;
    });
    const top=new T.MeshStandardMaterial({color:earth?0xe6d9ca:0xb88353,roughness:1,
      map:earth?.map||null,normalMap:earth?.normalMap||null});
    const shape=new T.Shape();
    shape.moveTo(-.48,-.5);
    for(const [x,y] of [[.48,-.5],[.5,-.48],[.5,.48],[.48,.5],[-.48,.5],[-.5,.48],[-.5,-.48]])shape.lineTo(x,y);
    shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:.036,bevelEnabled:false});
    geo.rotateX(-Math.PI/2);
    const uv=geo.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.82,uv.getY(i)*1.82);
    const cap=new T.Mesh(geo,top);
    cap.receiveShadow=true;cap.visible=false;model.add(cap);
    return level=>{
      cap.visible=level>0&&level<plan.shaft.deck-.1;
      if(!cap.visible)return;
      cap.position.set(plan.shaft.center[0],level-.036,-plan.shaft.center[1]);
      const width=plan.shaft.span-.04-.048*Math.min(2.45,level)-.198*Math.max(0,level-2.45);
      cap.scale.set(width,1,width);
    };
  }
  function build(T,model,now){
    const fixed=new Set(['land','shore','path']);
    const frame=new T.Group(),pieces=[],materials=new Map();
    model.add(frame);
    for(const item of now.children.slice())if(!fixed.has(item.userData.layer))frame.add(item);
    const planes={},fillTower=towerCap(T,model);
    const rise=key=>planes[key]??=new T.Plane(new T.Vector3(0,-1,0),0);
    const fall=key=>planes[key]??=new T.Plane(new T.Vector3(0,1,0),0);
    function plane(layer,site){
      if(fixed.has(layer))return;
      if(layer==='access')return rise(layer);
      if(layer.startsWith('old')||layer==='debris')return fall(layer);
      if(['border','mound','stores','stakes','weather'].includes(layer))return rise(layer);
      if(site==='fort')return rise(['props','walk'].includes(layer)?'stairs':'fort');
      return rise(layer==='base'?'tower':layer==='high'?'top':layer==='roof'?'roof':'rooms');
    }
    model.traverse(node=>{
      const layer=node.userData.layer;
      if(!layer)return;
      const cut=plane(layer,node.userData.site);
      const old=layer.startsWith('old')||layer==='debris'||layer==='access';
      node.traverse(m=>{
        if(!m.isMesh)return;
        if(/rush|grass/i.test(m.material.name))m.material.side=T.DoubleSide;
        if(!cut)return;
        if(!materials.has(cut))materials.set(cut,new Map());
        const copies=materials.get(cut),src=m.material;
        if(!copies.has(src)){
          const copy=src.clone();copy.clippingPlanes=[cut];copy.clipShadows=true;
          copies.set(src,copy);
        }
        m.material=copies.get(src);
      });
      pieces.push({node,layer,cut,old,enabled:true});
    });
    const smooth=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
    function advance(t){
      const set=(k,v)=>{if(planes[k])planes[k].constant=v;};
      function rebuild(k,o,start,end,h){
        const v=-.28+(h+.28)*smooth(start,end,t);
        set(k,v);set(o,-v);
      }
      rebuild('fort','oldFort',0,.84,10.8);
      rebuild('tower','oldTower',0,.58,plan.shaft.deck+.13);
      fillTower(planes.tower.constant);
      rebuild('border','oldWall',.075,.63,4.65);
      set('access',3.24-3.5*smooth(0,.26,t));
      set('debris',.12-1.2*smooth(0,.33,t));
      set('rooms',-.22+3.4*smooth(.26,.66,t));
      // The underside of the lowest joist is at 2.22 m. Start below it
      // and leave all roof meshes hidden until the wall courses are complete.
      set('roof',2.14+1.06*smooth(.66,.83,t));
      set('top',2.4+9.25*smooth(.68,.92,t));
      set('stairs',-.16+10.82*smooth(.27,.86,t));
      set('mound',3.46+1.46*smooth(.23,.66,t));
      set('stores',-.36+2.7*smooth(.53,.81,t));
      set('stakes',-.19+1.85*smooth(.53,.85,t));
      set('weather',9.38+5.84*smooth(.86,1,t));
      if(t===0||t===1)for(const p of Object.values(planes))p.constant=40;
      for(const piece of pieces){
        const {node,enabled,old,cut}=piece;
        node.visible=enabled&&(piece.layer!=='oldVisitor'||t===0)&&(!cut||(old?t<1:t>0))&&(piece.layer!=='roof'||t>.66);
      }
    }
    return {pieces,advance};
  }
  return {today,points,legend,fort,passage,height,nearest,shared,build,towerCap};
};
