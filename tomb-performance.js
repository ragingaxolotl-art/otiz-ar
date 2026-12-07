/* Runtime graphics choices; the saved character and artifact assets stay intact. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TombPerformance=api;})(typeof window==='object'?window:globalThis,function(){'use strict';
 const key='tomb-graphics-v1',valid=value=>['auto','low','high'].includes(value);
 function preference(storage,search=''){let value;try{value=new URLSearchParams(search).get('graphics');if(valid(value))return value;value=storage?.getItem(key);}catch{}return valid(value)?value:'auto';}
 function profile(mode='auto',device={}){const low=mode==='low'||mode!=='high'&&(/CrOS/i.test(device.userAgent||'')||device.deviceMemory>0&&device.deviceMemory<=4);return low?{id:'low',label:'Chromebook / faster',pixelRatio:.75,maxPixels:900000,textureSize:1024,selectionInterval:100,shadows:false,anisotropy:1,walkDetail:false}:{id:'high',label:'Detailed',pixelRatio:1.5,maxPixels:Infinity,textureSize:Infinity,selectionInterval:0,shadows:true,anisotropy:8,walkDetail:true};}
 function pixelRatio(settings,width,height,dpr=1){return Math.max(.25,Math.min(Number.isFinite(dpr)&&dpr>0?dpr:1,settings.pixelRatio,Math.sqrt(settings.maxPixels/Math.max(1,width*height))));}
 function create({renderer,scene,device={},storage=null,search='',onChange=()=>{},prepareGeometry=()=>{},resizeImage=typeof createImageBitmap==='function'?(image,w,h)=>createImageBitmap(image,{resizeWidth:w,resizeHeight:h,resizeQuality:'high',colorSpaceConversion:'none',premultiplyAlpha:'none'}):null}){
  let mode=preference(storage,search),settings=profile(mode,device);const materials=new Set(),images=new WeakMap();renderer.userData=renderer.userData||{};
  function prepareTexture(texture){
   const source=texture.source;if(!source)return Promise.resolve();let state=images.get(source);if(!state){state={original:source.data,textures:new Set(),small:null,pending:null};images.set(source,state);}state.textures.add(texture);
   function use(image){if(source.data===image)return;source.data=image;for(const t of state.textures)t.needsUpdate=true;}
   if(settings.id==='high'){use(state.original);return Promise.resolve();}
   const image=state.original,w=image?.width,h=image?.height;if(!resizeImage||!w||!h||image.data||Math.max(w,h)<=settings.textureSize)return Promise.resolve();
   if(state.small){use(state.small);return Promise.resolve();}
   if(!state.pending){const ratio=settings.textureSize/Math.max(w,h);state.pending=resizeImage(image,Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio))).then(bitmap=>{state.small=bitmap;if(settings.id==='low')use(bitmap);}).catch(()=>{}).finally(()=>{state.pending=null;});}
   return state.pending;
  }
  function prepare(root){const jobs=[];root.traverse(o=>{if(!o.isMesh)return;if(!o.isSkinnedMesh&&!o.isInstancedMesh&&!Object.values(o.geometry?.morphAttributes||{}).some(a=>a.length))o.frustumCulled=true;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;materials.add(m);for(const slot of ['map','normalMap','roughnessMap','metalnessMap']){const texture=m[slot];if(!texture)continue;const value=Math.min(settings.anisotropy,renderer.capabilities.getMaxAnisotropy());if(texture.anisotropy!==value){texture.anisotropy=value;texture.needsUpdate=true;}jobs.push(prepareTexture(texture));}}});jobs.push(prepareGeometry(root));return Promise.all(jobs);}
  function resize(width,height){renderer.setPixelRatio(pixelRatio(settings,width,height,device.devicePixelRatio));}
  function apply(){renderer.userData.graphicsQuality=settings.id;renderer.userData.textureAnisotropy=settings.anisotropy;const shadowChanged=renderer.shadowMap.enabled!==settings.shadows;renderer.shadowMap.enabled=settings.shadows;prepare(scene);if(shadowChanged)for(const m of materials)m.needsUpdate=true;onChange({mode,...settings});}
  function set(value){if(!valid(value))return false;mode=value;settings=profile(mode,device);try{storage?.setItem(key,value);}catch{}apply();return true;}
  apply();return{resize,prepare,set,get mode(){return mode;},get settings(){return settings;}};
 }
 return{key,preference,profile,pixelRatio,create};
});
