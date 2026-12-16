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
