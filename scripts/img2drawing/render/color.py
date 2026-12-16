"""Direct color renderer for the vector drawing profile. Pycairo is needed only for PNG output."""
from pathlib import Path
from . import __name__ as package
from ..session.color import N
import cairo
def rgba(s):
    v=bytes.fromhex(s[1:])
    return tuple(k/255 for k in (v if len(v)==4 else v+b'\xff'))
def brush(c,s,o):
    if isinstance(s,str):
        r,g,b,a=rgba(s);c.set_source_rgba(r,g,b,o*a);return
    kind,x,y,u,v,*cols=s
    if kind=='L':pat=cairo.LinearGradient(x,y,u,v)
    else:
        pat=cairo.RadialGradient(0,0,0,0,0,1)
        pat.set_matrix(cairo.Matrix(1/u,0,0,1/v,-x/u,-y/v))
    for i,col in enumerate(cols):
        r,g,b,a=rgba(col);pat.add_color_stop_rgba(i/(len(cols)-1),r,g,b,o*a)
    pat.set_extend(cairo.EXTEND_PAD);c.set_source(pat)
def path(c,m,weights):
    pts=list(m['points'])
    for k,target in m['keys'].items():
        f=weights.get(k,0)
        if f:pts=[p+f*(t-b) for p,t,b in zip(pts,target,m['points'])]
    c.new_path()
    i=0
    for op in m['ops']:
        a=pts[i:i+N[op]];i+=N[op]
        if op=='M':c.move_to(*a)
        elif op=='L':c.line_to(*a)
        elif op=='C':c.curve_to(*a)
        elif op=='Z':c.close_path()
        elif op=='Q':
            x,y=c.get_current_point();u,v,s,t=a
            c.curve_to((x+2*u)/3,(y+2*v)/3,(s+2*u)/3,(t+2*v)/3,s,t)
def render(doc,out,scale=1,weights=None,hide=(),folder=None,white=False,cursor=None,progress=None,unclip=False):
    weights=weights or {}
    w,h=doc['size'];w*=scale;h*=scale
    total=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h);base=cairo.Context(total)
    if white:base.set_source_rgb(1,1,1);base.paint()
    if folder:Path(folder).mkdir(exist_ok=True,parents=True)
    masks={};step=0
    for j,l in enumerate(doc['parts']):
        if l['name'] in hide or l['owner'] in hide or l.get('hidden') or l.get('suppressed'):
            for m in l['marks']:masks[m['id']]=m
            continue
        page=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h);c=cairo.Context(page);c.scale(scale,scale)
        c.set_line_cap(cairo.LINE_CAP_ROUND);c.set_line_join(cairo.LINE_JOIN_ROUND)
        for m in l['marks']:
            step+=1
            if cursor is not None and step>cursor:break
            masks[m['id']]=m;c.save()
            if m['clip'] and not (unclip and m['clip'] in ['eyeL','eyeR','oral']):
                path(c,masks[m['clip']],weights);c.clip()
            path(c,m,weights)
            a=m['opacity']*l.get('amount',1)
            if m['driver']:a*=weights.get(m['driver'],1-weights.get('blink',0)-weights.get('laugh',0) if m['driver']=='awake' else 0)
            if m['fill']:brush(c,m['fill'],a);c.fill_preserve()
            if m['line']:brush(c,m['line'],a);c.set_line_width(m['w']);c.stroke()
            c.restore()
            if progress:progress(step,total,page)
        if folder:page.write_to_png(str(Path(folder)/f"{j:03}_{l['name']}.png"))
        base.set_source_surface(page,0,0);base.paint()
    total.write_to_png(str(out))
