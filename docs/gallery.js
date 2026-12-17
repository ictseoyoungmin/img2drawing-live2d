'use strict';
const $=id=>document.getElementById(id);
const words={
  en:{
    label:'Live portrait',films:'Films',source:'Source and setup guide',terms:'Characters · Noncommercial only',
    studio:'Open studio',save:'Save HTML',auto:'Acting',orbit:'Turn',faces:'Expressions',
    next:'한국어',choose:'Choose a portrait',pause:'Pause',play:'Play',
    enlarge:'Open full view',close:'Close',reels:'Motion studies',
    Yura:'Watch Yura’s side ponytail follow each turn. Move the pointer to catch her eye.',
    Rin:'Follow the fine strands over Rin’s eyes as she turns. Tap her portrait for a wink.',
    Solene:'Look for the pumpkin earrings beneath Solene’s brim. Tap her portrait for a wink.',
    saved:'Save the editable player for offline use',
    fallback:'Open the studio to try expressions, change the pose and edit the drawing.',
    acting:['Acting','See the eyes lead a change in expression and the head follow.'],
    turn:['Head turn','A fixed camera shows the changing silhouette from both sides.'],
    replay:['Drawing replay','Follow the original layers and strokes, two actions per frame.']
  },
  ko:{
    label:'라이브 초상화',films:'영상',source:'소스 코드와 설치 안내',terms:'예제 캐릭터 상업 이용 금지',
    studio:'스튜디오 열기',save:'HTML 저장',auto:'연기',orbit:'회전',faces:'표정',
    next:'English',choose:'캐릭터 선택',pause:'일시 정지',play:'재생',
    enlarge:'전체 화면으로 열기',close:'닫기',reels:'움직임과 작화',
    Yura:'유라가 고개를 돌릴 때 묶은 머리가 뒤따라 움직입니다. 포인터를 움직여 눈을 맞춰 보세요.',
    Rin:'린이 고개를 돌릴 때 눈가의 잔머리를 살펴보세요. 초상화를 톡 누르면 윙크합니다.',
    Solene:'솔렌의 모자 아래에서 흔들리는 호박 귀걸이를 찾아보세요. 초상화를 톡 누르면 윙크합니다.',
    saved:'오프라인 편집이 가능한 HTML 파일 저장',
    fallback:'스튜디오를 열어 표정과 자세를 바꾸고 각 파츠의 그림을 편집해 보세요.',
    acting:['표정 연기','시선이 먼저 움직이고 얼굴과 고개가 뒤따르는 모습을 보세요.'],
    turn:['고개 회전','고정된 카메라에서 좌우로 회전할 때의 윤곽을 비교해 보세요.'],
    replay:['작화 과정','레이어 생성부터 마지막 획까지 두 액션씩 재생합니다.']
  }
};
const root=document.documentElement;
const url=new URL(location.href);
const portraits=Array.from(document.querySelectorAll('#switcher button'));
const names=portraits.map(b=>b.dataset.name);
const modes=Array.from(document.querySelectorAll('[data-mode]'));
const reels=['acting','turn','replay'],modal=document.querySelector('dialog'),video=document.querySelector('video');
let lang=url.searchParams.get('lang')==='ko'?'ko':'en';
let name=names.includes(url.searchParams.get('portrait'))?url.searchParams.get('portrait'):names[0];
let mode='auto',current=null,failed=false,visible=true,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
function remember(){
  url.searchParams.set('portrait',name);
  url.searchParams.set('lang',lang);
  try{history.replaceState(null,'',url.pathname+url.search+location.hash)}catch{}
}
function playback(){
  if(current)current.contentWindow.Portrait.play(!paused && visible && !document.hidden && !modal.open);
  $('toggle').querySelector('use').setAttribute('href',paused?'#play':'#pause');
  $('toggle').setAttribute('aria-label',words[lang][paused?'play':'pause']);
}
function changeMode(key){
  mode=key;
  modes.forEach(m=>m.setAttribute('aria-pressed',String(mode===m.dataset.mode)));
  if(current)current.contentDocument.getElementById(mode)?.click();
  playback();
}
function caption(){
  $('caption').textContent=words[lang][failed?'fallback':name];
}
function show(){
  const path='players/'+name+'.html',page=path+'?lang='+lang;
  const w=words[lang];
  document.title=name+' · Spatial Ink · img2drawing';
  root.lang=lang;root.dataset.portrait=name;
  for(const el of document.querySelectorAll('[data-text]'))el.textContent=w[el.dataset.text];
  $('lang').textContent=w.next;$('lang').lang=lang==='ko'?'en':'ko';
  $('person').textContent=name;$('selection').textContent=name;
  $('serial').textContent='0'+(names.indexOf(name)+1)+' / 0'+names.length;
  $('switcher').setAttribute('aria-label',w.choose);
  $('enlarge').setAttribute('aria-label',w.enlarge);
  $('close').setAttribute('aria-label',w.close);
  portraits.forEach(b=>b.setAttribute('aria-pressed',String(name===b.dataset.name)));
  $('studio').href=page;$('save').href=path;$('save').title=w.saved;
  $('enlarge').href=page+'#clean';
  const stage=$('stage'),poster=$('poster');
  stage.style.removeProperty('height');
  poster.onload=()=>{
    // Keep the wide hat in frame when a full-height figure is supplied.
    if(name==='Solene'){
      const scale=Math.min(1.46,Math.max(1.02,1.08*poster.naturalHeight/poster.naturalWidth));
      stage.style.height=scale*100+'%';
    }
  };
  poster.src='media/'+name+'.png';poster.alt=name;
  const films=document.querySelector('.films');films.replaceChildren();
  for(const key of reels){
    const node=$('film').content.cloneNode(true),a=node.querySelector('.movie');
    const stem='media/'+name+'-'+key;
    a.href=stem+'.mp4';a.querySelector('img').src=stem+'.jpg';
    a.querySelector('h3').textContent=w[key][0];
    node.querySelector('p').textContent=w[key][1];
    const mp4=node.querySelector('.mp4');mp4.href=a.href;
    mp4.setAttribute('aria-label',name+' · '+w[key][0]+' MP4');
    a.onclick=e=>{
      if(!modal.showModal||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      $('movie-title').textContent=name+' · '+w[key][0];
      video.src=a.href;video.poster=stem+'.jpg';
      modal.showModal();playback();video.play().catch(()=>{});
    };
    films.append(node);
  }
  current=null;$('controls').hidden=true;$('stage').classList.remove('ready');
  failed=location.protocol==='file:';caption();
  $('live').replaceChildren();
  if(failed)return;
  const frame=document.createElement('iframe');frame.title=name+' · '+w.label;
  frame.src=page+'#alpha';
  frame.addEventListener('load',()=>{
    if(!frame.isConnected)return;
    try{
      if(!frame.contentWindow.Portrait)throw new Error('No player');
      current=frame;
      // The framed player is the same file the visitor can download.
      const doc=frame.contentDocument,view=doc.getElementById('view');
      view.ondblclick=null;
      view.style.touchAction='pan-y';
      view.addEventListener('pointerup',()=>{if(paused)playback()});
      frame.contentWindow.addEventListener('keydown',e=>{
        if(e.key===' '){
          e.preventDefault();e.stopImmediatePropagation();$('toggle').click();
        }
        if(['Escape','h','a','w','1','2','3','4','5','6','7','8','9','0','-','='].includes(e.key.toLowerCase()))e.stopImmediatePropagation();
      },true);
      changeMode(mode);
      $('controls').hidden=false;$('stage').classList.add('ready');
    }catch{
      current=null;failed=true;frame.remove();caption();
    }
  });
  $('live').append(frame);
}
$('lang').onclick=()=>{lang=lang==='en'?'ko':'en';remember();show()};
for(const b of portraits)b.onclick=()=>{if(name!==b.dataset.name){name=b.dataset.name;remember();show()}};
for(const b of modes)b.onclick=()=>{paused=false;changeMode(b.dataset.mode)};
$('toggle').onclick=()=>{paused=!paused;playback()};
$('close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
modal.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();playback()});
document.addEventListener('visibilitychange',playback);
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;playback()}).observe($('stage'));
show();
