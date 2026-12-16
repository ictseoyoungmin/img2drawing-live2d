"""Visual inspection of actual HTML players. Uses Pillow and Playwright."""
import argparse,base64,io,json,math,hashlib
from pathlib import Path
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
ap=argparse.ArgumentParser()
ap.add_argument('out',type=Path)
ap.add_argument('players',type=Path,nargs='+')
ap.add_argument('--chromium',type=Path)
ap.add_argument('--temporal',action='store_true')
ap.add_argument('--edit',action='store_true')
ap.add_argument('--quick',action='store_true')
args=ap.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
def picture(url):
 return Image.open(io.BytesIO(base64.b64decode(url)))
def board(tiles,name,ncols,w,h):
 out=Image.new('RGB',(ncols*w,math.ceil(len(tiles)/ncols)*(h+24)),(255,251,248))
 pen=ImageDraw.Draw(out)
 for idx,(im,label) in enumerate(tiles):
  y,x=divmod(idx,ncols);x*=w;y*=h+24;im=im.resize((w,h),Image.Resampling.LANCZOS)
  if idx%2:pen.rectangle([x,y,x+w-1,y+h-1],fill='#443a4c')
  out.paste(im,(x,y),im)
  pen.text((x+5,y+h+5),label,fill='#35263c')
 out.save(name,quality=94)
def check_editor(p,dest,output):
 # Open the same player in stage mode after the export probes.
 p.set_default_timeout(12000)
 ev=p.evaluate
 ev("Portrait.at(6)")
 p.click('#edit');p.wait_for_timeout(150)
 if ev("document.documentElement.lang!='en'"):p.click('#language')
 q=ev("MODEL.parts.findIndex(a=>a.root&&a.owner==='lock')")
 assert q>=0
 def change(k,v):
  ev("""([id,value])=>{const e=document.getElementById(id);e.value=value;
  for(const name of ['input','change'])e.dispatchEvent(new Event(name,{bubbles:true}))}""",[k,v])
 def current():
  return ev("MODEL.parts[+$('parts').value]")
 def select(i):
  p.fill('#filter','#'+str(i+1));p.locator('.choose').first.click();p.click('#crumb')
  assert ev("+$('parts').value")==i
 def checkpoints():
  return ev("""()=>['west','rest','east'].map(key=>{
  const canvas=document.querySelector('#keysGrid [data-key='+key+'] canvas');
  const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
  let s=0;for(let i=3;i<d.length;i+=4)s+=d[i];return s})""")
 select(q)
 initial=current()
 p.wait_for_timeout(100)
 checks=checkpoints();assert len(set(checks))==3 and min(checks)>10000,checks
 p.click('#lockPart')
 assert current()['locked']
 fields=ev("""()=>['fade','movePart','relief','handles','root0','frequency','damping','massClass','inertia','undoPart'].filter(id=>document.getElementById(id)).map(id=>[id,document.getElementById(id).disabled])""")
 assert all(v for k,v in fields)
 change('inertia',.23)
 change('fade',37)
 assert {k:v for k,v in current().items() if k!='locked'}==initial
 p.click('#revert');assert current()==initial
 change('fade',37)
 change('inertia',.23)
 p.select_option('#massClass','fine')
 a=current();assert a['amount']==.37 and a['binding']['inertia']==.23 and a['binding']['massClass']=='fine'
 select((q+2)%ev("MODEL.parts.length"))
 for _ in range(3):p.click('#revert')
 assert current()==initial,(q,current()['name'])
 for _ in range(3):p.click('#redo')
 assert ev("MODEL.parts["+str(q)+"]")==a
 selectionAfterRedo=ev("+$('parts').value")
 if selectionAfterRedo!=q:select(q)
 p.click('#lockPart');a=current()
 with p.expect_download() as down:p.click('#saveFile')
 editcopy=dest/'reopen.html'
 if editcopy.exists():raise FileExistsError(editcopy)
 down.value.save_as(editcopy)
 p.goto(editcopy.resolve().as_uri());p.wait_for_function('!!window.Portrait');p.click('#edit')
 select(q)
 assert current()==a and p.is_disabled('#handles')
 editcopy.unlink()
 assert ev('document.documentElement.lang')=='en'
 ev("document.getElementById('language').click()")
 assert ev('document.documentElement.lang')=='ko'
 p.set_viewport_size({'width':390,'height':844})
 p.wait_for_timeout(150)
 assert ev('document.documentElement.scrollWidth<=window.innerWidth')
 output['editor']={'lock':True,'lockedFields':[k for k,v in fields],'edited':initial['name'],'undoRedoCrossLayer':True,'selectedAfterRedo':selectionAfterRedo,'savedHTMLReopened':True,'localization':'en→ko','keyAlphaSums':checks,'width':390}
 print('Editor OK',output['editor'])

with sync_playwright() as pw:
 browser=pw.chromium.launch(args=['--disable-gpu'],executable_path=str(args.chromium.resolve()) if args.chromium else None)
 for player in args.players:
  label=player.stem
  dest=args.out/label;dest.mkdir(parents=True,exist_ok=True)
  errors=[]
  p=browser.new_page(viewport={'width':1360,'height':880});p.context.set_offline(True)
  p.on('pageerror',lambda e:errors.append(e.stack))
  p.goto(player.resolve().as_uri()+'#export')
  p.evaluate((root/'probe.js').read_text())
  output={'model':label,'sha256':hashlib.sha256(player.read_bytes()).hexdigest()}
  if not args.quick:
   data=p.evaluate('review.all()')
   output.update(data)
   output['arm']=p.evaluate((root/'hand.js').read_text())
   print(label,'top',[(r['field'],r['eye'],r['eyes'][r['eye']]['full'],str(r['pose'])) for r in data['top'][:6]],flush=True)
   tiles=[]
   for t in data['top']:
    a=t['pose'];im=picture(p.evaluate('p=>review.draw(p,true)',a))
    tiles.append((im, f"yaw={a['yaw']:+g} pitch={a.get('pitch',0):+g} gaze={a.get('gazeX',0):+g},{a.get('gazeY',0):+g} visibility "+' '.join(f"{v['full']:.1%}" for v in t['eyes'])))
   board(tiles,dest/'sight.jpg',3,362,130)
   tiles=[]
   for pitch in [-1,0,1]:
    for yaw in [-1,-.5,0,.5,1]:
     im=picture(p.evaluate('p=>review.draw(p)',{'yaw':yaw,'pitch':pitch}))
     im.save(dest/f'{yaw}_{pitch}.png')
     tiles.append((im, f"yaw {yaw:+g}  pitch {pitch:+g}"))
   board(tiles,dest/'turns.jpg',5,270,300)
  if args.temporal:
   result=p.evaluate((root/'temporal.js').read_text())
   output['temporal']=result
   print(label,str(result)[:500],flush=True)
  if args.edit:
   p.goto(player.resolve().as_uri());p.wait_for_function('!!window.Portrait')
   check_editor(p,dest,output)
  output['errors']=errors
  assert not errors,errors[:2]
  (dest/'report.json').write_text(json.dumps(output,indent=1,ensure_ascii=False))
  print('errors',errors[:1],flush=True)
  p.close()
 browser.close()
