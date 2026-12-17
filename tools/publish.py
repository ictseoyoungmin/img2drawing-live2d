"""First publication only. Uses the signed-in GitHub CLI and a clean public tree."""
import argparse,subprocess,shutil,json,sys,tempfile,time
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--publish',action='store_true',help='Create a new public repository under the authenticated account and enable Pages')
p.add_argument('--account',required=True)
a=p.parse_args()
root=Path(__file__).resolve().parents[1]
def call(*cmd,cwd=root,data=None):
    return subprocess.run(cmd,cwd=cwd,text=True,input=data,check=True,stdout=subprocess.PIPE).stdout.strip()
name=a.account+'/img2drawing-live2d'
assert (root/'docs/index.html').is_file()
assert all((root/'docs/players'/(n+'.html')).is_file() for n in ('Solene','Rin','Yura'))
assert (root/'SKILL.md').read_text('utf8').startswith('---\nname: img2drawing-live2d')
with tempfile.TemporaryDirectory() as td:
    stage=Path(td)
    for fn in ['README.md','README.ko.md','SKILL.md','.gitattributes','.gitignore','LICENSE','NOTICE.md','ASSET-LICENSE.md','requirements.txt','CHANGELOG.md','agents','assets','docs','examples','scripts','sdk','references','tools','tests']:
        src=root/fn
        if src.is_dir():shutil.copytree(src,stage/fn,ignore=shutil.ignore_patterns('__pycache__','*.pyc','.DS_Store','.env','.git'))
        else:shutil.copy2(src,stage/fn)
    for f in stage.rglob('*'):
        if f.is_file() and (f.name.startswith('subject.') or f.name=='session.checkpoint.json' or f.stat().st_size>95000000):
            raise SystemExit('Review '+f.name)
    def git(*args):return call('git',*args,cwd=stage)
    git('init','-b','main','-q');git('add','.')
    print('Files staged for',name,len(git('ls-files').splitlines()))
    if not a.publish:sys.exit(0)
    if call('gh','api','user','--jq','.login')!=a.account:sys.exit('Sign into the requested GitHub account in gh first')
    git('-c','user.name='+a.account,'-c','user.email='+a.account+'@users.noreply.github.com','commit','-qm','Release Spatial Ink 1.0.0')
    git('tag','v1.0.0')
    print(call('gh','repo','create',name,'--public','--description','Directly drawn, editable 2.5D portraits with a standalone animation studio.','--source',str(stage),'--remote','origin','--push',cwd=stage))
    git('push','origin','v1.0.0')
    endpoint='repos/'+name+'/pages'
    call('gh','api','-X','POST',endpoint,'--input','-',data=json.dumps(dict(source=dict(branch='main',path='/docs'))))
    for _ in range(40):
        state=json.loads(call('gh','api',endpoint))
        if state.get('status')=='built':
            print(state['html_url']);break
        if state.get('status')=='errored':sys.exit('Pages reported a build error')
        time.sleep(6)
    else:print('Pages requested. Check the deployment status in repository settings.')
