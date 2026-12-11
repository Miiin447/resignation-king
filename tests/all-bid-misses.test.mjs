import assert from 'node:assert/strict';
import test from 'node:test';
import {act,settle,view} from '../supabase/functions/game/rules.mjs';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {raceBreakdown} from '../docs/race-summary.mjs';

function fixture(event,bids,points,stress,extra={}){
 const order=bids.map((_,i)=>i);
 return {exitRace:true,cardRulesV2:true,balanceRulesV1:true,allBidMissV1:true,carryPressure:true,noEscapePenalty:true,
  rebalancedEvents:true,redistributionPenalty:true,phase:'play',round:3,maxRounds:4,stressLimit:4,mode:'short',
  zeroBidRisk:true,handGrowth:true,event,order,trick:3,turn:0,table:[],history:[],winners:[],
  players:bids.map((bid,seat)=>({uid:'p'+seat,seat,name:'P'+seat,bid,points:points[seat],stress:stress[seat],delta:0,hand:[],out:false})),
  ...extra};
}

test('positive overshoots and undershoots use the same −1 as a zero miss, with the prior hit rewards',()=>{
 const s=fixture(23,[1,2,0,1,0],[2,1,1,1,0],[0,0,0,0,0]);
 settle(s);
 assert.deepEqual(s.players.map(p=>p.stress),[-1,-1,-1,1,2]);
 assert.deepEqual(s.players.map(p=>p.raceScore.base),[-1,-1,-1,1,2]);
 const v=view(s,'p0');
 assert.equal(v.allBidMissV1,true);
 assert.match(raceBreakdown(v,v.players[0]),/실제 스트레스 변화 −1/);
 const old=fixture(23,[1,2,0],[2,1,1],[0,0,0],{allBidMissV1:false});
 settle(old);
 assert.deepEqual(old.players.map(p=>p.stress),[0,0,-1]);
 assert.equal(view(old,'p0').allBidMissV1,undefined);
});

test('any miss can reach the −5 floor and positive and zero hits still recover normally',()=>{
 const s=fixture(23,[1,2,0,2,0],[0,1,1,2,0],[-4,-5,-4,-3,-3]);
 settle(s);
 assert.deepEqual(s.players.map(p=>p.stress),[-5,-5,-5,-2,-1]);
 const v=view(s,'p1');
 assert.equal(v.players[1].raceScore.stressFloorApplied,-5);
 assert.match(raceBreakdown(v,v.players[1]),/최저 −5칸 적용/);
});

test('a valid rescued overshoot counts as a hit; winning or voiding that trick cannot rescue it',()=>{
 for(const [name,history,expected] of [
  ['loss',{winner:1,table:[{seat:0,card:60},{seat:1,card:12}]},1],
  ['win',{winner:0,table:[{seat:0,card:60},{seat:1,card:52}]},-1],
  ['void',{winner:null,voided:true,table:[{seat:0,card:60},{seat:1,card:59}]},-1]
 ]){
  const s=fixture(23,[1,1,0],[2,1,0],[0,0,0],{history:[history]});
  settle(s);
  assert.equal(s.players[0].stress,expected,name);
  assert.equal(!!s.players[0].raceScore.excused,expected===1,name);
 }
});

test('last-round pressure and blessing cannot deepen negative stress or lift it to zero',()=>{
 const s=fixture(26,[3,3,3,1],[0,0,0,1],[0,3,-5,-2],{round:4,trick:4});
 s.history=[{winner:1,table:[{seat:1,card:12},{seat:3,card:65}],stressEffects:[{seat:0,amount:-1,card:65}]}];
 settle(s);
 assert.deepEqual(s.players.map(p=>p.stress),[-1,1,-5,-1]);
 assert.equal(s.players[0].raceScore.finalPressureApplied,0);
 assert.equal(s.players[0].raceScore.blessingRecovery,undefined);
 assert.equal(s.players[1].raceScore.finalPressureApplied,-1);
 assert.deepEqual(s.rankGroups,[[1],[0,3],[2]]);
});

