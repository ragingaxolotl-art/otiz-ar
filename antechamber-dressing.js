/* Approximate provision-case scenery after Burton 0009/0010; existing finds stay collectible. */
(function(root){'use strict';root.AntechamberDressing={create({T,scene}){
 const group=new T.Group();group.name='Antechamber provision cases · approximate Carter 62 group';scene.add(group);const solids=[];
 const ivory=new T.MeshStandardMaterial({color:0xd8cfac,roughness:.95}),seam=new T.MeshStandardMaterial({color:0x887b5c,roughness:1});
 // Separate lids and dark seams give the pale oval wooden meat cases their stacked silhouette.
 for(let row=0;row<4;row++)for(let col=0;col<6-row;col++){
  const x=2.9+col*.43+row*.17,y=.6+row*.23,z=-3.05+(col%2)*.07;
  const base=new T.Mesh(new T.SphereGeometry(1,16,10),ivory);base.scale.set(.245,.12,.34);base.position.set(x,y+.12,z);base.rotation.y=(col%3-1)*.19;base.castShadow=base.receiveShadow=true;group.add(base);
  const lid=base.clone();lid.scale.y=.035;lid.position.y=y+.18;group.add(lid);
  const band=new T.Mesh(new T.TorusGeometry(1,.018,4,24),seam);band.rotation.x=Math.PI/2;band.scale.set(.235,.325,.8);band.position.set(x,y+.16,z);group.add(band);
 }
 // Keep scenery behind the couch-front line and the walking aisle clear.
 const light=new T.PointLight(0xffdf9b,6,7,2);light.position.set(3.1,2.8,-4.1);group.add(light);
 return{group,solids};
}};})(window);
