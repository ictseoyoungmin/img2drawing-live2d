// Read-only probes run against the actual packed player in an offline Chromium page.
async () => {
 const scene=new Puppet(canvas(576,640),await assets()),pic=scene.stage;
 const ctx=canvas(96,96).getContext('2d',{willReadFrequently:true});
 const eyeIds=['L','R'].map(s=>{
   const probe=RIG.probes?.['pupil'+s]?.[0];
   const a=MODEL.parts.find(a=>a.side===s&&a.control==='iris'&&/pupil/i.test(a.name));
   return probe||a?.marks[0]?.id
 });
 if(eyeIds.some(x=>!x))throw Error('Unknown pupil IDs — configure rig.probes.pupilL and pupilR');
 const coords=m=>{let u=m.points.filter((x,i)=>!(i%2)),v=m.points.filter((x,i)=>i%2);
   return {x:(Math.min(...u)+Math.max(...u))/2,y:(Math.min(...v)+Math.max(...v))/2,w:Math.max(...u)-Math.min(...u),h:Math.max(...v)-Math.min(...v)}
 };
 function pupil(id){
   const m=scene.index.get(id),mask=scene.index.get(m.clip);
   if(!mask)throw Error('No pupil mask for '+id);
   const {x,y,w,h}=coords(m);
   const s=Math.min(6,86/Math.max(w,h));
   ctx.resetTransform();ctx.clearRect(0,0,96,96);ctx.save();ctx.translate(48,48);ctx.scale(s,s);ctx.translate(-x,-y);
   const mass=()=>{let v=0,a=ctx.getImageData(0,0,96,96).data;for(let j=3;j<a.length;j+=4)v+=a[j];return v};
   ctx.fill(path2(m)); const base=mass(); ctx.globalCompositeOperation='destination-in'; ctx.fill(path2(mask)); const maskOnly=mass();
   ctx.globalCompositeOperation='destination-out';
   let active=false;
   for(const a of scene.groups){
     if(a.hidden||a.suppressed||!a.amount)continue;
     if(a.marks.some(q=>q.id===id)){active=true;continue}
     if(!active||!['bang','wisp','lock','cap','clip','bob','ear','bow','tail'].includes(a.owner)&&!/lashes|eyelid/i.test(a.name))continue;
     for(const q of a.marks){
       if(!q.fill||!q.opacity)continue;
       if(!q.points.some((v,i)=>!(i%2)&&v>x-w)||!q.points.some((v,i)=>!(i%2)&&v<x+w))continue;
       ctx.save();ctx.globalAlpha=q.opacity*(a.amount??1);
       if(q.clip)ctx.clip(path2(scene.index.get(q.clip)));
       ctx.fillStyle=brush(ctx,q.fill);ctx.fill(brushPath(path2(q),q.fill));ctx.restore();
     }
   }
   const through=mass();ctx.restore();
   return {full:+(through/(base||1)).toFixed(4),aperture:+(maskOnly/(base||1)).toFixed(4),occluders:+((maskOnly-through)/(base||1)).toFixed(4),x,y};
 }
 const posedCache=new Map();
 function still(p,settle=true){
    const state={...neutral(),...p};
    if(!settle)return state;
    const key=[state.yaw,state.pitch,state.roll,state.lean,state.flow].join();if(posedCache.has(key))return {...state,bends:posedCache.get(key)};
    const sim=pendulums();for(let j=0;j<24;j++)sim(state,1/30);posedCache.set(key,state.bends);return state
 }
 function probe(p,settle=true){const state=still(p,settle);scene.solve(state);return {pose:p,eyes:eyeIds.map(pupil)}}
 function draw(p,focus=false){
   const state=p.bends?p:still(p);
   if(focus){
     scene.solve(state);
     const L=coords(scene.index.get(eyeIds[0])),R=coords(scene.index.get(eyeIds[1]));
     pic.width=466;pic.height=168;
     scene.view=[(L.x+R.x)/2-2.2*RIG.eyeSpan,(L.y+R.y)/2-.8*RIG.eyeSpan,4.4*RIG.eyeSpan,1.6*RIG.eyeSpan]
   }else{
     pic.width=576;pic.height=640;
     const view=1160*HS;
     scene.view=[AX-.45*view,RIG.eyes-570*HS,.9*view,view]
   }
   scene.draw(state);
   return pic.toDataURL().split(',')[1]
 }
 function all(){
   const rows=[];
   for(const yaw of [-1,-.5,0,.5,1])for(const pitch of [-1,0,1])for(const gazeX of [-1,0,1])for(const gazeY of [-1,0,1]) rows.push(probe({yaw,pitch,gazeX,gazeY}));
   const top=[];
   for(const i of [0,1])for(const field of ['full','aperture','occluders']){
      const sign=field==='occluders'?-1:1;
      const sorted=rows.slice().sort((a,b)=>sign*(a.eyes[i][field]-b.eyes[i][field]));
      top.push({eye:i,field,...sorted[0]})
   }
   for(const blink of [0,1])for(const yaw of [-1,0,1])top.push({eye:0,field:'blink',...probe({yaw,blinkL:blink,blinkR:blink})});
   return {eyeIds,rows,top}
 }
 window.review={scene,probe,draw,all,still,pupil,eyeIds};
}
