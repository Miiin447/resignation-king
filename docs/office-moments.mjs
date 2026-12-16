const settled=s=>['score','end'].includes(s.phase)&&!s.forfeitEnd&&!s.agreedRetirement;
const active=s=>s.players.filter(p=>!p.out&&!p.left);
export const captions={
 refusal:'근데 이거 누가 하죠?',
 nobody:'업무 담당자가 없습니다. 전 직원이 참조로만 등록되었습니다.',
 handoff:'아, 가시기 전에 이것도 좀…',
 copy:'내용은 동일하지만 제가 작성했습니다.',
 shutdown:'저장하지 않고 종료하시겠습니까? → 예'
};
const stories={
 miss:'금일 회의 참석자 전원이 서로 다른 내용을 이해했습니다.',
 sweep:'업무 분장이 한 사람에게 집중되었습니다.',
 exit:'인수인계받을 사람이 인수인계 중입니다.',
 return:'회사에 뼈를 묻겠다던 직원이 퇴사했습니다.'
};
export function officeMoment(before,s){
 if(!s.event||!s.exitRace||s.agreedRetirement||s.forfeitEnd||s.round!==before.round||s.code!==before.code)return;
 const revision=s.event.id===28&&s.trickCount>1;
 const published=revision?before.phase==='bid-revision'&&s.phase==='play':
  before.phase==='bid'&&(s.phase==='play'||s.phase==='choose'&&s.bidBeforeTransfer);
 if(published){
  const staff=active(s),zeros=staff.filter(p=>p.bid===0);
  if(zeros.length>=3&&staff.every(p=>Number.isInteger(p.bid)))return zeros.length===staff.length?'nobody':'refusal';
 }
 const last=s.history.at(-1);
 if(!last)return;
 const resolved=s.history.length===before.history.length+1;
 if(resolved&&last.voided&&last.table.some(t=>t.card===59))return 'shutdown';
 if(last.voided)return;
 const p=s.players[last.winner],win=last.table.find(t=>t.seat===last.winner);
 if(!p||!win)return;
 if((resolved||before.phase==='teams-review')&&settled(s)&&s.history.length===s.trickCount&&
    p.bid>0&&p.raceScore&&!p.raceScore.excused&&p.points>p.bid&&
    (last.pointsBefore??(resolved?before.players[p.seat].points:null))===p.bid)return 'handoff';
 if(resolved&&win.card===61&&Number.isInteger(win.copiedCard)&&
    last.table.some(t=>t.card===win.copiedCard&&!last.table.some(x=>x.holds===t.seat)))return 'copy';
}

export function officeOptions(s){
 return [s.peerReview?'익명 다면평가 · 재직자 6명 모두 사람일 때':'',s.teamReward?'전원 적중 시 각자 +1':''].filter(Boolean).join(' / ');
}
export function reviewChoice(s,draft){
 const staff=active(s);
 if(!s.peerReview||staff.length!==6||staff.some(p=>p.bot)||s.me===null)return;
 const select=document.createElement('select');
 select.className='office-review';
 select.setAttribute('aria-label','비딩 실패 예상 · 익명 · 보상 없음');
 select.add(new Option('익명 다면평가 · 건너뛰기',''));
 for(const p of staff)if(p.seat!==s.me)select.add(new Option(p.name+' · 실패 예상',p.seat));
 select.value=draft.review??'';
 select.onchange=()=>{draft.review=select.value===''?undefined:Number(select.value)};
 return select;
}

