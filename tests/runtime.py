"""Exercise bundled SDK models offline. Run from any directory using Python + Playwright."""
import argparse,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from space import module
from portrait import verify
def check(chromium,files,out):
    assert (root/'sdk/ink.mjs').read_text('utf8')==module(), 'Rebuild sdk/ink.mjs'
    result={}
    with sync_playwright() as api:
        browser=api.chromium.launch(args=['--disable-gpu'],**({'executable_path':str(chromium.resolve())} if chromium else {}))
        t=browser.new_page();t.context.set_offline(True)
        t.evaluate("""async src=>{window.openInk=(await import(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))).createPortrait}""",module())
        for file in files:
            d=json.loads(file.read_text('utf8'));verify(d)
            report=t.evaluate("""d=>{
             const canvas=()=>Object.assign(document.createElement('canvas'),{width:260,height:300});
             const a=openInk(canvas(),d),b=openInk(canvas(),d);
             const check=(v,msg)=>{if(!v)throw Error(msg)};
             const folder=a.hierarchy()[0],channels=a.expressions.length;
             const mix=a.compose([[1,.65],[3,.35]],{gazeX:-.5,open:.44});
             check(Math.abs(mix.smile-(.76*.65-.1*.35))<1e-8&&mix.open===.44&&mix.gazeX===-.5,'blend');
             check(a.showFolder([folder.name],false)>0,'folder');
             check(!b.hierarchy().some(g=>g.children.some(h=>h.layers.some(l=>l.suppressed))),'isolation');
             a.showFolder([folder.name],true);
             for(let i=0;i<channels;i++)a.frame(a.pose(i));
             const mat=a.construction().materials,probes=d.parts.filter(x=>x.root).map(x=>x.marks[0].id);
             const displaced=mat.map(()=>0);
             a.reset();b.reset();let peak=0,count=0;
             for(let i=0;i<=240;i++){
               const pose=a.sample(i/30,'turn');
               const moved=a.frame(pose,1/30);b.reset();b.frame(pose,0);
               for(const [j,id] of probes.entries()){
                  const x=a.points(id),y=b.points(id);
                  for(let k=0;k<x.length;k+=2){
                    const dist=Math.hypot(x[k]-y[k],x[k+1]-y[k+1]);
                    check(Number.isFinite(dist)&&dist<d.size[0]*.22,'non-finite');
                    displaced[j]=Math.max(dist,displaced[j])
                  }
               }
               peak=Math.max(peak,moved.contact.remaining,moved.surface.after);count++
             }
             a.track({jawOpen:.8,eyeBlinkRight:.8},{yaw:.2});
             const size=a.snapshot().size;a.dispose();b.dispose();
             let stopped=false;try{a.frame()}catch{stopped=true}
             check(stopped&&channels===12,'dispose/presets');
             return {size,channels,count,peak,materials:mat.map((m,i)=>({...m,maxDeformation:+displaced[i].toFixed(4)}))}
            }""",d)
            assert report['size']==d['size'] and report['peak']<.1,report['peak']
            result[file.stem]=report
            print(file.stem,report['count'],report['peak'],flush=True)
        browser.close()
    if out:out.write_text(json.dumps(result,ensure_ascii=False,indent=2),'utf8')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--chromium',type=Path);p.add_argument('--out',type=Path)
    p.add_argument('models',nargs='*',type=Path);o=p.parse_args()
    models=o.models or list(sorted((root/'examples').glob('*.json')))
    if not models:p.error('Pass one or more portrait JSONs')
    check(o.chromium,models,o.out)
