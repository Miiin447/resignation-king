import test from 'node:test';
import assert from 'node:assert/strict';
import {act,settle,view} from '../supabase/functions/game/rules.mjs';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {officeMoment,officeLines,missedByAll,voiceFor} from '../docs/office-moments.mjs';
import {raceBreakdown} from '../docs/race-summary.mjs';

const flags={cardRulesV2:true,balanceRulesV1:true,allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true,specialCardsV3:true,outcomesV1:true};
function fixture(n=3,round=3){
 const players=Array.from({length:n},(_,seat)=>({seat,uid:'P'+seat,name:'PM'+seat,hand:[seat],bid:null,points:0,stress:0,out:false,delta:0}));
 return {...flags,players,mode:'standard',exitRace:true,carryPressure:true,handGrowth:true,stressLimit:6,maxRounds:7,round,event:23,phase:'bid',trick:1,turn:0,table:[],order:players.map(p=>p.seat),history:[],winners:[]};
}
const read=s=>structuredClone(view(s,'P0'));
test('incident report requires three scored misses and respects excused excess wins',()=>{
 const two=[{bid:0,points:1},{bid:2,points:0}];
 assert.equal(missedByAll(two),false);
 assert.equal(missedByAll([...two,{bid:2,points:3}]),true);
 for(const other of [{bid:2,points:3,raceScore:{excused:true}},{bid:0,points:0},{bid:null,points:1}]){
  assert.equal(missedByAll([...two,other]),false);
 }
});
const bid=(s,values,reviews=[])=>values.forEach((value,i)=>act(s,'P'+i,{type:'bid',value,review:reviews[i]},0));
const play=(s,hand)=>hand.forEach(()=>act(s,'P'+s.turn,{type:'play',value:hand[s.turn]},0));
function final(cards,event=23,points=2,goal=2,excuse=false){
 const s=fixture(3,4);
 Object.assign(s,{event,phase:'play',trick:4,boundedBids:true});
 s.players.forEach((p,i)=>Object.assign(p,{bid:i?1:goal,hand:[cards[i]],points:i?0:points}));
 s.history=Array.from({length:3},(_,i)=>({winner:i<points?0:1,table:[{seat:0,card:excuse&&i===2?60:3},{seat:1,card:5},{seat:2,card:6}],stressEffects:[]}));
 const before=read(s);
 play(s,cards);
 return {s,before,after:read(s),moment:officeMoment(before,read(s))};
}
for(const mode of ['short','standard'])for(const peerReview of [false,true])for(const teamReward of [false,true]){
 test(mode+' create review='+peerReview+' reward='+teamReward,async()=>{
  const s=await dispatch({create:async()=>true},'P0',{type:'create',mode,name:'PM',...flags,...(peerReview?{peerReview}:{}),...(teamReward?{teamReward}:{})});
  assert.equal(!!s.peerReview,peerReview);assert.equal(!!s.teamReward,teamReward);
  assert.equal(s.stressLimit,mode==='short'?4:6);
 });
}
for(const [values,kind] of [[[0,0,0],'nobody'],[[0,0,0,1],'refusal'],[[0,1,0],undefined]]){
 test('public bids '+values,()=>{
  const s=fixture(values.length),before=read(s);
  bid(s,values);
  assert.equal(officeMoment(before,read(s)),kind);
  assert.equal(officeMoment(read(s),read(s)),undefined);
 });
}
test('revision only on final publication',()=>{
 const s=fixture();s.event=28;
 const before=read(s);bid(s,[0,0,0]);assert.equal(officeMoment(before,read(s)),undefined);
 play(s,[0,1,2]);const pending=read(s);
 for(const p of s.players)act(s,p.uid,{type:'revise-bid',value:0},1);
 assert.equal(officeMoment(pending,read(s)),'nobody');
});
for(const [name,cards,event,points,goal,excuse,kind] of [
 ['ordinary',[12,1,2],23,2,2,false,'handoff'],
 ['excused 2/3',[12,1,2],23,2,2,true,undefined],
 ['meeting 2→4',[51,39,40],9,2,2,false,'handoff'],
 ['meeting jumps over target',[51,39,40],9,1,2,false,undefined],
 ['meeting capped hit',[51,39,40],9,3,4,false,undefined],
 ['already over',[12,1,2],23,2,1,false,undefined],
 ['zero',[12,1,2],23,0,0,false,undefined],
 ['void',[12,59,2],23,2,2,false,'shutdown'],
 ['copy wins',[12,61,2],23,1,1,false,'copy'],
 ['copy loses',[1,61,12],23,1,1,false,undefined],
 ['no original',[61,1,12],23,1,1,false,undefined]
])test(name,()=>{
 const {moment,after}=final(cards,event,points,goal,excuse);
 assert.equal(moment,kind);
 if(excuse)assert.equal(after.players[0].raceScore.excused,true);
 if(event===9)assert.equal(after.players[0].points,Math.min(4,points+2));
});
test('Teams review defers final handoff until authoritative settlement',()=>{
 const {s,after,moment}=final([12,64,2]);
 assert.equal(moment,undefined);
 act(s,'P1',{type:'confirm-teams-review'},2);
 assert.equal(officeMoment(after,read(s)),'handoff');
});
for(const [n,count,visible] of [[3,2,false],[4,3,false],[5,2,false],[5,3,false],[5,4,false],[6,2,false],[6,3,true],[6,4,false],[6,5,false]]){
 test('aggregate n='+n+' count='+count,()=>{
  const s=fixture(n,1);s.peerReview=true;
  for(const p of s.players){
   act(s,p.uid,{type:'bid',value:p.seat===n-1?1:0,review:p.seat<count?n-1:undefined},0);
   for(const snap of [read(s),view(s,'WATCH',true)])assert.doesNotMatch(JSON.stringify(snap),/reviewCounts|reviewResult|"review":/);
  }
  play(s,s.players.map(p=>p.seat));
  assert.equal(!!read(s).reviewResult,visible);assert.equal(s.reviewCounts,undefined);
  if(visible)assert.deepEqual(read(s).reviewResult,{seat:n-1,count,hit:true});
  assert.ok(s.players.every(p=>p.stress===1));
 });
}
test('self, absent, malformed and duplicate choices never count or block',()=>{
 const s=fixture(6);s.peerReview=true;
 bid(s,[0,0,0,1,2,1],[0,8,'3',null,0]);
 assert.deepEqual(s.reviewCounts,{0:1});assert.equal(s.phase,'play');
 assert.throws(()=>act(s,'P4',{type:'bid',value:1,review:0},0));
 assert.deepEqual(s.reviewCounts,{0:1});
});
for(const mode of ['short','standard'])for(const teamReward of [false,true]){
 test(mode+' threshold + tie, once, '+teamReward,()=>{
  const s=fixture(3,1);Object.assign(s,{mode,teamReward,stressLimit:mode==='short'?4:6});
  s.players[0].stress=s.players[1].stress=s.stressLimit-2;
  bid(s,[0,0,1]);play(s,[0,1,2]);
  assert.equal(s.players[0].stress,s.stressLimit-(teamReward?0:1));
  if(teamReward){
   assert.deepEqual(s.rankGroups,[[0,1],[2]]);assert.deepEqual(s.winners,[0,1]);
   assert.match(raceBreakdown(read(s),s.players[0]),/전원 적중/);
   const once=structuredClone(s);settle(s);assert.deepEqual(s,once);
   assert.equal(read(s).officeStory,'exit');
  }else assert.equal(s.phase,'score');
 });
}
for(const [label,bids,cards,event,hit] of [
 ['all miss',[1,1,0],[0,1,2],23,false],['void zero',[0,0,0],[0,59,2],23,true],
 ['one too many',[1,0,1],[0,1,2],23,false],['meeting cap',[0,0,1],[39,40,51],9,true]
])test('team '+label,()=>{
 const s=fixture(3,1);Object.assign(s,{teamReward:true,event,maxRounds:1});
 s.players.forEach(p=>p.hand=[cards[p.seat]]);
 bid(s,bids);play(s,cards);
 assert.ok(s.players.every(p=>!!p.raceScore.teamBonus===hit));
 if(label==='all miss')assert.equal(read(s).officeStory,'miss');
});
test('official exception counts, past retirees excluded, projections award nothing',()=>{
 const s=fixture(4);s.players[3].out=true;s.order.pop();s.teamReward=true;
 bid(s,[1,1,0]);s.players[0].points=2;s.players[1].points=1;
 s.history=[{winner:1,table:[{seat:0,card:60}]}];s.players[1].stress=4;
 assert.equal(read(s).players[1].retirementOnCurrentResult,undefined);
 settle(s);assert.equal(s.players[0].raceScore.teamBonus,1);assert.equal(s.players[3].stress,0);
 assert.equal(s.players[1].out,true);
});
test('no story on early agreement or forfeit',()=>{
 for(const key of ['forfeitEnd','agreedRetirement'])assert.deepEqual(officeLines({phase:'end',[key]:true,officeStory:'miss'}),[]);
});

