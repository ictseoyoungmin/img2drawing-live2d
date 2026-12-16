"""Check projected curves or legacy WebGL geometry throughout motion and render a pose grid for visual review."""
from pathlib import Path
import argparse, json, base64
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
group=parser.add_mutually_exclusive_group()
group.add_argument('--showcase',action='store_true')
group.add_argument('--turn',action='store_true')
parser.add_argument('--chromium',type=Path)
args=parser.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as api:
    b=api.chromium.launch(**({'executable_path':str(args.chromium.resolve())} if args.chromium else {}),args=(['--disable-gpu'] if json.loads(args.model.read_text('utf8'))['rig'].get('space') else ['--use-gl=angle','--use-angle=swiftshader']))
    p=b.new_page()
    open_model(p,args.model)
    p.evaluate("""async()=>{window.av=new Puppet(document.getElementById('stage'),await assets());if(!av.g&&!av.ink)throw Error('Requires WebGL')}""")
    mode='turn' if args.turn else args.showcase
    space=p.evaluate("!!av.ink")
    if space:
        result=p.evaluate(Path(__file__).with_name('inkcheck.js').read_text(),mode)
        (args.out/'landmarks.json').write_text(json.dumps(result.pop('spans'),indent=2))
        (args.out/'spatial.json').write_text(json.dumps(result,indent=2))
        print({k:v for k,v in result.items() if k!='beats'},flush=True)
    else:
        data=p.evaluate(Path(__file__).with_name('landmarks.js').read_text())
        (args.out/'landmarks.json').write_text(json.dumps(data,indent=2))
        result=p.evaluate(Path(__file__).with_name('checkgeo.js').read_text(),mode)
        (args.out/'mesh.json').write_text(json.dumps(result,indent=2))
        print({k:v for k,v in result.items() if k!='beat'},flush=True)
    image=p.evaluate("""showcase=>{
      const c=canvas(1320,1024).getContext('2d');av.stage.width=660;av.stage.height=768;
      av.view=[AX-524*HS,RIG.eyes-552*HS,1048*HS,1219*HS];
      for(let i=0;i<12;i++){
        const sp=pendulums();let q;
        const tests=[{yaw:-1},{},{yaw:1},{pitch:1,roll:-.55},{pitch:-1,roll:.55},{open:.93,smile:.9,blinkL:1,blinkR:1}];
        for(let j=-36;j<=0;j++){
         q=sp(i<6?{...neutral(),...tests[i]}:(showcase==="turn"?turnInspection:showcase?expressionPose:performancePose)([5.45,5.6,5.9,6.2,6.7,12.4][i-6]+j/30),1/30)
        }
        av.draw(q);let x=i%4*330,y=Math.floor(i/4)*341;c.fillStyle=i%2?'#ebe6ea':'#544855';c.fillRect(x,y,330,341);
        c.drawImage(av.stage,0,0,660,682,x,y,330,341)
      }return c.canvas.toDataURL().split(',')[1]
    }""",mode)
    (args.out/'poses.png').write_bytes(base64.b64decode(image))
    image=p.evaluate('''()=>{
      const c=canvas(1600,1050).getContext('2d');av.stage.width=800;av.stage.height=700;
      av.view=[AX-317*HS,RIG.eyes-234*HS,634*HS,554.75*HS];
      for(let i=0;i<moods.length;i++){
        let q={...neutral(),...moods[i][2]};const sp=pendulums();for(let j=0;j<20;j++)sp(q,.033);
        av.draw(q);let x=i%4*400,y=Math.floor(i/4)*350;c.fillStyle='#f9eff3';c.fillRect(x,y,400,350);
        c.drawImage(av.stage,x,y,400,350);c.fillStyle='#302333';c.font='bold 16px sans-serif';c.fillText(('0'+(i+1)).slice(-2),x+16,y+28)
      }return c.canvas.toDataURL().split(',')[1]
    }''')
    (args.out/'expressions.png').write_bytes(base64.b64decode(image))
    b.close()
    if space:
        if result['nonfinite'] or result['badPaths'] or result['seam']>0.01:raise ValueError('Invalid curve frame')
        if result['clear']>1 or result['stress']>1:print('Review contact residuals')
    elif result['negative'] or result['min']<=0:raise ValueError('Invalid deformed geometry')
