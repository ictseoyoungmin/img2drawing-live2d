"""Offline, registered reference and native replay with live folder, pose and gaze review."""
from pathlib import Path
import sys,argparse,json,base64
sys.dont_write_bytecode=True
from portrait import verify
from space import module
def build(model,source,out):
    doc=json.loads(model.read_text('utf8'))
    verify(doc)
    if not doc['rig'].get('space'):raise ValueError('Requires Spatial Ink')
    mime={'.jpg':'jpeg','.jpeg':'jpeg','.png':'png','.webp':'webp'}[source.suffix.lower()]
    ref='data:image/'+mime+';base64,'+base64.b64encode(source.read_bytes()).decode('ascii')
    target=Path(__file__).resolve().parents[1]/'assets'/'atlas.html'
    page=target.read_text('utf8').replace('/*SDK*/',module().replace('export function createPortrait','function createPortrait')).replace('@@REF@@',ref)
    page=page.replace('/*MODEL*/',json.dumps(doc,allow_nan=False,separators=(',',':')).replace('<','\\u003c'))
    out.parent.mkdir(exist_ok=True,parents=True)
    if out.suffix.lower()!='.html':raise ValueError('Expected an HTML output')
    with out.open('x',encoding='utf8') as f:f.write(page)
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('model',type=Path);p.add_argument('reference',type=Path);p.add_argument('output',type=Path)
    a=p.parse_args();build(a.model,a.reference,a.output)