test('the rule and 6/4 retirement thresholds are fixed at room creation',async()=>{
 const records=new Map();
 const store={
  async create(code,state){if(records.has(code))return false;records.set(code,{version:1,state:structuredClone(state)});return true;},
  async get(code){return structuredClone(records.get(code));},
  async save(code,version,state){if(records.get(code)?.version!==version)return false;records.set(code,{version:version+1,state:structuredClone(state)});return true;}
 };
 const common={cardRulesV2:true,balanceRulesV1:true,agreedRetirementV1:true};
 const send=(uid,arg)=>dispatch(store,uid,{...common,...arg},()=>1000);
 const old=await send('old',{type:'create',name:'Old'});
 const full=await send('full',{type:'create',name:'Full',allBidMissV1:true});
 const short=await send('short',{type:'create',name:'Short',allBidMissV1:true,mode:'short'});
 const latest=await send('latest',{type:'create',name:'Latest',allBidMissV1:true,bidErrorPenaltyV1:true});
 const rewards=await send('rewards',{type:'create',name:'Rewards',allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true});
 const uncapped=await send('uncapped',{type:'create',name:'Uncapped',allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true});
 const deep=await send('deep',{type:'create',name:'Deep',allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true});
 assert.equal(deep.deepGraceV1,true);
 assert.equal(uncapped.deepGraceV1,undefined);
 await assert.rejects(send('uncapped',{type:'join',name:'Uncapped',code:deep.code,allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true}),/새로고침/);
 assert.equal(uncapped.fullBidRewardV1,true);
 assert.equal(rewards.fullBidRewardV1,undefined);
 assert.equal((await send('rewards',{type:'pulse',code:rewards.code,allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true})).fullBidRewardV1,undefined);
 await assert.rejects(send('rewards',{type:'join',name:'Rewards',code:uncapped.code,allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true}),/새로고침/);
 assert.equal(rewards.bidRewardV1,true);
 assert.equal(latest.bidRewardV1,undefined);
 assert.equal((await send('latest',{type:'pulse',code:latest.code,allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true})).bidRewardV1,undefined);
 await assert.rejects(send('latest',{type:'join',name:'Latest',code:rewards.code,allBidMissV1:true,bidErrorPenaltyV1:true}),/새로고침/);
 assert.equal(latest.bidErrorPenaltyV1,true);
 assert.equal(full.bidErrorPenaltyV1,undefined);
 await assert.rejects(send('full',{type:'join',name:'Full',code:latest.code,allBidMissV1:true}),/새로고침/);
 assert.equal((await send('full',{type:'pulse',code:full.code,allBidMissV1:true,bidErrorPenaltyV1:true})).bidErrorPenaltyV1,undefined);
 assert.equal(old.allBidMissV1,undefined);
 assert.deepEqual([full.allBidMissV1,full.maxRounds,full.stressLimit],[true,7,6]);
 assert.deepEqual([short.allBidMissV1,short.maxRounds,short.stressLimit],[true,4,4]);
 await assert.rejects(send('old',{type:'join',name:'Old',code:full.code}),/새로고침/);
 assert.equal((await send('old',{type:'pulse',code:old.code,allBidMissV1:true})).allBidMissV1,undefined);
 assert.equal((await send('full',{type:'pulse',code:full.code,allBidMissV1:true})).allBidMissV1,true);
});

test('positive bids lose the absolute error, and missed zero bids lose the round number',()=>{
 const s=fixture(23,[3,1,0,0,1],[1,3,1,0,1],[2,2,2,0,0],{bidErrorPenaltyV1:true});
 settle(s);
 assert.deepEqual(s.players.map(p=>p.raceScore.base),[-2,-2,-3,2,1]);
 assert.deepEqual(s.players.map(p=>p.stress),[0,0,-1,2,1]);
 const v=view(s,'p0');
 assert.equal(v.bidErrorPenaltyV1,true);
 assert.match(raceBreakdown(v,v.players[0]),/실제 스트레스 변화 −2/);
});

test('late zero bids use the full round number before the −5 floor',()=>{
 for(const [mode,round,maxRounds] of [['short',4,4],['standard',7,7]]){
  const s=fixture(23,[0,0,0],[1,1,1],[2,-2,0],{bidErrorPenaltyV1:true,mode,round,maxRounds});
  settle(s);
  assert.deepEqual(s.players.map(p=>p.raceScore.base),[-round,-round,-round]);
  assert.deepEqual(s.players.map(p=>p.stress),[2-round,-5,Math.max(-5,-round)]);
  assert.equal(s.players[1].raceScore.stressFloorApplied,-5);
 }
});

test('saved rooms still use fixed loss and a valid rescued bid retains its hit reward',()=>{
 const previous=fixture(23,[3,1,0],[1,3,1],[0,0,0]);
 settle(previous);
 assert.deepEqual(previous.players.map(p=>p.stress),[-1,-1,-1]);
 assert.equal(view(previous,'p0').bidErrorPenaltyV1,undefined);
 const current=fixture(23,[1,3,0],[2,0,0],[0,-4,0],{bidErrorPenaltyV1:true});
 current.history=[{winner:1,table:[{seat:0,card:60},{seat:1,card:12}]}];
 settle(current);
 assert.deepEqual(current.players.map(p=>p.stress),[1,-5,2]);
 assert.equal(current.players[0].raceScore.excused,true);
});

