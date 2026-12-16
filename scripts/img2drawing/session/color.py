"""Color vector strokes for DrawingSession. Geometry lives in stroke.points,
commands and keyforms in stroke metadata. Both participate in the history.
No texture, raster import or image-reference operation exists in this profile."""
import re,json,math
from pathlib import Path
from .drawing_session import DrawingSession
N={'M':2,'L':2,'C':6,'Q':4,'Z':0}
def path(d):
    tok=re.findall(r'[MLQCZ]|-?(?:\d*\.)?\d+',d)
    if ''.join(tok)!=re.sub(r'[\s,]','',d):raise ValueError(d)
    steps='';pts=[];i=0
    while i<len(tok):
        op=tok[i];i+=1
        if op not in N:raise ValueError(d)
        steps+=op
        pts.extend(map(float,tok[i:i+N[op]]));i+=N[op]
    if not steps.startswith('M') or i!=len(tok):raise ValueError(d)
    return steps,pts

def encode(cmd,pts,precision=4):
    i=0;chunks=[]
    for op in cmd:
        chunks.append(op+' '.join(str(round(x,precision)) for x in pts[i:i+N[op]])); i+=N[op]
    if i!=len(pts):raise ValueError('Stroke command topology changed')
    return ''.join(chunks)

def lin(x,y,u,v,*cs):return ['L',x,y,u,v,*cs]
def rad(x,y,rx,ry,*cs):return ['R',x,y,rx,ry,*cs]
def oval(x,y,a,b):
    k=.55228475
    return f'M{x-a} {y}C{x-a} {y-b*k} {x-a*k} {y-b} {x} {y-b}C{x+a*k} {y-b} {x+a} {y-b*k} {x+a} {y}C{x+a} {y+b*k} {x+a*k} {y+b} {x} {y+b}C{x-a*k} {y+b} {x-a} {y+b*k} {x-a} {y}Z'

class ColorSession(DrawingSession):
    """Use a batch to author a registered stack of vector parts."""
    def begin_color(self,notes):
        self._oid=self.observe(notes)
        self._parts=[];self._marks=[];self._names=set()
    def part(self,name,owner='face',**rig):
        if name in [a['name'] for a in self._parts]: raise ValueError(name)
        self._parts.append(dict(name=name,owner=owner,**rig))
    def paint(self,d,fill=None,line=None,width=1,*,alpha=1,clip=None,keys=None,id=None,driver=None):
        part=self._parts[-1]; n=len(self._parts)-1
        sid=id or 'mark-%04d'%len(self._marks)
        if sid in self._names or (clip and clip not in self._names): raise ValueError((sid,clip))
        self._names.add(sid)
        ops,coords=path(d)
        poses={}
        for k,val in (keys or {}).items():
            op,ps=path(val)
            if op!=ops:raise ValueError((sid,k,ops,op))
            poses[k]=ps
        if not (0<=alpha<=1 and width>=0):raise ValueError(sid)
        style=dict(ops=ops,fill=fill,line=line,w=width,opacity=alpha,clip=clip,keys=poses,driver=driver)
        # Cubic handles can extend outside the canvas. Keep the overshoot in path space.
        bounded=[min((self.width,self.height)[i%2]-1,max(0,t)) for i,t in enumerate(coords)]
        # Stroke simplification merges adjacent identical samples. Preserve
        # coincident Bezier control points and crop overshoots losslessly.
        for j in range(2,len(bounded),2):
            if bounded[j:j+2]==bounded[j-2:j]:
                bounded[j]+=0.125 if bounded[j]<self.width/2 else -0.125
        if bounded!=coords:style['overshoot']=[x-y for x,y in zip(coords,bounded)]
        coords=bounded
        self._marks.append(dict(points=list(zip(coords[::2],coords[1::2])),stroke_id=sid,layer=n,layer_id='p%03d'%n,
            role='contour' if line else 'detail',part=part['name'],metadata={'color_path_v1':style}))
        return sid
    def commit_color(self):
        self.metadata['color_parts_v1']=self._parts
        for i,p in enumerate(self._parts):
            if i==0:self.enable_layers(layer_id='p000',name=p['name'])
            else:self.create_layer('p%03d'%i,p['name'])
        for j in range(0,len(self._marks),200):
            self.draw_many(self._marks[j:j+200],observation_id=self._oid)
        self.checkpoint()
    def vector_stack(self):
        ir=self.current_ir()
        stack=[]
        lookup={str(a.stroke_id):a for a in ir.strokes}
        for node in sorted(ir.layer_document.layers,key=lambda t:t.order):
            i=int(node.layer_id[1:]);rec=self.metadata["color_parts_v1"][i]
            layer=next(k for k in ir.layer_document.layers if k.layer_id=='p%03d'%i)
            if not layer.visible:continue
            part={**rec,'name':layer.name,'marks':[]}
            for sid in ir.layer_document.members[layer.layer_id]:
                stroke=lookup[sid]
                a=stroke.tool_state['provenance']['metadata']['color_path_v1']
                pts=[round(float(v),5) for xy in stroke.points for v in xy[:2]]
                if 'overshoot' in a:pts=[x+y for x,y in zip(pts,a['overshoot'])]
                if sum(N[c] for c in a['ops'])!=len(pts):raise ValueError(sid)
                part['marks'].append(dict(a,id=sid,points=pts,opacity=a['opacity']*layer.opacity))
            stack.append(part)
        return dict(format='img2drawing.color.1',size=[self.width,self.height],parts=stack)
    def render_color(self,out,**kwargs):
        from ..render.color import render
        return render(self.vector_stack(),out,**kwargs)
