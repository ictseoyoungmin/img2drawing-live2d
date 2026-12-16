"""Spatial Ink authoring defaults, binding validation and standalone JS module export."""
from pathlib import Path
import json,math,argparse
BASE=Path(__file__).resolve().parents[1]/'assets/player'
def hair_defaults():
    return dict(version=3,radius=342,apex=134,back=-112)
def configure_hair(parts,rig):
    if not rig.get('space',{}).get('hair'):return
    for a in parts:
        k=a['owner']
        if k=='tail':a.setdefault('binding',{}).setdefault('slide',.70)
        if 'root' not in a:continue
        if k in ('lock','wisp'):
            b=a.setdefault('binding',{})
            b.setdefault('arc',[90,.78,.46] if k=='lock' else [78,.67,.38])
        elif k=='bang' and a.get('shell')=='temple' and a.get('binding',{}).get('socket'):
            a['binding'].setdefault('arc',[134,.79,.44])
def defaults():
    return dict(version=1,hair=hair_defaults(),depth=dict(orbit=148,skin=194,bridge=200,tip=218,jaw=164,lip=190,ear=8,nape=-48,fringe=219,temple=145,lock=69,edge=13,tie=-66),
        eyes=dict(taper=.244,axis=6,radius=55,travel=.339,focus=True),tieX=206,materials={},seams=[])
