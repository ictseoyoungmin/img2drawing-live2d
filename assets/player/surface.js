// Contact patches from the actual painted alpha envelope. Each pair constrains
// an authored side, preserving intentional overlaps in the neutral pose.
function patch(l,direction){
 const [x,y,w,h]=l.rect,src=l.canvas,sw=src.width,sh=src.height;
 const alpha=l.ctx.getImageData(0,0,sw,sh).data,rows=new Map();
 for(let t=Math.ceil(y/5)*5;t<y+h;t+=5){
   const start=4*sw*Math.floor((t-y)*sh/h);
   let i=direction<0?0:sw-1;
   for(;i>=0&&i<sw;i-=direction)if(alpha[start+i*4+3]>90)break;
   if(i<0||i>=sw)continue;
   let col=(i+.5)*l.cols/sw,row=(t-y)*l.rows/h;
   const a=Math.floor(col),b=Math.floor(row),u=col-a,v=row-b;
   let k=4*(b*(l.cols+1)+a),j=k+4*(l.cols+1);
   // Use the same diagonal as the WebGL index buffer.
   rows.set(t,{x:x+col*w/l.cols,at:()=>u+v<=1?
    l.verts[k]*(1-u-v)+l.verts[k+4]*u+l.verts[j]*v:
    l.verts[j+4]*(u+v-1)+l.verts[j]*(1-u)+l.verts[k+4]*(1-v)})
 }
 return rows
}
function prepareSurfaces(layers){
 const index=new Map(layers.map(l=>[l.name,l])),out=[];
 for(const [a,b,d,lo,hi,gap] of RIG.surfaces||[]){
   const moving=index.get(a),fixed=index.get(b);
   if(!moving||!fixed||moving.hidden||fixed.hidden)continue;
   const edge=patch(moving,-d),other=patch(fixed,d),pairs=[];
   for(const [t,A] of edge){
     const B=other.get(t);if(!B||t<lo||t>hi)continue;
     const rest=d*(A.x-B.x);
     pairs.push({t,A,B,limit:Math.min(gap,rest-.8)})
   }
   out.push({moving,fixed,d,lo,hi,pairs})
 }
 return out
}
function solveMesh(layers,p){
 for(let l of layers)deform(l,p);
 const patches=layers.patches??=prepareSurfaces(layers);
 const stats=p.surface={bands:0,hits:0,peak:0,after:0,offset:0};
 const sums=new Map();
 for(let pass=0;pass<4;pass++)for(const {moving:l,d,lo,hi,pairs} of patches){
   if(!pairs.length)continue;
   const delta=({A,B,limit})=>Math.max(0,limit-d*(A.at()-B.at()));
   let active=[];
   for(let row of pairs){
     if(!pass)++stats.bands;let dx=delta(row);
     if(dx>.001){if(!pass)++stats.hits;stats.peak=Math.max(stats.peak,dx);active.push([row.t,dx])}
   }
   if(!active.length)continue;
   const stride=(l.cols+1)*4,v=l.verts,s=l.rest;
   if(!sums.has(l))sums.set(l,new Float32Array(l.rows+1));
   let total=sums.get(l);
   for(let j=0;j<v.length;j+=stride){
      const t=s[j+1];if(t<lo-125||t>hi+125)continue;
      let shift=0;
      for(const [y,dx] of active)shift=Math.max(shift,dx*(1-smooth(0,125,Math.abs(y-t))));
      shift=Math.min(54-total[j/stride],shift*smooth(0,85,Math.abs(t-l.root[1])));
      total[j/stride]+=shift;
      stats.offset=Math.max(stats.offset,total[j/stride]);
      for(let k=j;k<j+stride;k+=4)v[k]+=d*shift
   }
 }
 for(const {pairs,d} of patches)for(const {A,B,limit} of pairs)stats.after=Math.max(stats.after,limit-d*(A.at()-B.at()));
}
