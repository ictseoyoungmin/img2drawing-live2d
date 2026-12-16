const RIG={cx:607,eyes:510,brow:428,eyeSpan:116,chin:773,collar:839,yaw:15.5,pitch:8,roll:7,contacts:[],pairs:[],...MODEL.rig};
const [W,H]=MODEL.size;
function canvas(w=W,h=H){let c=document.createElement('canvas'); c.width=w; c.height=h; return c}
function paint(ctx,d,col,edge=null,w=1){
 const path=new Path2D(d);ctx.fillStyle=col;ctx.fill(path);
 if(edge){ctx.lineWidth=w;ctx.strokeStyle=edge;ctx.stroke(path)}
}
function ramp(c,x,y,u,v,...cols){let g=c.createLinearGradient(x,y,u,v);
 cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}
function fog(c,x,y,rx,ry,color,amplitude=1){
 c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.globalAlpha=amplitude;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function newCtx(){return canvas().getContext('2d')}
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
function smooth(a,b,t){t=clamp((t-a)/(b-a));return t*t*(3-2*t)}
const neutral=()=>({time:0,tear:0,asym:0,blinkL:0,blinkR:0,gazeX:0,gazeY:0,brow:0,wide:0,worry:0,smile:0,open:0,round:0,spread:0,blush:0,yaw:0,pitch:0,roll:0,breath:0,lean:0,nod:0,sway:0,flow:0,tail:0,curl:0});
// Normalized weights sum to one with the implicit rest key. Only vector data
// serialized by the DrawingSession is used to make character textures.
function weights(p,side){
 const b=p['blink'+side]||0,j=clamp(p.smile),o=clamp(p.open),r=clamp(p.round)*o,e=clamp(p.spread)*(o-r),q=o-r-e;
 return {tear:p.tear*(1-.84*b),profileL:clamp(-p.yaw)**2,profileR:clamp(p.yaw)**2,turnL:clamp(-p.yaw),turnR:clamp(p.yaw),down:clamp(p.pitch),up:clamp(-p.pitch),blink:b*(1-j),laugh:b*j,awake:1-b,smiling:j*(1-b),alert:p.wide*(1-b)*(1-j),
   tense:clamp(-p.brow)*(1-b)*(1-j)*(1-p.wide),blush:p.blush,
   joy:j*(1-o),sad:clamp(-p.smile)*(1-o),grin:q*j,parted:q*(1-j),round:r,ee:e}
}
function vector(c,m,w){
 let a=m.points;
 for(let k in m.keys)if(w[k]){
   if(a===m.points)a=a.slice();
   let v=m.keys[k];for(let i=0;i<v.length;i++)a[i]+=w[k]*(v[i]-m.points[i])
 }
 let i=0;c.beginPath();
 for(let q of m.ops){
   switch(q){
    case 'M':c.moveTo(a[i++],a[i++]);break;
    case 'L':c.lineTo(a[i++],a[i++]);break;
    case 'C':c.bezierCurveTo(a[i++],a[i++],a[i++],a[i++],a[i++],a[i++]);break;
    case 'Q':c.quadraticCurveTo(a[i++],a[i++],a[i++],a[i++]);break;
    case 'Z':c.closePath()
   }
 }
}
function brush(c,style){
 if(typeof style==='string')return style;
 const [type,x,y,u,v,...cols]=style;
 if(type==='L')return ramp(c,x,y,u,v,...cols);
 c.translate(x,y);c.scale(u,v);
 const g=c.createRadialGradient(0,0,0,0,0,1);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g
}
const masks=Object.fromEntries(MODEL.parts.flatMap(a=>a.marks.map(m=>[m.id,m])));
function drawPart(l,p){
 const c=l.ctx,w=weights(p,l.side),dir=l.side==='L'?-1:1;
 c.clearRect(...l.rect);c.lineJoin=c.lineCap='round';
 for(const a of l.group)if(!a.hidden&&!a.suppressed)for(const m of a.marks){
   c.save();
   if(m.clip){vector(c,masks[m.clip],w);c.clip()}
   if(a.control==='iris'||a.control==='glint'){
      const g=a.control==='glint'?.74:1;
      c.translate(g*(HS*(18.7*p.gazeX-2.8*p.yaw)),g*(VS*(9.5*p.gazeY-2.1*p.pitch)-1.2*w.smiling+1.8*w.blink));
   }
   if(a.control==='brow'){
      let x=RIG.cx+dir*RIG.eyeSpan;
      c.translate(x,RIG.brow-16*dir*p.asym-13*p.brow+3.7*p['blink'+l.side]+dir*p.yaw*3.2);
      c.rotate(dir*(.102*p.brow+.214*p.worry+.082*dir*p.asym));c.translate(-x,-RIG.brow)
   }
   vector(c,m,w);c.globalAlpha=(a.amount??1)*m.opacity*(m.driver?w[m.driver]:1);
   if(m.fill){c.save();c.fillStyle=brush(c,m.fill);c.fill();c.restore()}
   if(m.line){c.lineWidth=m.w;c.strokeStyle=brush(c,m.line);c.stroke()}
   c.restore()
 }
}
async function assets(){
 if(RIG.space)return MODEL.parts.map(a=>({...a,group:[a],dynamic:true}))
 const result=[];
 for(let a of MODEL.parts){
   const key=a.owner==='eye'?'eye:'+a.side:a.owner==='lip'?'lip:all':'part:'+a.name;
   if(result.length&&result.at(-1).key===key)result.at(-1).group.push(a);
   else result.push({...a,key,group:[a]})
 }
 for(let l of result){
   const dynamic=l.dynamic=['eye','lip'].includes(l.owner)||l.group.some(a=>a.marks.some(m=>m.driver||Object.keys(m.keys).length));
   let x=W,y=H,u=0,v=0;
   for(const part of l.group)for(const m of part.marks)
    for(const a of [m.points,...Object.values(m.keys)])for(let i=0;i<a.length;i+=2){
      x=Math.min(x,a[i]);y=Math.min(y,a[i+1]);u=Math.max(u,a[i]);v=Math.max(v,a[i+1])
    }
   let pad=dynamic?38:5;x=Math.floor(x)-pad;y=Math.floor(y)-pad;
   const w=Math.ceil(u)-x+pad,h=Math.ceil(v)-y+pad;
   l.rect=[x,y,w,h];
   let scale=dynamic?2:Math.min(1.65,2048/Math.max(w,h));
   l.canvas=canvas(Math.ceil(w*scale),Math.ceil(h*scale));
   l.ctx=l.canvas.getContext('2d');let sx=l.canvas.width/w,sy=l.canvas.height/h;
   l.ctx.setTransform(sx,0,0,sy,-sx*x,-sy*y);drawPart(l,neutral())
 }
 return result
}
function updatePlate(l,p){if(l.dynamic)drawPart(l,p)}
