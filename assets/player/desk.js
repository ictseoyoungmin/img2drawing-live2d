// Direct key drawing on the posed canvas. No screenshot is stored.
function inkDesk(refresh){
 const root=$('keydesk'),selector=$('parts'),stroke=$('curve'),key=$('poseKey'),stage=actor.stage,host=$('view');
 const current=()=>MODEL.parts[Number(selector.value)];
 const mark=()=>current().marks[Number(stroke.value)||0];
 const record=()=>actor.record();
 let dragging=null,pick=0,locked=false;
 root.hidden=false;
 const viewKeys={rest:[0,0],...VIEW_KEYS};
 for(const [k,[x,y]] of Object.entries(viewKeys)){
    const f=n=>(n>0?'+':'')+n+'°';
    key.add(new Option(k==='rest'?'정면 원화':(x?'좌우 '+f(x*RIG.yaw):'')+(y?' 상하 '+f(y*RIG.pitch):''),k))
 }
 function controls(){
   const a=current(),m=mark();if(!m)return;
   $('coord').textContent=(pick+1)+' / '+m.points.length/2;
   const z=a.depths?.[m.id]?.[pick]??0;$('relief').value=z;$('zout').textContent=String(z);
   $('relief').disabled=!!a.locked||['body','neck','shade','tie'].includes(a.owner)||!!a.binding?.pin;
   $('inertia').disabled=!!a.locked||!a.root;
   $('inertia').value=channel(a,'inertia',1);$('dynval').textContent=Number($('inertia').value).toFixed(2);
   for(const update of rigFields.values())update();
   for(const b of $('keysGrid').children)press(b,b.dataset.key===key.value)
 }
 function select(){
   pick=0;stroke.replaceChildren();
   current().marks.forEach((m,i)=>stroke.add(new Option(m.id+'  ·  '+tr(m.line?'선':'면')+'  '+m.points.length/2,i)));
   buildFields();controls();paintPose()
 }
 function sync(){
   actor.bind();spring=pendulums();controls();paintPose();actor.refreshKeys();actor.refreshThumb?.()
 }
 function snap(){
   if(!key.value||key.value==='free')key.value='rest';
   play(false);locked=true;pointer.active=false;
   const [yaw,pitch]=viewKeys[key.value];pose={...neutral(),yaw,pitch};
   $('turn').value=yaw*100;$('pt').value=pitch*100;$('rl').value=0;
   $('degree').textContent=(yaw*RIG.yaw)+'°';$('pd').textContent=(pitch*RIG.pitch)+'°';$('rd').textContent='0°';
   $('gx').value=$('gy').value=0;$('gxout').textContent=$('gyout').textContent='0';
   $('editMood').value=0;chosen=0;controls();paintPose()
 }
 // Render neutral key views in a separate surface. Reuse the solved rig and
 // contact bindings but never replace the main canvas, its hit paths or pose.
 const cards=[['west',-1],['rest',0],['east',1]],modal=$('keyModal');
 const preview=Object.create(actor);
 let full=false,queued=0,flight=null;
 $('compareStrip').hidden=false;
 function card(k,x,large){
   const b=document.createElement('button'),c=canvas(large?640:240,large?720:240);
   const lab=document.createElement('span');
   lab.textContent=(x>0?'+':'')+x*RIG.yaw+'°';
   b.append(c,lab);b.dataset.key=k;
   b.onclick=()=>{if(modal.open)modal.close();key.value=k;snap()};
   return b
 }
 for(const [k,x] of cards){
   $('keysGrid').append(card(k,x,false));
   $('largeKeys').append(card(k,x,true))
 }
 function showFrames(large){
   const grid=large?$('largeKeys'):$('keysGrid');
   for(const b of grid.children){
     const s=b.firstChild;
     preview.stage=s;preview.ctx=s.getContext('2d');
     const height=1160*VS,width=height*s.width/s.height;
     preview.view=large&&full?frameView(0,s.width,s.height,0):[AX-width/2,RIG.eyes-height*.49,width,height];
     preview.draw({...neutral(),yaw:viewKeys[b.dataset.key][0]});
     press(b,b.dataset.key===key.value)
   }
 }
 actor.refreshKeys=()=>{
    if(queued)return;
    queued=requestAnimationFrame(()=>{
      queued=0;
      if(document.body.classList.contains('editing')){
        showFrames(false);if(modal.open)showFrames(true)
      }
    })
 };
 $('expandKeys').onclick=()=>{showFrames(true);modal.showModal()};
 $('closeKeys').onclick=()=>modal.close();
 $('baseCrop').onclick=()=>{full=!full;$('baseCrop').textContent=tr(full?'얼굴 확대':'전체 보기');showFrames(true)};
 // Rig controls are rebuilt only when selecting a layer. In-place updates
 // preserve focus and one history entry per complete slider gesture.
 const rigFields=new Map();
 function buildFields(){
   const a=current(),b=a.binding||{},socket=b.socket;
   const mounts=$('mountFields'),springs=$('springFields');
   mounts.replaceChildren();springs.replaceChildren($('inertia').parentElement);rigFields.clear();
   const bind=(k,v)=>{a.binding??={};a.binding[k]=v};
   function field(key,label,lo,hi,step,get,set,host=mounts){
      const wrap=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
      input.type='range';input.min=lo;input.max=hi;input.step=step;input.id=key;
      input.oninput=()=>{
         if(a.locked)return;
         const v=Number(input.value);
         actor.record([a],input);set(v);sync()
      };
      wrap.append(tr(label),out,input);host.append(wrap);
      rigFields.set(key,()=>{input.disabled=!!a.locked;input.value=get();out.textContent=Number(input.value).toFixed(step<1?2:0)})
   }
   if(!['body','neck','shade','tie'].includes(a.owner)&&!socket?.rigid)
     field('offset','파츠 깊이',-400,400,1,()=>channel(a,'offset',0),v=>bind('offset',v));
   if(b.arc){
      const labels=['가닥 깊이','회전 반경','자유 투영'];
      labels.forEach((title,j)=>field('arc'+j,title,j?0:-450,j?1:450,j?.01:1,()=>b.arc[j],v=>{b.arc[j]=v}))
   }
   if(b.pin){
      field('pinAngle','핀 각도',-180,180,1,()=>b.pin[2],v=>{b.pin[2]=v})
   }
   if(socket){
      if(socket.curve)field('anchorT','부착 위치',0,1,.01,()=>socket.at[2],v=>{socket.at[2]=v});
      else for(let i=0;i<2;i++)field('socket'+i,i?'부착 Y':'부착 X',-300,i?H+300:W+300,1,()=>socket.at[i],v=>{
         socket.at[i]=v;if(socket.rigid)b.pin[i]=v
      });
      for(const [k,title] of [['near','가까운 쪽'],['far','먼 쪽']])
       field('socket'+k,title,-200,200,1,()=>socket[k]||0,v=>{socket[k]=v});
      if(!socket.rigid)field('compression','폭 압축',0,.9,.01,()=>socket.compress||0,v=>{socket.compress=v});
      if(a.root)field('hold','부착 강도',0,1,.01,()=>socket.hold||0,v=>{socket.hold=v})
   }
   if(a.root){
      for(let i=0;i<2;i++)field('root'+i,i?'뿌리 Y':'뿌리 X',-300,i?H+300:W+300,1,()=>a.root[i],v=>{
         if(Math.hypot(v-a.tip[i],a.root[1-i]-a.tip[1-i])>=12)a.root[i]=v
      });
      if('slide' in b||RIG.surfaces?.some(row=>row[0]===a.name))
        field('slide','빗겨가기',0,1,.01,()=>a.binding?.slide||0,v=>bind('slide',v));
      field('frequency','진동수',.35,1.6,.01,()=>channel(a,'frequency',1),v=>bind('frequency',v),springs);
      field('damping','감쇠',.5,2.6,.01,()=>channel(a,'damping',1.36),v=>bind('damping',v),springs);
      field('gain','진폭',.01,2,.01,()=>a.gain,v=>{a.gain=v},springs);
      if(SPACE.hair?.version>=3&&a.owner!=='tie'){
        const label=document.createElement('label'),s=document.createElement('select');s.id='massClass';
        for(const [k,n] of [['auto','자동'],['fine','잔머리'],['ribbon','리본형'],['bundle','굵은 다발'],['charm','참 장식']])s.add(new Option(tr(n),k));
        s.value=b.massClass||'auto';s.disabled=!!a.locked;
        s.onchange=()=>{
          if(a.locked)return;
          actor.record();
          if(s.value==='auto'){if(a.binding)delete a.binding.massClass}else bind('massClass',s.value);
          sync()
        };
        const note=document.createElement('div'),type=document.createElement('strong'),mass=document.createElement('small');
        note.className='massNote';note.append(type,mass);
        label.append(tr('가닥 유형'),s);springs.append(label,note);
        rigFields.set('massClass',()=>{
           s.disabled=!!a.locked;
           const mat=strandModel(a);
           type.textContent=Array.from(s.options).find(o=>o.value===mat.kind)?.text||'';
           mass.textContent=tr('상대 질량')+' ×'+mat.mass.toFixed(2)
        })
      }
   }
   $('rigControls').hidden=!mounts.children.length;
   $('springControls').hidden=!a.root;
   $('attachmentName').textContent=socket?.parent||''
 }
 function stopFlight(){
   if(!flight)return;
   cancelAnimationFrame(flight.frame);pose=flight.pose;flight=null;press('swing',false);paintPose()
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#swing'))stopFlight()},true);
 document.addEventListener('keydown',stopFlight,true);
 $('swing').onclick=()=>{
    if(flight){stopFlight();return}
    flight={pose};press('swing',true);
    const solve=pendulums(),start=performance.now(),base=pose.yaw;
    let last=start;
    function draw(now){
       if(!flight)return;
       if(now-start>3600||!document.body.classList.contains('editing')){stopFlight();return}
       const t=(now-start)/3600;
       const yaw=base+((base>0?-1:1)*Math.sin(TAU*t)-base)*Math.min(smooth(0,.15,t),1-smooth(.8,1,t));
       pose=solve({...neutral(),yaw},Math.min(.06,Math.max(.001,(now-last)/1000)));
       last=now;paintPose();flight.frame=requestAnimationFrame(draw)
    }
    flight.frame=requestAnimationFrame(draw)
 };
 actor.deskState=()=>({pick,stroke:stroke.value,key:key.value,handles:$('handles').checked});
 actor.loadDesk=state=>{
   stroke.value=state.stroke;pick=state.pick;key.value=state.key;
   $('handles').checked=state.handles&&!current().locked;
   if(key.value==='free'){$('turn').oninput();controls()}else snap()
 };
 actor.updateControls=controls;
 actor.translateDesk=()=>{
   for(const [i,[k,[x,y]]] of Object.entries(viewKeys).entries()){
     const f=n=>(n>0?'+':'')+n+'°';
     key.options[i+1].text=k==='rest'?tr('정면 원화'):(x?tr('좌우')+' '+f(x*RIG.yaw):'')+(y?' '+tr('상하')+' '+f(y*RIG.pitch):'')
   }
   current().marks.forEach((m,i)=>stroke.options[i].text=m.id+'  ·  '+tr(m.line?'선':'면')+'  '+m.points.length/2);
   buildFields();controls()
 };
 $('relief').oninput=()=>{
    let a=current(),m=mark();if(a.locked)return;actor.record([a],$('relief'));a.depths??={};a.depths[m.id]??=Array(m.points.length/2).fill(0);
    a.depths[m.id][pick]=+$('relief').value;sync()
 };
 $('inertia').oninput=()=>{let a=current();if(a.locked)return;actor.record([a],$('inertia'));a.binding??={};a.binding.inertia=+$('inertia').value;sync()};
 selector.addEventListener('change',select);stroke.onchange=()=>{pick=0;controls();paintPose()};
 $('handles').onchange=()=>{$('handles').checked?snap():paintPose()};
 $('guides').onchange=()=>paintPose();key.onchange=snap;
 for(const id of ['pt','turn','rl','gx','gy','editMood'])$(id).addEventListener(id==='editMood'?'change':'input',()=>{
   locked=false;key.value='free';$('handles').checked=false;controls();paintPose()
 });
 $('edit').addEventListener('click',()=>{if(document.body.classList.contains('editing')){key.value='rest';snap();actor.refreshKeys()}});
 function coords(e){
   const b=stage.getBoundingClientRect(),[x,y,w,h]=actor.view;
   return [x+(e.clientX-b.left)*w/b.width,y+(e.clientY-b.top)*h/b.height]
 }
 const active=()=>locked&&!current().locked&&!flight&&document.body.classList.contains('editing')&&$('handles').checked&&!playing;
 host.addEventListener('pointerdown',e=>{
    if(!active()||e.target.closest('button,#tools,#bar,#pickBar'))return;
    const a=current(),m=mark(),[x,y]=coords(e),pts=actor.index.get(m.id).points;
    let best=14*actor.view[2]/stage.getBoundingClientRect().width,n=-1;
    for(let j=0;j<pts.length;j+=2){let d=Math.hypot(x-pts[j],y-pts[j+1]);if(d<best){n=j;best=d}}
    if(n<0)return;
    e.stopImmediatePropagation();host.setPointerCapture(e.pointerId);pick=n/2;
    if((SPACE.seams||[]).some(([,id,N])=>id===m.id&&pick<N)){
       toast('연결된 윤곽입니다. 원본 곡선을 선택하세요.');controls();return
    }
    const k=key.value;
    const fresh=k!=='rest'&&!m.keys[k];
    const drawingCamera={...camera(pose),dx:0,dy:0};
    const tar=k==='rest'?m.points:fresh?spatialFrame(a,m,drawingCamera,weights(pose,a.side),actor.delta.get(m)).points:m.keys[k];
    const targets=k==='rest'?[tar,...Object.values(m.keys)]:[tar];
    const affected=[n];
    if(n===0&&Math.hypot(tar[0]-tar.at(-2),tar[1]-tar.at(-1))<.001)affected.push(tar.length-2);
    if(n===tar.length-2&&Math.hypot(tar[0]-tar.at(-2),tar[1]-tar.at(-1))<.001)affected.push(0);
    dragging={x,y,fresh,k,m,moved:false,affected,targets,base:targets.map(v=>v.slice()),id:e.pointerId};
    controls();paintPose()
 },true);
 host.addEventListener('pointermove',e=>{
    if(!dragging||e.pointerId!==dragging.id)return;
    const [x,y]=coords(e),d=dragging;
    if(!d.moved){
       if(Math.hypot(x-d.x,y-d.y)<.1)return;
       record();if(d.fresh)d.m.keys[d.k]=d.targets[0];d.moved=true;controls()
    }
    d.targets.forEach((v,j)=>{for(const n of d.affected){
       v[n]=+(d.base[j][n]+x-d.x).toFixed(3);v[n+1]=+(d.base[j][n+1]+y-d.y).toFixed(3)
    }});
    actor.bind();paintPose()
 },true);
 for(let k of ['pointercancel','lostpointercapture','pointerup'])host.addEventListener(k,()=>{if(dragging?.moved){actor.refreshThumb?.();actor.refreshKeys();controls()}dragging=null},true);
 function overlay(){
    if(!document.body.classList.contains('editing'))return;
    const c=actor.ctx,scale=actor.view[2]/Math.max(1,stage.getBoundingClientRect().width);
    c.save();c.lineWidth=1.15*scale;
    if($('guides').checked){
      c.strokeStyle='#156b84aa';c.setLineDash([5*scale,4*scale]);
      for(const id of ['profile','oral','eyeL','eyeR'])if(actor.paths.has(id))c.stroke(actor.paths.get(id));
      c.setLineDash([]);const cam=camera(pose);
      for(let i=0;i<3;i++){
        c.beginPath();for(let j=-16;j<=16;j++){
          const x=i===0?AX:AX+j*12*HS,y=i===0?RIG.eyes+j*15*VS:i===1?RIG.eyes:RIG.brow;
          let xy=projectInk(cam,{owner:'face'},x,y);c.lineTo(...rotatePoint(cam,xy[0],xy[1]))
        }c.stroke()
      }
      c.strokeStyle='#ae533fab';
      for(let a of MODEL.parts.filter(a=>a.root&&a.owner!=='tie')){
         c.beginPath();for(let j=0;j<=3;j++){
           let x=mix(a.root[0],a.tip[0],j/3),y=mix(a.root[1],a.tip[1],j/3);
           let xy=inkAnchor(cam,a,x,y),off=jointShift(a,pose,x,y);c.lineTo(...rotatePoint(cam,xy[0]+off[0],xy[1]+off[1]))
         }c.stroke()
      }
    }
    if(active()){
      const m=mark(),pts=actor.index.get(m.id).points;
      c.strokeStyle='#1e7290';c.stroke(actor.paths.get(m.id));
      c.strokeStyle='#1768858a';c.beginPath();
      for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.stroke();
      for(let i=0;i<pts.length;i+=2){
         c.fillStyle=i/2===pick?'#dd5a43':'#fff';c.beginPath();c.arc(pts[i],pts[i+1],(i/2===pick?5:3.4)*scale,0,TAU);c.fill();c.stroke()
      }
    }
    c.restore()
 }
 actor.overlay=overlay;select();
 $('poseJSON').onclick=()=>{
   const blob=new Blob([JSON.stringify(actor.snapshot())],{type:'application/json'}),url=URL.createObjectURL(blob);
   const link=document.createElement('a');link.download='pose.json';link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
}
