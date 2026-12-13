// Display only what the current viewer's snapshot proves.
export function liveZeroBid(state){
 const me=state.players[state.me];
 if(state.phase!=='play'||state.spectating||!me||me.left||me.out||me.bid!==0||me.points!==0||
    (!state.exitRace&&!state.zeroBidRisk)||state.history.some(t=>!t.voided&&t.winner===me.seat))return '';
 const count=state.trickCount-state.history.length;
 if(!Number.isInteger(count)||count<=0)return '';
 const pending=state.event?.id===28&&!state.history.length;
 const base=state.exitRace&&!pending?(state.bidRewardV1?state.round:2):null;
 return '남은 '+count+'트릭'+(Number.isInteger(base)?' · 적중 기본 +'+base:'');
}

export function blockedReason(state,card,suits){
 if(state.phase!=='play'||state.me!==state.turn||!state.hand.includes(card)||state.legal.includes(card))return '';
 if(card===61&&state.hand.length>1&&!(state.table.at(-1)?.card<52))return '직전 카드가 일반 카드여야 복사할 수 있어요.';
 const lead=state.table.find(t=>t.card<52)?.card;
 const family=Math.floor(lead/13);
 if(card<52&&suits[family]&&Math.floor(card/13)!==family&&state.event?.id!==10&&
    state.hand.some(c=>Math.floor(c/13)===family))return '선도 수트 ‘'+suits[family]+'’를 따라야 해요.';
 return '지금은 낼 수 없는 카드예요.';
}

export function triggeredEffects(trick,state){
 if(!trick||trick.voided)return [];
 // This bonus is awarded at settlement, not recorded as a provisional modifier.
 if(state?.event?.id===34&&['score','end'].includes(state.phase)&&state.history.at(-1)===trick&&
    state.players[trick.winner]?.raceScore?.ownBothBonus===2&&trick.table.some(t=>t.seat===trick.winner))
  return [{seat:trick.winner,amount:2,settled:true}];
 return (trick.stressEffects??[]).filter(e=>e.card===undefined&&Number.isFinite(e.amount)&&e.amount!==0&&
  trick.table.some(t=>t.seat===e.seat));
}

export function bidResult(state,player){
 const {bid,points,actualWins,raceScore}=player;
 if(!Number.isInteger(bid)||!Number.isInteger(points))return '비딩 정산 정보 없음';
 const wins=Number.isInteger(actualWins)&&actualWins!==points?'실제 '+actualWins+'승 · 환산 '+points+'승':
  (state.event?.id===9&&actualWins===undefined?'정산 ':'')+points+'승';
 const diff=points-bid;
 const verdict=raceScore?.excused?'카드 효과로 적중':diff?Math.abs(diff)+'승 '+(diff>0?'초과':'부족'):'적중';
 return bid+'비딩 · '+wins+' → '+verdict;
}
