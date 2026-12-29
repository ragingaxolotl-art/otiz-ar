'use strict';
// Case payloads are classic scripts so the walkthrough can also open from disk.
// The exhibition layout and all world coordinates stay in the hall's local metres.
if(typeof window!=='undefined')window.pitCaseAssets=Object.create(null);
const PitCaseModels=(()=>{
  const names={
    kneeling:'跪射俑 / Kneeling archer',standing:'立射俑 / Standing archer',
    general:'高级军吏俑 / Senior officer',armored:'铠甲武士俑 / Armoured warrior',
    horse:'鞍马 / Saddled horse',rider:'骑兵俑 / Cavalryman',draft:'车马 / Chariot horse',
    plain:'袍俑 / Unarmoured warrior',chariot:'一号铜车马 / Bronze chariot No. 1',
    driver:'御手俑 / Driver',stable:'马厩俑 / Stable attendant',
    junior:'下级军吏俑 / Junior officer',middle:'中级军吏俑 / Middle officer',civil:'文官俑 / Civil official',
    shoulder:'残肩 / Shoulder',boots:'残足 / Feet',fallen:'倒俑 / Fallen warrior',ruin:'残马 / Broken horse'
  };
  function unpack({nv,near,data},dims,textured){
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0));
    const view=new DataView(bytes.buffer),signed=new Int8Array(bytes.buffer);
    const xyz=new Float32Array(nv*3),normals=new Int8Array(nv*3);
    const detail=textured?new Uint16Array(nv*2):new Uint8Array(nv*3);
    for(let i=0;i<nv;i++){
      const j=i*14;
      xyz[3*i]=view.getInt16(j,true)*dims[0]/65530;
      xyz[3*i+1]=view.getInt16(j+2,true)/32767;
      xyz[3*i+2]=view.getInt16(j+4,true)*dims[2]/65530;
      for(let k=0;k<3;k++)normals[i*3+k]=signed[j+6+k];
      if(textured){
        detail[i*2]=view.getUint16(j+10,true);detail[i*2+1]=view.getUint16(j+12,true);
      }else for(let k=0;k<3;k++)detail[i*3+k]=bytes[j+9+k];
    }
    const indices=new Uint16Array(bytes.buffer,nv*14);
    return {xyz,normals,detail,indices,near};
  }
  // The gallery, ranks and dig share each payload. A walk from the cases
  // to the floor must not issue a second request or race a script removal.
  const requests=new Map();
  function request(number){
    const id='c'+number;
    if(typeof PitSite!=='undefined')return PitSite.data(id);
    const cache=window.pitCaseAssets;
    if(cache[id])return Promise.resolve(cache[id]);
    if(!requests.has(id)){
      const script=document.createElement('script');
      requests.set(id,new Promise((resolve,reject)=>{
        script.src='assets/china/pit-2/cases/'+id+'.js';
        script.onload=()=>cache[id]?resolve(cache[id]):reject(Error('Empty '+id));
        script.onerror=()=>reject(Error('Missing '+id));
        document.head.append(script);
      }).finally(()=>{script.remove();requests.delete(id);}));
    }
    return requests.get(id);
  }
  function create(T,gallery,shadow,redraw){
    const exhibits=[],floor=new T.PlaneGeometry(),pedestal=new T.BoxGeometry();
    const stone=new T.MeshStandardMaterial({color:0x514946,roughness:1,emissive:0x19181b});
    const bronze=new T.MeshBasicMaterial({color:0xac875d});
    // A warm overhead case light plus a cool edge light, independent of the
    // direction the case faces. Bronze is vertex coloured in linear space.
    async function finish(texture){
      let albedo=null;
      if(texture){
        const img=new Image();img.src=texture;await img.decode();
        albedo=new T.Texture(img);albedo.flipY=false;albedo.colorSpace=T.SRGBColorSpace;
        albedo.anisotropy=4;albedo.needsUpdate=true;
      }
      return new T.ShaderMaterial({
        side:T.DoubleSide,
        uniforms:{albedo:{value:albedo}},
        vertexShader:`
          varying vec3 n,eye,c;varying vec2 st;attribute vec3 pigment;
          void main(){
            vec4 p=modelViewMatrix*vec4(position,1.);
            n=normalMatrix*normal;eye=-p.xyz;st=uv;
            c=${albedo?'vec3(1.)':'pigment'};
            gl_Position=projectionMatrix*p;
          }`,
        fragmentShader:`
          varying vec3 n,eye,c;varying vec2 st;uniform sampler2D albedo;
          void main(){
            vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),V=normalize(eye);
            vec3 key=normalize(vec3(-.5,.79,.62)),rim=normalize(vec3(.72,.51,-.3));
            vec3 base=${albedo?'texture2D(albedo,st).rgb':'c'};
            vec3 light=vec3(.55,.53,.51)+vec3(.77,.73,.65)*max(0.,dot(key,N))
                      +vec3(.38,.42,.48)*max(0.,dot(rim,N));
            float gloss=pow(max(0.,dot(N,normalize(V+key))),${albedo?'20.':'32.'});
            gl_FragColor=vec4(base*light+gloss*${albedo?'.013':'.14'},1.);
            #include <colorspace_fragment>
          }`
      });
    }
    async function make(asset,placement,entry){
      const {key,dims,texture,parts}=asset;
      const [expected,h,u,yaw,v=0,lift=0]=placement;
      if(key!==expected)throw Error('Check case order '+expected);
      const mask=new Image();mask.src=asset.contact.mask;
      const [mat]=await Promise.all([finish(texture),mask.decode()]);
      const obj=new T.Group();obj.name=key;
      const [x,z]=entry.site.at(u,v);
      obj.position.set(x,entry.base+lift,z);
      obj.rotation.y=entry.site.turn+yaw;
      for(const p of parts){
        const {xyz,normals,detail,indices,near}=unpack(p,dims,!!texture);
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(xyz,3));
        g.setAttribute('normal',new T.BufferAttribute(normals,3,true));
        g.setAttribute(texture?'uv':'pigment',new T.BufferAttribute(detail,texture?2:3,true));
        g.setIndex(new T.BufferAttribute(indices,1));
        g.setDrawRange(0,near);entry.meshes.push({g,near});
        const part=new T.Mesh(g,mat);part.name=p.name;part.scale.setScalar(h);obj.add(part);
      }
      const width=dims[0]*h,depth=dims[2]*h;
      if(lift){
        const support=new T.Mesh(pedestal,stone);
        support.position.y=-lift/2;support.scale.set(width+.065,lift,depth+.065);obj.add(support);
        const trim=new T.Mesh(pedestal,bronze);
        trim.position.y=-.022;trim.scale.set(width+.067,.004,depth+.067);obj.add(trim);
        const foot=new T.Mesh(floor,shadow);
        foot.position.y=-lift+.002;foot.rotation.x=-Math.PI/2;
        foot.scale.set(width+.28,depth+.28,1);obj.add(foot);
      }
      const alphaMap=new T.Texture(mask);alphaMap.needsUpdate=true;
      const contact=new T.Mesh(floor,new T.MeshBasicMaterial({
        alphaMap,color:0x080609,transparent:true,depthWrite:false
      }));
      contact.position.y=.002;contact.rotation.x=-Math.PI/2;
      contact.scale.set(asset.contact.width,asset.contact.depth,1);obj.add(contact);
      return obj;
    }
    async function load(entry){
      entry.started=true;
      const id='c'+entry.number;
      try{
        const files=await request(entry.number);
        if(files.length!==entry.row.length)throw Error('Incomplete '+id);
        // The local classroom can substitute published models at catalog scale.
        // The photo studies remain the fallback if the local room is absent.
        const installed=window.qinMuseumCases?await window.qinMuseumCases.install(files,entry.row,entry.number):{files,row:entry.row};
        const figures=await Promise.all(installed.files.map((f,i)=>make(f,installed.row[i],entry)));
        if(entry.fallback.length)gallery.remove(...entry.fallback);
        gallery.add(...figures);
        entry.ready=true;
        document.getElementById('view').dataset.cases=exhibits.filter(e=>e.ready).map(e=>e.number).join(' ');
        redraw();
      }catch(e){
        console.warn('Case '+entry.number+' could not load its detailed model.',e);
      }
    }
    function register(i,site,base,fallback){
      const row=PitDisplays.models[i];
      if(row.length)exhibits.push({site,base,fallback,row,number:PitDisplays.caseStart+i+1,meshes:[]});
    }
    function update(camera){
      for(const e of exhibits){
        const d=Math.hypot(e.site.x-camera.position.x,e.site.z-camera.position.z);
        if(!e.started&&d<42)load(e);
        if(!e.ready||e.close===(d<16))continue;
        e.close=d<16;
        for(const {g,near} of e.meshes)g.setDrawRange(e.close?0:near,e.close?near:g.index.count-near);
      }
    }
    return {register,update};
  }
  return {names,unpack,request,create};
})();
if(typeof module!=='undefined')module.exports=PitCaseModels;
