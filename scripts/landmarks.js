()=>{
 // Compare identical angular inputs, with roll, body and gaze locked.
 const layers=av.layers;
 const sclera=['L','R'].map(side=>layers.find(l=>l.group.some(a=>a.marks.some(m=>m.id==='eye'+side))));
 const mask=['eyeL','eyeR'].map(id=>masks[id]);
 const nose=layers.find(l=>l.owner==='nose'),mouth=layers.find(l=>l.owner==='lip');
 const face=layers.find(l=>l.owner==='face'&&l.group.some(a=>a.marks.some(m=>m.id==='profile')));
 const sample=(l,x,y)=>{
   if(!l)return null;
   const [u,v,w,h]=l.rect;const X=(x-u)/w*l.cols,Y=(y-v)/h*l.rows;
   if(X<0||X>=l.cols||Y<0||Y>=l.rows)return null;
   const i=Math.floor(X),j=Math.floor(Y),a=X-i,b=Y-j,k=4*(j*(l.cols+1)+i),n=k+4*(l.cols+1),s=l.verts;
   return a+b<=1?s[k]*(1-a-b)+s[k+4]*a+s[n]*b:s[n+4]*(a+b-1)+s[n]*(1-a)+s[k+4]*(1-b)
 };
 const result=[];
 for(let deg of [...new Set([0,15,-15,25,-25,RIG.yaw,-RIG.yaw])].filter(d=>Math.abs(d)<=RIG.yaw)){
   let p={...neutral(),yaw:deg/RIG.yaw};
   solveMesh(layers,p);
   const fields={deg};
   for(let i=0;i<2;i++){
     let a=mask[i],l=sclera[i];if(!l||!a)continue;
     const pts=a.points;let left=0,right=0;
     for(let k=0;k<pts.length;k+=2){if(pts[k]<pts[left])left=k;if(pts[k]>pts[right])right=k}
     let x1=sample(l,pts[left],pts[left+1]),x2=sample(l,pts[right],pts[right+1]);
     if(x1!=null&&x2!=null)fields[i?'eyeR':'eyeL']=x2-x1
   }
   for(let name of ['nose','lip','chin']){
     let tag=RIG.probes?.[name],layer={nose,lip:mouth,chin:face}[name];
     if(!tag||!layer)continue;
     const ref=masks[tag[0]],j=tag[1]*2;if(!ref||ref.points.length<=j+1)continue;
     const w=weights(p,layer.side),xy=ref.points.slice(j,j+2);
     for(let [key,target] of Object.entries(ref.keys))if(w[key])for(let k=0;k<2;k++)xy[k]+=w[key]*(target[j+k]-ref.points[j+k]);
     let val=sample(layer,...xy);if(val!=null)fields[name]=val
   }
   result.push(fields)
 }
 return result
}
