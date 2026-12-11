import assert from 'node:assert/strict';
import {test} from 'node:test';
import {settle,view} from '../supabase/functions/game/rules.mjs';
import {raceBreakdown} from '../docs/race-summary.mjs';

function fixture(mode,penalty,event=21,start=0){
 return {event,mode,redistributionPenalty:penalty,round:1,phase:'play',exitRace:true,carryPressure:true,zeroBidRisk:true,
  stressLimit:mode==='short'?6:10,history:[],table:[],winners:[],
  players:[[1,2],[1,0],[1,1]].map(([bid,points],seat)=>({seat,uid:'p'+seat,name:'P'+seat,bid,points,hand:[],delta:0,stress:start,out:false}))};
}
for(const mode of ['short','standard']){
 test(mode+' overachieving books −1 only for next-round hits and keeps the zero floor',()=>{
  const state=fixture(mode,true);
  settle(state);
  assert.deepEqual(state.players.map(p=>p.pendingPressure),[-1,false,false]);
  assert.equal(state.players[0].stress,0);
  assert.match(view(state,'p0').event.text,/−1 예약/);
  assert.equal(view(state,'p0').players[0].pendingPressure,-1);

  state.event=23;
  state.round++;
  Object.assign(state.players[0],{bid:1,points:1});
  settle(state);
  const next=view(state,'p0');
  const me=next.players[0];
  assert.equal(me.stress,0);
  assert.equal(me.raceScore.modifier,-1);
  assert.equal(me.raceScore.carried,-1);
  assert.equal(me.pendingPressure,undefined);
  assert.match(raceBreakdown(next,me),/지난 이벤트 예약 −1/);
 });
}
test('prior positive reservations and other events retain their signs; a miss consumes negative reservations',()=>{
 const legacy=fixture('short',false);
 settle(legacy);
 assert.equal(legacy.players[0].pendingPressure,true);
 assert.match(view(legacy,'p0').event.text,/\+1 예약/);
 const updated=fixture('short',true,23);
 updated.players[0].pendingPressure=true;
 Object.assign(updated.players[0],{bid:1,points:1});
 updated.players[1].pendingPressure=-1;
 settle(updated);
 assert.equal(updated.players[0].raceScore.change,2);
 assert.equal(updated.players[0].raceScore.carried,true);
 assert.equal(updated.players[1].raceScore.change,0);
 assert.equal(updated.players[1].pendingPressure,false);
 const other=fixture('short',true,26);
 settle(other);
 assert.equal(other.players[0].pendingPressure,true);
});

test('rebalanced appeasement softens positive-bid hits and preserves zero bids and old rooms',()=>{
 for(const revised of [false,true]){
  const s={...fixture('standard',true,5,2),rebalancedEvents:revised};
  Object.assign(s.players[0],{bid:0,points:0});
  settle(s);
  const snap=view(s,'p0');
  assert.deepEqual(s.players.map(p=>p.raceScore.change),[2,0,revised?0:2]);
  assert.match(raceBreakdown(snap,snap.players[2]),revised?/유화 정책 −1.*실제 보정 -1/:/유화 정책 \+1.*실제 보정 \+1/);
  assert.equal(snap.event.text.includes('스트레스 −1'),revised);
 }
});
test('maximum errors tie for the new negative reservation and the final round never offers another',()=>{
 const s={...fixture('standard',true,26,2),rebalancedEvents:true,maxRounds:8};
 settle(s);
 assert.deepEqual(s.players.map(p=>p.pendingPressure),[-1,-1,false]);
 assert.match(view(s,'p0').event.text,/−1 예약/);
 s.event=23;s.round=2;
 Object.assign(s.players[0],{bid:1,points:1});
 settle(s);
 assert.equal(s.players[0].raceScore.change,0);
 assert.equal(s.players[0].pendingPressure,false);
 assert.equal(s.players[1].raceScore.change,0);
 assert.equal(s.players[1].pendingPressure,false);
 for(const event of [21,26]){
  const last={...fixture('standard',true,event,2),rebalancedEvents:true,maxRounds:8,round:8};
  assert.match(view(last,'p0').event.text,/마지막 라운드/);
  last.players[2].pendingPressure=-1;
  settle(last);
  assert.equal(last.phase,'end');
  assert.equal(last.players[2].raceScore.carried,-1);
  assert(last.players.every(p=>!p.pendingPressure));
  assert.deepEqual(last.rankGroups.flat().sort(),[0,1,2]);
 }
});
