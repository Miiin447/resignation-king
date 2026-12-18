import {room,act,view,expireSeats,finishSurvivor,advanceSettlement,advanceRevisionDeadline,raceEvents,legacyRaceEvents,isQuoteEvent,OWN_BOTH_EVENT} from './rules.mjs';


import {manageBot,beforeMove,afterMove,runDueBots} from './office-bots.mjs';

const silenceMs=30_000;
const graceMs=60_000;
const pulseIntervalMs=10_000;
const lobbyIdleMs=180_000;
const requestIdPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const dayMs=86_400_000, seoulOffsetMs=9*3_600_000;
function todayMessages(messages,now){
 const midnight=Math.floor((now+seoulOffsetMs)/dayMs)*dayMs-seoulOffsetMs;
 return messages.filter(message=>message.sentAt>=midnight);
}
const open=state=>state.phase!=='end'&&state.phase!=='closed';
const tracked=p=>!p.bot&&!p.out&&!p.left;
const retirementVoteMs=20_000, retirementVoteCooldownMs=60_000;
const retirementPhases=new Set(['choose','bid','bid-revision','play','teams-review','score']);
const retirementVoters=state=>state.players.filter(tracked).map(player=>player.seat);
function closeRetirementVote(state,reason,at){
 delete state.retirementVote;
 if(reason==='finished')delete state.retirementVoteResult;
 else state.retirementVoteResult={reason,retryAt:at+retirementVoteCooldownMs};
}
function advanceRetirementVote(state,now){
 const vote=state.retirementVote;
 if(!vote)return false;
 if(!retirementPhases.has(state.phase)){closeRetirementVote(state,'finished',now);return true}
 const eligible=retirementVoters(state);
 if(eligible.length<2||eligible.length!==vote.voters.length||eligible.some((seat,index)=>seat!==vote.voters[index])){
  closeRetirementVote(state,'changed',now);
  return true;
 }
 if(now>=vote.until){closeRetirementVote(state,'expired',vote.until);return true}
 return false;
}
function castRetirementVote(state,player,action,now,id){
 if(!state.agreedRetirementV1)throw Error('이 방에서는 합의 퇴근을 할 수 없어요.');
 if(!player||!tracked(player))throw Error('아직 재직 중인 참가자만 투표할 수 있어요.');
 const vote=state.retirementVote;
 if(action.type==='retirement-open'){
  if(vote||!retirementPhases.has(state.phase))return false;
  if(now<(state.retirementVoteResult?.retryAt??0))throw Error('이전 투표가 끝난 뒤 60초 후 다시 열 수 있어요.');
  const voters=retirementVoters(state);
  if(voters.length<2)throw Error('재직자가 두 명 이상일 때 투표할 수 있어요.');
  delete state.retirementVoteResult;
  state.retirementVote={id,openedBy:player.seat,until:now+retirementVoteMs,voters,yes:[player.seat]};
  return true;
 }
 const {id:voteId,agree}=action.value??{};
 if(typeof agree!=='boolean'||!Number.isSafeInteger(voteId))throw Error('찬성 또는 반대를 선택해 주세요.');
 if(!vote||vote.id!==voteId||vote.yes.includes(player.seat))return false;
 if(!agree){closeRetirementVote(state,'opposed',now);return true}
 vote.yes.push(player.seat);
 if(vote.yes.length===vote.voters.length){
  closeRetirementVote(state,'finished',now);
  state.agreedRetirement=true;
  delete state.teamsReview;
  delete state.undealtCards;
  state.phase='end';
  state.winners=[];
 }
 return true;
}
function updatePublicRoomAlias(host,value){
 if(value===undefined)return false;
 const alias=value===host.name?host.name:undefined;
 if(host.publicRoomAlias===alias)return false;
 if(alias)host.publicRoomAlias=alias;
 else delete host.publicRoomAlias;
 return true;
}
function deadline(lastSeen){return lastSeen+silenceMs+graceMs}
function playerDeadline(state,uid,lastSeen){
 const activity=state.phase==='lobby'?state.lobbyActivity?.[uid]:undefined;
 return Number.isFinite(activity)?activity+lobbyIdleMs:deadline(lastSeen??Infinity);
}
function expire(state,now){
 if(!open(state))return false;
 const expiredSpectators=Object.entries(state.spectators??{}).filter(([,entry])=>deadline(entry.lastSeen??Infinity)<=now);
 for(const [uid] of expiredSpectators){
  delete state.spectators[uid];
  delete state.lastChat?.[uid];
 }
 if(!state.presence)return expiredSpectators.length>0;
 const seats=state.players.filter(p=>tracked(p)&&playerDeadline(state,p.uid,state.presence[p.uid])<=now).map(p=>p.seat);
 const disconnected=state.players.filter(p=>tracked(p)&&(state.presence[p.uid]??Infinity)+silenceMs<=now).map(p=>p.seat);
 expireSeats(state,seats,disconnected,now);
 return seats.length>0||expiredSpectators.length>0;
}
const turnCallIntervalMs=15_000;
function activeTurnCall(state,now){
 const call=state.turnCall;
 return state.phase==='play'&&call?.seat===state.turn&&call.round===state.round&&call.trick===state.trick
  &&now-call.at<turnCallIntervalMs?call:undefined;
}
function canCallForBid(player){
 return !!player&&tracked(player)&&!player.bot&&player.bid===null;
}
function activeBidCalls(state,now){
 if(state.phase!=='bid')return {};
 return Object.fromEntries(Object.entries(state.bidCalls??{}).filter(([seat,call])=>
  call.round===state.round&&now-call.at<turnCallIntervalMs&&canCallForBid(state.players[seat])));
}
function activeTeamsReviewCalls(state,now){
 if(state.phase!=='teams-review')return {};
 return Object.fromEntries(Object.entries(state.teamsReview.calls??{}).filter(([seat,call])=>
  state.teamsReview.pending.includes(Number(seat))&&now-call.at<turnCallIntervalMs));
}
function snapshot(code,version,state,uid,now){
 const me=state.players.find(p=>p.uid===uid);
 if(me?.timedOut)return {code,version,timedOut:true};
 const spectator=state.spectators?.[uid];
 const result=view(state,uid,!!spectator);
 const waiting=open(state)?state.players.flatMap(p=>{
  const last=state.presence?.[p.uid];
  return tracked(p)&&last!==undefined&&last+silenceMs<=now?[{seat:p.seat,until:playerDeadline(state,p.uid,last)}]:[];
 }):[];
 const turnCall=activeTurnCall(state,now), bidCalls=activeBidCalls(state,now), teamsReviewCalls=activeTeamsReviewCalls(state,now);
 const retirement=state.agreedRetirementV1?{agreedRetirementV1:true,
  ...(state.agreedRetirement?{agreedRetirement:true}:{}),
  ...(state.retirementVote?{retirementVote:state.retirementVote}:{}),
  ...(open(state)&&state.retirementVoteResult?.retryAt>now?{retirementVoteResult:state.retirementVoteResult}:{})}:{};
 return {code,version,...result,...(state.rematchSource&&state.phase==='lobby'?{rematchLobby:true}:{}),...retirement,...(turnCall?{turnCall}:{}),...(Object.keys(bidCalls).length?{bidCalls}:{}),...(Object.keys(teamsReviewCalls).length?{teamsReviewCalls}:{}),spectators:Object.values(state.spectators??{}).map(entry=>entry.name),spectating:!!spectator,chat:todayMessages(state.chat??[],now).map(({sentAt,...message})=>message),serverNow:now,waiting};
}
export async function sweep(store, now=Date.now,roomRelease){
 const rooms=await store.list(roomRelease);
 const results=await Promise.allSettled(rooms.map(async({code})=>{
  for(let i=0;i<12;i++){
   const record=await store.get(code);
   if(!record)return;
   if(roomRelease!==undefined&&record.state.roomRelease!==roomRelease)return;
   const time=now();
   const prev=beforeMove(record.state);
   const expired=expire(record.state,time);
   const revised=advanceRevisionDeadline(record.state,time);
   const settled=advanceSettlement(record.state,time);
   const voteChanged=advanceRetirementVote(record.state,time);
   if(!settled&&!expired&&!revised&&!voteChanged)return;
   afterMove(record.state,prev,time,record.version+1);
   if(await store.save(code,record.version,record.state))return;
  }
  throw Error('방의 연결 상태를 정리하지 못했습니다.');
 }));
 if(results.some(result=>result.status==='rejected'))throw Error('일부 방의 연결 상태 확인에 실패했습니다.');
}
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function code(bytes){return Array.from(bytes,n=>alphabet[n%32]).join('')}
async function lobbyChat(store,uid,request,now){
 function response(messages,version){
  return {version,messages:todayMessages(messages,now).map(({id,name,text})=>({id,name,text}))};
 }
 if(request.type==='lobby-chat-read'){
  const chat=await store.readLobbyChat();
  return response(chat.messages,chat.version);
 }
 const name=typeof request.name==='string'?request.name.trim():'';
 const text=typeof request.value==='string'?request.value.trim():'';
 if(!name||name.length>12)throw Error('별명을 1~12자로 입력하세요.');
 if(!text||text.length>240)throw Error('메시지를 1~240자로 입력하세요.');
 for(let attempt=0;attempt<12;attempt++){
  const {version,messages}=await store.readLobbyChat();
  const last=messages.findLast(message=>message.sender===uid);
  if(last && now-last.sentAt<1500)throw Error('잠시 뒤에 다시 보내세요.');
  const next=[...todayMessages(messages,now),{id:version+1,name,text,sender:uid,sentAt:now}].slice(-40);
  if(await store.saveLobbyChat(version,next))return response(next,version+1);
 }
 throw Error('채팅이 지연되고 있어요. 다시 보내 주세요.');
}
function playDueBots(state,now,id){
 const prev=beforeMove(state);
 if(!runDueBots(state,now,id))return false;
 if(advanceSettlement(state,now))afterMove(state,prev,now,id);
 advanceRetirementVote(state,now);
 return true;
}

