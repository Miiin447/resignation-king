import assert from 'node:assert/strict';
import test from 'node:test';
import {raceBreakdown,preventedRetirement} from '../docs/race-summary.mjs';
const state={exitRace:true,me:0,players:[{stress:0}],event:{id:23},stressLimit:3};
test('settlement explains offset, cap and reservation once',()=>{
 const p={bid:0,points:0,delta:0,raceScore:{base:2,modifier:0,change:2,carried:true}};
 assert.match(raceBreakdown(state,p),/지난 이벤트 예약 \+1 → 합계 \+1 → 실제 보정 0 \(상한 \+2\)/);
 p.bid=p.points=1;p.raceScore={base:1,modifier:1,change:2,carried:true};
 assert.match(raceBreakdown(state,p),/지난 이벤트 예약 \+1 → 합계 \+1 → 실제 보정 \+1/);
 p.delta=-1;p.raceScore.modifier=0;p.raceScore.change=1;
 assert.match(raceBreakdown(state,p),/트릭 -1, 지난 이벤트 예약 \+1 → 합계 0 → 실제 보정 0/);
});
test('gold notice requires crossing back below the actual threshold',()=>{
 for(const limit of [3,5]){
 const s={...state,stressLimit:limit};
 for(const [stress,recovery,expected] of [[limit-2,2,true],[limit-1,0,false],[limit-2,1,false],[limit,2,false]]){
 assert.equal(preventedRetirement(s,{stress,raceScore:{blessingRecovery:recovery}}),expected);
 }
 }
});

test('only an otherwise effective last-trick event gets the round cap explanation',()=>{
 const message='이벤트 +1 조건 충족 · 라운드 상한으로 추가 없음';
 for(const id of [14,31]){
  const effect={seat:0,amount:1};
  const last={table:[{seat:0,card:52}],winner:1,stressEffects:[effect]};
  const base={...state,event:{id},history:[last]};
  const p={seat:0,bid:0,points:0,delta:1,raceScore:{base:2,modifier:0,change:2}};
  assert.equal(raceBreakdown(base,p).includes(message),id===31);
  assert.ok(!raceBreakdown(base,{...p,points:1}).includes(message));
  assert.ok(!raceBreakdown(base,{...p,bid:1,points:1,raceScore:{base:1,modifier:1,change:2}}).includes(message));
  for(const carried of [true,-1]){
   assert.ok(!raceBreakdown(base,{...p,raceScore:{...p.raceScore,carried}}).includes(message));
  }
  assert.ok(!raceBreakdown({...base,history:[{stressEffects:[{...effect,card:64}]}]},p).includes(message));
 }
});
