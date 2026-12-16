"""Export fitted xyz and normals, plus registered, editable posed vector snapshots."""
from pathlib import Path
import sys,tempfile,json,argparse
sys.dont_write_bytecode=True
from playwright.sync_api import sync_playwright
from portrait import pack
from svg import save
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('model',type=Path);ap.add_argument('output',type=Path)
    ap.add_argument('--chromium',type=Path);ap.add_argument('--poses',type=Path,help='Array of normalized parameter objects.')
    a=ap.parse_args()
    model=json.loads(a.model.read_text('utf8'))
    if not model['rig'].get('space'):raise ValueError('Requires an enabled spatial project')
    controls=json.loads(a.poses.read_text('utf8')) if a.poses else [dict(yaw=x,pitch=y) for y in (0,-1,1) for x in (-1,-.5,0,.5,1)]
    if not isinstance(controls,list) or not controls or not all(isinstance(i,dict) for i in controls):raise ValueError('Expected pose list')
    a.output.mkdir(parents=True)
    def write(file,obj):
        (a.output/file).write_text(json.dumps(obj,separators=(',',':'),ensure_ascii=False,allow_nan=False),'utf8')
    with tempfile.TemporaryDirectory() as tmp,sync_playwright() as api:
        path=Path(tmp)/'study.html';pack(model,path)
        b=api.chromium.launch(**({'executable_path':str(a.chromium.resolve())} if a.chromium else {}),args=['--disable-gpu'])
        page=b.new_page();page.context.set_offline(True);page.goto(path.as_uri()+'#export')
        page.evaluate('''async()=>{window.av=new Puppet(canvas(W,H),await assets());av.view=[0,0,W,H]}''')
        write('construction.json',page.evaluate('inkConstruction()'))
        write('poses.json',controls)
        for i,p in enumerate(controls):
            data=page.evaluate('''input=>{
             let state=bounded(input);
             for(let k in input)if(!(Object.hasOwn(state,k)&&input[k]===state[k]))throw Error('Invalid control '+k);
             av.solve(state);return JSON.parse(JSON.stringify(av.snapshot()))
            }''',p)
            write(f'pose-{i:02}.json',data)
            save(data,a.output/f'pose-{i:02}.svg',{})
        b.close()
if __name__=='__main__':main()
