"""Separate the supplied golden chariot; retain its surface, UVs and assembled shape.

Run with the project's temporary model Python environment (numpy/Pillow).
The six semantic cuts are teaching joints, not recovered archaeological joins.
"""
from pathlib import Path
import copy, hashlib, io, json, struct, sys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[1]) if len(sys.argv)>1 else Path('/Users/guardh/Downloads/Meshy_AI_Golden_Pharaoh_Chariot_20261129_texture.glb')
raw=SOURCE.read_bytes(); jn=struct.unpack_from('<I',raw,12)[0]
source=json.loads(raw[20:20+jn]); binary=raw[28+jn:]
def read(i):
    a=source['accessors'][i]; v=source['bufferViews'][a['bufferView']]
    dim={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']]; dt={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]
    return np.frombuffer(binary,dtype=dt,count=a['count']*dim,offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,dim).copy()
prim=source['meshes'][0]['primitives'][0]
p=read(prim['attributes']['POSITION']); uv=read(prim['attributes']['TEXCOORD_0']); normal=read(prim['attributes']['NORMAL']); faces=read(prim['indices']).reshape(-1,3)
c=p[faces].mean(1); x,y,z=c.T; r=np.hypot(y+.175,z-.59)
ids=np.zeros(len(faces),dtype=int)
ids[(z<-.25)|((z<.08)&(y<.065-.32*z))]=4
ids[((z<-.90)&(y>.30))|((z<-.58)&(y>.35))]=5
ids[(r<.038)|((np.abs(x)>.39)&(np.abs(x)<.65))]=1
wheel=(np.abs(x)>.65)&(np.abs(x)<.80)&(r>=.038)
ids[wheel&(x<0)]=2; ids[wheel&(x>0)]=3
# Axle end caps beyond the wheel hubs stay with the axle.
ids[np.abs(x)>=.80]=1
names=['basket','axle','left-wheel','right-wheel','shaft','yoke']
titles=['Passenger basket','Axle','Left wheel','Right wheel','Shaft','Harness head']
doc={'asset':{'version':'2.0','generator':'Field Lab source-preserving chariot partition', 'extras':{'sourceFile':SOURCE.name,'sourceSha256':hashlib.sha256(raw).hexdigest(),'note':'User-supplied Meshy AI model. Six approximate teaching partitions; not archaeological joints.'}},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'Golden_Pharaoh_Chariot','children':[]}],'meshes':[],'materials':copy.deepcopy(source['materials']),'textures':copy.deepcopy(source['textures']),'images':[],'samplers':copy.deepcopy(source.get('samplers',[])),'buffers':[{'byteLength':0}],'bufferViews':[],'accessors':[]}
data=bytearray()
def view(b,target=None):
    data.extend(b'\0'*((-len(data))%4)); v={'buffer':0,'byteOffset':len(data),'byteLength':len(b)}
    if target:v['target']=target
    doc['bufferViews'].append(v); data.extend(b); return len(doc['bufferViews'])-1
def acc(a,kind):
    a=np.ascontiguousarray(a); d={'bufferView':view(a.tobytes(),34963 if kind=='SCALAR' else 34962),'componentType':5125 if kind=='SCALAR' else 5126,'count':len(a),'type':kind}
    if kind=='VEC3':d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
    doc['accessors'].append(d);return len(doc['accessors'])-1
