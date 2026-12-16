() => {
 const {scene}=review,points=[],layers=[];
 const keep=['lock','wisp','cap','bob','bow','ear','bang','clip','tail','face','neck'];
 for(const a of MODEL.parts){
   if(!keep.includes(a.owner)||a.hidden||a.suppressed) continue;
   layers.push(a);
   for(const m of a.marks){
      let j=0;
      for(const op of m.ops){
        if(op==='Z')continue;
        j+=(op==='C'?3:op==='Q'?2:1);
        points.push({name:a.name,id:m.id,idx:j-1,layer:a})
      }
   }
 }
 const round=n=>+n.toFixed(5);
 const cue=t=>{const p=neutral(),w=2*Math.PI*t/4;
    p.yaw=Math.sin(w);p.pitch=.83*Math.sin(2*w-.31);p.roll=.78*Math.sin(3*w+.32);
    p.flow=.66*Math.sin(w*2);p.lean=.52*Math.cos(w);return p};
 
 function trial(hz,seconds,fn,pass){
   const sim=pendulums(),N=hz*seconds;
   const peaks={},result={hz,frames:N+1,nonfinite:0,contactMax:0,rodMax:0,secondDiffOver3HS:0,peaks};
   let previous=null,older=null;
   function peak(which,q,f,j){
     let p=peaks[which];
     if(!p||p.value<q){
       const {name,id,idx}=points[j/2];
       peaks[which]={value:round(q),at:round(f/hz),name,id,idx}
     }
   }

   const bins=new Map();
   for(let f=-2*hz;f<=N;f++){
     const t=f/hz,state=sim(fn((t+seconds)%seconds),1/hz);
     if(f<0)continue;
     if(pass&&f%(hz/30))continue;
     scene.solve(state);
     if(!Number.isFinite(state.surface.after))result.nonfinite++;
     result.rodMax=Math.max(result.rodMax,state.contacts.remaining);
     result.contactMax=Math.max(result.contactMax,state.surface.after);
     const v=new Float64Array(points.length*2);
     for(let k=0;k<points.length;k++){
        const q=points[k],m=scene.index.get(q.id),j=k*2;
        v[j]=m.points[q.idx*2];v[j+1]=m.points[q.idx*2+1];
        if(!Number.isFinite(v[j])||!Number.isFinite(v[j+1])) result.nonfinite++;
        if(pass){
          const same=pass.get(Math.round(t*30));
          peak('deltaTo60',Math.hypot(v[j]-same[j],v[j+1]-same[j+1]),f,j);continue
        }
        if(!previous||m.opacity<.08)continue;
        const dx=v[j]-previous[j],dy=v[j+1]-previous[j+1];
        const dist=Math.sqrt(dx*dx+dy*dy);
        peak('step',dist,f,j);
        if(f/hz>=5.8&&f/hz<=6.2)peak('stepAtSix',dist,f,j);
        if(!older)continue;
        const ax=dx-(previous[j]-older[j]),ay=dy-(previous[j+1]-older[j+1]);
        const acc=Math.sqrt(ax*ax+ay*ay);
        peak('secondDifference',acc,f,j);
        if(acc>3*HS)result.secondDiffOver3HS++;
     }
     if(!pass&&f%(hz/30)===0)bins.set(Math.round(t*30),v);
     older=previous;previous=v
   }
   result.evaluated=pass?seconds*30+1:N+1;
   result.rodMax=round(result.rodMax);result.contactMax=round(result.contactMax);
   if(!pass){
     const start=bins.get(0),end=bins.get(seconds*30);
     result.loopError=round(Math.max(...end.map((x,i)=>Math.abs(x-start[i]))))
   }
   return {result,bins}
 }
 const orbit=trial(60,8,turnStudy),performance=trial(60,16,performancePose),stress=trial(60,4,cue);
 const rates=[30,120].map(hz=>trial(hz,4,cue,stress.bins).result);
 return {nPoints:points.length,layers:layers.length,orbit:orbit.result,acting:performance.result,reversal:stress.result,rates}
}
