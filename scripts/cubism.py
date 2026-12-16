"""PSD2Live interchange. Render independent drawing swaps and verify local file references."""
import sys, json, argparse, tempfile, re, math
from pathlib import Path
sys.dont_write_bytecode=True
from portrait import verify

def psd(src,plan,dest):
    from exchange import Layer, write_psd
    from img2drawing.render.color import render
    from PIL import Image
    doc=json.loads(src.read_text('utf8'));verify(doc)
    spec=json.loads(plan.read_text('utf8'))
    index={l['name']:i for i,l in enumerate(doc['parts'])}
    merged=Image.new('RGBA',doc['size']);stack=[];labels=set()
    with tempfile.TemporaryDirectory() as root:
        for pose,conf in spec.items():
            folder=Path(root)
            chosen={name for _,parts in conf['stack'] for name in parts}
            render(doc,folder/'pose.png',weights=conf.get('weights',{}),hide=set(index)-chosen,folder=folder,unclip=conf.get('unclip',False))
            for label,parts in conf['stack']:
                if label in labels:raise ValueError('Duplicate semantic layer '+label)
                layer=Image.new('RGBA',merged.size)
                for name in parts:
                    if doc['parts'][index[name]].get('hidden'):raise ValueError('Hidden source '+name)
                    with Image.open(folder/f'{index[name]:03}_{name}.png') as im:layer.alpha_composite(im.convert('RGBA'))
                bbox=layer.getbbox()
                if not bbox:raise ValueError('Empty '+label+' in pose '+pose)
                stack.append(Layer(label,*bbox[:2],layer.crop(bbox)));labels.add(label)
                if conf.get('visible',True):merged.alpha_composite(layer)
    dest.parent.mkdir(exist_ok=True,parents=True)
    write_psd(dest,stack,merged)
    merged.save(dest.with_suffix('.png'))
    print(len(stack),'semantic layers')
def audit(file):
    doc=json.loads(file.read_text('utf8'));r=doc['FileReferences'];base=file.parent.resolve()
    def checked(name):
        path=(base/name).resolve()
        if not path.is_relative_to(base) or not path.is_file() or not path.stat().st_size:raise ValueError('Invalid reference '+name)
        return path
    if checked(r['Moc']).read_bytes()[:4]!=b'MOC3' or not r['Textures']:raise ValueError('Missing model or textures')
    for t in r['Textures']:
        if checked(t).read_bytes()[:8]!=b'\x89PNG\r\n\x1a\n':raise ValueError(t)
    def walk(obj):
        if isinstance(obj,dict):
            for v in obj.values():walk(v)
        elif isinstance(obj,list):
            for v in obj:walk(v)
        elif isinstance(obj,str) and re.search(r'\.(json|wav|mp3|ogg|moc3|png)$',obj,re.I):
            path=checked(obj)
            if path.suffix=='.json':json.loads(path.read_text('utf8'))
    walk(r)
    print('textures',len(r['Textures']),'physics',bool(r.get('Physics')),'motions',sum(map(len,r.get('Motions',{}).values())),'expressions',len(r.get('Expressions',[])))
def expressions(source,out):
    """Create an independent model set with a 12-entry expression menu."""
    import shutil
    audit(source)
    if out.resolve().is_relative_to(source.parent.resolve()) or out.exists():raise ValueError('Choose a fresh sibling folder')
    doc=json.loads(source.read_text('utf8'));r=doc['FileReferences']
    old={a['Name']:a for a in r.get('Expressions',[])}
    # Standard Cubism IDs are anatomical, so a screen-left wink closes R.
    poses={
        'Neutral':dict(MouthForm=.04,EyeLSmile=0,EyeRSmile=0),
        'Smile':dict(MouthForm=.87,EyeLSmile=.6,EyeRSmile=.6,BrowLY=.2,BrowRY=.2),
        'Laugh':dict(MouthOpenY=.87,MouthForm=1,EyeLOpen=0,EyeROpen=0,EyeLSmile=1,EyeRSmile=1,BrowLY=.35,BrowRY=.35),
        'Surprised':dict(EyeLOpen=1.14,EyeROpen=1.14,MouthOpenY=.6,MouthForm=-.1,BrowLY=.9,BrowRY=.9),
        'Shy':dict(EyeLOpen=.86,EyeROpen=.86,MouthForm=.48,EyeBallY=-.37,BrowLY=.18,BrowRY=.18),
        'Pout':dict(MouthForm=-.98,BrowLY=-.62,BrowRY=-.62,EyeBallX=-.42,MouthPuckerWiden=-.7),
        'Wink':dict(EyeROpen=0,EyeRSmile=1,EyeLOpen=1,MouthForm=.91,MouthOpenY=.21,BrowLY=.35,BrowRY=-.1),
        'Sleepy':dict(EyeLOpen=.31,EyeROpen=.27,MouthOpenY=.16,EyeBallY=-.55),
        'Worried':dict(BrowLAngle=.88,BrowRAngle=.86,EyeLForm=-.63,EyeRForm=-.63,BrowLY=.21,BrowRY=.46,MouthForm=-.79,EyeBallX=.34,EyeBallY=-.19),
        'Angry':dict(BrowLY=-.93,BrowRY=-.93,BrowLAngle=-.95,BrowRAngle=-.95,MouthForm=-1,EyeBallY=.2),
        'Tearful':dict(BrowLAngle=1,BrowRAngle=1,BrowLY=.54,BrowRY=.54,EyeBallY=.28,EyeLForm=-.91,EyeRForm=-.91,MouthForm=-.78,MouthOpenY=.4,Cheek=.72),
        'Skeptical':dict(BrowLY=.74,BrowRY=-.49,EyeROpen=.54,EyeLOpen=1,MouthForm=-.35,EyeBallX=-.66)
    }
    # Copy only referenced files. Do not follow payload paths outside the model.
    out.mkdir(parents=True)
    def copy(item):
        if isinstance(item,dict):
            for v in item.values():copy(v)
        elif isinstance(item,list):
            for v in item:copy(v)
        elif isinstance(item,str) and re.search(r'\.(json|wav|mp3|ogg|moc3|png)$',item,re.I):
            target=(out/item).resolve()
            if not target.is_relative_to(out.resolve()):raise ValueError(item)
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(source.parent/item,target)
    r['Expressions']=[];copy(r)
    for name,values in poses.items():
        file='expressions/'+name+'.exp3.json'
        exp=dict(Type='Live2D Expression',FadeInTime=.28,FadeOutTime=.29,Parameters=[dict(Id='Param'+key,Value=val,Blend='Overwrite') for key,val in values.items()])
        if name in old and name in ['Smile','Surprised','Shy','Angry','Sleepy']:
            exp=json.loads((source.parent/old[name]['File']).read_text('utf8'))
        (out/'expressions').mkdir(exist_ok=True)
        (out/file).write_text(json.dumps(exp,indent=2),'utf8')
        r['Expressions'].append(dict(Name=name,File=file))
    dest=out/source.name;dest.write_text(json.dumps(doc,indent=2),'utf8')
    audit(dest)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    sub=parser.add_subparsers(dest='command',required=True)
    p=sub.add_parser('psd')
    for k in ['source','plan','output']:p.add_argument(k,type=Path)
    sub.add_parser('check').add_argument('model',type=Path)
    p=sub.add_parser('expressions');p.add_argument('model',type=Path);p.add_argument('output',type=Path)
    a=parser.parse_args()
    if a.command=='psd':psd(a.source,a.plan,a.output)
    elif a.command=='expressions':expressions(a.model,a.output)
    else:audit(a.model)