test('lobby updates and aborted games never trigger office effects',()=>{
 const s=fixture();s.phase='lobby';delete s.event;
 assert.equal(officeMoment(read(s),read(s)),undefined);
 const {before,after}=final([12,1,2]);
 assert.equal(officeMoment(before,{...after,forfeitEnd:true}),undefined);
 assert.equal(officeMoment(before,{...after,agreedRetirement:true}),undefined);
});
test('transfer publishes only once and incomplete bids stay silent',()=>{
 const s=fixture();s.bidBeforeTransfer=true;s.event=11;
 const before=read(s);bid(s,[0,0,0]);
 assert.equal(officeMoment(before,read(s)),'nobody');
 assert.equal(officeMoment(read(s),{...read(s),phase:'play'}),undefined);
 const partial=read(s);partial.players[0].bid=null;assert.equal(officeMoment(before,partial),undefined);
});
test('six reviewers with a tied top aggregate or a leaver produce no report',()=>{
 for(const leave of [true,false]){
  const s=fixture(6,1);s.peerReview=true;
  bid(s,[0,0,0,0,0,1],leave?[5,5,5]:[5,5,5,0,0,0]);
  if(leave)s.players[4].left=true;
  s.history=[{winner:5,table:[]}];settle(s);
  assert.equal(read(s).reviewResult,undefined);
 }
});
test('shared +1 is applied after grace, before final rank and once only',()=>{
 const s=fixture(3,1);s.maxRounds=1;s.teamReward=true;
 s.players[0].hand=[65];s.players[1].stress=-6;
 bid(s,[0,0,1]);play(s,[65,1,2]);
 assert.deepEqual(s.players.map(p=>p.stress),[2,-5,0]);
 assert.deepEqual(s.rankGroups,[[0],[2],[1]]);
 assert.equal(s.players[1].raceScore.blessingRecovery,1);
});
test('ordinary 3-trick exact total, too few, too many and meeting conversion',()=>{
 for(const [event,bids,hit] of [[23,[2,1,0],true],[23,[1,1,0],false],[23,[2,1,1],false],[9,[2,2,0],true]]){
  const s=fixture();s.teamReward=true;s.event=event;
  const hands=[[12,0,1],[25,14,13],[39,51,41]];
  s.players.forEach(p=>p.hand=hands.map(row=>row[p.seat]));
  bid(s,bids);
  for(const row of hands)play(s,row);
  if(event===9)assert.equal(s.players[1].points,2);
  assert.equal(!!s.players[0].raceScore.teamBonus,hit);
 }
});
test('active players have no spectator prediction UI',async()=>{
 const {watchPick}=await import('../docs/office-moments.mjs');
 const s=fixture();bid(s,[0,0,0]);assert.equal(watchPick(read(s)),undefined);
});

