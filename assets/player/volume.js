// Orthographic head in normalized portrait coordinates. The visible outline of
// the skull is a sliding tangent. Eye sockets rotate with the facial centre.
function headSpace(l,p,x,y){
 if(RIG.space)return inkGuide(l,p,x,y)
 const k=l.owner,X=(x-AX)/HS,Y=(y-RIG.eyes)/VS+510,h=Math.abs(X);
 const a=p.yaw*RIG.yaw*DEG, base=Math.sin(a)/.5591929035; // sin(34 degrees)
 const v=base*(1+.105*(1-base*base)), q=v*v;
 const b=p.pitch*RIG.pitch*DEG,sp=Math.sin(b),cp=Math.cos(b),cy=Math.cos(a);
 const top=smooth(20,365,Y),chin=smooth(652,772,Y),mid=smooth(378,505,Y);
 const gaussian=(x,r)=>Math.exp(-x*x/(r*r));
 const V=RIG.volume;
 let u=X,z=0,vertical=0;
 if(k==='face'){
   // Broad cheek, rounded jaw and under-chin, with explicit angle keys on the contour.
   u=X*(1-.045*q)+v*(16+V.chin*gaussian(X,175));
   z=95+131*gaussian(X,178)-35*chin-54*(1-top);
   vertical=-6*q*chin-12*Math.max(0,p.pitch)*chin;
 }else if(k==='eye'){
   const side=l.side==='L'?-1:1,far=Math.max(0,v*side),near=Math.max(0,-v*side);
   let w=1-V.squeeze*far*(.72+.28*far)+.024*near-.067*near*near;
   const local=X-116*side;
   u=side*116*cy+V.orbit*v+local*w;
   z=201-.29*local*side;
   vertical=(Y-510)*(-.077*far*far-.07*sp*sp)+2.7*side*v;
 }else if(k==='nose'){
   u=X*(1-.13*q)+V.nose*v;
   z=251+13*smooth(557,611,Y);
 }else if(k==='lip'){
   u=X*(1-.18*q)+V.mouth*v-.00125*X*X*v;
   z=235-.12*h;
   vertical=.041*X*v-3*q;
 }else if(k==='ear'){
   const side=(l.side?l.side==='L':l.rect[0]+l.rect[2]/2<AX)?-1:1,near=Math.max(0,-v*side);
   u=side*224*cy+v*(28-19*near)+(X-side*224)*(1+.1*near-.20*Math.max(0,side*v));
   z=9;vertical=-11*q;
 }else if(k==='bob'){
   u=X-v*(1+15*mid)-.072*q*X;
   z=-48-33*smooth(442,725,Y);vertical=-q*smooth(590,760,Y)*25;
 }else if(k==='tail'||k==='bow'||k==='clip'&&(l.root?l.root[1]:l.rect[1])>RIG.eyes){
   const w=smooth(644,929,Y);
   u=X-(1-.78*w)*(174*(1-cy)+v*24);
   z=-90*(1-.76*w);
 }else{
   // Anterior dome, side locks and free strands occupy distinct shells.
   const cap=smooth(12,360,Y),fall=smooth(506,910,Y);
   const rim=gaussian(X,235),front=(41+101*cap)*rim;
   let extra=0;
   if(k==='lock')extra=-23*cap;
   if(k==='wisp')extra=-20*cap;
   if(k==='bang')extra=5*cap;
   u=X*(1-.018*q)+v*((front+extra+5)*(1-.48*fall));
   const f=l.shell;
   // The inner fringe frames the far orbit, outer locks slide behind the near ear.
   if(f==='fringe')u-=v*cap*mid*41;
   if(f==='temple'){
     const hs=Math.sign(l.root[0]-AX),facing=Math.max(0,-hs*v);
     u+=v*cap*(21-facing*31);
     vertical-=facing*mid*10
   }
   if(f==='tuck'||f==='fall'){
      const hs=Math.sign(l.root[0]-AX),face=Math.max(0,-hs*v),away=Math.max(0,hs*v);
      const w=smooth(156,495,Y)*(1-.86*smooth(568,928,Y));
      u+=v*w*(away*14-face*(f==='tuck'?84:16))
   }
   z=(44+cap*(200*rim+12))*(1-.73*fall);
   vertical+=(k==='wisp'?-3:0)*q
 }
 if(k==='face'||k==='lip'||k==='nose'){
   vertical+=(p.open||0)*10.8*chin*(1-.48*smooth(0,145,h));
   vertical-=2.1*(p.smile||0)*smooth(487,553,Y)*(1-smooth(551,630,Y))*smooth(48,98,h)
 }
 // The rear hair and ear rise relative to the face on a down-nod.
 const depthRatio=k==='eye'?.64:k==='ear'?.35:k==='face'?.46:k==='lip'?.58:k==='nose'?.8:.25;
 const height=(Y-624)*(cp-1)+sp*(z*(1-.09*q)-Math.sin(a)*X*depthRatio);
 const sidekick=sp*v*(Y-510)*.057;
 return [(u+sidekick)*HS,y-AY+(vertical+height)*VS]
}
