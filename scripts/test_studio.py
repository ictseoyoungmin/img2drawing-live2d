"""Exercise the shipping studio offline. Use a model with at least one dynamic lock."""
from pathlib import Path
import argparse,hashlib,json
from playwright.sync_api import sync_playwright
def check(path,out,exe=None):
    out.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as api:
        b=api.chromium.launch(args=['--disable-gpu'],**({'executable_path':str(exe.resolve())} if exe else {}))
        p=b.new_page(viewport={'width':1450,'height':930})
        errors=[];p.on('pageerror',lambda err:errors.append(str(err)))
        p.context.set_offline(True);p.set_default_timeout(9000)
        def load(file,query=''):
            p.goto(file.resolve().as_uri()+query)
            p.wait_for_function('!!window.Portrait')
            p.click('#edit')
            p.wait_for_timeout(220)
        def capture(label):
            p.screenshot(path=str(out/(label+'.png')))
        ev=p.evaluate
        def select(i):
            p.fill('#filter','#'+str(i+1));p.locator('.choose').click()
            p.click('#crumb')
        def state():
            return ev("MODEL.parts[+$('parts').value]")
        def digest(sel):
            return hashlib.sha256(ev("k=>document.querySelector(k).toDataURL()",sel).encode()).hexdigest()
        def change(k,v):
            ev("""([id,v])=>{const e=document.getElementById(id);e.value=v;
            for(const name of ['input','change'])e.dispatchEvent(new Event(name,{bubbles:true}))}""",[k,v])
        load(path,'?lang=en')
        assert p.inner_text("#edit")=='Back to stage'
        source=ev('MODEL.parts')
        slots=[i for i,a in enumerate(source) if a.get('root') and a['owner']=='lock']
        i=max(slots,key=lambda i:len(source[i].get('binding',{})))
        select(i)
        capture('drawer')
        p.click('#language');assert p.inner_text("#edit")=='연기로 돌아가기'
        p.click('#language');assert p.inner_text("#partName").endswith(source[i]['name'])
        p.click('#lockPart');assert state()['locked']
        assert all(p.is_disabled('#'+k) for k in ('fade','movePart','handles','inertia','root0','undoPart'))
        p.keyboard.press('Control+z');assert not state().get('locked')
        p.keyboard.press('Control+Shift+z');assert state()['locked']
        p.click('#lockPart');assert not state().get('locked')
        p.click('#shelfTitle .layerLock')
        assert ev("MODEL.parts.filter(a=>a.folder[0]===MODEL.parts[+$('parts').value].folder[0]).every(a=>a.locked)")
        p.click('#revert');assert not state().get('locked')
        p.click('#showPart');assert state()['hidden']
        p.click('#revert');assert not state().get('hidden')
        change('fade',32);assert state()['amount']==.32
        p.click('#revert');assert state().get('amount',1)==1
        p.click('#redo');assert state()['amount']==.32
        p.locator('#swatches input').first.evaluate("""e=>{e.value='#ee5500';e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))}""")
        assert '#ee5500' in str(state()['marks'])
        p.click('#revert');assert state()['marks']==source[i]['marks']
        p.click('#expandKeys')
        assert p.is_visible('#keyModal')
        captures=[digest('#largeKeys [data-key='+k+'] canvas') for k in ('west','rest','east')]
        assert len(set(captures))==3
        capture('keyframes')
        p.click('#largeKeys [data-key=east]');assert p.input_value('#poseKey')=='east'
        change('offset',9);assert state()['binding']['offset']==9
        change('frequency',.8);change('damping',1.92);change('inertia',.41)
        change('root0',int(source[i]['root'][0])+1)
        if p.locator('#socketnear').count():
            change('socketnear',3);assert state()['binding']['socket']['near']==3
        if p.locator('#massClass').count():
            p.select_option('#massClass','fine')
            assert state()['binding']['massClass']=='fine'
        q=state();assert q['binding']['inertia']==.41 and q['binding']['damping']==1.92 and q['binding']['frequency']==.8
        assert q['root'][0]==int(source[i]['root'][0])+1
        p.locator('#springControls').scroll_into_view_if_needed();capture('controls')
        p.click('#swing');p.wait_for_timeout(600);assert p.get_attribute('#swing','aria-pressed')=='true'
        p.click('#swing');assert p.get_attribute('#swing','aria-pressed')=='false'
        p.click('#undoPart');assert state()==source[i]
        p.click('#revert');assert state()==q
        p.click('#lockPart')
        q=state()
        for k in ('saveFile','saveModel'):
            with p.expect_download() as d:p.click('#'+k)
            d.value.save_as(out/d.value.suggested_filename)
        assert json.loads((out/'portrait.json').read_text())['parts'][i]==q
        load(out/'Portrait-Edit.html')
        assert p.inner_text("#edit")=='Back to stage'
        select(i);assert state()==q
        for width in (1100,960,760,390,320):
            p.set_viewport_size({'width':width,'height':844})
            p.wait_for_timeout(90)
            assert ev('document.documentElement.scrollWidth')<=width
            assert ev("document.querySelector('aside').scrollWidth<=document.querySelector('aside').clientWidth+1"),width
            if width==390:
                ev("scrollTo(0,0)");capture('mobile')
                p.click('#showTree');capture('drawer-mobile');p.click('#fold')
        assert not errors,errors
        b.close()
        log=dict(offline=True,model=path.name,layer=i+1,part=q['name'],views=captures,locked=q['locked'],opacity=q['amount'],material=q['binding'].get('massClass'),widths=[1100,960,760,390,320],errors=errors)
        (out/'studio.json').write_text(json.dumps(log,indent=2))
        print(log)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('player',type=Path);parser.add_argument('out',type=Path)
    parser.add_argument('--chromium',type=Path)
    args=parser.parse_args()
    check(args.player,args.out,args.chromium)
