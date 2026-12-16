"""Compile Solene from the authored drawing commands, with no source pixels."""
from pathlib import Path
import os,sys,subprocess,argparse,json
import cairo
p=argparse.ArgumentParser()
p.add_argument('out',type=Path)
p.add_argument('--full',action='store_true')
p.add_argument('--replay',action='store_true')
a=p.parse_args()
root=Path(__file__).resolve().parents[1]
dest=a.out.resolve();src=dest/'recipe'
dest.mkdir(parents=True);src.mkdir()
env=dict(os.environ,S=str(root),PYTHONDONTWRITEBYTECODE='1')
def run(path,*args):
    subprocess.run([sys.executable,root/path,*args],cwd=dest,env=env,check=True)
run('examples/solene/draw.py')
w,h=json.loads((src/'rig.json').read_text('utf8'))['artboard']
sheet=cairo.ImageSurface(cairo.FORMAT_RGB24,w,h)
context=cairo.Context(sheet);context.set_source_rgb(1,1,1);context.paint()
sheet.write_to_png(str(src/'subject.png'))
run('scripts/portrait.py','build','recipe','final',*(['--full'] if a.full else []))
expected=root/'examples/Solene.json'
if json.loads(expected.read_text('utf8'))!=json.loads((dest/'final/portrait.json').read_text('utf8')):
    raise ValueError('Rebuilt curves differ from the release example')
print('Reproduced every layer, path, key and binding without a reference texture')
if a.replay:run('scripts/replay.py','final','history','--subject','recipe/subject.png','--step','2')
