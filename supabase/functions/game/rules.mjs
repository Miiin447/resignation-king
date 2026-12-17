export const suits = ['AI','수작업','간식','회의'];
export const specials = ['연차','대표 직통 호출','업무 지시 캡처','기적의 칼퇴근','저한테 말씀 안 하셨는데요?','최종_진짜최종','그 건은 보류할게요','저희 회사가 하겠습니다','팀즈 좀 봐주세요','권영찬 선생님의 은총'];
export const KWON_BLESSING_CARD=65;
export const BID_FEEDBACK_EVENT=28, AI_INDEPENDENCE_EVENT=29, SAME_OPENER_EVENT=30;
export const AFTER_HOURS_EVENT=31, LEAVE_PRESSURE_EVENT=32, EXTRA_WORK_EVENT=33, OWN_BOTH_EVENT=34;
const BID_REVISION_MS=20_000;
const MISSED_INSTRUCTIONS_CARD=60;
const BID_MISS_FLOOR=-5;
const DEEP_GRACE_FLOOR=-6;
const MEETING_EVENT=9, SILENCE_CALL_EVENT=15;
export const events = [
 ['AI 절대주의','AI가 으뜸패'],
 ['인간의 사고력','수작업이 으뜸패'],
 ['오늘은 기분이 좋습니다','간식이 으뜸패'],
 ['긴급 전사회의','회의가 으뜸패'],
 ['예상치랑 왜 다르죠?','비딩 오차 벌점 2배'],
 ['유화 정책','비딩 적중 시 스트레스 1 회복'],
 ['방향성이 바뀌었습니다','낮은 숫자가 높은 숫자를 이깁니다'],
 ['AI 구독 만료','AI로 승리할 때마다 스트레스 +1'],
 ['오전과 오후가 다릅니다','앞 절반(올림)은 AI, 나머지는 수작업이 으뜸패.'],
 ['회의를 위한 회의','회의로 이기면 비딩 정산에서 2번으로 계산해요. 각 참가자의 환산 승수는 이번 라운드 전체 트릭 수까지만 인정돼요.'],
 ['자율적으로 하세요','으뜸패 없이 아무 수트나 낼 수 있습니다'],
 ['조직개편','모두 비딩을 확정한 뒤 오른쪽 직원에게 카드 한 장을 동시에 전달해요. 비딩은 그대로예요.'],
 ['일찍 끝났으면 이것도','첫 트릭 승자 스트레스 +1'],
 ['선택과 집중','비딩 전에 각자 한 장 공개'],
 ['오늘 안에 해주세요','마지막 트릭 승자 스트레스 +2'],
 ['제가 언제 그랬죠?','업무 지시 캡처의 호출 방어 무효'],
 ['있네? 먹어볼까?','간식으로 승리할 때마다 스트레스 +1'],
 ['냉장고 습격','간식끼리는 낮은 숫자가 승리'],
 ['부스러기의 역습','다른 직원이 간식을 낸 트릭을 간식 이외의 카드로 이기면 스트레스 +2. 직원마다 라운드에 한 번.'],
 ['쓰레기는 그대로','첫 트릭과 마지막 트릭 승자 스트레스 +1'],
 ['영원히 승인되지 않는 연차','연차로 패배할 때마다 스트레스 +1'],
 ['업무 재분배','비딩 초과 달성 시 스트레스 +1'],
 ['과자 파티','간식이 으뜸패, 간식으로 승리할 때마다 스트레스 +1'],
 ['평화로운 출장','추가 규칙 없이 진행합니다'],
 ['화장실 사용 불가','같은 직원이 두 트릭을 연속으로 이기면 스트레스 +1. 직원마다 라운드에 한 번만 적용돼요.'],
 ["아까 '대충'이라고 하셨죠?",'트릭 2위는 스트레스 +1. 직원마다 라운드에 한 번만 적용돼요. 패배형 카드와 보류된 카드는 순위에서 제외해요.'],
 ['그렇게 하시면 안 돼요','이번 라운드에서 비딩 벌점이 가장 큰 직원은 스트레스 +1. 동점자는 모두 적용하고, 최고 벌점이 0이면 적용하지 않아요.'],
 ['스테이플러 수집가','수작업으로 트릭을 이길 때마다 다음 선을 오른쪽 재직자에게 넘겨요. 마지막 트릭은 제외.'],
 ['피드백은 AI로','첫 트릭 후 각자 비딩을 한 번 유지하거나 ±1 수정합니다. 동시에 처리하고, 20초 안에 고르지 않으면 유지합니다.'],
 ['AI에게 끌려다니지 마세요','AI가 선도 수트일 때 AI 카드가 있어도, 라운드에 한 번 다른 일반 수트를 낼 수 있습니다.'],
 ['넵. 넵. 넵.','첫 3트릭은 라운드의 첫 선 플레이어가 시작합니다. 4번째 트릭부터는 직전 트릭 승자가 시작합니다.'],
 ['여러분은 PM입니다. 주인의식을 가지세요.','마지막 트릭을 시작한 사람이 비딩을 맞히면 스트레스 +1 보정. 라운드 스트레스 증가 상한은 +2칸이에요.'],
 ['연차가 너무 많아요','정산 직전 스트레스가 가장 낮은 재직자 중 비딩을 맞힌 사람은 스트레스 +1. 최저치 동률이면 조건을 만족한 모두에게 적용해요.'],
 ['숨 쉴 틈이 있으면 일을 안 했다는 겁니다','비딩을 맞힌 재직자 중 트릭을 가장 많이 이긴 사람은 스트레스 +1. 0승은 제외하며, 공동 최다승이면 모두에게 적용해요.'],
 ['이번 건은 제가 할게요','2라운드부터 등장해요. 첫 트릭과 마지막 트릭을 모두 이긴 사람은 비딩 결과와 관계없이 정산 때 스트레스 +2. 무효 트릭은 승리로 세지 않아요.']
];
export const raceEvents={
 4:'비딩을 맞히면 이번 라운드 스트레스 +1.',
 5:'비딩을 맞히면 스트레스 +1.',
 7:'AI로 트릭을 이길 때마다 스트레스 +1.',
 12:'첫 트릭 승자는 스트레스 +1.',
 14:'마지막 트릭 승자가 비딩을 맞히면 스트레스 +1 보정. 라운드 스트레스 증가 상한은 +2칸이에요.',
 16:'간식으로 트릭을 이길 때마다 스트레스 +1.',
 18:'다른 직원이 간식을 낸 트릭을 간식 이외의 카드로 이기면 스트레스 +1. 직원마다 라운드에 한 번.',
 19:'첫 트릭과 마지막 트릭 승자는 각각 스트레스 +1. 트릭이 하나면 한 번만 적용돼요.',
 20:'연차로 트릭에서 질 때마다 스트레스 +1.',
 21:'비딩보다 많이 이긴 직원은 스트레스 −1 예약. 다음 라운드에 비딩을 맞히면 스트레스에 반영해요.',
 22:'간식이 으뜸패예요. 간식으로 트릭을 이길 때마다 스트레스 +1.',
 24:'두 트릭을 연속으로 이기면 스트레스 +1. 직원마다 라운드에 한 번만 적용돼요.',
 25:'트릭 2위는 스트레스 +1. 직원마다 라운드에 한 번만 적용돼요. 패배형 카드와 보류된 카드는 제외해요.',
 26:'비딩 오차가 가장 큰 직원 모두 스트레스 +1 예약. 다음 라운드에 비딩을 맞히면 스트레스에 반영해요. 전원 적중하면 효과가 없어요.'
};
export const rebalancedRaceEvents={
 5:'0보다 큰 비딩을 맞히면 정산 때 스트레스 −1을 보정해요.',
 26:'비딩 오차가 가장 큰 직원 모두 스트레스 −1 예약. 바로 다음 라운드에 비딩을 맞히면 반영해요. 전원 적중하면 효과가 없어요.'
};
export const fullBidRewardRaceEvents={
 14:'마지막 트릭 승자가 비딩을 맞히면 기본 스트레스 증가량에 +1을 보정해요.',
 31:'마지막 트릭을 시작한 사람이 비딩을 맞히면 스트레스 +1 보정. 0 비딩은 라운드 번호만큼까지 올라요.'
};
export const bidRewardRaceEvents={
 14:'마지막 트릭 승자가 비딩을 맞히면 스트레스 +1 보정. 일반 비딩은 한 라운드에 최대 +3칸이에요.',
 31:'마지막 트릭을 시작한 사람이 비딩을 맞히면 스트레스 +1 보정. 일반 비딩은 최대 +3칸, 0 비딩은 라운드 번호만큼만 올라요.'
};
export const balanceRaceEvents={
 5:'1 이상 비딩을 맞힌 재직자 중 정산 전 스트레스가 가장 높은 사람은 스트레스 −1 보정. 동률이면 모두 적용해요.',
 9:'2라운드부터 등장해요. 회의로 이기면 비딩 정산에서 두 번으로 계산하며, 이번 라운드 전체 트릭 수까지만 인정해요.',
 15:'유효한 트릭에 처음 낸 대표 직통 호출 한 장은 우선권을 잃어요. 이후 호출은 정상이고 업무 지시 캡처로 막을 수 있어요.'
};
export const lastRoundPressureEvents={
 21:'비딩보다 많이 이긴 재직자는 이번 정산에서 스트레스 −1. 최저 0칸이에요.',
 26:'비딩 오차가 가장 큰 재직자 모두 이번 정산에서 스트레스 −1. 전원 적중하면 적용하지 않아요. 최저 0칸이에요.'
};
export const legacyRaceEvents={
 ...raceEvents,
 4:'비딩에 실패하면 이번 라운드 스트레스 −1.',
 21:'비딩보다 많이 이기면 이번 라운드 스트레스 −1.',
 26:'이번 라운드에서 비딩 오차가 가장 큰 직원 모두 스트레스 −1. 전원 적중하면 효과가 없어요.'
};
export const deck = Array.from({length:KWON_BLESSING_CARD+1},(_,i)=>i).filter(c=>c!==53 && c!==54);
const deckWithoutBlessing=deck.filter(c=>c!==KWON_BLESSING_CARD);
export const suit = c => c < 52 ? Math.floor(c/13) : -1;
const kind = c => c<52 ? -1 : c<55 ? 0 : c<57 ? 1 : c<59 ? 2 : c-56;
export const label = c => c<52 ? suits[suit(c)]+' '+(c%13+1) : specials[kind(c)];
function requireRule(ok,msg){if(!ok) throw new Error(msg)}
function shuffle(list){
 const a=[...list];
 for(let i=a.length-1;i>0;i--){
  const n=i+1, bound=2**32-(2**32%n);
  let v;
  do {v=crypto.getRandomValues(new Uint32Array(1))[0]} while(v>=bound);
  const j=v%n;
  [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}
function stressLimit(state){
 // Preview in the lobby. The first deal freezes the target for the whole match.
 if(state.phase==='lobby'&&state.exitRace&&state.balanceRulesV1){
  const base=state.mode==='short'?4:6;
  return state.players.length>=5?base+1:base;
 }
 return state.stressLimit??(state.round>0?10:state.mode==='short'?3:5);
}
export const roundLimit = state => state.maxRounds??(state.mode==='short'?(state.round>0?3:5):10);
const handSize = state => state.handGrowth ? state.round : 5;
const boundedBids = state => state.boundedBids===true||
 (state.phase==='bid'&&state.event===9&&active(state).every(p=>p.bid===null));
const bidMaximum = state => handSize(state)*(state.event===9&&!boundedBids(state)?2:1);
const quoteEventIds=[AFTER_HOURS_EVENT,LEAVE_PRESSURE_EVENT,EXTRA_WORK_EVENT];
export const isQuoteEvent=id=>quoteEventIds.includes(id);
export function room(mode='standard',exitRace=false,carryPressure=false){return {mode,...(exitRace?{exitRace:true,...(carryPressure?{carryPressure:true}:{})}:{}),phase:'lobby',round:0,players:[],order:[],table:[],history:[],winners:[],remaining:shuffle(Array.from({length:AFTER_HOURS_EVENT},(_,i)=>i))}}
const active = s => s.players.filter(p=>!p.out);
const avatarLimits={gender:2,hair:5,face:4,glasses:2,hairColor:4,outfit:4};
function normalizeAvatar(value){
 if(value==null||value.gender===2)return null;
 requireRule(typeof value==='object' && !Array.isArray(value),'아바타 설정을 확인하세요.');
 const options=Object.entries(avatarLimits);
 requireRule(options.every(([key,max])=>Number.isInteger(value[key])&&value[key]>=0&&value[key]<max),'아바타 설정을 확인하세요.');
 return Object.fromEntries(options.map(([key])=>[key,value[key]]));
}
function join(s,uid,name,avatar){
 if(s.players.some(p=>p.uid===uid))return;
 requireRule(s.phase==='lobby' && s.players.length<6,'참가 가능한 대기실이 아닙니다.');
 requireRule(typeof name==='string' && name.trim().length>=1 && name.trim().length<=12,'별명을 1~12자로 입력하세요.');
 s.players.push({uid,seat:s.players.length,name:name.trim(),avatar:normalizeAvatar(avatar),stress:0,out:false,hand:[],bid:null,choice:null,points:0,delta:0});
}
const followupEvents=new Set([8,24,27,BID_FEEDBACK_EVENT,SAME_OPENER_EVENT,OWN_BOTH_EVENT]);
function drawEvent(s){
 const index=s.remaining.findLastIndex(id=>handSize(s)>1||
  (!followupEvents.has(id)&&!(s.balanceRulesV1&&id===MEETING_EVENT)));
 return index<0&&!s.remaining.length?undefined:index<0?23:s.remaining.splice(index,1)[0];
}
function dealSharedSpecials(s, playerCount){
 const used = new Set(s.playedSpecials);
 const available = deckWithoutBlessing.filter(card=>!used.has(card));
 const shuffled = shuffle(available);
 const count = playerCount * handSize(s);
 const dealt = shuffled.slice(0,count);
 // Ensure the independent blessing slot can never displace another special.
 if(dealt.every(card=>card>=52))dealt[count-1]=shuffled.find(card=>card<52);
 if(s.round===s.blessingRound&&!used.has(KWON_BLESSING_CARD)){
  const regularSlots=dealt.flatMap((card,i)=>card<52?[i]:[]);
  const regularSlot=shuffle(regularSlots)[0];
  dealt[regularSlot]=KWON_BLESSING_CARD;
  available.push(KWON_BLESSING_CARD);
 }
 const distributed = new Set(dealt);
 s.undealtCards=available.filter(card=>!distributed.has(card));
 return dealt;
}
function deal(s){
 s.maxRounds=roundLimit(s);
 s.stressLimit=stressLimit(s);
 s.zeroBidRisk=true;
 s.boundedBids=true;
 s.immediateAccuracyBonus=true;
 delete s.scoreUntil;
 delete s.scoreConfirmed;
 delete s.bidRevisionUntil;
 delete s.reviewCounts;
 delete s.reviewResult;
 s.round++;
 const players=active(s);
 let cards;
 if(s.specialCardsV3)cards=dealSharedSpecials(s,players.length);
 else{
  const includeBlessing=s.blessingCard&&(!s.rebalancedBlessing||crypto.getRandomValues(new Uint8Array(1))[0]<128);
  cards=shuffle(includeBlessing?deck:deckWithoutBlessing);
 }
 s.event=drawEvent(s);
 for(const p of players){
  Object.assign(p,{hand:cards.splice(0,handSize(s)),points:0,bid:null,choice:null,delta:0});
  delete p.raceScore;
  delete p.bidRevision;
  delete p.aiIndependenceUsed;
 }
 const start=s.leader===undefined?(s.exitRace?shuffle(players)[0].seat:0):(s.leader+1)%s.players.length;
 const first=players.findIndex(p=>p.seat>=start);
 const i=Math.max(0,first);
 s.order=[...players.slice(i),...players.slice(0,i)].map(p=>p.seat);
 s.leader=s.order[0]; s.turn=s.leader; s.trick=1; s.table=[]; s.history=[]; s.revealed=[];
 s.phase=s.event===13||(s.event===11&&!s.bidBeforeTransfer)?'choose':'bid';
}
export function legal(s,p){
 const lead=s.table.map(t=>suit(t.card)).find(x=>x>=0);
 const free=s.event===10 || lead===undefined || !p.hand.some(c=>suit(c)===lead);
 const independent=s.event===AI_INDEPENDENCE_EVENT && lead===0 && !p.aiIndependenceUsed;
 const canCopy=s.table.at(-1)?.card<52;
 return p.hand.filter(c=>(free || independent || suit(c)===lead || c>=52) && (c!==61 || canCopy || p.hand.length===1));
}
function leadSuit(table){
 return table.map(entry=>suit(entry.card)).find(family=>family>=0);
}
function effectiveSuit(entry,lead){
 return entry.card===63?(lead??-1):suit(entry.copiedCard??entry.card);
}
function regularStrength(family,number,lead,trump,event){
 const reversed=event===6||(event===17&&family===2);
 return (family===trump?50:family===lead?30:1)+(reversed?14-number:number);
}
function trumpSuit(event,trick,trickCount=5){
 return event<4?event:event===22?2:event===8?(trick<=Math.ceil(trickCount/2)?0:1):-1;
}
function callPolicy(s){
 if(s.event!==SILENCE_CALL_EVENT||!s.balanceRulesV1)return;
 return s.history.some(result=>result.silencedCall!==undefined)?'normal':'silence-first';
}
function silencedCall(table,policy){
 return policy==='silence-first'?table.find(entry=>kind(entry.card)===1):undefined;
}
function rankTrick(table,event,trick,trickCount,policy){
 const lead=leadSuit(table);
 const trump=trumpSuit(event,trick,trickCount);
 const silenced=silencedCall(table,policy);
 const call=table.some(t=>t!==silenced&&kind(t.card)===1);
 function rank(entry){
  const c=entry.copiedCard??entry.card;
  if(c===KWON_BLESSING_CARD)return -1; // Even a trick with only losing specials goes to someone else.
  if(kind(c)===2&&call&&(event!==SILENCE_CALL_EVENT||policy!==undefined))return 100;
  if(kind(c)===1)return entry===silenced?0:90;
  const family=effectiveSuit(entry,lead);
  if(family<0)return 0;
  return regularStrength(family,entry.card===63?14:c%13+1,lead,trump,event);
 }
 const held=new Set(table.filter(entry=>entry.holds!==undefined).map(entry=>entry.holds));
 return table.filter(entry=>!held.has(entry.seat))
  .map((entry,index)=>({entry,index,strength:rank(entry),copied:entry.copiedCard!==undefined}))
  .sort((a,b)=>b.strength-a.strength||Number(b.copied)-Number(a.copied)||(a.copied?b.index-a.index:a.index-b.index));
}
export function winning(table,event,trick,trickCount,policy){
 return rankTrick(table,event,trick,trickCount,policy)[0].entry;
}
export function advanceSettlement(s,now){
 if(s.phase!=='score'||s.awaitingSurvivor!==undefined)return false;
 const players=active(s).filter(p=>!p.left);
 if(players.every(p=>s.scoreConfirmed?.includes(p.seat))||s.scoreUntil<=now){
  deal(s);
  return true;
 }
 if(s.scoreUntil===undefined){
  s.scoreUntil=now+30_000;
  return true;
 }
 return false;
}
function blessingRecovery(s,seat){
 return (s.history??[]).reduce((sum,trick)=>sum-((trick.stressEffects??[]).find(effect=>effect.card===KWON_BLESSING_CARD&&effect.seat===seat)?.amount??0),0);
}
function finishGame(s){
 delete s.teamsReview;
 delete s.undealtCards;
 for(const player of s.players)delete player.pendingPressure;
 s.phase='end';
}
function finishRace(s){
 s.winners=s.rankGroups?.[0]??[];
 finishGame(s);
}
function rankRemaining(s,players){
 const groups=Map.groupBy(players,p=>p.stress);
 for(const stress of [...groups.keys()].sort((a,b)=>b-a)){
  (s.rankGroups??=[]).push(groups.get(stress).map(p=>p.seat));
 }
 finishRace(s);
}
function countActualWins(s){
 const counts=new Map();
 for(const trick of s.history??[]){
  if(!trick.voided&&Number.isInteger(trick.winner))counts.set(trick.winner,(counts.get(trick.winner)??0)+1);
 }
 return counts;
}
function ownBothWinner(s){
 if(!s.outcomesV1||s.event!==OWN_BOTH_EVENT||handSize(s)<2||s.history.length!==handSize(s))return;
 const first=s.history[0], last=s.history.at(-1);
 if(!first.voided&&!last.voided&&Number.isInteger(first.winner)&&first.winner===last.winner)return first.winner;
}
function settleRace(s,players){
 const accuracyBonus=s.event===4&&s.carryPressure&&s.immediateAccuracyBonus;
 const excusedSeats=new Set();
 if(s.cardRulesV2){
  for(const trick of s.history??[]){
   if(trick.voided||!Number.isInteger(trick.winner))continue;
   const entry=trick.table?.find(play=>play.card===MISSED_INSTRUCTIONS_CARD&&play.seat!==trick.winner);
   if(entry)excusedSeats.add(entry.seat);
  }
 }
 const excused=p=>excusedSeats.has(p.seat)&&p.bid>0&&p.points===p.bid+1;
 const errorFor=p=>excused(p)?0:Math.abs(p.bid-p.points);
 const shared=s.teamReward&&players.length>=2&&players.every(p=>Number.isInteger(p.bid)&&!errorFor(p));
 const appeasedStress=s.balanceRulesV1&&s.event===5?
  Math.max(-Infinity,...players.filter(p=>p.bid>0&&errorFor(p)===0).map(p=>p.stress)):null;
 const highestError=s.event===26?Math.max(0,...players.map(errorFor)):0;
 const lowestStress=s.event===LEAVE_PRESSURE_EVENT?Math.min(...players.map(p=>p.stress)):null;
 const actualWins=s.cardRulesV2&&s.event===EXTRA_WORK_EVENT?countActualWins(s):null;
 const winsFor=p=>actualWins?(actualWins.get(p.seat)??0):p.points;
 const mostAccurateWins=s.event===EXTRA_WORK_EVENT?Math.max(0,...players.filter(p=>errorFor(p)===0).map(winsFor)):0;
 const lastRoundPressure=s.cardRulesV2&&s.round>=roundLimit(s)?lastRoundPressureEvents[s.event]:undefined;
 const negativeFloor=s.deepGraceV1?DEEP_GRACE_FLOOR:BID_MISS_FLOOR;
 const doubleWinner=ownBothWinner(s);
 for(const p of players){
  const error=errorFor(p);
  const miss=s.bidErrorPenaltyV1?(p.bid===0?-s.round:-error):(s.allBidMissV1||p.bid===0?-1:0);
  const reward=s.bidRewardV1?(p.bid===0?s.round:s.fullBidRewardV1?p.bid:Math.min(3,p.bid)):p.bid===0?2:1;
  const base=error?miss:reward;
  const missedEvent=(s.event===4&&!accuracyBonus)||(s.event===21&&p.points>p.bid)||(highestError>0&&error===highestError);
  const carried=s.carryPressure&&p.pendingPressure?(p.pendingPressure===-1?-1:1):0;
  const eventBonus=!error&&(accuracyBonus||p.stress===lowestStress||(mostAccurateWins>0&&winsFor(p)===mostAccurateWins));
  const appeasement=s.event!==5?0:s.balanceRulesV1?
   (p.bid>0&&!error&&p.stress===appeasedStress?-1:0):s.rebalancedEvents?(p.bid>0?-1:0):1;
  const correction=Math.sign(p.delta+carried+appeasement+Number(eventBonus));
  const legacyMissPenalty=!s.carryPressure&&missedEvent;
  const gainLimit=s.bidRewardV1?(p.bid===0?s.round:s.fullBidRewardV1?Infinity:3):2;
  const combined=error?Math.min(base,legacyMissPenalty?-1:0):Math.min(gainLimit,base+correction);
  if(s.carryPressure){
   const reserve=error>0&&missedEvent&&s.round<roundLimit(s);
   const negativeReserve=(s.event===21&&s.redistributionPenalty)||(s.event===26&&s.rebalancedEvents);
   p.pendingPressure=reserve&&(negativeReserve?-1:true);
  }
  const before=p.stress;
  const finalPressure=lastRoundPressure&&error>0&&missedEvent?-1:0;
  const floor=s.balanceRulesV1?
   (error>0&&(s.allBidMissV1||p.bid===0)?negativeFloor:Math.min(0,before)):finalPressure?Math.min(0,before):0;
  const beforeRecovery=Math.max(floor,before+combined);
  const finalPressureApplied=finalPressure&&beforeRecovery>0?-1:0;
  const ownBothBonus=p.seat===doubleWinner?2:0;
  const afterPressure=beforeRecovery+finalPressureApplied+ownBothBonus;
  const graceFloor=s.deepGraceV1?negativeFloor:0;
  const recovery=Math.min(Math.max(0,afterPressure-graceFloor),blessingRecovery(s,p.seat));
  p.stress=afterPressure-recovery+Number(!!shared);
  p.raceScore={base,...(shared?{teamBonus:1}:{}),modifier:combined-base,change:p.stress-before,...(ownBothBonus?{ownBothBonus}:{}),...(excused(p)?{excused:true}:{}),...(s.balanceRulesV1&&appeasement?{appeasement}:{}),...(s.balanceRulesV1&&beforeRecovery>before+combined?{stressFloorApplied:floor}:{}),...(finalPressure?{finalPressure,finalPressureApplied}:{}),...(recovery?{blessingRecovery:recovery}:{}),...(carried?{carried:carried===1?true:carried}:{}),...(eventBonus?{eventBonus:1}:{})};
  p.out=p.stress>=stressLimit(s);
 }
 const resigned=players.filter(p=>p.out);
 if(resigned.length)(s.rankGroups??=[]).push(resigned.map(p=>p.seat));
 const remaining=active(s);
 if(remaining.length<=1||s.round>=roundLimit(s))rankRemaining(s,remaining);
 else s.phase='score';
}
// Keep the rarest public anecdote only. Never run on projected standings.
function officeResults(s,players){
 const hit=p=>p.bid===p.points||p.raceScore.excused;
 if(s.reviewCounts&&players.length===6&&players.every(p=>!p.bot)&&players.length===s.order.length){
  const top=Math.max(...Object.values(s.reviewCounts));
  const targets=players.filter(p=>s.reviewCounts[p.seat]===top);
  // Exclude the target and leave at least two possible dissenters, even if one knows their own vote.
  if(top>=3&&top<=players.length-3&&targets.length===1)
   s.reviewResult={seat:targets[0].seat,count:top,hit:!!hit(targets[0])};
 }
 delete s.reviewCounts;
 const sweep=s.history.length>=3&&players.some(p=>s.history.every(t=>!t.voided&&t.winner===p.seat));
 if(players.length>=3&&players.every(p=>!hit(p)))s.officeStory='miss';
 else if(!s.officeStory&&sweep)s.officeStory='sweep';
 if(players.filter(p=>p.out).length>=2&&s.officeStory!=='miss')s.officeStory='exit';
 for(const p of players)if(p.stress===-6||p.stress-p.raceScore.change===-6)p.reachedFloor=true;
 if(players.some(p=>p.reachedFloor&&p.out&&s.winners.includes(p.seat)))s.officeStory='return';
}
export function settle(s){
 if(s.teamReward&&s.rewardRound===s.round)return;
 for(const p of s.players)if(p.left)p.out=true;
 const players=active(s);
 if(s.exitRace){
  settleRace(s,players);
  if(s.teamReward)s.rewardRound=s.round;
  if(s.outcomesV1&&s.history?.length)officeResults(s,players);
  return;
 }
 for(const p of players){
  const error=Math.abs(p.bid-p.points);
  p.penalty=error*(s.event===4?2:1)+(s.event===21&&p.points>p.bid?1:0)-(s.event===5&&!error?1:0);
  if(s.zeroBidRisk && p.bid===0)p.penalty+=p.points===0?-1:1;
 }
 if(s.event===26){
  const highestPenalty=Math.max(0,...players.map(p=>p.penalty));
  if(highestPenalty>0){
   for(const p of players)if(p.penalty===highestPenalty)p.penalty++;
  }
 }
 for(const p of players){
  p.stress=Math.max(0,p.stress+p.delta+p.penalty-blessingRecovery(s,p.seat));
  p.out=p.stress>=stressLimit(s);
 }
 const alive=active(s);
 if(alive.length<=1 || s.round>=roundLimit(s)){
  const pool=alive.length?alive:players, min=Math.min(...pool.map(p=>p.stress));
  s.winners=pool.filter(p=>p.stress===min).map(p=>p.seat); finishGame(s);
 }else s.phase='score';
}
export function advanceBidRevision(s,now){
 if(s.phase!=='bid-revision')return false;
 const players=active(s);
 if(now<s.bidRevisionUntil && players.some(p=>!p.left&&(!p.bot||p.botId)&&p.bidRevision===undefined))return false;
 for(const p of players){
  if(!p.left&&(!p.bot||p.botId))p.bid=p.bid+(p.bidRevision??0);
  delete p.bidRevision;
 }
 delete s.bidRevisionUntil;
 s.phase='play';
 return true;
}
export function advanceRevisionDeadline(s,now){
 if(!advanceBidRevision(s,now))return false;
 advanceVacantSeats(s,now);
 return true;
}
function firstAvailableOpener(s){
 const index=s.order.indexOf(s.leader);
 if(index<0)return undefined;
 return s.order.slice(index).concat(s.order.slice(0,index)).find(seat=>!s.players[seat].left);
}
// Shared by real turns and the planner. Only the public trick enters this helper.
export function cardEntry(table,event,trick,trickCount,seat,c){
 const entry={seat,card:c};
 if(c===61&&table.at(-1)?.card<52)entry.copiedCard=table.at(-1).card;
 if(c===62){
  const lead=leadSuit(table),trump=trumpSuit(event,trick,trickCount);
  let best=-Infinity;
  for(const candidate of table.filter(play=>play.card<52)){
   const rank=regularStrength(suit(candidate.card),candidate.card%13+1,lead,trump,event);
   if(rank>best){entry.holds=candidate.seat;best=rank}
  }
 }
 return entry;
}
export function publicTrick(table,event,trick,trickCount,policy,voidRule){
 if(voidRule&&table.some(entry=>entry.card===59))return {winner:null,points:0};
 const win=winning(table,event,trick,trickCount,policy);
 return {winner:win.seat,points:event===9&&effectiveSuit(win,leadSuit(table))===3?2:1};
}
export {trumpSuit,callPolicy};
function play(s,p,c,now){
 requireRule(p.seat===s.turn && legal(s,p).includes(c),'차례와 선도 수트를 확인하세요.');
 const entry=cardEntry(s.table,s.event,s.trick,handSize(s),p.seat,c);
 if(s.event===AI_INDEPENDENCE_EVENT && leadSuit(s.table)===0 && c<52 && suit(c)!==0 && p.hand.some(card=>suit(card)===0)){
  p.aiIndependenceUsed=true;
  if(s.cardRulesV2)(s.trickAiWaivers??=[]).push(p.seat);
 }
 p.hand.splice(p.hand.indexOf(c),1);s.table.push(entry);
 if(s.specialCardsV3&&c>=52)(s.playedSpecials??=[]).push(c);
 const order=s.order;
 s.turn=order[(order.indexOf(p.seat)+1)%order.length];
 if(s.table.length!==order.length)return;
 const policy=callPolicy(s);
 if(s.cardRulesV2&&s.table.some(play=>play.card===59)){
  const table=s.table;
  const candidates=rankTrick(table.filter(play=>play.card!==59),s.event,s.trick,handSize(s),policy);
  const wouldWin=candidates.find(({entry})=>entry.card!==KWON_BLESSING_CARD)?.entry.seat;
  const nextLead=availableFrom(s,wouldWin??table[0].seat);
  for(const seat of s.trickAiWaivers??[])delete s.players[seat].aiIndependenceUsed;
  delete s.trickAiWaivers;
  completeTrick(s,{winner:null,voided:true,table,stressEffects:[],...(nextLead!==undefined?{nextLead}:{})},nextLead??s.turn,now);
  return;
 }
 delete s.trickAiWaivers;
 const silenced=silencedCall(s.table,policy);
 const [first,second]=rankTrick(s.table,s.event,s.trick,handSize(s),policy);
 const win=first.entry, w=s.players[win.seat], e=s.event, family=effectiveSuit(win,leadSuit(s.table));
 const stressEffects=[];
 function applyStress(seat,amount,card){
  if(s.exitRace)amount=Math.sign(amount);
  s.players[seat].delta+=amount;
  stressEffects.push(card===undefined?{seat,amount}:{seat,amount,card});
 }
 const pointsBefore=w.points;
 w.points+=e===9&&family===3?2:1;
 if(e===9&&s.boundedBids)w.points=Math.min(w.points,handSize(s));
 let winnerStress=0;
 if(e===24 && s.history.at(-1)?.winner===w.seat){
  const alreadyPenalized=s.history.some((result,index)=>
   result.winner===w.seat && s.history[index-1]?.winner===w.seat);
  if(!alreadyPenalized)winnerStress++;
 }
 if((e===7&&family===0)||([16,22].includes(e)&&family===2))winnerStress++;
 if(s.trick===1&&[12,19].includes(e))winnerStress++;
 const lastTrick=s.trick===handSize(s);
 if(lastTrick&&s.exitRace&&e===AFTER_HOURS_EVENT){
  const opener=s.table[0].seat;
  if(!s.players[opener].left)applyStress(opener,1);
 }
 if(lastTrick)winnerStress+=(e===14?2:e===19?1:0);
 if(e===18&&family!==2&&s.table.some(t=>t.seat!==w.seat&&suit(t.card)===2)&&!s.history.some(trick=>trick.winner===w.seat&&trick.stressEffects?.some(effect=>effect.seat===w.seat&&effect.card===undefined)))winnerStress+=2;
 if(winnerStress)applyStress(w.seat,winnerStress);
 if(e===25 && second?.strength>0){
  const seat=second.entry.seat;
  if(!s.history.some(result=>result.stressEffects?.some(effect=>effect.seat===seat&&effect.card===undefined)))applyStress(seat,1);
 }
 for(const t of s.table){
  if((kind(t.card)===3&&!s.noEscapePenalty) || (kind(t.card)===4 && !s.cardRulesV2 && t.seat!==win.seat))applyStress(t.seat,-1,t.card);
  if(t.card===64&&!s.specialCardsV3){
   if(s.exitRace && s.teamsLossBonus){
    if(t.seat!==win.seat)applyStress(t.seat,1,t.card);
   }else applyStress(t.seat,t.seat===win.seat?1:-2,t.card);
  }
  if(e===20 && kind(t.card)===0 && t.seat!==win.seat)applyStress(t.seat,1);
  if(t.card===KWON_BLESSING_CARD){
   const amount=!s.deepGraceV1&&s.rebalancedBlessing?-1:-2;
   for(const other of active(s))if(other.seat!==t.seat&&!other.left)stressEffects.push({seat:other.seat,amount,card:t.card});
  }
 }
 const result={winner:w.seat,table:s.table,stressEffects,...(s.outcomesV1&&lastTrick?{pointsBefore}:{}),...(silenced?{silencedCall:silenced.seat}:{})};
 if(e===27&&family===1&&!lastTrick&&!w.left){
  const afterWinner=order.indexOf(w.seat)+1;
  const clockwise=order.slice(afterWinner).concat(order.slice(0,afterWinner));
  const nextLead=clockwise.find(seat=>seat!==w.seat&&!s.players[seat].left);
  if(nextLead!==undefined)result.nextLead=nextLead;
 }
 completeTrick(s,result,result.nextLead??w.seat,now);
}
function availableFrom(s,seat){
 const pivot=Math.max(0,s.order.indexOf(seat));
 return s.order.slice(pivot).concat(s.order.slice(0,pivot)).find(id=>!s.players[id].left&&!s.players[id].out);
}
function completeTrick(s,result,nextLead,now){
 const lastTrick=s.trick===handSize(s);
 s.history.push(result);
 s.table=[];
 s.turn=nextLead;
 const reviewers=s.specialCardsV3&&!result.voided?result.table.filter(({seat,card})=>
  card===64&&seat!==result.winner&&!s.players[seat].left&&!s.players[seat].out&&!s.players[seat].bot).map(({seat})=>seat):[];
 if(reviewers.length){
  s.teamsReview={pending:reviewers};
  s.phase='teams-review';
  return;
 }
 advanceCompletedTrick(s,result,lastTrick,now);
}
function advanceCompletedTrick(s,result,lastTrick,now){
 if(!result.voided&&s.event===SAME_OPENER_EVENT&&!lastTrick&&s.trick<3)s.turn=firstAvailableOpener(s)??s.turn;
 if(lastTrick)settle(s);else{
  s.trick++;
  if(s.event===BID_FEEDBACK_EVENT && s.trick===2){
   s.phase='bid-revision';
   s.bidRevisionUntil=now+BID_REVISION_MS;
   advanceBidRevision(s,now);
  }
 }
}
function reseatLobby(s){
 const host=s.players.findIndex(p=>!p.bot);
 if(host<0){s.players=[];s.phase='closed';return}
 if(host>0)s.players.unshift(...s.players.splice(host,1));
 s.players.forEach((p,i)=>{p.seat=i});
}
function leave(s,p){
 if(s.phase==='lobby'){
  s.players.splice(p.seat,1);
  reseatLobby(s);
  return;
 }
 p.left=true;
 if(s.phase==='end'||p.out)return;
 const remaining=active(s).filter(player=>!player.left);
 if(remaining.length<=1)finishSurvivor(s,remaining[0]?.seat);
 else if(s.phase==='score')p.out=true;
}
export function expireSeats(s,seats,disconnected=[],now=Date.now()){
 if(!seats.length)return;
 if(s.phase==='lobby'){
  const expired=s.players.filter(p=>seats.includes(p.seat));
  s.expiredLobby=[...(s.expiredLobby??[]),...expired.map(p=>p.uid)].slice(-24);
  for(const p of expired){delete s.presence[p.uid];delete s.lobbyActivity?.[p.uid]}
  s.players=s.players.filter(p=>!seats.includes(p.seat));
  reseatLobby(s);
  return;
 }
 for(const seat of seats)Object.assign(s.players[seat],{left:true,timedOut:true});
 const remaining=active(s).filter(p=>!p.left);
 if(remaining.length===1&&disconnected.includes(remaining[0].seat)){
  s.awaitingSurvivor=remaining[0].seat;
 }else if(remaining.length<=1){
  finishSurvivor(s,remaining[0]?.seat);
 }else if(s.phase==='score'){
  for(const seat of seats)s.players[seat].out=true;
 }else advanceVacantSeats(s,now);
}
export function finishSurvivor(state,seat){
 delete state.awaitingSurvivor;
 if(state.exitRace){
  if(seat!==undefined)(state.rankGroups??=[]).push([seat]);
  finishRace(state);
 }else{
  finishGame(state);
  state.winners=seat===undefined?[]:[seat];
 }
 state.forfeitEnd=true;
}
function advanceVacantSeats(s,now){
 // Finish the current round in seat order, including cards already on the table.
 for(;;){
  advanceBidRevision(s,now);
  if(s.phase==='teams-review'){
   if(s.awaitingSurvivor!==undefined)return;
   s.teamsReview.pending=s.teamsReview.pending.filter(seat=>!s.players[seat].left&&!s.players[seat].out);
   if(s.teamsReview.pending.length)return;
   delete s.teamsReview;
   s.phase='play';
   advanceCompletedTrick(s,s.history.at(-1),s.trick===handSize(s),now);
   continue;
  }
  let player, command;
  if(s.phase==='choose'){
   player=active(s).find(p=>p.left && p.choice===null);
   if(player)command={type:'choose',value:player.hand[0]};
  }else if(s.phase==='bid'){
   player=active(s).find(p=>p.left && p.bid===null);
   if(player)command={type:'bid',value:0};
  }else if(s.phase==='play' && s.players[s.turn].left){
   if(s.history.at(-1)?.voided&&!s.table.length){
    const replacement=availableFrom(s,s.turn);
    if(replacement!==undefined){s.turn=replacement;return;}
   }
   if(s.event===SAME_OPENER_EVENT && s.trick<=3 && !s.table.length){
    const replacement=firstAvailableOpener(s);
    if(replacement!==undefined){s.turn=replacement;return;}
   }
   player=s.players[s.turn];command={type:'play',value:legal(s,player)[0]};
  }
  if(!command)return;
  move(s,player,command,now);
 }
}
export function act(s,uid,a,now=Date.now()){
 if(a.type==='join'){join(s,uid,a.name,a.avatar);return}
 const p=s.players.find(p=>p.uid===uid);
 requireRule(p && !p.left,'참가자만 접근할 수 있습니다.');
 if(a.type==='leave')leave(s,p);
 else move(s,p,a,now);
 advanceVacantSeats(s,now);
}
function move(s,p,a,now){
 if(a.type==='start' && s.phase==='lobby' && p.seat===0 && s.players.length>=3){
  const supportsQuoteEvents=a.value==='round-hand-ai-events-v5';
  const supportsBlessingCard=supportsQuoteEvents||a.value==='round-hand-ai-events-v4';
  const supportsSameOpener=supportsBlessingCard||a.value==='round-hand-ai-events-v3';
  if(s.specialCardsV3){
   s.playedSpecials=[];
   delete s.blessingRound;
   if(crypto.getRandomValues(new Uint8Array(1))[0]<64){
    s.blessingRound=shuffle(Array.from({length:roundLimit(s)},(_,i)=>i+1))[0];
   }
  }
  if(supportsBlessingCard){
   s.blessingCard=true;
   s.rebalancedBlessing=true;
  }
  const supportsAiEvents=supportsSameOpener||a.value==='round-hand-ai-events-v2';
  if(!supportsSameOpener)s.remaining=s.remaining.filter(id=>id!==SAME_OPENER_EVENT);
  if(!supportsAiEvents)s.remaining=s.remaining.filter(id=>id!==BID_FEEDBACK_EVENT && id!==AI_INDEPENDENCE_EVENT);
  if(s.exitRace&&s.quoteEvents&&supportsQuoteEvents)s.remaining=shuffle([...s.remaining,...quoteEventIds]);
  s.handGrowth=!!s.exitRace||supportsAiEvents||a.value==='round-hand-v1';
  deal(s);
  return;
 }
 if(a.type==='next' && s.phase==='score' && !p.out){
  s.scoreConfirmed??=[];
  if(!s.scoreConfirmed.includes(p.seat))s.scoreConfirmed.push(p.seat);
  return;
 }
 requireRule(!p.out,'퇴사 후에는 관전할 수 있습니다.');
 if(a.type==='confirm-teams-review'&&s.phase==='teams-review'){
  requireRule(s.teamsReview.pending.includes(p.seat),'목록을 받은 참가자만 확인할 수 있어요.');
  s.teamsReview.pending=s.teamsReview.pending.filter(seat=>seat!==p.seat);
  return;
 }
 const players=active(s);
 if(a.type==='choose' && s.phase==='choose' && p.choice===null && p.hand.includes(a.value)){
  p.choice=a.value;
  if(players.every(x=>x.choice!==null)){
   if(s.event===13)s.revealed=players.map(x=>({seat:x.seat,card:x.choice}));
   else players.forEach((x,i)=>{x.hand[x.hand.indexOf(x.choice)]=players[(i+players.length-1)%players.length].choice});
   s.phase=s.event===11&&s.bidBeforeTransfer?'play':'bid';
  }
  return;
 }
 if(a.type==='bid' && s.phase==='bid' && p.bid===null && Number.isInteger(a.value) && a.value>=0 && a.value<=bidMaximum(s)){
  if(boundedBids(s))s.boundedBids=true;
  // Keep only target counts. The bid itself is the once-only submission gate.
  const reviewers=players.filter(x=>!x.left&&!x.bot);
  if(s.peerReview&&reviewers.length===6&&reviewers.length===players.length&&
     reviewers.some(x=>x!==p&&x.seat===a.review)){
   const counts=s.reviewCounts??={};
   counts[a.review]=(counts[a.review]??0)+1;
  }
  p.bid=a.value;
  if(players.every(x=>x.bid!==null))s.phase=s.event===11&&s.bidBeforeTransfer?'choose':'play';
  return;
 }
 if(a.type==='revise-bid' && s.phase==='bid-revision' && now<s.bidRevisionUntil && (!p.bot||p.botId) && p.bidRevision===undefined && [-1,0,1].includes(a.value)){
  const nextBid=p.bid+a.value;
  requireRule(nextBid>=0 && nextBid<=handSize(s),'수정 비딩은 0부터 이번 라운드 트릭 수 사이여야 합니다.');
  p.bidRevision=a.value;
  advanceBidRevision(s,now);
  return;
 }
 if(a.type==='play' && s.phase==='play'){play(s,p,a.value,now);return}
 throw new Error('현재 단계에서 처리할 수 없는 행동입니다.');
}
function projectedRetirements(s){
 if(!s.outcomesV1||!s.exitRace||!['play','teams-review'].includes(s.phase)||s.table.length||
    !s.history.some(trick=>!trick.voided)||s.awaitingSurvivor!==undefined)return new Set();
 // Reuse settlement on copies with public round data only. Unplayed cards and revised bid drafts never enter the calculation.
 const players=s.players.map(({seat,stress,out,left,bid,points,delta,pendingPressure})=>
  ({seat,stress,out:left||out,left,bid,points,delta,pendingPressure}));
 if(players.some(p=>!p.out&&!Number.isInteger(p.bid)))return new Set();
 const copy={...s,teamReward:false,players,rankGroups:[],winners:[]};
 const eligible=active(copy);
 settleRace(copy,eligible);
 return new Set(eligible.filter(p=>p.out&&(p.bid===p.points||p.raceScore.excused)).map(p=>p.seat));
}
export function view(s,uid,spectating=false){
 const me=s.players.find(p=>p.uid===uid && !p.left);requireRule(me||spectating,'참가자만 접근할 수 있습니다.');
 const {phase,round,event,trick,turn,table,history,winners}=s;
 const roundRaceEvents=s.carryPressure?raceEvents:legacyRaceEvents;
 let eventText=(s.fullBidRewardV1?fullBidRewardRaceEvents[event]:null)??(s.bidRewardV1?bidRewardRaceEvents[event]:null)??(s.balanceRulesV1?balanceRaceEvents[event]:null)??(s.rebalancedEvents?rebalancedRaceEvents[event]:null)??roundRaceEvents[event];
 if(s.carryPressure&&event===4&&!s.immediateAccuracyBonus)eventText='비딩에 실패한 직원은 스트레스 +1 예약. 다음 라운드에 비딩을 맞히면 스트레스에 반영해요.';
 if(s.carryPressure&&event===21&&!s.redistributionPenalty)eventText='비딩보다 많이 이긴 직원은 스트레스 +1 예약. 다음 라운드에 비딩을 맞히면 스트레스에 반영해요.';
 const finalPressureText=s.cardRulesV2&&!s.forfeitEnd&&round>=roundLimit(s)?lastRoundPressureEvents[event]:undefined;
 if(finalPressureText)eventText=finalPressureText;
 else if((phase==='end'||round>=roundLimit(s))&&eventText?.includes('예약'))eventText=phase==='end'?'경기가 끝나 다음 라운드 예약 효과가 없어요.':'마지막 라운드라 다음 라운드 효과가 없어요.';
 const actualWins=s.cardRulesV2?countActualWins(s):null;
 const tableVoiding=!!(s.cardRulesV2&&phase==='play'&&table.some(entry=>entry.card===59));
 const policy=callPolicy(s);
 const pendingSilence=phase==='play'&&!tableVoiding?silencedCall(table,policy):undefined;
 const transfer=event===11&&s.bidBeforeTransfer;
 const visible=['play','teams-review','bid-revision','score','end'].includes(phase)||(transfer&&phase==='choose');
 const projected=projectedRetirements(s);
 return {phase,round,...(s.exitRace?{exitRace:true,...(s.teamsLossBonus?{teamsLossBonus:true}:{}),...(s.carryPressure?{carryPressure:true}:{})}:{}),stressLimit:stressLimit(s),zeroBidRisk:!!s.zeroBidRisk,mode:s.mode??'standard',maxRounds:roundLimit(s),event:event===undefined?null:{id:event,title:events[event][0],text:event===11&&!transfer?'비딩 전 오른쪽 직원에게 한 장 전달':event===9&&!boundedBids(s)?'회의로 이기면 비딩 정산에서 2트릭으로 계산':(s.exitRace&&eventText)||events[event][1]},trick,turn,history,table,winners,
  ...(event===13&&me&&!spectating&&!me.out&&['bid','play'].includes(phase)&&s.revealed?.length?{revealed:s.revealed}:{}),
  trickCount:round?handSize(s):null,bidMax:round?bidMaximum(s):null,
  ...(s.quoteEvents?{quoteEvents:true}:{}),
  ...(s.bidBeforeTransfer?{bidBeforeTransfer:true}:{}),
  ...(s.noEscapePenalty?{noEscapePenalty:true}:{}),
  ...(s.rebalancedBlessing?{rebalancedBlessing:true}:{}),
  ...(s.rebalancedEvents?{rebalancedEvents:true}:{}),
  ...(s.cardRulesV2?{cardRulesV2:true,tableVoiding}:{}),
  ...(s.balanceRulesV1?{balanceRulesV1:true,...(pendingSilence?{tableSilencedCall:pendingSilence.seat}:{})}:{}),
  ...(s.allBidMissV1?{allBidMissV1:true}:{}),
  ...(s.bidErrorPenaltyV1?{bidErrorPenaltyV1:true}:{}),
  ...(s.bidRewardV1?{bidRewardV1:true}:{}),
  ...(s.fullBidRewardV1?{fullBidRewardV1:true}:{}),
  ...(s.deepGraceV1?{deepGraceV1:true}:{}),
  ...(s.specialCardsV3?{specialCardsV3:true}:{}),
  ...(s.outcomesV1?{outcomesV1:true}:{}),
  ...(s.peerReview?{peerReview:true}:{}),
  ...(s.teamReward?{teamReward:true}:{}),
  ...(!s.forfeitEnd&&!s.agreedRetirement&&['score','end'].includes(phase)&&s.reviewResult?{reviewResult:s.reviewResult}:{}),
  ...(phase==='end'&&!s.forfeitEnd&&!s.agreedRetirement&&s.officeStory?{officeStory:s.officeStory}:{}),
  ...(phase==='teams-review'?{teamsReview:{pending:s.teamsReview.pending},
   ...(!spectating&&me&&!me.out&&s.teamsReview.pending.includes(me.seat)?{teamsReviewCards:s.undealtCards}: {})}:{}),
  ...(s.rankGroups?{rankGroups:s.rankGroups}:{}),
  me:me?.seat??null,hand:me?.hand??[],legal:me&&phase==='play'&&turn===me.seat?legal(s,me):[],myBid:me?.bid??null,
  firstTrickLead:['choose','bid'].includes(phase)
   ?(event===SAME_OPENER_EVENT&&s.players[turn]?.left?firstAvailableOpener(s)??turn:turn):null,
  trickLead:phase==='play'?(table[0]?.seat??turn):null,
  tableLeader:phase==='play'&&!tableVoiding&&table.some(entry=>entry.card!==KWON_BLESSING_CARD)?winning(table,event,trick,handSize(s),policy):null,
  bidRevision:phase==='bid-revision'?{until:s.bidRevisionUntil}:null,
  settlement:phase==='score'?{until:s.scoreUntil,confirmed:(s.scoreConfirmed??[]).filter(seat=>!s.players[seat].out&&!s.players[seat].left),total:active(s).filter(p=>!p.left).length}:null,
  forfeitEnd:!!s.forfeitEnd,players:s.players.map(p=>({seat:p.seat,name:p.name,...(p.bot?{bot:true,...(phase==='lobby'?{botId:p.botId}:{})}:{}),avatar:p.avatar??null,out:p.out,left:!!p.left,timedOut:!!p.timedOut,stress:p.stress,points:p.points,...(projected.has(p.seat)?{retirementOnCurrentResult:true}:{}),...(actualWins?{actualWins:actualWins.get(p.seat)??0}:{}),delta:p.delta,penalty:p.penalty,...(p.raceScore?{raceScore:p.raceScore}:{}),...(phase!=='end'&&p.pendingPressure?{pendingPressure:p.pendingPressure}:{}),
   bid:visible&&(!s.outcomesV1||s.order.includes(p.seat))?p.bid:null,submitted:phase==='choose'?p.choice!==null:phase==='bid-revision'?p.left||!!(p.bot&&!p.botId)||p.bidRevision!==undefined:p.bid!==null}))};
}
