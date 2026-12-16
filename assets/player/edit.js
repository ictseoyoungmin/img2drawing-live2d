// The model persists authored shapes, folder paths, visibility, rig and palette.
// The template copy is taken before the player starts or any microphone input.
const originalPage='<!doctype html>'+document.documentElement.outerHTML;
const initial=JSON.stringify(MODEL);
function editTools(){
 const parts=MODEL.parts,sel=$('parts'),sw=$('swatches'),fade=$('fade'),yaw=$('turn');
 let editing=false,remember=true,fringeState=null;
 // Keep the original layer and mark objects. The renderer indexes these by identity.
 function restore(a,src){
   const {marks,...values}=src;
   function copy(dest,row){
     for(const k of Object.keys(dest))if(k!=='marks'&&!Object.hasOwn(row,k))delete dest[k];
     Object.assign(dest,row)
   }
   copy(a,values);marks.forEach((m,j)=>copy(a.marks[j],m))
 }
 const undo=[],redo=[];
 let gesture=null;
 function historyUI(){
   $('revert').disabled=!undo.length;$('redo').disabled=!redo.length;
   $('fringe').textContent=tr(fringeState?'앞머리 복원':'앞머리 숨기기')
 }
 function snapshot(indices){
   return {i:+sel.value,desk:actor.deskState?.(),fringe:fringeState,
    items:indices.map(i=>[i,structuredClone(parts[i])])}
 }
 function record(rows=[current()],control=null){
    if(control&&gesture===control)return;
    gesture=control;
    undo.push(snapshot(rows.map(a=>parts.indexOf(a))));
    if(undo.length>64)undo.shift();
    redo.length=0;historyUI()
 }
 actor.record=record;
 for(let type of ['change','focusout','pointerup','pointercancel'])document.addEventListener(type,()=>{gesture=null},true);
 function replay(from,to){
   if(!from.length)return;
   gesture=null;
   const state=from.pop();to.push(snapshot(state.items.map(([i])=>i)));
   for(const [i,a] of state.items)restore(parts[i],a);
   fringeState=state.fringe;historyUI();
   sel.value=state.i;actor.bind?.();spring=pendulums();actor.resetShelf?.();
   sel.dispatchEvent(new Event('change'));actor.loadDesk?.(state.desk);
   paint(state.items.map(([i])=>parts[i]))
 }
 $('revert').onclick=()=>replay(undo,redo);$('redo').onclick=()=>replay(redo,undo);
 window.addEventListener('keydown',e=>{
   if(!editing||e.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey||e.target.matches('input[type=search],input[type=text],input:not([type]),textarea'))return;
   const k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;
   e.preventDefault();$(k==='y'||e.shiftKey?'redo':'revert').click()
 });
 historyUI();
 function layer(a){return actor.layers.find(l=>l.group.includes(a))}
 function paint(changed){
   actor.layers.patches=null;
   for(const l of new Set(changed.map(layer))){
     if(!l.dynamic){
        drawPart(l,pose);
        const g=actor.g;
        if(g){g.bindTexture(g.TEXTURE_2D,l.tex);g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,l.canvas)}
     }
   }
   paintPose();actor.syncDrawer?.(changed);actor.refreshKeys?.()
 }
 function current(){return parts[+sel.value]}
 function refresh(){
   actor.syncDrawer?.();
   const a=current();fade.value=Math.round((a.amount??1)*100);$('amt').textContent=fade.value+'%';
   $('partName').textContent=String(+sel.value+1).padStart(2,'0')+'  '+a.name;
   press('lockPart',!!a.locked);$('lockPart').textContent=tr(a.locked?'잠금 해제':'잠금');
   for(const e of [fade,$('movePart'),$('undoPart'),$('handles')])e.disabled=!!a.locked;
   if(a.locked)$('handles').checked=false;
   $('showPart').checked=!a.hidden&&!a.suppressed;sw.replaceChildren();
   const colors=new Map();
   for(const m of a.marks)for(const k of ['fill','line']){
     let s=m[k];if(!s)continue;
     let items=Array.isArray(s)?s.slice(5):[s];
     items.forEach((c,j)=>{
       const id=c.slice(0,7);if(!colors.has(id))colors.set(id,[]);
       colors.get(id).push(v=>{let out=v+c.slice(7);if(Array.isArray(s))s[5+j]=out;else m[k]=out})
     })
   }
   for(const [col,setters] of colors){
     let pick=document.createElement('input');pick.type='color';pick.value=col;pick.title=col;
     pick.disabled=!!a.locked;pick.setAttribute('aria-label',col);
     pick.oninput=()=>{if(a.locked)return;record([a],pick);setters.forEach(f=>f(pick.value));pick.title=pick.value;paint([a])};
     sw.append(pick)
   }
 }
 parts.forEach((a,i)=>sel.add(new Option(String(i+1).padStart(2,'0')+'   '+a.name,i)));
 sel.value=Math.max(0,parts.findIndex(a=>a.control==='iris'));sel.onchange=refresh;refresh();
 actor.lockRows=(rows,on)=>{
   record(rows);
   for(const a of rows){if(on)a.locked=true;else delete a.locked}
   if(current().locked)$('moveBox').hidden=true;
   refresh();actor.updateControls?.();paintPose()
 };
 $('lockPart').onclick=()=>actor.lockRows([current()],!current().locked);
 fade.oninput=()=>{if(current().locked)return;record([current()],fade);current().amount=+fade.value/100;$('amt').textContent=fade.value+'%';paint([current()])};
 $('showPart').onchange=e=>{record();const a=current();if(e.target.checked){a.suppressed=false;a.folderMute=0}a.hidden=!e.target.checked;paint([a])};
 $('fringe').onclick=()=>{
   const hs=parts.filter(a=>a.fringe??['lock','bang','wisp','cap','clip'].includes(a.owner));
   if(!hs.length)return;
   record(hs);
   if(!fringeState){
     fringeState=hs.map(a=>!!a.hidden);for(const a of hs)a.hidden=true
   }else{
     hs.forEach((a,i)=>a.hidden=fringeState[i]);fringeState=null
   }
   historyUI();refresh();paint(hs)
 };
 $('undoPart').onclick=()=>{
   if(current().locked)return;
   record();
   const a=current(),src=JSON.parse(initial).parts[+sel.value];
   restore(a,src);
   actor.bind?.();spring=pendulums();actor.resetShelf?.();sel.dispatchEvent(new Event('change'));paint([a])
 };
 const menu=$('editMood');
 moods.forEach(([name],i)=>menu.add(new Option(name,i)));
 function syncEyes(){
   const expr=moods[chosen][2];
   $('gx').value=Math.round(100*(expr.gazeX||0));$('gy').value=Math.round(100*(expr.gazeY||0))
 }
 menu.onchange=()=>{chosen=+menu.value;syncEyes();yaw.oninput()};
 $('gx').oninput=$('gy').oninput=$('pt').oninput=$('rl').oninput=yaw.oninput=()=>{
   play(false);let p={...neutral(),...moods[chosen][2]};p.yaw=+yaw.value/100;p.pitch=+$('pt').value/100;p.roll=+$('rl').value/100;
   p.gazeX=+$('gx').value/100;p.gazeY=+$('gy').value/100;
   $('gxout').textContent=$('gx').value;$('gyout').textContent=$('gy').value;
   $('pd').textContent=(p.pitch*RIG.pitch).toFixed(1)+'°';$('rd').textContent=(p.roll*RIG.roll).toFixed(1)+'°';
   const settle=pendulums();for(let j=0;j<6;j++)pose=settle(p,.1);
   $('degree').textContent=(p.yaw*RIG.yaw).toFixed(1)+'°';paintPose()
 };
 $('edit').onclick=()=>{
   editing=!editing;document.body.classList.toggle('editing',editing);
   $('edit').textContent=tr(editing?'연기로 돌아가기':'파츠 편집');
   if(editing){menu.value=chosen;syncEyes();remember=playing;pointer.active=false;play(false);yaw.value=$('pt').value=$('rl').value=0;yaw.oninput()}
   else {pointer.active=false;spring=pendulums();mode(auto,chosen);pose=auto?seekPose(clock):{...neutral(),...moods[chosen][2]};paintPose();play(remember)}
 };
 function save(text,name,type){
   const u=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();
   setTimeout(()=>URL.revokeObjectURL(u),3000)
 }
 $('saveFile').onclick=()=>{
   const json=JSON.stringify(MODEL).replaceAll('<','\\u003c');
   let page=originalPage.replace(/<html lang="[^"]*"/,'<html lang="'+document.documentElement.lang+'"').replace(/const MODEL=.*?;\n/,()=> 'const MODEL='+json+';\n');
   save(page,'Portrait-Edit.html','text/html;charset=utf-8')
 };
 $('saveModel').onclick=()=>save(JSON.stringify(MODEL),'portrait.json','application/json')
 actor.localize=()=>{
   for(const [i,o] of Array.from(menu.options).entries())o.text=tr(moods[i][0]);
   $('edit').textContent=tr(editing?'연기로 돌아가기':'파츠 편집');historyUI();refresh();
   actor.translateDesk?.();actor.translateShelf?.()
 };
 if(actor.ink){inkDesk(refresh);initDrawer(refresh,paint)}
 else {$('parts').hidden=false;$('picked').classList.add('classic')}
}
