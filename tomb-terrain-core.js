(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ExteriorCore=api;})(typeof window!=='undefined'?window:this,function(){
 'use strict';
 const site={entrance:{x:0,z:0},neighbor:{x:10,z:-23,y:2.621},clearing:{x:0,z:49,width:40,length:30},bounds:{minX:-92,maxX:92,minZ:-34,maxZ:128},stairDrop:3.805};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 function noise(x,z){return Math.sin(x*.173+Math.sin(z*.131)*1.7)*.48+Math.sin(x*.349-z*.271)*.25+Math.cos(z*.617+x*.097)*.15;}
 function groundHeight(x,z){
  const front=43+Math.sin(x*.045)*3+Math.sin(x*.137)*1.2;
  const cliff=20*smooth(front-1.8,front+3.1,-z);
  const rear=24*smooth(54,118,-z);
  const peak=35*Math.exp(-((x-28)**2/1150+(z+112)**2/1300));
  const side=(13+6*Math.sin(z*.018))*smooth(34,91,Math.abs(x));
  const uphill=2.621*smooth(0,23,-z);
  const neighborRise=8*Math.exp(-((x-10)**2/68+(z+31)**2/75))*smooth(22,29,-z);
  let h=uphill+cliff+rear+peak+side+neighborRise+noise(x,z)*(.045+side*.06+cliff*.035);
  // Keep the documented stair-head and adjacent foreland at a shared datum.
  const near=1-smooth(8,18,Math.hypot(x,z));h*=1-near;
  const work=(1-smooth(18,24,Math.abs(x)))*(1-smooth(13,19,Math.abs(z-49)));
  h=h*(1-work)+noise(x,z)*.018*work;
  const kv9=1-smooth(3.5,6,Math.hypot(x-10,z+23));h=h*(1-kv9)+2.621*kv9;
  return h;
 }
 function pit(x,z){return Math.abs(x)<1.38&&z>-5.85&&z<3.45;}
 function floorAt(x,z){if(!pit(x,z))return groundHeight(x,z);if(z>2.9)return 0;if(z< -2.71)return-site.stairDrop;return-Math.min(16,Math.floor((2.9-z)/.350625)+1)*site.stairDrop/16;}
 const defaultCut={halfWidth:1.5,minZ:-5.85,maxZ:3.45},integratedCut={halfWidth:.99,minZ:-2.32,maxZ:3.6},grids=new Map();
 function groundGrid(cut=defaultCut){const key=JSON.stringify(cut);if(grids.has(key))return grids.get(key);const xs=[],zs=[];for(let x=-160;x<=160;x+=2)xs.push(x);for(let z=-170;z<=160;z+=2)zs.push(z);xs.push(-cut.halfWidth,cut.halfWidth);zs.push(cut.minZ,cut.maxZ);const grid={xs:[...new Set(xs)].sort((a,b)=>a-b),zs:[...new Set(zs)].sort((a,b)=>a-b)};grids.set(key,grid);return grid;}
 function inCut(x,z,cut=defaultCut){return Math.abs(x)<cut.halfWidth&&z>cut.minZ&&z<cut.maxZ;}
 function terrainHeight(x,z,cut=defaultCut){
  if(inCut(x,z,cut))return NaN;const{xs,zs}=groundGrid(cut);
  function cell(values,v){let lo=0,hi=values.length-1;if(v<values[0]||v>values[hi])return-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(values[mid]<=v)lo=mid;else hi=mid;}return lo;}
  const i=cell(xs,x),j=cell(zs,z);if(i<0||j<0)return NaN;const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1],u=(x-x0)/(x1-x0),v=(z-z0)/(z1-z0),a=groundHeight(x0,z0),b=groundHeight(x1,z0),c=groundHeight(x0,z1),d=groundHeight(x1,z1);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
 }
 function footprint(item,x,z,yaw,padding=0){
  const w=item.footprint[0]+padding*2,l=item.footprint[1]+padding*2,c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
  return{minX:x-(w*c+l*s)/2,maxX:x+(w*c+l*s)/2,minZ:z-(w*s+l*c)/2,maxZ:z+(w*s+l*c)/2};
 }
 const intersects=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
 function insideWork(box){const c=site.clearing;return box.minX>=c.x-c.width/2&&box.maxX<=c.x+c.width/2&&box.minZ>=c.z-c.length/2&&box.maxZ<=c.z+c.length/2;}
 return{site,clamp,smooth,noise,groundHeight,floorAt,pit,defaultCut,integratedCut,groundGrid,inCut,terrainHeight,footprint,intersects,insideWork};
});
