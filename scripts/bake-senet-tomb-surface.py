"""Repeat the source model's unmarked top tile; retain its frame, drawer and sides."""
from pathlib import Path
import json,struct,hashlib,shutil,copy
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
tex=(ROOT/'assets/egypt/senet-layouts/tut-345.png').read_bytes();report=[]
for rel in ['assets/egypt/models/senet.glb','paper-inventory/models/senet.glb']:
 p=ROOT/rel;base=ROOT/'outputs/senet-layout-release/originals'/rel;base.parent.mkdir(parents=True,exist_ok=True)
 if not base.exists():shutil.copy2(ROOT/'assets/egypt/models/senet-original-box.glb' if (ROOT/'assets/egypt/models/senet-original-box.glb').exists() else p,base)
 raw=base.read_bytes();jn=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+jn]);bn=struct.unpack_from('<I',raw,20+jn)[0];data=bytearray(raw[28+jn:28+jn+bn]);original_data=bytes(data)
 def read(i):
  a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];dim={'VEC2':2,'VEC3':3,'VEC4':4,'SCALAR':1}[a['type']];dt={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']];size=np.dtype(dt).itemsize
  return np.ndarray((a['count'],dim),dtype=dt,buffer=original_data,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dim*size),size)).copy()
 def view(payload,target=None):
  while len(data)%4:data.append(0)
  v={'buffer':0,'byteOffset':len(data),'byteLength':len(payload)}
  if target:v['target']=target
  data.extend(payload);doc['bufferViews'].append(v);return len(doc['bufferViews'])-1
 def acc(vals,fmt,component,kind,count,lo=None,hi=None):
  a={'bufferView':view(struct.pack('<'+fmt*len(vals),*vals),34963 if kind=='SCALAR' else 34962),'componentType':component,'count':count,'type':kind}
  if lo is not None:a.update(min=lo,max=hi)
  doc['accessors'].append(a);return len(doc['accessors'])-1
 def primitive(positions,uvs,material,indices=None,normals=None):
  ar=np.array(positions).reshape(-1,3);count=len(ar)
  return {'attributes':{'POSITION':acc(ar.ravel().tolist(),'f',5126,'VEC3',count,ar.min(0).tolist(),ar.max(0).tolist()),'NORMAL':acc(normals or [0,1,0]*count,'f',5126,'VEC3',count),'TEXCOORD_0':acc(uvs,'f',5126,'VEC2',count)},'indices':acc(indices or list(range(count)),'H',5123,'SCALAR',len(indices or list(range(count)))),'material':material,'mode':4}
 def mesh_node(name,prims,extra=None):
  doc['meshes'].append({'name':name,'primitives':prims});node={'name':name,'mesh':len(doc['meshes'])-1}
  if extra:node['extras']=extra
  doc['nodes'].append(node);doc['nodes'][2]['children'].append(len(doc['nodes'])-1)
 source=doc['meshes'][14]['primitives'][0];v=read(source['attributes']['POSITION']);w=np.column_stack([v[:,0]*100,v[:,2]*100,-v[:,1]*100]);uv=read(source['attributes']['TEXCOORD_0']);idx=read(source['indices']).reshape(-1,3);tris=w[idx]
 # Remove only the old top-grid interior. The original outer rim and every lower face remain.
 interior=(np.abs(tris[:,:,0]).max(1)<=600.01)&(np.abs(tris[:,:,2]).max(1)<=150.01)&(tris[:,:,1].min(1)>70)
 kept=idx[~interior].ravel().tolist();source['indices']=acc(kept,'H',5123,'SCALAR',len(kept))
 tile=((tris[:,:,0].min(1)>=-396.01)&(tris[:,:,0].max(1)<=-303.99)&(tris[:,:,2].min(1)>=-150.01)&(tris[:,:,2].max(1)<=-53.99)&(np.abs(tris[:,:,1]-87.2).max(1)<.1))
 template=idx[tile];assert len(template)==2,template
 positions=[];uvs=[]
 for row in range(3):
  for col in range(10):
   for t in template:
    for vi in t:
     x,y,z=w[vi];x0=-600+120*col+(4 if col else 0);x1=-600+120*(col+1)-(4 if col<9 else 0);z0=-150+100*row+(4 if row else 0);z1=-150+100*(row+1)-(4 if row<2 else 0);positions.extend([x0+(x+396)/92*(x1-x0),87.3,z0+(z+150)/96*(z1-z0)]);uvs.extend(uv[vi].tolist())
 mesh_node('Repeated_Original_Top_Tiles',[primitive(positions,uvs,4)])
 # Raised dividers use the original top-rail wood material and UV swatch.
 rails=[];railuv=[];railnorm=[]
 def box(x0,x1,z0,z1):
  y0,y1=87.3,100
  faces=[([(x0,y1,z0),(x1,y1,z1),(x1,y1,z0),(x0,y1,z0),(x0,y1,z1),(x1,y1,z1)],(0,1,0)), ([(x0,y0,z0),(x1,y1,z0),(x1,y0,z0),(x0,y0,z0),(x0,y1,z0),(x1,y1,z0)],(0,0,-1)), ([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y0,z1),(x1,y1,z1),(x0,y1,z1)],(0,0,1)), ([(x0,y0,z0),(x0,y0,z1),(x0,y1,z1),(x0,y0,z0),(x0,y1,z1),(x0,y1,z0)],(-1,0,0)), ([(x1,y0,z0),(x1,y1,z1),(x1,y0,z1),(x1,y0,z0),(x1,y1,z0),(x1,y1,z1)],(1,0,0))]
  for verts,n in faces:
   for i,pt in enumerate(verts):rails.extend(pt);railnorm.extend(n);railuv.extend([.386+(i%2)*.004,.58+(i%3)*.02])
 for z in [-50,50]:box(-600,600,z-4,z+4)
 for i in range(1,10):
  x=-600+i*120
  for a,b in [(-150,-54),(-46,46),(54,150)]:box(x-4,x+4,a,b)
 mesh_node('Repeated_Original_Top_Dividers',[primitive(rails,railuv,4,normals=railnorm)])
 doc['images'].append({'bufferView':view(tex),'mimeType':'image/png','name':'Transparent Carter 345 symbol layer'})
 doc.setdefault('samplers',[]).append({'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071});doc['textures'].append({'source':len(doc['images'])-1,'sampler':len(doc['samplers'])-1})
 doc['materials'].append({'name':'M_Tutankhamun_345_Surface','pbrMetallicRoughness':{'baseColorTexture':{'index':len(doc['textures'])-1},'metallicFactor':0,'roughnessFactor':.86},'alphaMode':'BLEND','doubleSided':False})
 overlay=primitive([-600,87.5,-150,600,87.5,-150,600,87.5,150,-600,87.5,150],[0,0,1,0,1,1,0,1],len(doc['materials'])-1,indices=[0,2,1,0,3,2])
 mesh_node('Carter_345_Teaching_Surface',[overlay],{'layout':'tut-345','source':'https://www-griffith.ames.ox.ac.uk/gri/carter/345-c345-05.html','note':'Transparent original symbol redraw on duplicated source-model top tiles; original box, drawer, frame and side textures retained.'})
 doc['asset']['extras']['modifications']='Original lower box, drawer, frame, side textures and pawn geometry retained. Replaced only the top-grid interior with thirty copies of an unmarked original model tile and matching raised dividers. Transparent symbol layer follows Carter 345 card 05. Wood palette matches the supplied model; it is not a facsimile of the historical ebony-and-ivory object.'
 while len(data)%4:data.append(0)
 doc['buffers'][0]['byteLength']=len(data);j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);result=struct.pack('<III',0x46546c67,2,12+8+len(j)+8+len(data))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(data),0x004e4942)+data;p.write_bytes(result)
 if rel=='assets/egypt/models/senet.glb':
  shutil.copy2(base,ROOT/'assets/egypt/models/senet-original-box.glb')
  blank=copy.deepcopy(doc);last=len(blank['nodes'])-1;blank['nodes'][2]['children'].remove(last);blank['nodes'].pop();blank['meshes'].pop();blank['materials'].pop();blank['textures'].pop();blank['images'].pop();blank['samplers'].pop()
  blank['asset']['extras']['modifications']='Blank 30-square playing grid made by repeating an unmarked original top tile. Source box, drawer, frame and side materials retained. No symbols on the playing surface. Original preserved separately for a future Twenty Squares adaptation.'
  bj=json.dumps(blank,separators=(',',':')).encode();bj+=b' '*((-len(bj))%4)
  (ROOT/'assets/egypt/models/senet-blank-30.glb').write_bytes(struct.pack('<III',0x46546c67,2,12+8+len(bj)+8+len(data))+struct.pack('<II',len(bj),0x4e4f534a)+bj+struct.pack('<II',len(data),0x004e4942)+data)
 report.append({'path':rel,'bytes':len(result),'sha256':hashlib.sha256(result).hexdigest(),'originalSha256':hashlib.sha256(raw).hexdigest(),'repeatedTileTriangles':int(len(template)),'retainedOriginalBoardTriangles':len(kept)//3,'removedInteriorTriangles':int(interior.sum())})
(ROOT/'assets/egypt/senet-layouts/model-update.json').write_text(json.dumps({'description':'Repeated original top tiles and transparent Carter-345 symbol layer; rest of source model retained','source':'https://www-griffith.ames.ox.ac.uk/gri/carter/345-c345-05.html','modelCredit':'Fisherowski','license':'CC BY 4.0','files':report},indent=2)+'\n');print(json.dumps(report,indent=2))
