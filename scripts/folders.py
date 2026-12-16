"""Group paths are editorial metadata. Never reorder the paint stack."""
def folder(a):
    owner=a['owner'];name=a['name'].lower()
    if owner=='eye':return ['얼굴','왼쪽 눈' if a.get('side')=='L' else '오른쪽 눈']
    if owner=='lip':return ['얼굴','입']
    if owner in ('nose','face','ear'):return ['얼굴','귀' if owner=='ear' else '피부·코']
    if owner in ('bob','cap','bang','lock','wisp','tail'):
        return ['머리카락',dict(bob='뒷머리',cap='정수리',bang='앞머리',lock='옆머리',wisp='잔머리',tail='묶음 머리')[owner]]
    if owner in ('bow','clip'):return ['장식','헤어핀' if 'pin' in name else '머리끈·리본']
    if owner in ('neck','shade'):return ['신체','목']
    if any(s in name for s in ('belt','strap','fittings')):return ['의상','벨트·장구']
    if 'ribbon' in name or owner=='tie':return ['의상','리본']
    return ['의상','블라우스']
def prepare(doc):
    for a in doc['parts']:
        f=a.setdefault('folder',folder(a))
        if not isinstance(f,list) or len(f)!=2 or any(type(k)!=str or not k.strip() or k!=k.strip() or len(k)>40 or any(ord(t)<32 for t in k)for k in f):
            raise ValueError('Expected two folder names on '+a['name'])
        if 'suppressed' in a and type(a['suppressed'])!=bool:raise ValueError('Invalid folder visibility')
        if type(a.get('locked',False))!=bool:raise ValueError('Invalid lock')
        if type(a.get('amount',1)) not in (int,float) or not 0<=a.get('amount',1)<=1:raise ValueError('Invalid opacity')
        flags=a.get('folderMute',0)
        if type(flags)!=int or not 0<=flags<=3:
            raise ValueError('Invalid folder flags on '+a['name'])
        if 'folderMute' in a:a['suppressed']=bool(flags)
