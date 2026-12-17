#!/usr/bin/env python3
"""Render gallery plates from the authored player and existing encoded films.

Usage: python render_gallery.py docs --chromium /usr/bin/chromium
Run once for each release. Expects the players and MP4s described in docs/index.html.
"""
from pathlib import Path
import argparse
import base64
import subprocess
from playwright.sync_api import sync_playwright

def output(*argv):
    return subprocess.check_output([str(a) for a in argv], text=True).strip()

def render_player(browser, pagefile, media):
    page=browser.new_page()
    page.context.set_offline(True)
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(pagefile.resolve().as_uri()+'#export')
    items=page.evaluate("""async()=>{
        const av=new Puppet(canvas(...MODEL.size),await assets());
        const render=(s,w,h)=>{av.stage.width=w;av.stage.height=h;av.view=s;
          av.draw({...neutral(),...RIG.portraitPose});return av.stage.toDataURL('image/png').split(',')[1]};
        const [w,h]=MODEL.size,r=RIG.eyeSpan*5.75;
        return {'':render([0,0,w,h],w,h),
          '-face':render([RIG.cx-r/2,RIG.eyes-.54*r,r,r],280,280)}
    }""")
    if errors:raise RuntimeError(errors)
    page.close()
    for suffix,data in items.items():
        (media/(pagefile.stem+suffix+'.png')).write_bytes(base64.b64decode(data))

def render_films(name, media, gif):
    for key,pos in [('turn',.192),('acting',.255),('replay',.764)]:
        src=media/f'{name}-{key}.mp4'
        secs=float(output('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',src))
        output('ffmpeg','-hide_banner','-loglevel','error','-y','-threads',2,'-ss',secs*pos,'-i',src,
               '-filter_threads',2,'-vf','scale=720:-2:flags=lanczos','-frames:v',1,'-q:v',2,src.with_suffix('.jpg'))
    if not gif:return
    render_acting(name,media)
    render_replay(name,media)

def render_replay(name,media):
    """Keep every action sample, including layer setup. Hold the completed pose."""
    src=media/(name+'-replay.mp4')
    dest=media/(name+'-replay.gif')
    filters=('settb=1/25,setpts=N,scale=360:360:flags=lanczos,split[a][b];'
             '[a]palettegen=max_colors=256:stats_mode=full[p];'
             '[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle')
    output('ffmpeg','-hide_banner','-loglevel','error','-y','-threads',2,'-i',src,
           '-filter_complex_threads',2,'-filter_complex',filters,'-r',25,
           '-fps_mode','cfr','-loop',0,'-final_delay',180,dest)
    print(name,'replay',dest.stat().st_size,flush=True)

def render_acting(name,media):
    # The close shot covers a blink, speech, a wink and the smile.
    side,left,top={'Solene':(800,140,16),'Rin':(940,70,0),'Yura':(710,185,4)}[name]
    dest=media/(name+'-acting.gif')
    for w,fps,colors in [(288,14,224),(272,13,208),(256,12,192),(240,11,176)]:
        filters=(f'fps={fps},crop={side}:{side}:{left}:{top},scale={w}:-2:flags=lanczos,split[a][b];'
                 f'[a]palettegen=max_colors={colors}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle')
        output('ffmpeg','-hide_banner','-loglevel','error','-y','-threads',2,'-ss','9.15','-t','5.5','-i',media/(name+'-acting.mp4'),
               '-filter_complex_threads',2,'-filter_complex',filters,'-loop',0,dest)
        size=dest.stat().st_size
        if size<=4_500_000:break
    print(name,w,fps,colors,size,flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('docs',type=Path)
    ap.add_argument('--chromium',type=Path)
    ap.add_argument('--names',nargs='+',default=['Rin','Yura','Solene'])
    ap.add_argument('--no-gif',action='store_true')
    args=ap.parse_args()
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--disable-gpu'],**({'executable_path':str(args.chromium.resolve())} if args.chromium else {}))
        for name in args.names:
            render_player(b,args.docs/'players'/(name+'.html'),args.docs/'media')
            render_films(name,args.docs/'media',not args.no_gif)
        b.close()
