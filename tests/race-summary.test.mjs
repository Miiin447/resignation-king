import assert from 'node:assert/strict';
import test from 'node:test';
import {revisionReason,raceBreakdown,preventedRetirement} from '../docs/race-summary.mjs';
const state={exitRace:true,me:0,players:[{stress:0}],event:{id:23},stressLimit:3};
test('revision destinations respect mode and stress',()=>{
 assert.match(revisionReason(state,0),/1칸/);
 assert.equal(revisionReason({...state,players:[{stress:1}],trickCount:2},0),'');
 assert.equal(revisionReason({...state,exitRace:false},0),'');
});
test('settlement explains offset, cap and reservation once',()=>{
 const p={bid:0,points:0,delta:0,raceScore:{base:2,modifier:0,change:2,carried:true}};
 assert.match(raceBreakdown(state,p),/지난 예약 \+1 → 합계 \+1 → 실제 보정 0 \(상한 \+2\)/);
 p.bid=p.points=1;p.raceScore={base:1,modifier:1,change:2,carried:true};
 assert.match(raceBreakdown(state,p),/지난 예약 \+1 → 합계 \+1 → 실제 보정 \+1/);
 p.delta=-1;p.raceScore.modifier=0;p.raceScore.change=1;
 assert.match(raceBreakdown(state,p),/트릭 -1, 지난 예약 \+1 → 합계 0 → 실제 보정 0/);
});
test('gold notice requires crossing back below the actual threshold',()=>{
 for(const limit of [3,5]){
 const s={...state,stressLimit:limit};
 for(const [stress,recovery,expected] of [[limit-2,2,true],[limit-1,0,false],[limit-2,1,false],[limit,2,false]]){
 assert.equal(preventedRetirement(s,{stress,raceScore:{blessingRecovery:recovery}}),expected);
 }
 }
});
