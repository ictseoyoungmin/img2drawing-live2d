"""Checkpoint action replay. Every second action including setup and exact endpoint."""
import sys,json,cairo,argparse,subprocess,math
from pathlib import Path
from PIL import Image
sys.dont_write_bytecode=True
from img2drawing import ColorSession
ap=argparse.ArgumentParser()
ap.add_argument('source',type=Path)
ap.add_argument('output',type=Path)
ap.add_argument('--subject',type=Path,required=True)
ap.add_argument('--step',type=int,default=2)
ap.add_argument('--fps',type=int,default=16)
ap.add_argument('--format',choices=['gif','mp4'],default='mp4')
args=ap.parse_args()
if args.step<1 or not 1<=args.fps<=60:ap.error('Require positive step and fps from 1 to 60')
out=args.output;out.mkdir(parents=True)
record=args.source/'session.checkpoint.json'
session=ColorSession.resume(record,subject=args.subject.resolve(),output_dir=out)
actions=json.loads(record.read_text())['history']['actions']
doc=session.vector_stack()
if any(a.get('hidden') or a.get('suppressed') for a in doc['parts']):raise ValueError('Replay an all-visible session')
layers=doc['parts'];marks=[(a,m) for a in layers for m in a['marks']]
positions=[i for i,v in enumerate(actions,1) if v['action']=='stroke.add']
start=positions[0]-1;end=len(actions)
if any(not v['action'].startswith('layer.') for v in actions[:start]) or positions!=list(range(start+1,end+1)):
    raise ValueError('Need the canonical layer setup followed by the ordered stroke batch')
assert [actions[i-1]['payload']['stroke']['stroke_id'] for i in positions]==[m['id'] for a,m in marks]
sample=sorted(set(range(0,end+1,args.step))|{end})
w,h=doc['size'];frames=[];timeline=[]
movie=args.format=='mp4'
W,H=(1440,1440) if movie else (720,720)
if movie:
    proc=subprocess.Popen(['ffmpeg','-v','error','-f','rawvideo','-pix_fmt','bgra','-s',f'{W}x{H}','-r',str(args.fps),'-i','-','-an','-c:v','libx264','-crf','14','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'replay.mp4')],stdin=subprocess.PIPE)
def capture(key,n,base=None,page=None):
    if key not in sample:return
    surface=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H);c=cairo.Context(surface)
    def color(hex):c.set_source_rgb(*(x/255 for x in bytes.fromhex(hex)))
    def box(x,y,u,v,col):
        color(col);c.rectangle(x,y,u,v);c.fill()
    def label(x,y,text,size=24,col='38293b',bold=False,font='DejaVu Sans'):
        c.select_font_face(font,0,int(bold));c.set_font_size(size);color(col);c.move_to(x,y);c.show_text(str(text))
    c.scale(W/1440,H/1440)
    box(0,0,1440,1440,'ffffff');box(1044,0,396,1440,'f6f1f4')
    def draw(x,y,bw,bh,rect):
        u,v,r,t=rect;scale=min(bw/r,bh/t)
        c.save();c.rectangle(x,y,bw,bh);c.clip()
        c.translate(x+(bw-r*scale)*.5,y+(bh-t*scale)*.5);c.scale(scale,scale);c.translate(-u,-v)
        for src in (base,page):
            if src:c.set_source_surface(src,0,0);c.paint()
        c.restore()
    draw(0,0,1044,1440,[0,0,w,h])
    rig=session.metadata['rig']
    label(1080,79,'I M G 2 D R A W I N G',21,'92516c',True)
    label(1074,184,rig.get('name','Study')[:9],74,'342435',True,'DejaVu Serif')
    label(1080,246,'ACTION',20,'96657b',True)
    label(1078,316,f'{key:03d} / {end}',46,'38293b',True)
    box(1080,350,316,5,'e0d4dc');box(1080,350,316*key/end,5,'ac4868')
    label(1080,439,'DRAWING' if n else 'LAYER SETUP',22,'99607a',True)
    label(1080,492,f'{n} / {len(marks)} paths' if n else f'{key} / {start} layers',30)
    if n:
        last=marks[n-1][0]
        label(1080,564,last['name'][:22],23,'392940',True)
        label(1080,650,'DETAIL',19,'99607a',True)
        box(1080,676,320,458,'ffffff')
        span=rig['eyeSpan'];draw(1080,676,320,458,[rig['cx']-2.97*span,rig['eyes']-4.43*span,5.94*span,8.49*span])
    else:
        for j in range(max(0,key-10),key):
            name=actions[j]['payload'].get('layer',actions[j]['payload']).get('name','')
            label(1080,566+55*(j-max(0,key-10)),f'{j+1:03d}  {name[:20]}',21,'393144' if j+2>=key else '827683',j+2>=key)
    label(1080,1300,'SPATIAL INK',22,'4a3d51',True)
    label(1080,1350,f'{args.step} actions per frame',21,'8e7386')
    surface.flush()
    if movie:proc.stdin.write(surface.get_data())
    else:frames.append(Image.frombytes('RGB',(W,H),bytes(surface.get_data()),'raw','BGRX').quantize(250,method=Image.Quantize.FASTOCTREE))
    timeline.append(key)
for k in sample:
    if k<=start:capture(k,0)
session.render_color(out/'last.png',white=True,progress=lambda n,b,p:capture(positions[n-1],n,b,p))
assert timeline==sample
assert (out/'last.png').read_bytes()==(args.source/'rest.png').read_bytes()
(out/'last.png').unlink()
if movie:
    proc.stdin.close()
    if proc.wait():raise RuntimeError('FFmpeg failed')
else:frames[0].save(out/'replay.gif',save_all=True,append_images=frames[1:],duration=round(1000/args.fps),loop=0,disposal=1,optimize=False)
(out/'replay.json').write_text(json.dumps(dict(start=0,end=end,blank_setup=start,image_actions=timeline,step=args.step,frames=len(timeline),fps=args.fps,final_exact_match=True)))
print(len(timeline),timeline[-1])
