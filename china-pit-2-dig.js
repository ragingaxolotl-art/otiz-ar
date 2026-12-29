'use strict';
// The cross-shaped retained sections, historic dig surfaces and photographed
// objects occupy a separate time layer. Coordinates are scenic estimates in m.
// A shot specifies camera XYZ, target XYZ and vertical field of view at the primary photo aspect ratio.
const PitDig=(()=>{
  const sites=[
    ['破损的陶马','Broken horses','pit1 qin-19 aug20 aug21',
      [75.09,3.46,40.34,74.63,.35,37.65,28],
      '前马侧面有破洞。顺着断腿向后看，能找到第二匹马的残片吗？',
      'Trace the hole in the nearer flank and the two leg stumps. The second body and long broken legs lie against the wall.'],
    ['隔梁旁的遗迹','Along the dividing wall','qin-19 aug20 aug21 pit1',
      [73.41,10.14,45.83,75.6,2.88,36.30,48],
      '左侧是碎裂的武士俑，中间是陶马，右侧有深色的棚木印痕。对照近照找出同一匹马。',
      'Use the split timber stains and the wall brace to locate the horses between two concentrations of broken figures.'],
    ['散落的甲片','Scattered armour','aug21 todd164 qin-19',
      [77.72,7.43,42.36,71.11,2.16,36.66,47],
      '靠墙的铠甲和分开的双腿是定位线索。标有小纸签的近照用于比较残片。',
      'Look for the plated torso beside the wall and the pair of shins below it. The tagged close-up is a comparison from another year.'],
    ['砖地上的陶俑','Figures on the paving','aug20 qin-19 todd79',
      [75.72,9.84,45.55,77.19,2.78,37.09,44],
      '沿着残存的铺地砖，比较靠近棚木的碎片和横卧的下半身。',
      'Follow the brick joints from the shattered group beside the roof to the lower body lying across the paving.'],
    ['过洞与残俑','The exposed passage','pit12 aug16 aug18',
      [77.55,6.57,7.31,77.58,1.11,19.43,41],
      '顺着青砖地面看向远处的黑色印痕。蓝色遮盖物旁有断裂的陶俑。',
      'Follow the brick strip past the blue cover to the dark collapse at the far end. Look for broken figures along its centre.'],
    ['棚木下的探口','Two openings in the roof','pit7 aug8 aug21',
      [62.73,6.93,33.46,62.64,1.28,23.52,37],
      '两个探口之间留着一条窄梁。近处有断裂的俑身，远处可见露出的头部。',
      'A narrow rib separates two openings. Compare the broken sections at the front with the rounded form visible in the rear cut.'],
    ['遮布旁的断肢','Beside the protective sheet','aug7 aug5 pit5',
      [26.91,5.28,27.14,30.36,1.25,29.57,49],
      '白色遮布旁可以看到断裂的陶腿和中空的断面。上方的土层有深色斑块。',
      'Find the broken legs and hollow ends beside the white sheet. The lip of the opening is darkened above them.'],
    ['十字隔梁','Crossing earth sections','pit5 aug5 aug4 todd58',
      [18.66,7.84,30.11,48.93,3.34,25.69,53],
      '两道高直的隔梁相交，旁边保留着起伏的棚木痕迹。注意近处成堆的散砖。',
      'Two high, straight sections cross above the sagging roof impressions. Look for loose paving bricks and steps at the near edge.'],
    ['发掘工作区','Sorting finds','qin-16 aug18',
      [91.86,5.57,25.25,98.56,3.19,23.26,31],
      '记录照片中的垫板、箱子和包裹。工作区会随发掘进度移动。',
      'Compare the rows of boards, tubs and wrapped pieces. This temporary work area is shown in a plausible position.'],
    ['保护棚与通道','Shelter and walkway','aug18 aug16 aug3',
      [111.63,7.39,31.01,86,1.08,27.91,48],
      '沿着隔梁看过去，梯子、覆盖物和保护棚是现代考古设施。',
      'Follow the long section past the ladder, protective sheets and enclosure. Which features were added by archaeologists?'],
    ['发掘入口','Access stairs','aug4 aug2 aug5',
      [18.32,7.44,42.57,14.24,4.04,32.74,57],
      '对照工作平台、扶手和楼梯。考古人员如何到达坑底？',
      'Compare the landing, handrails and stairs below the temporary shelter. How could a team reach the bottom?'],
    ['土柱与棚木','Retained earth and ridges','aug22 aug23 todd71',
      [13.73,8.21,74.17,38,.95,75.51,53],
      '土柱和一排排弯曲的印痕提供了高度线索。对照近照，观察柱痕的形状。',
      'Compare the isolated block of earth with the repeating curves beyond it. The detail view shows the shapes of post impressions.'],
    ['坡道尽头','At the foot of the ramp','aug25 aug24',
      [4.42,5.3,67.77,22.3,.72,67.77,27],
      '坡道下方两侧各保留一段土层，中间散落着碎片。',
      'The approach ends between two shoulders of earth. Compare the broken pieces in the opening with the intact ridges above.'],
    ['保护棚','Conservation enclosure','aug3 aug18',
      [78.49,7.31,15.41,60.79,3.21,12.33,54],
      '观察透明围挡、屋顶的通风设备和侧面的栈道。',
      'Look for the transparent panels, roof vents and narrow service deck beside the protected area.'],
    ['倒下的武士俑','Fallen warrior study','pit0',
      [0,1.69,1.89,.002,.398,.053,47],
      '照片能确定头部、肩甲和残腿的相对位置。原处缺乏可核对的地标，因此单独展示。',
      'The close-up fixes the shoulder, loose head and legs relative to one another. No wider landmark confirms its position in the pit.']
  ].map(([zh,en,photos,shot,cn,note],index)=>({zh,en,photos:photos.split(' '),shot,cn,note,index,isolated:photos==='pit0'}));
  // Anchors are in the same local metres as the cut faces. Only the horse
  // group can be matched across the close and wide views. The other three
  // are analogues for a visible kind of break, never new pins on the plan.
  const finds=[
    {key:'ruin',station:0,at:[74.86,-.048,37.44],size:[.544,.747,.576],turn:.156,
      walk:[74.31,39.13,.21,-.69],
      shot:[74.16,1.89,39.41,74.67,.49,37.73,38],
      cn:'近照与全景中都可看到墙边的残马，具体坐标为估计值。',
      note:'The broken horse appears in both the close-up and the wider trench views. Its coordinates are approximate.'},
    {key:'fallen',station:2,at:[71.39,-.065,37.31],size:[.97,.97,.97],turn:-1.06,
      walk:[70.57,39.08,.47,-.57],
      shot:[69.86,1.79,38.32,71.4,.365,37.34,49],
      cn:'借用第15处的倒俑表现此处散落的残甲和头部，原出土位置未定。',
      note:'The armour and head in this cluster are illustrated with the fallen figure from study 15. Its actual position is unknown.'},
    {key:'shoulder',station:3,at:[79.51,-.025,38.49],size:[.84,.84,.84],turn:.29,tilt:-1.14,roll:-.22,
      walk:[78.26,39.19,.88,-.71],
      shot:[79.94,1.24,39.84,79.44,.24,38.2,36],
      cn:'这里的残躯借用缺肩俑作示例。照片无法确定这件俑的原位。',
      note:'The damaged shoulder illustrates a broken torso beside the paving. Its own photograph gives no secure location.'},
    {key:'boots',station:6,at:[30.86,-.018,29.02],size:[.211,.211,.211],turn:-.53,tilt:-.06,roll:.07,
      walk:[31.58,29.48,-1.02,-1.08],
      shot:[30.51,1.09,29.28,30.86,.12,29.03,35],
      cn:'遮布旁可见残腿。借用展柜中的断足作比较，原出土位置未定。',
      note:'The sheet marks a group of broken legs. These feet are a comparison from the case, with no known position here.'}
  ];
  for(const f of finds){
    const s=sites[f.station];
    s.find=f;s.cn+=' '+f.cn;s.note+=' '+f.note;
  }
  // Openings occupy actual gaps in the roof mesh, with cut faces on each edge.
  // Overlapping rectangles are unioned before tessellation.
  const cuts=[
    [68.9,35.65,7.42,3.99],[78.05,37.74,6.85,7.9],[84.9,37.5,3.3,4.35],
    [68.9,39.28,3.66,3.48],[76.16,37.35,2.42,1.91],
    [76.05,7,3.17,24.8],[72.04,12.5,4.06,2.9],[72.54,18.1,3.58,2.88],
    [69.2,23.86,6.88,2.52],[79.19,13.38,14.4,2.41],[79.16,18.14,30.73,2.81],
    [79.1,27,29.84,2.56],[85.7,11.1,3.83,2.47],
    [59.54,23.97,6.28,2.83],[59.52,18.2,5.96,2.44],
    [26,28.23,6.67,3.46],[26,23.26,3.1,4.96],[20.1,27,6.2,5.56],
    [7,30.12,10.85,10.41],[14,66.24,10.9,3.1],[14,63.72,3.5,8.43],
    [14,73.8,5,5.14],[73.95,42.67,5.97,3.33],
    [89.38,30.11,19.46,1.84],[97.51,12.54,11.09,2.36]
  ];
  const baulks=[[17.62,34,94.38,1.67,4.9],[48.05,7,1.69,91,4.92]];
  function inside(x,z,rects){
    for(let i=0;i<rects.length;i++){
      const r=rects[i];
      if(x>=r[0]&&x<r[0]+r[2]&&z>=r[1]&&z<r[1]+r[3])return true;
    }
    return false;
  }
  // A simulated walking strip on the exposed paving only. These clearances
  // follow the excavated edges and rubble, not the ancient partitions.
  const aisles=[
    [69.31,38.91,6.53,.34],[69.31,38.69,1.76,.48],
    [72.63,36.91,.46,2.31],[72.53,38.64,3.44,.61],
    [75.66,38.56,2.79,.32],[76.58,37.84,1.19,.92],
    [77.14,38.24,1.37,.64],[78.4,38.31,.23,2.38],[78.11,38.67,.62,.76],
    [31.39,28.62,.31,1.34],[29.22,28.59,2.45,.16],[29.11,28.6,.26,.48]
  ];
  const walkable=(x,z)=>inside(x,z,aisles)&&inside(x,z,cuts)&&!inside(x,z,baulks);
  const charcoal=[[77.2,31.95,3.1,2.31],[76.45,36.7,2.3,1.18],[75.9,39.6,1.01,1.58],[32.5,29,2.3,2.56],[77.45,8.94,1.12,1.77]];
  const clamp=x=>Math.min(1,Math.max(0,x));
  function roof(x,z){
    const {sin,cos,abs,pow,PI}=Math;
    const t=x+.062*sin(z*.78+x*.41)+.041*sin(1.2*z+.87*x);
    const log=pow(abs(sin(t*PI/.354+.73*sin(x*1.13)+.39*sin(4.2*x))),.62);
    const trough=cos((z-9.88)*1.045+.055*sin(x*.78)+.1*sin(x*.23+z*.32));
    const f=clamp((z-53)/8);
    const south=cos((z-67.78)*1.045+.041*sin(x*.73));
    const broad=2.18-.456*(trough*(1-f)+south*f)+.085*cos(x*.75)+.065*sin(.9*z-.49*x)+.065*sin(2*x+.4*z);
    const edge=clamp((Math.abs(x-74.6)-6)*.4)+clamp((Math.abs(z-40.5)-4)*.6);
    const collar=clamp((4.4-abs(x-62.5))*.85)*clamp((6.21-abs(z-22.5))*.74);
    const horse=clamp((3.4-abs(x-75.34))*.84)*clamp((2.55-abs(z-39.43))*.73);
    const atCut=clamp((5.33-abs(x-78.9))*.78)*clamp((2.26-abs(z-36.9))*.99);
    const course=broad-.51*clamp(1-edge)-.58*collar-1.05*horse-.72*atCut+.111*log+.031*sin(4*z+2.7*x)+.027*cos(9*x-5*z)
      +.105*sin(x*.31+z*.34)+.14*cos(x*.48-z*.43);
    // The light twin crests dip towards a dark break immediately to the
    // right of the second horse. Both aligned views show the same profile.
    if(x>75.8&&x<83.7&&z>34.83&&z<38.24){
      const g=clamp((83.7-x)*.49)*clamp(3*(x-75.8))*clamp((38.24-z)*1.34);
      const row=z-.09*sin(x*1.08)-.027*sin(x*4.2);
      const crest=Math.exp(-((row-36.02)**2)*6.1)+.78*Math.exp(-((row-37.13)**2)*7.3);
      const h=.59+.061*(x-79.19)**2+.61*crest+.061*log+.12*cos(x*1.72)+.08*sin(z*7+x);
      return course+g*(h-course);
    }
    // A thicker, less corrugated remnant surrounds the isolated earth column.
    if(z>65.53&&z<70&&x>=22.7&&x<28.8){
      // The exposed ramp narrows and rises back into the ridged surface.
      const k=clamp(1-abs(z-67.81)*.56)*clamp((28.8-x)*.27);
      return course*(1-.74*k);
    }
    const broadTop=clamp((11-abs(x-23))*.19)*clamp((6.3-abs(z-75.11))*.5);
    return course+(2.04-course)*broadTop*.81;
  }
  function findRail(s,G){
    if(s.isolated)return G.points[0];
    const [x,,z,u,v,w]=s.shot;
    let best=Infinity,point=G.points[0];
    for(const e of G.edges){
      const a=Math.max(e.x,Math.min(e.x+e.dx,x))-e.nx*.93;
      const b=Math.max(e.z,Math.min(e.z+e.dz,z))-e.nz*.93;
      const distance=Math.hypot(x-a,z-b);
      if(distance>=best||!G.valid(a,b,true))continue;
      point=['Rail',a,b,Math.atan2(u-a,b-w),Math.atan2(v-6.64,Math.hypot(u-a,b-w)),true];
      best=distance;
    }
    return point;
  }
  return {sites,finds,cuts,baulks,charcoal,roof,inside,findRail,walkable};
})();
if(typeof module!=='undefined')module.exports=PitDig;

