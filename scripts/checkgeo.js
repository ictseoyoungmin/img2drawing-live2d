(mode=false)=>{
 const target=mode==="turn"?turnInspection:mode?expressionPose:performancePose;
 let max=0,min=10,negative=0,maxLink=0,frames=0,bad='',beat=[],contactFrames=0,pairFrames=0,peak=0,remaining=0,stressResidual=0;
 const sp=pendulums(),surface={bands:0,frames:0,peak:0,after:0,offset:0,stress:0};
 for(let j=-30;j<496;j++){
   let p=target(j/30);
   if(j>=480){const h=j-480;p={...neutral(),yaw:h&1?1:-1,pitch:h&2?1:-1,roll:h&4?1:-1,open:h&8?1:0,lean:h&1?1:-1}}
   sp(p,1/30);if(j<0)continue;frames++;if(j<480){contactFrames+=+(p.contacts.hits>0);pairFrames+=+(p.contacts.pairs>0);peak=Math.max(peak,p.contacts.peak);remaining=Math.max(remaining,p.contacts.remaining)}else stressResidual=Math.max(stressResidual,p.contacts.remaining);
   if(j>=165&&j<=213&&j%3===0)beat.push([j,...['yaw','pitch','blinkL','blinkR','gazeX','gazeY','open'].map(k=>+p[k].toFixed(4))])
   for(let v of Object.values(p.bends))maxLink=Math.max(maxLink,...v.map(Math.abs));
   solveMesh(av.layers,p);
   if(j<480){
     for(let k of ['bands','peak','after','offset'])surface[k]=Math.max(surface[k],p.surface[k]);
     surface.frames+=+(p.surface.hits>0)
   }else surface.stress=Math.max(surface.stress,p.surface.after);
   for(let l of av.layers){
     const s=l.rest,v=l.verts,ix=l.indices;
     for(let k=0;k<ix.length;k+=3){
      const a=4*ix[k],b=4*ix[k+1],c=4*ix[k+2];
      let area=((v[b]-v[a])*(v[c+1]-v[a+1])-(v[c]-v[a])*(v[b+1]-v[a+1]))/((s[b]-s[a])*(s[c+1]-s[a+1])-(s[c]-s[a])*(s[b+1]-s[a+1]));
      if(!Number.isFinite(area)||area<=0)negative++;
      if(area<min){min=area;bad=l.name+' '+j}
      if(area>max)max=area
     }
   }
 }
 return {frames,surface,triangles:av.layers.reduce((s,l)=>s+l.indices.length/3,0),min,max,negative,mostCompressed:bad,maxLink,contactFrames,pairFrames,peak,remaining,stressResidual,beat}
}
