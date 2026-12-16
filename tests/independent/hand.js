() => {
 const av=review.scene,rig=RIG.brim;
 const holder=MODEL.parts.find(a=>a.binding?.mount==='hat'&&a.marks.some(m=>m.id==='brimSilk'));
 const arm=MODEL.parts.find(a=>a.binding?.mount==='brim'&&a.marks.some(m=>m.id==='palm'));
 if(!rig||!arm||!holder)return null;
 const p=canvas(128,128).getContext('2d',{willReadFrequently:true});
 function measure(state){
   const c=camera(state);
   const a=rotatePoint(c,...baseAnchor(c,holder,...rig.finger)),b=projectInk(c,arm,...rig.finger);
   const wrist=projectInk(c,arm,...rig.wrist),elbow=projectInk(c,arm,...rig.elbow);
   const shoulder=projectInk(c,{owner:'body'},...rig.shoulder);
   const V=(j,k)=>Math.hypot(j[0]-k[0],j[1]-k[1]);
   const scales=[V(wrist,elbow)/V(rig.wrist,rig.elbow),V(elbow,shoulder)/V(rig.elbow,rig.shoulder)];
   av.solve(state);
   p.save();p.resetTransform();p.clearRect(0,0,128,128);p.translate(64-a[0],64-a[1]);
   const palm=path2(av.index.get('palm')),hat=path2(av.index.get('brimSilk'));
   const handContainsAnchor=p.isPointInPath(palm,64,64),hatContainsAnchor=p.isPointInPath(hat,64,64);
   p.fill(palm);p.globalCompositeOperation='destination-in';p.fill(hat);
   const data=p.getImageData(0,0,128,128).data;
   let area=0;for(let i=3;i<data.length;i+=4)area+=data[i]/255;
   p.restore();return {shift:V(a,b),scales,handContainsAnchor,hatContainsAnchor,area:Math.round(area)}
 }
 let trials=[];
 for(let yaw of [-1,-.5,0,.5,1])for(let pitch of [-1,0,1])for(let roll of [-1,-.5,0,.5,1])for(let lean of [-1,0,1]){
   const pose={yaw,pitch,roll,lean};trials.push({pose,...measure({...neutral(),...pose})})
 }
 return {N:trials.length,maxDrift:Math.max(...trials.map(r=>r.shift)),miss:trials.filter(r=>!r.handContainsAnchor||!r.hatContainsAnchor).length,coverageMin:trials.reduce((a,b)=>a.area<b.area?a:b),coverageMax:trials.reduce((a,b)=>a.area>b.area?a:b),segments:[0,1].map(i=>[Math.min(...trials.map(r=>r.scales[i])),Math.max(...trials.map(r=>r.scales[i]))])}
}
