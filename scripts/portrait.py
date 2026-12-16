"""Directly author, resume, transfer or package a portrait. No image extraction."""
from folders import prepare
import argparse, html, json, math, re, shutil, sys
from pathlib import Path
sys.dont_write_bytecode=True
BASE=Path(__file__).resolve().parents[1]
from img2drawing import ColorSession, DrawingIntent, RenderProfile
from img2drawing.session.color import N, encode, lin, rad, oval, path
DEFAULT=dict(name='Portrait',cx=607,eyes=510,brow=428,eyeSpan=116,chin=773,collar=839,
             yaw=15.5,pitch=8.0,roll=7.0,contacts=[],pairs=[],surfaces=[])
def verify(doc):
    prepare(doc)
    size=doc['size']
    if doc['format']!='img2drawing.color.1' or len(size)!=2 or any(type(n)!=int or not 320<=n<=2048 for n in size):raise ValueError('Invalid artboard')
    if not doc.get('rig',{}).get('space') and size!=[1189,1323]:raise ValueError('Custom boards require a spatial portrait')
    if doc.get('rig',{}).get('artboard',size)!=size:raise ValueError('Artboard differs from stored registration')
    rig={**DEFAULT,**doc.get('rig',{})}
    if not (80<rig['cx']<size[0]-80 and 150<rig['eyes']<rig['chin']-85 and rig['chin']<rig['collar']<size[1] and 30<rig['eyeSpan']<260 and 0<rig['yaw']<=(34 if rig.get('volume') or rig.get('space') else 25) and 0<rig['pitch']<=17 and 0<rig['roll']<=14):raise ValueError('Invalid anatomical anchors or motion range')
    if rig.get('volume'):
        V=rig['volume']
        for key,lo,hi in [('chin',70,120),('mouth',85,155),('nose',100,174),('orbit',60,100),('squeeze',.15,.56)]:
            if key not in V or not lo<=V[key]<=hi:raise ValueError('Check volume.'+key)
    ids=set();names=set();rods=set();owners=set()
    for a in doc['parts']:
        name=a['name'];owner=a['owner'];owners.add(owner)
        if name in names or not a['marks'] or re.search(r'[/\\\x00-\x1f]',name):raise ValueError('Check layer '+name)
        names.add(name)
        if (rig.get('volume') or rig.get('space')) and a.get('shell'):
            if a['shell'] not in ('temple','fringe','tuck','fall'):raise ValueError('Invalid shell '+name)
            if a['shell']!='fringe' and 'root' not in a:raise ValueError('Provide a hair root on '+name)
        if owner=='eye' and a.get('side') not in ['L','R']:raise ValueError('Set side on '+name)
        if 'root' in a:
            if math.dist(a['root'],a['tip'])<12 or not 0<a['gain']<=2:raise ValueError('Check root, tip and gain on '+name)
            rods.add(name)
        for m in a['marks']:
            n=sum(N[q] for q in m['ops'])
            if not m['ops'].startswith('M') or n<4 or not re.fullmatch('[A-Za-z_][A-Za-z0-9_.-]*',m['id']) or m['id'] in ids or m['clip'] and m['clip'] not in ids:raise ValueError('Check mark identifier or mask order '+m['id'])
            ids.add(m['id'])
            for ps in [m['points'],*m['keys'].values()]:
                if len(ps)!=n or not all(math.isfinite(x) for x in ps):raise ValueError('Key topology '+name)
            for color in [m['fill'],m['line']]:
                if color is None:continue
                if isinstance(color,list) and (len(color)<7 or color[0] not in ['L','R'] or not all(math.isfinite(i) for i in color[1:5]) or color[0]=='R' and min(color[3:5])<=0):raise ValueError('Gradient '+name)
                for val in ([color] if isinstance(color,str) else color[5:]):
                    if not re.fullmatch(r'#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?',val):raise ValueError('Color '+name)
    if 'space' in rig:
        from space import validate
        validate(doc,rig)
    if not names:raise ValueError('Draw the registered parts before building')
    for row in rig['contacts']:
        if row[0] not in rods or len(row)!=5 or row[1] not in (-1,1) or not 0<row[2]<=1:raise ValueError('Invalid contact '+str(row))
    for row in rig['pairs']:
        if len(row)!=3 or set(row[:2])-rods or row[2]<=0:raise ValueError('Invalid pair '+str(row))
    for row in rig.get('surfaces',[]):
        if len(row)!=6 or row[0] not in rods or row[1] not in names or row[0]==row[1] or row[2] not in (-1,1) or not 0<=row[3]<row[4]<=size[1] or not 0<=row[5]<=45:raise ValueError('Check surface pair '+str(row))
    print(len(names),'layers,',len(ids),'paths,',len(rods),'chains')
    missing={'face','eye','lip','body'}-owners
    if missing:print('Study only. Missing roles',sorted(missing))
