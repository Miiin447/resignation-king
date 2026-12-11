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
