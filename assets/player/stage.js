const $=id=>document.getElementById(id);
const moods=[
 ['기본','M3 7q5 -4 11 0M22 7q5 -4 11 0M9 7v3M27 7v3M15 14q3 2 6 0',{smile:.04}],
 ['미소','M3 9q5 -7 11 0M22 9q5 -7 11 0M14 13q4 5 8 0',{smile:.76,brow:.17,blush:.22,roll:.22,open:.19}],
 ['웃음','M3 9q5 -8 11 0M22 9q5 -8 11 0M13 12h10q-5 11 -10 0',{smile:.99,brow:.31,blush:.52,roll:-.33,open:.57,blinkL:1,blinkR:1}],
 ['놀람','M6 2l6 -1M24 1l6 1M9 6q-3 0 -3 3t3 3 3 -3 -3 -3M27 6q-3 0 -3 3t3 3 3 -3 -3 -3M18 13q-2.5 0 -2.5 2.5t2.5 2.5 2.5 -2.5 -2.5 -2.5',{smile:-.1,brow:.93,wide:1,open:.53,round:.89,pitch:-.37}],
 ['수줍음','M3 6q5 5 11 0M22 6q5 5 11 0M5 12l-2 3M9 12l-2 3M29 12l-2 3M33 12l-2 3M16 15q2 1 4 0',{smile:.26,brow:.32,blush:.97,worry:.76,roll:.36,pitch:.31,gazeY:.34,blinkL:.21,blinkR:.21}],
 ['토라짐','M3 3l10 4M23 7l10 -4M5 9h8M23 9h8M10 9v2M26 9v2M15 16q3 -3 6 0',{smile:-.94,brow:-.88,blush:.27,roll:-.31,pitch:.23,gazeX:-.32}],
 ['윙크','M3 10l10 -3 -9 -3M22 7q5 -4 11 0M27 7v3M13 14q5 6 10 -1',{smile:.87,open:.14,blinkL:1,blush:.48,roll:.5,brow:.23,asym:.4,gazeX:-.15}],
 ['졸림','M3 8q5 4 11 0M22 8q5 4 11 0M16 15a2 2 0 1 1 4 0a2 2 0 1 1 -4 0',{smile:-.08,blinkL:.71,blinkR:.66,brow:-.1,roll:-.52,pitch:.53,gazeY:.44,open:.2,round:.92}],
 ['걱정','M3 6l10 -4M23 2l10 4M4 10q4 -2 9 -2M23 8q4 0 9 2M9 10v2M27 10v2M14 17q4 -5 8 0',{smile:-.82,brow:.52,worry:1,asym:-.3,open:.1,round:.56,roll:.27,gazeX:.38,gazeY:.41,pitch:.13}],
 ['화남','M3 2l10 5M23 7l10 -5M4 8l9 2M23 10l9 -2M9 10v2M27 10v2M14 17q4 -5 8 0',{smile:-1,brow:-1,worry:-.78,blinkL:.13,blinkR:.16,blush:.49,open:.14,pitch:.42,gazeY:-.53,yaw:.18}],
 ['울먹임','M3 5l10 -3M23 2l10 3M4 9q4 -3 9 0M23 9q4 -3 9 0M6 12l-1 3M30 12l1 3M14 17q4 -5 8 0',{smile:-.91,brow:.68,worry:1,wide:.48,tear:1,blush:.75,open:.23,round:.59,pitch:-.12,gazeY:-.24}],
 ['의심','M3 3l10 2M23 4q6 -5 10 0M4 9h9M23 9q4 -3 9 -1M7 9v2M26 8v3M15 16l7 -1',{smile:-.39,brow:-.2,asym:1,blinkL:.54,blinkR:.06,gazeX:-.69,yaw:.31,pitch:-.2,roll:-.45}]
];
const moodKeys="1234567890-=";
// Localize the controls, never the saved layer hierarchy or author-supplied IDs.
const english={
 '레이어 서랍':'Layer drawer','레이어':'Layers','레이어 서랍 닫기':'Close layers','서랍 닫기':'Close drawer','레이어 검색':'Find layers','이름, 번호, 그룹 검색':'Search names, numbers or folders','그룹 카드':'Groups','상위 그룹':'Group','하위 그룹':'Folder','취소':'Cancel','이동':'Move',
 '캐릭터 무대':'Stage','표정과 시선을 움직이는 캐릭터':'Animated portrait','선택 파츠 확대·복귀':'Toggle focus on selected layer','얼굴 확대':'Face crop','투명 PNG 저장':'Export transparent PNG','전체 화면':'Full screen','재생 또는 정지':'Play or pause','일시 정지':'Pause','재생':'Play','시연 위치':'Playhead','처음부터 재생':'Restart','무대 준비 중…':'Preparing the stage…',
 '파츠 편집':'Edit layers','연기로 돌아가기':'Back to stage','회전 검사':'Turn','자동 연기':'Acting','표정 순회':'Expressions','직접 조작':'Manual','표정':'Expressions',
 '음성에 맞춰 말하기':'Lip sync','음성 파일':'Open audio','음성은 이 기기에서만 처리됩니다.':'Audio is processed on this device.',
 '음성 재생을 마쳤습니다.':'Playback finished.','중지':'Stop audio','음성 파일에 맞춰 입이 움직입니다.':'Following the audio level.','이 음성 파일을 재생할 수 없습니다.':'Could not play this audio file.',
 '배경':'Backdrop','봄빛':'Blossom','저녁':'Dusk','크로마키':'Chroma green','투명 격자':'Transparency grid','재생 해상도':'Playback resolution','자동':'Auto','원본':'Full',
 '다른 그룹으로 이동':'Move to another group','그룹 이동':'Move','잠금':'Lock','잠금 해제':'Unlock','표시':'Show','선택 강조':'Highlight','파츠 확대':'Focus','불투명도':'Opacity','파츠 선택':'Select layer','실행 취소':'Undo','다시 실행':'Redo',
 '각도별 키폼':'Key views','크게 보기':'Compare','표정 미리보기':'Preview expression','고개 회전':'Head turn','좌우 회전':'Yaw','위아래':'Pitch','기울기':'Roll','좌우 시선':'Gaze X','상하 시선':'Gaze Y',
 '곡선 작화':'Curves','작화 각도':'Drawing angle','자유 회전':'Free rotation','편집할 곡선':'Select path','제어점 편집':'Edit points','구조선 보기':'Show guides',
 '각도를 고른 뒤 점을 드래그하세요. 정면 수정은 모든 키에 반영됩니다.':'Choose a view and drag a point. Front edits apply to every key.',
 '선택점 깊이':'Point depth','깊이와 부착':'Depth & attachment','가닥 물리':'Dynamics','회전 테스트':'Test swing','관성':'Inertia',
 '현재 포즈를 정지 작화로 저장':'Export static pose','선과 색면':'Paint & strokes','이 파츠 초기화':'Reset layer','앞머리 숨기기':'Hide bangs','앞머리 복원':'Restore bangs','JSON 저장':'Save JSON','HTML 저장':'Save HTML','편집한 모델을 로컬 파일로 보관합니다.':'Download a local copy to keep your edits.',
 '전체 보기':'Full view','닫기':'Close','각도를 선택하면 해당 키폼으로 이동합니다.':'Choose a view to edit it on the stage.',
 '기본':'Neutral','미소':'Smile','웃음':'Laugh','놀람':'Surprise','수줍음':'Shy','토라짐':'Pout','윙크':'Wink','졸림':'Sleepy','걱정':'Worried','화남':'Angry','울먹임':'Tearful','의심':'Doubt',
 '선':'stroke','면':'fill','정면 원화':'Front drawing','좌우':'Yaw','상하':'Pitch','파츠 깊이':'Layer depth','가닥 깊이':'Hair depth','회전 반경':'Radius','자유 투영':'Projection','핀 각도':'Pin angle','부착 위치':'On curve','부착 X':'Anchor X','부착 Y':'Anchor Y','가까운 쪽':'Near','먼 쪽':'Far','폭 압축':'Taper','부착 강도':'Hold','뿌리 X':'Root X','뿌리 Y':'Root Y','빗겨가기':'Slide','진동수':'Frequency','감쇠':'Damping','진폭':'Gain','리본형':'Ribbon','굵은 다발':'Bundle','가닥 유형':'Strand type','상대 질량':'Rel. mass',
 '그룹 숨기기':'hide group','그룹 표시':'show group','표시 전환':'toggle visibility','숨김':'hidden','검색 결과':'Results','일치하는 레이어가 없습니다.':'No matching layers.',
 '얼굴':'Face','머리카락':'Hair','장식':'Accents','의상':'Outfit','신체':'Body','왼쪽 눈':'Left eye','오른쪽 눈':'Right eye','입':'Mouth','귀':'Ears','피부·코':'Skin & nose','뒷머리':'Back','정수리':'Crown','앞머리':'Bangs','옆머리':'Sides','잔머리':'Fine','묶음 머리':'Ponytail','헤어핀':'Pins','머리끈·리본':'Ribbons','목':'Neck','벨트·장구':'Belts & fittings','하네스':'Harness','금속 장식':'Hardware','다리':'Legs','팔':'Arms','하의':'Bottoms','손과 소매':'Hand & sleeve','벨 소매':'Bell sleeve','손과 팔':'Hand & arm','왼팔':'Left arm','마녀의 모자':'Witch hat','리본':'Bow','블라우스':'Blouse','망토':'Cape','귀걸이':'Earrings','보디스':'Bodice','소매':'Sleeves','초커':'Choker','주얼리':'Jewelry','피부':'Skin','모자':'Hat','모자 장식':'Hat trim','얼굴 장식':'Face accents','손':'Hand','마녀 모자':'Witch hat','참 장식':'Charm',
 '투명 PNG를 저장했습니다.':'Transparent PNG saved.','Esc를 누르거나 두 번 눌러 돌아가기':'Press Esc or double-click to return',
 '연결된 윤곽입니다. 원본 곡선을 선택하세요.':'Linked contour. Edit its source path.',
 '그룹 이름을 각각 1~40자로 입력하세요.':'Use 1 to 40 characters for each name.',
 '그룹을 변경했습니다. 저장하면 유지됩니다.':'Moved. Save to keep the change.',
 '열지 못했습니다. 최신 Chrome에서 다시 열어 주세요.':'Unable to open. Please try a current browser.'
};
let useEnglish=(new URLSearchParams(location.search).get('lang')||document.documentElement.lang)==='en';
function tr(s){return useEnglish&&Object.hasOwn(english,s)?english[s]:s}
const localNodes=[];
for(const e of document.querySelectorAll('main,main *')){
 for(const node of e.childNodes){
   if(node.nodeType!==Node.TEXT_NODE)continue;
   const text=node.data,k=text.trim();
   if(Object.hasOwn(english,k))localNodes.push(()=>node.data=text.replace(k,tr(k)))
 }
 for(const name of ['aria-label','placeholder','title']){
   const value=e.getAttribute(name);
   if(value&&Object.hasOwn(english,value))localNodes.push(()=>e.setAttribute(name,tr(value)))
 }
}
function stageHint(){
 const hint=document.querySelector('#panel header p');
 if(!hint)return;
 const orbiting=auto&&orbit;
 hint.innerHTML=useEnglish?
   (orbiting?'Move the pointer to guide the eyes.<br>Scrub to pause at any angle.':'Move the pointer to guide the gaze.<br>Tap the portrait for a wink.'):
   (orbiting?'포인터로 눈동자만 움직일 수 있습니다.<br>재생 막대를 끌면 원하는 각도에서 멈춥니다.':'포인터를 움직이면 캐릭터가 시선을 따라옵니다.<br>캐릭터를 톡 누르면 윙크해요.')
}
function localize(){
 document.documentElement.lang=useEnglish?'en':'ko';
 for(const apply of localNodes)apply();
 const button=$('language');button.textContent=useEnglish?'한국어':'EN';
 button.setAttribute('aria-label',useEnglish?'한국어':'English');
 for(const [i,b] of Array.from($('faces').children).entries()){
   const label=tr(moods[i][0]);b.lastChild.data=label;b.title=moodKeys[i]+' · '+label
 }
 stageHint();
 $('play').setAttribute('aria-label',tr(playing?'일시 정지':'재생'));
 $('sound').querySelector('span').textContent=tr(voice?'중지':'음성 파일');
 $('status').textContent=tr(voice?'음성 파일에 맞춰 입이 움직입니다.':'음성은 이 기기에서만 처리됩니다.');
 actor?.localize?.()
}
$('language').onclick=()=>{useEnglish=!useEnglish;localize();paintPose()};

