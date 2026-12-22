// Warriors transition • “knight riding a Horse” by kratosgd96, CC BY 4.0.
// https://skfb.ly/poEW8 • https://creativecommons.org/licenses/by/4.0/
// Rider removed, coat and hair from the transition, new harness and walk.
(function(root){
 'use strict';
 const url='assets/egypt/models/warriors-pinto.glb?v=walk-1';
 function addShadows(T,horse){
  // Soft contact shadow, shared with the basket, also on low graphics.
  const pad=document.createElement('canvas');pad.width=pad.height=64;
  const ctx=pad.getContext('2d'),fade=ctx.createRadialGradient(32,32,0,32,32,32);
  fade.addColorStop(0,'#47312f');fade.addColorStop(.63,'#47312fa6');fade.addColorStop(1,'#47312f00');ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(pad),transparent:true,opacity:.52,depthWrite:false});
  for(const [z,w,l] of [[0,1.08,2.84],[2.68,2.51,1.8]]){
   const shadow=new T.Mesh(new T.PlaneGeometry(w,l),shade);
   if(z)shadow.name='Basket shadow';
   shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.003,z);horse.add(shadow);
  }
 }
 function pinto(T,{scene:horse,animations}){
  horse.name='Warriors pinto and chariot harness';
  horse.traverse(node=>{if(node.isMesh)node.castShadow=true;});
  addShadows(T,horse);
  const mixer=new T.AnimationMixer(horse);
  const clip=T.AnimationClip.findByName(animations,'Pull_chariot');
  if(!clip)throw Error('Missing pinto walk');
  const walk=mixer.clipAction(clip);
  walk.setLoop(T.LoopOnce,1);
  walk.clampWhenFinished=true;
  walk.play();
  function pose(metres){
   // Each second of the clip corresponds to one metre of travel.
   // Reset on replay so the clamped final frame releases.
   if(metres===0)walk.reset().play();
   mixer.setTime(Math.min(metres,clip.duration));
  }
  pose(0);
  // Crossfade the moving strides of the short demonstration, skipping
  // its start and stop. Keep the original one-shot action for replays.
  const cycle=mixer.clipAction(clip.clone());
  // Use the artist's first frame for a halt. It keeps all four hooves
  // planted even if the last moving frame was in the middle of a stride.
  const stand=mixer.clipAction(new T.AnimationClip('Halt',1,clip.tracks.map(t=>t.clone().trim(0,0))));
  let resting=false;
  function poseRide(strides,amount=1){
   if(resting&&amount===0)return;
   resting=amount===0;
   const stride=1.30,phase=((strides%1+1)%1)*stride;
   const blend=Math.max(0,(phase-(stride-.28))/.28);
   walk.paused=false;walk.enabled=true;walk.time=.49+phase;
   cycle.play();cycle.time=Math.max(0,.49+phase-stride);
   cycle.weight=blend*blend*(3-2*blend)*amount;walk.weight=amount-cycle.weight;
   stand.weight=1-amount;
   if(amount<1)stand.play();else stand.stop();
   mixer.update(0);
  }
  return {horse,poseRide,pose(metres){resting=false;stand.stop();cycle.stop();walk.weight=1;pose(metres);}};
 }
 async function prepare(T){
  let timer;
  try{
   const timeout=new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('Horse loading timed out')),12000);
   });
   const source=await Promise.race([new T.GLTFLoader().loadAsync(url),timeout]);
   return pinto(T,source);
  }catch(error){
   console.warn('Using the offline chariot horse.',error);
   return fallback(T);
  }finally{clearTimeout(timer);}
 }
 root.TombHorse={prepare,create:fallback};

 // Keep the original articulated bay for a missing asset or offline replay.
 function fallback(T){
  const horse=new T.Group();
  horse.name='Bay horse and showcase harness';
  const tau=Math.PI*2, chestnut=0x934728, wood=0x51231b, black=0x291b1d, gold=0xe6a737, blue=0x135468, ivory=0xffe5b2;
  const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.05});
  function batch(name,parent=horse){
   const geo=new T.BufferGeometry(),mesh=new T.Mesh(geo,coat);
   mesh.name=name;parent.add(mesh);mesh.castShadow=true;
   const xyz=[],rgb=[],indices=[],palette=new Map();
   // [forward,height,width,depth,colour,side]. Sweep in an upright plane.
   function sweep(rows,n=12){
    const first=xyz.length/3;
    for(let i=0;i<rows.length;i++){
     const [f,h,w,r,color=chestnut,x=0]=rows[i];
     const prev=rows[Math.max(i-1,0)],next=rows[Math.min(i+1,rows.length-1)];
     const df=next[0]-prev[0],dh=next[1]-prev[1],length=Math.hypot(df,dh)||1;
     if(!palette.has(color))palette.set(color,new T.Color(color));
     const tint=palette.get(color);
     for(let j=0;j<n;j++){
      const t=tau*j/n,offset=r*Math.sin(t)/length;
      xyz.push(x+w*Math.cos(t),h+df*offset,-f+dh*offset);
      rgb.push(tint.r,tint.g,tint.b);
      if(i){
       const a=first+n*(i-1)+j,b=first+n*(i-1)+(j+1)%n;
       indices.push(a,a+n,b,b,a+n,b+n);
      }
     }
    }
   }
   function oval(f,h,x,fw,yw,xw,c){
    const rows=[];
    for(let i=0;i<=8;i++){
     const t=Math.PI*i/8;
     rows.push([f-Math.cos(t)*fw,h,Math.sin(t)*xw,Math.sin(t)*yw,c,x]);
    }
    sweep(rows,10);
   }
   function finish(){
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
    return mesh;
   }
   return {sweep,oval,finish};
  }
  const torso=batch('Chest, barrel and croup');
  torso.sweep([[-.83,1.16,0,0],[-.79,1.18,.15,.20],[-.70,1.20,.24,.28],[-.54,1.20,.298,.34],[-.39,1.19,.293,.33],[-.21,1.15,.278,.33],[0,1.13,.315,.355],[.22,1.15,.336,.373],[.40,1.18,.314,.365],[.54,1.19,.279,.34],[.68,1.18,.23,.275],[.75,1.18,.165,.2],[.80,1.19,.07,.104],[.81,1.19,0,0]],20);
  // Dark saddle band with thin gilt edges.
  for(const [start,end,c] of [[.162,.18,gold],[.18,.252,blue],[.252,.27,gold]]){
   torso.sweep([[start,1.154,.342,.384,c],[end,1.154,.342,.384,c]],24);
  }
  for(const side of [-1,1]){
   torso.oval(.478,1.156,side*.165,.24,.307,.129,0x914426);
   torso.oval(-.567,1.108,side*.171,.225,.311,.146,0x8a3f24);
   // Breast strap, rosette and traces leading back to the yoke.
   torso.sweep([[.205,1.142,.014,.035,wood,.343*side],[.47,1.20,.018,.039,0x782819,.296*side],[.69,1.225,.018,.04,0x782819,.247*side],[.793,1.23,.036,.041,0x782819,.141*side],[.816,1.23,.032,.042,blue,0]]);
   torso.oval(.46,1.2,.314*side,.061,.061,.018,gold);
   torso.oval(.46,1.2,.331*side,.036,.036,.01,blue);
   torso.sweep([[-1.03,1.145,.022,.024,wood,.04*side],[-.82,1.123,.022,.024,wood,.256*side],[-.52,1.11,.02,.025,wood,.335*side],[-.18,1.11,.02,.023,wood,.337*side],[.20,1.142,.02,.024,wood,.343*side]],8);
  }
  const body=torso.finish();
  const headRig=new T.Group();body.add(headRig);headRig.position.set(0,1.28,-.46);
  const face=batch('Arched neck, head and gilded bridle',headRig);
  face.sweep([[.36,1.13,.17,.19],[.465,1.30,.241,.327],[.607,1.515,.218,.29],[.70,1.686,.18,.224],[.795,1.822,.148,.17],[.915,1.903,.122,.123],[1.019,1.911,.093,.085],[1.04,1.91,0,0]],18);
  face.sweep([[.31,1.49,.025,.035,black],[.435,1.638,.073,.076,black],[.529,1.785,.08,.066,black],[.65,1.93,.074,.068,black],[.789,2.012,.067,.06,black],[.936,2.03,.037,.023,black]],12);
  for(let i=0;i<9;i++){
   const t=i/9, f=.44+t*.35,h=1.67+.43*t-.084*t*t;
   face.sweep([[f,h,.03,.033,black],[f-.026,h-.087,.044,.042,black,.049],[f-.09,h-.214,.005,.002,black,.102]],7);
  }
  face.sweep([[.833,1.903,0,0],[.875,1.883,.09,.089],[.95,1.851,.136,.162],[1.031,1.814,.146,.174,0xa25330],[1.112,1.775,.122,.144],[1.197,1.705,.099,.102],[1.289,1.629,.084,.098,0x743f32],[1.347,1.588,.097,.095,0x543838],[1.408,1.557,.082,.076,0x432f2e],[1.444,1.53,0,0,black]],16);
  // White blaze and narrow noseband.
  face.sweep([[1.093,1.987,.005,.005,ivory],[1.176,1.919,.031,.012,ivory],[1.244,1.818,.019,.013,ivory],[1.34,1.735,.012,.007,ivory],[1.36,1.724,.002,.002,ivory]]);
  face.sweep([[1.264,1.65,.098,.115,blue],[1.28,1.635,.10,.114,blue],[1.287,1.629,.10,.11,gold]],14);
  for(const side of [-1,1]){
   face.sweep([[.942,1.95,.043,.036,wood,.072*side],[.949,2.028,.047,.054,wood,.083*side],[.936,2.104,.033,.039,black,.095*side],[.968,2.18,0,0,black,.119*side]]);
   face.oval(1.092,1.845,.136*side,.031,.026,.018,black);
   face.oval(1.105,1.853,.154*side,.007,.007,.003,ivory);
   face.oval(1.386,1.596,.082*side,.024,.017,.01,black);
   face.sweep([[.925,2.02,.018,.019,blue,.096*side],[1.005,1.885,.017,.018,blue,.148*side],[1.099,1.76,.017,.017,blue,.13*side],[1.263,1.62,.017,.016,blue,.098*side],[1.317,1.574,.014,.016,blue,.097*side]],8);
   face.oval(1.012,1.875,.165*side,.028,.032,.012,gold);
   face.oval(1.317,1.574,.10*side,.023,.025,.012,gold);
  }
  face.finish().position.set(0,-1.28,.46);
  const tail=batch('Flowing tail',body);
  tail.sweep([[0,0,.034,.026,black],[-.093,-.02,.066,.059,black],[-.16,-.19,.076,.08,black],[-.16,-.48,.086,.076,black],[-.23,-.73,.083,.07,black],[-.26,-.949,.065,.051,black],[-.29,-1.052,0,0,black]]);
  const hair=tail.finish();hair.position.set(0,1.37,.727);
  const legs=[];
  for(const fore of [false,true])for(const side of [-1,1]){
   const leg=batch((fore?'Foreleg':'Hind leg')+(side===1?' left':' right'));
   const f=fore?.497:-.54, x=side*.166;
   // Sections: shoulder, elbow or stifle, knee or hock, fetlock, hoof.
   const rows=[
    [f,1.21,.108,.136],[f,1.05,.115,.16],[fore?.398:-.416,.86,.1,.126],
    [fore?.431:-.453,.75,.082,.108],[fore?.47:-.576,.61,.062,.071,wood],
    [fore?.503:-.648,.515,.057,.06,wood],[fore?.492:-.625,.454,.046,.044,wood],
    [f-.033,.268,.035,.04,wood],[f-.053,.202,.043,.047,wood],
    [f-.018,.125,.038,.047,ivory],[f,.089,.045,.051,ivory],
    [f+.009,.083,.049,.057,black],[f+.016,.009,.061,.082,black],[f+.016,.006,0,0,black]
   ].map(([z,h,w,r,c])=>[z,h,w,r,c,x]);
   leg.sweep(rows,10);
   const mesh=leg.finish(),pos=mesh.geometry.attributes.position;
   mesh.frustumCulled=false;
   legs.push({fore,side,phase:(side===1?.5:0)+(fore?.25:0),pos,rest:pos.array.slice(),mat:mesh.geometry});
  }
  addShadows(T,horse);
  let resting=false;
  function pose(distance,amount){
   if(resting&&amount===0)return;
   resting=amount===0;
   const stride=distance/1.54,bob=Math.sin(tau*stride*2)*amount;
   body.position.y=.021*bob;headRig.rotation.x=.046*bob;
   hair.rotation.z=.105*amount*Math.sin(tau*stride);
   for(const {fore,side,phase,pos,rest,mat} of legs){
    const t=(stride+phase)%1,plant=.6,s=(t-plant)/(1-plant),lift=t<plant?0:Math.sin(Math.PI*s)**2;
    const travel=amount*(t<plant?.5-t/plant:-.5+s*s*(3-2*s))*plant*1.54;
    // Stagger the resting hooves so the legs read separately in profile.
    const restStep=side*(1-amount)*(fore?.085:-.09);
    const flex=(fore?.13:-.09)*lift*amount;
    for(let k=0;k<rest.length;k+=3){
     const h=rest[k+1],factor=Math.max(0,Math.min(1,(1.1-h)/.95)),joint=Math.sin(Math.PI*factor);
     pos.array[k+1]=h+.155*lift*factor*amount+.021*bob*(1-factor);
     pos.array[k+2]=rest[k+2]-(travel+restStep)*factor-flex*joint;
    }
    pos.needsUpdate=true;mat.computeVertexNormals();
   }
  }
  return {horse,pose,poseRide:(strides,amount=1)=>pose(((strides%1+1)%1)*1.54,amount)};
 }

})(window);
