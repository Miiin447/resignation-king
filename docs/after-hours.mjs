import {negativeStressStamp} from './race-summary.mjs?v=office1';
// Read the same public round participants and final titles as the score dialog.
export function scoredStaff(s){
 if(s.forfeitEnd||s.agreedRetirement)return [];
 return s.players.filter(p=>!p.left&&p.bid!=null&&s.history.some(h=>h.table.some(t=>t.seat===p.seat)));
}
export function closing(s,staff,labels,previous){
 if(!s.exitRace||!['score','end'].includes(s.phase)||s.timedOut||s.forfeitEnd||s.agreedRetirement||
    !staff.length||staff.some(p=>!p.raceScore||!Number.isInteger(p.bid)||!Number.isInteger(p.points)))return {};
 const mine=!s.spectating&&staff.find(p=>p.seat===s.me);
 const exits=staff.filter(p=>p.out&&p.stress>=s.stressLimit);
 const misses=staff.filter(p=>p.bid!==p.points&&!p.raceScore.excused);
 const alone=staff.length>=3&&misses.length===1?misses[0]:null;
 const perfect=staff.length>=3&&!misses.length;
 const title=s.phase==='end'&&s.outcomesV1&&mine?labels.get(mine.seat):null;
 const role=exits.includes(mine)?'exit':title==='만년 PM'?'pm':title==='임원 등기'?'director':undefined;
 const round=perfect?'perfect':alone?'alone':mine&&mine.bid===0&&mine.points===0?'zeroWin':undefined;
 let stamp;
 if(title==='팀장 진급')stamp='lead';
 if(mine&&previous&&s.phase==='score'){
  const before=previous.players[mine.seat];
  const ink=negativeStressStamp(s,mine);
  if(ink&&before&&ink!==negativeStressStamp(previous,before)){
   stamp=ink==='임원 후보'?'candidate':'employee';
  }
 }
 return {role,round,alone,exits,stamp};
}

export function endingMessages(s,labels){
 if(!s.exitRace||!s.outcomesV1||s.phase!=='end'||s.forfeitEnd||s.agreedRetirement||s.timedOut)return;
 const retired=s.players.filter(p=>!p.left&&labels.get(p.seat)==='퇴사 성공');
 const me=s.spectating?null:s.players[s.me];
 const former=retired.includes(me)?me:retired[0];
 if(former){
  const who=former===me||retired.length===1?former.name+'님':retired.length+'명';
  return [['경영지원팀','금일부로 '+who+'의 퇴사가 처리되었습니다.'],['대표','잠깐만요'],['대표','전화 좀 받아봐요']];
 }
 if(me&&!me.left&&labels.get(me.seat)==='임원 등기')
  return [['경영지원팀','임원 등기가 완료됐습니다.'],['대표','내일 아침 일곱 시에 봅시다.']];
 if(me&&!me.left&&labels.get(me.seat)==='만년 PM')
  return [['대표','아직 회사죠?'],['대표','그럼 내일 회의 자료만 부탁해요.']];
 return [['경영지원팀','이번 달 퇴사자 0명'],['대표','다들 회사가 좋은가 봐요.']];
}