def validate(doc,rig):
    sp=rig['space']
    def need(test,where):
        if not test: raise ValueError('Invalid spatial binding: '+where)
    def num(x,lo=-4096,hi=4096):return type(x) in (float,int) and math.isfinite(x) and lo<=x<=hi
    def vec(x,n):return isinstance(x,list) and len(x)==n and all(num(a) for a in x)
    need(sp['version']==1 and num(sp['tieX']),'version or tieX')
    need(num(rig.get('baseRoll',0),-45,45),'baseRoll')
    pose=rig.get('portraitPose',{})
    need(isinstance(pose,dict) and all(key in ('smile','open','round','spread','brow','blush','wide')
        and num(v,-1 if key in ('smile','brow') else 0,1) for key,v in pose.items()),'portraitPose')
    if 'hair' in sp:
        h=sp['hair']
        need(isinstance(h,dict) and h.get('version') in (2,3) and num(h.get('radius'),120,600)
             and all(num(h.get(k),-450,450) for k in ('apex','back')),'hair')
        configure_hair(doc['parts'],rig)
    for k in defaults()['depth']: need(num(sp['depth'].get(k),-450,450),'depth.'+k)
    for k,lo,hi in [('taper',0,.58),('radius',5,180),('axis',-60,60),('travel',0,.89)]:
        need(num(sp['eyes'].get(k),lo,hi),'eyes.'+k)
    def material(b,name):
        for k,lo,hi in [('frequency',.35,1.6),('inertia',0,2),('damping',.5,2.6),('offset',-400,400),('axis',-60,60)]:
            if k in b:need(num(b[k],lo,hi),name+'.'+k)
    for k,b in sp.get('materials',{}).items():material(b,k)
    marks={}
    for a in doc['parts']:
        b=a.get('binding',{});name=a['name']
        material(b,name)
        need(b.get('massClass') in (None,'fine','ribbon','bundle','charm'),name+' massClass')
        if b.get('mount')=='brim':
            r=rig.get('brim',{})
            need(a['owner']=='body' and 'pin' not in b and vec(r.get('pin'),3) and
                 all(vec(r.get(key),2) for key in ('wrist','finger','elbow','shoulder')) and
                 min(math.dist(r['elbow'],r[k]) for k in ('wrist','shoulder'))>5,name+' brim')
        if b.get('mount')=='hat':need('pin' in b,name+' hat pin')
        need(a['owner'] in 'body neck shade tie bob tail bow clip ear face nose eye lip cap lock bang wisp'.split(),name+' owner')
        if 'pin' in b:need(vec(b['pin'],3) and 'root' not in a,name+' rigid pin')
        if 'visibility'in b:
            v=b['visibility'];need(len(v)==3 and v[0] in ('yaw','pitch') and all(num(t,-1,1)for t in v[1:]) and v[1]!=v[2],name+' visibility')
        if 'rail' in b:
            r=b['rail'];need(len(r)>=2 and all(vec(row,3)for row in r) and all(x[0]<y[0]for x,y in zip(r,r[1:])),name+' rail')
        if 'root' in a:need(vec(a['root'],2) and vec(a['tip'],2),name+' controls')
        own={m['id']:len(m['points'])//2 for m in a['marks']};marks.update(own)
        for id,row in a.get('depths',{}).items():need(id in own and vec(row,own[id]),name+' depth '+id)
        for m in a['marks']:
            need(num(m['opacity'],0,1) and num(m['w'],0,300),m['id']+' brush')
            need(m['driver'] in [None,*'awake tear profileL profileR turnL turnR up down blush smiling alert tense blink laugh joy sad grin parted round ee'.split()],m['id']+' driver')
            need(all(k in 'awake tear profileL profileR turnL turnR up down blush smiling alert tense blink laugh joy sad grin parted round ee west westHalf east eastHalf lift drop nw ne sw se'.split() for k in m['keys']),m['id']+' key')
    parts={a['name']:a for a in doc['parts']}
    for a in parts.values():
        b=a.get('binding',{});name=a['name']
        if 'arc' in b:
            v=b['arc']
            need('root' in a and vec(v,3) and num(v[0],-450,450) and all(num(t,0,1) for t in v[1:]),name+' arc')
        if 'slide' in b:need(num(b['slide'],0,1),name+' slide')
        if 'follows' in b:
            follow=b['follows']
            need(isinstance(follow,str) and follow in parts and follow!=name and 'root' in parts[follow]
                 and 'follows' not in parts[follow].get('binding',{}),name+' follows')
        link=a.get('binding',{}).get('socket')
        if link is None: continue
        name=a['name']+' socket'
        parent=parts.get(link.get('parent'))
        need(parent and not parent.get('binding',{}).get('socket') and parent is not a,name+' parent')
        at=link.get('at')
        if 'curve' in link:
            m=next((m for m in parent['marks'] if m['id']==link['curve']),None)
            need(m and not parent.get('root') and not (set(m['keys'])-set('west east westHalf eastHalf nw ne sw se lift drop'.split())),name+' source')
            need(vec(at,3) and type(at[0])==type(at[1])==int and at[1] in (1,-1) and num(at[2],0,1),name+' curve')
            starts=[];n=0
            for op in m['ops']:
                if op=='C':starts.append(n-1)
                n+=dict(M=1,L=1,Q=2,C=3,Z=0)[op]
            need(min(at[0],at[0]+3*at[1]) in starts,name+' cubic')
        else:need(vec(at,2),name+' point')
        if link.get('rigid'):need(a['binding'].get('pin',[])[:2]==at and 'band' not in link,name+' pin')
        if 'band' in link:
            v=link['band'];need(vec(v,4) and v[0]<v[1]<=v[2]<v[3],name+' band')
        need(link.get('side',1) in [-1,1],name+' side')
        for k,lo,hi in [('near',-200,200),('far',-200,200),('compress',0,.9),('hold',0,1)]:
            need(num(link.get(k,0),lo,hi),name+' '+k)
    for a,b,n in sp.get('seams',[]):
        need(a!=b and type(n)==int and 0<n<=min(marks.get(a,0),marks.get(b,0)),a+' -> '+b)
    for k,(id,i) in rig.get('probes',{}).items():need(id in marks and type(i)==int and 0<=i<marks[id],k+' probe')
def module():
    def js(k):return (BASE/(k+'.js')).read_text('utf8')
    def section(k,a,b):
        text=js(k);return text[text.index(a):text.index(b,text.index(a))]
    # No I/O, UI, global timer or singletons in the embeddable runtime.
    deps=[section('paint','const RIG','function vector'),section('paint','function brush','const masks'),
          section('mesh','const DEG','function deform'),js('spatial'),js('curves'),
          'function headSpace(a,p,x,y){return inkGuide(a,p,x,y)}',js('motion'),
          section('stage','const moods','const moodKeys'),section('stage','function mapFace','function timeline'),
          js('film'),js('sdk')]
    return 'export function createPortrait(stage,model){\nconst MODEL=structuredClone(model);\n'+'\n'.join(deps)+'\nreturn inkPlayer(stage)\n}\n'
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('operation',choices=['enable','sdk'])
    ap.add_argument('output',type=Path)
    a=ap.parse_args()
    if a.operation=='sdk':
        if a.output.exists():raise FileExistsError(a.output)
        a.output.write_text(module(),'utf8')
    else:
        target=a.output/'rig.json'
        rig=json.loads(target.read_text('utf8'))
        if 'space' in rig:raise ValueError('Already enabled')
        rig['space']=defaults()
        with target.with_name('rig.previous.json').open('x',encoding='utf8') as backup:backup.write(target.read_text('utf8'))
        target.write_text(json.dumps(rig,indent=2,ensure_ascii=False),'utf8')
