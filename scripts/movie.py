"""Deterministically render a stand-alone project through Chromium to H.264."""
import argparse,base64,subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import json,sys,tempfile
sys.dont_write_bytecode=True
from portrait import pack
def open_model(page,source):
    with tempfile.TemporaryDirectory() as tmp:
        standard=Path(tmp)/'preview.html'
        pack(json.loads(source.read_text(encoding='utf8')),standard)
        page.context.set_offline(True)
        page.goto(standard.as_uri()+'#export')
parser=argparse.ArgumentParser()
parser.add_argument('model',type=Path)
parser.add_argument('out',type=Path)
parser.add_argument('--music',type=Path)
parser.add_argument('--chromium',type=Path)
parser.add_argument('--preview',action='store_true',help='short full-motion render for tests')
group=parser.add_mutually_exclusive_group()
group.add_argument('--orbit',action='store_true')
group.add_argument('--showcase',action='store_true')
args=parser.parse_args()
w,h,fps,count=(540,600,30,12) if args.preview else (1080,1200,30,480)
if args.orbit:w,h,fps,count=900,1000,60,480
elif not args.preview:
    board=json.loads(args.model.read_text('utf8'))['size']
    if board[0]>board[1]:w,h=round(board[0]/board[1]*540)*2,1080
args.out.parent.mkdir(parents=True,exist_ok=True)
if args.out.exists():raise FileExistsError(args.out)
with TemporaryDirectory(dir=args.out.parent) as tmp:
  base=Path(tmp)
  with sync_playwright() as api:
    b=api.chromium.launch(**({'executable_path':str(args.chromium.resolve())} if args.chromium else {}),args=(['--disable-gpu'] if json.loads(args.model.read_text('utf8'))['rig'].get('space') else ['--use-gl=angle','--use-angle=swiftshader']))
    p=b.new_page()
    open_model(p,args.model)
    p.evaluate('''async ([v,study])=>{const actor=new Puppet(document.getElementById("stage"),await assets());
      if(!actor.g&&!actor.ink)throw Error('Movie export requires WebGL');
      window.paintFrame=(study?fixedFilm:studioFilm)(actor,...v)}''',[[w,h,fps,args.showcase],args.orbit])
    for i in range(count):
        data=p.evaluate("i=>paintFrame(i).toDataURL('image/jpeg',.977).split(',')[1]",i)
        (base/f'{i:04}.jpg').write_bytes(base64.b64decode(data))
        if i%30==0:print(f'{i}/{count}',flush=True)
    b.close()
  cmd=['ffmpeg','-v','error','-framerate',str(fps),'-i',str(base/'%04d.jpg')]
  if args.music:
      if not args.music.is_file() or args.music.suffix.lower() not in ['.wav','.mp3','.ogg','.m4a']:raise ValueError('Use a local audio file')
      cmd+=['-protocol_whitelist','file','-i',str(args.music.resolve())]
  cmd+=['-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-crf','15','-preset','fast','-threads','5']
  if args.music:cmd+=['-c:a','aac','-b:a','192k','-shortest']
  cmd+=['-movflags','+faststart',str(base/'film.mp4')]
  subprocess.run(cmd,check=True)
  (base/'film.mp4').replace(args.out)
