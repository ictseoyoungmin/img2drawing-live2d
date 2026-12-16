function prepare(l){
 const [x,y,w,h]=l.rect, step=l.owner==='body'?32:l.owner==='face'?8:13;
 let nx=Math.ceil(w/step),ny=Math.ceil(h/step);
 if((nx+1)*(ny+1)>65535)throw Error("Split the oversize mesh: "+l.name);
 let v=new Float32Array((nx+1)*(ny+1)*4),indices=new Uint16Array(nx*ny*6);
 for(let j=0,k=0,idx=0;j<=ny;j++)for(let i=0;i<=nx;i++,k+=4){
    v[k]=x+i/nx*w;v[k+1]=y+j/ny*h;v[k+2]=i/nx;v[k+3]=j/ny;
    if(i<nx && j<ny){
     let a=j*(nx+1)+i,b=a+nx+1;
     indices[idx++]=a;indices[idx++]=a+1;indices[idx++]=b;
     indices[idx++]=b;indices[idx++]=a+1;indices[idx++]=b+1
    }
 }
 l.cols=nx;l.rows=ny;l.rest=v;l.verts=v.slice();l.indices=indices
}
// Orthographic projection. Units are rest-canvas pixels. Positive pitch looks down.
// Weight fields represent facial relief inferred from the front design.
const DEG=Math.PI/180, AX=RIG.cx, AY=RIG.eyes+.433*(RIG.chin-RIG.eyes), HS=RIG.eyeSpan/116, VS=(RIG.chin-RIG.eyes)/263;
function depth(k,X,y){
 return HS*relief(k,X/HS,510+(y-RIG.eyes)/VS)
}
function relief(k,X,y){
 const u=Math.abs(X),top=smooth(26,375,y),jaw=smooth(618,778,y);
 if(k==='ear')return 6-.32*(u-218);
 if(k==='bob')return -31+19*top-17*jaw;
 if(k==='tail'||k==='bow'||k==='clip'&&y>550)return -31;
 if(['cap','bang','lock','wisp','clip'].includes(k)){
   let z=21+top*(192-166*smooth(23,347,u));
   if(k==='wisp')z*=.65;
   return z-jaw*17
 }
 let z=202-.00245*Math.min(u,155)**2-.61*Math.max(0,u-155)-34*jaw-48*(1-top);
 if(k==='face'){
   const cheek=smooth(473,553,y)*(1-smooth(568,697,y))*smooth(48,125,u);
   z+=cheek*12-jaw*31*smooth(42,190,u)-smooth(156,232,u)*12
 }
 if(k==='eye')z-=6;
 if(k==='nose')z+=38*smooth(560,605,y)+6;
 if(k==='lip')z+=9;
 return z
}
// Basis of a cubic Hermite bend with zero root and tip derivatives.
function bendBasis(t,b){
 const u=t*3,j=Math.min(2,Math.floor(u)),q=u-j;
 const a=j?b[j-1]:0,d=b[j];
 const l=j?(d-(j===1?0:b[j-2]))*.5:0,r=j===2?0:(b[j+1]-a)*.5;
 return a+q*(l+q*(3*(d-a)-2*l-r+q*(l+r-2*(d-a))))
}
const quadratureCache=new Map();
function bendSamples(f){
 if(quadratureCache.has(f))return quadratureCache.get(f);
 const list=[];
 for(let k=0;k<3&&k<3*f;k++){
   const lo=k/3,hi=Math.min(f,lo+1/3),m=(lo+hi)/2,w=(hi-lo)/2;
   for(let d of [-.5773502691896258,.5773502691896258]){
     const t=m+d*w;
     list.push([w,bendBasis(t,[1,0,0]),bendBasis(t,[0,1,0]),bendBasis(t,[0,0,1])])
   }
 }
 if(quadratureCache.size<4096)quadratureCache.set(f,list);
 return list
}
// Two Gauss samples per partial segment. Use the exact derivative of the
// discrete integral for contact, including the screen-space roll.
function arcGuide(r,f,base,ct,st){
 let x=base,j0=0,j1=0,j2=0;
 for(const [w,a,b,c] of bendSamples(f)){
   const t=a*r.z[0]+b*r.z[1]+c*r.z[2],co=Math.cos(t),si=Math.sin(t);
   const dc=ct*co-st*si,ds=st*co+ct*si;
   x+=w*r.len*(r.dx*(dc-ct)-r.dy*(ds-st));
   const df=-w*r.len*(r.dx*ds+r.dy*dc);
   j0+=df*a;j1+=df*b;j2+=df*c
 }
 return {x,jac:[j0,j1,j2],sum:j0*j0+j1*j1+j2*j2,r}
}
function arcShift(l,p,x,y,b){
 const [rx,ry]=l.root,[tx,ty]=l.tip,dx=tx-rx,dy=ty-ry;
 const f=clamp(((x-rx)*dx+(y-ry)*dy)/(dx*dx+dy*dy));
 if(f===0)return [0,0];
 let sx=0,sy=0;
 for(const [w,A,B,C] of bendSamples(f)){
   const t=A*b[0]+B*b[1]+C*b[2],co=Math.cos(t)-1,si=Math.sin(t);
   sx+=w*(co*dx-si*dy);sy+=w*(co*dy+si*dx)
 }
 const a=bendBasis(f,b),sn=Math.sin(a),co=Math.cos(a)-1,xx=x-rx-f*dx,yy=y-ry-f*dy;
 const wt=smooth(0,.36,f);
 return [sx+wt*(xx*co-yy*sn),sy+wt*(xx*sn+yy*co)]
}
function jointShift(l,p,x,y){
 const b=p.bends?.[l.name];if(!b)return [0,0];
 if(RIG.space?.hair&&l.owner!=="tie")return arcShift(l,p,x,y,b);
 const [rx,ry]=l.root,[tx,ty]=l.tip,dx=tx-rx,dy=ty-ry;
 let f=clamp(((x-rx)*dx+(y-ry)*dy)/(dx*dx+dy*dy)),sx=0,sy=0;
 // Integrate rotated links along the strand. A C1 window binds the root.
 for(let j=0;j<3;j++){
   const ang=b[j],a=clamp(3*f-j)/3,cs=Math.cos(ang)-1,sn=Math.sin(ang);
   sx+=(dx*cs-dy*sn)*a;sy+=(dy*cs+dx*sn)*a
 }
 let wt=smooth(0,.45,f);return [sx*wt,sy*wt]
}
function deform(l,p){
 const k=l.owner,src=l.rest,v=l.verts;
 const yaw=DEG*RIG.yaw*p.yaw,pit=DEG*RIG.pitch*p.pitch,roll=DEG*RIG.roll*p.roll;
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),cr=Math.cos(roll),sr=Math.sin(roll);
 const ox=p.lean*22+p.yaw*9,oy=-p.breath*4+p.nod*8;
 if(!l.depths){
   l.depths=new Float32Array(src.length/4);
   for(let i=0;i<src.length;i+=4)l.depths[i/4]=depth(k,src[i]-AX,src[i+1])
 }
 for(let i=0;i<src.length;i+=4){
   let x=src[i],y=src[i+1],X=x-AX,Y=y-AY,localY=510+(y-RIG.eyes)/VS;
   if(k==='body'||k==='neck'||k==='tie'||k==='shade'){
     const wt=1-smooth(RIG.collar+66,1322,y),neck=(k==='neck'||k==='shade')?1-smooth(AY+17,RIG.collar-8,y):0;
     let u=x+wt*p.lean*16+.007*X*p.breath*wt+neck*(ox-p.lean*16+sy*39-sr*Y*.6);
     let t=y+wt*(p.lean*X*.019-p.breath*6.8+p.nod*1.7)+neck*(p.nod*4+sr*X*.55+sp*51);
     if(k==='tie'){let [dx,dy]=jointShift(l,p,x,y);u+=dx;t+=dy}
     v[i]=u;v[i+1]=t;continue
   }
   if(RIG.volume){
     let [u,t]=headSpace(l,p,x,y);
     if(l.root){const [dx,dy]=jointShift(l,p,x,y);u+=dx;t+=dy}
     if(k==='bob')u+=smooth(402,750,y)*(p.flow*3+p.roll*5);
     v[i]=AX+ox+cr*u-sr*t;v[i+1]=AY+oy+sr*u+cr*t;continue
   }
   let z=l.depths[i/4],chin=smooth(661,772,localY);
   if(k==='face'||k==='lip'||k==='nose'){
     Y+=p.open*10.8*chin*(1-.48*smooth(0,145,Math.abs(X)));
     Y-=2.1*p.smile*smooth(487,553,localY)*(1-smooth(551,630,localY))*smooth(48,98,Math.abs(X));
     z-=p.open*6*chin
   }
   let u=cy*X+sy*z,t=cp*Y+sp*(cy*z-sy*X);
   if(k==='face'){
      // Cheek contour changes with yaw. Keep the mouth and chin on the same sagittal arc.
      let side=clamp(X/(190*HS),-1,1), lower=smooth(531,670,localY);
      let far=side*p.yaw;
      u-=HS*(7.4*p.yaw*lower*(1-chin)*side*side+4.4*side*p.yaw*p.yaw*lower);
      t+=VS*(2.75*far*lower-7.6*chin*Math.max(0,p.pitch)-2.3*chin*p.yaw*p.yaw);
   }
   if(k==='lip'){u-=p.yaw*chin*5;t+=.037*X*p.yaw}
   if(k==='eye')t+=1.45*(X/(116*HS))*p.yaw*p.pitch;
   if(k==='nose')u+=p.yaw*1.7;
   if(l.root){
      let [dx,dy]=jointShift(l,p,x,y);u+=dx;t+=dy
   }
   if(k==='bob')u+=smooth(402,750,y)*(p.flow*3+p.roll*5);
   v[i]=AX+ox+cr*u-sr*t;v[i+1]=AY+oy+sr*u+cr*t
 }
}
class Puppet {
 constructor(stage,layers){
   if(RIG.space)return new InkScene(stage,layers);
   this.stage=stage;this.layers=layers;this.view=[-33,-65,1255,1388];
   const g=this.g=stage.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
   for(let l of layers)prepare(l);
   if(!g){this.ctx=stage.getContext('2d');return}
   const program=g.createProgram();
   for(let [type,source] of [[g.VERTEX_SHADER,'attribute vec4 pos; varying vec2 uv; uniform vec4 view; void main(){ uv=pos.zw;gl_Position=vec4(((pos.xy-view.xy)/view.zw-0.5)*vec2(2.,-2.),0.,1.);}'],[g.FRAGMENT_SHADER,'precision highp float; varying vec2 uv; uniform sampler2D tex; void main(){gl_FragColor=texture2D(tex,uv);}']]){
     let s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);
     if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
     g.attachShader(program,s);
   }
   g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
   g.useProgram(program);this.pos=g.getAttribLocation(program,'pos');this.vw=g.getUniformLocation(program,'view');
   g.enableVertexAttribArray(this.pos);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
   g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
   for(let l of layers){
     l.vbo=g.createBuffer();l.ebo=g.createBuffer();g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,l.ebo);g.bufferData(g.ELEMENT_ARRAY_BUFFER,l.indices,g.STATIC_DRAW);
     l.tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,l.tex);
     for(let a of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,a,g.CLAMP_TO_EDGE);
     for(let a of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,a,g.LINEAR);
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,l.canvas)
   }
 }
 draw(p){
   const g=this.g,stage=this.stage,view=this.view;
   if(!g)return this.compat(p);
   g.viewport(0,0,stage.width,stage.height);g.uniform4fv(this.vw,view);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
   solveMesh(this.layers,p);
   for(let l of this.layers){if(l.hide)continue;
     updatePlate(l,p);
     g.bindTexture(g.TEXTURE_2D,l.tex);
     if(l.dynamic)g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,l.canvas);
     g.bindBuffer(g.ARRAY_BUFFER,l.vbo);g.bufferData(g.ARRAY_BUFFER,l.verts,g.DYNAMIC_DRAW);
     g.vertexAttribPointer(this.pos,4,g.FLOAT,false,0,0);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,l.ebo);
     g.drawElements(g.TRIANGLES,l.indices.length,g.UNSIGNED_SHORT,0)
   }
 }
 compat(p){
   // Affine fallback for browsers where hardware acceleration is disabled.
   const c=this.ctx,[x,y,w,h]=this.view,s=this.stage.width/w,t=this.stage.height/h;
   c.setTransform(s,0,0,t,-x*s,-y*t);c.clearRect(x,y,w,h);
   for(let l of this.layers){if(l.hide)continue;
    updatePlate(l,p);c.save();let k=l.owner;
    if(['body','shade','tie','neck'].includes(k))c.translate(p.lean*14,-p.breath*5);
    else{
     c.translate(605+p.lean*17+p.yaw*8,681-p.breath*4+p.nod*9+p.pitch*10);
     c.rotate(p.roll*.117);c.translate(-605,-681);
     if(k==='face'||k==='eye'||k==='nose'||k==='lip')c.translate(p.yaw*10,0);
     if(k==='bang')c.translate(p.sway*(l.gain||0)*5,0);
     if(k==='tail'||k==='bow'){c.translate(816,675);c.rotate(-p.tail*.09);c.translate(-816,-675)}
    }
    c.drawImage(l.canvas,...l.rect);c.restore()
   }
 }
}
