'use strict';
// The same metre coordinates drive the model, student plan and walking limits.
window.createFrontierRoute = function(plan,sites){
  const {fort:[fx,fy]}=plan;
  const ring=(x,y,[x0,x1,y0,y1])=>Math.hypot(Math.max(0,x0-x,x-x1),Math.max(0,y0-y,y-y1));
  const gap=(n,[a,b])=>n>a+.33&&n<b-.33;
  const passage=(x,y)=>Math.abs(x)<=plan.passageWidth*.5&&y>=-7.12&&y<=6.6;
  const oval=(x,y,[a,b,w,h])=>Math.hypot((x-a)/w,(y-b)/h);
  const ramp=v=>{v=Math.max(0,Math.min(v,1));return v*v*(3-2*v)};
  const ground=(x,y)=>1.57+3.85*(1-ramp((oval(x,y,plan.hill)-.39)/.68));
  const distance=(x,y,[a,b,c,d])=>{
    const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)));
    return Math.hypot(x-a-t*u,y-b-t*v);
  };
  function blocked(x,y,stakes){
    if(x< -39||x>146||y< -84||y>91)return true;
    if(plan.walls.some(w=>distance(x,y,w)<1.975))return true;
    if(plan.marshes.some(m=>oval(x,y,m)<1.1))return true;
    if(Math.hypot(x-plan.well[0],y-plan.well[1])<1.35)return true;
    if(plan.stacks.some(([a,b])=>Math.abs(x-a)<1.72&&Math.abs(y-b)<1.39))return true;
    if(stakes){
      const strip=d=>d>plan.rows[0]-.34&&d<plan.rows[3]+.77;
      const through=Math.abs(x)<plan.passageGap-.39&&(y<plan.stationBox[2]||y>plan.stationBox[3]);
      if(strip(ring(x,y,plan.stationBox))&&!through&&!(y< -5.96&&gap(x,plan.stationGap)))return true;
      if(strip(ring(x-fx,y-fy,plan.fortBox))&&!(x<fx-12&&gap(y-fy,plan.fortGap)))return true;
    }
    return false;
  }
  function height(x,y,z,stakes,props,local){
    const fort=x>fx-26,xx=fort?x-fx:x,yy=fort?y-fy:y;
    if(blocked(x,y,stakes))return;
    if(z<2.4&&passage(x,y))return 1.635;
    const h=local(xx,yy,fort);
    if(h!==undefined)return h;
    if(z>2.1&&oval(x,y,plan.hill)>1.11)return;
    if(fort){
      if(ring(xx,yy,plan.fortBox)<.28)return;
    }else{
      if(ring(x,y,[-3.55,9.12,-5.96,2.15])<.24||ring(x,y,[-3.55,3.55,-3.54,3.55])<.24)return;
      if(props&&x>9.05&&x<10.05&&y> -1.01&&y<1.33)return;
      if(props&&y> -7.47&&y< -5.9&&((x>1.53&&x<3.25)||(x> -3.51&&x< -1.36)))return;
      if(y> -6.7&&y< -5.83&&((x>3.03&&x<4.27)||(x>7.53&&x<9.03)))return;
    }
    return ground(x,y);
  }
  const stops=[
    ['1','Station',[0,-15.7,1.58],[0,0,2.44],'Walk through the mound','Follow the pale trail straight through the central passage. It is a classroom addition. The next door to the right leads to the stair.'],
    ['2','Stakes',[3.79,-10.31,1.56],[1.15,-8.31,.71],'Four angled rows','Look along the points. The class picture shows gaps between the stakes. The four rows come from Jiaqu. Their lean and the openings here are estimates.'],
    ['3','Long wall',[32.7,6.3,1.58],[21.4,11,1.49],'Earth over reeds','Look for narrow bands of reeds between thicker layers of earth. Turn south to find the thin patrol track parallel to this wall.'],
    ['4','West wall',[54.15,-20.63,1.58],[60,-13.35,1.7],'A separate wall','The survey places this short stretch west of Small Fangpan. Follow the road around its southern end, then turn left toward the gate.'],
    ['5','Fort gate',[82,-4,1.58],[104,-4,3.4],'Into Small Fangpan','Look east through the opening between the rows. The west gate leads into the courtyard. Look for the stair along the far wall.'],
    ['6','Fort stakes',[87.18,-6.35,1.56],[90,-10.3,.59],'Outside the enclosure','Follow these posts around the corner. Which direction do the points lean? The placement is a comparison with the defenses at Jiaqu.'],
    ['7','Well',[106,74,5.42],[106,79,4.25],'Water on the mound','The survey marks a well on higher ground north of the fort. Look east for the exposed floor of a shrine. Its walls are unknown.'],
    ['8','Reed stacks',[5.24,-61.5,1.58],[0,-64,.83],'Bundles on the plain','Six groups of reeds appear south of the station on Plate 38. Compare them with the layers visible in the long wall.']
  ];
  const roomStart=stops.length;
  stops.push(...sites.station.stops);
  const fortStart=stops.length;
  const offset=p=>[p[0]+fx,p[1]+fy,p[2]];
  for(const [i,name,p,t,h,d] of sites.fort.stops)stops.push([i,name,offset(p),offset(t),h,d]);
  const pins=[[0,0,11.6],[2,-9.5,.8],[33,11,3.4],[59.5,-3,3.3],[104,-4,10.1],[98,-20,1],[106,79,4.5],[14,-48,1.6]];
  const legend=['Watch station','Angled stakes','Long wall','West wall','Small Fangpan','Fort stakes','Well','Reed stacks'];
  const pts=points=>points.map(([x,y])=>x+','+y).join(' ');
  const svg=`<g transform="translate(67 100) scale(1 -1)" pointer-events="none">
      <rect x="-48" y="-93" width="204" height="194" fill="#f2e7d2" rx="16"/>
      <ellipse cx="119" cy="70" rx="31" ry="19" fill="#ddc49a"/>
      ${plan.marshes.map(([x,y,w,h])=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="#89b5b4"/>').join('')}
      ${['north','patrol','south'].map(k=>'<polyline points="'+pts(plan[k])+'" fill="none" stroke="#967349" stroke-width="1.6" stroke-dasharray="2 2"/>').join('')}
      <polyline class="trailPath" points="${pts(plan.trail)}" fill="none" stroke="#b2532a" stroke-width="3" stroke-linejoin="round"/>
      ${plan.walls.map(([a,b,c,d])=>'<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke-width="4.4" stroke="#805338"/>').join('')}
      <path d="M-3.5 3.55H3.55V2.2H9V-6H-3.5Z" fill="#2f4e40"/><path d="M0 -16V8" stroke="#e8be87" stroke-width="2.3"/>
      <path d="M92 -6V-17H116V9H92V-2" fill="none" stroke="#506754" stroke-width="4"/>
      <g class="fenceMarks" fill="none" stroke="#966031" stroke-width="2" stroke-dasharray="1 1.5"><path d="M3 -8H-6V6H11V-8H8M90 -6V-19H118V11H90V-2"/></g>
      ${plan.stacks.map(([x,y])=>'<rect x="'+(x-2)+'" y="'+(y-1.6)+'" width="4" height="3" fill="#916336"/>').join('')}
    </g>`+[[0,0],[4,-18],[31,11],[59,-5],[104,0],[101,-23],[106,79],[8,-59]].map(([x,y],j)=>
    '<g data-stop="'+j+'" transform="translate('+(67+x)+' '+(100-y)+')"><circle class="room" r="8" style="stroke:#fffdf7;stroke-width:1.6"/><text y="3.7">'+(j+1)+'</text></g>').join('');
  const spec={name:'Frontier map',tag:'Han China  /  Walking route',plate:'North up',diagram:svg,stops,
    map:['From tower to fort','Select a marker or tap open ground to start walking. Follow the path around the west wall and into the fort.'],
    caution:'The sites are shown closer together for this walk. The angled stakes are a classroom comparison with Jiaqu.'};
  return {spec,pins,legend,roomStart,fortStart,ground,blocked,height,passage,plan};
};
