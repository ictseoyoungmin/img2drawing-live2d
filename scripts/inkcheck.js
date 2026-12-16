(mode)=>{
 const target=mode==='turn'?turnInspection:mode?expressionPose:performancePose;
 const spans=[],span=m=>{
    if(!m)return null;
    let a=m.points.filter((_,i)=>!(i%2));return Math.max(...a)-Math.min(...a)
 };
 for(let deg of [0,15,-15,25,-25,RIG.yaw,-RIG.yaw].filter(d=>Math.abs(d)<=RIG.yaw)){
   const p={...neutral(),yaw:deg/RIG.yaw};
   av.solve(p);let row={deg};
   for(let s of ['L','R']){
      row['eye'+s]=span(av.index.get('eye'+s));
      const source=MODEL.parts.find(a=>a.side===s&&a.control==='iris');
      if(source)row['iris'+s]=span(av.index.get(source.marks[0].id))
   }
   for(const [k,[id,i]] of Object.entries(RIG.probes||{}))row[k]=av.index.get(id).points[i*2];
   spans.push(row)
 }
 // Check geometric eye travel against the aperture at a fixed head pose.
 const gaze={};
 for(const side of ['L','R']){
   const iris=MODEL.parts.find(a=>a.side===side&&a.control==='iris')?.marks.find(m=>m.clip);
   if(!iris)continue;
   const probe=(gazeX,gazeY)=>{
     av.solve({...neutral(),gazeX,gazeY});
     const center=(id,k)=>{
        const pts=av.index.get(id).points.filter((_,i)=>i%2===k);
        return .5*(Math.min(...pts)+Math.max(...pts))
     };
     return [0,1].map(k=>center(iris.id,k)-center(iris.clip,k))
   };
   const l=probe(-1,0),r=probe(1,0),u=probe(0,-1),b=probe(0,1);
   gaze[side]={id:iris.id,mask:iris.clip,xRange:r[0]-l[0],yRange:b[1]-u[1]}
 }
 const intervals=[{min:1,max:-1},{min:1,max:-1}];
 const rigid=MODEL.parts.filter(a=>a.binding?.socket?.rigid);
 let mountError=0;
 let count=0,nonfinite=0,peak=0,seam=0,clear=0,stress=0,rod=0,bands=0,pinMin=1,pinMax=1,maxStep=0,badPaths=0;
 const sim=pendulums(),dur=[],beats=[],pins=MODEL.parts.filter(a=>a.binding?.pin),rest=Object.values(masks);
 let prev=null;
 for(let n=-60;n<992;n++){
   let t=n/60,p;
   if(n<960)p=sim(target(t),1/60);
   else {
     p={...neutral(),yaw:n&1?1:-1,pitch:n&2?1:-1,roll:n&4?1:-1,open:n&8?1:0,lean:n&16?1:-1,
        blinkL:n&2?1:0,blinkR:n&8?1:0,gazeX:n&16?1:-1,gazeY:n&4?-1:1,smile:n&8?1:-1};
     const settle=pendulums();for(let i=0;i<8;i++)settle(p,.05)
   }
   if(n<0)continue;
   const start=performance.now();av.solve(p);dur.push(performance.now()-start);
   if(n<960){
     const range=intervals[n<480?0:1];range.min=Math.min(range.min,p.gazeX);range.max=Math.max(range.max,p.gazeX)
   }
   if(rigid.length){
     const cam=camera(p);
     for(const a of rigid){
       const b=a.binding.socket,[x,y]=b.at,parent=MODEL.parts.find(row=>row.name===b.parent);
       const dest=inkAnchor(cam,parent,x,y),delta=parent.root?jointShift(parent,p,x,y):[0,0],q=inkAnchor(cam,a,x,y);
       mountError=Math.max(mountError,Math.hypot(q[0]-dest[0]-delta[0],q[1]-dest[1]-delta[1]))
     }
   }
   count++;let step=0;
   for(let m of rest){
      const a=av.index.get(m.id);
      if(!a||a.points.length!==m.points.length){badPaths++;continue}
      const last=prev?.get(m.id);
      for(let i=0;i<a.points.length;i+=2){
         if(!Number.isFinite(a.points[i]+a.points[i+1]))nonfinite++;
         if(last&&n<960)step=Math.max(step,Math.hypot(a.points[i]-last.points[i],a.points[i+1]-last.points[i+1]))
      }
   }
   prev=av.index;
   if(n<960)maxStep=Math.max(maxStep,step);
   for(let [id1,id2,num] of SPACE.seams||[]){
     const a=av.index.get(id1).points,b=av.index.get(id2).points;
     for(let j=0;j<num*2;j++)seam=Math.max(seam,Math.abs(a[j]-b[j]))
   }
   for(let a of pins)for(let m of a.marks){
     let f=av.index.get(m.id).points;
     for(let j=2;j<m.points.length;j+=2){
       let len=Math.hypot(m.points[j]-m.points[0],m.points[j+1]-m.points[1]);if(len<18)continue;
       let ratio=Math.hypot(f[j]-f[0],f[j+1]-f[1])/len;pinMin=Math.min(ratio,pinMin);pinMax=Math.max(ratio,pinMax)
     }
   }
   bands=Math.max(bands,p.surface.bands);peak=Math.max(peak,p.surface.offset);
   if(n<960)clear=Math.max(clear,p.surface.after);else stress=Math.max(stress,p.surface.after);
   rod=Math.max(rod,p.contacts.remaining);
   if(n>=317&&n<=416)beats.push([n,t,p.yaw,p.pitch,step,p.surface.offset,p.surface.after])
 }
 dur.sort((a,b)=>a-b);
 return {spans,gaze,intervals,mountError,frames:count,nonfinite,badPaths,seam,rod,bands,peak,clear,stress,maxStep,pinMin,pinMax,
  solveMs:{median:dur[496],p95:dur[942]},beats}
}