test('positive hit rewards scale through 3 and use the submitted bid on a rescued hit',()=>{
 for(const [bid,points,reward] of [[1,1,1],[2,2,2],[3,3,3],[4,4,3],[2,3,2]]){
  const s=fixture(23,[bid,0,1],[points,0,0],[0,0,0],{round:4,bidErrorPenaltyV1:true,bidRewardV1:true});
  if(bid!==points)s.history=[{winner:1,table:[{seat:0,card:60},{seat:1,card:12}]}];
  settle(s);
  assert.equal(s.players[0].raceScore.base,reward);
  assert.equal(s.players[0].stress,reward);
  assert.equal(!!s.players[0].raceScore.excused,bid!==points);
 }
});

test('zero hit rewards follow the round and can immediately retire at both current limits',()=>{
 for(const [mode,round,maxRounds,threshold,from,to] of [
  ['short',1,4,4,0,1],['short',4,4,4,0,4],['standard',6,7,6,0,6],
  ['standard',7,7,6,-1,6],['standard',7,7,6,-5,2]
 ]){
  const s=fixture(23,[0,0,round],[0,0,round],[from,0,0],
   {round,maxRounds,mode,stressLimit:threshold,bidErrorPenaltyV1:true,bidRewardV1:true});
  settle(s);
  assert.equal(s.players[0].raceScore.base,round);
  assert.equal(s.players[0].stress,to);
  assert.equal(s.players[0].out,to>=threshold);
  if(from===0&&to>=threshold)assert.deepEqual(s.rankGroups[0],[0,1]);
 }
});

test('PM correction respects the zero cap, regular event correction respects +3 and grace still reduces after the cap',()=>{
 const s=fixture(31,[0,3,1],[0,3,0],[0,0,0],{round:6,maxRounds:7,stressLimit:6,mode:'standard',bidErrorPenaltyV1:true,bidRewardV1:true});
 s.players[0].delta=1;
 s.players[1].delta=1;
 s.history=[{winner:1,table:[{seat:0,card:0},{seat:1,card:12},{seat:2,card:65}],stressEffects:[
  {seat:0,amount:1},{seat:0,amount:-1,card:65},{seat:1,amount:1}
 ]}];
 settle(s);
 assert.deepEqual(s.players.map(p=>p.stress),[5,3,-1]);
 assert.equal(s.players[0].raceScore.blessingRecovery,1);
 const v=view(s,'p0');
 assert.match(v.event.text,/일반 비딩은 최대 \+3칸, 0 비딩은 라운드 번호/);
 assert.match(raceBreakdown(v,v.players[0]),/상한 \+6/);
 assert.match(raceBreakdown(v,v.players[1]),/상한 \+3/);
});

test('latest miss losses and −5 floor are preserved, and previous rooms keep their old hit values',()=>{
 const current=fixture(23,[3,1,0],[1,3,1],[1,1,0],{round:7,maxRounds:7,stressLimit:6,bidErrorPenaltyV1:true,bidRewardV1:true});
 settle(current);
 assert.deepEqual(current.players.map(p=>p.raceScore.base),[-2,-2,-7]);
 assert.deepEqual(current.players.map(p=>p.stress),[-1,-1,-5]);
 const old=fixture(31,[0,3,1],[0,3,0],[0,0,0],{round:4,bidErrorPenaltyV1:true});
 settle(old);
 assert.deepEqual(old.players.map(p=>p.raceScore.base),[2,1,-1]);
 assert.match(view(old,'p0').event.text,/상한은 \+2칸/);
});

test('an accurate positive bid earns the submitted amount through the highest available bid',()=>{
 for(const bid of [1,2,3,4,5,6,7]){
  const s=fixture(23,[bid,0,1],[bid,0,0],[0,-5,0],{round:7,maxRounds:7,stressLimit:6,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true});
  settle(s);
  assert.equal(s.players[0].raceScore.base,bid);
  assert.equal(s.players[0].stress,bid);
  assert.equal(s.players[0].out,bid>=6);
 }
});

test('the PM boost preserves the ordinary gain and cannot push a zero hit above its round',()=>{
 const s=fixture(31,[4,2,0],[4,2,0],[0,0,0],{round:6,maxRounds:7,stressLimit:6,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true});
 s.players[0].delta=1;
 s.players[1].delta=-1;
 s.players[2].delta=1;
 settle(s);
 assert.deepEqual(s.players.map(p=>p.stress),[5,1,6]);
 const v=view(s,'p0');
 assert.equal(v.fullBidRewardV1,true);
 assert.doesNotMatch(v.event.text,/\+3칸/);
 assert.match(raceBreakdown(v,v.players[2]),/상한 \+6/);
 assert.doesNotMatch(raceBreakdown(v,v.players[0]),/상한/);
});

