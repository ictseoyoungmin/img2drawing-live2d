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
