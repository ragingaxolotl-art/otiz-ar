'use strict';
// Geometry is shared by the two walks. No network or image dependencies.
function buildPitHall(T, scene) {
  const G=PitTwo, pi=Math.PI, sin=Math.sin,cos=Math.cos;
  let seed=276;
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const group=(parent,name)=>{const o=new T.Group();o.name=name;parent.add(o);return o;};
  const museum=group(scene,'Museum • closed approaches and unexcavated earth');
  const partitions=group(scene,'Reconstructed partitions');
  const gates=group(scene,'Gallery • closed ramps');
  const hall=group(scene,'Exhibition hall');
  const truss=group(scene,'Steel roof');
  const cut=group(scene,'Pit 2');
  scene.background=new T.Color(0x302b29);
  scene.fog=new T.FogExp2(0x383237,.0067);
  scene.add(new T.HemisphereLight(0xfff1db,0xefba91,1.47));
  const key=new T.DirectionalLight(0xffefde,1.75);
  key.position.set(-30,60,20);scene.add(key);

  // Periodic value noise, with separate channels for fine grains and large-scale staining.
  const n=512, pixels=new Uint8Array(n*n*4);
  const f=new Float32Array(n*n);
  for(let s=4;s<=n;s*=2){
    const a=Float32Array.from({length:s*s},()=>random()-.5);
    const v=(x,y)=>a[(y%s)*s+x%s], smooth=x=>x*x*(3-2*x);
    for(let j=0;j<n;j++){
      const z=j*s/n,y=Math.floor(z),b=smooth(z-y);
      for(let i=0;i<n;i++){
        const u=i*s/n,x=Math.floor(u),t=smooth(u-x);
        f[n*j+i]+=((v(x,y)*(1-t)+v(x+1,y)*t)*(1-b)+(v(x,y+1)*(1-t)+v(x+1,y+1)*t)*b)*Math.pow(4/s,.42);
      }
    }
  }
  const byte=x=>Math.min(255,Math.max(0,x));
  for(let i=0;i<n*n;i++){
    pixels[4*i]=byte(128+118*f[i]);
    pixels[4*i+1]=random()*256;
    pixels[4*i+2]=byte(128+950*(f[i]-f[(i+1+n)%(n*n)]));
    pixels[4*i+3]=255;
  }
  const noise=new T.DataTexture(pixels,n,n);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;
  noise.generateMipmaps=true;noise.anisotropy=4;noise.needsUpdate=true;
  // Materials are evaluated in display colour for a consistent warm exhibit light.
  const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{sand:{value:noise},excavated:{value:0}},
    vertexShader:`
      attribute vec2 finish;
      varying vec3 p, norm;
      varying vec2 surface;
      void main(){
        p=position; norm=normal; surface=finish;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 p,norm;
      varying vec2 surface;
      uniform sampler2D sand;
      uniform float excavated;
      float joint(vec2 uv,float w){
        vec2 d=abs(fract(uv+.5)-.5);
        vec2 aa=fwidth(uv)+.0001;
        vec2 e=1.-smoothstep(vec2(0.),aa+w,d);
        return max(e.x*w/(aa.x+w),e.y*w/(aa.y+w));
      }
      void main(){
        vec3 N=normalize(norm);
        if(!gl_FrontFacing) N=-N;
        float up=abs(N.y);
        vec2 q=surface.x==3. ? p.xz :
          (up>.67?p.xz:vec2(p.x+p.z,p.y));
        vec3 a=texture2D(sand,q*.114).rgb-.5;
        vec3 b=texture2D(sand,q*.67).rgb-.5;
        vec3 c=texture2D(sand,q*2.4).rgb-.5;
        float light=.25*(1.+cos((p.x+4.)*.524))*(1.+cos((p.z+3.)*.524));
        float grain=a.x*.29+b.x*.19+c.x*.12+b.y*.13+c.z*.23+b.z*.21;
        vec3 rgb;
        if(surface.x>2.5){
          vec2 t=p.xz*1.25;
          float r=fract(sin(dot(floor(t),vec2(13.1,31.1)))*456.6);
          vec3 I=reflect(normalize(p-cameraPosition),N);
          vec2 spec=(p.xz+I.xz*6.85/max(.13,I.y)+vec2(4.,3.))/12.;
          float radius=length(fract(spec+.5)-.5);
          float glow=.65*exp(-18.*radius)+.72*exp(-57.*radius);
          float soffit=max(smoothstep(98.,101.,p.z),max((1.-smoothstep(0.,9.,p.x)),smoothstep(86.,94.,p.x))*smoothstep(80.,85.,p.z));
          vec2 grid=p.xz*vec2(.98,.94)+a.xz*.08;
          glow+=soffit*.49*exp(-.55*length(mod(grid,vec2(5.,3.))-vec2(2.5,1.5)));
          float dist=min(min(p.x+9.,133.-p.x),min(p.z+9.,107.-p.z));
          rgb=vec3(.204,.20,.215)*(.72+.21*r+grain*.7+.29*light-.55*joint(t,.006))
             +vec3(.46,.373,.304)*glow;
          rgb*=.53+.47*smoothstep(0.,6.,dist);
        }else{
          float strata=texture2D(sand,vec2(q.x*.045,p.y*.98+a.x*.047)).x-.5;
          float chip=smoothstep(.25,.44,b.x+.2*a.x)*(.09+b.z*.9);
          float shade=.71+.28*max(0.,dot(N,normalize(vec3(-.41,.81,.4))))+.09*N.y;
          shade*=.84+.29*light+.08*sin(.32*p.x+.1*p.z)*sin(p.z*.67);
          shade*=.79+.21*smoothstep(0.,4.5,min(min(p.x,124.-p.x),min(p.z,98.-p.z)));
          float d=grain+chip+strata*.37*(1.-up)+.1*a.z;
          vec3 base=vec3(.793,.646,.476);
          if(surface.x<.5){
            vec2 t=p.xz*vec2(1.85,3.7);
            t.x+=.5*mod(floor(t.y),2.);
            float r=fract(sin(dot(floor(t),vec2(13.1,31.1)))*456.6);
            d+=.09*r-.04-.23*joint(t+a.xx*.02,.017)*smoothstep(-.24,.15,a.x);
            base=vec3(.71,.573,.435);
          }
          rgb=base*(1.+d)*shade*surface.y+vec3(.05,.021,.004)*a.x;
          if(excavated>.5&&surface.x<.5){
            // In the dig layer, the intact banks no longer cast shadows.
            vec2 tile=p.xz*vec2(2.21,4.21);
            tile.x+=.5*mod(floor(tile.y),2.);
            float masonry=smoothstep(.116,.38,.32-a.x+.26*b.x);
            float gaps=joint(tile+b.x*.019,.018);
            float value=.88+.19*light+.13*a.x-.245*gaps*masonry;
            rgb=vec3(.705,.603,.502)*value*(1.+grain+chip+.11*b.z);
          }
        }
        float depth=length(p-cameraPosition);
        gl_FragColor=vec4(mix(rgb,vec3(.337,.296,.29),1.-exp(-depth*depth*.000047)),1.);
      }`});
  // Shared grids for rough banks, paving and timber impressions. Duplicate face
  // edges keep the sharp lip of each cut while smoothing the soil relief.
  let pos=[],finish=[],idx=[];
  function grid(nx,nz,kind,point){
    const offset=pos.length/3;
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const [x,y,z,ao]=point(i/nx,j/nz);
      pos.push(x,y,z);finish.push(kind,ao);
      if(i&&j){
        const a=offset+j*(nx+1)+i,b=a-nx-1;
        idx.push(b-1,a-1,b,b,a-1,a);
      }
    }
  }
  function flush(parent){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('finish',new T.Float32BufferAttribute(finish,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    parent.add(new T.Mesh(geo,material));
    pos=[];finish=[];idx=[];
  }
  const steps=(w,k=3)=>Math.max(1,Math.ceil(w*k));
  for(const [x,z,w,d] of G.deck)grid(1,1,3,(u,v)=>[x+w*u,5,z+d*v,1]);
  const rectDist=(x,z,[l,t,w,d])=>Math.hypot(Math.max(l-x,0,x-l-w),Math.max(t-z,0,z-t-d));
  for(const [x,z,w,d] of G.cuts)grid(steps(w,2),steps(d,2),0,(u,v)=>{
    const a=x+w*u,b=z+d*v;
    let dist=6;
    for(const r of G.banks)dist=Math.min(dist,rectDist(a,b,r));
    for(const e of G.edges)dist=Math.min(dist,rectDist(a,b,[e.x,e.z,e.dx,e.dz]));
    return [a,0,b,.99-.54*Math.exp(-dist*1.74)-.12*Math.exp(-dist*.48)];
  });
  for(const r of G.ramps){
    const [x,z,w,d]=r;
    grid(steps(w),steps(d),1,(u,v)=>{
      const a=x+w*u,b=z+d*v,t=r[4]==='N'?u:v;
      return [a,G.slope(a,b,r),b,.97-.38*Math.pow(Math.abs(t*2-1),9)];
    });
  }
  function rough(x,y,z){
    return sin(x*4.1+sin(z*11)+y)*.021+sin(z*2.8+x*1.4-y*2)*.034+cos(z*14+x*12+y)*.014;
  }
  for(const {x,z,dx,dz,nx,nz,gate} of G.edges){
    if(gate)continue;
    grid(steps(dx+dz,4),24,1,(u,v)=>{
      const a=x+u*dx,b=z+u*dz,h=v*5;
      const relief=(.17*(1-v)+rough(a,h,b)+.05*sin(5*h)+random()*.06)*Math.min(1,u*20,(1-u)*20,12*(1-v));
      return [a+nx*relief,h,b+nz*relief,.99-.41*Math.exp(-h*2.3)];
    });
  }
  function earth([x,z,w,d,height]){
    const nx=steps(w,4),nz=steps(d,5),kind=1;
    function surface(u,v,depth){
      const a=x+u*w,b=z+v*d;
      const k=Math.min(u*w,(1-u)*w,v*d,(1-v)*d);
      const edge=Math.exp(-k*9);
      const wave=rough(a,0,b);
      const y=height+(height>=3?.022:.10)*sin(a*1.24+b*.58)+.02*cos(a*2.26+b)+wave*.68;
      const h=(y-edge*(.118+wave))*(1-depth);
      const inset=.10-depth*.205+rough(a,h,b)*.8*(1-depth);
      return [a+inset*(1-2*u),h,b+inset*(1-2*v),
        depth===0 ? 1.02+.05*sin(b*.5+a*.25)-edge*.05 :
          .99-.51*Math.exp(-h*1.24)];
    }
    grid(nx,nz,kind,(u,v)=>surface(u,v,0));
    for(const s of [0,1]){
      grid(nx,12,1,(u,t)=>surface(u,s,t));
      grid(nz,12,1,(v,t)=>surface(s,v,t));
    }
  }
  flush(cut);
  for(const b of G.banks)earth(b);
  flush(partitions);

  // Batch repeated fittings by material and primitive to keep draw calls low.
  const batches=new Map(), cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,8);
  const node=new T.IcosahedronGeometry(1,0);
  const matte=new T.MeshLambertMaterial();
  const brass=new T.MeshPhongMaterial({shininess:54,specular:0xb19268});
  const lit=new T.MeshBasicMaterial({fog:false});
  const obj=new T.Object3D(),axis=new T.Vector3(0,1,0),vec=new T.Vector3();
  function put(parent,geo,mat,color,x,y,z,w,h,d){
    const id=[parent.id,geo.id,mat.id].join('-');
    if(!batches.has(id))batches.set(id,{parent,geo,mat,items:[]});
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();
    batches.get(id).items.push([obj.matrix.clone(),color]);
    obj.quaternion.identity();
  }
  const box=(parent,c,x,y,z,w,h,d,mat=matte)=>put(parent,cube,mat,c,x,y,z,w,h,d);
  function tube(parent,c,x,y,z,dx,dy,dz,r,mat=matte){
    vec.set(dx,dy,dz);
    const len=vec.length();
    obj.quaternion.setFromUnitVectors(axis,vec.normalize());
    put(parent,rod,mat,c,x+dx/2,y+dy/2,z+dz/2,r,len,r);
  }
  // Fragments gather in the shadow of the clay partitions.
  for(const [x,z,w,d] of G.banks){
    for(let i=0;i<8*(w+d);i++){
      const t=random(),a=random()>.5?-1:1,r=.024+.13*random()**3;
      const spread=.09+random()**3*.69;
      const px=w>d?x+t*w:x+w/2+a*(w/2+spread);
      const pz=w>d?z+d/2+a*(d/2+spread):z+t*d;
      obj.rotation.set(random()*.6,random()*pi,random()*.6);
      put(partitions,node,matte,[0x886b50,0xa48563,0xc1a077,0xa58a68][i%4],px,.011,pz,r,.61*r,r*.87);
    }
  }
  // Interlocked grids of a flat, double-layer space frame, supported at the perimeter.
  const steel=0x353332, lower=0x504b45;
  box(truss,0x302c29,62,15.8,49,144,.34,118);
  for(let x=-9;x<=133;x+=.64)box(truss,0x242324,x,15.55,49,.19,.15,116);
  for(let i=0;i<=36;i++)for(let j=0;j<=29;j++){
    const x=-10+i*4,z=-9+j*4;
    if(i<36)tube(truss,steel,x,15.22,z,4,0,0,.074);
    if(j<29)tube(truss,steel,x,15.22,z,0,0,4,.074);
    if(i===36||j===29)continue;
    const a=x+2,b=z+2;
    if(i<35)tube(truss,lower,a,12.64,b,4,0,0,.079);
    if(j<28)tube(truss,lower,a,12.64,b,0,0,4,.079);
    put(truss,node,matte,lower,a,12.64,b,.168,.168,.168);
    for(const dx of [-2,2])for(const dz of [-2,2])tube(truss,steel,a,12.64,b,dx,2.58,dz,.055);
  }
  const lights=[];
  function pendant(x,z){
    tube(truss,0x332f2a,x,12.65,z,0,-.6,0,.038);
    tube(truss,0x524942,x,12.14,z,0,-.23,0,.21);
    tube(truss,lower,x,11.95,z,0,-.1,0,.36);
    tube(truss,0xfff9df,x,11.86,z,0,-.038,0,.33,lit);
    lights.push(x,11.78,z);
  }
  for(let x=-4;x<=128;x+=12){
    box(truss,0x49433b,x,12.42,49,.44,.16,116);
    box(truss,0x3c3935,x+.21,12.49,49,.055,.29,116);
    for(let z=-3;z<107;z+=12){
      if(G.ground(x,z)<5 || x>=74&&x<94&&z<50)pendant(x,z);
      else tube(truss,0xffedce,x,12.32,z,0,-.05,0,.116,lit);
    }
  }
  for(let z=1;z<=106;z+=16){
    box(truss,0x47413b,62,12.21,z,142,.17,.34);
    for(let x=-8;x<133;x+=4)tube(truss,0x312e2a,x,12.7,z,0,-.54,0,.036);
  }
  // Camera-facing, additive haloes for the pendant lights.
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(lights,3));
  const halo=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{size:{value:780}},vertexShader:`
      uniform float size;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(size*2.6/-p.z,4.,290.);
      }`,
    fragmentShader:`void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(1.,.83,.59,.41*pow(max(1.-r,0.),3.));
    }`});
  truss.add(new T.Points(g,halo));

  // The vestibules face one another across the southern arm. The deeper
  // north gallery has track lighting, the south has a low, continuous soffit.
  const sites=[];
  for(const wall of G.walls){
    const {name,turn,length:L,dx,at}=wall;
    const panel=(color,u,y,v,w,h,d,m)=>{
      const [x,z]=at(u,v);
      box(hall,color,x,y,z,dx?w:d,h,dx?d:w,m);
    };
    function site(kind,index,u,y,v,w,h){
      const [x,z]=at(u,v);
      sites.push({kind,index,x,y,z,turn,w,h});
    }
    const gate=G.portals.find(p=>p.wall===name);
    const south=name==='south'||name==='southEnd'||name==='southStep';
    const pieces=gate?[[0,gate.u-6.8],[gate.u+6.8,L]]:[[0,L]];
    panel(0x18191f,L/2,12.06,-.22,L+.28,7.3,.45);
    for(const [a,b] of pieces){
      const n=(a+b)/2,w=b-a;
      panel(0x1e1f24,n,6.76,-.16,w,3.58,.38);
      panel(0x101117,n,5.13,.06,w,.23,.14);
      panel(0x4b4440,n,5.034,.115,w,.04,.069);
      for(let s=a+1.25;s<b;s+=1.25)panel(0x111217,s,6.85,.047,.014,3.32,.016);
    }
    panel(0x0f1014,L/2,9.96,.14,L,2.94,.32);
    panel(0x121317,L/2,11.93,.05,L,.98,.13);
    for(let s=1;s<L;s+=1.24)panel(0x28272a,s,10.54,.311,.015,3.85,.02);
    if(south){
      const depth=name==='south'?5.35:4;
      panel(0x191819,L/2,8.41,depth/2,L,.7,depth);
      panel(0x0e0e11,L/2,8.59,depth,L,1.13,.12);
      panel(0x3a3432,L/2,8.055,depth,L,.05,.13);
      for(const v of [1.05,2.6,4.15]){
        if(v>depth)continue;
        panel(0x07080a,L/2,8.043,v,L,.044,.22);
        for(let s=1.6;s<L;s+=5.2)panel(0xffd19b,s,8.013,v,.58,.016,.064,lit);
      }
    }else{
      panel(0x25262b,L/2,8.53,.21,L,.11,.46);
      panel(0x100f12,L/2,8.49,.43,L,.056,.057);
    }
    if(gate){
      const c=gate.u;
      // The undercroft continues around both ends of the quick route.
      const west=name==='westGate',u=west?10.6:34.4,run=west?21.2:15.2;
      panel(0x1b1a1d,u,8.38,4.62,run,.683,9.24);
      panel(0x121317,u,8.53,9.22,run,1.07,.13);
      for(const v of [1.1,3.7,6.3,8.9]){
        panel(0x08090a,u,8.025,v,run,.04,.22);
        for(const a of [-5,0,5])panel(0xffdcb7,u+a,7.996,v,.51,.02,.047,lit);
      }
      // A recessed, glazed vestibule with two bright passages either side
      // of the central black pier. Terminate the walk on the gallery side.
      panel(0x17161b,c,9.97,.12,14.24,4.1,.6);
      panel(0x121115,c,6.5,.18,3.7,3.04,.54);
      site(gate.kind,null,c,9.873,.447,13.86,3.7);
      for(const sign of [-1,1]){
        const u=c+sign*4.23;
        // Looking through the threshold, the second set of glazed doors
        // sits at the back of the light vestibule. The player stays inside.
        const deep=west?5.32:6.6;
        panel(0xb5b2aa,u,5.017,-deep/2+.18,4.92,.034,deep+.59,lit);
        panel(0xe1ddd1,u,7.952,-deep/2,5.04,.095,deep+.31,lit);
        panel(0xd9dedc,u,6.48,-deep-.1,5.12,3.05,.23,lit);
        panel(0x969d98,u,5.245,-deep+.082,4.68,.45,.053,lit);
        for(let k=.45;k<deep;k+=1.16){
          panel(0x8c908f,u,5.037,-k,4.88,.005,.018,lit);
          panel(0x8c908f,u-1.94+k*.69,5.038,-deep*.5,.014,.005,deep,lit);
          panel(0xfffbed,u,7.886,-k,2.46,.012,.146,lit);
        }
        for(const offset of [-1.8,-.9,0,.9,1.8]){
          panel(0x535958,u+offset,6.345,-deep+.11,.052,2.55,.08);
          if(offset<1.8){
            panel(0xf6faf9,u+offset+.45,6.69,-deep+.085,.853,1.79,.022,lit);
            panel(0xb4c5c3,u+offset+.45,5.453,-deep+.085,.853,.633,.022,lit);
          }
        }
        for(const side of [-1,1]){
          panel(side<0?0xbab7ad:0xd9d8d2,u+side*2.29,6.46,-deep/2,.18,3.02,deep+.02,lit);
          panel(0x171719,u+side*2.29,6.46,.23,.295,2.95,.46);
          panel(0x232429,u+side*2.166,5.094,-deep/2,.11,.18,deep);
          panel(0x4a4a42,u+side*.113,6.17,-deep+.242,.042,.65,.102,brass);
          panel(0x867159,u+side*1.994,6.74,-1.51,.046,.54,.21,brass);
          panel(0x313236,u+side*2.155,6.46,-2.8,.109,3.02,.15);
        }
        panel(0x333239,u,7.575,-deep+.11,4.54,.086,.06);
        panel(0x101215,u,7.82,.355,1.136,.328,.084);
        site('exit',null,u,7.82,.401,1.04,.284);
      }
    }
    const panels=PitDisplays.panels.filter(p=>p.wall===name);
    const track=panels.filter(p=>['paper','archers','study'].includes(p.style));
    if(track.length){
      const left=Math.min(...track.map(p=>p.u-p.w/2))-.48;
      const right=Math.max(...track.map(p=>p.u+p.w/2))+.48;
      const span=right-left,mid=(right+left)/2;
      panel(0x27272a,mid,8.385,.64,span,.105,1.28);
      panel(0x7e7870,mid,8.31,1.08,span,.059,.064);
      for(let k=0;k<Math.ceil(span/1.37);k++){
        const a=left+(k+.5)*span/Math.ceil(span/1.37);
        panel(0x393738,a,8.24,1.08,.043,.15,.052);
        const [x,z]=at(a,1.1),[b,r]=at(a,.978);
        tube(hall,0x4e4a48,x,8.246,z,b-x,-.184,r-z,.081);
        tube(hall,0xffedd1,b,8.062,r,(b-x)*.06,-.011,(r-z)*.06,.069,lit);
      }
    }
    for(const {index,u,w,h,style} of panels){
      const portrait=style==='colour',y=portrait?6.48:h<1.5?6.65:6.76;
      const depth=portrait?.69:.27;
      panel(portrait?0x45342d:0x101115,u,y,depth/2,w+(portrait?1.36:.42),portrait?3.14:h+.28,depth);
      panel(0x090a0c,u,y,depth+.028,w+.114,h+.129,.068);
      panel(0x514233,u,y-h/2-.048,depth+.064,w+.086,.026,.065);
      site(style,index,u,y,depth+.064,w,h);
      if(h<1.5){
        panel(0x141619,u,5.39,.099,.55,.207,.062);
        site('direction',null,u,5.39,.134,.495,.173);
      }
    }
  }
  for(const e of G.edges){
    const {x,z,dx,dz,nx,nz,gate}=e, parent=gate?gates:hall;
    const L=dx+dz, num=Math.ceil(L/1.8);
    const ox=x-nx*.085,oz=z-nz*.085;
    function strip(c,y,w,h,mat=matte){
      box(parent,c,ox+dx/2,y,oz+dz/2,dx||w,h,dz||w,mat);
    }
    if(!gate){
      strip(0xbda583,4.96,.44,.19);
      strip(0x4c4640,5.06,.38,.065);
    }
    strip(0x14161b,5.46,.056,.81);
    strip(0x3c3838,5.89,.09,.076);
    for(let i=0;i<=num;i++){
      const a=ox+dx*i/num,b=oz+dz*i/num;
      box(parent,0x28282a,a,5.51,b,.094,1.04,.094);
      box(parent,0x9f8258,a,5.96,b,.06,.14,.06,brass);
    }
    tube(parent,0x9b743e,ox,6.03,oz,dx,0,dz,.057,brass);
    if(!gate){
      // Narrow cap and setbacks on the pit side of the excavation.
      for(let i=0;i<Math.floor(L/7);i++){
        const a=x+(i+.5)*7*dx/L,b=z+(i+.5)*7*dz/L;
        if(G.ground(a+.36*nx,b+.36*nz)>0)continue;
        earth([a+(nx?.032*nx-.215:-1.08),b+(nz?.032*nz-.215:-1.08),dx?2.16:.43,dz?2.16:.43,4.03]);
      }
    }
  }
  flush(hall);
  G.props.forEach(([x,z,w,d],i)=>{
    const a=x+w/2,b=z+d/2;
    box(hall,0x101114,a,5.04,b,w,.08,d);
    box(hall,0x252529,a,5.55,b,w*.43,1.04,d*.43);
    const tilt=.59, turn=[pi/2,-pi/2,0,pi,pi/2,-pi/2,pi][i];
    obj.rotation.set(tilt,turn,0,'YXZ');
    box(hall,0x17191d,a,6.11,b,Math.max(w,d),.085,Math.min(w,d));
    sites.push({kind:'kiosk',index:PitDisplays.kiosks[i].topic,x:a,y:6.11,z:b,turn,pitch:tilt-pi/2,
      w:Math.max(w,d)-.068,h:Math.min(w,d)-.061});
  });
  for(const {parent,geo,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c));});
    parent.add(mesh);
  }
  return {museum,halo,gates,noise,sites,partitions,excavated:material.uniforms.excavated};
}