test('zero hits and misses still use the round number, including the negative floor',()=>{
 const s=fixture(23,[0,0,3],[0,1,1],[0,1,0],{round:4,maxRounds:4,stressLimit:4,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true});
 settle(s);
 assert.deepEqual(s.players.map(p=>p.raceScore.base),[4,-4,-2]);
 assert.deepEqual(s.players.map(p=>p.stress),[4,-3,-2]);
 const late=fixture(23,[0,5,1],[1,6,0],[0,-1,0],{round:7,maxRounds:7,stressLimit:6,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true});
 late.history=[{winner:0,table:[{seat:1,card:60},{seat:0,card:12}]}];
 settle(late);
 assert.equal(late.players[0].stress,-5);
 assert.equal(late.players[1].raceScore.excused,true);
 assert.equal(late.players[1].stress,4);
});

test('rooms with the previous reward version still pay +3 on a four-bid hit',()=>{
 const s=fixture(31,[4,0,1],[4,0,0],[0,0,0],{round:4,bidErrorPenaltyV1:true,bidRewardV1:true});
 settle(s);
 assert.equal(s.players[0].stress,3);
 assert.match(view(s,'p0').event.text,/최대 \+3칸/);
});

test('the played blessing loses and applies −2 after the round to every other employee',()=>{
 for(const modern of [true,false]){
  const s=fixture(23,[0,0,1],[0,0,0],[0,-1,0],{round:1,trick:1,rebalancedBlessing:true,
   bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:modern});
  for(const [i,c] of [65,0,12].entries())s.players[i].hand=[c];
  for(const [i,c] of [65,0,12].entries())act(s,'p'+i,{type:'play',value:c},1);
  assert.equal(s.history[0].winner,2);
  assert.deepEqual(s.history[0].stressEffects,[{seat:1,amount:modern?-2:-1,card:65},{seat:2,amount:modern?-2:-1,card:65}]);
  assert.deepEqual(s.players.map(p=>p.stress),modern?[1,-2,-1]:[1,0,0]);
  assert.equal(s.players[0].raceScore.blessingRecovery,undefined);
 }
});

test('a seven-round zero miss and grace share −6, and grace reports the actual one- or two-point reduction',()=>{
 const s=fixture(23,[0,1,1],[1,1,1],[0,-5,-6],{round:7,trick:7,maxRounds:7,stressLimit:6,mode:'standard',
  bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true});
 s.history=[{stressEffects:s.order.map(seat=>({seat,amount:-2,card:65}))}];
 settle(s);
 assert.deepEqual(s.players.map(p=>p.stress),[-6,-6,-6]);
 assert.equal(s.players[0].raceScore.base,-7);
 assert.equal(s.players[0].raceScore.stressFloorApplied,-6);
 assert.deepEqual(s.players.map(p=>p.raceScore.blessingRecovery??0),[0,2,1]);
 const v=view(s,'p0');
 assert.equal(v.deepGraceV1,true);
 assert.match(raceBreakdown(v,v.players[0]),/은총 효과 −2.+실제 0 \(최저 −6칸\)/);
 assert.match(raceBreakdown(v,v.players[2]),/은총 효과 −2.+실제 −1 \(최저 −6칸\)/);
});

test('ordinary final-round pressure still stops at zero even in a room with deeper grace',()=>{
 const s=fixture(26,[2,2,1],[0,0,1],[3,-2,0],{round:4,trick:4,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true});
 settle(s);
 assert.deepEqual(s.players.map(p=>p.stress),[0,-4,1]);
 assert.equal(s.players[0].raceScore.finalPressureApplied,-1);
 assert.equal(s.players[1].raceScore.finalPressureApplied,0);
});

test('an invalidated trick suppresses the blessing even with the lower floor',()=>{
 const s=fixture(23,[0,0,0],[0,0,0],[0,-1,-4],{round:1,trick:1,rebalancedBlessing:true,
  bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true});
 for(const [i,c] of [59,65,12].entries())s.players[i].hand=[c];
 for(const [i,c] of [59,65,12].entries())act(s,'p'+i,{type:'play',value:c},1);
 assert.equal(s.history[0].voided,true);
 assert.deepEqual(s.history[0].stressEffects,[]);
 assert.deepEqual(s.players.map(p=>p.stress),[1,0,-3]);
});
