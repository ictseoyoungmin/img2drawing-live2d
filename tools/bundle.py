"""Build a compact, offline installation archive without examples or reference art."""
from pathlib import Path
import argparse,zipfile
base=Path(__file__).resolve().parents[1]
def include():
    for name in ['SKILL.md','LICENSE','NOTICE.md','ASSET-LICENSE.md','requirements.txt','agents','assets','references','scripts']:
        source=base/name
        if source.is_file():yield source
        else:
            for f in sorted(source.rglob('*')):
                if f.is_file() and '__pycache__' not in f.parts and f.suffix not in ['.pyc','.pyo']:yield f
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('file',type=Path)
    p.add_argument('--check',action='store_true',help='Compare an existing skill archive with the source files')
    args=p.parse_args()
    out=args.file
    if args.check:
        with zipfile.ZipFile(out) as archive:
            entries={'img2drawing-live2d/'+f.relative_to(base).as_posix():f for f in include()}
            if sorted(archive.namelist())!=sorted(entries):
                raise SystemExit('Skill file list mismatch')
            for name,src in entries.items():
                if archive.read(name)!=src.read_bytes():
                    raise SystemExit('Stale skill entry '+name)
            print('Skill matches source',len(entries))
        raise SystemExit(0)
    out.parent.mkdir(exist_ok=True,parents=True)
    with zipfile.ZipFile(out,'x',compression=zipfile.ZIP_DEFLATED) as archive:
        for path in include():
            name='img2drawing-live2d/'+path.relative_to(base).as_posix()
            record=zipfile.ZipInfo(name,(2026,12,17,0,0,0))
            archive.writestr(record,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(out) as archive:
        assert archive.testzip() is None
        print(len(archive.namelist()),out)
