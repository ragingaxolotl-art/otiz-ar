'use strict';
// Pit 2 study variations. These are interpretations of differences across
// photographs, not assignments of specific archaeological identities.
const PitFaces=(()=>{
  // Mouth centre in the head's own horizontal frame, turn relative to +Z,
  // unit of facial detail, and top of the hairline. Fitted to each mesh.
  // Preserve a dismounted rider's cap, tied driver cap, and officers' crowns.
  const anchors={
    kneeling:[-.069,0,.30,.777,.011,1.48,.924],
    standing:[-.021,-.016,.40,.900,-.005,1,.974],
    armored:[0,0,-.05,.852,.001,1,.961],
    plain:[0,-.017,.11,.873,-.006,1,.957],
    general:[0,0,-.025,.835,-.004,1,0],
    middle:[.034,-.055,-.45,.859,.001,1,0],
    rider:[0,0,.055,.896,.003,1,0],
    driver:[0,-.073,0,.845,0,1,0],
  };
  // Turn, cheek breadth, jaw breadth, brow depth, nose, chin, hair coil
  // size and lateral shift, whisker form, chin tuft, shoulder and coat.
  const profiles=[
    [0,1,1,0,0,0,1,0,0,0,0,0],
    [-.216,.93,.86,2,3,4,.81,.013,1,0,-.044,-.06],
    [.186,1.095,1.11,3,-2,-1,1.16,-.011,2,2,.036,.055],
    [.029,1.025,.85,-1,2,6,.95,.021,3,1,.013,-.042],
    [-.124,1.085,.96,1,-3,0,1.19,.011,4,0,-.024,.042],
    [.255,.92,.97,3,1,3,.79,-.009,2,1,.041,.012],
    [-.26,1.05,1.10,1,2,2,1.04,.016,3,2,.023,.031],
    [.128,.97,.88,-2,-1,1,1.13,-.012,4,1,-.036,-.051],
    [-.035,1.04,1.09,2,1,4,.88,.014,1,2,-.016,.058]
  ];
  const names=['Source form','Narrow jaw','Full cheeks','Tapered chin','Rounded face',
    'High brow','Broad jaw','Slender face','Square chin'];
  const finishes=['Original clay','Pale silt','Warm earth','Cool grey','Dark clay'];
  const tints=[[1,1,1],[1.14,1.16,1.18],[1.105,.965,.855],[.87,.954,1.06],[.825,.80,.785]];
  const builds=['Original','Narrow','Broad'],widths=[1,.937,1.064];
  const refs={kneeling:[11,105,106,107,108,10,105,108,106],standing:[110,110,18,109,110,111,19,110,112],
    general:[2,90,93,92,89,91,93,88,90],middle:[81,95,94,98,97,96,98,95,97],
    driver:[6,6,113,114,4,6,113,114,7],rider:[17,14,116,17,117,17,14,116,17],
    armored:[72,138,141,136,140,139,159,146,143],plain:[74,139,156,160,145,74,157,154,152]};
  const label=i=>{
    if(!i)return 'Original head and pose';
    const p=profiles[i];
    return ['','Short moustache','Swept moustache','Downturned ends','Fine moustache'][p[8]]+
      ['',' · chin tuft',' · short beard'][p[9]];
  };
  const clamp=x=>Math.max(0,Math.min(1,x));
  function smooth(a,b,x){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
  // Give the lip and chin enough vertices to describe actual relief. Split
  // shared edges just once and retain UV seams, both LODs and the case master.
  function refine(T,levels,id){
    const [cx,cz,yaw,mouth,off,k]=anchors[id],c=Math.cos(yaw),s=Math.sin(yaw);
    const a=levels[0].attributes;
    const p=Array.from(a.position.array),n=Array.from(a.normal.array),uv=Array.from(a.uv.array);
    const midpoints=new Map(),out=[],mask=[];
    for(let j=0;j<p.length;j+=3){
      const x=p[j]-cx,z=p[j+2]-cz;
      mask.push(Math.abs(x*c-z*s-off)<.051*k&&Math.abs(p[j+1]-mouth)<.053*k&&(s*x+c*z)>.012*k);
    }
    const dist=(i,j)=>{
      if(!mask[i]&&!mask[j])return 0;
      return (p[3*i]-p[3*j])**2+(p[3*i+1]-p[3*j+1])**2+(p[3*i+2]-p[3*j+2])**2;
    };
    function split(i,j){
      const code=Math.min(i,j)*1000000+Math.max(i,j);
      if(midpoints.has(code))return midpoints.get(code);
      const m=p.length/3;midpoints.set(code,m);
      for(let d=0;d<3;d++){
        p.push((p[3*i+d]+p[3*j+d])*.5);
        n.push(Math.round((n[3*i+d]+n[3*j+d])*.5));
        if(d<2)uv.push(Math.round((uv[2*i+d]+uv[2*j+d])*.5));
      }
      // Midpoints outside the detail region must not start new edge splits.
      mask.push(mask[i]&&mask[j]);return m;
    }
    function tri(i,j,l){
      const u=dist(i,j),v=dist(j,l),w=dist(l,i),long=Math.max(u,v,w);
      if(long<=(.0021*k)**2){out.push(i,j,l);return;}
      if(v===long)[i,j,l]=[j,l,i];else if(w===long)[i,j,l]=[l,i,j];
      const m=split(i,j);
      tri(i,m,l);tri(m,j,l);
    }
    const original=levels[0].index.array,end=levels[0].drawRange.count;
    for(let i=0;i<end;i+=3)tri(original[i],original[i+1],original[i+2]);
    const near=out.length;
    for(let i=end;i<original.length;i++)out.push(original[i]);
    const pos=new T.Float32BufferAttribute(p,3),norm=new T.Int8BufferAttribute(n,3,true);
    const st=new T.Uint16BufferAttribute(uv,2,true);
    const ix=new T.BufferAttribute(p.length/3>65535?new Uint32Array(out):new Uint16Array(out),1);
    return {pos,norm,st,ix,near};
  }
  // Work in a small face-local coordinate system. Both ridges of the
  // moustache follow the upper lip. Shallow furrows break up the clay crest.
  function relief(x,y,style,tuft){
    const u=Math.abs(x);
    const width=[0,19,33,27,25][style],r=u/width;
    const curve=[0,7.8-4*r*r,8.2-5*Math.sin(r*3.5),8.5-16*r*r,7.7-7*r][style];
    const thick=[0,3.7,5.65,4.5,2.55][style]*(1-.42*r);
    const arc=(y-curve)/Math.max(1.1,thick);
    const lip=(1-smooth(.74,1.04,r))*(1-smooth(0,1.35,Math.abs(arc)))*
      (.34+.66*smooth(.2,3.8,u));
    let chin=0;
    if(tuft){
      const v=(-y-6)/(tuft===1?22:29),breadth=tuft===1?8:23;
      chin=smooth(0,.36,v)*(1-smooth(.7,1,v))*
        (1-smooth(.54,1,u/(breadth*(1-.42*clamp(v)))))*(.87+.13*Math.cos(x*1.4+y*.08));
    }
    return [lip*4.7+chin*5.4,lip*.88+chin*.86];
  }
  function distant(T,levels){
    const g=levels[1],p=[],n=[],uv=[],indices=[],remap=new Map();
    for(const i of g.index.array.subarray(g.drawRange.start)){
      if(!remap.has(i)){
        remap.set(i,p.length/3);
        for(let d=0;d<3;d++){
          p.push(g.attributes.position.array[3*i+d]);n.push(g.attributes.normal.array[3*i+d]);
          if(d<2)uv.push(g.attributes.uv.array[2*i+d]);
        }
      }
      indices.push(remap.get(i));
    }
    return {pos:new T.Float32BufferAttribute(p,3),norm:new T.Int8BufferAttribute(n,3,true),
      st:new T.Uint16BufferAttribute(uv,2,true),ix:new T.Uint16BufferAttribute(indices,1),near:indices.length};
  }
  function sculpt(T,data,id,index){
    const {pos,norm,st,ix,near}=data;
    const [cx,cz,yaw,mouth,off,k,knot]=anchors[id],c=Math.cos(yaw),s=Math.sin(yaw);
    const [turn,cheek,jaw,brow,nose,chin,coil,shift,style,tuft,shoulders,coat]=profiles[index];
    const xyz=pos.clone(),ns=norm.clone(),finish=new Uint8Array(pos.count);
    const start=mouth-.07*k,top=mouth-.008*k;
    const base=id==='kneeling' ? .57 : .695;
    for(let i=0;i<pos.count;i++){
      let X=pos.getX(i),Y=pos.getY(i),Z=pos.getZ(i);
      const cloth=smooth(.17,.34,Y)*(1-smooth(.44,base,Y));
      const chest=smooth(base-.18,base,Y)*(1-smooth(base,start+.012,Y));
      X*=1+coat*cloth+shoulders*chest;
      Z*=1+coat*cloth*.82;
      if(Y<=start){xyz.setXYZ(i,X,Y,Z);continue;}
      const blend=smooth(start,top,Y),ox=X-cx,oz=Z-cz;
      const dx=(ox*c-oz*s-off)*1000/k,dy=(Y-mouth)*1000/k,dz=(ox*s+oz*c)*1000/k;
      const u=Math.abs(dx),front=smooth(12,40,dz);
      const cheekBand=smooth(-37,13,dy)*(1-smooth(27,68,dy));
      const jawBand=smooth(-49,-28,dy)*(1-smooth(-14,18,dy));
      const width=1+blend*((cheek-1)*cheekBand+(jaw-1)*jawBand);
      let x=dx*width,z=dz,y=dy,shade=0;
      if(front&&dy<80&&u<62){
        const centre=1-smooth(3,14,u);
        z+=front*(nose*centre*(1-smooth(3,18,Math.abs(dy-18)))+
          brow*(1-smooth(4,15,Math.abs(dy-46)))*(1-smooth(21,40,u))+
          (cheek-1)*35*cheekBand*smooth(7,22,u)*(1-smooth(26,48,u)));
        y-=front*chin*jawBand*(1-smooth(9,39,u));
        if(dy>-39&&dy<21&&u<39){
          const [depth,dark]=relief(dx,dy,style,tuft);
          z+=depth*front;shade=front*dark;
        }
      }
      const ang=yaw+turn*blend,cc=Math.cos(ang),ss=Math.sin(ang);
      const ux=x*.001*k+off,uz=z*.001*k;
      let px=cx+cc*ux+ss*uz,pz=cz-ss*ux+cc*uz;
      if(knot&&Y>knot){
        const b=smooth(knot,knot+(1-knot)*.71,Y);
        // A bound coil may lean or broaden, but stays on its original side.
        const ax=cx-.033*k,az=cz-.018*k;
        const weight=id==='standing'?smooth(.023,.061,cx-X):1;
        px+=b*weight*((px-ax)*(coil-1)+shift*k);
        pz+=b*weight*((pz-az)*(coil-1)-shift*k*.47);
        shade+=b*(.18+.105*Math.cos((Y-knot)*657/k));
      }
      xyz.setXYZ(i,px,mouth+y*.001*k,pz);
      finish[i]=255*clamp(shade);
      const nx=norm.getX(i),nz=norm.getZ(i),ca=Math.cos(turn*blend),sa=Math.sin(turn*blend);
      ns.setXYZ(i,ca*nx+sa*nz,norm.getY(i),ca*nz-sa*nx);
    }
    // Recalculate the carved relief, leaving the original neck and clothing
    // normals alone. Sum only near triangles so far triangles cannot crease it.
    const g=new T.BufferGeometry();
    g.setAttribute('position',xyz);g.setIndex(new T.BufferAttribute(ix.array.subarray(0,near),1));
    g.computeVertexNormals();
    const fresh=g.attributes.normal;
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i);
      if(y<start||y>mouth+.066*k&&(!knot||y<=knot))continue;
      const w=.8*smooth(start,top,y);
      if(Math.abs(fresh.getX(i))+Math.abs(fresh.getY(i))+Math.abs(fresh.getZ(i))>.5)
        ns.setXYZ(i,ns.getX(i)*(1-w)+fresh.getX(i)*w,ns.getY(i)*(1-w)+fresh.getY(i)*w,ns.getZ(i)*(1-w)+fresh.getZ(i)*w);
    }
    const carving=new T.BufferAttribute(finish,1,true);
    g.setAttribute('normal',ns);
    g.setAttribute('uv',st);g.setAttribute('carving',carving);
    g.setDrawRange(0,near);return g;
  }
  const zones={archers:'A',mixed:'M',cavalry:'V',chariots:'C'};
  const roles={standing:'S',kneeling:'K',crew:'W',cavalry:'R',infantry:'I'};
  const seat=p=>zones[p.zone]+p.lane+roles[p.role]+p.id.slice(-3);
  function code(key,look){
    return key+'-F'+look.face+'B'+(look.build+1)+'C'+(look.clay+1);
  }
  function parse(value){
    const m=/^([AMVC][1-8][SKWRI][0-9]{3})(?:-?F([0-8])B([1-3])C([1-5]))?$/.exec(value.trim().toUpperCase());
    return m?{key:m[1],look:m[2]?{face:+m[2],build:m[3]-1,clay:m[4]-1}:null}:null;
  }
  // Integer arithmetic and a fixed seat ordering make the class set independent
  // of frame rate, visibility, network order, browser storage and screen size.
  function seed(s){
    let n=2166136261;
    for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);
    n=Math.imul(n^(n>>>16),0x7feb352d);
    return (n^(n>>>15))>>>0;
  }
  function plan(items){
    const seats=new Map(),placed=[];
    for(const p of items.filter(p=>roles[p.role]).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
      const key=seat(p),n=seed('Q1/'+key),avoid=new Set();
      // Choose among the eight forms without repeating a neighbour, even
      // when a view looks across two files. Distance is in model metres.
      for(const q of placed)if(Math.abs(q.p.x-p.x)<1.95&&Math.abs(q.p.z-p.z)<1.95&&
        (p.x-q.p.x)**2+(p.z-q.p.z)**2<3.7)avoid.add(q.original.face);
      let face=n%8+1;
      const step=1+2*((n>>>8)%4);
      for(let j=0;avoid.has(face)&&j<7;j++)face=(face-1+step)%8+1;
      const original=Object.freeze({face,build:(n>>>10)%3,clay:(n>>>15)%5});
      const row=Object.freeze({p,key,original,look:original,code:code(key,original)});
      if(seats.has(key))throw Error('Duplicate seat '+key);
      seats.set(key,row);placed.push(row);
    }
    return seats;
  }
  function matrix(T,p,dims,look){
    const m=PitPlacements.transform(T,p,dims);
    const w=widths[look.build];return m.scale(new T.Vector3(w,1,1+(w-1)*.58));
  }
  function tone(T,base,look){
    const colour=base.clone();
    return colour.multiply(new T.Color(...tints[look.clay]));
  }
  // Find a walkable vantage, favouring the front and a clear line to the
  // face. Even a soldier surrounded on all four sides keeps his own spot.
  function viewpoint(p,G,clear){
    let best=null,score=Infinity;
    for(const r of [1.36,1.12,1.6,.92,1.84,.76,.62,2.12,2.5,3,3.6,4.4,5.3]){
      for(let i=0;i<48;i++){
        const turn=Math.ceil(i/2)*(i%2?1:-1)*Math.PI/24;
        const a=p.yaw+turn,dx=r*Math.cos(a),dz=-r*Math.sin(a);
        const x=p.x+dx,z=p.z+dz;
        let cost=Math.abs(turn)*.39+Math.abs(r-1.36);
        if(cost>=score||!clear(x,z)||!G.valid(x,z,false)||G.ground(x,z)>.25)continue;
        for(let s=.57;s<r;s+=.14){
          const u=p.x+dx*s/r,v=p.z+dz*s/r;
          if(!clear(u,v))cost+=.8;
          if(G.banks.some(([a,b,w,d])=>u>a&&v>b&&u<a+w&&v<b+d)){cost=Infinity;break;}
        }
        if(cost>=score)continue;
        score=cost;
        best=['Soldier',x,z,Math.atan2(-dx,dz),Math.atan2(p.scale[1]*.77-1.64,r)];
      }
      if(score===0)break;
    }
    return best;
  }
  return {anchors,names,finishes,builds,refs,label,refine,distant,sculpt,plan,seat,code,parse,matrix,tone,viewpoint};
})();
if(typeof module!=='undefined')module.exports=PitFaces;