report=[]
for k,name in enumerate(names):
    ff=faces[ids==k]; used,fi=np.unique(ff,return_inverse=True); pp=p[used]; uu=uv[used]; nn=normal[used]
    # UV-aware clustering reduces dense generated tessellation without merging atlas seams.
    key=np.column_stack([np.round(pp/.0075),np.floor(uu/.04)])
    _,first,mapping=np.unique(key,axis=0,return_index=True,return_inverse=True)
    counts=np.bincount(mapping)
    def average(a):return np.column_stack([np.bincount(mapping,weights=a[:,i])/counts for i in range(a.shape[1])]).astype('<f4')
    vp=average(pp); vt=average(uu); vn=average(nn); vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-9)
    out=mapping[fi].reshape(-1,3); keep=(out[:,0]!=out[:,1])&(out[:,1]!=out[:,2])&(out[:,0]!=out[:,2]); out=out[keep].astype('<u4')
    center=(vp.min(0)+vp.max(0))/2
    attrs={'POSITION':acc(vp-center,'VEC3'),'NORMAL':acc(vn,'VEC3'),'TEXCOORD_0':acc(vt,'VEC2')}
    doc['meshes'].append({'name':name,'primitives':[{'attributes':attrs,'indices':acc(out.ravel(),'SCALAR'),'material':0,'mode':4}]})
    doc['nodes'][0]['children'].append(len(doc['nodes']));doc['nodes'].append({'name':name,'mesh':k,'translation':center.tolist(),'extras':{'partId':'chariot-'+name,'label':titles[k]}})
    report.append({'id':'chariot-'+name,'node':name,'name':titles[k],'sourceTriangles':len(ff),'webTriangles':len(out),'vertices':len(vp),'center':center.tolist(),'bounds':[vp.min(0).tolist(),vp.max(0).tolist()]})
for i,im in enumerate(source['images']):
    v=source['bufferViews'][im['bufferView']]; image=Image.open(io.BytesIO(binary[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))
    image.thumbnail((2048,2048) if i==0 else (1024,1024),Image.Resampling.LANCZOS)
    b=io.BytesIO(); image.convert('RGB').save(b,format='JPEG',quality=92 if i==0 else 94)
    doc['images'].append({'name':['Original gold surface','Original roughness and metalness','Original normals'][i],'mimeType':'image/jpeg','bufferView':view(b.getvalue())})
data.extend(b'\0'*((-len(data))%4));doc['buffers'][0]['byteLength']=len(data)
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
glb=struct.pack('<III',0x46546c67,2,28+len(js)+len(data))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(data),0x004e4942)+data
for target in ['assets/egypt/models/chariot-ai.glb','paper-inventory/models/chariot-ai.glb']:(ROOT/target).write_bytes(glb)
metadata={'title':'Golden chariot · collect and assemble','sourceUpload':SOURCE.name,'sourceSha256':hashlib.sha256(raw).hexdigest(),'creator':'Teacher-supplied Meshy AI','licenseStatus':'User-supplied model; no Creative Commons license supplied or asserted.','dateAdded':'2026-11-29','webBytes':len(glb),'sourceTriangles':len(faces),'webTriangles':sum(r['webTriangles'] for r in report),'derivativeChanges':'Six separately named editable mesh parts. UV-aware vertex clustering; original maps resized for web delivery. No replacement geometry. Original assembled coordinates retained.','provenance':'AI-generated teaching reconstruction; precise ancient object, dimensions and details unverified. Teaching cuts and assembly order are approximate.','placement':'Antechamber equipment area, separated for this collection activity; exact ancient positions are not claimed.','parts':report}
wheel=next(r for r in report if r['node']=='left-wheel'); diameter=wheel['bounds'][1][1]-wheel['bounds'][0][1]
metadata['scaleCalibration']={'referenceObject':'Carter 122, decorated chariot','source':'https://www.griffith.ox.ac.uk/gri/4tutchar.html','referenceNotebook':'TAA i.3.8.17','referenceWheelDiameterMetres':.92,'sourceWheelDiameter':diameter,'gameMetresPerSourceUnit':.92/diameter,'method':'Uniform runtime scale applied to tomb, staged and assembled parts.','limitation':'Wheel-calibrated scale; supplied AI proportions and details remain approximate.'}
metadata['bookArtwork']={'creator':'PixelLab','record':'assets/egypt/chariot-icons/credits.json'}
(ROOT/'assets/egypt/models/chariot-ai.source.json').write_text(json.dumps(metadata,indent=2)+'\n')
print(json.dumps({'bytes':len(glb),'triangles':metadata['webTriangles'],'parts':report},indent=2))
