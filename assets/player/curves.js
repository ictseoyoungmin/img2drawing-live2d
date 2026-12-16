// Bind contact witnesses to Bernstein weights along painted outlines.
// Contact limits preserve designed intersections. Only the named moving layer yields.
function folderTree(parts){
 const top=new Map();
 parts.forEach((a,i)=>{
    const [first,second]=a.folder||['기타','파츠'];
    if(!top.has(first))top.set(first,new Map());
    const group=top.get(first);if(!group.has(second))group.set(second,[]);
    group.get(second).push({index:i,name:a.name,hidden:!!a.hidden,suppressed:!!a.suppressed})
 });
 const order=['얼굴','머리카락','장식','의상','신체'];
 const rank=k=>order.includes(k)?order.indexOf(k):order.length;
 return [...top].sort(([a],[b])=>rank(a)-rank(b)).map(([name,items])=>({name,children:[...items].map(([name,layers])=>({name,layers}))}))
}
function setFolder(parts,path,on){
 if(!Array.isArray(path)||path.length<1||path.length>2)throw TypeError('Expected a folder path');
 const bit=path.length;
 let n=0;
 for(const a of parts)if(path.every((k,i)=>k===a.folder?.[i])){
   const before=a.folderMute||0;
   a.folderMute=on?before&~bit:before|bit;
   a.suppressed=!!a.folderMute;n++
 }
 return n
}
function edgeSamples(part,dir){
 const map=new Map();
 for(const m of part.marks){
   if(!m.fill||m.driver||m.clip||m.opacity<.23)continue;
   let i=0,start,prev;
   const path=m.points;
   for(const op of m.ops){
      if(op==='M'){prev=start=i;i+=2;continue}
      let idx=[prev];
      if(op==='Z')idx.push(start);
      else for(let n=op==='C'?3:op==='Q'?2:1;n;n--){idx.push(i);i+=2}
      prev=idx.at(-1);
      let before=null;
      function at(t){
        const s=1-t,w=idx.length===2?[s,t]:idx.length===3?[s*s,2*t*s,t*t]:[s*s*s,3*t*s*s,3*t*t*s,t*t*t];
        let x=0,y=0;
        for(let j=0;j<w.length;j++){x+=path[idx[j]]*w[j];y+=path[idx[j]+1]*w[j]}
        return {idx,w,x,y,id:m.id}
      }
      for(let n=0;n<=32;n++){
        let cur=at(n/32);
        if(before)for(let y=Math.ceil(Math.min(cur.y,before.y)/6)*6;y<Math.max(cur.y,before.y);y+=6){
           let z=at((n-1+(y-before.y)/(cur.y-before.y))/32);
           if(!map.has(y)||dir*(z.x-map.get(y).x)>0)map.set(y,z)
        }
        before=cur
      }
   }
 }
 return map
}
function bindContacts(parts){
 let by=new Map(parts.map(a=>[a.name,a]));
 return (RIG.surfaces||[]).map(([l,r,d,lo,hi,gap])=>{
    const a=by.get(l),b=by.get(r),left=edgeSamples(a,-d),right=edgeSamples(b,d),rows=[];
    for(const [y,L] of left){
       const R=right.get(y);
       if(y<lo||y>hi||!R)continue;
       rows.push({L,R,y,min:Math.min(gap,d*(L.x-R.x)-.7)})
    }
    return {a,b,d,rows}
 })
}
// Contact in the rest-parameter station of each painted edge. A single
// bending mode has an exact Bernstein derivative at each witness.
function solveLocks(index,bindings,p){
 const report={bands:0,peak:0,after:0,offset:0,hits:0};
 const enabled=({a,b})=>!a.hidden&&!a.suppressed&&!b.hidden&&!b.suppressed;
 const at=z=>{const v=index.get(z.id).points;return z.idx.reduce((s,j,i)=>s+v[j]*z.w[i],0)};
 const info=new Map();
 function push(a,d,amount,wt){
   for(const m of a.marks){
     const out=index.get(m.id);
     for(let j=0;j<m.points.length;j+=2)out.points[j]+=amount*d*wt(m.points[j+1]);
     for(const g of [out.fill,out.line])if(Array.isArray(g)){
       g[1]+=amount*d*wt(m[g===out.fill?'fill':'line'][2]);
       if(g[0]==='L')g[3]+=amount*d*wt(m[g===out.fill?'fill':'line'][4])
     }
   }
 }
 for(const link of bindings){
   if(!enabled(link))continue;
   const {a,d,rows}=link,span=Math.max(20,Math.abs(a.tip[1]-a.root[1]));
   const wt=y=>smooth(.03,.82,(y-a.root[1])/span);
   const slide=a.binding?.slide||0;
   const side=a.owner==='tail'?d:-d;
   const phase=Math.max(0,side*p.yaw);
   // Surface support is lost gradually when a lock passes across
   // the front of the collar, or the tail recedes behind the neck.
   const release=slide*HS*132*phase*smooth(0,.33,phase);
   const rows2=rows.map(({L,R,min})=>{
     const pts=a.marks.find(m=>m.id===L.id).points;
     const jac=L.idx.reduce((s,j,i)=>s+L.w[i]*wt(pts[j+1]),0);
     return {L,R,jac,gap:min-release*Math.sqrt(jac)}
   });
   info.set(link,{wt,rows:rows2,total:0});
 }
 for(let step=0;step<5;step++){
   let change=0;
   for(const [{a,d},entry] of info){
     const {wt,rows}=entry;let req=-Infinity;
     for(let {L,R,jac,gap} of rows){
       const dx=gap-d*(at(L)-at(R));
       if(step===0){report.bands++;report.peak=Math.max(report.peak,dx);if(dx>.01)report.hits++}
       if(jac>1e-5)req=Math.max(req,dx/jac)
     }
     const width=shell3?HS*8*smooth(0,.35,Math.hypot(p.yaw,p.roll,p.pitch)):0;
     const total=entry.total+req;
     if(width>0&&Math.abs(total)<width)req=(total+width)**2/(4*width)-entry.total;
     if(req<=.002)continue;
     const ds=Math.min(114*HS-entry.total,req);
     if(ds<=0)continue;
     push(a,d,ds,wt);
     for(const f of MODEL.parts)if(f.binding?.follows===a.name)push(f,d,ds,wt);
     entry.total+=ds;report.offset=Math.max(report.offset,entry.total);change=Math.max(change,ds)
   }
   if(change<.002)break
 }
 for(const [{d},entry] of info)for(const {L,R,gap} of entry.rows)
   report.after=Math.max(report.after,gap-d*(at(L)-at(R)));
 return report
}
function correctContacts(index,groups,bindings,p){
 if(SPACE.hair)return solveLocks(index,bindings,p);
 const report={bands:0,peak:0,after:0,offset:0,hits:0},shifts=new Map();
 function at(k){
    let s=0,p=index.get(k.id).points;
    for(let i=0;i<k.idx.length;i++)s+=p[k.idx[i]]*k.w[i];
    return s
 }
 for(let step=0;step<4;step++)for(let {a,b,d,rows} of bindings){
    if(a.hidden||a.suppressed||b.hidden||b.suppressed)continue;
    let worst=0;
    const dy=Math.max(36,Math.abs(a.tip[1]-a.root[1]));
    const weight=y=>smooth(0,.70,Math.abs(y-a.root[1])/dy);
    for(let {L,R,min,y} of rows){
       let dx=Math.max(0,min-d*(at(L)-at(R)));
       if(!step){report.bands++;report.peak=Math.max(report.peak,dx);if(dx>.01)report.hits++}
       worst=Math.max(worst,dx/Math.max(.2,weight(y)))
    }
    if(worst<.01)continue;
    const prev=shifts.get(a)||0,change=Math.min(58-prev,worst);
    shifts.set(a,prev+change);report.offset=Math.max(report.offset,prev+change);
    for(let m of a.marks){
       let out=index.get(m.id);
       for(let i=0;i<m.points.length;i+=2)out.points[i]+=change*d*weight(m.points[i+1]);
       for(const g of [out.fill,out.line])if(Array.isArray(g)){
          g[1]+=change*d*weight(g[2]);if(g[0]==='L')g[3]+=change*d*weight(g[4])
       }
    }
 }
 for(let {a,b,d,rows} of bindings)if(!a.hidden&&!a.suppressed&&!b.hidden&&!b.suppressed)for(let {L,R,min} of rows)
    report.after=Math.max(report.after,min-d*(at(L)-at(R)));
 return report
}
// Canvas applies the current transform to Path2D, unlike an immediate path.
// Paint elliptical ramps in unit space by applying the inverse to the polygon.
function brushPath(path,style){
 if(style[0]!=='R')return path;
 const [,x,y,u,v]=style,local=new Path2D();
 local.addPath(path,new DOMMatrix([1/u,0,0,1/v,-x/u,-y/v]));return local
}
function path2(m){
 let path=new Path2D(),i=0,a=m.points;
 for(const op of m.ops){
   if(op==='M')path.moveTo(a[i++],a[i++]);
   else if(op==='L')path.lineTo(a[i++],a[i++]);
   else if(op==='Q')path.quadraticCurveTo(a[i++],a[i++],a[i++],a[i++]);
   else if(op==='C')path.bezierCurveTo(a[i++],a[i++],a[i++],a[i++],a[i++],a[i++]);
   else path.closePath()
 }
 return path
}
class InkScene{
 constructor(stage,layers){
   this.ink=true;this.pathLimit=Infinity;this.stage=stage;this.layers=layers;this.ctx=stage.getContext('2d');
   this.view=[-33,-65,1255,1388];this.bind()
 }
 bind(){
   this.links=bindContacts(MODEL.parts);
   this.delta=new Map();
   const fit=a=>{for(const m of a.marks)if(Object.keys(m.keys).some(k=>Object.hasOwn(VIEW_KEYS,k)))this.delta.set(m,residuals(a,m))};
   for(const a of MODEL.parts)if(!a.binding?.socket)fit(a);
   bindAnchors(MODEL.parts,this.delta);
   for(const a of MODEL.parts)if(a.binding?.socket)fit(a)
 }
 solve(p){
   const cam=camera(p),index=new Map(),groups=[];
   const ww={L:weights(p,'L'),R:weights(p,'R'),main:weights(p,'')};
   for(let a of MODEL.parts){
      let w=ww[a.side]||ww.main;
      const marks=[];
      for(let m of a.marks){
         const out=spatialFrame(a,m,cam,w,this.delta.get(m));
         index.set(m.id,out);marks.push(out)
      }
      groups.push({name:a.name,owner:a.owner,side:a.side??null,amount:a.amount??1,folder:a.folder?.slice(),folderMute:a.folderMute??0,hidden:!!a.hidden,suppressed:!!a.suppressed,marks})
   }
   for(const [src,dst,n] of SPACE.seams||[]){
      const a=index.get(src).points,b=index.get(dst).points;
      for(let i=0;i<2*n;i++)b[i]=a[i]
   }
   p.surface=correctContacts(index,groups,this.links,p);
   this.index=index;this.groups=groups;return groups
 }
 draw(p){
   let groups=this.solve(p),c=this.ctx,[x,y,w,h]=this.view,s=this.stage.width/w,t=this.stage.height/h;
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);
   c.setTransform(s,0,0,t,-x*s,-y*t);c.lineJoin=c.lineCap='round';
   const paths=new Map();
   let activeMask=null,cursor=0;
   for(let a of groups)for(let m of a.marks){
      let path=path2(m);paths.set(m.id,path);
      if(++cursor>this.pathLimit||a.hidden||a.suppressed||!m.opacity||a.amount===0)continue;
      // Consecutive details share a single analytic clip, including lash and iris masks.
      if(activeMask!==m.clip){
         if(activeMask)c.restore();
         activeMask=m.clip;
         if(activeMask){c.save();c.clip(paths.get(activeMask))}
      }
      c.globalAlpha=clamp(m.opacity*(a.amount??1));
      if(m.fill){
         if(m.fill[0]==='R'){c.save();c.fillStyle=brush(c,m.fill);c.fill(brushPath(path,m.fill));c.restore()}
         else {c.fillStyle=brush(c,m.fill);c.fill(path)}
      }
      if(m.line&&m.w>0){
         c.save();c.lineWidth=m.w;if(m.line[0]==='R'){
            const [,x,y,u,v,...colors]=m.line,r=Math.sqrt(u*v);
            const g=c.createRadialGradient(x,y,0,x,y,r);
            colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));c.strokeStyle=g
         }else c.strokeStyle=brush(c,m.line);
         c.stroke(path);c.restore()
      }
   }
   if(activeMask)c.restore();
   c.globalAlpha=1;
   this.paths=paths
 }
 snapshot(){
   return {format:MODEL.format,size:MODEL.size,parts:structuredClone(this.groups),
    rig:{...(RIG.artboard?{artboard:MODEL.size,space:RIG.space}:{}),name:RIG.name+' · Pose',cx:AX,eyes:RIG.eyes,eyeSpan:RIG.eyeSpan,chin:RIG.chin,brow:RIG.brow,collar:RIG.collar}}
 }
}