// A successful write owns the next scheduled move. A newer write takes
// ownership via the existing version check. Never poll, invoke the function
// recursively, or mutate the response while it is being signed.
export function withBotTurns(store,waitUntil,now=Date.now,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 async function continueTurns(code,version,state){
  for(let i=0;i<6&&open(state)&&state.botMove;i++){
   await sleep(Math.max(0,state.botMove.at-now()));
   const at=now();
   if(!playDueBots(state,at,version+1))return;
   if(!await store.save(code,version,state))return;
   version++;
  }
 }
 return {...store,async save(code,version,state){
  if(!await store.save(code,version,state))return false;
  if(state.botMove&&open(state)){
   // Interrupted workers and failed writes are recovered by normal reads/pulses.
   waitUntil(continueTurns(code,version+1,structuredClone(state)).catch(()=>console.warn('Bot turn deferred')));
  }
  return true;
 }};
}

export async function dispatch(store,uid,a,clock=Date.now,addPeerSnapshot,roomRelease,rematchSource){
 function respond(code,version,state,viewer,now){
  const result=snapshot(code,version,state,viewer,now);
  return addPeerSnapshot?addPeerSnapshot(result,state,view,a):result;
 }
 if(!uid || String(uid).startsWith('bot:') || !a || typeof a!=='object')throw Error('요청 정보를 확인하세요.');
 if(roomRelease!==undefined&&['create','rematch','join','recover','spectate','lobby-chat-send','feedback-submit'].includes(a.type)){
  if(a.roomRelease!==roomRelease)throw Error('게임이 업데이트됐어요. 새로고침한 뒤 다시 이용해 주세요.');
  const name=typeof a.confirmedNickname==='string'?a.confirmedNickname.trim():'';
  if(!name||name.length>12||(a.type!=='feedback-submit'&&(typeof a.name!=='string'||name!==a.name.trim())))
   throw Error('게임 별명을 입력하고 확인해 주세요.');
 }
 if(a.type==='lobby-chat-read'||a.type==='lobby-chat-send')return lobbyChat(store,uid,a,clock());
 if(a.type==='feedback-status')return {submitted:await store.hasFeedback(uid)};
 const alias=typeof a.confirmedNickname==='string'&&a.confirmedNickname.length<=12?a.confirmedNickname.trim():'';
 if(a.type==='feedback-list')return {notes:await store.listFeedback(30,uid,alias)};
 if(a.type==='feedback-hide-legacy'){
  if(typeof a.ticket!=='string'||!/^[a-f0-9]{64}$/.test(a.ticket)||
     !await store.hideLegacy(uid,a.ticket))throw Error('삭제할 수 없는 글이에요.');
  return {deleted:true};
 }
 if(a.type==='feedback-delete'){
  if(!alias||typeof a.handle!=='string'||!/^[a-f0-9]{32}$/.test(a.handle)||
     !await store.deleteFeedback(uid,alias,a.handle))throw Error('삭제할 수 없는 글이에요.');
  return {deleted:true};
 }
 if(a.type==='feedback-submit'){
  const note=typeof a.value==='string'?a.value.trim():'';
  if(!note||note.length>160||/[\r\n\u2028\u2029]/u.test(note))throw Error('의견을 한 줄로 1~160자 입력하세요.');
  const submissionId=a.submissionId;
  if(submissionId!==undefined&&(typeof submissionId!=='string'||!requestIdPattern.test(submissionId)))throw Error('메모 정보를 확인해 주세요.');
  await store.saveFeedback(uid,note,a.publish===true,submissionId,alias);
  return {submitted:true};
 }
 // Private rematch lobbies must still be visited by the normal idle sweep.
 if(a.type==='list')return {rooms:await store.list(roomRelease,true)};
 if(a.type==='race-guide')return {events:a.legacyPressure===true?legacyRaceEvents:raceEvents};
 if(a.type==='create'){
  if(a.mode!==undefined&&!['standard','short'].includes(a.mode))throw Error('게임 모드를 확인하세요.');
  const requestId=rematchSource?undefined:a.createRequestId;
  if(requestId!==undefined&&(typeof requestId!=='string'||!requestIdPattern.test(requestId)))throw Error('방 생성 요청을 확인하세요.');
  const seed=rematchSource?new TextEncoder().encode(rematchSource):requestId&&new TextEncoder().encode(JSON.stringify(roomRelease===undefined?[uid,requestId]:[uid,requestId,roomRelease]));
  const candidates=seed&&new Uint8Array(await crypto.subtle.digest('SHA-384',seed));
  const state=room(a.mode,true,true);
  const limit=state.mode==='short'?4:7;
  state.stressLimit=limit;
  state.maxRounds=limit;
  state.rebalancedEvents=true;
  state.bidBeforeTransfer=true;
  state.redistributionPenalty=true;
  state.noEscapePenalty=true;
  if(a.cardRulesV2===true)state.cardRulesV2=true;
  if(state.cardRulesV2&&a.balanceRulesV1===true){
   state.balanceRulesV1=true;
   if(state.mode!=='short')state.stressLimit=6;
  }
  if(state.balanceRulesV1&&a.agreedRetirementV1===true)state.agreedRetirementV1=true;
  if(state.balanceRulesV1&&a.allBidMissV1===true)state.allBidMissV1=true;
  if(state.allBidMissV1&&a.bidErrorPenaltyV1===true)state.bidErrorPenaltyV1=true;
  if(state.bidErrorPenaltyV1&&a.bidRewardV1===true)state.bidRewardV1=true;
  if(state.bidRewardV1&&a.fullBidRewardV1===true)state.fullBidRewardV1=true;
  if(state.fullBidRewardV1&&a.deepGraceV1===true)state.deepGraceV1=true;
  if(state.deepGraceV1&&a.specialCardsV3===true)state.specialCardsV3=true;
  if(state.specialCardsV3&&a.outcomesV1===true){
   state.outcomesV1=true;
   if(!rematchSource&&a.peerReview===true)state.peerReview=true;
   if(!rematchSource&&a.teamReward===true)state.teamReward=true;
   state.remaining=state.remaining.map(event=>event===14?OWN_BOTH_EVENT:event);
  }
  if(roomRelease!==undefined)state.roomRelease=roomRelease;
  state.teamsLossBonus=true;
  if(a.quoteEvents===true)state.quoteEvents=true;
  if(rematchSource)state.rematchSource=rematchSource;
  if(requestId)state.createRequest={uid,id:requestId};
  act(state,uid,{type:'join',name:a.name,avatar:a.avatar});
  updatePublicRoomAlias(state.players[0],a.publicRoomAlias);
  state.createdAt=clock();
  state.presence={[uid]:state.createdAt};
  if(a.lobbyIdleV1===true)state.lobbyActivity={[uid]:state.createdAt};
  for(let i=0;i<8;i++){
   const bytes=candidates?.slice(i*6,i*6+6)??crypto.getRandomValues(new Uint8Array(6));
   const key=code(bytes);
   if(await store.create(key,state))return respond(key,1,state,uid,clock());
   if(!requestId&&!rematchSource)continue;
   const existing=await store.get(key);
   if(rematchSource){
    if(existing?.state.rematchSource!==rematchSource)continue;
    return dispatch(store,uid,{...a,type:'join',code:key},clock,addPeerSnapshot,roomRelease,rematchSource);
   }
   const previous=existing?.state.createRequest;
   if(previous?.uid!==uid||previous.id!==requestId)continue;
   if(!existing.state.players.some(p=>p.uid===uid&&!p.left&&!p.out))return {createExpired:true};
   const result=await dispatch(store,uid,{...a,type:'pulse',code:key},clock,addPeerSnapshot,roomRelease);
   return result.timedOut?{createExpired:true}:result;
  }
  throw Error('방 생성이 지연되고 있습니다.');
 }
 if(!/^[A-Z2-9]{6}$/.test(a.code))throw Error('방 코드를 확인하세요.');
 let recoveryOwner;
 for(let i=0;i<12;i++){
  const record=await store.get(a.code);
  if(!record)throw Error('방을 찾을 수 없습니다.');
  const {state,version}=record;
  const now=clock();
  if((state.cardRulesV2&&a.cardRulesV2!==true)||(state.balanceRulesV1&&a.balanceRulesV1!==true)||(state.agreedRetirementV1&&a.agreedRetirementV1!==true)||
     (state.allBidMissV1&&a.allBidMissV1!==true)||(state.bidErrorPenaltyV1&&a.bidErrorPenaltyV1!==true)||
     (state.bidRewardV1&&a.bidRewardV1!==true)||(state.fullBidRewardV1&&a.fullBidRewardV1!==true)||
     (state.deepGraceV1&&a.deepGraceV1!==true)||(state.specialCardsV3&&a.specialCardsV3!==true)||(state.outcomesV1&&a.outcomesV1!==true))throw Error('새 카드 규칙이 적용된 방입니다. 새로고침한 뒤 다시 들어오세요.');
  const me=state.players.find(p=>p.uid===uid);
  if(roomRelease!==undefined&&open(state)&&state.roomRelease!==roomRelease){
   if(me||state.spectators?.[uid])return {code:a.code,version,roomAccessExpired:true,roomReset:true};
   throw Error('업데이트로 닫힌 방이에요. 새로고침한 뒤 새 방에 입장해 주세요.');
  }
  const lobbyIdleExpired=state.phase==='lobby'&&Number.isFinite(state.lobbyActivity?.[uid])&&now>=state.lobbyActivity[uid]+lobbyIdleMs;
  let activityChanged=false;
  if(state.phase==='lobby'&&me&&!me.left&&a.type==='pulse'&&Number.isFinite(a.lobbyIdleAge)&&a.lobbyIdleAge>=0){
   const last=state.lobbyActivity?.[uid];
   if(now<playerDeadline(state,uid,state.presence?.[uid])){
    state.lobbyActivity??={};
    const reported=now-Math.min(a.lobbyIdleAge,lobbyIdleMs);
    if(last===undefined||reported-last>=1000){
     state.lobbyActivity[uid]=reported;
     activityChanged=true;
    }
   }
  }
  const prev=beforeMove(state);
  const expired=expire(state,now);
  const revised=advanceRevisionDeadline(state,now);
  const settled=advanceSettlement(state,now);
  const voteChanged=advanceRetirementVote(state,now);
  if(settled||expired||revised||voteChanged){
   afterMove(state,prev,now,version+1);
   if(!await store.save(a.code,version,state))continue;
   if(me&&!state.players.includes(me))return {code:a.code,version:version+1,timedOut:true,...(lobbyIdleExpired?{lobbyIdleExpired:true}:{})};
   continue;
  }
  const member=me&&!me.left;
  const spectator=state.spectators?.[uid];
  if(a.type==='rematch'){
   if(state.phase!=='end'||!member||me.bot||me.timedOut||me.name!==a.name||
      (roomRelease!==undefined&&state.roomRelease!==roomRelease))
    throw Error('종료된 경기의 참가자만 다시 모일 수 있어요.');
   if(state.players.filter(p=>!p.left&&!p.bot&&!p.timedOut).length<3)
    throw Error('다시 모일 수 있는 참가자가 3명 미만이에요. 로비에서 새 방을 만들어 주세요.');
   // Stable across opt-ins and departures. Only the server can supply the
   // internal join capability. Unique room insertion arbitrates concurrent clicks.
   const seed=JSON.stringify(['rematch',a.code,state.createdAt,state.players.map(p=>p.uid)]);
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(seed));
   const source=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
   return dispatch(store,uid,{...a,type:'create',mode:state.mode,name:me.name,avatar:me.avatar,quoteEvents:true},
    clock,addPeerSnapshot,roomRelease,source);
  }
  if(a.type==='join'&&rematchSource&&(state.rematchSource!==rematchSource||state.phase!=='lobby'))
   throw Error('재경기 대기가 끝났어요. 로비에서 새 방을 만들어 주세요.');
  if((a.type==='join'||a.type==='recover')&&!member){
   if(state.rematchSource&&state.rematchSource!==rematchSource&&(a.type==='join'||state.phase==='lobby'))
    throw Error('이전 경기 결과에서 한 판 더를 선택한 참가자만 입장할 수 있어요.');
   if(!open(state))throw Error('종료된 방이에요.');
   if(typeof a.name!=='string'||!a.name.trim()||a.name.trim().length>12)throw Error('별명을 1~12자로 입력하세요.');
   const matches=state.players.filter(p=>p.name===a.name.trim());
   if(matches.length>1)throw Error('같은 별명이 여러 자리에 있어 이어할 수 없어요.');
   const seat=matches[0];
   if(seat){
    if(a.type==='join')throw Error('같은 별명의 자리가 있어요. 방 목록에서 이어하기를 눌러 주세요.');
    const lastSeen=state.presence?.[seat.uid];
    if(me||seat.bot||!tracked(seat)||lastSeen===undefined||now>=playerDeadline(state,seat.uid,lastSeen))
     throw Error('이 별명의 자리를 이어받을 수 없어요. 재접속 시간이 지났거나 이미 종료된 자리예요.');
    const previous=seat.uid;
    if(recoveryOwner!==undefined&&recoveryOwner!==previous)throw Error('다른 기기가 먼저 이어받았어요. 방 목록을 확인해 주세요.');
    recoveryOwner=previous;
    seat.uid=uid;
    delete state.presence[previous];
    state.presence[uid]=now;
    delete state.lobbyActivity?.[previous];
    if(state.phase==='lobby'&&a.lobbyIdleV1===true){state.lobbyActivity??={};state.lobbyActivity[uid]=now}
    if(spectator)delete state.spectators[uid];
    if(state.lastChat?.[previous]!==undefined){
     state.lastChat[uid]=Math.max(state.lastChat[uid]??0,state.lastChat[previous]);
     delete state.lastChat[previous];
    }
    if(!await store.save(a.code,version,state))continue;
    return respond(a.code,version+1,state,uid,now);
   }
   if(a.type==='recover')throw Error('이 방에 같은 별명의 자리가 없어요. 입장할 때 쓴 별명을 확인해 주세요.');
  }
  if(a.type==='recover'&&member)return respond(a.code,version,state,uid,now);
  if(a.type==='spectate'){
   if(member||spectator)return respond(a.code,version,state,uid,now);
   if(me || !open(state) || state.phase==='lobby')throw Error('진행 중인 방에 관전으로 입장할 수 있습니다.');
   const name=typeof a.name==='string'?a.name.trim():'';
   if(!name || name.length>12)throw Error('별명을 1~12자로 입력하세요.');
   state.spectators??={};
   state.spectators[uid]={name,...(a.presenceV2===true?{lastSeen:now}:{})};
   if(!await store.save(a.code,version,state))continue;
   return respond(a.code,version+1,state,uid,now);
  }
  if(a.type==='leave'&&spectator){
   delete state.spectators[uid];
   delete state.lastChat?.[uid];
   if(!await store.save(a.code,version,state))continue;
   return {left:true};
  }
  if(a.type==='retirement-open'||a.type==='retirement-vote'){
   if(!castRetirementVote(state,member?me:null,a,now,version+1))return respond(a.code,version,state,uid,now);
   state.presence??={};
   state.presence[uid]=now;
   if(!await store.save(a.code,version,state))continue;
   return respond(a.code,version+1,state,uid,now);
  }
  if(a.type==='call-turn'){
   const target=Number.isInteger(a.value)?state.players[a.value]:null;
   const waitingForBid=state.phase==='bid';
   const waitingForReview=state.phase==='teams-review';
   const reviewCalls=activeTeamsReviewCalls(state,now);
   const canCall=waitingForBid?canCallForBid(target):target&&tracked(target)&&(waitingForReview?
    state.teamsReview.pending.includes(target.seat):state.phase==='play'&&state.turn===target.seat);
   if(!member||!tracked(me)||me.bot||a.phase!==state.phase||a.round!==state.round||
      a.trick!==state.trick||!canCall||a.value===me.seat)
    throw Error('현재 차례이거나 비딩 또는 카드 목록 확인을 기다리는 다른 참가자만 호출할 수 있어요.');
   const bidCalls=activeBidCalls(state,now);
   if(waitingForBid?bidCalls[target.seat]:waitingForReview?reviewCalls[target.seat]:activeTurnCall(state,now))
    throw Error('이미 호출했어요. 잠시 후에 다시 시도해 주세요.');
   const call={id:version+1,seat:target.seat,round:state.round,trick:state.trick,at:now};
   if(waitingForBid)state.bidCalls={...bidCalls,[target.seat]:call};
   else if(waitingForReview)state.teamsReview.calls={...reviewCalls,[target.seat]:call};
   else state.turnCall=call;
   if(!await store.save(a.code,version,state))continue;
   return respond(a.code,version+1,state,uid,now);
  }
  if(a.type==='chat'){
   if(!member&&!spectator)throw Error('방에 입장한 사람만 채팅할 수 있습니다.');
   const message=typeof a.value==='string'?a.value.trim():'';
   if(!message || message.length>240)throw Error('메시지를 1~240자로 입력하세요.');
   state.lastChat??={};
   if(now-(state.lastChat[uid]??-Infinity)<750)throw Error('잠시 뒤에 다시 보내세요.');
   state.lastChat[uid]=now;
   state.chat=[...todayMessages(state.chat??[],now),{id:version+1,sentAt:now,name:me?.name??spectator.name,spectator:!!spectator,text:message}].slice(-40);
   if(!await store.save(a.code,version,state))continue;
   return respond(a.code,version+1,state,uid,now);
  }
  if(a.type==='art'){
   if((!member&&!spectator)||state.event===undefined||a.event!==state.event)throw Error('공개된 이벤트만 볼 수 있습니다.');
   if(state.event===OWN_BOTH_EVENT)return {image:null};
   if(isQuoteEvent(state.event))return {image:'./events/'+state.event+'.webp'};
   return {image:await store.art(state.event)};
  }
  if(a.type==='leave'&&!member)return {left:true};
  if(me?.timedOut)return {code:a.code,version,timedOut:true};
  if(a.type!=='join'&&state.expiredLobby?.includes(uid))return {code:a.code,version,timedOut:true,lobbyIdleExpired:true};
  if(member&&state.awaitingSurvivor===me.seat&&['pulse','play','choose','bid','next'].includes(a.type)){
   finishSurvivor(state,me.seat);
   advanceRetirementVote(state,now);
   if(!await store.save(a.code,version,state))continue;
   return respond(a.code,version+1,state,uid,now);
  }
  if(a.type==='read'&&a.presenceV2===true&&!member&&!spectator)return {code:a.code,version,roomAccessExpired:true};
  if(a.type==='read'||a.type==='pulse'||(a.type==='join'&&member)){
   if((member||spectator)&&playDueBots(state,now,version+1)){
    if(a.type==='pulse'&&member&&tracked(me)&&state.presence)state.presence[uid]=now;
    if(a.type==='pulse'&&spectator)spectator.lastSeen=now;
    if(!await store.save(a.code,version,state))continue;
    return respond(a.code,version+1,state,uid,now);
   }
   const titleChanged=a.type==='pulse'&&member&&me.seat===0&&state.phase==='lobby'&&updatePublicRoomAlias(me,a.publicRoomAlias);
   if(a.type==='pulse'&&a.presenceV2===true){
    if(!member&&!spectator)return {code:a.code,version,roomAccessExpired:true};
    if(spectator&&open(state)&&now-(spectator.lastSeen??-Infinity)>=pulseIntervalMs){
     spectator.lastSeen=now;
     if(!await store.save(a.code,version,state))continue;
     return respond(a.code,version+1,state,uid,now);
    }
   }
   if(a.type==='pulse'&&member&&tracked(me)&&open(state)&&now-(state.presence?.[uid]??-Infinity)>=pulseIntervalMs){
    state.presence??=Object.fromEntries(state.players.filter(tracked).map(p=>[p.uid,now]));
    state.presence[uid]=now;
    if(!await store.save(a.code,version,state))continue;
    return respond(a.code,version+1,state,uid,now);
   }
   if(titleChanged||activityChanged){
    if(!await store.save(a.code,version,state))continue;
    return respond(a.code,version+1,state,uid,now);
   }
   return respond(a.code,version,state,uid,now);
  }
  if(a.type!=='join' && (a.round!==state.round || a.phase!==state.phase || a.trick!==(state.trick??0)))throw Error('게임이 이미 진행되었습니다. 현재 화면을 확인하세요.');
  if(a.type==='bot-add'||a.type==='bot-remove')manageBot(state,me,a,version,now);
  else act(state,uid,a,now);
  advanceSettlement(state,now);
  afterMove(state,prev,now,version+1);
  advanceRetirementVote(state,now);
  if(a.type==='join'&&state.expiredLobby)state.expiredLobby=state.expiredLobby.filter(id=>id!==uid);
  state.presence??=Object.fromEntries(state.players.filter(tracked).map(p=>[p.uid,now]));
  if(a.type==='leave'){delete state.presence[uid];delete state.lastChat?.[uid];delete state.lobbyActivity?.[uid];}
  else state.presence[uid]=now;
  if(a.type==='join'&&a.lobbyIdleV1===true){state.lobbyActivity??={};state.lobbyActivity[uid]=now}
  if(state.phase!=='lobby'&&state.lobbyActivity){
   if(a.type==='start')for(const player of state.players){
    if(tracked(player)&&Number.isFinite(state.lobbyActivity[player.uid]))state.presence[player.uid]=now;
   }
   delete state.lobbyActivity;
  }
  if(await store.save(a.code,version,state))return a.type==='leave'?{left:true}:respond(a.code,version+1,state,uid,now);
 }
 throw Error('동시 요청이 많습니다. 다시 시도하세요.');
}