def pack(doc,out):
    verify(doc)
    p=BASE/'assets/player';name=html.escape(doc.get('rig',{}).get('name','Portrait'))
    code='const MODEL='+json.dumps(doc,sort_keys=True,separators=(',',':'),allow_nan=False).replace('<','\\u003c')+';\n'
    for item in ('paint','volume','spatial','curves','mesh','surface','motion','film','tree','edit','desk','stage'):code+=(p/(item+'.js')).read_text('utf8')+'\n'
    page=(p/'stage.html').read_text('utf8').replace('@@NAME@@',name).replace('/*EDIT*/',(p/'edit.css').read_text('utf8')).replace('<!--EDIT-->',(p/'edit.html').read_text('utf8')).replace('/*BUNDLE*/',code)
    if out.suffix.lower()!='.html':raise ValueError('Choose an HTML destination')
    out.parent.mkdir(exist_ok=True,parents=True)
    out.write_text(page,encoding='utf8')
def author(subject,out,doc=None,recipe=None,rig=None):
    size=(doc['size'] if doc is not None else (rig or {}).get('artboard',[1189,1323]))
    if len(size)!=2 or any(type(n)!=int or not 320<=n<=2048 for n in size):raise ValueError("Invalid artboard")
    s=ColorSession.create(subject=subject,output_dir=out,canvas=tuple(size),render_profile=RenderProfile.mixed_media(*size,supersample=2,screentones=False),intent=DrawingIntent(drawing_mode='figure_drawing',finish_intent='subject',style_profile='custom:portrait-color'))
    s.metadata['rig']=rig or (doc or {}).get('rig',DEFAULT)
    if doc is not None:
        verify(doc);s.begin_color({'origin':'Edited vector drawing, preserving rest and absolute keyforms'})
        for a in doc['parts']:
            row=a.copy();marks=row.pop('marks');s.part(**row)
            for m in marks:
                enc=lambda v:encode(m['ops'],v,12)
                s.paint(enc(m['points']),m['fill'],m['line'],m['w'],alpha=m['opacity'],id=m['id'],clip=m['clip'],driver=m['driver'],keys={k:enc(v) for k,v in m['keys'].items()})
    else:
        plan=json.loads(recipe.read_text('utf8'))
        from space import configure_hair
        prepare(plan)
        configure_hair(plan['parts'],s.metadata['rig'])
        s.begin_color(plan['observations'])
        for layer in plan['parts']:
            a=layer.copy()
            marks=a.pop('marks')
            s.part(**a)
            for mark in marks:
                s.paint(**mark)
    s.commit_color()
    return s
