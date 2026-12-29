// Metres. The origin, orientation and passage centres follow scripts/pit-2-layout.cjs.
// +X east, +Z south. Excavation floor 0, modern visitor gallery 5.
'use strict';
const PitTwo = (() => {
  const hall = [-9,-9,142,116];
  // The September circulation drawing is schematic. Register its changes of
  // direction to the eleven existing approach cuts, keeping the pit datum.
  // Each vertex starts a wall. Local +u runs clockwise and +v faces the aisle.
  const outline=[
    ['north',29,-9],['northReturn',85,-9],['archers',85,-1.6],
    ['corner',127,-1.6],['east',127,6],['eastWall',133,6],
    ['southReturn',133,54],['eastGate',95,54],['southStep',95,96],
    ['southEnd',81,96],['south',81,105],['westGate',-2,105],
    ['westStep',-2,61],['west',-8,61],['northwest',-8,12],
    ['stair',14,12],['westReturn',14,-1.6],['northStep',29,-1.6]
  ];
  const walls=outline.map(([name,x,z],i)=>{
    const [,a,b]=outline[(i+1)%outline.length],dx=Math.sign(a-x),dz=Math.sign(b-z);
    return {name,x,z,dx,dz,length:Math.abs(a-x)+Math.abs(b-z),turn:Math.atan2(-dz,dx),
      at:(u,v=0)=>[x+dx*u-dz*v,z+dz*u+dx*v]};
  });
  const wallByName=Object.fromEntries(walls.map(w=>[w.name,w]));
  // Aisle side of the two vestibules. Door centres line up across the pit.
  const portals=[{wall:'westGate',u:32,kind:'title'},{wall:'eastGate',u:19,kind:'landscape'}];
  // Wider views for comparing the museum photographs to adjacent displays.
  // The final value identifies the subject to select in the exhibit reader.
  const galleryViews=[
    ['west','西厅 / West doors',5.12,81.49,-.403,.276,25],
    ['north','北廊 / North cases',68.29,1.23,-1.95,-.035,26],
    ['archers','弓弩手 / Archers',105.67,6.38,1.016,-.038,24],
    ['east','东厅 / East screen',77.5,73.82,1.435,.06,29],
    ['mirror','车马 / Chariots',80.25,89.28,2.03,-.04,30],
    ['colour','彩绘 / Colour',12.21,89.38,-2.434,-.015,9]
  ].map(([key,title,x,z,yaw,pitch,topic])=>({key,title,topic,point:[title,x,z,yaw,pitch,true]}));
  const entry=galleryViews[0].point;
  const cuts = [[26,7,86,20],[7,27,105,19],[14,46,60,52]];
  const ramps = [[20,13,6,4,'W'],[0,33,7,6,'W'],[4,50,10,5,'W'],[2.5,65,11.5,5,'W'],[4,82,10,5,'W'],
    [44,1,5,6,'N'],[69,0,5,7,'N'],[112,15,12,7,'E'],[112,30,12,7,'E'],[74,56,14,7,'E'],[74,80,14,7,'E']];
  const banks = [
    [78,8,1,13,3.9],[78,24,1,18,3.9],
    [26,27,25,.95,3.6],[54,27,22,.95,3.6],
    [15,45,39,2,4.1],[57,45,15,2,4.1]
  ];
  for(let i=0;i<5;i++) banks.push([82.9,14.3+6*i,23.2,1.4,2.2]);
  for(let i=1;i<8;i++) banks.push([16,47.5+i*6.0625-.53,55.5,1.06,2.35]);
  for(let i=1;i<3;i++) banks.push([9.5,27.6+i*5.5,68.5,.8,2.26],[29,10.61+i*5.33,49,.79,2.3]);

  const points = [
    ['Gallery',112.78,10.6,-2.19,-.46,true],['Kneeling ranks',106.84,30,-1.58,-.32],
    ['Cavalry',62.51,19,-1.57,-.17],['Standing archers',110.98,19.7,-1.08,-.16],
    ['Infantry',12.39,30.75,-1.57,-.19],['South ramp',85,83,-1.64,-.29],
    ['South gallery',74.74,68.05,-1.22,-.39,true],['Chariot teams',72.45,86.9,-1.57,-.17],
    ['Chariot crew',40.31,75.19,-1.39,-.143],['Middle officer',16.27,41.75,-1.34,-.17]
  ];
  const inside = (x,z,[l,t,w,d],pad=0) => x>=l-pad && x<=l+w+pad && z>=t-pad && z<=t+d+pad;
  function slope(x,z,[l,t,w,d,side]){
    return 5*(side==='W'?(l+w-x)/w:side==='E'?(x-l)/w:(t+d-z)/d);
  }
  function ground(x,z){
    if(cuts.some(rect=>inside(x,z,rect))) return 0;
    const ramp=ramps.find(rect=>inside(x,z,rect));
    return ramp?slope(x,z,ramp):5;
  }

  // Subdivide the gallery around the union of trenches and entrances.
  // Merge straight sections so rails and vertical cuts have continuous faces.
  const holes=cuts.concat(ramps);
  const axis=i=>Array.from(new Set([hall,...holes].flatMap(r=>[r[i],r[i]+r[i+2]]))).sort((a,b)=>a-b);
  const xs=axis(0), zs=axis(1), deck=[], edges=[];
  const empty=(x,z)=>holes.some(r=>inside(x,z,r));
  function edge(x,z,dx,dz,nx,nz){
    const prev=edges.find(e=>e.x+e.dx===x && e.z+e.dz===z && e.nx===nx && e.nz===nz);
    if(prev){prev.dx+=dx; prev.dz+=dz;}
    else edges.push({x,z,dx,dz,nx,nz});
  }
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const x=xs[i-1],z=zs[j-1],w=xs[i]-x,d=zs[j]-z;
    if(empty(x+w/2,z+d/2))continue;
    deck.push([x,z,w,d]);
    for(const s of [-1,1]){
      const u=s<0?x:x+w,v=s<0?z:z+d;
      if(empty(u+.01*s,z+d/2))edge(u,z,0,d,s,0);
      if(empty(x+w/2,v+.01*s))edge(x,v,w,0,0,s);
    }
  }
  for(const e of edges){
    const x=e.x+e.dx/2+.01*e.nx,z=e.z+e.dz/2+.01*e.nz;
    e.gate=ground(x,z)>4.98;
  }
  const props=[[74.4,50.8,.68,1.28],[12.1,59,.6,1.35],[66,99.2,1.3,.6],[84,5.2,1.4,.7],
    [113.1,26,.7,1.3],[5,30,.7,1.3],[30,5,.95,.6]];
  // The two landing vitrines face their doors. Across the north aisle the
  // warrior and rider share a sightline, then the two archers turn the corner.
  // Local axes are the width of the plinth and the direction of the label.
  const displays=[
    [96,4.72,2,1.64,1.64,1], [109.5,4.72,2,1.86,1.84,-1],
    [6.55,73,-1,1.76,1.76,-1], [63.4,3.75,1,1.64,1.66,1],
    [55.1,3.75,1,2.65,3.24,1], [36.6,3.55,2,3.17,1.75,-1],
    [82.2,73,1,1.72,1.72,-1], [85,95.22,2,3.24,1.29,-1,true],
    // Class comparisons, 32–36. Keep the three inner cases between the
    // eastern ramps and leave both the screen sightlines and the rail free.
    [116.6,43.2,1,3.36,2.68,1], [116.6,24.9,1,2.55,1.62,1],
    [116.6,10.6,1,3.65,1.76,-1], [126.46,10.1,0,2.16,1.44,1],
    [126.46,43.2,2,3.69,2.07,-1]
  ].map(([x,z,quarter,w,d,side,mirror=false])=>{
    const turn=quarter*Math.PI/2,sin=Math.round(Math.sin(turn)),cos=Math.round(Math.cos(turn));
    const at=(u,v)=>[x+u*cos+v*sin,z-u*sin+v*cos];
    const rect=(u,v,a,b)=>{
      const [px,pz]=at(u,v),width=sin?b:a,depth=sin?a:b;
      return [px-width/2,pz-depth/2,width,depth];
    };
    const labelU=side*(w/2+.185),labelV=d/2-.08;
    return {x,z,w,d,turn,at,mirror,labelU,labelV,box:rect(0,0,w,d),label:rect(labelU,labelV,.32,.28)};
  });
  const cases=displays.map(c=>c.box);
  const obstacles=props.concat(cases,displays.map(c=>c.label));
  function caseView(i,aspect){
    const {w,d,turn,at,mirror}=displays[i];
    const distance=Math.min(i<2?5.1:6.6,d/2+Math.max(mirror?3.45:i>=8&&i<=10?2.94:2.82,(w+.43)*.67/Math.max(aspect,.32)));
    const drop=[.52,.24,.24,.24,.24,.24,.24,.52,.89,.59,.59,.89,1.01][i];
    return ['case',...at(0,distance),-turn,Math.atan2(-drop,distance),true,(w+.6)/distance];
  }
  function panelView({x,z,y,turn,w},aspect){
    const distance=Math.max(3.35,Math.min(4.62,w*.82/aspect));
    return ['panel',x+Math.sin(turn)*distance,z+Math.cos(turn)*distance,
      -turn,Math.atan2(y-6.64,distance),true,w/distance];
  }
  function inGallery(x,z){
    let inside=false;
    for(const w of walls){
      const a=x-w.x,b=z-w.z,u=a*w.dx+b*w.dz,v=b*w.dx-a*w.dz;
      if(Math.abs(v)<.96&&u>-.96&&u<w.length+.96)return false;
      if(w.dz&&x<w.x&&(z<w.z)!==(z<w.z+w.dz*w.length))inside=!inside;
    }
    return inside;
  }
  const probes=Array.from({length:12},(_,i)=>[.34*Math.cos(i*Math.PI/6),.34*Math.sin(i*Math.PI/6)]);
  function valid(x,z,museum){
    if(!inGallery(x,z)||obstacles.some(r=>inside(x,z,r,.38))) return false;
    if(museum) return !holes.some(r=>inside(x,z,r,.37));
    if(edges.some(e=>!e.gate && inside(x,z,[e.x,e.z,e.dx,e.dz],.355)))return false;
    if(banks.some(r=>inside(x,z,r,.36)))return false;
    const y=ground(x,z);
    return probes.every(([u,v])=>Math.abs(ground(x+u,z+v)-y)<.32);
  }
  function step(player,dx,dz,clear=()=>true,walkable=valid){
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));
    for(let i=0;i<n;i++){
      if(walkable(player.x+dx/n,player.z,player.museum)&&clear(player.x+dx/n,player.z)) player.x+=dx/n;
      if(walkable(player.x,player.z+dz/n,player.museum)&&clear(player.x,player.z+dz/n)) player.z+=dz/n;
    }
  }
  // Airborne feet are measured from the pit datum, so the jump follows a
  // continuous arc across a ramp. Horizontal collision stays active throughout.
  function takeOff(player){
    if(player.flight)return false;
    player.flight={feet:ground(player.x,player.z),velocity:4.2};
    return true;
  }
  function advanceJump(player,dt){
    const f=player.flight;
    if(!f||dt<=0)return;
    const gravity=9.81;
    f.feet+=dt*(f.velocity-.5*gravity*dt);
    f.velocity-=gravity*dt;
    if(f.feet<=ground(player.x,player.z))player.flight=null;
  }
  function eyeY(player){
    return 1.64+(player.flight?.feet??ground(player.x,player.z));
  }
  return {cuts,ramps,banks,hall,deck,edges,props,cases,points,ground,valid,step,slope,takeOff,advanceJump,eyeY,
    walls,wallByName,portals,entry,galleryViews,displays,caseView,panelView};
})();
if(typeof module!=='undefined')module.exports=PitTwo;
