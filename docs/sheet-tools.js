// Worksheet tools are presentation-only. Never inspect hands or change the game state.
(() => {
 const root=document.documentElement;
 const icons={
  book:'M2 4h7l3 2 3-2h7v16h-7l-3 2-3-2H2z M12 6v16 M5 8h4 M5 12h4 M15 8h4 M15 12h4',
  table:'M2 3h20v18H2z M2 9h20 M2 15h20 M9 9v12 M16 9v12',
  left:'M3 4h18M3 9h11M3 14h18M3 19h11',
  center:'M3 4h18M6 9h12M3 14h18M6 19h12',
  right:'M3 4h18M10 9h11M3 14h18M10 19h11',
  fill:'M4 13l9-9 7 7-9 9zM7 2l8 8M2 22h20M19 18l2-3 2 3z',
  chart:'M3 3v18h19M7 17v-6h2v6zM12 17V5h2v12zM17 17V9h2v8z',
  audio:'M9 17V5l12-2v12M9 17a3 3 0 1 1-3-3h3M21 15a3 3 0 1 1-3-3h3',
  undo:'M9 4L3 10l6 6M3 10h11a6 6 0 0 1 0 12',
  file:'M5 2h10l5 5v15H5zM14 2v6h6M8 12h9M8 16h7',
  gear:'M4 7h16M4 17h16M8 4v6M16 14v6'
 };
 const icon=key=>icons[key]? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}"/></svg>` : `<b aria-hidden="true">${key}</b>`;
 const byId=id=>document.getElementById(id);
 const ribbons=[];
 let tab='홈';
 root.dataset.sheetBars='on';
 function button(label,key,action,large=false){
  const b=document.createElement('button');
  b.type='button';b.title=label;b.setAttribute('aria-label',label);
  b.innerHTML=icon(key)+(large?'<span>'+label+'</span>':'');
  b.onclick=action;
  return b;
 }
 function sync(){
  for(const r of ribbons){
   for(const b of r.querySelectorAll('[data-format]')){
    const [key,value]=b.dataset.format.split(':');
    b.setAttribute('aria-pressed',(root.dataset[key]||'')===value);
   }
   for(const b of r.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab);
   for(const g of r.querySelectorAll('[data-pages]'))g.hidden=!g.dataset.pages.split(' ').includes(tab);
  }
 }
 function format(key,value,label,glyph,large){
  const b=button(label,glyph,()=>{
   if(root.dataset[key]===value)delete root.dataset[key];else root.dataset[key]=value;
   sync();
  },large);
  b.dataset.format=key+':'+value;
  return b;
 }
 const launch=id=>()=>{byId('sheet-file').close();byId(id).click()};
 function create(){
  const r=document.createElement('div');
  r.className='sheet-ribbon';
  const menu=document.createElement('nav');
  menu.setAttribute('aria-label','워크시트 메뉴');
  for(const name of ['파일','홈','서식','데이터','보기','도움말']){
   const b=document.createElement('button');b.type='button';b.textContent=name;
   if(name==='파일'){
    b.setAttribute('aria-haspopup','dialog');
    b.onclick=()=>byId('sheet-file').showModal();
   }else{
    b.dataset.tab=name;
    b.onclick=()=>{tab=name;if(r.classList.contains('fold'))fold.click();sync()};
   }
   menu.append(b);
  }
  const fold=button('리본 접기','⌃',()=>{
   const closed=r.classList.toggle('fold');
   fold.querySelector('b').textContent=closed?'⌄':'⌃';
   fold.title=closed?'리본 펼치기':'리본 접기';
   fold.setAttribute('aria-label',fold.title);
  });
  menu.append(fold);r.append(menu);
  const strip=document.createElement('div');strip.className='sheet-strip';r.append(strip);
  function group(pages,label,...nodes){
   const g=document.createElement('div');g.dataset.pages=pages;
   const caption=document.createElement('small');caption.textContent=label;
   g.append(...nodes,caption);strip.append(g);
  }
  group('홈 데이터 도움말','참조',button('항목 사전','book',launch('open-collection'),true));
  const type=document.createElement('select');type.setAttribute('aria-label','표 글꼴');
  type.innerHTML='<option value="sans">맑은 고딕</option><option value="mono">Consolas</option><option value="serif">바탕</option>';
  type.onchange=()=>{root.dataset.sheetFont=type.value;for(const other of ribbons)other.querySelector('select').value=type.value};
  group('홈 서식','글꼴',type,format('sheetBold','on','굵게','B'),format('sheetItalic','on','기울임꼴','I'),format('sheetUnderline','on','밑줄','U'),format('sheetFill','on','셀 채우기','fill'));
  group('홈 서식','맞춤',...['left','center','right'].map((v,i)=>format('sheetAlign',v,['왼쪽 맞춤','가운데 맞춤','오른쪽 맞춤'][i],v)));
  group('홈 데이터 보기','표시',format('sheetPlain','on','눈금선 전환','table',true),format('sheetBars','on','데이터 막대','chart',true));
  group('홈 서식 보기','편집',button('서식 지우기','undo',()=>{
   for(const b of r.querySelectorAll('[data-format]'))delete root.dataset[b.dataset.format.split(':')[0]];
   type.value='sans';type.onchange();sync();
  },true));
  group('홈 보기 도움말','환경',button('화면 설정','gear',()=>{byId('sheet-file').close();document.querySelector('.sound-settings summary').click()},true),button('재생 목록','audio',launch('music-list-open'),true));
  group('도움말 데이터','규칙',button('사용 안내','file',launch('open-lobby-guide'),true));
  ribbons.push(r);sync();return r;
 }
 document.addEventListener('DOMContentLoaded',()=>{
  const dialog=document.createElement('dialog');
  dialog.id='sheet-file';dialog.setAttribute('aria-label','파일 메뉴');
  dialog.innerHTML='<form method="dialog"><strong>파일</strong><button type="submit" autofocus>닫기</button></form><h2>업무 진행 현황표</h2><p>스프레드시트 보기</p>';
  dialog.append(button('사용 안내','file',launch('open-lobby-guide'),true));
  dialog.append(create());
  document.body.append(dialog);
  document.querySelector('.sheet-report').prepend(create());
  const opener=button('파일 메뉴','file',()=>dialog.showModal());
  opener.className='sheet-open';opener.setAttribute('aria-haspopup','dialog');
  document.querySelector('body > header > strong').prepend(opener);
  window.sheetRibbon=create();
 });
})();

