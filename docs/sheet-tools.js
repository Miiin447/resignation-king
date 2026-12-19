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
  group('홈 보기 도움말','환경',button('화면 설정','gear',()=>{byId('sheet-file').close();document.querySelector('.sound-settings summary').click()},true),button('자료 목록','table',launch('music-list-open'),true));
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
  // A read-only range. Navigating the report must never change a room option.
  const report=document.querySelector('.sheet-report');
  const table=report.querySelector('table');
  table.setAttribute('aria-label','작업 유형별 마감 기준');
  const rows=table.tBodies[0].rows;
  let current;
  function selectCell(cell){
   const col=cell.cellIndex,row=cell.parentNode.rowIndex;
   if(current)current.tabIndex=-1;
   for(const old of table.querySelectorAll('.sheet-selected'))old.classList.remove('sheet-selected');
   for(const el of [cell,rows[row-1].cells[0],table.rows[0].cells[col]])el.classList.add('sheet-selected');
   current=cell;
   current.tabIndex=0;
   report.querySelector('.sheet-formula span').textContent=table.rows[0].cells[col].textContent+row;
   report.querySelector('.sheet-formula strong').textContent=cell.textContent;
  }
  selectCell(rows[0].cells[1]);
  table.addEventListener('click',e=>{
   const cell=e.target.closest('tbody td');
   if(cell){selectCell(cell);cell.focus({preventScroll:true})}
  });
  table.addEventListener('keydown',e=>{
   if(e.target!==current||e.altKey||e.ctrlKey||e.metaKey)return;
   const delta={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];
   if(!delta)return;
   e.preventDefault();
   const next=rows[current.parentNode.sectionRowIndex+delta[0]]?.cells[current.cellIndex+delta[1]];
   if(next?.tagName==='TD'){selectCell(next);next.focus()}
  });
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
  '결국 정신이 나가버린 직원':'직원 녹음 재생','곡 목록':'자료 목록','효과음 켜짐':'작업음 켬','효과음 꺼짐':'작업음 끔',
  '게임 애니메이션':'화면 애니메이션','게임 알림은 켜져 있지만,':'작업 알림은 켜져 있지만,','경기 메뉴':'작업 메뉴','게임 별명을 입력하고 확인해 주세요.':'작업 이름을 입력하고 확인해 주세요.',
  '게임 별명을 1~12자로 입력해 주세요.':'작업 이름을 1~12자로 입력해 주세요.',
  '이 환경에서는 접속 현황을 표시할 수 없어요.':'현재 환경에서는 접속 현황을 표시할 수 없습니다.'
 }));
 // Only application-owned copy. Never translate free-form notes, names or messages.
 const phrases=new Map(Object.entries({
  '첫 트릭을 시작할 참가자':'최초 제출 예정 담당자','이번 트릭을 시작한 참가자':'이번 차수 최초 제출자',
  '퇴사까지 한 칸':'마감까지 1점','적중 시 퇴사':'목표 일치 시 마감',
  '현재 공개된 결과로 정산하고 비딩에 적중하면 퇴사 기준을 충족해요.':'현재 실적으로 목표가 일치하면 마감 기준을 충족합니다.',
  '트릭 결과를 확인하는 중이에요.':'선정 결과 검토 중입니다.','내 차례 · 손패로 이동':'내 순서 · 배정 보기','첫 카드 대기':'최초 제출 대기',
  '제출한 카드':'제출 내역','테이블':'제출 현황','트릭 무효 예정':'이번 차수 제외 예정',
  '아직 메시지가 없어요.':'작성된 메모가 없습니다.','방 목록을 불러오지 못했습니다.':'작업 목록을 불러오지 못했습니다.',
  '이번 라운드에 배분되지 않은 카드예요. 이 목록은 나만 볼 수 있어요.':'이번 회차 미배정 내역입니다. 본인만 열람할 수 있습니다.',
  '추가 규칙 없이 진행합니다':'추가 조건 없음','익명 다면평가 · 건너뛰기':'익명 동료 검토 · 생략',
  '일반 비딩을 맞히면 비딩한 수만큼 스트레스가 올라요. 4를 맞히면 +4예요. 실패하면 초과하거나 모자란 횟수만큼 줄어요. 0 비딩은 적중하면 라운드 번호만큼 오르고, 실패하면 그만큼 줄어요. 스트레스는':'목표와 실적이 일치하면 목표 건수만큼 지수가 오릅니다. 예를 들어 목표 4건을 달성하면 +4입니다. 불일치 시 차이만큼 차감합니다. 목표가 0건이면 이번 회차 번호만큼 가감합니다. 실적이 0건이면 가산, 그 외에는 차감합니다. 지수는',
  '기기를 바꿀 때는 같은 방에서 같은 게임 별명을 확인하고 이어하기를 누르세요. 재접속 시간이 남아 있으면 기존 자리가 바로 이 기기로 옮겨져요.':'다른 기기에서는 같은 작업표와 작업 이름으로 ‘이어서 작업’을 선택하세요. 재접속 기한 내에는 기존 작업이 이 기기로 이전됩니다.',
  '선도 수트가 없으면 다른 수트의 일반 카드도 낼 수 있어요. 으뜸패는 다른 수트의 일반 카드를 이겨요. 으뜸패가 손에 있어도, 선도 수트가 있으면 선도 수트를 따라야 해요.':'기준 분류가 없으면 다른 분류로 제출할 수 있습니다. 우선 분류는 다른 일반 항목보다 먼저 선정되지만, 기준 분류가 배정된 경우 해당 분류로 제출해야 합니다.',
  '익명 다면평가':'익명 동료 검토','사람 6명 · 무보상':'직원 6명 · 실적 미반영',
  '전원 적중 시 각자 +1':'전원 목표 일치 시 개인별 +1',
  '전원 적중 시 재직자 모두 +1':'전원 목표 일치 시 재직자별 +1',
  '게임 시작':'작업 시작','게임 방법':'사용 안내','방장':'관리자','참가자':'담당자','방 나감':'작업 종료',
  '입장':'열기','관전':'열람','이어하기':'이어서 작업','＋ AI 추가':'＋ 자동 담당 추가','AI 제거':'자동 담당 해제',
  '방장이 시작하면 손패를 받아요.':'관리자가 작업을 시작하면 항목이 배정됩니다.',
  '3명이 모이면 시작할 수 있어요.':'담당자 3명부터 시작할 수 있습니다.',
  '내 차례입니다. 카드를 한 장 내세요.':'제출 요청 · 배정 내역에서 한 항목을 선택하세요.',
  '이번에 몇 번 이길까요?':'이번 회차 목표 건수','예측 횟수를 고르세요':'목표 건수 선택',
  '비딩 정산 도움말':'목표 대비 실적 산정 기준','현재 우세':'우선 선정','더 안 이기면 적중':'추가 선정 시 초과',
  '다른 참가자가 비딩하는 중':'다른 담당자 목표 입력 중',
  '게임 애니메이션':'화면 애니메이션','게임 안의 패널 배경만 조절해요.':'패널 배경만 조절해요.',
  '모드별 퇴사 기준':'유형별 마감 기준','라운드 순서':'회차별 처리 순서','어떤 카드를 내나요?':'제출 항목 선택 기준',
  '스트레스와 승리':'실적 지수와 마감 기준','정산과 승리':'정산과 마감','비딩과 스트레스':'목표와 실적 지수',
  '3~6명이 플레이해요. 스트레스는 라운드 정산에서 바뀌어요.':'담당자 3~6명이 함께 작업합니다. 실적 지수는 회차별 정산 시 갱신됩니다.',
  '손패와 이번 라운드 이벤트를 확인해요. 새 경기에서는 라운드 번호만큼 카드를 받아요. 1라운드는 1장, 2라운드는 2장이에요.':'배정 내역과 이번 회차 공지를 확인하세요. 신규 작업은 회차 번호만큼 항목이 배정됩니다. 1회차는 1건, 2회차는 2건입니다.',
  '이번 라운드에 몇 번 이길지 비밀리에 예측해요. 이걸 비딩이라고 해요. 모두 제출하면 한꺼번에 공개해요.':'이번 회차에 본인 항목이 선정될 예상 건수를 목표로 입력하세요. 전원 제출 후 목표가 일괄 공개됩니다.',
  '차례대로 카드 한 장씩 내면 한 트릭이 끝나요. 트릭 승자가 다음 트릭을 시작해요. 이벤트에 따라 시작자가 바뀔 수 있어요.':'순서대로 한 건씩 제출하면 한 차수가 끝납니다. 선정된 담당자가 다음 차수를 시작합니다. 별도 공지가 있으면 시작 순서가 바뀔 수 있습니다.',
  '한 판 더':'동일 조건으로 새 작업','트릭 기록':'처리 기록','손패로 이동':'배정 보기','내 차례 ·':'내 순서 ·','직전 트릭':'이전 차수','승리':'선정','게임 종료':'작업 마감',
  '비딩 중':'목표 입력 중','비딩 제출 완료':'목표 제출 완료','비딩 공개':'목표 현황','0번 도전':'목표 0건',
  '로비 접속 현황':'접속 현황','내 아바타':'내 프로필','채팅':'메모','카드도감':'항목 사전','게임 별명':'작업 이름'
 }));
 const terms=[
  [/내 예측 (\d+)번 · 다른 참가자의 비딩을 기다리고 있어요\./g,'내 목표 $1건 · 다른 담당자 제출 대기'],
  [/첫 트릭과 마지막 트릭을 모두 이긴/g,'첫 차수와 마지막 차수에 모두 선정된'],[/트릭을 가장 많이 이긴/g,'선정 건수가 가장 많은'],
  [/트릭을 이길 때마다/g,'선정될 때마다'],[/트릭과/g,'차수와'],[/트릭을 (.+? 항목으로|\S+ 카드로) 이기면/g,'차수에서 $1 선정되면'],
  [/이길 사람/g,'선정됐을 담당자'],[/트릭에서 질 때마다/g,'미선정 시마다'],[/트릭에서 지면/g,'차수에서 선정되지 않으면'],
  [/반드시 집니다/g,'선정 대상에서 제외됩니다'],[/이 트릭에서 져요/g,'이번 차수 선정 제외'],
  [/승수/g,'실적'],[/최다승/g,'최다 실적'],[/승리로/g,'선정으로'],[/적중으로/g,'일치로'],
  [/특수 카드/g,'예외 카드'],[/트릭에서 지고 1 이상 비딩을 했을 때/g,'차수에서 미선정되고 목표가 1건 이상일 때'],
  [/첫 선(?!정)/g,'첫 담당'],[/트릭의 선/g,'차수의 최초 제출자'],[/탈락/g,'참여 종료'],
  [/(\d+)번 더 필요/g,'잔여 $1건'],[/(\d+)번 초과/g,'초과 $1건'],[/현재 (\d+)승/g,'실적 $1건'],
  [/기존 비딩: (\d+)번/g,'기존 목표 $1건'],[/(\d+)번으로 제출/g,'목표 $1건 제출'],
  [/첫 카드/g,'최초 제출'],[/트릭 결과/g,'선정 결과'],[/트릭 승리/g,'선정 완료'],[/트릭 승자/g,'선정 담당자'],
  [/카드가 있으니 (\S+) 또는 지금 낼 수 있는 특수 카드를 고르세요\./g,'분류 우선 · $1 또는 적용 가능한 예외 항목 제출.'],
  [/(\S+) 카드가 없으니 다른 수트를 내도 돼요\./g,'$1 미배정 · 다른 분류 제출 가능.'],
  [/같은 (\S+)끼리는 높은 숫자가 이겨요\./g,'$1 최댓값 우선.'],[/같은 (\S+)끼리는 낮은 숫자가 이겨요\./g,'$1 최솟값 우선.'],
  [/다른 종류의 일반 카드는 \S+ 카드를 이길 수 없어요\./g,'다른 일반 분류는 선정 제외.'],
  [/가장 강한/g,'우선순위가 가장 높은'],[/이겼어요/g,'선정됐습니다'],[/이기는/g,'우선하는'],[/이긴/g,'선정된'],
  [/특수카드/g,'예외 항목'],[/비딩을 맞히면/g,'목표 일치 시'],[/비딩을 맞힌/g,'목표를 달성한'],
  [/비딩 공개/g,'목표 공시'],[/비딩 조정/g,'목표 수정'],[/0비딩 깨짐/g,'목표 0건 초과'],[/참가자/g,'담당자'],[/방장/g,'관리자'],[/게임 별명|별명/g,'작업 이름'],
  [/(\d+)비딩 · (\d+)승/g,'목표 $1 · 실적 $2'],[/0 ?비딩/g,'목표 0건'],[/비딩을/g,'목표를'],[/비딩은/g,'목표는'],[/비딩이 /g,'목표가 '],[/비딩과/g,'목표와'],[/비딩으로/g,'목표로'],
  [/선도 수트/g,'기준 분류'],[/손에/g,'배정 내역에'],[/채팅을/g,'메모를'],[/승리예요/g,'선정입니다'],
  [/최종 비딩 공개/g,'최종 목표 현황'],[/카드예요/g,'항목입니다'],[/카드를/g,'항목을'],[/카드가/g,'항목이'],[/카드는/g,'항목은'],[/카드와/g,'항목과'],[/카드로/g,'항목으로'],
  [/카드 한 장씩 내면/g,'항목을 한 건씩 제출하면'],[/낼 수/g,'제출할 수'],[/내세요/g,'제출하세요'],[/같은 특수/g,'같은 예외'],
  [/트릭을/g,'차수를'],[/트릭이/g,'차수가'],[/트릭은/g,'차수는'],[/수트를/g,'분류를'],[/이벤트를/g,'공지를'],[/이벤트는/g,'공지는'],
  [/비딩이라고/g,'목표라고'],[/게임을/g,'작업을'],[/경기가/g,'작업이'],[/경기는/g,'작업은'],[/비딩 실패/g,'목표 불일치'],
  [/익명 다면평가 · 재직자 6명 모두 사람일 때/g,'익명 동료 검토 · 재직자 6명 전원 직접 참여 시'],
  [/전원 적중 시 각자/g,'전원 목표 일치 시 개인별'],[/익명 다면평가/g,'익명 동료 검토'],
  [/메인 대기/g,'목록'],[/대기방/g,'준비 중'],[/경기 중/g,'진행 중'],[/퇴사 목표/g,'마감 기준'],
  [/목표 0건 일치/g,'목표 0건 달성'],[/비딩한 수/g,'목표 건수'],[/비딩 (\d+)번/g,'목표 $1건'],
  [/비딩/g,'목표'],[/적중/g,'일치'],[/(\d+)승/g,'$1건'],[/내 손패/g,'배정'],[/손패/g,'배정 내역'],
  [/일반 카드/g,'일반 항목'],[/카드/g,'항목'],[/한 장/g,'한 건'],[/(\d+)장/g,'$1건'],
  [/수트/g,'분류'],[/으뜸패/g,'우선 분류'],[/트릭/g,'차수'],[/라운드/g,'회차'],
  [/스트레스/g,'실적 지수'],[/(?<=\d)칸/g,'점'],[/이벤트/g,'공지'],[/모드/g,'유형'],[/게임 별명/g,'작업 이름'],
  [/같은 방에서/g,'같은 작업표에서'],[/이 방의/g,'이 작업의'],[/방을/g,'작업을'],[/방 채팅/g,'작업 메모'],
  [/재경기/g,'후속 작업'],[/게임|경기/g,'작업'],[/플레이어/g,'담당자'],[/플레이/g,'작업'],[/관전/g,'열람'],
  [/퇴사/g,'마감'],[/승리 후보/g,'선정 후보'],[/승리/g,'선정'],[/승자/g,'선정자'],[/우승/g,'최우선 선정'],
  [/이길 수 없어요/g,'앞설 수 없어요'],[/이겨요/g,'우선해요'],[/이기면/g,'선정되면'],[/이기지/g,'선정되지'],
  [/패배형이에요/g,'선정 제외입니다'],[/패배형/g,'선정 제외'],[/패배/g,'미선정'],[/한 판 더/g,'새 작업'],[/로비/g,'목록'],[/채팅/g,'메모']
 ];
 function office(t){
  if(phrases.has(t))return phrases.get(t);
  return terms.reduce((v,[pattern,to])=>v.replace(pattern,to),t);
 }
 const copy=[
  '#chat-log > p:not(:has(*))','#lobby-chat-log > p:not(:has(*))',
  '.bid-outcome > :is(p,strong)','.bid-event-note','.bid-revision-progress','.card-play-warning','.trick-lead-badge',
  '.round-content > p:not(.replay-memo,.office-caption,.first-lead-note,.turn-banner,.lobby-status)','.table-heading',
  '.resignation-reasons :is(h3,p)','.trick-result > p','.trick-recap','.trick-stress','.trick-stress strong','.trick-recap li b','.bid-choices button',
  '.office-options label','.office-options small','.room-modes label > span','.room-row small','.room-row strong','.directory-actions button',
  '.game-guide :is(h3,p,li,dt,dd,strong,span)','#lobby-guide-title','#presence-title','#mobile-chat-title','#avatar-title',
  '#collection :is(h2,h3,h4,option,p,label,small,span,em,summary)','.sheet-card-table td:last-child','#trick-history-title','#revealed-cards-title','#teams-review-title',
  '.office-lobby .rule-hint','.office-lobby .round-content > p:not(.replay-memo,.lobby-status)','.office-rule','.office-review option:first-child',
  '.person-copy > small:not(.resignation-stamp)','.first-lead-note','.hand-jump','.hand-jump span','#turn-call-notice','#feedback-status','#chat-error',
  '.person-status','.stress-full','.public-bid-line','.bid-tally','.bid-badge','.bid-reveal-label','.retirement-projection',
  '.hand-area h3','.hand-progress > *','.trick-mast h2','.trick-status span','.trick-rule','.leader-tag','.previous-trick',
  '.round-content > h2','.round-content > .rule-hint','.confirm-bid','.bid-wait','.bid-advice summary','.sheet-stress > strong',
  '#current-round-event :is(p,small,summary)','#round-event-details :is(p,small,summary)','.card-note :is(span,small,.blocked-reason)',
  '.last-trick h3','.trick-victory-stamp','.trick-victory-prefix','.zero-bid-seal > span','.settled-zero-bid','.event-hit',
  '#trick-history-body h3','#trick-history-body article > p:first-child','.trick-recap > strong','.watch-pick',
  '.settlement-self-stress > *','.ranking-stress','.settlement-bid-short','.settlement-winners','#settlement-kicker',
  '#teams-review-dialog > p:not(#teams-resolved-trick)','.bid-advice :is(p,li,td,th,span)','.hand-guide .turn-banner.my-turn',
  '#settlement :is(summary,button,.score-lines p,.bid-result,.settlement-title)','#settlement-title','.turn-banner.my-turn'
 ].join(',');
 const original=new WeakMap();
 const hints=new WeakMap();
 function syncHints(node,active){
  if(!node.matches('.public-bid-line,.trick-lead-badge,.hand-jump,.retirement-projection,.trick-status span,.trick-recap,.trick-stress'))return;
  if(!hints.has(node))hints.set(node,['title','aria-label'].filter(key=>node.hasAttribute(key)).map(key=>[key,node.getAttribute(key)]));
  for(const [key,value] of hints.get(node)){
   const next=active?(node.matches('.retirement-projection')?value.split(' · ').map(office).join(' · '):office(value)):value;
   if(node.getAttribute(key)!==next)node.setAttribute(key,next);
  }
 }
 const fixed='body > header > strong,#open-collection,label[for=nick],#open-lobby-guide,#invite,[data-lobby-tab],#create-title,#create,#directory-title,.room-modes legend,#lobby-chat-title,#room-chat-title,#feedback-title,#feedback-guide,#game-feedback button,#music-list-open,.game-motion-setting,#match-settings-title,.game-guide summary,.room-modes small span';
 const dynamic=copy+',#sound-toggle,.match-hint,.turn-banner,#lobby-notification-label,#public-nick-note,#open-avatar,#feedback-empty,#rooms > .meta,#employee-recording,#presence-counts,#error,.room-heading-line h2,.room-presence-trigger,.room-title .meta,.office-lobby .round-content > h2,.bot-actions button,.room-controls button,#match-settings-body button,.lobby-status';
 function translate(t, node){
  if(node?.matches('.watch-pick'))return t.replace(/^내 몰래 예측 · /,'개인 검토 · ').replace(/^이번에 비딩을 맞힐 사람은\?$/,'목표 일치 예상 담당자');
  if(node?.matches('.zero-bid-seal > span'))return t==='0비딩'?'0건':t==='깨짐'?'초과':t;
  if(node?.matches('.room-row strong,.room-heading-line h2'))return t.replace(/의 회의실$/, '의 작업표').replace(/^회의실 (\d+)$/,'작업표 $1');
  if(node?.matches('.round-content > h2,#settlement-title')&&/^(퇴사 성공|부전승|승리) · /.test(t))return t.replace(/^퇴사 성공 · /,'마감 완료 · ').replace(/^부전승 · /,'자동 선정 · ').replace(/^승리 · /,'선정 · ');
  if(node?.matches('.trick-lead-badge'))return '첫';
  if(node?.matches('.resignation-reasons p')&&t.includes(' · ')&&!t.startsWith('최종 최고 스트레스'))return t.replace(/ · (.*)$/,(_,tail)=>' · '+office(tail));
  if(node?.matches('#trick-history-body article > p:first-child,.trick-recap > strong,.trick-result > p'))
   return t.replace(/^(\d+)트릭/,'$1차수').replace('승자 확인 중','선정 검토 중').replace(' · 다음 선 ',' · 다음 담당 ')
    .replace(/ 승리 — (.*?)( 스테이플러 수집가 효과로 .*)?$/,(_,reason,next)=>' 선정 — '+office(reason)+(next||'').replace(/님이 다음 트릭을 시작해요\.$/,'님이 다음 차수 우선 제출'));
  if(node?.matches('.first-lead-note'))return t.replace(/^이번 라운드 이벤트/,'회차 공지').replace('첫 선:', '첫 담당:');
  if(!node)return labels.get(t)??t;
  if(node.matches('.office-lobby h2'))return t.replace(/^출근 대기/,'작업 대기');
  if(node.matches('.settlement-winners'))return t.replace(/^퇴사 성공 · /,'마감 완료 · ').replace(/^우승 · /,'최우수 · ');
  if(node.matches('.room-modes small span'))return office(t);
  if(node.matches('.match-hint')&&t.startsWith('관전자 ·'))return t.replace(/^관전자/,'열람자');
  if(node.matches('.match-hint')&&!t.startsWith('관전자 ·'))return office(t);
  if(node.matches('.turn-banner')&&!node.matches('.my-turn'))return t.replace(/ 차례입니다\.$/,' 입력 순서입니다.').replace(/^트릭 결과를 확인하는 중이에요\.$/,'선정 결과 검토 중입니다.').replace(/ 님이 미배분 카드 목록을 확인할 때까지 기다려요\.$/,' 님의 미배정 내역 확인 대기 중');
  if(node.matches('.room-controls button,#match-settings-body button'))return labels.get(t)??office(t);
  if(node.matches(copy)||node.matches('#presence-counts,.room-presence-trigger'))return labels.get(t)??office(t);

  if(node?.matches('.room-title .meta'))return office(t.replace(/^경기 /,'작업 중 ').replace(/^대기실 /,'작업 대기 '));
  if(t.startsWith('별명은 로비 접속 목록에 공개됩니다.'))return '작업 이름은 접속 목록에 공개됩니다. '+(t.includes('확인 완료')?'확인 완료.':'입력 후 확인을 누르세요.');
  if(node.matches('#error,#rooms > .meta'))return labels.get(t)??office(t);
  return labels.get(t)??phrases.get(t)??t.replace(/^게임 시작 가능 · /,'작업 시작 가능 · ');
 }
 function sync(nodes){
  const active=root.dataset.skin==='sheet';
  for(const node of nodes)syncHints(node,active);
  for(const node of nodes)for(const part of node.childNodes){
   if(part.nodeType!==Node.TEXT_NODE||!part.data.trim())continue;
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
 for(const node of document.querySelectorAll('#sound-toggle,#chat-log,#lobby-chat-log,#lobby-notification-label,#public-nick-note,#open-avatar,#feedback-empty,#rooms,#employee-recording,#presence-counts,#error,#game,#match-settings-body,.game-guide,#collection,#settlement,#round-event-details,#teams-review-dialog,#trick-history-body,#turn-call-notice,#feedback-status,#chat-error'))
  observer.observe(node,{childList:true,subtree:true});
 refresh();
});