def export(s,out,full):
    doc=s.vector_stack();doc['rig']=s.metadata.get('rig',DEFAULT)
    pack(doc,out/'player.html')
    (out/'portrait.json').write_text(json.dumps(doc,sort_keys=True,separators=(',',':'),ensure_ascii=False),encoding='utf8')
    s.render_color(out/'rest.png',white=True)
    if not full:return
    from svg import save
    from exchange import export as exchange
    from img2drawing.render.color import render
    if any(m['driver']=='tear' for a in doc['parts'] for m in a['marks']):
        s.render_color(out/'tearful.png',white=True,weights={'tear':1,'sad':.92,'blush':.7,'alert':.42})
    pose={'grin':1,'smiling':.74,'blush':.5}
    s.render_color(out/'master.png',scale=2)
    s.render_color(out/'smile.png',weights=pose,folder=out/'layers')
    s.render_color(out/'closed.png',weights={'blink':1},white=True)
    s.render_color(out/'under.png',hide=[a['name'] for a in doc['parts'] if a.get('fringe',a['owner'] in ['cap','bang','lock','wisp','clip'])],white=True)
    save(doc,out/'rest.svg',{});save(doc,out/'smile.svg',pose)
    exchange(out/'layers',out/'parts')
    # Keep expression-only drawings even when the chosen PSD pose has zero opacity.
    for driver in ['tear','turnL','turnR','up','down','profileL','profileR']:
        if not any(m['driver']==driver for a in doc['parts'] for m in a['marks']):continue
        plates=[{**a,'marks':[dict(m,opacity=m['opacity'] if m['driver']==driver else 0) for m in a['marks']]} for a in doc['parts']]
        target=out/'accents';target.mkdir(exist_ok=True)
        render({**doc,'parts':plates},target/(driver+'.png'),weights={driver:1},hide={a['name'] for a in plates if not any(m['driver']==driver for m in a['marks'])})
    for i,a in enumerate(doc['parts']):
        if a.get('control') in ['iris','glint'] or a['owner']=='lip' and any(m.get('clip')=='oral' for m in a['marks']):
            target=out/'reserves';target.mkdir(exist_ok=True)
            render({**doc,'parts':[a]},target/(str(i)+'_'+a['name']+'.png'),unclip=True)
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('mode',choices=['start','build','resume','import','pack','unpack'])
    ap.add_argument('source',type=Path);ap.add_argument('output',type=Path)
    ap.add_argument('--subject',type=Path);ap.add_argument('--name',default='Portrait');ap.add_argument('--full',action='store_true')
    a=ap.parse_args();src=a.source.resolve();out=a.output.resolve()
    if a.mode=='unpack':
        text=src.read_text('utf8')
        m=re.search(r'\bconst\s+MODEL\s*=\s*(?=\{)',text)
        if not m:ap.error('No inline portrait JSON was found')
        doc,_=json.JSONDecoder().raw_decode(text,m.end())
        verify(doc)
        if out.suffix.lower()!='.json' or out.exists():ap.error('Choose a new JSON output path')
        out.parent.mkdir(exist_ok=True,parents=True)
        out.write_text(json.dumps(doc,allow_nan=False,ensure_ascii=False),'utf8')
        return
    if a.mode=='start':
        out.mkdir(parents=True)
        if src.suffix.lower() not in ('.jpg','.jpeg','.png','.webp'):ap.error('Choose a PNG, JPEG or WebP reference')
        ref='subject'+src.suffix.lower();shutil.copyfile(src,out/ref)
        (out/'rig.json').write_text(json.dumps({**DEFAULT,'name':a.name},indent=2,ensure_ascii=False),encoding='utf8')
        (out/'drawing.json').write_text(json.dumps({'observations':{'structure':'Record observed landmarks','hidden':'List covered surfaces'},'parts':[]},indent=2),encoding='utf8');return
    if a.mode=='pack':pack(json.loads(src.read_text('utf8')),out);return
    if a.mode in ['resume','import'] and not a.subject:ap.error('--subject is required for resume/import')
    out.mkdir(parents=True)
    if a.mode=='resume':
        s=ColorSession.resume(src,subject=a.subject.resolve(),output_dir=out)
        s.checkpoint(out/'session.checkpoint.json')
    elif a.mode=='import':s=author(a.subject.resolve(),out,doc=json.loads(src.read_text('utf8')))
    else:s=author(next(src.glob('subject.*')),out,recipe=src/'drawing.json',rig=json.loads((src/'rig.json').read_text('utf8')))
    export(s,out,a.full)
if __name__=='__main__':main()
