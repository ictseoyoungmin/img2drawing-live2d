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