test('review stays private through dispatch, reconnect, recovery, observers, and signed RTC updates',async()=>{
 const {createHmac}=await import('node:crypto');
 const {peerSnapshots}=await import('../supabase/functions/game/peer-snapshot.mjs');
 const {publicRoomSnapshot,roomVerifier}=await import('../docs/room-peers.js');
 const sign=peerSnapshots(x=>createHmac('sha256','local-only').update(x).digest('hex'));
 let state=fixture(6,1),version=1;
 Object.assign(state,{peerReview:true,presence:Object.fromEntries(state.players.map(p=>[p.uid,10000]))});
 const store={get:async()=>structuredClone({state,version}),save:async(k,v,next)=>{
  assert.equal(v,version++);state=next;return true;
 }};
 const call=(uid,type,extra={})=>dispatch(store,uid,{...flags,code:'ROOM22',phase:state.phase,round:state.round,trick:1,
  peerSync:true,peerPublish:true,peerKey:true,type,...extra},()=>10001,sign);
 const scrub=async result=>{
  assert.doesNotMatch(JSON.stringify(result),/"(review|reviewCounts|reviewResult|uid|botMove|reachedFloor)"/);
  assert.equal(result.teamReward,undefined);
  assert.ok(result.players.every(p=>p.bid===null&&!('hand' in p)));
  const pub=publicRoomSnapshot(result);
  for(const k of ['hand','legal','myBid','me','reviewCounts','review','reviewResult'])assert.equal(k in pub,false);
  const verify=await roomVerifier(result.peerKey);
  assert.equal(await verify(pub,...result.peerProof),true);
 };
 const request={value:0,review:5,teamReward:true,peerReview:false};
 for(let i=0;i<3;i++)await scrub(await call('P'+i,'bid',request));
 assert.deepEqual(state.reviewCounts,{5:3});
 const player=await call('P4','read');await scrub(player);
 assert.deepEqual(player.hand,[4]);assert.equal(player.myBid,null);
 const spectator=await call('Watcher','spectate',{name:'방문자'});await scrub(spectator);
 assert.deepEqual(spectator.hand,[]);assert.deepEqual(spectator.legal,[]);
 await assert.rejects(call('Watcher','bid',request));
 await assert.rejects(call('P1','bid',request));
 const returned=await call('New','recover',{name:'PM0'});await scrub(returned);
 assert.equal(returned.myBid,0);assert.deepEqual(returned.hand,[0]);
 await scrub(await call('New','pulse'));
 const before=await call('P4','read');
 state.reviewCounts={4:3};
 assert.deepEqual(await call('P4','read'),before);
 state.reviewCounts={5:3};
 for(let i=3;i<6;i++)await call('P'+i,'bid',{value:i===5?1:0});
 assert.equal((await call('Watcher','read')).reviewResult,undefined);
 for(const p of state.players)await call(p.uid,'play',{value:p.seat});
 const result=await call('Watcher','read');
 assert.deepEqual(result.reviewResult,{seat:5,count:3,hit:true});
 assert.equal(state.reviewCounts,undefined);
 assert.equal(result.players.length,6);
});
test('old room flags cannot be switched on by a bid or a read, even by the host',async()=>{
 let state=fixture(5,1);
 const store={get:async()=>({version:1,state:structuredClone(state)}),save:async(k,v,next)=>{state=next;return true}};
 for(const type of ['bid','read','pulse']){
  const s=await dispatch(store,'P0',{...flags,phase:'bid',code:'ROOM22',trick:1,round:1,type,value:0,review:1,peerReview:true,teamReward:true},()=>10000);
  assert.ok(!s.peerReview&&!s.teamReward&&!state.reviewCounts);
 }
});
test('AI seats cannot vote or defeat the minimum group size',async()=>{
 const s=fixture(6);s.peerReview=true;s.players[5].bot=true;
 bid(s,[0,1,0,1,0,1],[4,4,4,4,2,1]);
 assert.equal(s.reviewCounts,undefined);
 const {reviewChoice}=await import('../docs/office-moments.mjs');
 assert.equal(reviewChoice({...read(s),phase:'bid'},{}),undefined);
});

