import assert from 'node:assert/strict';
import {test} from 'node:test';
import {room,act,view} from '../supabase/functions/game/rules.mjs';
import {raceBreakdown} from '../docs/race-summary.mjs';

function fixture(mode,legacy=false){
 const state=room(mode,true,true);
 for(let i=0;i<4;i++)act(state,'p'+i,{type:'join',name:'P'+i});
 state.remaining=[4,9];
 act(state,'p0',{type:'start'});
 if(state.event!==4)state.event=4;
 if(legacy)delete state.immediateAccuracyBonus;
 Object.assign(state,{leader:0,turn:0,order:[0,1,2,3]});
 state.players.forEach((player,i)=>{player.hand=[i===0?12:i-1];player.stress=1});
 return state;
}
function settle(state){
 [1,0,1,1].forEach((value,i)=>act(state,'p'+i,{type:'bid',value}));
 state.players.forEach((player,i)=>act(state,'p'+i,{type:'play',value:player.hand[0]}));
 return view(state,'p0');
}
for(const mode of ['short','standard']){
 test(mode+' event 4 awards the immediate bonus, preserves zero-bid cap and gives misses no reservation',()=>{
  const state=fixture(mode);
  state.players[1].pendingPressure=true;
  assert.match(view(state,'p0').event.text,/이번 라운드/);
  const result=settle(state);
  const [normal,zero,miss]=result.players;
  assert.equal(normal.raceScore.base,1);
  assert.equal(normal.raceScore.eventBonus,1);
  assert.equal(normal.raceScore.change,2);
  assert.equal(zero.raceScore.base,2);
  assert.equal(zero.raceScore.eventBonus,1);
  assert.equal(zero.raceScore.carried,true);
  assert.equal(zero.raceScore.change,2);
  assert.equal(miss.raceScore.change,0);
  assert.equal(miss.pendingPressure,undefined);
  assert.match(raceBreakdown(result,normal),/정산 이벤트 \+1/);
 });
}
test('an event 4 round dealt with the old rules still promises its existing reservations',()=>{
 const state=fixture('short',true);
 assert.match(view(state,'p0').event.text,/다음 라운드/);
 const result=settle(state);
 assert.equal(result.players[0].raceScore.change,1);
 assert.equal(result.players[2].pendingPressure,true);
});