function press(id,on){(typeof id==='string'?$(id):id).setAttribute('aria-pressed',String(!!on))}
let toastTimer;
function toast(s){clearTimeout(toastTimer);$('toast').textContent=tr(s);$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,2200)}
let voice=null,ac=null,level=0,token=0;
function stopVoice(msg='음성은 이 기기에서만 처리됩니다.'){
 token++;
 if(voice){

   if(voice.player){voice.player.pause();voice.player.onended=null;URL.revokeObjectURL(voice.url)}
   voice.source.disconnect();voice.analyser.disconnect();voice=null;
 }
 level=0;$('level').style.transform='scaleX(0)';
 for(let id of ['sound']){press(id,false);$(id).querySelector('span').textContent=tr('음성 파일')}
 $('status').textContent=tr(msg)
}
async function listen(file){
 stopVoice();const n=token;
 try{
  ac=ac||new AudioContext();await ac.resume();
  if(n!==token)return;
  let analyser=ac.createAnalyser(),source,player,url;
  analyser.fftSize=2048;analyser.smoothingTimeConstant=.56;
  if(file){
   player=new Audio();url=URL.createObjectURL(file);player.src=url;source=ac.createMediaElementSource(player);
   source.connect(ac.destination);player.onended=()=>{if(n===token)stopVoice('음성 재생을 마쳤습니다.')};
  }
  source.connect(analyser);
  voice={source,analyser,url,player,samples:new Float32Array(analyser.fftSize),freq:new Uint8Array(analyser.frequencyBinCount)};
  if(player)await player.play();if(n!==token)return;
  let id='sound';press(id,true);$(id).querySelector('span').textContent=tr('중지');
  $('status').textContent=tr('음성 파일에 맞춰 입이 움직입니다.');
  play(true)
 }catch(e){if(n===token)stopVoice('이 음성 파일을 재생할 수 없습니다.')}
}
function lipInput(p,dt){
 if(!voice)return;
 const {analyser,samples,freq}=voice;
 analyser.getFloatTimeDomainData(samples);analyser.getByteFrequencyData(freq);
 let rms=0;for(let v of samples)rms+=v*v;rms=Math.sqrt(rms/samples.length);
 const aim=clamp((Math.sqrt(Math.max(0,rms-.006)))*2.77);
 level=mix(level,aim,1-Math.exp(-dt*(aim>level?32:15)));
 function band(a,b){let sum=0,n=0;for(let i=Math.round(a*freq.length*2/ac.sampleRate);i<=b*freq.length*2/ac.sampleRate;i++){sum+=Math.max(0,freq[i]-90)**2;n++}return sum/n}
 const low=band(180,740),hi=band(1350,3450),bright=hi/(hi+low+20);
 p.open=level*.93;p.spread=clamp(bright*2)*level;p.round=clamp(.8-bright*1.7)*level;
 $('level').style.transform='scaleX('+level+')'
}
let orbit=RIG.preview==='orbit',cycle=false,auto=true,playing=true,chosen=0,clock=0,sceneTime=0,shot=null,pose=neutral(),zoom=0,zoomTo=0;
let pointer={x:0,y:0,active:false,ts:-9},wink=-9,actor,spring=pendulums(),ext=null;
function play(on){
 playing=on;$('play').setAttribute('aria-label',tr(on?'일시 정지':'재생'));
 $('play').querySelector('path').setAttribute('d',on?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 4L20 12L6 20Z');
 if(!on&&actor?.ink)paintPose();
 if(voice?.player){if(on)voice.player.play().catch(()=>stopVoice());else voice.player.pause()}
}
function mode(isAuto,n=chosen){
 auto=isAuto;chosen=n;ext=null;press('orbit',auto&&orbit);press('auto',auto&&!cycle&&!orbit);press('showcase',auto&&cycle);press('manual',!auto);
 for(let [i,b] of Array.from($('faces').children).entries())press(b,!auto&&i===chosen);
 $('seek').disabled=!auto;
 stageHint();
 play(true)
}
function look(e){
 let r=$('stage').getBoundingClientRect();
 pointer.x=clamp((e.clientX-r.left-r.width*.5)/(r.width*.49),-1,1);
 pointer.y=clamp((e.clientY-r.top-r.height*.42)/(r.height*.46),-1,1);
 pointer.active=true;pointer.ts=sceneTime
}
function mapFace(b={},head={}){
 const x=k=>clamp(Number(b[k])||0),both=k=>(x(k+'Left')+x(k+'Right'))*.5;
 return {yaw:clamp(head.yaw||0,-1,1),pitch:clamp(head.pitch||0,-1,1),roll:clamp(head.roll||0,-1,1),
  blinkL:x('eyeBlinkRight'),blinkR:x('eyeBlinkLeft'),wide:both('eyeWide'),
  gazeX:clamp((x('eyeLookInRight')+x('eyeLookOutLeft')-x('eyeLookOutRight')-x('eyeLookInLeft'))*.65,-1,1),
  gazeY:both('eyeLookDown')-both('eyeLookUp'),brow:clamp(x('browInnerUp')+both('browOuterUp')-both('browDown'),-1,1),
  worry:x('browInnerUp')*both('mouthFrown'),smile:both('mouthSmile')-both('mouthFrown'),
  open:clamp(x('jawOpen')*1.55)*(1-x('mouthClose')),spread:both('mouthStretch'),round:Math.max(x('mouthFunnel'),x('mouthPucker')),
  blush:0,lean:0,nod:0}
}
function timeline(t){return orbit?turnInspection(t):cycle?expressionPose(t):performancePose(t)}
function seekPose(t){
  const sim=pendulums();let frame;
  for(let j=-30;j<=0;j++)frame=sim(timeline(t+j/30),1/30);
  spring=sim;return frame
}
function sample(dt){
 let f=timeline(clock),t=sceneTime;
 if(!auto){
  let q={...neutral(),...moods[chosen][2]};
  q.time=t;q.flow=f.flow;q.breath=f.breath;
  q.yaw+=Math.sin(.97*t)*.1;q.pitch+=Math.sin(1.8*t)*.081;
  q.roll+=.13*Math.cos(1.08*t);q.nod=.23*Math.sin(1.73*t);
  q.blinkL=Math.max(q.blinkL,pulse(t%3.87,2.55,2.634,2.68,2.84));
  q.blinkR=Math.max(q.blinkR,pulse(t%3.87,2.54,2.63,2.673,2.825));
  f=q
 }
 if(ext){const aim={...f,...ext};for(let k of ['yaw','pitch','roll','lean','nod','gazeX','gazeY'])aim[k]=mix(pose[k],aim[k],1-Math.exp(-dt*(k.startsWith('gaze')?38:18)));return spring(aim,dt)}
 const wt=pointer.active?(auto?1-smooth(1.25,2.6,t-pointer.ts):1):0;
 if(wt>0){
  // Inspection remains repeatable. A pointer moves only the eyes here.
  const fixed=auto&&orbit;
  if(!fixed){
    f.yaw=mix(f.yaw,(auto?.72:.98)*pointer.x,wt);f.pitch=mix(f.pitch,.75*pointer.y+f.pitch*.26,wt);
    f.roll=mix(f.roll,.24*pointer.x+.42*f.roll,wt);f.lean=mix(f.lean,.55*pointer.x,wt)
  }
  const x=pointer.x*1.38-(fixed?.34:.53)*pose.yaw;
  const y=pointer.y*1.18-.38*pose.pitch;
  f.gazeX=mix(f.gazeX,clamp(x,-1,1),wt);f.gazeY=mix(f.gazeY,clamp(y,-1,1),wt)
 }
 const v=pulse(t-wink,0,.106,.42,.68);
 f.blinkL=Math.max(f.blinkL,v);f.blinkR*=1-v;
 f.roll-=v*.28;f.smile=mix(f.smile,.94,v);f.blush=mix(f.blush,.6,v);
 const r={};
 for(let k in f){
  let hz=k.startsWith('blink')?65:k.startsWith('gaze')?27:['open','round','spread'].includes(k)?36:['yaw','pitch','roll','lean'].includes(k)?9:14;
  r[k]=mix(pose[k]??f[k],f[k],1-Math.exp(-dt*hz))
 }
 lipInput(r,dt);return spring(r,dt)
}
function timeString(t){return '0:'+String(Math.floor(t)).padStart(2,'0')}
// Resolution only changes after sustained frame pressure. Authoring and capture
// always use the high-quality buffer. Physical time stays independent of scale.
let levelIndex=1,slow=0,fast=0;
function regulate(dt){
 if(!actor.ink||!playing||document.hidden||$('quality').value!=='auto')return;
 slow=Math.max(0,slow+(dt>.037?1:-.25));fast=dt<.023?fast+1:0;
 if(slow>=15&&levelIndex>0){levelIndex--;slow=fast=0}
 if(fast>=120&&levelIndex<2){levelIndex++;slow=fast=0}
}
function paintPose(capture=false){
 const stage=actor.stage;
 const quality=actor.ink?$('quality').value:'2';
 const index=(!playing||capture||document.body.classList.contains('editing'))?2:quality==='auto'?levelIndex:+quality;
 const scale=[.5,.75,1][index];
 const fullWidth=RIG.artboard?Math.max(1080,Math.round(1200*W/H)):1080;
 const zoomWeight=clamp(zoom/.47);
 const bufferWidth=Math.round(mix(fullWidth,1460,zoomWeight)*scale);
 if(stage.height!==1200*scale)stage.height=1200*scale;
 if(stage.width!==bufferWidth)stage.width=bufferWidth;
 const localView=actor.detailView?.(bufferWidth,stage.height);
 actor.view=localView||frameView(clock,bufferWidth,stage.height,zoom);
 // Preserve the authored width on narrow screens. Portrait art may use empty
 // side gutters, while the overlay always shares the stage's aspect ratio.
 const aspect=bufferWidth/stage.height;
 const ratio=localView?aspect:mix(Math.min(aspect,W/H),aspect,zoomWeight);
 const host=$('view'),height=Math.min(host.clientHeight,host.clientWidth/ratio);
 if(height>0&&host.style.getPropertyValue('--frameH')!==height+'px')host.style.setProperty('--frameH',height+'px');
 actor.draw(pose);
 if(actor.detailView&&$('handles')&&!$('handles').checked){
   const next=actor.detailView(bufferWidth,stage.height);
   if(next&&next.some((v,i)=>Math.abs(v-actor.view[i])>.02)){actor.view=next;actor.draw(pose)}
 }
 actor.overlay?.();$('seek').value=clock;$('seek').style.setProperty('--t',clock/16*100+'%');
 $('counter').textContent=auto?(orbit?((pose.yaw*RIG.yaw).toFixed(1)+'°'):timeString(clock)+' / 0:16'):tr(moods[chosen][0]);
 let bg=$('dust').getContext('2d');bg.clearRect(0,0,800,800);
 if(['bloom','night'].includes($('view').dataset.bg))petals(bg,clock);
}
function controls(){
 $('qualityWrap').hidden=!actor.ink;$('quality').onchange=()=>paintPose();
 for(let [i,[name,path]] of moods.entries()){
  let b=document.createElement('button');b.innerHTML='<svg viewBox="0 0 36 20" aria-hidden="true"><path d="'+path+'"/></svg>'+name;b.title=moodKeys[i]+' · '+name;
  b.onclick=()=>mode(false,i);$('faces').appendChild(b)
 }
 $('orbit').onclick=()=>{orbit=true;cycle=false;clock=0;pointer.active=false;mode(true);pose=seekPose(0);paintPose()};
 $('showcase').onclick=()=>{orbit=false;cycle=true;clock=0;pointer.active=false;mode(true)};
 $('auto').onclick=()=>{orbit=false;cycle=false;pointer.active=false;mode(true)};$('manual').onclick=()=>mode(false);
 $('play').onclick=()=>play(!playing);
 $('reset').onclick=()=>{pointer.active=false;clock=0;wink=-10;spring=pendulums();mode(true);pose=seekPose(0);paintPose()};
 $('seek').oninput=()=>{play(false);pointer.active=false;clock=+$('seek').value;pose=seekPose(clock);paintPose()};
 $('zoom').onclick=()=>{actor.cancelDetail?.();zoomTo=zoomTo?0:.47;press('zoom',!!zoomTo)};
 $('photo').onclick=()=>{
  if(actor.ink){paintPose(true);actor.draw(pose)}let link=document.createElement('a');link.download='Portrait-'+Math.round(clock*1000)+'.png';
  link.href=actor.stage.toDataURL();link.click();actor.overlay?.();toast('투명 PNG를 저장했습니다.')
 };
 $('full').onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await $('view').requestFullscreen()}
   catch{document.body.classList.toggle('clean');toast('Esc를 누르거나 두 번 눌러 돌아가기')}
 };
 for(let b of $('colors').children)b.onclick=()=>{
  $('view').dataset.bg=b.dataset.scene;
  for(let k of $('colors').children)press(k,k===b)
 };
 const hit=e=>!e.target.closest('button,#bar,#tools,#pickBar');
 let down;
 $('view').onpointerdown=e=>{if(hit(e)){down=[e.clientX,e.clientY];if(!auto||e.pointerType==='touch')look(e)}};
 $('view').onpointermove=e=>{if(hit(e)&&playing)look(e)};
 $('view').onpointerleave=()=>{pointer.active=false};
 $('view').onpointerup=e=>{
   if(!document.body.classList.contains('editing')&&hit(e)&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<12){wink=sceneTime;play(true)}
   down=null
 };
 $('view').ondblclick=()=>document.body.classList.remove('clean');

 $('file').onchange=e=>{if(e.target.files[0])listen(e.target.files[0]);e.target.value=''};
 $('sound').onclick=()=>voice?.player?stopVoice():$('file').click();
 window.addEventListener('pagehide',()=>stopVoice());
 window.addEventListener('keydown',e=>{
  if(e.key==='Escape')document.body.classList.remove('clean');
  if(document.body.classList.contains('editing')||e.target.matches('input,select')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key===' '){e.preventDefault();play(!playing)}
  if(e.key.length===1&&moodKeys.includes(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey)mode(false,moodKeys.indexOf(e.key));
  if(e.key.toLowerCase()==='w'){wink=sceneTime;play(true)}
  if(e.key.toLowerCase()==='a')$('auto').click();
  if(e.key.toLowerCase()==='h')document.body.classList.toggle('clean')
 })
}
async function mount(){
 let frames=await assets();
 actor=new Puppet($('stage'),frames);
 $('renderer').textContent=actor.ink?'Spatial Ink · 2.5D':actor.g?'WebGL · 2.5D':'Canvas · 2D';
 $('toast').hidden=true;controls();editTools();localize();if(orbit){mode(true);pose=seekPose(0)}
 let last=0;
 function tick(ms){
  const dt=Math.min(.12,(ms-last)/1000||.016);last=ms;
  let dirty=Math.abs(zoomTo-zoom)>.0001;
  if(dirty)zoom=mix(zoom,zoomTo,1-Math.exp(-dt*12));else zoom=zoomTo;
  regulate(dt);if(playing){sceneTime+=dt;clock=(clock+dt)%16;pose=sample(dt)}
  if(playing||dirty)paintPose();
  requestAnimationFrame(tick)
 }
 window.Portrait=window.Rin={
  hierarchy:()=>folderTree(MODEL.parts),construction:()=>actor.ink?inkConstruction():null,
  inspectTurn:()=>$('orbit').click(),
  // Signed channels are normalized to [-1,1], all others to [0,1].
  set(data){if(!ext)ext={};for(const k of Object.keys(neutral()))if(Number.isFinite(data[k]))ext[k]=clamp(data[k],['gazeX','gazeY','roll','pitch','yaw','brow','smile','lean','nod','breath','flow','worry','asym'].includes(k)?-1:0,1);play(true)},
  track(weights,head){this.set(mapFace(weights,head))},release(){ext=null},get(){return {...pose}},play,expressions:moods.map(m=>m[0]),select:i=>mode(false,clamp(i|0,0,moods.length-1)),at(t){play(false);clock=clamp(t,0,16);pose=seekPose(clock);paintPose()}
 };
 if(['#clean','#alpha'].includes(location.hash))document.body.classList.add('clean');
 if(location.hash==='#alpha'){
   document.body.classList.add('alpha');$('view').dataset.bg='glass'
 }
 // Paused editors must also refit after a drawer resize, rotation or fullscreen.
 new ResizeObserver(()=>{if(!playing)paintPose()}).observe($('view'));
 paintPose();requestAnimationFrame(tick)
}
if(location.hash!=='#export')mount().catch(e=>{console.error(e);$('toast').textContent=tr('열지 못했습니다. 최신 Chrome에서 다시 열어 주세요.')})
