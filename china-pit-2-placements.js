'use strict';
// Role assignments for the reconstruction, never accession numbers or findspots.
// The formation owns every position. Display meshes face +Z and have unit height.
const PitPlacements=(()=>{
  // Approximate RGB midtones of the different source photographs. Retain the
  // colour variations and surface detail but remove most of the case lighting.
  const models={
    kneeling:[24,143,127,103],standing:[25,137,118,88],general:[26,124,108,81],
    armored:[27,151,138,122],rider:[28,141,127,109],horse:[28,88,78,63],
    draft:[29,112,76,52],plain:[30,92,65,49],driver:[33,134,121,100],
    middle:[34,127,125,122],shoulder:[35,153,149,147],boots:[35,140,129,116],
    fallen:[36,151,138,125],ruin:[36,176,137,105]
  };
  function select(p){
    switch(p.job){
      case 'kneeling':case 'standing':case 'driver':return p.job;
      case 'cavalry':return 'rider';
      case 'saddle':return 'horse';
      case 'team':return 'draft';
      case 'escort':return 'armored';
      case 'infantry':
        if(p.source==='officer')return p.lane===1?'general':'middle';
        return p.source==='mint-warrior'||p.source==='warrior-1'?'plain':'armored';
      default:return null;
    }
  }
  function catalogueSeat(p){
    const n=Number(p.id.slice(-3));
    return p.job==='kneeling'?((n-1)%20+1+Math.floor((n-1)/20)+p.lane)%3===0:
      p.job==='driver'&&Number(p.group.slice(5))%3===0;
  }
  function variant(p,catalogue){
    if(catalogue||p.source==='officer')return 0;
    return (p.tone+p.variant+Number(p.id.slice(-3)))%5;
  }
  function transform(T,p,dims){
    // The old horse master's unit of length differs from the case master's.
    // Fit the same two-metre berth without stretching the height or the rider.
    const horse=p.role==='team'||p.role==='saddle';
    const [depth,h,width]=p.scale;
    const matrix=new T.Matrix4().makeRotationY(p.yaw+Math.PI/2);
    matrix.scale(new T.Vector3(width,h,horse?depth*1.0335/dims[2]:depth));
    return matrix.setPosition(p.x,0,p.z);
  }
  function prepare(T,asset){
    const key=asset.key;
    if(asset.parts.length!==1||!asset.texture)throw Error('Expected one textured figure for '+key);
    const data=PitCaseModels.unpack(asset.parts[0],asset.dims,true);
    let {xyz,indices,near,normals,detail}=data;
    const lift=asset.source&&key==='driver' ? .026 : 0;
    if(lift||key==='standing'||key==='ruin'){
      // Exclude the rear square museum brace on the archer. In the horse
      // relief the extra loose strip below the photo repeats the foreground.
      // Cut both index ranges on a private copy, leaving the case intact.
      const keep=i=>key==='standing'?xyz[i+1]>.246||xyz[i]-xyz[i+2]<.148:xyz[i+2]<1.33;
      const out=new Uint16Array(indices.length);
      let count=0;
      const split=near;
      for(let i=0;i<indices.length;i+=3){
        if(i===split)near=count;
        if(lift&&Math.max(xyz[3*indices[i]+1],xyz[3*indices[i+1]+1],xyz[3*indices[i+2]+1])<=lift)continue;
        if(keep(indices[i]*3)&&keep(indices[i+1]*3)&&keep(indices[i+2]*3)){
          out[count++]=indices[i];out[count++]=indices[i+1];out[count++]=indices[i+2];
        }
      }
      indices=out.subarray(0,count);
      if(lift)for(let i=1;i<xyz.length;i+=3)xyz[i]=Math.max(0,xyz[i]-lift)/(1-lift);
    }
    const pos=new T.BufferAttribute(xyz,3),ns=new T.BufferAttribute(normals,3,true);
    const uv=new T.BufferAttribute(detail,2,true),ix=new T.BufferAttribute(indices,1);
    return [[0,near],[near,indices.length-near]].map(([start,count])=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',pos);g.setAttribute('normal',ns);g.setAttribute('uv',uv);
      g.setIndex(ix);g.setDrawRange(start,count);
      return g;
    });
  }
  // Small differences in head direction and facial breadth are illustrative.
  // Blend over the neck, keeping the body, feet and height fixed. The same
  // positions are used for selection, so a turned cheek remains clickable.
  function pose(T,levels,key,variant){
    if(!variant)return levels;
    const animal=key==='horse'||key==='draft';
    const [cx,cz]=({kneeling:[-.069,0],driver:[0,-.073],standing:[-.021,-.016],
      middle:[.034,-.055],plain:[0,-.017]})[key]||[0,animal?.25:0];
    const lo=key==='kneeling' ? .674 : animal ? .61 : .778,hi=lo+(animal ? .22 : .079);
    const [turn,width]=[[0,1],[-.143,.953],[.119,1.061],[.047,.932],[-.073,1.057]][variant];
    const a=levels[0].attributes,pos=a.position.clone(),norm=a.normal.clone();
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i),z=pos.getZ(i)-cz,x=pos.getX(i)-cx;
      if(y<=lo||animal&&z<-.15)continue;
      const t=Math.min(1,(y-lo)/(hi-lo));
      const blend=t*t*(3-2*t)*(animal?Math.min(1,(z+.15)/.22):1);
      const turnAngle=blend*turn*(animal ? .58 : 1),c=Math.cos(turnAngle),s=Math.sin(turnAngle);
      const w=1+blend*(width-1),nx=norm.getX(i)/w,nz=norm.getZ(i);
      pos.setXYZ(i,cx+c*x*w+s*z,y,cz+c*z-s*x*w);
      norm.setXYZ(i,c*nx+s*nz,norm.getY(i),c*nz-s*nx);
    }
    return levels.map(source=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',pos);g.setAttribute('normal',norm);g.setAttribute('uv',a.uv);
      g.setIndex(source.index);g.setDrawRange(source.drawRange.start,source.drawRange.count);
      return g;
    });
  }
  function material(T,key,img,noise,catalogue){
    const tex=new T.Texture(img);tex.flipY=false;tex.needsUpdate=true;tex.anisotropy=4;
    const rgb=catalogue?(key==='driver'?[97,97,85]:[130,124,113]):models[key].slice(1);
    const mean=new T.Vector3(...rgb).divideScalar(255);
    const surface=new T.ShaderMaterial({
      uniforms:{photo:{value:tex},base:{value:mean},sand:{value:noise}},
      side:T.DoubleSide,
      vertexShader:`
        attribute float carving;
        varying float relief;
        varying vec2 st;
        varying vec3 P,N,tint;
        void main(){
          relief=carving;
          st=uv;
          vec4 point=instanceMatrix*vec4(position,1.);
          P=point.xyz;
          mat3 m=mat3(instanceMatrix);
          N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
          tint=instanceColor;
          gl_Position=projectionMatrix*viewMatrix*point;
        }`,
      fragmentShader:`
        varying float relief;
        uniform sampler2D photo,sand;
        uniform vec3 base;
        varying vec2 st;
        varying vec3 P,N,tint;
        void main(){
          vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
          vec3 eye=normalize(cameraPosition-P);
          vec3 albedo=texture2D(photo,st).rgb;
          vec3 clay=mix(albedo,tint*(.17+.83*albedo/base),.77);
          clay*=1.-.5*relief;
          vec3 dirt=texture2D(sand,vec2(P.x+.68*P.z,P.y+.56*P.z-.38*P.x)*2.9).rgb-.5;
          vec3 key=normalize(vec3(.48-.34*sin(P.x*.524),.87,-.49+.26*cos(P.z*.524)));
          float pool=.25*(1.+cos((P.x+4.)*.524))*(1.+cos((P.z+3.)*.524));
          float light=.52+.13*n.y+.19*max(0.,dot(n,eye))+.52*max(0.,dot(n,key));
          light*=.94+.13*pool;
          light*=.75+.25*smoothstep(0.,.17,P.y);
          vec3 c=clay*vec3(1.04,1.,.96)*(light+.16*dirt.x+.12*dirt.z);
          vec3 v=P-cameraPosition;
          gl_FragColor=vec4(mix(c,vec3(.337,.296,.29),1.-exp(-dot(v,v)*.000047)),1.);
        }`
    });
    surface.defaultAttributeValues.carving=[0];
    return surface;
  }
  function library(T,noise){
    const cache=new Map();
    async function load(id){
      const [key,catalogue]=id.split('/');
      const files=await PitCaseModels.request(models[key][0]);
      let asset=files.find(f=>f.key===key);
      if(!asset)throw Error('Missing '+key);
      if(catalogue&&window.qinMuseumCases){
        const result=await window.qinMuseumCases.install([asset],[[key,1]],models[key][0]);
        asset=result.files[0];
      }
      const img=new Image();img.src=asset.texture;
      const levels=prepare(T,asset);
      await img.decode();
      return {levels,dims:asset.dims,source:asset.source,mat:material(T,key,img,noise,asset.source)};
    }
    return key=>{
      if(!cache.has(key))cache.set(key,load(key));
      return cache.get(key);
    };
  }
  return {models,select,catalogueSeat,variant,transform,prepare,pose,library};
})();
if(typeof module!=='undefined')module.exports=PitPlacements;
