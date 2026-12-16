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
