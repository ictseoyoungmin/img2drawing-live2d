"""Build a compact, offline installation archive without examples or reference art."""
from pathlib import Path
import argparse,zipfile
base=Path(__file__).resolve().parents[1]
def include():
    for name in ['SKILL.md','NOTICE.md','requirements.txt','agents','assets','references','scripts']:
        source=base/name
        if source.is_file():yield source
        else:
            for f in sorted(source.rglob('*')):
                if f.is_file() and '__pycache__' not in f.parts and f.suffix not in ['.pyc','.pyo']:yield f
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('file',type=Path)
    out=p.parse_args().file
    out.parent.mkdir(exist_ok=True,parents=True)
    with zipfile.ZipFile(out,'x',compression=zipfile.ZIP_DEFLATED) as archive:
        for path in include():
            name='img2drawing-live2d/'+path.relative_to(base).as_posix()
            record=zipfile.ZipInfo(name,(2026,12,17,0,0,0))
            archive.writestr(record,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(out) as archive:
        assert archive.testzip() is None
        print(len(archive.namelist()),out)
