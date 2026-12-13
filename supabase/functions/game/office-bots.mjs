import {act,view,callPolicy,BID_FEEDBACK_EVENT} from './rules.mjs';
import {decide,noise,handRemark} from './bot-plan.mjs';

const names=['결재요정','칼퇴부장','눈치백단','메일도둑','점심반장','회의요정'];
export function manageBot(s,host,a,version,now){
 if(s.phase!=='lobby'||!host||host.left||host.bot||host.seat!==0)
  throw Error('대기실 방장만 AI 직원을 관리할 수 있어요.');
 if(a.value?.version!==version)throw Error('참가 목록이 바뀌었어요. 다시 확인해 주세요.');
 if(a.type==='bot-remove'){
  const bot=s.players.find(p=>p.bot&&p.botId&&p.botId===a.value.id);
  if(!bot)throw Error('제거할 AI 직원을 확인하세요.');
  act(s,bot.uid,{type:'leave'},now);
  return;
 }
 if(s.players.length>=6)throw Error('이미 6명이 참가했어요.');
 const i=names.findIndex(name=>s.players.every(p=>p.name!==name));
 const id=(s.botSerial??0)+1;
 act(s,'bot:'+id,{type:'join',name:names[i],avatar:{gender:i%2,hair:i%5,face:i%4,glasses:i%2,hairColor:i%4,outfit:(i+1)%4}},now);
 s.botSerial=id;
 Object.assign(s.players.at(-1),{bot:true,botId:id});
}
const activeBot=p=>p.botId&&!p.out&&!p.left;
function ready(s){
 return s.players.filter(p=>activeBot(p)&&(
  s.phase==='bid'&&p.bid===null||
  s.phase==='choose'&&p.choice===null||
  s.phase==='bid-revision'&&p.bidRevision===undefined||
  s.phase==='play'&&s.turn===p.seat||
  s.phase==='score'&&!s.scoreConfirmed?.includes(p.seat)));
}
function key(s,p){
 return [s.createdAt,s.round,s.phase,s.trick,s.table.length,p.botId].join('/');
}
export function observation(s,p){
 const v=view(s,p.uid);
 // Explicit allowlist on top of the same filtered view as a human player.
 return {seed:key(s,p),phase:v.phase,me:v.me,hand:[...v.hand],legal:[...v.legal],
  event:v.event.id,trick:v.trick,count:v.trickCount,max:v.bidMax,lead:v.trickLead??v.firstTrickLead,
  bid:v.myBid,points:p.points,stress:p.stress,limit:v.stressLimit,zeroReward:v.bidRewardV1?v.round:2,
  zeroLoss:v.bidErrorPenaltyV1?v.round:1,voidRule:!!v.cardRulesV2,policy:callPolicy(s),
  players:v.players.filter(x=>!x.out).map(({seat,points,bid,left,stress})=>({seat,points,bid,left,stress})),
  table:v.table.map(({seat,card,holds,copiedCard})=>({seat,card,holds,copiedCard})),
  voidSuits:v.history.flatMap(t=>{
   const lead=t.table.find(x=>x.card<52);
   if(!lead||v.event.id===10||v.event.id===29)return [];
   const family=Math.floor(lead.card/13);
   return t.table.filter(x=>x.card<52&&Math.floor(x.card/13)!==family).map(({seat})=>({seat,family}));
  })};
}
const remarks={
 reveal:['다들 오늘 할 일이 없나 봐요.','회의록에 적었습니다. 번복은 메일로 부탁드려요.','다들 표정 관리 잘하시네요.','일단 다들 계획은 있으시네요.'],
 zero:['0비딩 승인 반려됐습니다.','0비딩 반려 사유는 방금 보셨죠?','0비딩 반려 건으로 메일 드렸습니다.'],
 pass:['이건 제가 맡을 일은 아닌 것 같아서요.','담당자 배정이 아주 자연스러웠네요.','저는 참조로만 넣어 주세요.','이 건은 믿고 맡기겠습니다.'],
 miss:['방금 건 검토 중입니다.','아, 결과는 아직 공유 안 한 걸로 하죠.','제 예상은 참고용이었습니다.','오차도 성과에 포함될까요?'],
 hit:['이런 걸 계획대로라고 하죠.','제 건은 결재 올려도 되겠네요.','오늘 실적만 따로 캡처해 주세요.']
};
function speaker(s,candidates){
 return candidates.find(p=>p.botId!==s.lastSpeaker)??candidates[0];
}
function say(s,p,reason,text,now,id){
 if(!p)return;
 const newRound=s.botLine?.round!==s.round;
 if(newRound)s.botLine={round:s.round,said:[]};
 const max=s.handGrowth&&s.round===1?2:5;
 const gap=s.lastBotRound!==s.round?3200:1950;
 if(s.botLine.said.includes(reason)||now-(s.botSpokeAt??-Infinity)<gap||s.botLine.said.length>=max)return;
 if(!text){
  const lines=remarks[reason];
  const last=s.lastRemarks?.[reason];
  const index=last===undefined?(reason==='zero'||reason==='miss'?0:Math.floor(noise(key(s,p)+reason)*lines.length)):(last+1)%lines.length;
  (s.lastRemarks??={})[reason]=index;
  text=lines[index];
 }
 s.lastSpeaker=p.botId;
 s.lastBotRound=s.round;
 s.botSpokeAt=now;
 s.botLine.said.push(reason);
 s.chat=[...(s.chat??[]),{id,sentAt:now,name:p.name,bot:true,spectator:false,text}].slice(-40);
}
export function beforeMove(s){
 if(!s.botSerial)return;
 return {round:s.round,phase:s.phase,tricks:s.history.length};
}
export function afterMove(s,prev,now,id){
 if(!s.botSerial||!s.players.some(p=>p.botId))return;
 if(!s.players.some(p=>!p.bot&&!p.left)&&!['closed','end'].includes(s.phase)){
  s.phase='closed';delete s.botMove;return;
 }
 const bots=s.players.filter(activeBot);
 const pending=ready(s);
 if(!pending.length)delete s.botMove;
 else{
  const token=key(s,pending[0]);
  if(token!==s.botMove?.token){
   // A fresh table must stay readable through the existing client reveal.
   const reveal=prev&&prev.round===s.round&&s.history.length>prev.tricks;
   const wait=reveal?2850:590+Math.floor(noise(token)*680);
   s.botMove={token,at:now+wait};
  }
 }
 if(!prev||s.forfeitEnd||s.agreedRetirement)return;
 if(s.phase==='bid'&&(prev.round!==s.round||prev.phase!=='bid')&&bots.length){
  const p=speaker(s,bots);
  const joke=handRemark(observation(s,p),s.lastDealJoke);
  say(s,p,'deal',joke,now,id);
  if(s.botLine.said.includes('deal'))s.lastDealJoke=joke;
 }
 // Broadcast only once the bids themselves have been revealed.
 if(prev.phase==='bid'&&(s.phase==='play'||(s.phase==='choose'&&s.bidBeforeTransfer))&&
    !(s.handGrowth&&s.round===1)){
  say(s,speaker(s,bots),'reveal',null,now,id);
 }
 const result=s.history.at(-1);
 const settled=['score','end'].includes(s.phase)&&prev.phase!==s.phase;
 const deferred=s.event===BID_FEEDBACK_EVENT&&s.history.length===1&&s.handGrowth&&s.round>1;
 const fresh=deferred?prev.phase==='bid-revision'&&s.phase==='play':s.history.length>prev.tricks;
 if(fresh&&result&&!result.voided&&Number.isInteger(result.winner)){
  const w=s.players[result.winner];
  const others=result.table.map(x=>s.players[x.seat]).filter(p=>p.botId&&!p.left&&p!==w);
  if(!w.left&&w.bid===0&&!s.history.slice(0,-1).some(t=>!t.voided&&t.winner===w.seat))
   say(s,speaker(s,others),'zero',null,now,id);
  if(!settled&&!w.left&&s.phase==='play'&&s.history.length>1)
   say(s,speaker(s,others),'pass',null,now,id);
 }
 if(settled){
  const scored=s.players.filter(x=>x.botId&&!x.left&&x.raceScore&&s.order.includes(x.seat));
  const missed=scored.filter(x=>x.bid!==x.points&&!x.raceScore.excused);
  say(s,speaker(s,missed.length?missed:scored),missed.length?'miss':'hit',null,now,id);
 }
}
// CAS in dispatch serializes concurrent readers. Simultaneous phases use
// one pre-action view per bot; sequential play always stops after one card.
export function runDueBots(s,now,id){
 if(!s.botMove||now<s.botMove.at||s.awaitingSurvivor!==undefined)return false;
 const moves=ready(s).map(p=>[p.uid,decide(observation(s,p))]);
 if(!moves.length)return false;
 const prev=beforeMove(s);
 for(const [uid,action] of moves)act(s,uid,action,now);
 afterMove(s,prev,now,id);
 return true;
}
