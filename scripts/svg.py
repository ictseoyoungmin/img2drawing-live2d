"""Write path groups and clip paths as editable SVG from an exported vector stack."""
import sys, json
from pathlib import Path
from xml.etree.ElementTree import Element, SubElement as E, ElementTree, indent
from img2drawing.session.color import encode
def save(doc,out,weights):
    W,H=doc['size']
    svg=Element('svg',{'xmlns':'http://www.w3.org/2000/svg','xmlns:inkscape':'http://www.inkscape.org/namespaces/inkscape','viewBox':f'0 0 {W} {H}','width':str(W),'height':str(H),'stroke-linecap':'round','stroke-linejoin':'round'})
    defs=E(svg,'defs')
    def paint(node,k,col):
        if not col:node.set(k,'none');return
        def solid(n,key,s):
            n.set(key,s[:7])
            if len(s)>7:n.set(key.replace('-color','')+'-opacity',str(int(s[7:],16)/255))
        if isinstance(col,str):solid(node,k,col);return
        ident='c'+str(len(defs))
        kind,x,y,u,v,*cc=col
        if kind=='L':g=E(defs,'linearGradient',x1=str(x),x2=str(u),y1=str(y),y2=str(v))
        else:g=E(defs,'radialGradient',cx='0',cy='0',r='1',gradientTransform=f'translate({x} {y}) scale({u} {v})')
        g.set('id',ident);g.set('gradientUnits','userSpaceOnUse')
        for j,c in enumerate(cc):solid(E(g,'stop',offset=str(j/(len(cc)-1))),'stop-color',c)
        node.set(k,'url(#'+ident+')')
    clips={m['clip'] for a in doc['parts'] for m in a['marks']}
    for j,a in enumerate(doc['parts']):
        g=E(svg,'g',{'id':f'part-{j:03d}','inkscape:groupmode':'layer','inkscape:label':a['name']})
        E(g,'title').text=a['name']
        if a.get('hidden') or a.get('suppressed'):g.set('display','none')
        for m in a['marks']:
            pts=m['points'].copy()
            for key,v in m['keys'].items():
                t=weights.get(key,0)
                if t:pts=[p+t*(a-b) for p,a,b in zip(pts,v,m['points'])]
            d=encode(m['ops'],pts)
            if m['id'] in clips:E(E(defs,'clipPath',id='clip'+m['id']),'path',d=d)
            node=E(g,'path',id=m['id'],d=d)
            if m['clip']:node.set('clip-path','url(#clip'+m['clip']+')')
            for key in ('fill','stroke'):paint(node,key,m[key if key=='fill' else 'line'])
            node.set('stroke-width',str(m['w']))
            node.set('opacity',str(m['opacity']*a.get('amount',1)*(weights.get(m['driver'],1-weights.get('blink',0)-weights.get('laugh',0) if m['driver']=='awake' else 0) if m['driver'] else 1)))
    indent(svg)
    ElementTree(svg).write(out,encoding='utf-8',xml_declaration=True)
if __name__=='__main__':
    f=Path(sys.argv[1]);doc=json.loads(f.read_text())
    save(doc,f.with_name('rest.svg'),{})
    save(doc,f.with_name('smile.svg'),{'grin':1,'smiling':.74,'blush':.5})
