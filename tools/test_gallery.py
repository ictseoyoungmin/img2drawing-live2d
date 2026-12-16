"""Regression check on a served Pages folder. No public network required."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import argparse, contextlib
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser()
ap.add_argument('docs',type=Path)
ap.add_argument('--chromium',type=Path)
a=ap.parse_args()
assert all((a.docs/'media'/f'{name}-{key}.mp4').is_file() for name in ['Rin','Yura','Solene'] for key in ['acting','turn','replay'])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
    def copyfile(self,*args):
        with contextlib.suppress(BrokenPipeError, ConnectionResetError):super().copyfile(*args)
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(a.docs))) as server, sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    b=p.chromium.launch(args=['--disable-gpu'],**({'executable_path':str(a.chromium.resolve())} if a.chromium else {}))
    url='http://127.0.0.1:'+str(server.server_port)
    errors=[]
    for width in [1440,769,390,320]:
        page=b.new_page(viewport={'width':width,'height':900},is_mobile=width<720)
        page.set_default_timeout(5000)
        page.on('pageerror',lambda err:errors.append(err.stack))
        page.on('response',lambda r:errors.append([r.status,r.url]) if r.status>=400 else None)
        page.goto(url)
        def ready():
            page.wait_for_selector('#stage.ready')
            assert page.evaluate('document.body.scrollWidth===document.documentElement.clientWidth'),width
        ready()
        assert page.evaluate("document.documentElement.lang==='en'")
        for name in ('Rin','Yura','Solene'):
            page.click(f'button[data-name={name}]')
            ready()
            assert page.inner_text('#person')==name
            assert page.get_attribute('#save','href')==f'players/{name}.html'
        page.click('#lang');ready()
        assert page.evaluate("document.documentElement.lang==='ko'")
        assert page.inner_text('#reels')=='움직임과 작화'
        for mode in ('orbit','showcase','auto'):
            page.click(f'button[data-mode={mode}]')
            assert page.get_attribute(f'button[data-mode={mode}]','aria-pressed')=='true'
        page.click('#toggle')
        assert page.get_attribute('#toggle','aria-label')=='재생'
        page.click('#toggle')
        for i in range(3):
            page.locator('a.movie').nth(i).click()
            page.wait_for_selector('dialog[open]')
            assert page.locator('video').get_attribute('src').endswith('.mp4')
            page.keyboard.press('Escape')
            page.wait_for_selector('dialog',state='hidden')
        print(width,'ok',errors,flush=True);page.close()
    b.close()
    server.shutdown()
    assert not errors,errors