// Translate only our own interface labels. Names, chat, notes and room titles are user data.
document.addEventListener('DOMContentLoaded',()=>{
 const root=document.documentElement;
 const labels=new Map(Object.entries({
  '퇴사킹':'업무 진행 현황표','카드도감':'항목 사전','게임 별명':'작업 이름','게임 별명 확인':'작업 이름 확인',
  '어떤 이름으로 출근할까요?':'작업 이름','아바타 · 랜덤':'프로필 · 기본','아바타 · 설정됨':'프로필 · 지정',
  '게임 방법':'사용 안내','초대받은 방 입장':'공유 작업 열기','방 목록':'작업 목록','방 만들기':'새 작업',
  '새 방 만들기':'새 작업 생성','열린 회의실':'공유 작업 목록','게임 모드':'작업 유형','로비 채팅':'공용 메모',
  '로비에 메시지 쓰기':'공용 메모 입력','방 채팅':'작업 메모','방에 메시지 쓰기':'작업 메모 입력','방 메시지':'작업 메모','로비 메시지':'공용 메모','게임 피드백':'검토 의견','채팅 더 보기':'메모 더 보기','로비 확인 불가':'접속 확인 불가','로비 ···':'접속 ···',
  '방명록':'의견','퇴사킹 방명록':'검토 의견','한 줄로 의견 남기기':'검토 의견 입력','남기기':'등록',
  '아직 남겨진 글이 없어요.':'등록된 의견이 없습니다.','등록한 글은 누구나 볼 수 있어요.':'등록한 의견은 전체 공개됩니다.',
  '열려 있는 방이 없어요. 첫 방을 만들어 보세요.':'열린 작업이 없습니다. 새 작업을 생성하세요.',
  '게임 시작':'작업 시작','방 나가기':'작업 나가기','초대 링크 복사':'공유 링크 복사',
  '결국 정신이 나가버린 직원':'직원 녹음 재생','곡 목록':'재생 목록',
  '게임 애니메이션':'화면 애니메이션','게임 알림은 켜져 있지만,':'작업 알림은 켜져 있지만,','경기 메뉴':'작업 메뉴','게임 별명을 입력하고 확인해 주세요.':'작업 이름을 입력하고 확인해 주세요.',
  '게임 별명을 1~12자로 입력해 주세요.':'작업 이름을 1~12자로 입력해 주세요.',
  '이 환경에서는 접속 현황을 표시할 수 없어요.':'현재 환경에서는 접속 현황을 표시할 수 없습니다.'
 }));
 const original=new WeakMap();
 const fixed='body > header > strong,#open-collection,label[for=nick],#open-lobby-guide,#invite,[data-lobby-tab],#create-title,#create,#directory-title,.room-modes legend,#lobby-chat-title,#room-chat-title,#feedback-title,#feedback-guide,#game-feedback button,#music-list-open,.game-motion-setting,#match-settings-title,.game-guide summary,.room-modes small span';
 const dynamic='#lobby-notification-label,#public-nick-note,#open-avatar,#feedback-empty,#rooms > .meta,#employee-recording,#presence-counts,#error,.room-heading-line h2,.room-presence-trigger,.room-title .meta,.office-lobby .round-content > h2,.bot-actions button,.room-controls button,#match-settings-body button,.lobby-status';
 function translate(t, node){
  if(node?.matches('.room-modes small span'))return t.replace('라운드','회차');
  if(node?.matches('.room-heading-line h2'))return t.replace(/의 회의실$/, '의 작업표');
  if(node?.matches('.room-title .meta'))return t.replace(/^경기 /,'작업 중 ').replace(/^대기실 /,'작업 대기 ').replace('라운드','회차');
  if(node?.matches('.office-lobby h2'))return t.replace(/^출근 대기/,'작업 대기');
  if(t.startsWith('입력한 별명은 로비 접속 목록에 공개됩니다.'))return '작업 이름은 참가자 별명으로 접속 목록에 공개됩니다. '+(t.includes('확인 완료')?'확인 완료.':'입력 후 확인을 누르세요.');
  return labels.get(t)??t.replace(/^게임 시작 가능 · /,'작업 시작 가능 · ');
 }
 function sync(nodes){
  const active=root.dataset.skin==='sheet';
  for(const node of nodes)for(const part of node.childNodes){
   if(part.nodeType!==Node.TEXT_NODE)continue;
   const source=original.get(part)??part.data;
   const next=active?source.replace(source.trim(),translate(source.trim(),node)):source;
   if(next!==part.data){original.set(part,source);part.data=next}
  }
 }
 const attributes=['#nick','#confirm-nick','#lobby-chat-input','#chat-input','#feedback-note'].map(q=>document.querySelector(q)).flatMap(node=>
  ['placeholder','aria-label'].filter(a=>node.hasAttribute(a)).map(a=>[node,a,node.getAttribute(a)]));
 function refresh(){
  sync(document.querySelectorAll(fixed+','+dynamic));
  for(const [node,a,value] of attributes)node.setAttribute(a,root.dataset.skin==='sheet'?translate(value):value);
 }
 new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-skin']});
 const observer=new MutationObserver(records=>{
  if(root.dataset.skin!=='sheet')return;
  const nodes=new Set();
  for(const {target,addedNodes} of records){
   if(target.matches(dynamic))nodes.add(target);
   for(const n of addedNodes)if(n.nodeType===1){
    if(n.matches(dynamic))nodes.add(n);
    for(const child of n.querySelectorAll(dynamic))nodes.add(child);
   }
  }
  sync(nodes);
 });
 for(const node of document.querySelectorAll('#lobby-notification-label,#public-nick-note,#open-avatar,#feedback-empty,#rooms,#employee-recording,#presence-counts,#error,#game,#match-settings-body'))
  observer.observe(node,{childList:true,subtree:node.id==='rooms'||node.id==='match-settings-body'});
 refresh();
});
