export function createPortrait(stage,model){
const MODEL=structuredClone(model);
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

function brush(c,style){
 if(typeof style==='string')return style;
 const [type,x,y,u,v,...cols]=style;
 if(type==='L')return ramp(c,x,y,u,v,...cols);
 c.translate(x,y);c.scale(u,v);
 const g=c.createRadialGradient(0,0,0,0,0,1);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g
}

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

// Spatial Ink. Project native drawing commands, not a baked plate.
// Canonical lengths are normalized by half the pupil spacing and the chin height.
const SPACE=RIG.space, PI2=Math.PI/2;
const VIEW_KEYS={west:[-1,0],westHalf:[-.5,0],eastHalf:[.5,0],east:[1,0],
  lift:[0,-1],drop:[0,1],nw:[-1,-1],ne:[1,-1],sw:[-1,1],se:[1,1]};
const spatialSigned=new Set('gazeX gazeY roll pitch yaw brow smile lean nod breath flow worry asym'.split(' '));
function bounded(input){
 const p=neutral();
 for(const k in p)if(Number.isFinite(input[k]))p[k]=k==='time'?input[k]:clamp(input[k],spatialSigned.has(k)?-1:0,1);
 return p
}
// Rotate the coordinate basis, not the authored rest artwork.
const inkTilt=(RIG.baseRoll||0)*Math.PI/180,inkCos=Math.cos(inkTilt),inkSin=Math.sin(inkTilt);
const shell3=SPACE?.hair?.version>=3;
function basis(x,y){
 const dx=x-AX,dy=y-RIG.eyes;
 return [inkCos*dx+inkSin*dy,inkCos*dy-inkSin*dx]
}
function camera(p){
 const a=p.yaw*DEG*RIG.yaw,b=p.pitch*DEG*RIG.pitch,r=(p.roll||0)*DEG*RIG.roll;
 return {ca:Math.cos(a),sa:Math.sin(a),cb:Math.cos(b),sb:Math.sin(b),cr:Math.cos(r),sr:Math.sin(r),
   dx:HS*(22*(p.lean||0)+p.yaw*9),dy:VS*(-4*(p.breath||0)+8*(p.nod||0)),p}
}
function rotatePoint(c,x,y){
 const u=x-AX,v=y-AY;
 return [AX+c.dx+c.cr*u-c.sr*v,AY+c.dy+c.sr*u+c.cr*v]
}
function channel(a,key,fallback){
 return a.binding?.[key]??SPACE.materials?.[a.owner]?.[key]??fallback
}
// A material arc has a rest depth, projected radius fraction and surface
// follow weight. Radius is measured in normalized drawing coordinates.
// Decompose head torsion into a turn of the guide and a turn of the section.
function hairFrame(c,a,X,Y,oldU,oldZ){
 const h=SPACE.hair,K=a.owner,arc=a.binding?.arc,r=h.radius;

 const ax=Math.abs(X),top=smooth(5,320,Y),rim=smooth(.38*r,1.15*r,ax);
 const radius=Math.sqrt(Math.max(.05,1-.89*(Math.min(ax/r,1)**2)));
 // Ellipsoid cap with a rounded crown, continuous into the occipital shell.
 const lat=(Y-336)/365,depthFactor=Math.sqrt(Math.max(.018,1-.93*Math.min(1,lat*lat)));
 const crown=mix(h.apex,SPACE.depth.fringe,top)*radius*(shell3?(.64+.36*depthFactor):1);
 let z=oldZ,u=oldU,swivel=.5,nod=.65;
 if(K==='cap'){
   // The outer silhouette is an envelope. Interior highlights and the
   // parting have actual depth and move across it.
   z=crown*(1-.91*rim);
   u=X*(1-(1-c.ca)*mix(.82,.14,rim));swivel=.54
 }else if(K==='bob'){
   const w=smooth(305,761,Y);
   z=h.back*w*(1-.68*rim);
   if(shell3){
     const dome=(1-w)*depthFactor*radius;
     z+=h.back*.72*dome;
     // Long loose lengths progressively decouple from skull rotation.
     const fall=smooth(835,1560,Y);
     z*=1-.64*fall;
     nod=.6-.37*fall
   }
   u=X*(1-(1-c.ca)*(.36+.38*w));swivel=.52;
   if(shell3){u=mix(u,X,.76*smooth(830,1650,Y));swivel*=1-.72*smooth(750,1660,Y)}
 }else if(K==='tail'||K==='bow'||a.binding?.mount==='tail'){
   const fall=smooth(693,1060,Y);
   const tx=SPACE.tieX;
   // The knot turns on the skull. Hanging lengths retain their radius
   // and part of the projected displacement, instead of snapping to the torso.
   u=X+(c.ca-1)*(tx*(1-.25*fall)+(X-tx)*.7);
   z=SPACE.depth.tie*1.48*(1-.28*fall);
   swivel=.76*(1-.68*fall);nod=.6
 }else if(arc){
   const [depth,turn]=arc;
   const f=smooth(70,437,Y),fall=smooth(593,991,Y);
   const [x0,y0]=basis(...a.root),[x1,y1]=basis(...a.tip);
   const rx=x0/HS,tx=x1/HS;
   const w=clamp(((Y-510)*VS-y0)/(y1-y0||1));
   const center=mix(rx,tx,w);
   z=mix(crown,depth,f)*(1-.17*fall);
   const radial=mix(.77,turn,f);
   u=X+(c.ca-1)*radial*(X-.34*f*(X-center));
   swivel=.75-.34*fall;nod=.65;
   if(shell3){
     const loose=smooth(865,1670,Y);
     swivel*=1-.69*loose;nod*=1-.71*loose;
     u=mix(u,X,.65*loose);z*=1-.56*loose
   }
 }else if(K==='bang'){
   const w=1-smooth(125,407,Y);
   z=mix(oldZ,crown,w);
   u=mix(oldU,X*(1-(1-c.ca)*.77),w);
   swivel=.43;nod=.62
 }
 return [u,z,swivel,nod]
}
// A fingertip on a moving accessory. Solve the folded upper arm with a
// regularized two-link length fit, preserving the initial elbow branch.
// Rest locations, including the pin and finger, are all authored points.
function linkedSleeve(c,x,y,torso){
 const {pin,finger,wrist,elbow,shoulder}=RIG.brim;
 if(!c.arm){
   const hat={owner:'clip',binding:{pin,mount:'hat'}},body={owner:'body'};
   const place=(v)=>rotatePoint(c,...baseAnchor(c,hat,v[0],v[1]));
   const [fx,fy]=place(finger),[gx,gy]=place([finger[0]+40,finger[1]]);
   const theta=.53*Math.atan2(gy-fy,gx-fx),co=Math.cos(theta),si=Math.sin(theta);
   const hand=(u,v)=>[fx+co*(u-finger[0])-si*(v-finger[1]),fy+si*(u-finger[0])+co*(v-finger[1])];
   const w=hand(...wrist),s=projectInk(c,body,...shoulder),e=projectInk(c,body,...elbow);
   const targets=[w,s],len=[wrist,shoulder].map(p=>Math.hypot(elbow[0]-p[0],elbow[1]-p[1]));
   const rest=e.map((v,i)=>v+.21*(w[i]-wrist[i]));
   for(let j=0;j<7;j++){
      let aa=.23,bb=.23,ab=0,u=.23*(rest[0]-e[0]),v=.23*(rest[1]-e[1]);
      for(let k=0;k<2;k++){
        const dx=e[0]-targets[k][0],dy=e[1]-targets[k][1],d=Math.max(1e-6,Math.hypot(dx,dy));
        const a=dx/d,b=dy/d;
        aa+=a*a;bb+=b*b;ab+=a*b;u+=a*(len[k]-d);v+=b*(len[k]-d)
      }
      const det=aa*bb-ab*ab;e[0]+=(bb*u-ab*v)/det;e[1]+=(aa*v-ab*u)/det
   }
   const dx=elbow[0]-wrist[0],dy=elbow[1]-wrist[1],X=e[0]-w[0],Y=e[1]-w[1],L=Math.hypot(dx,dy)*Math.hypot(X,Y);
   c.arm={w,e,hand,C:(dx*X+dy*Y)/L,S:(dx*Y-dy*X)/L}
 }
 const {w,e,hand,C,S}=c.arm;
 const dx=elbow[0]-wrist[0],dy=elbow[1]-wrist[1],u=x-wrist[0],v=y-wrist[1];
 const t=clamp((dx*u+dy*v)/(dx*dx+dy*dy)),q=smooth(-30,56,v);
 const att=smooth(wrist[1]+38,shoulder[1]+20,y)*smooth(elbow[0]+46,shoulder[0]-5,x);
 const f=hand(x,y),du=u-t*dx,dv=v-t*dy;
 return [mix(mix(f[0],mix(w[0],e[0],t)+C*du-S*dv,q),torso[0],att),
         mix(mix(f[1],mix(w[1],e[1],t)+C*dv+S*du,q),torso[1],att),0]
}
function projectInk(c,a,x,y,dz=0){
 const {ca,sa,cb,sb,p}=c,k=a.owner;
 const [lx,ly]=basis(x,y),X=lx/HS,Y=510+ly/VS,h=Math.abs(X),t=p.yaw,q=t*t;
 const D=SPACE.depth,F=SPACE.eyes;
 let z=0,u=X,dy=0,swivel=1,nod=1;
 if(['body','shade','neck','tie'].includes(k)){
    const wt=1-smooth(RIG.collar+66*VS,RIG.waist||1322,y),neck=k==='neck'||k==='shade'?1-smooth(AY+17,RIG.collar-8,y):0;
    const shift=wt*(p.lean*16*HS+.007*(x-AX)*p.breath)+neck*(c.dx-p.lean*16*HS+sa*38*HS-c.sr*(y-AY)*.57);
    const torso=[x+shift,y+wt*(p.lean*(x-AX)*.019+VS*(-p.breath*6.8+p.nod*1.7))+neck*(VS*(p.nod*5+sb*52)+c.sr*(x-AX)*.51),0];
    return a.binding?.mount==='brim'&&RIG.brim?linkedSleeve(c,x,y,torso):torso
 }
 if(a.binding?.mount==='hat'){
    z=D.fringe*.32;u=X*(1-(1-ca)*.34);swivel=.25;nod=.38
 }else if(k==='eye'){
    const s=a.side==='L'?-1:1,far=Math.max(0,s*t),local=X-s*116;
    // Aperture follows the orbital rim. Iris lives on an independent rotating globe.
    const ocular=a.control==='iris'||a.control==='glint',glint=a.control==='glint';
    const rollOff=F.taper*far*(.5+.5*far)*(shell3?smooth(0,.15,far):1);
    const span=1-rollOff-.031*q;
    z=D.orbit;u=s*116*ca;
    if(ocular){
       // The distant orbit shortens on the same axis as its lid opening.
       // Avoid driving a full frontal arc through the medial canthus.
       const gazeU=inkCos*(p.gazeX||0)+inkSin*(p.gazeY||0),gazeV=inkCos*(p.gazeY||0)-inkSin*(p.gazeX||0);
       const k=.12+.61*Math.max(0,-gazeV)+.59*Math.max(0,-t*gazeU)+.32*Math.max(p.pitch,0);
       const limit=F.focus&&shell3?1/Math.sqrt(1+k*(gazeU*gazeV)**2):1;
       const gx=gazeU*F.travel*(F.focus?1-rollOff:1)*limit,gy=gazeV*F.travel*.54*limit;
       const visual=a.binding?.axis??F.axis,focus=local+s*visual;
       const eccentric=gx+.26*t*RIG.yaw*DEG;
       const w=Math.cos(eccentric)*Math.cos(RIG.yaw*DEG*t*.63)*(1-.045*far);
       u+=-s*visual*span+focus*w+(glint?(F.focus?.83:.64):1)*F.radius*Math.sin(gx)*Math.cos(gy)-(3.1-(F.focus?1.6*far:0))*t;
       dy+=F.radius*Math.sin(gy)*(glint?(F.focus?.82:.67):1)-1.6*p.pitch-1.2*(p.smile||0)+1.8*p['blink'+a.side];
       dy-=focus*Math.sin(gy)*Math.sin(eccentric)*.42
    }else{
       u+=local*span-.0005*local*local*t;
       // Upper lid follows the globe vertically, with the same transform for
       // the lash ink, the clipping path and the corners of the sclera.
       if(F.focus&&a.control!=='brow')dy+=(inkCos*p.gazeY-inkSin*p.gazeX)*(1-p['blink'+a.side])*(1.2+2.85*(1-smooth(490,530,Y)))
       dy+=(Y-510)*(-.065*far*far-.075*sb*sb)-local*t*.022
    }
    dy+=s*t*2.25;
    swivel=.41;nod=.34;
 }else if(k==='nose'){
    z=D.bridge+(D.tip-D.bridge)*smooth(573,610,Y);
    u=ca*X;swivel=.4
 }else if(k==='lip'){
    z=D.lip-.0028*X*X;u=ca*X;
    dy=.035*X*t-1.5*q+1.9*(p.open||0);
    swivel=.52
 }else if(k==='face'){
    const jaw=smooth(632,773,Y),cheek=smooth(425,532,Y)*(1-smooth(570,673,Y));
    z=mix(D.skin,D.jaw,jaw)-.00174*Math.min(h,243)**2+cheek*5-54*(1-smooth(100,390,Y));
    u=X*ca;
    if(shell3){
      const arc=Math.sqrt(Math.max(.035,1-Math.min(.965,(h/256)**2)));
      const depth=(D.skin*(.96+.04*cheek)-jaw*(D.skin-D.jaw))*arc;
      z=mix(z,depth,.26*smooth(285,480,Y));
      u+=X*(1-ca)*(.12*cheek+.045*jaw)
    }
    dy+=(p.open||0)*11*jaw*(1-.47*smooth(0,158,h))-2.6*(p.smile||0)*cheek*smooth(22,104,h);
    dy-=Math.max(0,p.pitch)*11*jaw;
    swivel=.42;nod=.7
 }else if(k==='ear'){
    const s=a.side==='L'?-1:1;
    u=s*221*ca+(X-s*221)*(1-.15*Math.max(0,s*t)+.035*Math.max(0,-s*t));
    z=D.ear;swivel=.44;dy=-15*q
 }else if(k==='tail'||k==='bow'||a.binding?.mount==='tail'){
    const w=smooth(660,1005,Y);
    u=X+SPACE.tieX*(ca-1)*(1-.74*w);
    z=D.tie*(1-.83*w);swivel=.25*(1-w);nod=.48*(1-w)
 }else if(k==='bob'){
    z=D.nape*smooth(330,704,Y);u=X*(1-.055*q);dy=7*q;
    swivel=.23;nod=.48
 }else{
    // View tangent of a rounded cap rolls less than its material points.
    const crown=smooth(7,365,Y),fall=smooth(568,945,Y);
    const rim=smooth(80,368,h),dome=mix(78,D.fringe,crown),shell=a.shell;
    z=dome*(1-.96*rim);u=X*(1-q*(.095-.076*rim));
    swivel=.25;nod=.6;
    if(k==='lock'||k==='wisp'){
       const hanging=smooth(147,499,Y);
       const s=Math.sign((a.root?.[0]??x)-AX),near=Math.max(0,-s*t);
       const target=shell==='tuck'?D.lock-62*near:shell==='fall'?D.edge:D.edge+9;
       z=mix(z,target,hanging)*(1-.82*fall);
       u=X*(1-q*(.026+.032*hanging));swivel=.22*(1-fall);
       dy=-q*4*hanging
    }else if(shell==='temple'){
       z=mix(z,D.temple+(.28*(200-h)),smooth(193,505,Y));
       u=X*(1-q*.081)
    }else if(shell==='fringe')z*=1-.12*smooth(355,526,Y);
    else if(k==='cap')z*=1-.11*crown
 }
 if(SPACE.hair&&(k==='cap'||k==='bob'||k==='lock'||k==='wisp'||k==='bang'||k==='bow'||k==='tail'||a.binding?.mount==='tail')){
   [u,z,swivel,nod]=hairFrame(c,a,X,Y,u,z);
   if(k!=='bob')dy=0
 }
 z+=dz+channel(a,'offset',0);
 u+=sa*z;
 // Height-indexed offsets in the canonical working pose. Opposing views share a derivative.
 const rail=a.binding?.rail;
 if(rail){
    let j=1;while(j<rail.length-1&&Y>rail[j][0])j++;
    const l=rail[j-1],r=rail[j],f=smooth(l[0],r[0],Y);
    const A=mix(l[1],r[1],f),B=mix(l[2],r[2],f);
    u+=.5*((B-A)*t+(B+A)*q)
 }
 const depth=ca*z-sa*X*swivel;
 const y2=Y+(Y-624)*(cb-1)*nod+sb*depth+dy;
 const du=(u-X)*HS,dv=(y2-Y)*VS;
 return [x+inkCos*du-inkSin*dv,y+inkCos*dv+inkSin*du,z]
}
// An attachment is evaluated in head space, before roll. The source can
// be a cubic on an authored silhouette or a material point on another layer.
// Silhouette parents may sit ABOVE the child in the compositing stack.
const anchors=new Map();
function bindAnchors(parts,deltas){
 anchors.clear();
 const by=new Map(parts.map(a=>[a.name,a]));
 for(const a of parts){
   const b=a.binding?.socket;if(!b)continue;
   const parent=by.get(b.parent),m=parent.marks.find(m=>m.id===b.curve);
   if(!m){anchors.set(a,{b,parent,xy:b.at});continue}
   const [i,step,t]=b.at,s=1-t;
   const blend=[s*s*s,3*s*s*t,3*s*t*t,t*t*t];
   const ids=blend.map((w,j)=>2*(i+j*step));
   const xy=[0,1].map(k=>ids.reduce((x,id,j)=>x+blend[j]*m.points[id+k],0));
   anchors.set(a,{b,parent,m,ids,blend,xy,d:deltas.get(m)})
 }
}
function attachment(c,a){
 const row=anchors.get(a);if(!row)return null;
 if(!c.frames)c.frames=new Map();
 if(c.frames.has(a))return c.frames.get(a);
 const {b,parent,m,ids,blend,xy:[x,y],d}=row;
 let dx=-x,dy=-y;
 if(m){
    // Use the same corrected handles as the visible parent curve.
    for(let j=0;j<4;j++){
      let i=ids[j],X=m.points[i],Y=m.points[i+1];
      const q=inkAnchor(c,parent,X,Y,parent.depths?.[m.id]?.[i/2]);
      dx+=blend[j]*(q[0]+(d?correct(d,i,c.p):0));
      dy+=blend[j]*(q[1]+(d?correct(d,i+1,c.p):0))
    }
 }else{
    const q=inkAnchor(c,parent,x,y);
    dx+=q[0];dy+=q[1];
    if(parent.root&&c.p.bends?.[parent.name]){
      const shift=jointShift(parent,c.p,x,y);dx+=shift[0];dy+=shift[1]
    }
 }
 const s=b.side||1,t=s*c.p.yaw;
 // C1 sided response, with no visibility threshold or alpha crossfade.
 const angle=v=>Math.max(0,v)*smooth(0,.22,v);
 const near=angle(-t),far=angle(t);
 dx+=s*((b.near||0)*near+(b.far||0)*far);
 const sx=1-(b.compress||0)*far;
 const frame={x,y,dx,dy,sx};c.frames.set(a,frame);
 return frame
}
function socketWeight(b,y){
 if(!b.band)return 1;
 const [u,v,w,h]=b.band;return smooth(u,v,y)*(1-smooth(w,h,y))
}
function inkAnchor(c,a,x,y,dz=0){
 const q=baseAnchor(c,a,x,y,dz),b=a.binding?.socket;
 if(!b)return q;
 const f=attachment(c,a);if(!f)return q;
 const blend=SPACE.hair&&a.binding.arc?a.binding.arc[2]:0;
 const w=socketWeight(b,y)*(1-blend);
 if(b.rigid){
    const [px,py]=a.binding.pin,ref=projectInk(c,a,px,py);
    q[0]+=f.dx+px-ref[0];q[1]+=f.dy+py-ref[1]
 }else{
    q[0]=mix(q[0],x+f.dx+(x-f.x)*(f.sx-1)+c.sa*dz*HS,w);
    q[1]=mix(q[1],y+f.dy+(y-f.y)*(c.cb-1)*.55+c.sb*dz*VS,w)
 }
 return q
}
function baseAnchor(c,a,x,y,dz=0){
 const mount=a.binding?.pin;
 if(!mount)return projectInk(c,a,x,y,dz);
 const [rx,ry,az]=mount,anchor=projectInk(c,a,rx,ry);
 const theta=DEG*az,co=Math.cos(theta),si=Math.sin(theta),u=x-rx,v=y-ry;
 if(a.binding.mount==='hat'){
    // A broad felt brim is close to rotationally symmetric. Its ornaments rotate
    // in the same plane, never independently of the brim.
    const shrink=1-.36*(1-c.ca),bank=-c.sa*c.sb*.13;
    return [anchor[0]+u*shrink-v*bank,anchor[1]+v*(.52+.48*c.cb)+u*bank,anchor[2]]
 }
 // local rigid plane, foreshortening only along its tangent
 const w=u*co+v*si,h=v*co-u*si,r=1-(1-c.ca)*.69;
 return [anchor[0]+co*w*r-si*h,anchor[1]+si*w*r+co*h*c.cb-.26*c.sb*c.sa*u,anchor[2]]
}
function inkGuide(a,p,x,y){
 const q=inkAnchor(camera(p),a,x,y);
 return [q[0]-AX,q[1]-AY]
}
function calibrated(a,p,c,x,y){
 if(a.control==='brow'){
    const s=a.side==='L'?-1:1,b=RIG.brow+s*inkSin*RIG.eyeSpan,ox=AX+s*inkCos*RIG.eyeSpan;
    const t=s*(.102*p.brow+.214*p.worry+.082*s*p.asym),cs=Math.cos(t),sn=Math.sin(t);
    return [ox+cs*(x-ox)-sn*(y-b),b+sn*(x-ox)+cs*(y-b)+VS*(-16*s*p.asym-13*p.brow+3.7*p['blink'+a.side]+s*p.yaw*3.2)]
 }
 return [x,y]
}
// Fit residuals against actual projected control points. Mid-keys use C1 cubic arcs.
// Corner targets remove both 1-axis residuals, avoiding double application.
function residuals(a,m){
 const delta=Object.create(null),depths=a.depths?.[m.id];
 for(const [key,[yaw,pitch]] of Object.entries(VIEW_KEYS)){
   if(!m.keys[key])continue;
   const p={...neutral(),yaw,pitch},c=camera(p),d=m.keys[key].slice();
   for(let i=0;i<d.length;i+=2){
      const wt=weights(p,a.side);
      let x=m.points[i],y=m.points[i+1];
      for(const [name,to] of Object.entries(m.keys))if(wt[name]){
         x+=wt[name]*(to[i]-m.points[i]);y+=wt[name]*(to[i+1]-m.points[i+1])
      }
      if(a.control==='brow')[x,y]=calibrated(a,p,c,x,y);
      const q=inkAnchor(c,a,x,y,depths?.[i/2]);
      d[i]-=q[0];d[i+1]-=q[1]
   }
   delta[key]=d
 }
 for(const [corner,h,v] of [['nw','west','lift'],['sw','west','drop'],['ne','east','lift'],['se','east','drop']]){
   if(delta[corner])for(let i=0;i<delta[corner].length;i++)delta[corner][i]-=(delta[h]?.[i]||0)+(delta[v]?.[i]||0)
 }
 return delta
}
function correct(d,i,p){
 let t=Math.abs(p.yaw),a=p.yaw<0?'west':'east',b=p.pitch<0?'lift':'drop';
 let corner=(p.pitch<0?'n':'s')+(p.yaw<0?'w':'e'),v=Math.abs(p.pitch);
 const end=d[a]?.[i]||0,half=d[a+'Half']?.[i]??end*.5;
 const opposite=p.yaw<0?'east':'west',opp=d[opposite+'Half']?.[i]??.5*(d[opposite]?.[i]||0);
 const h=t>.5?1:0,u=2*t-h,lo=h?half:0,hi=h?end:half;
 const m0=h?end*.5:(half-opp)*.5,m1=h?end-half:end*.5;
 return lo+(hi-lo)*u*u*(3-2*u)+m0*u*(1-u)*(1-u)-m1*u*u*(1-u)
   +v*v*(2-v)*(d[b]?.[i]||0)+t*t*v*v*(d[corner]?.[i]||0)
}
function spatialFrame(a,m,c,w,delta){
 const p=c.p,rest=m.points,pts=rest.slice(),zs=a.depths?.[m.id];
 for(const [k,to] of Object.entries(m.keys))if(w[k]){
   let weight=w[k];
   if(shell3&&weight<.18&&['turnL','turnR','up','down'].includes(k)){
     const s=weight/.18;
     weight*=s*(2-s)
   }
   for(let i=0;i<pts.length;i++)pts[i]+=weight*(to[i]-rest[i])
 }
 const body=['neck','body','tie','shade'].includes(a.owner);
 function map(x,y,i){
    if(a.control==='brow')[x,y]=calibrated(a,p,c,x,y);
    const out=inkAnchor(c,a,x,y,i==null?0:zs?.[i/2]);
    if(delta&&i!=null){
       out[0]+=correct(delta,i,p);out[1]+=correct(delta,i+1,p)
    }
    if(a.root&&p.bends?.[a.name]){
       const b=jointShift(a,p,x,y),link=a.binding?.socket;
       const w=link?1-(link.hold||0)*socketWeight(link,y)*(1-(a.binding.arc?.[2]||0)):1;
       out[0]+=b[0]*w;out[1]+=b[1]*w
    }
    if(a.owner==='bob')out[0]+=HS*smooth(402,750,510+(y-RIG.eyes)/VS)*(p.flow*3+p.roll*5);
    return body?out:rotatePoint(c,out[0],out[1])
 }
 for(let i=0;i<pts.length;i+=2){
   const xy=map(pts[i],pts[i+1],i);pts[i]=xy[0];pts[i+1]=xy[1]
 }
 function style(s){
   if(!Array.isArray(s))return s;
   let [type,x,y,ex,ey,...colors]=s;
   if(type==='L'&&a.owner==='eye'&&shell3){
     const dx=ex-x,dy=ey-y,len=dx*dx+dy*dy;
     let mx=0,my=0;for(let i=0;i<rest.length;i+=2){mx+=rest[i];my+=rest[i+1]}
     const t=len?((mx*2/rest.length-x)*dy-(my*2/rest.length-y)*dx)/len:0;
     x+=dy*t;ex+=dy*t;y-=dx*t;ey-=dx*t
   }
   const [u,v]=map(x,y,null);
   if(type==='L'){const to=map(ex,ey,null);return [type,u,v,to[0],to[1],...colors]}
   const [rx,ry]=map(x+ex,y,null),[hx,hy]=map(x,y+ey,null);
   return [type,u,v,Math.max(.01,Math.hypot(rx-u,ry-v)),Math.max(.01,Math.hypot(hx-u,hy-v)),...colors]
 }
 let opacity=m.opacity*(m.driver?(w[m.driver]??0):1);
 if(a.binding?.visibility){
   const [axis,from,to]=a.binding.visibility;
   opacity*=smooth(from,to,p[axis])
 }
 return {id:m.id,ops:m.ops,points:pts,opacity,fill:style(m.fill),line:style(m.line),clip:m.clip,w:m.w,keys:{},driver:null}
}
// Canonical construction data. Derivatives describe the fitted support,
// not recovered ground truth. Silhouette keys override the projected support.
function inkConstruction(){
 const cam=camera(neutral()),epsilon=.25;
 const layers=MODEL.parts.map(a=>{
    let spherical=a.control==='iris'||a.control==='glint';
    const marks=a.marks.map(m=>{
       const vertices=[];
       for(let i=0;i<m.points.length;i+=2){
          const x=m.points[i],y=m.points[i+1],offset=a.depths?.[m.id]?.[i/2]??0;
          const z=(u,v)=>inkAnchor(cam,a,u,v,offset)[2]*HS;
          const dx=(z(x+epsilon,y)-z(x-epsilon,y))/(2*epsilon),dy=(z(x,y+epsilon)-z(x,y-epsilon))/(2*epsilon);
          const len=Math.hypot(dx,dy,1);
          vertices.push([x,y,z(x,y),-dx/len,-dy/len,1/len].map(v=>+v.toFixed(5)))
       }
       return {id:m.id,ops:m.ops,clip:m.clip,kind:m.line?'outline':'fill',views:Object.keys(m.keys).filter(k=>Object.hasOwn(VIEW_KEYS,k)),vertices}
    });
    return {name:a.name,owner:a.owner,spherical,socket:a.binding?.socket?structuredClone(a.binding.socket):null,attachment:a.binding?.pin??a.root,tip:a.tip,marks}
 });
 return {materials:MODEL.parts.filter(a=>a.root).map(a=>({layer:a.name,...strandModel(a)})),schema:'ink.support.1',columns:['x','y','z','nx','ny','nz'],unit:'working pixel',layers}
}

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

function headSpace(a,p,x,y){return inkGuide(a,p,x,y)}
// 16 s performance. Each key holds an attitude. Saccades and syllables use
// their own clocks so the eyes can lead a turn and the face can anticipate.
const DURATION=16,TAU=Math.PI*2;
const keyNames=['yaw','pitch','roll','lean','smile','brow','wide','worry','blush','nod'];
const keyframes=[[0, 0, 0, 0, 0, 0.04, 0, 0, 0, 0.02, 0],
[0.47, 0.01, -0.05, 0.035, 0, 0.07, 0.06, 0.02, 0, 0.03, -0.13],
[1.08, -0.58, -0.32, -0.24, -0.28, -0.04, 0.42, 0.19, 0.06, 0.05, -0.07],
[1.8, -0.71, -0.12, -0.45, -0.45, 0.08, 0.32, 0.11, 0.09, 0.05, 0.27],
[2.42, -0.13, 0.03, -0.12, -0.12, 0.41, 0.25, 0.07, 0, 0.12, -0.06],
[2.83, 0.03, 0.36, 0.08, 0, 0.48, 0.08, 0, 0, 0.23, 0.64],
[3.33, 0.26, -0.34, 0.34, 0.19, 0.79, 0.32, 0.02, 0, 0.39, -0.65],
[4.01, 0.49, -0.1, 0.62, 0.34, 0.57, 0.12, 0, 0, 0.34, -0.13],
[4.53, 0.55, 0.2, 0.7, 0.45, 0.96, 0.21, 0, 0, 0.56, 0.25],
[4.94, 0.35, -0.11, 0.51, 0.25, 0.99, 0.11, 0, 0, 0.61, -0.36],
[5.48, 0.1, 0.13, 0.18, 0.13, 0.67, 0.04, 0, 0, 0.29, 0.2],
[5.9, -0.035, 0.18, 0.04, 0.04, 0.39, 0.08, 0.03, 0, 0.25, 0.12],
[6.31, 0.27, 0.03, -0.06, 0.12, 0.26, 0.18, 0.09, 0.02, 0.18, 0.01],
[6.93, 0.84, -0.13, -0.21, 0.54, 0.21, 0.31, 0.12, 0.09, 0.14, -0.22],
[7.37, 0.8, -0.03, -0.16, 0.63, 0.32, 0.22, 0.05, 0.09, 0.21, -0.05],
[7.78, 0.4, 0.22, 0.1, 0.45, 0.1, 0.13, 0, 0.26, 0.34, 0.16],
[8.49, -0.23, 0.58, 0.49, 0.03, -0.18, 0.2, 0, 0.61, 0.64, 0.43],
[8.94, -0.46, 0.51, 0.51, -0.16, 0.01, 0.31, 0, 0.62, 0.67, 0.32],
[9.64, -0.54, 0.28, 0.41, -0.34, 0.42, 0.41, 0, 0.31, 0.58, -0.25],
[10.2, -0.35, 0.11, 0.05, -0.32, 0.51, 0.13, 0, 0.08, 0.49, 0.07],
[10.65, -0.16, 0.39, -0.08, -0.2, 0.43, 0.04, 0, 0, 0.29, 0.66],
[11.12, 0.03, -0.41, -0.28, -0.04, 0.61, 0.25, 0.11, 0, 0.31, -0.58],
[11.59, 0.25, -0.23, -0.4, 0.21, 0.4, 0.17, 0, 0, 0.28, -0.17],
[12.19, 0.39, 0.04, -0.61, 0.33, 0.77, -0.02, 0, 0, 0.47, 0.17],
[12.66, 0.43, -0.19, -0.76, 0.43, 0.87, 0.13, 0, 0, 0.48, -0.41],
[13.15, 0.16, -0.28, -0.21, 0.13, 0.59, 0.07, 0.1, 0, 0.33, -0.08],
[13.83, -0.37, -0.28, 0.38, -0.19, 0.96, 0.34, 0, 0, 0.45, -0.45],
[14.38, -0.39, 0.39, 0.48, -0.2, 0.91, 0.13, 0, 0, 0.48, 0.59],
[15.04, -0.25, 0.17, 0.29, -0.13, 0.46, 0.07, 0, 0, 0.19, 0.1],
[15.59, -0.04, -0.02, 0.04, -0.07, 0.11, 0.04, 0, 0, 0.04, -0.02],
[16, 0, 0, 0, 0, 0.04, 0, 0, 0, 0.02, 0]];
const looks=[[0, 0, 0],
[0.48, 0.04, -0.03],
[0.6, -0.94, -0.14],
[1.07, -0.66, -0.17],
[1.59, -0.64, -0.14],
[1.72, 0.37, 0.02],
[2.53, -0.06, 0],
[3.63, -0.1, -0.1],
[3.77, -0.25, 0.03],
[4.94, -0.24, 0.06],
[5.54, -0.13, 0.08],
[5.77, -0.09, 0.1],
[5.91, 0.65, -0.07],
[6.2, 0.59, -0.04],
[6.89, 0.27, 0.01],
[7.17, 0.31, 0.03],
[7.31, -0.38, 0.08],
[7.74, -0.27, 0.04],
[7.89, -0.39, 0.39],
[8.88, -0.27, 0.36],
[9.06, 0.24, -0.21],
[9.83, 0.27, -0.07],
[10.51, 0.15, 0.12],
[10.73, 0.06, 0.03],
[11.69, -0.22, 0.08],
[12.8, -0.22, 0.08],
[13.21, 0.02, 0],
[13.57, 0.15, -0.11],
[14.44, 0.12, -0.05],
[15.68, 0, 0],
[16, 0, 0]];
const words=[[0, 0, 0, 0],
[1.02, 0, 0, 0],
[1.27, 0.16, 0.65, 0],
[1.58, 0.11, 0.68, 0],
[1.87, 0, 0.2, 0],
[2.51, 0, 0, 0],
[2.73, 0.29, 0.12, 0.15],
[2.87, 0.11, 0, 0.51],
[3.06, 0.57, 0, 0.14],
[3.22, 0.32, 0.19, 0.31],
[3.43, 0.48, 0.76, 0.01],
[3.63, 0.06, 0.41, 0.18],
[3.78, 0.4, 0.04, 0.6],
[4.12, 0, 0, 0],
[4.4, 0.17, 0, 0.36],
[4.64, 0.6, 0, 0.26],
[4.84, 0.33, 0, 0.75],
[5.03, 0.51, 0.02, 0.12],
[5.27, 0.14, 0, 0.41],
[5.53, 0, 0, 0],
[6.33, 0, 0, 0],
[6.82, 0.11, 0.03, 0.04],
[7.23, 0.065, 0, 0.07],
[7.52, 0, 0, 0],
[8.35, 0, 0, 0],
[8.8, 0.088, 0.53, 0],
[9.02, 0, 0.32, 0],
[9.69, 0, 0, 0.17],
[9.87, 0.38, 0, 0.81],
[10.03, 0.12, 0.18, 0.42],
[10.16, 0.48, 0.66, 0],
[10.37, 0.24, 0.54, 0.02],
[10.48, 0.045, 0.39, 0.02],
[10.59, 0.33, 0.09, 0.52],
[10.78, 0.09, 0, 0.13],
[10.99, 0.67, 0.02, 0],
[11.15, 0.36, 0.13, 0.43],
[11.28, 0.19, 0.59, 0],
[11.44, 0.45, 0.7, 0],
[11.6, 0.14, 0.31, 0.2],
[11.81, 0, 0, 0.35],
[12.03, 0.15, 0, 0.73],
[12.29, 0.39, 0, 0.92],
[12.71, 0.11, 0.03, 0.93],
[12.96, 0, 0, 0.3],
[13.27, 0, 0, 0],
[13.61, 0.4, 0.04, 0.08],
[13.82, 0.56, 0, 0.15],
[14.16, 0.42, 0, 0.49],
[14.51, 0.19, 0, 0.69],
[14.77, 0, 0, 0],
[16, 0, 0, 0]];
function tracks(rows,t,soft=false){
 let j=1;while(j<rows.length-1 && rows[j][0]<t)j++;
 const a=rows[j-1],b=rows[j],z=rows[Math.max(0,j-2)],q=rows[Math.min(rows.length-1,j+1)],dt=b[0]-a[0],u=clamp((t-a[0])/dt);
 return a.slice(1).map((v,i)=>{
   i++;const v1=b[i],d=v1-v;
   if(!soft)return mix(v,v1,u*u*(3-2*u));
   const m=d*(v-z[i])>0?(v1-z[i])*dt/(b[0]-z[0]):0,n=d*(q[i]-v1)>0?(q[i]-v)*dt/(q[0]-a[0]):0;
   return v+d*u*u*(3-2*u)+m*u*(u-1)*(u-1)+n*u*u*(u-1)
 })
}
function pulse(t,a,b,c,d){return smooth(a,b,t)*(1-smooth(c,d,t))}
function blink(t){
 return Math.max(...[[.71,.79,.817,.98],[2.04,2.134,2.16,2.32],[4.27,4.48,5.09,5.38],[5.415,5.48,5.505,5.625],[7.67,7.735,7.77,7.885],[8.55,8.68,8.72,8.91],[10.39,10.48,10.517,10.68],[13.5,13.75,14.43,14.76],[15.2,15.29,15.31,15.5]].map(a=>pulse(t,...a)))
}
// An optional expression bookmark eases into an authored opening pose.
function openingPose(p,t,duration){
 const shape=RIG.portraitPose;
 if(!shape)return p;
 const fade=1-smooth(.08,.67,Math.min(t,duration-t));
 for(const key of ['smile','open','round','spread','brow','blush','wide'])
    if(Number.isFinite(shape[key]))p[key]=mix(p[key],shape[key],fade);
 return p
}
function performancePose(time){
 let t=(time%DURATION+DURATION)%DURATION,p=neutral();
 tracks(keyframes,t,true).forEach((v,i)=>p[keyNames[i]]=v);
 [p.gazeX,p.gazeY]=tracks(looks,t);[p.open,p.round,p.spread]=tracks(words,t,true);
 p.blinkL=Math.max(blink(t),pulse(t,11.92,12.07,12.62,12.88));
 p.blinkR=blink(t+.006);p.time=t;p.breath=Math.sin(TAU*t/4)*.76+.17*Math.sin(TAU*t/2);
 p.flow=.38*Math.sin(TAU*t/(16/3)+.6)+.24*Math.sin(TAU*t/3.2+.3)+.17*Math.sin(TAU*t/2+1);
 return openingPose(p,t,DURATION)
}
// Inertial angular chains. Root motion is differentiated after interpolation.
// Each successive link is damped against its parent and gravity. Enforce only authored guide contacts.
// Equivalent width is the signed area of the painted section divided by
// the guide length. Sample paths only at bind time, independently of zoom.
function strandModel(a){
 const old=RIG.space?.hair?.version!==3||a.owner==='tie';
 const plain={kind:'legacy',width:0,mass:1,speed:1,drag:1,kick:1,wind:1};
 if(old)return plain;
 const len=Math.hypot(a.tip[0]-a.root[0],a.tip[1]-a.root[1]);
 let width=0;
 for(const m of a.marks){
    if(!m.fill){width=Math.max(width,m.w/HS);continue}
    const p=m.points;let i=0,x=0,y=0,x0=0,y0=0,twice=0;
    const add=(u,v)=>{twice+=(x-x0)*(v-y0)-(y-y0)*(u-x0);x=u;y=v};
    for(const op of m.ops){
       if(op==='M'){x=x0=p[i++];y=y0=p[i++];continue}
       if(op==='Z'){add(x0,y0);continue}
       if(op==='L'){add(p[i++],p[i++]);continue}
       const x1=x,y1=y,quad=op==='Q';
       for(let j=1;j<=12;j++){
          const t=j/12,s=1-t;
          if(quad)add(s*s*x1+2*s*t*p[i]+t*t*p[i+2],s*s*y1+2*s*t*p[i+1]+t*t*p[i+3]);
          else add(s**3*x1+3*s*s*t*p[i]+3*s*t*t*p[i+2]+t**3*p[i+4],s**3*y1+3*s*s*t*p[i+1]+3*s*t*t*p[i+3]+t**3*p[i+5])
       }
       i+=quad?4:6
    }
    width=Math.max(width,Math.abs(twice)/(2*len*HS))
 }
 const kind=a.binding?.massClass??(a.owner==='ear'?'charm':a.owner==='wisp'||width<9?'fine':width>38?'bundle':'ribbon');
 // Dimensionless parameters. Mass is also used for impulse sharing at contact.
 const [mass,speed,drag,kick,wind]={
    fine:[.43,1.16,.74,1.56,2.15],
    ribbon:[1,1,.97,1.03,1.06],
    bundle:[2.45,.88,1.17,.79,.55],
    charm:[1.62,.79,.62,1.21,.11]
 }[kind];
 return {kind,width,mass,speed,drag,kick,wind}
}

function pendulums(){
 const modern=RIG.space?.hair?.version>=2;
 const rods=MODEL.parts.filter(x=>x.root).map(a=>{
   let [x,y]=a.root,[tx,ty]=a.tip,[dx,dy]=[tx-x,ty-y],len=Math.hypot(dx,dy);
   const mat=strandModel(a);
   const freq=mat.speed*(RIG.space?channel(a,'frequency',1):1)*(a.owner==='bang'?19:a.owner==='lock'?13:a.owner==='tie'?10:12)*Math.sqrt(390/((modern&&a.owner!=="tie"?Math.hypot(dx/HS,dy/VS):len)+70));
   return {a,len,mat,dx:dx/len,dy:dy/len,freq,z:[0,0,0],v:[0,0,0],speed:0,prev:null}
 });
 const byName=new Map(rods.map(r=>[r.a.name,r]));
 let carry=0,from=null;
 // Project screen-space inequalities into angle corrections on a three-link rod.
 // Contact samples are attached to a fraction of the guide. Its root is fixed.
 function resolve(yaw,pitch,roll,lean,stats){
   const slide=(key,sign)=>modern?(byName.get(key).a.binding?.slide||0)*HS*118*smooth(0,.96,Math.max(0,(byName.get(key).a.owner==="tail"?sign:-sign)*yaw)):0;
   const a=yaw*RIG.yaw*DEG,b=pitch*RIG.pitch*DEG,t=roll*RIG.roll*DEG;
   const ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(t),st=Math.sin(t);
   function guide(r,f){
     const {root,tip,owner}=r.a;
     const x=mix(root[0],tip[0],f),y=mix(root[1],tip[1],f),X=x-AX,Y=y-AY,z=depth(owner,X,y);
     const vol=(RIG.space||RIG.volume)?headSpace(r.a,{yaw,pitch},x,y):null;
     const base=vol?AX+HS*(lean*22+yaw*9)+vol[0]*ct-vol[1]*st:AX+lean*22+yaw*9+(ca*X+sa*z)*ct-(Math.cos(b)*Y+Math.sin(b)*(ca*z-sa*X))*st;
     if(modern&&owner!=='tie')return arcGuide(r,f,base,ct,st);
     let offset=0,jac=[],sum=0;
     for(let j=0;j<3;j++){
       const scale=smooth(0,.45,f)*clamp(3*f-j)*r.len/3,q=r.z[j]+t;
       offset+=scale*(r.dx*(Math.cos(q)-ct)-r.dy*(Math.sin(q)-st));
       const grad=scale*(-r.dx*Math.sin(q)-r.dy*Math.cos(q));
       jac.push(grad);sum+=grad*grad
     }
     return {x:base+offset,jac,sum,r}
   }
   function project(g,mu){
     const r=g.r;
     for(let j=0;j<3;j++){
       const old=r.z[j],limit=r.a.gain*(.115+.068*j)*((RIG.space||RIG.volume)?1.25:1); // extra flex only under contact pressure
       r.z[j]=clamp(old+mu*g.jac[j],-limit,limit);
       if((r.z[j]-old)*r.v[j]<0)r.v[j]*=.68;
     }
   }
   for(let iter=0;iter<48;iter++){let worst=0;
     for(const [key,sign,f,x,y] of RIG.contacts){
       const g=guide(byName.get(key),f),wall=x+lean*16*HS*(1-smooth(RIG.collar+66*VS,RIG.waist||1322,y));
       const err=sign*(wall-g.x)-slide(key,sign);
       if(err>0){worst=Math.max(worst,err);project(g,sign*err*.87/(g.sum+220));stats.hits++;stats.peak=Math.max(stats.peak,err)}
     }
     for(const [l,r,d] of RIG.pairs){
       const left=guide(byName.get(l),1),right=guide(byName.get(r),1);
       const err=d+left.x-right.x;
       if(err>0){worst=Math.max(worst,err);const lInv=1/left.r.mat.mass,rInv=1/right.r.mat.mass;
         const mu=.88*err/(lInv*left.sum+rInv*right.sum+140);
         project(left,-mu*lInv);project(right,mu*rInv);stats.pairs++;stats.peak=Math.max(stats.peak,err)}
     }
     if(worst<.005)break
   }
   for(const [key,sign,f,x,y] of RIG.contacts){
      let residual=sign*(x+lean*16*HS*(1-smooth(RIG.collar+66*VS,RIG.waist||1322,y))-guide(byName.get(key),f).x)-slide(key,sign);
      stats.remaining=Math.max(residual,stats.remaining);
   }
   for(const [l,r,d] of RIG.pairs)stats.remaining=Math.max(stats.remaining,d+guide(byName.get(l),1).x-guide(byName.get(r),1).x)
 }
 return (p,dt)=>{
   if(!from)from=p;const stats={hits:0,pairs:0,peak:0,remaining:0};
   const h=1/120,total=Math.min(dt,.12);carry+=total;
   for(;carry>=h-1e-10;carry-=h){
     const f=clamp(1-(carry-h)/total);
     const val=k=>mix(from[k],p[k],f),yaw=val('yaw'),roll=val('roll'),lean=val('lean'),pitch=val('pitch'),flow=val('flow');
     const cam=modern?camera({yaw,pitch,roll,lean}):null;
     for(const r of rods){
       let {a,len,dx,dy,freq,z,v}=r,[x,y]=a.root,shirt=a.owner==='tie';
       const vol=(RIG.space||RIG.volume)&&!shirt?headSpace(a,{yaw,pitch},x,y):null;
       const theta=roll*RIG.roll*DEG;
       const sx=vol?HS*(lean*22+yaw*9)+vol[0]*Math.cos(theta)-vol[1]*Math.sin(theta)-(x-AX):shirt?lean*16:lean*22+yaw*(9+DEG*RIG.yaw*depth(a.owner,x-AX,y))-RIG.roll*DEG*roll*(y-AY);
       const sy=vol?VS*(-val('breath')*4+val('nod')*8)+vol[1]*Math.cos(theta)+vol[0]*Math.sin(theta)-(y-AY):shirt?-val('breath')*6:-val('breath')*4+pitch*20+val('nod')*8+RIG.roll*DEG*roll*(x-AX);
       if(modern&&!shirt){
          // Inertial input is measured on the projected guide at its
          // material centroid. This also sees angular acceleration when a
          // strand pivots about a stationary root.
          const end=inkAnchor(cam,a,a.tip[0],a.tip[1]);
          const start=inkAnchor(cam,a,x,y);
          const ex=end[0]-start[0],ey=end[1]-start[1];
          const ca=Math.cos(theta),sa=Math.sin(theta);
          const twist=theta+Math.atan2(ey*dx-ex*dy,ex*dx+ey*dy);
          const qx=sx+.48*(ex*ca-ey*sa-len*dx);
          const qy=sy+.48*(ey*ca+ex*sa-len*dy);
          const u=(qx*dy-qy*dx)/Math.max(74*HS,len);
          if(r.prev==null)r.prev=u;
          const speed=mix(r.speed,(u-r.prev)/h,1-Math.exp(-h*26));
          const inertial=clamp((speed-r.speed)/h,-19,19)*channel(a,'inertia',1)*r.mat.kick;
          r.prev=u;r.speed=speed;
          // Implicit midpoint for each damped joint. The parent feeds
          // the midpoint target to the next link, in world-angle units.
          let parent=0;
          for(let j=0;j<3;j++){
             const w=freq*(1.08-.122*j),k=w*w,d=w*channel(a,'damping',1.36)*r.mat.drag;
             const wind=.017*flow*r.mat.wind;
             const rest=r.mat.kind==='charm'?-twist*(.74+.11*j)+wind:
                parent*.69+a.gain*(wind-twist*dy*.245);
             const F=k*(rest-z[j])+a.gain*inertial*(1.54-.21*j);
             const half=(v[j]+.5*h*F)/(1+.5*h*d+.25*h*h*k);
             const limit=a.gain*(.13+.064*j);
             parent=z[j]+.5*h*half;
             const next=z[j]+h*half;
             v[j]=Math.abs(next)>limit?0:2*half-v[j];
             z[j]=clamp(next,-limit,limit)
          }
          continue
       }
       const u=sx*dy-sy*dx;
       if(r.prev==null)r.prev=u;
       const speed=mix(r.speed,(u-r.prev)/h,.17),acc=clamp((speed-r.speed)/h,-3300,3300);
       r.prev=u;r.speed=speed;
       for(let j=0;j<3;j++){
          const omega=freq*(1.14-.145*j),drag=(RIG.space?channel(a,'damping',1.24):1.24)*omega;
          let target=(j?z[j-1]*.76:0)+a.gain*((shirt?-.016*lean:-.046*roll)*dy+.020*flow);
          let force=omega*omega*(target-z[j])-drag*v[j]+(RIG.space?channel(a,'inertia',1):1)*a.gain*acc/Math.max(165,len)*(1.95-.29*j);
          v[j]+=force*h;z[j]+=v[j]*h;
          const stop=a.gain*(.115+.068*j);
          if(Math.abs(z[j])>stop){z[j]=Math.sign(z[j])*stop;v[j]*=.22}
       }
     }
     resolve(yaw,pitch,roll,lean,stats)
   }
   p.contacts=stats;from=p;p.bends=Object.fromEntries(rods.map(r=>[r.a.name,r.z.slice()]));
   return p
 }
}
// The head and eyes use distinct timelines. A brief target change is
// followed by a longer fixation with vestibulo-ocular compensation.
const orbitLooks=[[0,.03,-.02],[.16,.035,-.04],[.31,.92,-.16],[.8,.91,-.16],
 [1.38,.78,-.11],[1.55,.05,.04],[2.28,.08,.025],[2.48,-.36,.24],[2.93,-.38,.18],
 [3.43,-.26,.12],[3.58,.05,.04],[3.92,.04,.02],[4.09,-.91,-.16],[4.91,-.86,-.19],
 [5.39,-.81,-.08],[5.57,.06,.02],[6.29,.03,-.04],[6.47,.34,.21],[6.99,.27,.18],
 [7.55,.21,.06],[7.7,.03,-.02],[8,.03,-.02]];
const combinedLooks=[[0,.03,-.02],[.14,.02,-.03],[.32,.95,-.1],[1.45,.91,-.12],[1.63,-.03,.12],
 [2.23,-.06,.09],[2.4,-.26,.51],[2.97,-.22,.4],[3.15,.02,.11],[3.38,.02,.08],[3.56,-.83,-.09],
 [4.72,-.88,.03],[4.91,.05,.06],[5.6,.07,.02],[5.74,.25,-.44],[6.25,.26,-.49],
 [6.42,.02,-.05],[7.16,.04,-.02],[7.29,.72,-.15],[7.58,.69,-.11],[7.77,.03,-.02],[8,.03,-.02]];
function lookAt(p,keys,t){
 const [x,y]=tracks(keys,t);
 p.gazeX=clamp(x-.61*p.yaw,-1,1);
 p.gazeY=clamp(y-.54*p.pitch,-1,1)
}
// A fixed camera orbit test. No scale or motion in the background.
function turnStudy(t){
 const a=TAU*t/8,p=neutral();
 p.yaw=((RIG.space||RIG.volume)?1:.96)*Math.sin(a);p.pitch=(RIG.space||RIG.volume)?.45*Math.sin(2*a-.43):.61*Math.sin(2*a-.82);
 p.roll=.17*Math.sin(a-.56);p.lean=.32*Math.sin(a-.41);
 p.gazeX=(RIG.space||RIG.volume)?.34*Math.cos(a)-.23*p.yaw:-.54*p.yaw;p.gazeY=-.45*p.pitch;
 if(RIG.space?.eyes.focus)lookAt(p,orbitLooks,t);
 p.breath=.72*Math.sin(2*a);p.flow=.43*Math.sin(3*a);
 p.smile=.12+.46*pulse(t,2.8,4.2,5.05,7.84);
 p.brow=.12+.13*Math.cos(2*a);p.blush=.36*p.smile;
 p.blinkL=Math.max(pulse(t,2.69,2.769,2.79,2.91),pulse(t,6.78,6.85,6.884,7.01));
 p.blinkR=Math.max(pulse(t,2.686,2.765,2.785,2.90),pulse(t,6.776,6.846,6.88,7.002));
 return openingPose(p,t,8)
}

// First pass uses live hair dynamics. Second pass isolates yaw and pitch.
function turnInspection(time){
 const t=((time%16)+16)%16;
 let test=turnStudy(t%8);
 if(t<8)return test;
 const r=t-8,p=neutral(),w=smooth(0,.55,r)*(1-smooth(7.43,8,r));
 const pulseYaw=(a,b,c,d)=>pulse(r,a,b,c,d);
 p.yaw=pulseYaw(0,1.62,2.02,3.53)-pulseYaw(3.53,5.02,5.45,6.94);
 p.pitch=.85*pulseYaw(1.68,2.75,2.91,3.65)-.82*pulseYaw(4.96,5.99,6.19,7.21);
 if(RIG.space?.eyes.focus){
   lookAt(p,combinedLooks,r);
   p.blinkL=Math.max(pulse(r,2.96,3.05,3.075,3.24),pulse(r,6.3,6.39,6.42,6.57));
   p.blinkR=p.blinkL
 }
 for(let key of Object.keys(test))test[key]=mix(test[key],p[key],w);
 return test
}

const moods=[
 ['기본','M3 7q5 -4 11 0M22 7q5 -4 11 0M9 7v3M27 7v3M15 14q3 2 6 0',{smile:.04}],
 ['미소','M3 9q5 -7 11 0M22 9q5 -7 11 0M14 13q4 5 8 0',{smile:.76,brow:.17,blush:.22,roll:.22,open:.19}],
 ['웃음','M3 9q5 -8 11 0M22 9q5 -8 11 0M13 12h10q-5 11 -10 0',{smile:.99,brow:.31,blush:.52,roll:-.33,open:.57,blinkL:1,blinkR:1}],
 ['놀람','M6 2l6 -1M24 1l6 1M9 6q-3 0 -3 3t3 3 3 -3 -3 -3M27 6q-3 0 -3 3t3 3 3 -3 -3 -3M18 13q-2.5 0 -2.5 2.5t2.5 2.5 2.5 -2.5 -2.5 -2.5',{smile:-.1,brow:.93,wide:1,open:.53,round:.89,pitch:-.37}],
 ['수줍음','M3 6q5 5 11 0M22 6q5 5 11 0M5 12l-2 3M9 12l-2 3M29 12l-2 3M33 12l-2 3M16 15q2 1 4 0',{smile:.26,brow:.32,blush:.97,worry:.76,roll:.36,pitch:.31,gazeY:.34,blinkL:.21,blinkR:.21}],
 ['토라짐','M3 3l10 4M23 7l10 -4M5 9h8M23 9h8M10 9v2M26 9v2M15 16q3 -3 6 0',{smile:-.94,brow:-.88,blush:.27,roll:-.31,pitch:.23,gazeX:-.32}],
 ['윙크','M3 10l10 -3 -9 -3M22 7q5 -4 11 0M27 7v3M13 14q5 6 10 -1',{smile:.87,open:.14,blinkL:1,blush:.48,roll:.5,brow:.23,asym:.4,gazeX:-.15}],
 ['졸림','M3 8q5 4 11 0M22 8q5 4 11 0M16 15a2 2 0 1 1 4 0a2 2 0 1 1 -4 0',{smile:-.08,blinkL:.71,blinkR:.66,brow:-.1,roll:-.52,pitch:.53,gazeY:.44,open:.2,round:.92}],
 ['걱정','M3 6l10 -4M23 2l10 4M4 10q4 -2 9 -2M23 8q4 0 9 2M9 10v2M27 10v2M14 17q4 -5 8 0',{smile:-.82,brow:.52,worry:1,asym:-.3,open:.1,round:.56,roll:.27,gazeX:.38,gazeY:.41,pitch:.13}],
 ['화남','M3 2l10 5M23 7l10 -5M4 8l9 2M23 10l9 -2M9 10v2M27 10v2M14 17q4 -5 8 0',{smile:-1,brow:-1,worry:-.78,blinkL:.13,blinkR:.16,blush:.49,open:.14,pitch:.42,gazeY:-.53,yaw:.18}],
 ['울먹임','M3 5l10 -3M23 2l10 3M4 9q4 -3 9 0M23 9q4 -3 9 0M6 12l-1 3M30 12l1 3M14 17q4 -5 8 0',{smile:-.91,brow:.68,worry:1,wide:.48,tear:1,blush:.75,open:.23,round:.59,pitch:-.12,gazeY:-.24}],
 ['의심','M3 3l10 2M23 4q6 -5 10 0M4 9h9M23 9q4 -3 9 -1M7 9v2M26 8v3M15 16l7 -1',{smile:-.39,brow:-.2,asym:1,blinkL:.54,blinkR:.06,gazeX:-.69,yaw:.31,pitch:-.2,roll:-.45}]
];

function mapFace(b={},head={}){
 const x=k=>clamp(Number(b[k])||0),both=k=>(x(k+'Left')+x(k+'Right'))*.5;
 return {yaw:clamp(head.yaw||0,-1,1),pitch:clamp(head.pitch||0,-1,1),roll:clamp(head.roll||0,-1,1),
  blinkL:x('eyeBlinkRight'),blinkR:x('eyeBlinkLeft'),wide:both('eyeWide'),
  gazeX:clamp((x('eyeLookInRight')+x('eyeLookOutLeft')-x('eyeLookOutRight')-x('eyeLookInLeft'))*.65,-1,1),
  gazeY:both('eyeLookDown')-both('eyeLookUp'),brow:clamp(x('browInnerUp')+both('browOuterUp')-both('browDown'),-1,1),
  worry:x('browInnerUp')*both('mouthFrown'),smile:both('mouthSmile')-both('mouthFrown'),
  open:clamp(x('jawOpen')*1.55)*(1-x('mouthClose')),spread:both('mouthStretch'),round:Math.max(x('mouthFunnel'),x('mouthPucker')),
  blush:0,lean:0,nod:0}
}

// Painterly light and floating petals. The stage itself retains an alpha plane.
function petals(c,t,near=false){
 c.save();
 const w=c.canvas.width,h=c.canvas.height,T=t/16;
 c.scale(w/1080,h/1200);
 for(let i=0;i<(near?6:47);i++){
   let a=i*32.725+2.39, m=near?1.5:.65;
   let x=540+(near?1:1.13)*(495*Math.sin(a+0.5)+100*Math.sin(TAU*T+a*.83))+58*Math.cos(TAU*T*2+a);
   let y=(((i*.623+(i%3===1?2:1)*T+.5)%1)*1420)-100;
   if(near && Math.abs(x-540)<365)continue;
   c.save();c.translate(x,y);
   if(i%4===0||near){
     c.rotate(a+T*TAU*(i%2===0?2:-1));c.scale(m*(.7+Math.sin(a*2)*.37),m*(.75+.3*Math.sin(a*2+TAU*T*3)));
     c.globalAlpha=near?.52:.57;
     paint(c,'M-12 3C-9 -12 6 -11 17 -6Q14 -3 13 1Q15 0 19 0Q5 11 -12 3',ramp(c,-12,2,19,-5,'#e39aaf','#fff8f6','#fff'));
   }else {
     c.globalAlpha=.48+.42*Math.cos(TAU*T*3+a);
     c.fillStyle='#fffaf2';c.beginPath();c.arc(0,0,1.2+(i%6)*.51,0,TAU);c.fill();
   }
   c.restore();
 }
 c.restore()
}
function background(c,t,dark=false){
 const w=c.canvas.width,h=c.canvas.height;
 c.fillStyle=dark?ramp(c,0,0,w,h,'#302736','#45364b','#776073'):ramp(c,w*.2,0,w,h,'#eadce5','#fff2ed','#f6dee1','#d6cddd');
 c.fillRect(0,0,w,h);
 fog(c,w*.34,h*.3,w*.61,h*.67,dark?'#bca8db4a':'#fffcf7f7');
 fog(c,w*.96,h*.16,w*.43,h*.46,dark?'#c896aa38':'#ffffffb7');
 fog(c,w*.07,h*.81,w*.67,h*.58,dark?'#605d9238':'#e8bec540');
 for(let i=0;i<15;i++){
   let a=i*32.47,x=(.5+.48*Math.cos(a))*w,y=(.5+.43*Math.sin(a*1.77))*h;
   let r=w*(.017+(i%5)*.013);
   fog(c,x,y,r,r,'#fffdf9ab',.54+.2*Math.sin(i+TAU*t/16));
 }
 petals(c,t)
}
function frameView(t,w,h,zoom=0,film=false){
 let s=film?.24*pulse(t,.06,3.8,4.4,7.5)+.36*pulse(t,6.5,10.2,12.5,15.9):zoom;
 if(RIG.artboard){
   const full=RIG.brim?H:Math.max(H*1.026,W*h/w*1.016),close=925*VS,f=clamp(s/.48);
   const vh=mix(full,close,f),vw=w*vh/h;
   const roof=RIG.brim?0:H-full,closeRoof=RIG.eyes-(RIG.brim?500:535)*VS;
   return [mix(W/2,AX,f)-vw/2,mix(roof,closeRoof,f),vw,vh]
 }
 let vh=mix(1388,991,s/.48),vw=w*vh/h;
 let x=601-(vw/2)+(film?Math.sin(TAU*t/16*2)*12:0);
 return [x,1321-vh-s*255,vw,vh]
}
function studioFilm(actor,w,h,fps=30,showcase=false){
 const motion=showcase?expressionPose:performancePose;
 let c=canvas(w,h).getContext('2d',{alpha:false});
 actor.stage.width=w; actor.stage.height=h;
 let spring=pendulums();
 for(let j=-fps;j<0;j++)spring(motion(j/fps),1/fps);
 return i=>{
   const t=i/fps,p=spring(motion(t),1/fps);
   actor.view=frameView(t,w,h,0,true);
   actor.draw(p);background(c,t);c.drawImage(actor.stage,0,0);petals(c,t,true);
   return c.canvas
 }
}
function fixedFilm(actor,w,h,fps=60){
 const c=canvas(w,h).getContext('2d',{alpha:false});
 actor.stage.width=w;actor.stage.height=h;
 const spring=pendulums();
 for(let j=-2*fps;j<0;j++)spring(turnStudy(8+j/fps),1/fps);
 actor.view=RIG.artboard?[AX-504*HS,RIG.eyes-558*HS,1008*HS,1120*HS]:[102,-48,1008,1120];
 return i=>{
   actor.draw(spring(turnStudy(i/fps),1/fps));
   c.fillStyle=ramp(c,0,0,w,h,'#f6eaf0','#fffdf8','#e2dfe9');c.fillRect(0,0,w,h);
   c.drawImage(actor.stage,0,0);return c.canvas
 }
}

// Eased performance with early eye focus and delayed head follow-through.
function expressionPose(t){
 const order=[0,11,3,8,10,4,1,6,2,7,5,9],u=((t%16+16)%16)*.75;
 function blend(k,advance=0){
   const v=u+advance,n=Math.floor(v),a=order[n%12],b=order[(n+1)%12];
   return mix(moods[a][2][k]||0,moods[b][2][k]||0,smooth(.51,1,v-n))
 }
 const p=neutral(),theta=t*TAU/16;
 for(let k in p)p[k]=blend(k,k.startsWith('gaze')?.1:0);
 p.yaw=clamp(p.yaw*.52+.68*Math.sin(2*theta)-.12*Math.sin(4*theta),-1,1);
 p.gazeX=clamp(p.gazeX-.33*p.yaw,-1,1);p.gazeY-=.1*Math.sin(4*theta);
 p.pitch=.8*p.pitch-.23*Math.sin(3*theta);p.lean=.38*Math.sin(2*theta-.3);
 p.roll+=.19*Math.sin(3*theta);p.breath=.8*Math.sin(4*theta);
 p.flow=.52*Math.cos(3*theta);p.nod=.31*Math.sin(7*theta);
 for(let start of [1.06,3.76,7.29,13.08,15.66]){
    for(let k of ['blinkL','blinkR'])p[k]=Math.max(p[k],pulse(t+(k==='blinkL'?.006:0),start,start+.088,start+.121,start+.298))
 }
 p.time=t;return p
}

// The host owns timing, device pixel ratio and teardown. Feed normalized coefficients.
function inkPlayer(stage){
 if(!SPACE||SPACE.version!==1||MODEL.format!=='img2drawing.color.1')throw TypeError('Use a validated Spatial Ink v1 portrait');
 const av=new InkScene(stage,MODEL.parts);
 let sim=pendulums(),last=neutral(),closed=false,view=null;
 const ensure=()=>{if(closed)throw Error('Player disposed')};
 function frame(input={},dt=1/60){
    ensure();
    if(!Number.isFinite(dt)||dt<0)throw RangeError('Expected elapsed seconds');
    const p=bounded(input);last=sim(p,Math.min(dt,.12));
    av.view=view||frameView(0,stage.width,stage.height);
    av.draw(last);return {contact:{...last.contacts},surface:{...last.surface}}
 }
 // Normalize overlapping emotions only if their total weight exceeds one.
 // Explicit gaze and articulation channels can override the emotional mixture.
 function compose(layers=[],overrides={}){
    ensure();
    const out=neutral(); let sum=0;
    for(const [id,weight] of layers){
       if(!Number.isInteger(id)||!moods[id]||!Number.isFinite(weight)||weight<0||weight>1)throw RangeError('Expected [preset index, weight in 0..1]');
       sum+=weight;
       for(const [channel,value] of Object.entries(moods[id][2]))if(channel in out)out[channel]+=weight*value
    }
    for(const key in out)out[key]/=Math.max(1,sum);
    return bounded({...out,...overrides})
 }
 return {
    compose,frame,track:(signals,head,dt)=>frame(mapFace(signals,head),dt),
    reset(){ensure();sim=pendulums();return frame({},0)},
    view(rect){ensure();if(rect&&(!(rect.length===4&&rect.every(Number.isFinite))||rect[2]<=0||rect[3]<=0))throw RangeError('Invalid view');view=rect?rect.slice():null},
    pose:(i)=>({...neutral(),...moods[clamp(i|0,0,moods.length-1)][2]}),
    expressions:moods.map(x=>x[0]),
    sample(t,kind='acting'){ensure();if(!Number.isFinite(t))throw TypeError('Expected seconds');return (kind==='turn'?turnInspection:kind==='expressions'?expressionPose:performancePose)(t)},
    pathLimit(n=null){
      ensure();if(n!==null&&(!Number.isSafeInteger(n)||n<0))throw RangeError('Expected path count');
      av.pathLimit=n??Infinity
    },
    hierarchy:()=>folderTree(MODEL.parts),
    showFolder(path,on=true){ensure();return setFolder(MODEL.parts,path,on)},
    construction:inkConstruction,
    snapshot(){ensure();if(!av.groups)frame();return av.snapshot()},
    points(id){ensure();return av.index?.get(id)?.points.slice()??null},
    dispose(){closed=true;av.index?.clear();av.paths?.clear();av.groups=null;av.delta.clear();av.links=[]}
 }
}

return inkPlayer(stage)
}
