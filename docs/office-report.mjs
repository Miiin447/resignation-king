import {holdEvents,relationships,awards,surprise} from './office-stories.mjs?v=1';
import {retirementRecap} from './race-summary.mjs?v=office1';

const storageKey='rk-office-report-v1';
const member=p=>JSON.stringify([!!p.bot,p.name]);
const roster=s=>s.players.map(member);
export function streak(s){
 const last=s.history?.at(-1);
 if(!last||last.voided||last.winner==null)return 0;
 let n=0;
 for(let i=s.history.length-1;i>=0;i--){
  const t=s.history[i];
  if(t.voided||t.winner!==last.winner)break;
  n++;
 }
 return n;
}
export function winScene(s){
 const t=s.history?.at(-1);
 if(!t||t.voided||t.winner==null)return;
 const card=t.table.find(e=>e.seat===t.winner)?.card;
 if(streak(s)===3)return 'pile';
 if(card<52&&card%13<3&&t.table.some(e=>e.card<52&&e.card%13>card%13))return 'dump';
}

function read(){
 try{return JSON.parse(sessionStorage.getItem(storageKey))}catch{return null}
}
function save(book){
 try{sessionStorage.setItem(storageKey,JSON.stringify(book))}catch{/* Optional, tab-local only. */}
}
export function linkReplay(source,destination){
 const book=read();
 if(book?.code===source&&book.series)save({code:destination,previous:book.series});
}
export function nextSeries(previous,s,labels){
 const names=roster(s);
 if(s.spectating||s.forfeitEnd||s.agreedRetirement||s.players.some(p=>p.left)||new Set(names).size!==names.length)return null;
 const same=previous?.rows?.length===names.length&&names.every(key=>previous.rows.some(r=>r.key===key));
 return {games:(same?previous.games:0)+1,rows:s.players.map(p=>{
  const key=member(p),prior=same&&previous.rows.find(r=>r.key===key),title=labels.get(p.seat);
  return {key,title,pmRun:title==='만년 PM'?(prior?.pmRun||0)+1:0,retired:(prior?.retired||0)+Number(title==='퇴사 성공'),pm:(prior?.pm||0)+Number(title==='만년 PM')};
 })};
}
export function roundRecord(s,players,label){
 const rows=[];
 for(const p of players){
  const wins=[];
  let blocked=0;
  for(const t of s.history){
   if(t.voided)continue;
   const entry=t.table.find(e=>e.seat===p.seat);
   if(!entry)continue;
   if(t.winner===p.seat)wins.push(entry.card);
   if(t.silencedCall===p.seat||t.table.some(e=>e.holds===p.seat))blocked++;
  }
  const score=p.raceScore;
  const retired=p.out&&!p.left&&p.stress>=s.stressLimit;
  const recap=retired&&retirementRecap(s,p);
  const card=recap&&recap.trick.table.find(t=>t.seat===p.seat)?.card;
  const reason=retired?(Number.isInteger(card)?recap.number+'트릭 '+label(card)+' · '+recap.label:
   score?.teamBonus?'전원 적중 보상 포함':score?.excused?'초과 1승 인정':p.bid===0&&p.points===0?'0비딩 적중':'라운드 정산'):'';
  rows.push({...holdEvents(s,p),seat:p.seat,bid:p.bid,wins,blocked,miss:p.bid!==p.points&&!score?.excused,
   back:!p.out&&p.stress<s.stressLimit-1&&p.stress-score?.change===s.stressLimit-1,
   exit:reason&&reason+' · '+p.stress+'/'+s.stressLimit+'칸'});
 }
 return rows;
}
export function headline(s,rounds){
 const rows=rounds[s.round]||[];
 const name=row=>s.players[row.seat].name;
 const zero=rows.filter(r=>r.bid===0&&r.wins.length).sort((a,b)=>b.wins.length-a.wins.length)[0];
 const back=rows.find(r=>r.back);
 const miss=rows.find(r=>[0,1,2].every(i=>rounds[s.round-i]?.some(q=>q.seat===r.seat&&q.miss)));
 const blocked=rows.find(r=>r.blocked>=2);
 const exit=rows.find(r=>r.exit);
 if(back)return name(back)+', 퇴사 한 칸 앞에서 다시 짐 풀어';
 if(miss)return name(miss)+', 3라운드 연속 실적 예측 빗나가';
 if(zero)return name(zero)+', 업무 0건 선언 후 '+zero.wins.length+'건 수주';
 if(blocked)return name(blocked)+', 이번 라운드에만 보류·호출 차단 '+blocked.blocked+'회';
 if(exit)return name(exit)+', 사직서 수리… 빈자리엔 화분만';
 const top=rows.slice().sort((a,b)=>b.wins.length-a.wins.length)[0];
 if(top?.wins.length>=2)return name(top)+', 이번 라운드 업무 '+top.wins.length+'건 처리';
 if(rows.length&&rows.every(r=>!r.miss))return '이례적인 전원 적중… 보고서와 실적 일치';
 return '';
}
function handovers(s,rounds,label){
 const reports=[];
 for(const p of s.players){
  const rows=Object.entries(rounds).map(([n,list])=>[n,list.find(r=>r.seat===p.seat)]).filter(([,r])=>r);
  const exit=rows.find(([,r])=>r.exit);
  if(!exit)continue;
  const count=new Map();
  let blocked=0;
  for(const [,r] of rows){
   blocked+=r.blocked;
   for(const card of r.wins){
    const title=label(card);
    count.set(title,(count.get(title)||0)+1);
   }
  }
  const best=Math.max(0,...count.values());
  const names=[...count].filter(([,n])=>n===best).map(([title])=>title);
  const top=best?names.slice(0,2).join(' · ')+(names.length>2?' 외 '+(names.length-2)+'종':'')+' ('+(names.length>1?'각 ':'')+best+'승)':'없음';
  reports.push([p.name+' · '+exit[0]+'라운드 퇴사',exit[1].exit,'최다 승리 카드 · '+top,'보류·호출 차단을 당한 트릭 · '+blocked+'회']);
 }
 return reports;
}
export function officeReport(s,players,labels,label){
 if(!s.exitRace||s.agreedRetirement||s.forfeitEnd||!players.length)return;
 const stored=read();
 const book=stored?.code===s.code?stored:{code:s.code};
 const rounds=book.rounds??={};
 rounds[s.round]=roundRecord(s,players,label);
 if(s.phase==='end')book.series=nextSeries(book.previous,s,labels);
 save(book);
 return {relations:relationships(s,rounds),egg:surprise(s,rounds[s.round]),
  prizes:s.phase==='end'?awards(s,rounds):[],news:headline(s,rounds),reports:handovers(s,rounds,label),rounds:Object.keys(rounds).length,
  series:s.phase==='end'?book.series:null};
}

export function replayNotes(s){
 if(s.phase!=='lobby'||s.spectating||s.players.some(p=>p.left))return [];
 const book=read(),rows=book?.code===s.code&&book.previous?.rows;
 const names=roster(s);
 if(!rows||rows.length!==names.length||new Set(names).size!==names.length||!names.every(key=>rows.some(r=>r.key===key)))return [];
 const notes=[];
 for(const [title,text] of [['퇴사 성공','지난 경기 퇴사자가 재입사했습니다.'],['임원 등기','임원 등기 후 다시 신입으로 발령되었습니다.'],['만년 PM','만년 PM 3회 연속 달성. 근속 축하드립니다.']]){
  const staff=s.players.filter(p=>rows.some(r=>r.key===member(p)&&r.title===title&&(title!=='만년 PM'||r.pmRun===3)));
  if(staff.length)notes.push(staff.map(p=>p.name).join(' · ')+' — '+text);
 }
 return notes;
}