// Device-only record. Never send picks or their outcomes to a peer or a server.
const recordKey=s=>'office-pick:'+s.code+':'+(s.me??'watch');
function record(s){
 try{return JSON.parse(localStorage.getItem(recordKey(s))||'{}')}catch{return {}}
}
function save(s,data){
 try{localStorage.setItem(recordKey(s),JSON.stringify(data));return true}catch{return false}
}
export function watchPick(s){
 if(!s.exitRace||!(s.spectating||s.players[s.me]?.out)||s.phase!=='play')return;
 const data=record(s),pick=data[s.round];
 const revision=s.event.id===28&&s.trickCount>1;
 const open=!s.table.length&&s.history.length===(revision?1:0);
 if(!open&&pick===undefined)return;
 const box=document.createElement('div');
 box.className='watch-pick';
 const label=seat=>seat===-1?'아무도 없음':s.players[seat]?.name;
 const show=seat=>box.replaceChildren('내 몰래 예측 · '+label(seat));
 if(pick!==undefined)show(pick.seat);
 else{
  box.append('이번에 비딩을 맞힐 사람은? ');
  for(const seat of [...active(s).map(p=>p.seat),-1]){
   const button=document.createElement('button');
   button.type='button';
   button.textContent=label(seat);
   button.onclick=()=>{
    if(!box.isConnected)return;
    const latest=record(s);
    latest[s.round]??={seat};
    if(!save(s,latest)){box.replaceChildren('이 기기에는 예측을 저장할 수 없어요.');return}
    show(latest[s.round].seat);
   };
   box.append(button);
  }
 }
 return box;
}
// Use only this round's scored participants. The final office story may refer to an earlier round.
export function missedByAll(players){
 return players.length>=3&&players.every(p=>Number.isInteger(p.bid)&&Number.isInteger(p.points)&&
  p.bid!==p.points&&!p.raceScore?.excused);
}
export function officeLines(s){
 if(!settled(s))return [];
 const lines=[];
 if(s.phase==='end'&&stories[s.officeStory])lines.push('사내 일화 · '+stories[s.officeStory]);
 const played=p=>s.history.some(t=>t.table.some(e=>e.seat===p.seat));
 if(s.players.some(p=>played(p)&&p.raceScore?.teamBonus))lines.push('전원 적중! 재직자 모두 스트레스 +1');
 const review=s.reviewResult;
 if(review)lines.push('다면평가 · '+s.players[review.seat].name+' 실패 예상 '+review.count+'명 → '+(review.hit?'비딩 적중!':'비딩 실패'));
 const data=record(s),pick=data[s.round];
 if(pick&&(s.spectating||s.players[s.me]?.out&&!played(s.players[s.me]))){
  const hits=s.players.filter(p=>played(p)&&p.raceScore&&!p.left&&(p.bid===p.points||p.raceScore.excused));
  if(pick.hit===undefined){
   pick.hit=pick.seat===-1?!hits.length:hits.some(p=>p.seat===pick.seat);
   save(s,data);
  }
  const tries=Object.values(data).filter(x=>typeof x.hit==='boolean');
  const success=s.spectating?'성공! 역시 밖에서 보니까 잘 보이네요.':'성공! 역시 퇴사하니까 회사가 잘 보이네요.';
  lines.push('몰래 예측 '+(pick.hit?success:'실패 · 다음 기회에!')+
   ' ('+tries.filter(x=>x.hit).length+'/'+tries.length+')');
 }
 return lines;
}

// Select one line per public event. A void cancels the hold, and a
// provisional bid or previous round's retirement is never a new miss.
export function voiceFor(s,broken,moment,resolved,scored=false){
 if(s.agreedRetirement||s.forfeitEnd||s.timedOut)return;
 if(broken)return 'zero';
 if(!s.exitRace)return;
 if(moment==='handoff'||moment==='nobody'||moment==='refusal')return moment;
 const last=s.history.at(-1);
 if(!last)return;
 if((resolved||scored)&&settled(s)&&missedByAll(s.players.filter(p=>!p.left&&last.table.some(e=>e.seat===p.seat))))return 'miss';
 if(!resolved)return;
 if(last.voided)return last.table.some(e=>e.card===59)?'clock':undefined;
 if(last.table.some(e=>e.card===62&&Number.isInteger(e.holds)&&last.table.some(t=>t.seat===e.holds&&t.card<52)))return 'hold';
}
