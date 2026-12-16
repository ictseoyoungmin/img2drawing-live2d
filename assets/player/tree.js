// The compositor remains in paint order. Cards resolve to stable stack indices.
function initDrawer(refresh,paint){
 const parts=MODEL.parts,sel=$('parts'),drawer=$('drawer'),search=$('filter'),list=$('leaves'),view=$('view');
 const current=()=>parts[+sel.value],number=i=>String(i+1).padStart(2,'0');
 const editing=()=>document.body.classList.contains('editing');
 const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
 const eye=svg('M2 12Q12 -2 22 12Q12 26 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0');
 const shut=svg('M3 3L21 21M2 12Q5 8 7 8M10 5Q17 4 22 12L19 15M14 19Q7 20 2 12');
 const lock=svg('M6 10H18V21H6ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17');
 const unlock=svg('M6 10H18V21H6ZM8 10V7A4 4 0 0 1 16 7');
 function lockButton(rows,label){
   const all=rows.every(a=>a.locked);
   const b=btn('layerLock',label+' · '+tr(all?'잠금 해제':'잠금'),()=>actor.lockRows(rows,!all));
   b.innerHTML=all?lock:unlock;press(b,all);return b
 }
 const node=(kind,cls,txt)=>{let e=document.createElement(kind);e.className=cls;if(txt!=null)e.textContent=txt;return e};
 const btn=(cls,label,fn)=>{let e=node('button',cls);e.title=label;e.setAttribute('aria-label',label);e.onclick=fn;return e};
 const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[·\s_-]+/g,'');
 const aliases={lash:'속눈썹',iris:'홍채 눈동자',pupil:'동공 눈동자',sclera:'흰자',brow:'눈썹',catchlight:'반사광',ear:'귀',lip:'입술',head:'두상 얼굴',nose:'코',clasp:'매듭',pin:'핀',glint:'반사광',auricle:'귀',bridge:'콧대 코',buckle:'버클',cravat:'리본',pony:'묶음 머리',bang:'앞머리',lock:'옆머리',collar:'깃',belt:'벨트',ribbon:'리본',veil:'베일',blush:'홍조',sleeve:'소매',strap:'끈',tear:'눈물',tongue:'혀',teeth:'치아',beauty:'점',lacrimal:'눈물샘'};
 let tree,top,sub,detail=null,previous='',lastHit=null,shown=[],anchor=null;
 const small=matchMedia('(max-width:1050px)'),thumbs=new Map();
 function open(on){
   drawer.hidden=!on;document.body.classList.toggle('drawingTree',on);
   $('showTree').setAttribute('aria-expanded',String(on));
   if(!on)$('moveBox').hidden=true;
   if(editing())requestAnimationFrame(()=>{paintPose();if(on)reveal()})
 }
 function reveal(){
   let b=list.querySelector('[aria-current=true]');if(b)b.scrollIntoView({block:'nearest'})
 }
 function box(layers){
   let x=Infinity,y=x,r=-x,b=-x;
   for(const i of layers)for(let m of actor.groups[i].marks){
     const points=m.points;
     for(let j=0;j<points.length;j+=2){
       x=Math.min(x,points[j]);y=Math.min(y,points[j+1]);r=Math.max(r,points[j]);b=Math.max(b,points[j+1])
     }
   }
   return [x,y,r-x,b-y]
 }
 function thumbnail(items,name){
   const key=items.join(',');const c=canvas(104,88);
   if(thumbs.has(key)){c.getContext('2d').drawImage(thumbs.get(key),0,0);return c}
   const ctx=c.getContext('2d'),[x,y,w,h]=box(items);
   const ratio=Math.min(94/(w||1),78/(h||1));
   ctx.translate(52,44);ctx.scale(ratio,ratio);ctx.translate(-x-w/2,-y-h/2);
   for(const i of items)for(const m of actor.groups[i].marks){
     const p=actor.paths.get(m.id);ctx.save();
     if(m.clip&&items.length>1)ctx.clip(actor.paths.get(m.clip));
     ctx.globalAlpha=items.length===1?Math.max(.65,m.opacity):m.opacity;
     if(m.fill){ctx.save();ctx.fillStyle=brush(ctx,m.fill);ctx.fill(brushPath(p,m.fill));ctx.restore()}
     if(m.line){ctx.lineWidth=Math.max(m.w,.9/ratio);ctx.strokeStyle=Array.isArray(m.line)?m.line[5]:m.line;ctx.stroke(p)}
     ctx.restore()
   }
   thumbs.set(key,c);return c
 }
 function cardIcon(name,ids){
   const subset=ids.filter(i=>{
     const a=parts[i];
     if(name==='얼굴')return ['face','eye','nose','lip','ear'].includes(a.owner);
     if(name==='장식')return a.owner==='bow'||a.name.toLowerCase().includes('pin')&&ids.every(j=>parts[j].owner!=='bow');
     if(name==='의상')return /blouse|strap|collar|ribbon|placket/i.test(a.name);
     if(name==='신체')return a.owner==='neck'||a.owner==='shade';
     return true
   });
   return thumbnail((subset.length?subset:ids).sort((a,b)=>a-b),name)
 }
 function select(i,fromList=false){
   if(!parts[i])return;
   if(!fromList)search.value='';
   sel.value=i;[top,sub]=parts[i].folder;
   if(detail!=null)setDetail(i);
   sel.dispatchEvent(new Event('change'));reveal();
   if(fromList&&!drawer.hidden&&small.matches&&innerWidth>760)open(false);else if(fromList&&document.activeElement!==search)list.querySelector('[aria-current=true]')?.focus({preventScroll:true})
 }
 function setDetail(i){
   detail=i;anchor=null;
   $('fitPart').textContent=tr(i==null?'파츠 확대':'전체 보기');press('targetPart',i!=null)
 }
 actor.cancelDetail=()=>setDetail(null);
 actor.detailView=(w,h)=>{
   if(detail==null||!editing())return null;
   const aspect=Math.min(w/h,view.clientWidth/view.clientHeight);
   if(!anchor||anchor[3]!==aspect){
     const [x,y,u,v]=box([detail]);anchor=[x+u/2,y+v/2,Math.min(H*1.035,Math.max(216*HS,v*1.7,u*1.65/aspect)),aspect]
   }
   const vh=anchor[2],vw=w/h*vh;
   const [x,y,u,v]=box([detail]),cx=$('handles').checked?anchor[0]:x+u/2,cy=$('handles').checked?anchor[1]:y+v/2;
   return [cx-vw*.5,cy-vh*.5,vw,vh]
 };
 function focus(){
   setDetail(detail==null?+sel.value:null);zoom=zoomTo=0;press('zoom',false);paintPose()
 }
 $('fitPart').onclick=$('targetPart').onclick=focus;
 function iconButton(label,on,fn){
   const b=btn('see',label,fn);b.innerHTML=on?eye:shut;press(b,on);return b
 }
 function visibility(path,rows,label){
   const on=rows.some(i=>!(parts[i].folderMute&path.length));
   return iconButton(tr(label)+' '+tr(on?'그룹 숨기기':'그룹 표시'),on,()=>{actor.record(rows.map(i=>parts[i]));setFolder(parts,path,!on);paint(rows.map(i=>parts[i]))})
 }
 function searchIds(){
   const terms=search.value.trim().split(/\s+/).map(norm);
   return parts.flatMap((a,i)=>{
     const str=norm(a.name+' '+a.folder.join(' ')+' '+a.folder.map(tr).join(' ')+' '+Object.keys(aliases).filter(k=>a.name.toLowerCase().split(/[^a-z]+/).some(t=>t.startsWith(k))).map(k=>aliases[k]).join(' '));
     return terms.every(t=>/^#?\d+$/.test(t)?Number(t.replace('#',''))===i+1:str.includes(t))?[i]:[]
   })
 }
 function redraw(scroll=false){
   if(!editing()||!actor.groups)return;
   const old=list.scrollTop,idx=+sel.value,a=parts[idx],q=search.value.trim();
   tree=folderTree(parts);
   const group=tree.find(g=>g.name===top)||tree[0],child=group.children.find(c=>c.name===sub)||group.children[0];
   top=group.name;sub=child.name;
   const label=number(idx)+'  '+a.name;
   $('total').textContent=parts.length;$('partName').textContent=label;$('crumb').textContent=a.folder.map(tr).join('  /  ');
   $('pickName').textContent=label+((a.hidden||a.suppressed)?' · '+tr('숨김'):'');
   $('piles').hidden=!!q;$('piles').replaceChildren();
   if(!q)for(let g of tree){
     const ids=g.children.flatMap(c=>c.layers.map(l=>l.index));
     const b=btn('pile',tr(g.name),()=>{
       top=g.name;
       sub=a.folder[0]===top?a.folder[1]:g.children[0].name;redraw();list.scrollTop=0
     });
     b.append(cardIcon(g.name,ids),node('span','',tr(g.name)),node('small','',ids.length));
     press(b,g===group);$('piles').append(b)
   }
   shown=q?searchIds():child.layers.map(l=>l.index);
   const title=$('shelfTitle'),sections=$('sections');title.replaceChildren();sections.replaceChildren();sections.hidden=!!q;
   title.append(node('strong','',q?tr('검색 결과')+'  '+shown.length:tr(top)));
   if(!q){
     const all=group.children.flatMap(c=>c.layers.map(l=>l.index));
     title.append(lockButton(all.map(i=>parts[i]),tr(top)),visibility([top],all,top));
     for(let k of group.children){
       const tab=btn('child',tr(k.name),()=>{sub=k.name;redraw();list.scrollTop=0});
       tab.textContent=tr(k.name);press(tab,sub===k.name);
       if(k.name===sub){
         const pair=node('span','subPair');pair.append(tab,visibility([top,sub],shown,sub));sections.append(pair)
       }else sections.append(tab)
     }

   }
   list.replaceChildren();
   for(const i of shown){
     const item=parts[i],entry=node('div','leaf'+(item.hidden||item.suppressed?' off':''));
     let pick=btn('choose',number(i)+' '+item.name,()=>select(i,true));
     pick.onfocus=()=>{lastHit=null};pick.setAttribute('aria-current',String(i===idx));pick.dataset.index=i;
     let text=node('span','leafText',item.name);
     if(q)text.append(node('small','',item.folder.map(tr).join('  /  ')));
     pick.append(node('small','serial',number(i)),thumbnail([i]),text);
     const vis=iconButton(item.name+' '+tr('표시 전환'),!item.hidden&&!item.suppressed,()=>{
       actor.record([item]);if(item.suppressed){item.folderMute=0;item.suppressed=item.hidden=false}else item.hidden=!item.hidden;
       if(i===idx)$('showPart').checked=!item.hidden;paint([item])
     });
     entry.append(pick,lockButton([item],item.name),vis);list.append(entry)
   }
   if(!shown.length)list.append(node('p','empty',tr('일치하는 레이어가 없습니다.')));
   list.scrollTop=old;
   if(scroll)reveal();
 }
 actor.translateShelf=()=>{$('moveBox').hidden=true;$('fitPart').textContent=tr(detail==null?'파츠 확대':'전체 보기');redraw()};
 actor.resetShelf=()=>{search.value='';[top,sub]=current().folder;$('moveBox').hidden=true;thumbs.clear()};
 actor.refreshThumb=()=>{thumbs.clear();redraw()};
 actor.syncDrawer=changed=>{
   if(changed)thumbs.clear();
   if(!current())return;
   $('showPart').checked=!current().hidden&&!current().suppressed;
   if(previous!==sel.value)$('moveBox').hidden=true;
   if(previous!==sel.value){[top,sub]=current().folder;previous=sel.value;if(detail!=null)setDetail(+sel.value)}
   redraw()
 };
 $('showTree').onclick=()=>open(drawer.hidden);
 $('fold').onclick=()=>open(false);
 $('undoPart').addEventListener('click',()=>{[top,sub]=current().folder;search.value='';redraw(true)});
 $('crumb').onclick=()=>{search.value='';[top,sub]=current().folder;redraw();open(true)};
 // Match translated choices to their original path without renaming user folders.
 function folderKey(groups,text){
   if(!groups)return text;
   const found=groups.find(g=>g.name===text)||groups.find(g=>tr(g.name)===text);
   return found?.name??text
 }
 function childOptions(){
   const key=folderKey(tree,$('moveTop').value.trim());
   return tree.find(g=>g.name===key)?.children
 }
 $('movePart').onclick=()=>{
   $('crumb').click();const [x,y]=current().folder.map(tr);
   $('movingName').textContent=$('partName').textContent;$('moveBox').hidden=false;$('moveTop').value=x;$('moveChild').value=y;
   $('topChoices').replaceChildren(...tree.map(g=>new Option(tr(g.name),tr(g.name))));
   $('moveTop').oninput=()=>$('subChoices').replaceChildren(...(childOptions()||[]).map(g=>new Option(tr(g.name),tr(g.name))));
   $('moveTop').oninput();$('moveTop').focus()
 };
 $('cancelMove').onclick=()=>$('moveBox').hidden=true;
 $('moveNow').onclick=()=>{
   if(current().locked)return;
   const path=[folderKey(tree,$('moveTop').value.trim()),folderKey(childOptions()||tree.flatMap(g=>g.children),$('moveChild').value.trim())];
   if(path.some(k=>!k||Array.from(k).length>40||/[\x00-\x1f]/.test(k))){toast('그룹 이름을 각각 1~40자로 입력하세요.');return}
   const other=parts.filter(a=>a!==current()&&a.folder[0]===path[0]);
   const muted=(other.length&&other.every(a=>a.folderMute&1)?1:0)|(other.some(a=>a.folder[1]===path[1]&&(a.folderMute&2))?2:0);
   actor.record();current().folder=path;current().folderMute=muted;current().suppressed=!!muted;$('moveBox').hidden=true;thumbs.clear();
   select(+sel.value);toast('그룹을 변경했습니다. 저장하면 유지됩니다.')
 };
 search.oninput=()=>{redraw();list.scrollTop=0};
 search.onkeydown=e=>{if(e.key==='Enter'&&shown.length)select(shown[0],true)};
 drawer.onkeydown=e=>{
   if(e.key==='Escape'){e.stopPropagation();if(!$('moveBox').hidden)$('cancelMove').click();else if(search.value){search.value='';redraw(true)}else open(false)}
   if(!e.target.closest('.choose'))return;
   if(['ArrowUp','ArrowDown'].includes(e.key)){
     e.preventDefault();let i=shown.indexOf(+e.target.dataset.index)+(e.key==='ArrowUp'?-1:1);
     i=clamp(i,0,shown.length-1);select(shown[i],true);list.querySelector('[aria-current=true]')?.focus()
   }
 };
 $('hi').onchange=()=>paintPose();
 $('edit').addEventListener('click',()=>{
   const on=editing();setDetail(null);search.value='';lastHit=null;thumbs.clear();
   if(on){[top,sub]=current().folder;previous=sel.value;redraw()}
   open(on&&!small.matches);
   if(on)paintPose()
 });
 small.onchange=()=>{if(editing())open(!small.matches)};
 // Hit-test the current projected paths and their actual masks. Repeat a click to cycle overlapping layers.
 view.addEventListener('click',e=>{
   if(!editing()||$('handles').checked||e.target.closest('button,#tools,#bar,#pickBar'))return;
   const b=actor.stage.getBoundingClientRect(),[x,y,w,h]=actor.view,px=x+(e.clientX-b.left)*w/b.width,py=y+(e.clientY-b.top)*h/b.height;
   const ctx=actor.ctx,ids=[];ctx.save();ctx.resetTransform();
   for(let i=parts.length-1;i>=0;i--){
     const a=actor.groups[i];if(a.hidden||a.suppressed||!a.amount)continue;
     if(a.marks.some(m=>{
        if(!m.opacity||m.clip&&!ctx.isPointInPath(actor.paths.get(m.clip),px,py))return false;
        ctx.lineWidth=Math.max(m.w,4*w/b.width);
        const path=actor.paths.get(m.id);return m.fill&&ctx.isPointInPath(path,px,py)||m.line&&ctx.isPointInStroke(path,px,py)
     }))ids.push(i)
   }
   ctx.restore();if(!ids.length)return;
   const repeat=lastHit&&Math.hypot(px-lastHit.x,py-lastHit.y)<4*w/b.width;
   const i=repeat?(ids.indexOf(+sel.value)+1)%ids.length:0;
   lastHit={x:px,y:py};select(ids[i]);if(small.matches)open(false)
 });
 const oldOverlay=actor.overlay,over=$('focusInk'),ctx=over.getContext('2d');
 actor.overlay=()=>{
   oldOverlay?.();if(!editing())return;
   const a=actor.groups[+sel.value],stage=actor.stage;
   over.width=stage.width;over.height=stage.height;

   if(!$('hi').checked||!a)return;
   const [x,y,w,h]=actor.view,r=w/Math.max(1,stage.getBoundingClientRect().width);
   const ghost=a.hidden||a.suppressed||!a.amount||a.marks.every(m=>!m.opacity);
   ctx.setTransform(stage.width/w,0,0,stage.height/h,-x*stage.width/w,-y*stage.height/h);
   ctx.lineCap=ctx.lineJoin='round';
   const ink=ghost?'#ad5a2a':'#007983';
   if(ghost)ctx.setLineDash([4*r,3*r]);
   for(const m of a.marks){
     if(!ghost&&!m.opacity)continue;
     ctx.save();
     if(m.clip&&!ghost)ctx.clip(actor.paths.get(m.clip));
     const path=actor.paths.get(m.id);
     if(m.fill){ctx.fillStyle=ghost?'#ffb36f20':'#36ece933';ctx.fill(path)}
     if(m.line&&!m.fill){
       ctx.lineWidth=Math.max(m.w+2*r,3*r);ctx.strokeStyle='#86f4e39e';ctx.stroke(path)
     }
     ctx.lineWidth=r*1.4;ctx.strokeStyle=ink+'e6';ctx.stroke(path);ctx.restore()
   }
   const [l,t,u,v]=box([+sel.value]),pad=6*r,len=7*r;
   ctx.setLineDash([]);ctx.beginPath();
   for(let s of [-1,1])for(let d of [-1,1]){
     const X=l+(s>0?u:0)+s*pad,Y=t+(d>0?v:0)+d*pad;
     ctx.moveTo(X-s*len,Y);ctx.lineTo(X,Y);ctx.lineTo(X,Y-d*len)
   }
   ctx.strokeStyle='#fffef7ed';ctx.lineWidth=4*r;ctx.stroke();ctx.strokeStyle=ink;ctx.lineWidth=2*r;ctx.stroke();
 };
}
