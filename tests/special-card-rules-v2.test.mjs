import assert from 'node:assert/strict';
import test from 'node:test';
import {act,deck,expireSeats,room,settle,view} from '../supabase/functions/game/rules.mjs';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {finalRankLabels,raceBreakdown} from '../docs/race-summary.mjs';

function game(event,hands,bids,extra={}){
 return {exitRace:true,cardRulesV2:true,mode:'short',maxRounds:4,stressLimit:4,phase:'play',round:hands[0].length,
  trick:1,event,carryPressure:true,immediateAccuracyBonus:true,rebalancedEvents:true,redistributionPenalty:true,boundedBids:true,
  noEscapePenalty:true,teamsLossBonus:true,rebalancedBlessing:true,handGrowth:true,order:hands.map((_,i)=>i),leader:0,turn:0,
  table:[],history:[],winners:[],players:hands.map((hand,seat)=>({uid:'p'+seat,seat,name:'P'+seat,bid:bids[seat],points:0,
  stress:0,out:false,hand:[...hand],delta:0})),...extra};
}
function play(state,cards){
 for(const card of cards)act(state,state.players[state.turn].uid,{type:'play',value:card},1);
}

test('void spends every card, suppresses Teams, Blessing and the last-trick event, then scores base bids',()=>{
 const state=game(14,[[59],[64],[65]],[0,0,1]);
 state.players.forEach(p=>{p.stress=2});
 play(state,[59]);
 assert.equal(view(state,'p1').tableVoiding,true);
 assert.equal(view(state,'p1').tableLeader,null);
 play(state,[64,65]);
 assert.equal(state.phase,'end');
 assert.deepEqual(state.rankGroups,[[0,1],[2]]);
 assert.deepEqual(state.players.map(p=>p.points),[0,0,0]);
 assert.equal(state.history[0].winner,null);
 assert.equal(state.history[0].voided,true);
 assert.deepEqual(state.history[0].stressEffects,[]);
 assert(state.players.every(p=>p.hand.length===0));
 assert.equal(view(state,'watcher',true).history[0].voided,true);
 const unchanged=structuredClone(state);
 assert.throws(()=>act(state,'p0',{type:'play',value:59},1));
 assert.deepEqual(state,unchanged);
});
test('the expected leader takes the next slot, with exception to same opener and clockwise fallback',()=>{
 const state=game(30,[[59,0],[14,13],[26,27]],[1,1,0]);
 play(state,[59,14,26]);
 assert.equal(state.turn,1);
 assert.equal(view(state,'p0').history[0].nextLead,1);
 expireSeats(state,[1],[],1);
 assert.equal(state.turn,2);
 const fallback=game(23,[[59,0],[65,13]],[1,1]);
 play(fallback,[59,65]);
 assert.equal(fallback.turn,0);
 const headToHead=game(23,[[59,0],[14,13]],[1,1]);
 play(headToHead,[59]);
 expireSeats(headToHead,[1],[],1);
 assert(headToHead.forfeitEnd&&headToHead.history.length===0);
});
test('a void does not transfer effects from a prior trick or prevent event 28 revision',()=>{
 const state=game(19,[[12,59],[1,64],[0,65]],[1,0,0]);
 play(state,[12,1,0,59,64,65]);
 assert.deepEqual(state.history.map(h=>h.stressEffects.length),[1,0]);
 assert.deepEqual(state.players.map(p=>p.stress),[2,2,2]);
 const revision=game(28,[[59,0],[14,13],[26,27]],[1,1,0]);
 play(revision,[59,14,26]);
 assert.equal(revision.phase,'bid-revision');
 assert.equal(revision.trick,2);
 assert.deepEqual(revision.players.map(p=>p.bid),[1,1,0]);
});
test('only a valid losing card excuses one excess scored win, while actual wins stay distinct',()=>{
 const state=game(9,[[51,12,60],[46,3,11],[39,0,10]],[2,1,0]);
 play(state,[51,46,39,12,3,0,60,11,10]);
 const player=view(state,'p0').players[0];
 assert.equal(player.actualWins,2);
 assert.equal(player.points,3);
 assert.equal(player.raceScore.excused,true);
 assert.equal(player.stress,1);
 assert.match(raceBreakdown(view(state,'p0'),player),/초과 1승 인정/);
 assert.equal(state.history[2].winner,1);
 const voided=game(23,[[12,11,60],[1,2,59],[3,4,5]],[1,0,0]);
 play(voided,[12,1,3,11,2,4,60,59,5]);
 assert.equal(voided.players[0].points,2);
 assert.equal(voided.players[0].raceScore.excused,undefined);
 const zero=game(23,[[60],[12],[0]],[0,1,0]);
 play(zero,[60,12,0]);
 assert.equal(zero.players[0].raceScore.excused,undefined);
 assert.equal(zero.players[0].stress,2);
});
test('a recorded valid loss is consumed as one forgiveness; extra wins and zero bids are excluded',()=>{
 const state=game(26,[[1,2,3,4],[5,6,7,8],[9,10,11,12]],[1,1,0],{round:4});
 state.players.forEach((p,i)=>{p.points=[2,3,1][i];p.stress=2});
 const cardLoss={winner:1,table:[{seat:0,card:60},{seat:1,card:12}],stressEffects:[]};
 state.history=[cardLoss,structuredClone(cardLoss)];
 settle(state);
 assert.equal(state.players[0].raceScore.excused,true);
 assert.equal(state.players[0].stress,3);
 assert.equal(state.players[1].raceScore.finalPressureApplied,-1);
 assert.equal(state.players[1].stress,1);
 assert.equal(state.players[2].raceScore.finalPressure,undefined);
 assert.deepEqual(state.rankGroups,[[0],[1,2]]);
 assert(state.players.every(p=>p.pendingPressure===undefined));
 assert.equal(finalRankLabels(view(state,'p0')).get(1),'임원 등기');
});
test('final redistribution applies only to unexcused overshoot and never lowers zero or negative stress',()=>{
 const state=game(21,[[1],[2],[3]],[1,1,0],{round:4});
 state.players.forEach((p,i)=>{p.points=[2,2,1][i];p.stress=[3,0,-1][i]});
 state.history=[{winner:1,table:[{seat:0,card:60},{seat:1,card:12}],stressEffects:[]}];
 assert.match(view(state,'p0').event.text,/이번 정산에서 스트레스 −1/);
 settle(state);
 assert.deepEqual(state.rankGroups,[[0],[1],[2]]);
 assert.deepEqual(state.players.map(p=>p.stress),[4,0,-1]);
 assert.equal(state.players[1].raceScore.finalPressureApplied,0);
 assert.equal(state.players[2].raceScore.finalPressureApplied,0);
 const earlier=game(21,[[1],[2],[3]],[1,1,0],{round:2});
 earlier.players[0].points=2;
 settle(earlier);
 assert.equal(earlier.players[0].pendingPressure,-1);
 assert.equal(earlier.players[0].raceScore.finalPressure,undefined);
});
test('only capable newly created rooms opt in and an older client cannot enter a new-rules game',async()=>{
 const records=new Map();
 const store={
  async create(code,state){if(records.has(code))return false;records.set(code,{version:1,state:structuredClone(state)});return true},
  async get(code){return structuredClone(records.get(code))},
  async save(code,version,state){if(records.get(code)?.version!==version)return false;records.set(code,{version:version+1,state:structuredClone(state)});return true}
 };
 const send=(uid,action)=>dispatch(store,uid,action,()=>1000);
 const old=await send('old',{type:'create',name:'Old'});
 const fresh=await send('new',{type:'create',name:'New',cardRulesV2:true});
 assert.equal(old.cardRulesV2,undefined);
 assert.equal(fresh.cardRulesV2,true);
 await assert.rejects(send('old',{type:'join',code:fresh.code,name:'Old'}),/새로고침/);
 assert.equal((await send('new',{type:'pulse',code:fresh.code,cardRulesV2:true,presenceV2:true})).cardRulesV2,true);
 assert.equal((await send('old',{type:'read',code:old.code,cardRulesV2:true})).cardRulesV2,undefined);
});
test('single physical copies survive deals and simultaneous transfer for all supported seat counts',()=>{
 assert.equal(deck.filter(card=>card===60).length,1);
 assert.equal(deck.filter(card=>card===59).length,1);
 assert.equal(deck.filter(card=>card===52).length,1);
 for(let seats=3;seats<=6;seats++){
  const state=room('standard',true,true);
  Object.assign(state,{cardRulesV2:true,bidBeforeTransfer:true,remaining:[11],round:6,maxRounds:7,stressLimit:7});
  for(let i=0;i<seats;i++)act(state,'p'+i,{type:'join',name:'P'+i},0);
  act(state,'p0',{type:'start',value:'round-hand-ai-events-v5'},0);
  const before=state.players.flatMap(p=>p.hand).sort((a,b)=>a-b);
  assert.equal(before.length,seats*7);
  const holder=state.players.findIndex(p=>p.hand.includes(60));
  for(const p of state.players)act(state,p.uid,{type:'bid',value:1},1);
  for(const p of state.players)act(state,p.uid,{type:'choose',value:p.hand.includes(60)?60:p.hand[0]},1);
  assert.deepEqual(state.players.flatMap(p=>p.hand).sort((a,b)=>a-b),before);
  assert(state.players.every(p=>p.hand.length===7&&p.hand.filter(c=>c===60).length<=1));
  if(holder>=0)assert(state.players[(holder+1)%seats].hand.includes(60));
 }
});
