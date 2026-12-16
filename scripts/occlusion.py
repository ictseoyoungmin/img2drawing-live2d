"""Check pupil visibility against painted occluders in the eight-second turn."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,argparse
from portrait import pack
import sys,json
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('model',type=Path)
ap.add_argument('output',type=Path)
ap.add_argument('--pupils',nargs=2,required=True,help='Two pupil fill mark IDs in screen L R order.')
ap.add_argument('--lids',nargs='*',default=[],help='Optional names of lid layers over the pupils.')
ap.add_argument('--chromium',type=Path)
args=ap.parse_args()
if args.output.exists(): raise FileExistsError(args.output)
model=json.loads(args.model.read_text('utf8'))
if not model.get('rig',{}).get('space'):raise ValueError('Requires a spatial portrait')
marks={m['id']:m for layer in model['parts'] for m in layer['marks']}
if not all(marks.get(m,{}).get('clip') and marks[m]['fill'] for m in args.pupils):raise ValueError('Use clipped pupil fills')
if set(args.lids)-set(layer['name']for layer in model['parts']):raise ValueError('Unknown lid layer')
with tempfile.TemporaryDirectory() as temp,sync_playwright() as api:
 source=Path(temp)/'proof.html';pack(model,source)
 b=api.chromium.launch(executable_path=str(args.chromium.resolve()) if args.chromium else None,args=['--disable-gpu'])
 p=b.new_page();p.context.set_offline(True);p.goto(source.as_uri()+'#export')
 result=p.evaluate("""async([pupils,lids])=>{
 const av=new Puppet(canvas(900,1000),await assets()),sim=pendulums(),ctx=canvas(48,48).getContext('2d',{willReadFrequently:true});
 for(let j=-120;j<0;j++)sim(turnStudy(8+j/60),1/60);
 let records=[];
 for(let i=0;i<480;i++){
  const state=sim(turnStudy(i/60),1/60);
  if(state.blinkL>.12||state.blinkR>.12)continue;
  av.solve(state);
  const values=pupils.map(id=>{
   const m=av.index.get(id),xs=m.points.filter((_,i)=>i%2===0),ys=m.points.filter((_,i)=>i%2);
   const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
   const scale=Math.min(1,43/Math.max(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys)));
   const mass=()=>{let s=0,d=ctx.getImageData(0,0,48,48).data;for(let j=3;j<d.length;j+=4)s+=d[j];return s};
   ctx.resetTransform();ctx.clearRect(0,0,48,48);ctx.save();ctx.translate(24,24);ctx.scale(scale,scale);ctx.translate(-x,-y);
   ctx.fill(path2(m));let base=mass();ctx.globalCompositeOperation='destination-in';ctx.fill(path2(av.index.get(m.clip)));
   ctx.globalCompositeOperation='destination-out';
   let above=false;
   for(let a of av.groups){
     if(!above){above=a.marks.some(k=>k.id===id);continue}
     if(a.suppressed)continue;
     if(!['lock','bang','cap','wisp','clip'].includes(a.owner)&&!lids.includes(a.name))continue;
     for(let k of a.marks){
      if(a.hidden||(a.amount??1)<.5||k.clip||!k.fill||k.opacity<.5||typeof k.fill==='string'&&k.fill.length===9&&parseInt(k.fill.slice(-2),16)<180)continue;
      ctx.fill(path2(k))
     }
   }
   ctx.restore();return base?+(mass()/base).toFixed(3):0
  });
  records.push([i,...values]);
 }
 return {frames:records.length,min:['L','R'].map((_,i)=>records.reduce((a,b)=>a[i+1]<b[i+1]?a:b)),below80:records.filter(x=>Math.min(x[1],x[2])<.8).length}
 }""",[args.pupils,args.lids])
 print(result);args.output.write_text(json.dumps(result,indent=1),'utf8')
 b.close()
