"""Rebuild self-contained players and the ES module from portable curves."""
from pathlib import Path
import argparse,sys,json
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from portrait import pack
from space import module
from tempfile import TemporaryDirectory
def build(target):
    target.mkdir(parents=True,exist_ok=True)
    (target/'sdk').mkdir(exist_ok=True)
    (target/'sdk/ink.mjs').write_text(module(),encoding='utf8')
    for src in sorted((root/'examples').glob('*.json')):
        doc=json.loads(src.read_text(encoding='utf8'))
        pack(doc,target/'docs/players'/(src.stem+'.html'))
if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('--check',action='store_true')
    a.add_argument('--out',type=Path,default=root)
    args=a.parse_args()
    if args.check:
        with TemporaryDirectory() as temp:
            d=Path(temp);build(d)
            for path in d.rglob('*'):
                if not path.is_file():continue
                name=path.relative_to(d)
                if path.read_bytes()!=(args.out/name).read_bytes():raise SystemExit('Stale build '+str(name))
            print('Players and SDK match source')
    else:build(args.out)
