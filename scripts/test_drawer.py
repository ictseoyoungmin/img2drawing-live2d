"""Offline browser checks for editorial grouping in a native-curve project."""
import argparse, json, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.dont_write_bytecode=True
from portrait import pack

def test(model,out,chromium):
    doc=json.loads(model.read_text('utf8'))
    if not doc['rig'].get('space'):
        raise ValueError('Use a spatial project')
    out.mkdir(parents=True,exist_ok=True)
    errors=[]
    with tempfile.TemporaryDirectory() as tmp,sync_playwright() as api:
        host=Path(tmp)/'source.html'
        pack(doc,host)
        parts=doc['parts']
        i=next((i for i,a in enumerate(parts) if 'lash veil' in a['name'].lower()),0)
        opt={'executable_path':str(chromium.resolve())} if chromium else {}
        b=api.chromium.launch(**opt,args=['--disable-gpu'])
        p=b.new_page(viewport={'width':1470,'height':930})
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.context.set_offline(True)
        def load(file):
            p.goto(file.as_uri())
            p.wait_for_function('!!window.Portrait')
            p.click('#edit')
            p.wait_for_timeout(120)
        load(host)
        tree=p.evaluate('Portrait.hierarchy()')
        ids=[x['index'] for t in tree for c in t['children'] for x in c['layers']]
        assert sorted(ids)==list(range(len(parts)))
        p.fill('#filter','#'+str(i+1))
        p.locator('.choose').click()
        p.click('#crumb')
        assert p.evaluate("+$('parts').value")==i
        p.screenshot(path=str(out/'selection.png'))
        pixels=p.evaluate("""()=>{
           let c=$('focusInk'),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,n=0;
           for(let j=3;j<a.length;j+=4)if(a[j])n++;
           return n
        }""")
        assert pixels>0
        original=p.evaluate("$('stage').toDataURL()")
        p.uncheck('#hi')
        assert original==p.evaluate("$('stage').toDataURL()")
        p.check('#hi')
        p.click('#movePart')
        p.fill('#moveTop','Test group')
        p.fill('#moveChild','Test subgroup')
        p.click('#moveNow')
        with p.expect_download() as handle:p.click('#saveFile')
        saved=Path(tmp)/'edited.html'
        handle.value.save_as(saved)
        load(saved)
        assert p.evaluate('MODEL.parts.map(a=>a.name)')==[a['name'] for a in parts]
        assert p.evaluate('i=>MODEL.parts[i].folder',i)==['Test group','Test subgroup']
        p.set_viewport_size({'width':390,'height':844})
        p.wait_for_timeout(150)
        p.click('#showTree')
        p.fill('#filter','#'+str(i+1))
        p.locator('.choose').click()
        p.click('#targetPart')
        assert p.evaluate('document.documentElement.scrollWidth')<=390
        p.screenshot(path=str(out/'mobile.png'))
        b.close()
        assert not errors,errors
        report=dict(parts=len(ids),groups=len(tree),picked=i+1,overlayPixels=pixels,
                    stored=True,paintOrderPreserved=True,unmodifiedStage=True,errors=errors)
        (out/'drawer.json').write_text(json.dumps(report,indent=2),'utf8')
        print(report)
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument('model',type=Path)
    a.add_argument('output',type=Path)
    a.add_argument('--chromium',type=Path)
    v=a.parse_args()
    test(v.model,v.output,v.chromium)
