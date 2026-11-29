// Approximation of the Met's tinted ivory gaming sticks (19.2.19–27a,b).
// Based on 19.2.19's 12.7 × 1.4 × 0.7 cm proportions, with stylised carved ends.
export function createSenetStick(T){
 const group=new T.Group();group.name='Ivory gaming stick · museum-based teaching model';
 const ivory=new T.MeshStandardMaterial({color:0xe0c89c,roughness:.7});
 const dark=new T.MeshStandardMaterial({color:0x5d4029,roughness:1});
 const textureCanvas=document.createElement('canvas');textureCanvas.width=128;textureCanvas.height=512;
 const ctx=textureCanvas.getContext('2d');ctx.fillStyle='#a84f31';ctx.fillRect(0,0,128,512);
 let seed=19;const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
 for(let i=0;i<180;i++){ctx.strokeStyle=i%3?'#d3a67288':'#773f2566';ctx.lineWidth=1+rand()*2;ctx.beginPath();const x=rand()*128,y=rand()*512;ctx.moveTo(x,y);ctx.lineTo(x+(rand()-.5)*5,y+15+rand()*100);ctx.stroke();}
 const red=new T.MeshStandardMaterial({map:new T.CanvasTexture(textureCanvas),roughness:.8,color:0xffffff});
 const sections=[[-.31,.027],[-.28,.035],[-.2,.039],[.22,.039],[.29,.035],[.33,.025],[.345,.006]],vertices=[],indices=[];
 const steps=14;
 for(const[z,width]of sections)for(let j=0;j<=steps;j++){const angle=j*Math.PI/steps;vertices.push(Math.cos(angle)*width,-Math.sin(angle)*.026,z);}
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<steps;j++){const a=i*(steps+1)+j,b=a+steps+1;indices.push(a,b,a+1,a+1,b,b+1);}
 for(let i=0;i<sections.length-1;i++){const a=i*(steps+1),b=a+steps+1;indices.push(a,a+steps,b,a+steps,b+steps,b);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();
 const body=new T.Mesh(geometry,ivory);group.add(body);
 const face=new T.Mesh(new T.PlaneGeometry(.066,.55),red);face.rotation.x=-Math.PI/2;face.position.set(0,.001,0);group.add(face);group.userData.redFace=face;
 function oval(material,x,y,z,sx,sy,sz){const o=new T.Mesh(new T.SphereGeometry(1,12,8),material);o.scale.set(sx,sy,sz);o.position.set(x,y,z);group.add(o);return o;}
 // Low relief jackal head, long muzzle, paired ears, and incised eyes.
 oval(ivory,0,.002,-.315,.029,.015,.039);oval(ivory,0,-.003,-.357,.017,.011,.036);
 for(const x of[-.018,.018]){const ear=new T.Mesh(new T.ConeGeometry(.009,.045,3),ivory);ear.position.set(x,.015,-.289);ear.rotation.x=-.24;group.add(ear);oval(dark,x*.86,.012,-.327,.0038,.002,.005);}
 oval(dark,0,-.002,-.39,.008,.004,.003);
 // Fingernail reference at the opposite rounded end, visibly cut into the ivory tip.
 const nail=new T.Mesh(new T.TorusGeometry(.018,.0015,4,18,Math.PI),dark);nail.rotation.x=-Math.PI/2;nail.position.set(0,.002,.313);group.add(nail);
 group.userData.source='https://www.metmuseum.org/art/collection/search/544500';
 const pickZone=new T.Mesh(new T.BoxGeometry(.23,.1,.88),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}));pickZone.name='Casting stick touch target';group.add(pickZone);
 return group;
}
