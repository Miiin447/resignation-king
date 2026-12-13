const signed=n=>n>0?'+'+n:String(n);
export const stressValue=n=>n<0?'−'+Math.abs(n):String(n);
export function negativeStressStamp(state,player){
 if(!state.balanceRulesV1||['lobby','end'].includes(state.phase)||player.out||player.left||player.stress>=0)return '';
 return player.stress<=-3?'임원 후보':'우수 직원';
}
const explained=n=>n===0?'0칸':(n>0?'+':'−')+Math.abs(n)+' ('+Math.abs(n)+'칸 '+(n>0?'증가':'감소')+')';

export function revisionReason(state,bid){
 return bid<0||bid>state.trickCount?'이번 라운드의 비딩 범위를 벗어나요.':'';
}

export function raceBreakdown(state,p,asRows=false){
 const {base,modifier,change,carried,blessingRecovery,eventBonus=0,excused,finalPressure,finalPressureApplied}=p.raceScore;
 const hit=p.bid===p.points||excused;
 const roundBased=p.bid===0&&(hit?state.bidRewardV1:state.bidErrorPenaltyV1);
 const parts=['비딩 기본 '+signed(base)+(asRows&&roundBased?' (0비딩 · '+state.round+'라운드)':'')];
 if(excused)parts.push('〈저한테 말씀 안 하셨는데요?〉로 초과 1승 인정');
 const effects=(state.history??[]).flatMap(t=>t.stressEffects??[]).filter(e=>e.seat===p.seat&&e.card!==65);
 const amounts=effects.length?effects.map(e=>e.amount):p.delta?[p.delta]:[];
 const inputs=amounts.map((n,i)=>(asRows&&effects[i]?(effects[i].card===undefined?'이벤트 ':'특수카드 '):'트릭 ')+signed(n));

 const carriedAmount=carried===-1?-1:Number(!!carried);
 if(carriedAmount)inputs.push('지난 이벤트 예약 '+(carriedAmount<0?'−1':'+1'));
 const appeasement=state.balanceRulesV1?(p.raceScore.appeasement??0):state.event.id===5?(state.rebalancedEvents?(p.bid>0?-1:0):1):0;
 if(hit&&appeasement)inputs.push('유화 정책 '+(appeasement<0?'−1':'+1'));
 if(eventBonus)inputs.push('정산 이벤트 '+signed(eventBonus));
 if(inputs.length){
  if(hit){
   const sum=amounts.reduce((a,b)=>a+b,0)+carriedAmount+appeasement+eventBonus;
   const lastTrickEvent=[14,31].includes(state.event.id);
   const last=state.history?.at(-1);
   // A last-trick winner cannot hit a zero bid. Only the PM opener can.
   const eventAwarded=state.event.id===31&&last?.table?.[0]?.seat===p.seat&&last.stressEffects?.some(effect=>
    effect.seat===p.seat&&effect.card===undefined&&effect.amount===1);
   const cap=state.bidRewardV1?(p.bid===0?state.round:state.fullBidRewardV1?Infinity:3):2;
   const capped=base+Math.sign(sum)>cap;
   parts.push(inputs.join(', ')+' → 합계 '+signed(sum)+' → 실제 보정 '+signed(modifier)+
    (capped&&(state.bidRewardV1||!lastTrickEvent)?' (상한 +'+cap+')':''));
   // A net +1 means removing this event would drop the signed correction to zero.
   if(eventAwarded&&capped&&sum===1&&modifier===0)parts.push('이벤트 +1 조건 충족 · 라운드 상한으로 추가 없음');
  }else parts.push(inputs.join(', ')+' → 비딩 실패로 미반영');
 }else if(modifier)parts.push('이벤트 보정 '+signed(modifier));
 if(p.raceScore.ownBothBonus)parts.push('첫·마지막 트릭 승리 +'+p.raceScore.ownBothBonus);
 if(finalPressure)parts.push('마지막 라운드 이벤트 −1 · 실제 '+(finalPressureApplied?'−1':
  (state.balanceRulesV1&&p.stress<0?'0 (음수 스트레스 유지)':'0 (최저 0칸)')));
 const printedBlessing=(state.history??[]).flatMap(t=>t.stressEffects??[])
  .filter(e=>e.seat===p.seat&&e.card===65).reduce((sum,e)=>sum-e.amount,0);
 if(printedBlessing||blessingRecovery){
  const amount=printedBlessing||blessingRecovery;
  const limited=state.deepGraceV1&&p.stress-(p.raceScore.teamBonus??0)===-6&&(blessingRecovery??0)<amount;
  parts.push('은총 효과 −'+amount+' ('+amount+'칸 감소) · 실제 '+(blessingRecovery?'−'+blessingRecovery:'0')+
   (limited?' (최저 −6칸)':''));
 }
 if(p.raceScore.stressFloorApplied!==undefined)parts.push('최저 '+stressValue(p.raceScore.stressFloorApplied)+'칸 적용');
 else if(!state.balanceRulesV1&&typeof p.stress==='number'&&p.stress-change>=0&&p.stress-change+base+modifier<0)parts.push('최저 0칸 적용');
 if(p.raceScore.teamBonus)parts.push('전원 적중 +1');
 parts.push('실제 스트레스 변화 '+explained(change));
 return asRows?parts:parts.join(' · ');
}

