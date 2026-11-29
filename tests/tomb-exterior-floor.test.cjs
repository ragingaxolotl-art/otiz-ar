const test=require('node:test'),assert=require('node:assert/strict'),C=require('../tomb-terrain-core.js'),F=require('../tomb-transport.js');
function terrain(x,z,maxY=Infinity){const p=F.toExterior(x,z),h=F.anchor.y+C.terrainHeight(p.x,p.z,C.integratedCut);return h<=maxY+.04?h:NaN;}
test('the diagonal practice-to-tunnel route retains its actual visible ground beside the stair entrance',()=>{
 const start={x:-28,z:-52},end={x:2.45,z:-15.7};let samples=0;
 for(let i=0;i<=1000;i++){const t=i/1000,x=start.x+(end.x-start.x)*t,z=start.z+(end.z-start.z)*t,p=F.toExterior(x,z);if(C.inCut(p.x,p.z,C.integratedCut))continue;const h=terrain(x,z);assert(Number.isFinite(h),x+','+z);assert(h>4.8);samples++;}assert(samples>900);
 for(const[x,z]of[[0,-21.1],[-2.07975,-21.1],[1.2,-20],[3.7,-20]])assert(Math.abs(terrain(x,z)-4.96)<1e-7,'Supported ground at '+[x,z]);
});
test('terrain support agrees with both triangles of the rendered terrain grid',()=>{
 const cut=C.integratedCut,{xs,zs}=C.groundGrid(cut);for(const[x,z]of[[30.4,35.7],[-36.8,14.9],[4.5,49.3]]){const x0=xs.filter(v=>v<=x).at(-1),x1=xs.find(v=>v>x),z0=zs.filter(v=>v<=z).at(-1),z1=zs.find(v=>v>z),u=(x-x0)/(x1-x0),v=(z-z0)/(z1-z0),a=C.groundHeight(x0,z0),b=C.groundHeight(x1,z0),c=C.groundHeight(x0,z1),d=C.groundHeight(x1,z1),expected=u+v<=1?a*(1-u-v)+b*u+c*v:b*(1-v)+c*(1-u)+d*(u+v-1);assert(Math.abs(C.terrainHeight(x,z,cut)-expected)<1e-10);}
});
test('the terrain leaves the real stair treads open and cannot replace underground room floors',()=>{
 for(const z of[-20.7375,-15.8625])assert(Number.isNaN(terrain(2.45,z)),'Real stair support must win');
 assert(Number.isNaN(terrain(2.45,-15,2)),'Do not stand on overhead terrain in the corridor');assert(Number.isNaN(terrain(3,-6,.7)),'Do not replace the antechamber floor');
 assert.equal(C.integratedCut.halfWidth,.99);assert.equal(C.integratedCut.maxZ,3.6);assert.equal(C.integratedCut.minZ,-2.32);
});
