import assert from 'node:assert/strict';
import test from 'node:test';
import {act,advanceSettlement,events,OWN_BOTH_EVENT,room,settle,view} from '../supabase/functions/game/rules.mjs';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {resignationReason,retirementRecap,raceBreakdown,finalRankLabels} from '../docs/race-summary.mjs';

const flags={cardRulesV2:true,balanceRulesV1:true,allBidMissV1:true,bidErrorPenaltyV1:true,
 bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true,specialCardsV3:true,outcomesV1:true};
const names=['a','b','c','d'];
const trick=(winner,cards=[0,1,2,3])=>({winner,voided:winner===null,stressEffects:[],
 table:cards.map((card,seat)=>({seat,card}))});
function fixture(event=OWN_BOTH_EVENT,round=2){
 const s=room('short',true,true);
 for(const uid of names)act(s,uid,{type:'join',name:uid});
 Object.assign(s,flags,{event,phase:'play',round,trick:round,handGrowth:true,stressLimit:4,maxRounds:4,
  order:[0,1,2,3],leader:0,turn:0,remaining:[23]});
 for(const p of s.players)Object.assign(p,{stress:0,points:0,bid:1,hand:[53],delta:0});
 return s;
}
test('event slot is versioned at create, has equally many slots, and waits until round two',async()=>{
 for(const enabled of [true,false]){
  let state,version=1;
  const store={async create(_,s){state=s;return true},async get(){return {state,version}}};
  const s=await dispatch(store,'a',{type:'create',name:'a',...flags,outcomesV1:enabled});
  assert.equal(!!s.outcomesV1,enabled);
  assert.equal(state.remaining.length,31);
  assert.equal(state.remaining.includes(14),!enabled);
  assert.equal(state.remaining.includes(OWN_BOTH_EVENT),enabled);
  if(!enabled)continue;
  assert.match(events[OWN_BOTH_EVENT][0],/이번 건/);
  await assert.rejects(dispatch(store,'a',{type:'read',code:s.code,...flags,outcomesV1:false}),/새로고침/);
  for(const uid of names.slice(1))act(state,uid,{type:'join',name:uid});
  state.remaining=[23,OWN_BOTH_EVENT];
  act(state,'a',{type:'start',value:'round-hand-ai-events-v5'});
  assert.equal(state.event,23);
  state.phase='score';state.scoreUntil=0;
  advanceSettlement(state,1);
  assert.equal(state.event,OWN_BOTH_EVENT);
 }
});
test('same distinct first and last wins grant a direct +2, with a hit or a miss',()=>{
 for(const [round,winners,bid,bonus] of [
  [2,[0,0],2,2], [2,[0,0],0,2], [3,[0,1,0],2,2],
  [2,[0,1],1,0], [2,[null,0],1,0], [2,[0,null],1,0], [1,[0],1,0],
 ]){
  const s=fixture(OWN_BOTH_EVENT,round);
  s.history=winners.map(seat=>trick(seat));
  Object.assign(s.players[0],{bid,points:winners.filter(n=>n===0).length,stress:2});
  settle(s);
  const p=s.players[0];
  assert.equal(p.raceScore.ownBothBonus??0,bonus);
  assert.equal(p.raceScore.change,p.raceScore.base+bonus);
  if(bonus)assert.match(raceBreakdown(view(s,'a'),p),/첫·마지막 트릭 승리 \+2/);
 }
});
test('legacy event still awards its previous last-win correction and shows the old title',()=>{
 const s=fixture(14,1);
 delete s.outcomesV1;
 s.players.forEach((p,i)=>{p.hand=[i];p.bid=i===3?1:0});
 for (const uid of names)act(s,uid,{type:'play',value:names.indexOf(uid)});
 assert.equal(s.players[3].raceScore.ownBothBonus,undefined);
 assert.equal(s.players[3].raceScore.modifier,1);
 assert.equal(view(s,'a').event.title,'오늘 안에 해주세요');
});
test('conditional warnings use public exact settlement, respect grace and revision, and do not write state',()=>{
 const s=fixture(9);
 s.history=[trick(0,[51,48,47,46])];
 Object.assign(s.players[0],{stress:2,bid:2,points:2});
 Object.assign(s.players[1],{stress:3,bid:0,points:0});
 Object.assign(s.players[2],{stress:3,bid:1,points:0});
 s.blessingRound=7;
 const before=structuredClone(s);
 const watcher=view(s,'observer',true);
 assert.equal(watcher.players[0].actualWins,1);
 assert.equal(watcher.players[0].points,2);
 assert.deepEqual(watcher.players.map(p=>!!p.retirementOnCurrentResult),[true,true,false,false]);
 assert.deepEqual(watcher.hand,[]);
 const previouslyRetired=structuredClone(s);
 previouslyRetired.players[3].out=true;
 previouslyRetired.order=[0,1,2];
 assert.equal(view(previouslyRetired,'observer',true).players[3].bid,null);
 assert.equal(watcher.blessingRound,undefined);
 assert.deepEqual(s,before);
 s.history[0].stressEffects=[{seat:0,amount:-2,card:65},{seat:1,amount:-2,card:65}];
 assert(watcher.players[0].retirementOnCurrentResult);
 assert(!view(s,'observer',true).players[0].retirementOnCurrentResult);
 s.phase='bid-revision';s.players[0].bidRevision=-1;
 const revision=view(s,'observer',true);
 assert.equal(revision.players[0].bid,2);
 assert.equal(revision.players[0].bidRevision,undefined);
 assert(revision.players.every(p=>!p.retirementOnCurrentResult));
 s.phase='bid';
 assert(view(s,'observer',true).players.every(p=>p.bid===null&&!p.retirementOnCurrentResult));
});
test('reason text distinguishes zero and ordinary outcomes; replay uses only confirmed public winners',()=>{
 const s=fixture(23);
 s.history=[trick(1),trick(1)];
 Object.assign(s.players[0],{bid:0,points:0,stress:2});
 Object.assign(s.players[1],{bid:2,points:2,stress:2});
 Object.assign(s.players[2],{bid:0,points:1});
 settle(s);
 const [zero,normal,failed]=s.players;
 assert.match(resignationReason(zero),/0비딩 적중/);
 assert.match(resignationReason(normal),/2비딩 적중/);
 assert.match(resignationReason(failed),/0비딩 실패/);
 assert.equal(retirementRecap(s,zero),null);
 assert.equal(retirementRecap(s,normal).number,2);
 assert.equal(retirementRecap(s,failed),null);
 assert.deepEqual(s.rankGroups[0],[0,1]);
 const labels=finalRankLabels({...view(s,'a'),phase:'end'});
 assert.equal(labels.get(0),'퇴사 성공');
 assert.equal(labels.get(1),'퇴사 성공');
 assert.equal(retirementRecap({...s,event:{id:9}},normal),null);
 assert.equal(retirementRecap({...s,history:[]},normal),null);
});