export function resignationReason(player){
 const score=player.raceScore;
 if(!score)return '';
 if(!Number.isInteger(player.bid)||!Number.isInteger(player.points))return '정산 '+signed(score.change)+'칸';
 const bid=player.bid+'비딩';
 const outcome=score.excused?'카드 효과로 적중':player.bid===player.points?'적중':'실패';
 return bid+' '+outcome+' · 기본 '+signed(score.base)+
  (score.teamBonus?' · 전원 적중 +1':'')+
  (score.ownBothBonus?' · 첫·마지막 트릭 +'+score.ownBothBonus:'')+
  (score.eventBonus&&score.modifier>0?' · 이벤트 보정 포함':'')+' · 실제 '+signed(score.change)+'칸';
}
export function retirementRecap(state,player){
 const score=player.raceScore;
 if(!score||!player.out||player.left||player.stress<state.stressLimit)return null;
 const history=state.history??[];
 if(score.ownBothBonus){
  const trick=history.at(-1);
  return trick?.winner===player.seat&&!trick.voided&&trick.table?.length?
   {trick,number:history.length,label:'이벤트 조건을 완성한 마지막 트릭'}:null;
 }
 if(!player.bid||score.excused||player.bid!==player.points||state.event?.id===9)return null;
 const wins=history.flatMap((trick,i)=>!trick.voided&&trick.winner===player.seat?[{trick,number:i+1}]:[]);
 if(wins.length!==player.bid||!wins.at(-1)?.trick.table?.length)return null;
 return {...wins.at(-1),label:'비딩 승수를 채운 트릭'};
}

export function preventedRetirement(state,p){
 const before=p.stress+(p.raceScore?.blessingRecovery??0);
 return !!state.exitRace&&!p.left&&p.stress<state.stressLimit&&before>=state.stressLimit;
}

export function settlementRanks(state){
 const groups=state.rankGroups??(state.phase==='end'&&state.winners.length?[state.winners]:[]);
 const rows=[];
 const ranked=new Set(groups.flat());
 for(const [index,group] of groups.entries()){
  const rank=rows.length+1;
  for(const seat of group)rows.push({player:state.players[seat],rank,tied:group.length>1,winner:index===0&&!state.agreedRetirement});
 }
 if(state.agreedRetirement)return rows;
 const remaining=state.players.filter(player=>!player.left&&!ranked.has(player.seat))
  .sort((a,b)=>(state.exitRace?b.stress-a.stress:a.stress-b.stress)||a.seat-b.seat);
 const active=remaining.filter(player=>!player.out);
 const offset=rows.length;
 let rank=0;
 for(const [index,player] of active.entries()){
  if(active[index-1]?.stress!==player.stress)rank=offset+index+1;
  const tied=active[index-1]?.stress===player.stress||active[index+1]?.stress===player.stress;
  rows.push({player,rank,tied,winner:false});
 }
 for(const player of remaining.filter(player=>player.out))rows.push({player,rank:null,tied:false,winner:false});
 return rows;
}

export function finalRankLabels(state,rows){
 const labels=new Map();
 if(state.phase!=='end'||!state.exitRace)return labels;
 rows??=settlementRanks(state);
 // A departure can also set out, so check the actual retirement threshold.
 const retired=player=>player.out&&player.stress>=state.stressLimit;
 const ranks=[...new Set(rows.filter(({player,rank})=>rank!==null&&!retired(player)).map(({rank})=>rank))];
 const executiveRank=ranks.at(-1);
 const leadRank=ranks.at(-2);
 for(const {player,rank} of rows){
  if(retired(player))labels.set(player.seat,'퇴사 성공');
  else if(rank!==null&&!state.agreedRetirement)labels.set(player.seat,rank===executiveRank?'임원 등기':rank===leadRank?'팀장 진급':'만년 PM');
 }
 return labels;
}