test('one voice per public resolution, ignoring empty holds and cancelled tricks',()=>{
 const last={table:[{seat:0,card:12},{seat:1,card:62},{seat:2,card:3}]};
 const s={phase:'play',exitRace:true,history:[last]};
 assert.equal(voiceFor(s,null,null,true),undefined);
 last.table[1].holds=0;
 assert.equal(voiceFor(s,null,null,false),undefined);
 assert.equal(voiceFor(s,null,null,true),'hold');
 last.voided=true;
 assert.equal(voiceFor(s,null,null,true),undefined);
 last.table[2].card=59;
 assert.equal(voiceFor(s,null,'shutdown',true),'clock');
 s.phase='score';s.players=[0,1,2].map(seat=>({seat,bid:1,points:0}));
 assert.equal(voiceFor(s,null,'shutdown',true),'miss');
 assert.equal(voiceFor(s,null,null,false,true),'miss');
 assert.equal(voiceFor(s,null,null,false),undefined);
 s.players[1].raceScore={excused:true};
 assert.equal(voiceFor(s,null,'shutdown',true),'clock');
});
test('zero and official handoff take priority over secondary lines',()=>{
 const s={phase:'score',exitRace:true,history:[]};
 assert.equal(voiceFor(s,{seat:0},null,true),'zero');
 assert.equal(voiceFor(s,null,'handoff',false),'handoff');
 for(const flag of ['forfeitEnd','agreedRetirement','timedOut'])assert.equal(voiceFor({...s,[flag]:true},{seat:0},null,true),undefined);
});
