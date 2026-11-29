"""Render source references for PixelLab. Published book icons are PixelLab outputs."""
from pathlib import Path
import struct,json,io
import numpy as np
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1];raw=(R/'assets/egypt/models/chariot-ai.glb').read_bytes();jn=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+jn]);data=raw[28+jn:]
def read(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dim={'VEC2':2,'VEC3':3,'SCALAR':1}[a['type']];return np.frombuffer(data,dtype='<f4' if a['componentType']==5126 else '<u4',offset=v.get('byteOffset',0),count=a['count']*dim).reshape(-1,dim)
v=d['bufferViews'][d['images'][0]['bufferView']];tex=np.array(Image.open(io.BytesIO(data[v['byteOffset']:v['byteOffset']+v['byteLength']])).convert('RGB'))
allparts=[]
for n in d['nodes'][1:]:
 p=d['meshes'][n['mesh']]['primitives'][0];ix=read(p['indices']).reshape(-1,3);allparts.append((n['name'],read(p['attributes']['POSITION'])+n['translation'],read(p['attributes']['NORMAL']),read(p['attributes']['TEXCOORD_0']),ix))
for name,entries in [('chariot-ai',allparts)]+[('chariot-'+e[0],[e]) for e in allparts]:
 view=np.array([2.2,1.4,-3.2]) if 'wheel' not in name else np.array([3.,1.,1.]);view/=np.linalg.norm(view);right=np.cross([0,1,0],view);right/=np.linalg.norm(right);up=np.cross(view,right);basis=np.column_stack([right,up,view]);verts=np.concatenate([e[1]@basis for e in entries]);lo=verts.min(0);hi=verts.max(0);s=216/max(hi[:2]-lo[:2]);center=(lo+hi)/2
 im=Image.new('RGBA',(256,256));draw=ImageDraw.Draw(im);polygons=[]
 for _,p,n,uv,ix in entries:
  q=p@basis;xy=(q[:,:2]-center[:2])*s+[128,128];xy[:,1]=256-xy[:,1];tt=uv[ix].mean(1);tx=np.clip((tt[:,0]*(tex.shape[1]-1)).astype(int),0,tex.shape[1]-1);ty=np.clip((tt[:,1]*(tex.shape[0]-1)).astype(int),0,tex.shape[0]-1);light=.55+.55*np.maximum(0,n[ix].mean(1)@np.array([-.4,.7,-.6]));colors=np.clip(tex[ty,tx]*light[:,None],0,255).astype('u1');tri=xy[ix];depth=q[ix,2].mean(1)
  polygons.extend(zip(depth,tri,colors))
 polygons.sort(key=lambda x:x[0])
 for _,tri,col in polygons:draw.polygon([tuple(x) for x in tri],fill=tuple(map(int,col))+(255,))
 im=im.resize((128,128),Image.Resampling.LANCZOS)
 folder=R/'outputs/chariot-icon-references';folder.mkdir(parents=True,exist_ok=True);im.save(folder/(name+'.png'))
print('Rendered seven source-model inventory illustrations')