// Build only on first use. None of these batches mutates or enters the army.
function buildExcavation(T,hall,army,redraw){
  const {sin,cos,PI,abs,max,min,exp,hypot}=Math;
  const {cuts,inside,roof,baulks,charcoal}=PitDig;
  const group=hall.museum,studio=new T.Scene(),pickable=[];
  studio.background=new T.Color(0x1e1a18);
  let parent=group,seed=40806,frame=null;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  // Soil uses the actual edge mesh and a separate light term for deep cuts.
  const soil=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{sand:{value:hall.noise}},
    vertexShader:`
      attribute vec3 state;
      varying vec3 P,N,Q;
      void main(){P=position; N=normal; Q=state;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying vec3 P,N,Q;
      uniform sampler2D sand;

      void main(){
        vec3 n=normalize(N);
        if(!gl_FrontFacing)n=-n;
        vec2 q=Q.y>.5?P.xz:vec2(P.x+P.z,P.y);
        if(Q.y>2.5)q+=P.y*vec2(.71,.56);
        vec3 a=texture2D(sand,q*.11).xyz-.5;
        vec3 b=texture2D(sand,q*.57).xyz-.5;
        vec3 c=texture2D(sand,q*2.8).xyz-.5;
        float speck=b.z*.23+c.y*.25+a.z*.14+c.z*.28;
        float grit=a.x*.37+b.x*.36+c.x*.33+speck*1.14;
        float light=.54+.5*max(dot(n,normalize(vec3(-.32,.84,.43))),0.);
        float spots=.25*(1.+cos((P.x+4.)*.524))*(1.+cos((P.z+3.)*.524));
        float stain=smoothstep(.14,.83,Q.z+b.x*.29+speck);
        float relief=Q.y>.5?.97:.75;
        if(Q.y>.5){
          float t=P.x+.062*sin(P.z*.78+P.x*.41)+.041*sin(1.2*P.z+.87*P.x);
          float groove=abs(sin(t*8.8745+.73*sin(P.x*1.13)+.39*sin(4.2*P.x)));
          relief*=1.-.25*max(0.,2.-Q.y)*(1.-smoothstep(0.,.48,groove))*(1.-smoothstep(3.12,3.8,P.y));
          if(P.y<3.45)grit-=.10*smoothstep(.1,.32,a.x+.8*b.x);
        }
        if(Q.y<.5){
          float line=texture2D(sand,vec2(q.x*.13,q.y*.78+a.x*.047)).x-.5;
          grit+=line*.4;
          float splits=abs(fract(q.x*.67+.05*a.x+.03*b.x+.025*sin(6.*q.y)+.01*c.x)-.5);
          grit-=.57*(1.-smoothstep(.001,.009+fwidth(q.x),splits))*smoothstep(-.19,.24,b.x);
        }else{
          float splits=abs(fract(q.y*.64+.17*a.x+.04*b.x+.02*c.x)-.5);
          grit-=.39*(1.-smoothstep(.0005,.007+fwidth(q.y)*.5,splits))*smoothstep(-.05,.21,a.x+b.x);
        }
        vec3 clay=mix(vec3(.696,.59,.475),vec3(.845,.749,.649),.39+.54*a.x);
        clay=mix(clay,vec3(.245,.214,.204),stain);
        vec3 col=clay*Q.x*light*(.83+.24*spots)*relief*max(.32,1.+grit);
        vec3 v=cameraPosition-P;
        gl_FragColor=vec4(mix(col,vec3(.311,.274,.254),1.-exp(-dot(v,v)*.000046)),1.);
      }`});
  const pos=[],state=[],idx=[];
  function vertex(x,y,z,shade,top,stain=0){
    state.push(shade,top,stain);pos.push(x,y,z);return pos.length/3-1;
  }
  const quad=(a,b,c,d)=>idx.push(a,b,c,c,d,a);
  function burn(x,z){
    let s=0;
    for(const [a,b,w,d] of charcoal){
      const k=((x-a)/w)**2+((z-b)/d)**2;
      if(k<1.65)s=max(s,1.02-k*.68);
    }
    if(x>75.92&&x<82.59&&z>35.67&&z<37.91){
      s*=.16;
      s+=.98*exp(-((x-79.63)**2*.98+(z-37.18)**2*6.6))+.9*exp(-((x-81.07)**2*1.6+(z-36.17)**2*4.61));
    }
    return s;
  }
  function edges(x,z,w,d){
    return [[x,z,w,0],[x+w,z,0,d],[x+w,z+d,-w,0],[x,z+d,0,-d]];
  }
  function face(x,z,X,Z,top1,top2,layers,shade,stain,deep){
    let i;
    for(let j=0;j<=layers;j++){
      const t=j/layers;
      for(const end of [0,1]){
        const a=end?X:x,b=end?Z:z,h=(end?top2:top1)*(1-t);
        // The same point on adjacent panels must get the same displacement.
        const r=sin(3*a+b*7+1.2*h)*.04+.035*sin(8*h+.74*a-1.6*b);
        const bulge=deep?(.038*sin(h*3.5)+r)*sin(PI*t):(.08*sin(PI*t*2)-r*1.65-.05)*min(1,t*11);
        i=vertex(a+bulge*.68,h,b+bulge*sin(3*b+a*1.4),shade*(.52+.48*Math.min(h*.94,1))*(.84+.14*cos(t*6)),0,stain*(1-t));
      }
      if(j)quad(i-3,i-2,i,i-1);
    }
  }
  // Clip the sample grid to every photographed opening before stitching its
  // four edges. Irregular relief is preserved right up to the cut.
  for(const [x,z,w,d] of PitTwo.cuts){
    function axis(start,length,step,i){
      const marks=new Set([start,start+length]);
      for(const r of cuts)for(const m of [r[i],r[i]+r[i+2]])if(m>start&&m<start+length)marks.add(m);
      const out=[start],s=[...marks].sort((a,b)=>a-b);
      for(let k=1;k<s.length;k++){
        const n=Math.ceil((s[k]-s[k-1])/step);
        for(let j=1;j<=n;j++)out.push(s[k-1]+(s[k]-s[k-1])*j/n);
      }
      return out;
    }
    const xs=axis(x,w,.08,0),zs=axis(z,d,.225,1);
    const open=(u,v)=>inside(u,v,cuts)||!inside(u,v,PitTwo.cuts);
    const ids=new Int32Array(xs.length*zs.length).fill(-1);
    function at(i,j){
      const k=j*xs.length+i;
      if(ids[k]<0){
        const a=xs[i],b=zs[j],y=roof(a,b);
        const rim=open(a-.15,b)||open(a+.15,b)||open(a,b-.12)||open(a,b+.12);
        const dist=min(abs(a-48.9),abs(b-34.83));
        const ao=(.94+.14*(y-2.26))*(rim?.90:1)*(.69+.31*min(1,max(0,dist-.82)));
        ids[k]=vertex(a+(rim?(rand()-.5)*.044:0),y+(rand()-.5)*(rim?.114:.046),
          b+(rim?(rand()-.5)*.078:0),ao,1,burn(a,b));
      }
      return ids[k];
    }
    function wall(a,b){
      const [u,y,v]=pos.slice(3*a,3*a+3),[p,h,q]=pos.slice(3*b,3*b+3);
      face(u,v,p,q,y,h,9,.85,burn(u,v),false);
    }
    for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
      const l=xs[i-1],r=xs[i],top=zs[j-1],bottom=zs[j],u=(l+r)/2,v=(top+bottom)/2;
      if(open(u,v))continue;
      const a=at(i-1,j-1),b=at(i,j-1),c=at(i,j),e=at(i-1,j);
      quad(a,e,c,b);
      if(open(l-.0001,v))wall(e,a);
      if(open(r+.0001,v))wall(b,c);
      if(open(u,top-.0001))wall(a,b);
      if(open(u,bottom+.0001))wall(c,e);
    }
  }
  function block(x,z,w,d,h){
    const a=vertex(x,h,z,1,2);
    vertex(x+w,h,z,1,2);vertex(x+w,h,z+d,1,2);vertex(x,h,z+d,1,2);
    quad(a,a+3,a+2,a+1);
    for(const [l,b,dx,dz] of edges(x,z,w,d)){
      const n=Math.ceil(hypot(dx,dz)*4);
      for(let i=0;i<n;i++){
        face(l+dx*i/n,b+dz*i/n,l+dx*(i+1)/n,b+dz*(i+1)/n,h,h,14,1.04,0,true);
      }
    }
  }
  for(const r of baulks)block(...r);
  for(const r of [[26.12,26,2.13,2.05,.85],[26.81,26,1.39,2.04,1.65],
    [20.4,27,5.72,1.24,2.52],[20.42,28.24,4.9,1.2,1.05],[31.8,27,1.65,1.3,2.41],
    [75.95,35.68,.53,1.45,1.54],
    [7.03,30.98,6.77,6.41,3.09],[27.9,23.33,1.21,4.87,2.64],[23.78,27.13,8.39,.917,2.48],
    [14.01,64.16,2.12,2.28,1.97],[14.01,69.19,2.12,2.63,1.97],
    [18,73.9,1.55,1.94,3.67],[23.5,71.51,1.46,1.79,4.11],[41.6,67.11,1.7,2.06,4.02],
    [58.5,72.12,1.22,2,3.85],[93.1,26.87,1.45,2.35,2.96]])block(...r);
  // Retained earth just behind the horses, the scorched end of the
  // sheet-covered cut and the sloping debris at the end of the ramp. Each
  // apron is a continuous sampled surface with a broken, undercut lip.
  function apron(x,z,w,d,height,alongX,scorch){
    const cols=Math.ceil(w*25),rows=Math.ceil(abs(d)*29),stride=cols+1;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=i/cols,b=j/rows;
      const u=alongX?a:b,v=alongX?b:a;
      const r=1-v,lip=1-(1-v)**7;
      const edge=min(1,u*11,(1-u)*11);
      const y=height*lip*(.79+.21*edge)*(.89+.066*cos(13*u)+.03*sin(44*u));
      const grit=.034*sin(91*a+3*cos(13*b))+.032*sin(37*b+41*a)+.048*(rand()-.5);
      const push=(.094*cos(y*8)+.047*sin(u*47)+grit)*sin(PI*v);
      const h=y+grit*min(1,5*v)-.033*r;
      const X=x+w*a+(alongX?0:push),Z=z+d*b+(alongX?push:0);
      const k=vertex(X,h,Z,.78+.35*lip,3,scorch*(.38+.47*u+.24*cos(14*u)));
      if(i&&j)quad(k-stride-1,k-1,k,k-stride);
    }
    const start=pos.length/3-stride*(rows+1);
    function close(i,j){
      const [x,y,z]=pos.slice(i*3,i*3+3),[X,Y,Z]=pos.slice(j*3,j*3+3);
      face(x,z,X,Z,y,Y,8,1,scorch,true);
    }
    for(let j=1;j<=rows;j++){
      const k=start+j*stride;
      close(k,k-stride);close(k-stride+cols,k+cols);
    }
    const end=start+rows*stride;
    for(let i=1;i<=cols;i++){
      close(start+i-1,start+i);close(end+i,end+i-1);
    }
  }
  apron(71.65,36.66,4.69,-1.04,.99,true,.02);
  apron(31.83,28.17,1.06,3.51,1.97,false,.98);
  apron(23.12,66.36,1.96,2.87,.62,false,.08);
  const ground=new T.BufferGeometry();
  ground.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  ground.setAttribute('state',new T.Float32BufferAttribute(state,3));
  ground.setIndex(idx);ground.computeVertexNormals();
  const surface=new T.Mesh(ground,soil);group.add(surface);surface.name='Retained sections and opened roof';
  pos.length=state.length=idx.length=0;

  // Per-instance colours are supplied in display space like the static ranks.
  const clay=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{sand:{value:hall.noise}},
    vertexShader:`
      attribute float ao;
      varying vec3 P,N,C;
      void main(){
        P=(instanceMatrix*vec4(position,1.)).xyz;
        mat3 m=mat3(instanceMatrix);
        N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
        C=instanceColor*ao;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      uniform sampler2D sand;
      varying vec3 P,N,C;
      void main(){
        vec3 n=normalize(N);
        if(!gl_FrontFacing)n=-n;
        vec2 uv=P.xy+P.z*vec2(.53,.87);
        vec3 a=texture2D(sand,uv*.73).xyz-.5;
        vec3 b=texture2D(sand,uv*4.1).xyz-.5;
        vec3 c=texture2D(sand,vec2(P.z-P.y*.33,P.x+P.y)*2.24).xyz-.5;
        float grit=1.+dot(a,vec3(.16,.087,.10))+dot(b,vec3(.11,.09,.083))+dot(c,vec3(.14,.093,.117));
        float shade=.54+.14*n.y+.39*max(0.,dot(n,normalize(vec3(-.58,.8,.35))));
        vec3 view=cameraPosition-P;
        shade+=.06*max(0.,dot(normalize(view),n));
        vec3 colour=C*grit*shade*(.72+.28*smoothstep(0.,.18,P.y));
        gl_FragColor=vec4(mix(colour,vec3(.32,.29,.27),1.-exp(-dot(view,view)*.000045)),1.);
      }`
  });
  const shadow=new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:`
      varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}
    `,fragmentShader:`
      varying vec2 p;void main(){
        float d=dot(p,p);
        gl_FragColor=vec4(.087,.061,.049,.57*exp(-4.*d)+.24*exp(-12.*d));
      }`});
  const plane=new T.PlaneGeometry().rotateX(-PI/2),cube=new T.BoxGeometry();
  const clod=new T.IcosahedronGeometry(.5,0),pebble=new T.IcosahedronGeometry(.5,1);
  const cylinder=new T.CylinderGeometry(.5,.5,1,12),obj=new T.Object3D(),Y=new T.Vector3(0,1,0);
  const metal=new T.MeshLambertMaterial(),glass=new T.MeshBasicMaterial({transparent:true,opacity:.19,depthWrite:false});
  const light=new T.MeshBasicMaterial(),batches=new Map();
  const taupe=0xb3a28e,stone=0xc6b19a,deep=0x928273,char=0x52473e;
  const fallback=new Map(),ready=new Set(),objects=new Map(),counts=new Map();
  for(const f of PitDig.finds)objects.set(f.key,{id:f.key,...f,models:[]});
  objects.set('portrait',{id:'portrait',station:14,key:'fallen',models:[],
    at:[0,-.04,.01],size:[1,1,1],turn:.02,isolated:true});
  let site=null,replacement='';
  function put(geo,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,mat=clay){
    const tag=mat===shadow?'':replacement;
    const k=parent.id+'-'+geo.id+'-'+mat.id+'-'+tag;
    if(!batches.has(k)){
      if(mat===clay&&!geo.attributes.ao)geo.setAttribute('ao',new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1),1));
      batches.set(k,{parent,geo,mat,poses:[],labels:[],tag});
    }
    obj.position.set(x,y,z);obj.scale.set(w,h,d);
    if(rx?.isQuaternion)obj.quaternion.copy(rx);
    else obj.rotation.set(rx,ry,rz,'YXZ');
    obj.updateMatrix();if(frame)obj.matrix.premultiply(frame);
    const c=new T.Color(color);
    if(mat===clay)c.convertLinearToSRGB();
    const batch=batches.get(k),pose=[obj.matrix.clone(),c];
    batch.poses.push(pose);batch.labels.push(site);
    return pose;
  }
  // The larger broken pieces are individual studies. Gravel, chips and
  // surrounding site furniture still lead to the wider excavation view.
  function fragment(pose,kind){
    if(site==null||replacement)return;
    const index=1+(counts.get(site)||0);counts.set(site,index);
    const id='fragment-'+(site+1)+'-'+index;
    pose[2]=id;
    objects.set(id,{id,key:kind,station:site,models:[],fragment:true});
  }
  function box(x,y,z,w,h,d,color=stone,rx=0,ry=0,rz=0,mat=clay){
    put(cube,x,y,z,w,h,d,color,rx,ry,rz,mat);
  }
  function bar(x,y,z,u,v,t,r,color,mat=clay){
    const q=new T.Vector3(u-x,v-y,t-z),h=q.length();
    put(cylinder,(x+u)/2,(y+v)/2,(z+t)/2,r,h,r,color,new T.Quaternion().setFromUnitVectors(Y,q.normalize()),0,0,mat);
  }
  function shade(x,z,w,d,y=.012,turn=0){
    put(plane,x,y,z,w,1,d,0xffffff,0,turn,0,shadow);
  }
  function finish(){
    for(const {parent,geo,mat,poses,labels,tag} of batches.values()){
      const m=new T.InstancedMesh(geo,mat,poses.length);
      poses.forEach(([matrix,c,id],i)=>{
        m.setMatrixAt(i,matrix);if(mat!==shadow)m.setColorAt(i,c);
        const study=objects.get(id||tag);
        if(study){
          (m.userData.studies??=[])[i]=study.id;
          study.models.push({matrix,color:c,batch:m});
        }
      });
      m.computeBoundingSphere();
      if(mat!==shadow&&labels.some(n=>n!=null)){
        m.userData.stops=labels;pickable.push(m);
      }
      parent.add(m);
      if(tag){
        if(!fallback.has(tag))fallback.set(tag,[]);
        fallback.get(tag).push(m);
      }
    }
    batches.clear();
  }

  // Hollow fired clay. The inner wall, chipped rim and hole borders are
  // geometry so they still read as openings when seen from a different side.
  function shell(profile,n=24,wall=.12,jag=.035,hole=null){
    const p=[],a=[],idx=[];
    for(let k=0;k<profile.length;k++){
      const [y,r,depth=r,offset=0]=profile[k];
      for(let i=0;i<n;i++){
        const t=i*2*PI/n,edge=k===0||k===profile.length-1;
        const v=y+(edge?jag*((rand()-.5)*1.4+.43*sin(3*t+y*6)):0);
        const s=rand()*.017+.016*sin(3*t+y)+.007*sin(t*7);
        for(const inner of [0,1]){
          const b=1+s-inner*wall;
          p.push(offset+cos(t)*r*b,v,sin(t)*depth*b);a.push(inner?.31:edge?.83:.98);
        }
      }
    }
    const cell=(i,k)=>k>=0&&k<profile.length-1&&!(hole&&hole((i+n)%n,k));
    const face=(u,v,w,t)=>idx.push(u,v,w,w,t,u);
    for(let k=0;k<profile.length-1;k++)for(let i=0;i<n;i++){
      if(!cell(i,k))continue;
      const l=2*(k*n+i),r=2*(k*n+(i+1)%n),L=l+2*n,R=r+2*n;
      face(l,L,R,r);face(l+1,r+1,R+1,L+1);
      if(!cell(i,k-1))face(l,r,r+1,l+1);
      if(!cell(i,k+1))face(R,L,L+1,R+1);
      if(!cell(i-1,k))face(L,l,l+1,L+1);
      if(!cell(i+1,k))face(r,R,R+1,r+1);
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('ao',new T.Float32BufferAttribute(a,1));geo.computeVertexNormals();
    return geo;
  }
  const shin=shell([[-.5,.39],[-.39,.405],[-.15,.415],[-.1,.46],[-.02,.44],[.35,.49],[.5,.5]],19,.23,.06);
  const cuff=shell([[-.5,.46],[-.44,.47],[-.39,.41],[-.3,.43],[.18,.49],[.5,.485]],19,.17,.069);
  const neck=shell([[-.5,.48],[-.28,.55],[.11,.52],[.5,.48]],22,.21,.09);
  const skirt=shell([[-.5,.55,.36],[-.4,.545,.36],[-.34,.49,.34],[.1,.46,.34],[.5,.41,.33]],30,.105,.071);
  const stoneChip=shell([[-.5,.45,.28],[-.11,.54,.34],[.5,.39,.34]],7,.3,.13,(i,k)=>i>2);
  function limb(x,z,len,yaw,thick=.16,y=.102,tilt=0,model=shin,color=taupe){
    fragment(put(model,x,y,z,thick,len,thick,color,PI/2-tilt,yaw,0),
      model===shin?'shin':model===cuff?'cuff':model===neck?'neck':'shell');
    shade(x,z,thick*2.14,len*1.49,.013,yaw);
  }
  function chips(x,z,w,d,count,size=.18,y=0){
    shade(x,z,w*1.2,d*1.31,y+.009);
    for(let i=0;i<count;i++){
      const angle=rand()*PI*2,r=Math.sqrt(rand())*.5,a=x+w*r*cos(angle),b=z+d*r*sin(angle);
      const len=(.11+.96*rand()**1.82)*size,m=len*(.38+.56*rand());
      const color=[taupe,deep,0xb2a599,stone,0x84705b,0xcbbaa4,0xa09485][i%7],turn=rand()*PI;
      const h=m*(.23+.56*rand());
      if(i%11===0)put(stoneChip,a,y+h*.76,b,len,m,len*.56,color,PI*.46+rand()*.4,turn,rand()*.6);
      else if(i%4===0)box(a,y+h*.58,b,len,h,m,color,rand()*.53,turn,rand()*.56);
      else put(i%5===1?pebble:clod,a,y+h*.34,b,len,h,m,color,rand()*.77,turn,rand()*.38);
      if(len>size*.4)shade(a+.012,b,len*1.7,m*1.83,y+.011,turn);
    }
  }

  // The foreground horse has no neck, no saddle and a round break in the
  // flank. Use the outline from pit1, rather than tipping a riding horse over.
  function horseGroup(x,z){
    const ring=[];
    for(let j=0;j<=112;j++){
      const t=j/112;
      const radius=.354*max(.034,1-abs(2*t-1)**3.15)**.52*(1+.052*sin(t*PI*3));
      ring.push([1.53*(t-.5),radius,radius*1.14,.038*(t-.5)-.015*sin(t*PI*3)]);
    }
    const hole=(i,j)=>((i-48)/2.44)**2+((j-42)/3.82)**2<1+.16*sin(7*i+j);
    // Pull the cut boundary onto a chipped ellipse instead of leaving the
    // outline on the barrel grid. Both wall surfaces share the same rim.
    const rim=new Set();
    for(let i=43;i<54;i++)for(let j=36;j<49;j++){
      const count=+hole(i,j)+hole(i-1,j)+hole(i,j-1)+hole(i-1,j-1);
      if(count>0&&count<4)rim.add(j*100+i);
    }
    const barrel=shell(ring,100,.105,.019,hole);
    const vertices=barrel.attributes.position;
    for(const k of rim){
      const i=k%100,j=Math.floor(k/100),a=Math.atan2((i-48.5)*.022,(j-42.5)*.01366);
      const r=.053+.0035*cos(a*5)+.0021*sin(11*a);
      for(const inner of [0,1]){
        const v=2*k+inner;
        vertices.setY(v,1.53*(42.5/112-.5)+(1-inner*.084)*r*cos(a));
        vertices.setZ(v,(1-inner*.112)*(.037-r*sin(a)));
      }
    }
    barrel.computeVertexNormals();
    const colour=0xcbb091;
    put(barrel,x,.348,z,1,1,1,colour,0,0,-PI/2);
    put(pebble,x-.105,.402,z,.985,.295,.54,0x241c19);
    shade(x,z+.05,2.43,1.46);
    shade(x,z+.17,2.13,1.05);
    shade(x+.54,z-.34,.93,1.61);
    // Broken leading shoulder, hip and the underside pressed into the fill.
    put(neck,x-.472,.576,z+.175,.342,.307,.31,colour,1.04,-.11,.18);
    put(neck,x+.49,.541,z+.23,.267,.188,.24,colour,1.17,.16,-.15);
    put(neck,x-.675,.294,z+.05,.405,.235,.381,taupe,0,.13,1.22);
    put(pebble,x-.485,.638,z+.301,.342,.325,.129,0xb29b7e,1.11-PI/2);
    put(pebble,x+.488,.576,z+.327,.238,.225,.124,0xb29b7e,1.16-PI/2);
    for(const [a,b,c] of [[-.47,.625,.33],[.49,.578,.37]])for(let i=0;i<30;i++){
      const u=rand()-.5,v=rand()-.5;
      if(u*u+v*v<.17)put(clod,x+a+.211*u,b+v*.2,z+c+.031-.074*v,.062,.063,.025,0xab9177,0,0,rand());
    }
    for(const [a,b,c,w] of [[-.482,.635,.34,.152],[.49,.578,.362,.109]]){
      for(let i=0;i<21;i++){
        const t=i*PI*2/21,u=w*(.81+.17*sin(7*t))*cos(t),v=w*(.76+.11*cos(5*t))*sin(t);
        put(clod,x+a+u,b+v,z+c-.011+.016*sin(7*t)-.45*v,.057,.043,.033+.032*rand(),i%4?0xb99d7e:0xb09071,t,t*.38,t);
      }
    }
    // Two different fractures. The high shoulder retains a wedge of clay
    // above the flat stump. Loose angular pieces partly bury the underside.
    put(pebble,x-.478,.607,z+.209,.376,.356,.306,colour,1.08,-.116,.12);
    put(clod,x+.498,.57,z+.309,.219,.197,.126,0xb3977e,1.03,.422,.293);
    for(let i=0;i<107;i++){
      const a=rand()-.5,m=.032+.097*(.5+.5*cos(i*53))**2;
      put(clod,x+a*1.56,.013+.047*rand(),z+.248+.157*rand()-.25*a*a,m,m*.53,m*1.32,0xa78c76,.19,rand()*3,rand());
    }
    limb(x-.558,z+.355,.318,-.02,.19,.144,-.12,neck);
    limb(x+.341,z+.361,.276,-.33,.151,.102,.06,neck);
    // Thin dark fissures follow the actual curved shell in longitudinal and
    // transverse directions. Leave a gap at the hole itself.
    function crack(path){
      let prev;
      for(const [j,angle] of path){
        const [a,b,c,s]=ring[2*j];const t=angle-.53,p=[x+a,.348-s-b*1.041*cos(t),z+c*1.041*sin(t)];
        if(prev)bar(...prev,...p,.0046,0x705a48);prev=p;
      }
    }
    crack([[7,3.76],[12,3.87],[15,3.73],[22,3.67],[27,3.68],[36,3.6],[39,3.63],[44,3.59],[51,3.73]]);
    crack([[12,3.87],[14,3.6],[16,3.44],[17,3.19],[19,3.03],[20,2.59]]);
    crack([[33,3.65],[32,3.39],[34,3.31],[33,3.15],[34,2.7],[33,2.5],[37,2.21]]);
    // Behind it a second body split into an open barrel and detached quarters.
    const rump=shell([[-.5,.435,.37],[-.13,.51,.46],[.24,.46,.388],[.5,.19,.23]],24,.11,.09,(i,k)=>k===0&&i>=12&&i<=15);
    put(rump,x+.05,.288,z-.736,.66,.966,.77,0xc2aa90,0,-.39,-1.17);
    shade(x+.03,z-.736,1.64,1.17);
    put(neck,x+.32,.36,z-1.142,.422,.392,.428,stone,.71,.59,.61);
    put(pebble,x+.381,.459,z-1.061,.429,.441,.491,0xb19a80,.21,.21,.19);
    put(pebble,x+.55,.32,z-1.34,.623,.491,.646,taupe,.3,-.81);
    limb(x+.67,z-1.06,.74,1.06,.152,.241,.014,shin);
    limb(x+.854,z-1.34,.465,1.11,.197,.263,-.1,cuff,stone);
    limb(x+.25,z-.562,.823,1.42,.12,.154,-.068);
    limb(x+1.082,z-.295,.704,-.51,.186,.139,.042,cuff);
    limb(x+1.34,z-.575,.802,.53,.283,.201,.13,neck);
    limb(x-.359,z-1.26,.817,-1.37,.103,.108,.04);
    limb(x-.91,z+.132,.483,.59,.158);
    replacement='';
    chips(x-.39,z+.49,1.88,.37,46,.162);
    chips(x+.1,z-1.19,2.31,.88,48,.257);
    chips(x+.48,z-.97,2.57,1.31,99,.216);
    chips(x+1.37,z-.23,.82,1.55,56,.226);
    chips(x-.84,z-.06,.63,1.3,39,.158);
    for(const [a,b,yaw] of [[-.986,.388,.67],[.34,.57,1.78],[.71,-.52,.96],[1.33,.283,2.28],[-1.19,-.83,.18]]){
      put(stoneChip,x+a,.079,z+b,.33,.367,.3,stone,1.1,yaw);
    }
  }
  // Crop a copy of each master at an irregular break. Surviving faces keep
  // their original normals and baked occlusion. The rim steps inward to a
  // dark hollow instead of an infinitely thin plane.
  const parts=new Map();
  function part(source,lo,hi){
    const key=[source,lo,hi].join('/');
    if(parts.has(key))return parts.get(key);
    const src=army.sculpture(source),v=src.attributes.position,ns=src.attributes.normal;
    const p=[],n=[],a=[],f=[],edges=new Map(),ids=new Map();
    function point(i,inside=false){
      const x=v.getX(i),z=v.getZ(i),y=v.getY(i);
      const k=inside?.825:1;
      p.push((x+.028)*k,y-(lo+hi)/2,z*k);
      n.push(ns.getX(i),ns.getY(i),ns.getZ(i));a.push(inside?.18:src.attributes.ao.getX(i));return a.length-1;
    }
    function edge(i,j){
      const key=min(i,j)*65536+max(i,j);
      if(edges.has(key))edges.delete(key);else edges.set(key,[i,j]);
    }
    for(let k=0;k<src.index.count;k+=3){
      const tri=[src.index.getX(k),src.index.getX(k+1),src.index.getX(k+2)];
      const y=tri.reduce((s,j)=>s+v.getY(j),0)/3;
      const off=.009*sin(v.getX(tri[0])*100+v.getZ(tri[0])*78);
      if(y+off<lo||y+off>hi)continue;
      for(let m=0;m<3;m++){
        const i=tri[m];if(!ids.has(i))ids.set(i,point(i));
        f.push(ids.get(i));edge(i,tri[(m+1)%3]);
      }
    }
    for(const [i,j] of edges.values()){
      const l=ids.get(i),r=ids.get(j),u=point(i,true),w=point(j,true);
      f.push(l,r,u,u,r,w);
    }
    const g=new T.BufferGeometry();
    for(const [attr,data,count] of [['position',p,3],['normal',n,3],['ao',a,1]])g.setAttribute(attr,new T.Float32BufferAttribute(data,count));
    g.setIndex(f);g.computeBoundingBox();parts.set(key,g);return g;
  }
  function body(piece,x,z,turn,lean=0,roll=0,y=0,size=1.79,color=taupe){
    const [key,lo,hi]=piece;
    const geo=part(key,lo,hi);
    const q=new T.Quaternion().setFromEuler(new T.Euler(lean,turn,0,'YXZ'));
    q.multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
      new T.Vector3(0,1,0),new T.Vector3(0,0,-1),new T.Vector3(-1,0,0))));
    q.multiply(new T.Quaternion().setFromAxisAngle(Y,roll));
    const v=new T.Vector3(),verts=geo.attributes.position;
    let base=Infinity;
    for(let i=0;i<verts.count;i++)base=min(base,v.fromBufferAttribute(verts,i).applyQuaternion(q).y);
    fragment(put(geo,x,y-size*base-.014,z,size,size,size,color,q),
      lo>.75?'head':lo<.25?'lower':'torso');
    const len=(hi-lo)*size;
    shade(x,z,lo>.75?.55:.94,len*1.51+.12,y+.012,turn);
  }
  const bust=['warrior-1',.417,.806],coat=['warrior-2',.35,.801],
    lower=['warrior-1',.117,.447],hips=['warrior-3',.214,.488],
    head=['warrior-2',.784,1.02],faceOnly=['warrior-1',.79,.955],
    prone=['warrior-1',.371,.96],back=['warrior-3',.412,.78];
  function legs(x,z,yaw){
    limb(x,z,.45,yaw,.147,.094,.08);
    limb(x+.22*cos(yaw),z-.22*sin(yaw),.51,yaw+.16,.156,.095,-.11);
  }
  // Dark seams and crumbled material collect against the exposed earth.
  for(const [x,z,w,d] of cuts.slice(0,18)){
    for(const [l,b,dx,dz] of edges(x,z,w,d)){
      const length=hypot(dx,dz);
      for(let i=0;i<length;i+=.66){
        const a=l+dx*i/length,v=b+dz*i/length;
        if(inside(a+dz*.12/length,v-dx*.12/length,cuts))continue;
        shade(a,v,dx?1.96:1.18,dx?1.18:1.96);
        for(let k=0;k<7;k++){
          const r=.036+.178*rand()**2;
          put(clod,a+.49*(rand()-.5),r*.32,v+.49*(rand()-.5),r*1.54,r,r,deep,.42,PI*rand());
        }
      }
    }
  }
  site=0;replacement='ruin';horseGroup(74.65,37.78);
  site=2;
  // Stations 2–4 share this one group of horses and broken figures.
  replacement='fallen';
  body(coat,71.52,37.24,-1.06,.19,-.14);
  body(faceOnly,71.11,37.58,1.24,.28,.44,.018,1.79,stone);
  replacement='';
  body(hips,70.23,37.01,1.34,0,-1.75);
  body(back,69.63,36.81,-.68,.14,2.91);
  body(lower,71.98,38.27,-.98,0,.35);
  body(bust,70.35,38.05,1.22,.04,-1.13);
  limb(71.78,36.64,.51,1.47,.21,.138,.09,cuff);
  legs(69.48,37.78,.44);
  chips(70.41,37.12,3.21,2.83,346,.34);
  chips(72.64,37.9,1.29,.91,63,.18);
  for(let i=0;i<108;i++){
    const x=71.74+4.19*rand();
    put(clod,x,.014+.026*rand(),36.67+.08*sin(i),.133,.049+.117*rand(),.192,0xa88c71,.31,rand(),.29);
  }
  // Split wood facing, two boards each with a row of metal fixing plates.
  for(const h of [4.29,4.603]){
    box(73.05,h,35.705,4.75,.307,.076,0x5b3d2c);
    for(let i=0;i<3;i++){
      box(71.04+2.01*i,h,35.758,.112,.112,.031,0x473c31,0,0,PI/4);
      box(71.04+2.01*i,h,35.792,.045,.045,.05,0x82776b);
    }
  }
  site=3;
  for(const z of [36.03,37.09]){
    for(let i=0;i<46;i++){
      const x=76.38+i*.112,u=z+.075*sin(x*1.08),h=roof(x,u);
      if(!inside(x,u,cuts))put(pebble,x,h-.113+.035*sin(x*9),u,.491,.247,.315+rand()*.109,
        abs(x-79.86)<.88&&z>37?0x504842:0xab967f,.16*rand(),rand()*.51,rand()*.21);
    }
  }
  replacement='shoulder';
  body(bust,79.51,38.26,2.38,.04,.64);
  replacement='';
  body(lower,79.99,40.22,-1.86,.01,2.66);
  body(hips,79.21,39.55,-.82,0,-1.26);
  body(head,80.09,38.3,-.86,0,2.13);
  body(back,82.78,38.71,.42,.22,2.42);
  body(coat,83.33,39.82,.3,.17,1.68);
  body(hips,83.31,40.86,.46,.04,2.84);
  legs(82.52,40.18,.49);legs(79.65,40.98,1.77);
  for(const [x,z,a] of [[78.91,38.56,2.12],[79.84,39.4,.36],[80.74,38.3,1.37],[82.43,38.4,1.12],[83.9,39.75,-.6],[78.54,41.06,1.2]])limb(x,z,.38,a,.17,.119,0,cuff);
  chips(79.7,38.14,2.97,1.85,204,.29);
  chips(79.4,40.34,1.96,2.49,96,.253);
  chips(83.37,39.47,2.97,2.76,201,.249);
  chips(78.53,42.57,.88,2.06,77,.197);

  // North-facing brick joints remain visible between scattered groups.
  site=4;
  for(const [piece,x,z,turn,roll] of [
    [lower,77.14,10.74,-.64,2.4],[coat,77.65,11.61,.85,.56],[hips,77.85,12.46,.45,1.57],
    [bust,77.49,13.56,2.56,2.94],[head,77.89,13.86,1.26,-.77],[lower,77.12,14.75,.86,.28],
    [hips,77.56,15.87,.16,1.92],[bust,77.84,17.03,1.71,.32],[back,77.98,18.13,.18,2.86],
    [hips,77.97,18.81,-.43,1.85],[lower,77.68,20.23,.04,.58],
    [bust,77.54,22.06,1.34,1.14],[lower,77.02,22.73,-.13,2.82],[coat,77.62,24.2,-1.41,1.58],
    [back,77.98,25.41,1.47,.14],[hips,77.57,26.43,-.17,2.03],[lower,77.46,28.18,.66,-1.12],
    [bust,77.75,29.29,-1.79,2.92],[head,77.76,30.16,-.65,-.59]]){
    body(piece,x,z,turn,.09,roll);
  }
  for(const [x,z] of [[77.52,11.8],[77.25,13.4],[77.65,16.3],[77.81,18.52],[77.2,22.4],[77.68,25.44],[77.61,29.68]]){
    chips(x,z,1.5,2.87,93,.225);
  }
  limb(78.07,15.76,.386,.87,.142);limb(77.67,20.62,.501,-.32,.14);
  limb(77.1,19.87,.91,.56,.126);
  // Recessed timber sockets and short residual posts in the exposed side cuts.
  for(const [x,z,w,d] of cuts.slice(4,15)){
    for(let a=x+.43;a<x+w-.35;a+=1.7){
      const h=roof(a,z+d)*.91;
      box(a,h/2,z+d-.115,.23,h,.282,0x877360);
      box(a,h-.08,z+d-.1,.21,.09,.25,deep,.02,.035);
      shade(a,z+d-.13,.9,.8);
    }
  }
  for(const [x,z] of [[73.24,13.84],[73.81,19.03],[74.16,24.98],[82.66,14.76],[84.87,19.65],[92.06,28.34]]){
    chips(x,z,2.57,1.74,70,.211);limb(x,z,.43,1.44,.214,.154,.11,cuff);
  }
  // The passage has mounds of shattered clay along each edge, leaving a
  // clear strip of the original paving on the left in the gallery view.
  for(const [x,z] of [[76.44,12.91],[76.5,15.61],[76.38,21.65],[77.26,18.1],
    [77.93,24.67],[76.41,27.66],[78.77,14.82]])chips(x,z,.62,1.67,52,.28);
  for(const z of [13.11,13.44,17.14,19.85,23.09,25.82,26.59,29.86]){
    limb(77.17+.76*rand(),z,.44+rand()*.22,rand()*2.25,.165,.15,.18);
  }
  // A flared timber channel runs across the darker roof at the end of the cut.
  for(let i=0;i<9;i++){
    const x=75.61+i*.423;
    put(clod,x,1.46+.096*cos(i),31.74,.641,.452,.78,i%2===0?char:0x69574b,.14,.05);
  }
  site=5;
  frame=new T.Matrix4().makeTranslation(0,.87,0);
  for(const r of [[62.67,25.4,6.29,2.84],[62.50,19.41,5.98,2.49]])
    box(r[0],-.44,r[1],r[2],.87,r[3],0x95795d);
  body(coat,60.04,24.79,-.85,.19,.41);
  body(hips,60.56,24.57,.58,.09,1.7);
  body(bust,64.96,24.58,-.78,.33,.57);
  body(lower,64.35,25.57,.14,.02,1.85);
  limb(64.52,25.05,.59,.56,.27,.33,.89,neck);
  limb(65.47,24.78,.64,.26,.23,.32,1.44,neck);
  chips(60.33,25.04,1.8,2.1,98,.222);chips(64.51,25.18,1.99,2.11,72,.21);
  for(const x of [61.35,62.57]){
    box(x,.69,24.88,.17,1.37,.185,deep,.04,.035,.01);
    put(clod,x,1.387,24.93,.19,.11,.207,0x9e8772);
  }
  body(bust,63.14,19.06,-1.6,.22,.43,.12);
  body(head,63.53,19.23,.22,.93,-.07,.51);
  box(60.79,1.09,19.01,.21,2.18,.33,0x917b69,.025,.05,-.062);
  chips(63.11,19.17,2.1,1.71,125,.189);
  for(const x of [60.42,62.86,64.81]){
    shade(x,24.57,4.93,2.3,.008);
    shade(x,18.69,4.25,2.51,.008);
  }
  box(63.36,1.08,24.15,4.76,.11,.325,0x715c49);
  for(const [x,z] of [[62.06,24.26],[62.58,19.12],[63.74,24.19]]){
    chips(x,z,1.53,.49,61,.204);limb(x,z,.53,1.39,.213,.13,.032,cuff);
  }
  frame=null;site=6;
  body(hips,30.67,29.56,1.97,.03,-.52);
  body(back,29.98,30.38,-.26,.14,2.44);
  body(lower,30.51,30.76,.43,.06,.16);
  body(bust,31.08,30.29,.45,.12,2.48);
  body(hips,29.55,29.31,1.42,.03,.33);
  replacement='boots';
  legs(30.86,29.02,-.53);
  replacement='';
  limb(29.76,29.62,.63,-.55,.241,.21,.04,cuff);
  limb(30.42,29.06,.4,.43,.19,.18,-.61,neck);
  limb(29.33,30.18,.85,.19,.213,.409,1.34,shin);
  chips(30.29,29.76,3.99,2.98,386,.254);
  for(let i=0;i<7;i++){
    const z=28.63+i*.428;
    for(let j=0;j<13;j++)put(clod,31.81+rand()*.32,.022,z+rand()*.27,.18,.12,.27,deep,.4,rand()*2,rand());
    shade(32.17,z,2.58,1.17);
  }
  // Folded covers have uneven hems, creases and hanging sides.
  function sheet(x,y,z,w,d,colour){
    const geo=new T.PlaneGeometry(w,d,Math.ceil(w*12),Math.ceil(d*10));
    geo.rotateX(-PI/2);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getZ(i),r=min(w/2-abs(a),d/2-abs(b));
      p.setY(i,.031*sin(7*a+sin(5*b))+.014*sin(24*a+7*b)+.019*rand()-.31*exp(-r*12));
    }
    geo.computeVertexNormals();put(geo,x,y,z,1,1,1,colour);
  }
  sheet(26.33,2.38,30.32,4.77,3.34,0xe4dfce);
  for(let i=0;i<4;i++)box(28.3,2.47+.053*i,31.63,2.17,.052,.55,0x645a46,0,.02*i);
  site=7;
  for(let i=0;i<4;i++)box(22.81,.169+i*.33,31.64+.28*i,2.56,.344,.35,0x92775e);
  for(let i=0;i<104;i++)box(24.67+1.34*(rand()-.5),.045+rand()*.098,28.61+rand()*2.25,.33,.081,.168,deep,.26*rand(),PI*rand(),.47*rand());
  for(const [x,z] of [[36.31,26.54],[42.7,27.34],[44.7,30.11],[44.43,20.68]]){
    const h=roof(x,z);
    put(neck,x,h+.093,z,.58,.84,.53,deep,.12,.27,.08);
  }
  site=8;
  function tray(x,y,z,color){
    box(x,y+.02,z,.524,.034,.408,color);
    for(const s of [-1,1]){
      box(x+.244*s,y+.187,z,.026,.363,.407,color,0,0,-.084*s);
      box(x,y+.186,z+.20*s,.527,.362,.024,color,.05*s);
      box(x,y+.301,z+.222*s,.13,.027,.011,char);
    }
    shade(x,z,.88,.78,y+.006);
    for(let i=0;i<6;i++)put(clod,x+.28*(rand()-.5),y+.236+.156*rand(),z+.21*(rand()-.5),.32,.255,.26,[0xbfb6a1,0x665346,0x73695e,0xe79560][i%4],.41,rand(),.41);
  }
  // The portable sorting boards are kept clear of the sightline from the
  // central passage. Their position in the hall is particularly uncertain.
  frame=new T.Matrix4().makeTranslation(13.4,0,0);
  const sy=2.985;
  box(85.6,sy-.16,23.11,8.19,.3,4.09,0x9c8160);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++){
    const x=82.53+i*1.49,z=21.98+2.14*j;
    box(x,sy,z,1.432,.043,1.53,0xc0b397);
    chips(x,z,1.34,1.49,39,.325,sy+.022);
    for(let k=0;k<5;k++){
      const u=x+1.04*(rand()-.5),v=z+1.09*(rand()-.5);
      put(pebble,u,sy+.131,v,.277+.16*rand(),.121+.12*rand(),.29,k%2?0x61584b:0x887a72,rand()*.23,rand());
      shade(u,v,.67,.56,sy+.033);
    }
    limb(x,z+.33,.354,.11+i*j,.18,sy+.16,0,cuff);
  }
  for(let j=0;j<17;j++){
    const u=82.1+j*.417,z=21.25+rand()*.117;
    put(clod,u,sy+.101,z,.533,.223,.32,j%3?0xaaa9a3:0xc6c4c8,.134,.256*rand());
    box(u,sy+.164,z,.356,.084,.226,j%3?0xe6e5e3:0x8790a2,0,.216*rand(),.15*rand());
    shade(u,z,.63,.63,sy+.028);
  }
  for(const [x,z,color] of [[82.3,23.1,0x9bd4e9],[84.04,23.23,0x97bfcd],[85.14,23.22,0xe1d9b9],[86.74,23.87,0xbfb9ae],[87.95,23.14,0xb7babb]])tray(x,sy+.031,z,color);
  for(const z of [22.29,24.34])for(let i=0;i<7;i++){
    const u=88.33-i*.027,h=sy+.091+i*.109;
    put(pebble,u,h,z,.576-.041*i,.202,.496-.029*i,i===6?0x999b9e:0x364437,.17,i*.91,-.13);
    box(u,h+.015,z,.476-.039*i,.048,.423-.033*i,0x252d2b,.04,.078*i,-.07);
  }
  for(const [x,z] of [[82.94,22.36],[84.12,24.43],[87.71,21.91],[88.42,23.84]])for(let k=0;k<6;k++){
    const u=x+(rand()-.5)*.45,v=z+(rand()-.5)*.46;
    put(pebble,u,sy+.132+k*.055,v,.446,.27,.31,[0x747d90,0xcecbc1,0x595d70][k%3],.18,rand(),.17);
  }
  frame=null;
  site=9;
  for(const z of [19.52,28.05])for(let i=0;i<9;i++){
    const x=92.42+i*1.86;
    chips(x,z,1.61,1.77,51,.24);
    box(x+.61,.706,z-.95,.198,1.41,.201,0x816958);
    if(i===3||i===6)tray(x,.174,z+.24,0x7295a3);
  }
  // Runway, ladder, low blue cover and the two wrapped stretches in view 18.
  box(99.14,2.567,33.079,23.64,.186,1.69,0x76675a);
  for(const x of [93,99,105])box(x,1.28,33.1,.119,2.56,1.38,deep);
  for(const s of [-1,1])bar(102.83+s*.292,2.66,32.43,102.83+s*.292,5.37,34.29,.061,0x958d85,metal);
  for(let i=1;i<=9;i++)bar(102.54,2.66+.271*i,32.43+.186*i,103.12,2.66+.271*i,32.43+.186*i,.045,0xb2a89a,metal);
  sheet(99.96,.59,31.16,13.18,1.84,0xd7cab6);
  for(const x of [94.11,97.36,100.56,103.89])box(x,.255,31.1,3.22,.42,1.83,0x987d60);
  sheet(104.21,3.15,20.8,6.09,2.19,0xb7afa4);
  sheet(76.66,.651,11.73,1.23,3.55,0xdbc9ad);
  const track=0x606d82;
  box(70.52,2.907,12.22,10.4,.211,1.19,track);
  for(let i=0;i<8;i++)box(65.91+i*1.29,3.02,12.22,.013,.011,1.191,0x272529);
  // The low dark lips hanging over the cut.
  for(const z of [11.653,12.79])box(70.53,2.761,z,10.41,.324,.058,track);
  site=10;
  const steel=0xc1bfb4;
  box(10.52,3.19,34.14,6.77,.25,6.56,0x61564b);
  box(10.56,4.51,34.14,5.25,2.47,5.52,0xb9b28a);
  box(10.54,5.84,34.14,5.58,.237,5.88,0xbfb79b);
  box(13.198,4.49,33.15,.036,2.375,1.8,0x5099b5,0,0,0,light);
  for(const z of [34.05,34.99,35.94,36.87])box(13.222,4.52,z,.068,2.49,.061,char);
  box(14.295,3.218,32.34,2.31,.162,1.83,0x72706a);
  for(let i=0;i<17;i++)box(14.56,3.18-i*.188,33.27+i*.29,1.272,.094,.306,steel,0,0,0,metal);
  for(const x of [13.94,15.18]){
    for(const h of [.077,.51,.967])bar(x,3.22+h,33.26,x,.1+h,38.05,.05,steel,metal);
    for(let i=0;i<=16;i+=4)bar(x,3.22-i*.188,33.27+i*.29,x,4.167-i*.188,33.27+i*.29,.042,steel,metal);
  }
  // Recessed, blue-lit workroom access and slanted side panels.
  box(13.353,4.413,33.98,.22,2.302,.074,0x7e957f);
  for(let i=0;i<5;i++)box(13.239,4.458,32.44+i*.34,.023,2.21,.013,0x346576);
  box(13.28,5.626,33.157,.39,.161,1.96,0xede7ba);
  box(13.245,4.146,33.445,.029,.077,.53,0x326079);
  box(13.27,4.44,32.17,.25,2.233,.166,0xb1b490);
  box(11.32,4.53,36.978,3.488,1.953,.065,0x776e55);
  for(const x of [10.14,11.32,12.51])box(x,4.51,37.019,1.109,1.785,.067,0xc5c2aa);
  box(13.65,5.24,32.127,.269,1.457,.211,0xad9f7d,0,0,.468);
  box(13.68,5.24,34.014,.234,1.457,.211,0xad9f7d,0,0,.468);
  box(13.72,4.064,32.11,.221,1.585,.21,0x938970);
  for(const x of [13.94,15.18])bar(x,.031,38.21,x,3.106,33.29,.139,char);
  site=11;
  for(const a of [14.17,16.11])for(let i=0;i<7;i++){
    put(cylinder,a,.961,74.11+i*.278,.338,1.82,.319,0xba9978,.04,.01,.04);
  }
  site=12;
  for(const [x,z] of [[14.71,67.58],[15.41,68.26],[22.94,67.88],[24.02,67.31]])chips(x,z,2.81,2.76,244,.371);
  for(const x of [14.28,15.73,22.18,23.86])for(let i=0;i<6;i++){
    const z=66.97+i*.348;
    put(stoneChip,x+.41*rand(),.136,z,.231,.32,.218,deep,1.42,PI*rand(),rand());
  }
  for(let i=0;i<6;i++)box(14.013,.059,66.59+i*.47,.37,.116,.445,deep,.017,.044*rand());
  site=13;
  const caseFrame=0x6a4130;
  box(70,2.1,9.19,9.996,.27,4.23,deep);
  box(70,4.96,9.19,10.16,.19,4.42,0x987556);
  for(const s of [-1,1]){
    for(let i=0;i<=10;i++)box(65+i,3.565,9.19+s*2.064,.069,2.65,.083,caseFrame);
    box(70,3.57,9.19+s*2.064,10,2.61,.016,0x8db2c2,0,0,0,glass);
    box(70+s*4.98,3.57,9.19,.016,2.61,4.12,0x8db2c2,0,0,0,glass);
    for(let i=0;i<=4;i++)box(70+s*4.98,3.57,7.19+i,.068,2.65,.07,caseFrame);
    for(const x of [67.71,72.53]){
      box(x,5.136,9.19+s*1.1,1.33,.174,.657,0xe1d9cb);
      for(let i=-1;i<=1;i++)box(x+i*.407,5.124,9.19+s*1.1+.333,.352,.089,.015,char);
    }
  }
  for(let i=0;i<5;i++)chips(65.91+i*1.91,9.34,1.984,2.8,51,.287,2.237);
  // An unlocated crop must never become a mapped archaeological find.
  parent=studio;site=null;
  box(0,-.108,0,8,.21,8,0x907a64);
  box(0,.91,-1.14,3.9,1.98,.58,0x92765e,.024,.036);
  box(.966,.555,-.633,.584,1.155,1.7,0xa48970,.039,-.15,-.042);
  box(-.292,.261,-.832,1.221,.528,.771,0x9c856d,.23,.23);
  for(let i=0;i<12;i++)put(clod,-.19+rand()*.71,.2+rand()*.25,-.493,.53,.41,.39,deep,.3,rand(),.36);
  replacement='portrait';
  const tn=0xb9a893,facet=0xc4b5a2;
  // Local +Z is the chest normal. Each plate is separate and follows the
  // curved cuirass. Horizontal bindings run below the collar and the belt.
  function pose(x,y,z,lean,turn,roll=0){
    frame=new T.Matrix4().makeRotationFromEuler(new T.Euler(lean-PI/2,roll,turn,'XYZ'));
    frame.setPosition(x,y,z);
  }
  function portrait(ry,rx){
    put(part('warrior-4',.721,.932),.03,.407,.09,1.127,1.048,1.122,facet,rx-.06,-PI/2+ry,-.036);
    put(pebble,-.012,.506,.03,.16,.079,.143,tn,.034);
  }
  pose(.073,.392,-.021,.62,.437,.016);
  const corslet=shell([[-.299,.155,.125],[-.209,.152,.124],[-.02,.184,.148],[.162,.198,.149],[.23,.152,.113],[.276,.108,.08]],38,.15,.009);
  put(corslet,0,0,0,1,1,1,tn);
  put(neck,0,.28,.009,.171,.16,.174,tn);
  for(let j=0;j<8;j++){
    const y=.18-j*.057;
    const r=.199-max(0,-y)*.2,d=.155-max(0,-y)*.125;
    for(let i=-4;i<=4;i++){
      const t=i*.28,k=r*.25;
      const x=r*sin(t),z=d*cos(t);
      box(x,y,z,k+.006,.054,.024,facet,.062,t*.87,0);
      for(const side of [-1,1])put(pebble,x+.014*side*cos(t),y+.019,z+.014-.015*side*sin(t),.0058,.0061,.006,tn);
    }
  }
  for(const s of [-1,1]){
    box(.059*s,.237,.119,.161,.062,.049,tn,.03,.18*s,.41*s);
    box(.058*s,.25,.138,.16,.016,.023,facet,.03,.18*s,.41*s);
    put(neck,s*.225,.048,-.008,.143,.326,.16,tn,0,0,.12*s);
    for(let j=0;j<4;j++){
      const t=s*(.199+j*.014);
      for(let k=-1;k<=1;k++){
        box(t+.046*k,.195-.057*j,.146-.017*k*s-.003*j,.045,.056,.046,facet,.09,.31*s,.27*s);
        put(pebble,t+.044*k,.211-.057*j,.17-.017*k*s-.003*j,.008,.008,.009,tn);
      }
    }
    put(pebble,.225*s,-.086,.012,.139,.163,.155,tn);
  }
  // One arm bends across the abdomen. Both hands are missing in this crop.
  for(let i=0;i<6;i++)put(cylinder,.247-i*.034,-.072-.002*i,.055+i*.025,.13+i*.005,.053,.127+i*.006,tn,0,.65,PI/2);
  put(cuff,.06,-.092,.191,.158,.137,.15,facet,0,.69,PI/2);
  put(pebble,.033,-.089,.212,.14,.096,.132,0x836e5c);
  put(cuff,-.219,-.171,.064,.139,.218,.161,facet,-.35,.09,.12);
  put(skirt,0,-.329,.006,.377,.195,.384,tn);
  for(const y of [-.242,-.281])put(cylinder,0,y,0,.351,.022,.295,facet);
  portrait(.36,.052);
  frame=null;
  shade(.076,.031,1.02,1.24,.015,.43);
  pose(-.153,.257-.414*sin(.84),.361+.414*cos(.84),.84,-.12,-.085);
  portrait(.113,.165);
  frame=null;
  body(bust,-.681,-.037,-1.17,.15,.84,.048);
  body(hips,.447,.653,.93,.08,2.67,.024);
  body(lower,-.099,.99,-1.18,.058,1.88,-.082);
  put(pebble,-.166,.586,-.731,.548,.428,.446,deep,.11,.29,-.45);
  put(skirt,-.143,.784,-.741,.443,.365,.429,tn,.31,.11,-.46);
  for(let i=0;i<6;i++)put(cylinder,-.126+.014*i,.677+.023*i,-.731,.441,.016,.308,facet,.13,.06,-.46);
  body(lower,-.692,.443,-.94,.12,-2.58,.074);
  for(let i=0;i<33;i++){
    const angle=i*PI*2/33;
    put(pebble,-.132+.163*cos(angle),.086+.07*rand(),.29+.16*sin(angle),.109,.093,.21,deep,.21,angle,.11);
  }
  limb(.318,.182,.23,-.61,.216,.338,.31,neck);
  limb(-.509,.46,.41,1.43,.204,.179,.06,cuff);
  for(const [x,z,y] of [[-.018,.857,.161],[.244,.797,.191]]){
    limb(x,z,.596,1.15,.218,y,.213,shin);
    box(x-.239,y-.017,z-.124,.187,.106,.229,tn,.09,.32,-.08);
    box(x-.248,y+.042,z-.131,.178,.023,.236,facet,.11,.32,-.08);
  }
  replacement='';
  chips(-.704,.65,1.32,1.22,152,.146);chips(.72,.512,1.05,1.02,102,.185);
  finish();
  // Keep each procedural study until its own model is decoded. Never remove
  // the surrounding chips, roofing, contact shadows or adjacent figures.
  async function place(find){
    const {key,at,size,turn,tilt=0,roll=0,station,isolated,id}=find;
    try{
      const {levels,mat}=await army.field(key);
      const g=levels[0],mesh=new T.InstancedMesh(g,mat,1);
      const M=new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,turn,roll,'YXZ'));
      M.scale(new T.Vector3(...size));
      const vertex=new T.Vector3(),attr=g.attributes.position;
      let low=Infinity;
      for(let i=0;i<g.drawRange.count;i++)
        low=min(low,vertex.fromBufferAttribute(attr,g.index.getX(i)).applyMatrix4(M).y);
      M.setPosition(at[0],at[1]-low,at[2]);
      mesh.setMatrixAt(0,M);
      const color=new T.Color(key==='ruin'?0xc8ac90:0xb9ab9a).convertLinearToSRGB();
      mesh.setColorAt(0,color);
      mesh.name='Excavation · '+id;
      mesh.computeBoundingSphere();
      if(!isolated){
        mesh.userData.studies=[id];
        mesh.userData.stops=[station];pickable.push(mesh);
      }
      for(const m of fallback.get(id))m.visible=false;
      (isolated?studio:group).add(mesh);
      find.models=[{matrix:M,color,batch:mesh}];
      ready.add(id);
      redraw?.();
    }catch(e){console.warn('Using the earlier excavation study for '+id,e);}
  }
  const pending=new Set(),frustum=new T.Frustum(),vp=new T.Matrix4();
  const detailed=[...objects.values()].filter(f=>!f.fragment);
  function demand(id){
    const f=objects.get(id);
    if(!army.field||!f||f.fragment||pending.has(id))return;
    pending.add(id);place(f);
  }
  function update(camera,isolated=false){
    if(isolated){demand('portrait');return;}
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const f of detailed){
      if(f.isolated||pending.has(f.id))continue;
      const sphere=new T.Sphere(new T.Vector3(...f.at),f.key==='ruin'?2:f.key==='boots'?.47:1.24);
      if(camera.position.distanceToSquared(sphere.center)<35*35&&frustum.intersectsSphere(sphere))demand(f.id);
    }
  }
  const ray=new T.Raycaster();
  ray.far=26;
  function hitTest(camera,x,y){
    ray.setFromCamera({x,y},camera);
    const hit=ray.intersectObjects(pickable.filter(m=>m.visible),false)[0];
    if(!hit)return;
    const wall=ray.intersectObject(surface,false)[0];
    if(wall&&wall.distance+.045<hit.distance)return;
    return {station:hit.object.userData.stops[hit.instanceId],
      id:hit.object.userData.studies?.[hit.instanceId]};
  }
  const pick=(camera,x,y)=>hitTest(camera,x,y)?.station;
  return {studio,pick,hitTest,surface,ready,objects,demand,update};
}
