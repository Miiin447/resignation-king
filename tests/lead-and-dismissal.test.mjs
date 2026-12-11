import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act,expireSeats,legal,room,view} from '../supabase/functions/game/rules.mjs';
import {raceBreakdown} from '../docs/race-summary.mjs';

function setup(event,count=3){
 const state=room('short',true,true);
 for(let i=0;i<count;i++)act(state,'p'+i,{type:'join',name:'P'+i});
 state.remaining=[event];
 act(state,'p0',{type:'start',value:'round-hand-ai-events-v5'});
 Object.assign(state,{event,leader:0,turn:0,order:state.players.map(p=>p.seat),stressLimit:6});
 return state;
}
test('the bid lead is the actual opening seat, including the same-opener event when a seat expires',()=>{
 for(const event of [23,30]){
  const state=setup(event,4);
  assert.equal(view(state,'p1').firstTrickLead,0);
  assert.equal(view(state,'p1').trickLead,null);
  expireSeats(state,[0],[],100);
  const expected=event===30?1:0;
  assert.equal(view(state,'p1').firstTrickLead,expected);
  for(const uid of ['p1','p2','p3'])act(state,uid,{type:'bid',value:0});
  assert.equal(view(state,'p1').trickLead,expected);
  if(event===30)act(state,'p1',{type:'play',value:view(state,'p1').legal[0]});
  assert.equal(state.table[0].seat,expected);
 }
});
function card60(event,bid,second,initial=1){
 const state=setup(event);
 state.round=2;
 const hands=[[60,second],[0,1],[2,3]];
 state.players.forEach((p,i)=>{p.hand=hands[i];p.stress=initial});
 [bid,1,1].forEach((value,i)=>act(state,'p'+i,{type:'bid',value}));
 while(state.phase==='play'){
  const player=state.players[state.turn];act(state,player.uid,{type:'play',value:legal(state,player)[0]});
 }
 return view(state,'p0');
}
test('card 60 only offsets a hit after losing the trick; 0 bidding and combined effects still work',()=>{
 for(const [event,bid,second,delta,change] of [[23,1,12,-1,0],[23,2,12,-1,0],[23,0,4,-1,-1],[14,1,12,0,1],[23,0,13,-1,1]]){
  const result=card60(event,bid,second);
  const player=result.players[0];
  assert.equal(result.history[0].winner,2);
  assert.equal(player.delta,delta);
  assert.equal(player.raceScore.change,change);
  if(bid===2)assert.match(raceBreakdown(result,player),/비딩 실패로 미반영/);
 }
});
test('card 60 can win a trick of losing specials when it is led, with no loss effect',()=>{
 const state=setup(23);
 state.players.forEach((p,i)=>p.hand=[[60,52,59][i]]);
 for(let i=0;i<3;i++)act(state,'p'+i,{type:'bid',value:i===0?1:0});
 for(let i=0;i<3;i++)act(state,'p'+i,{type:'play',value:state.players[i].hand[0]});
 assert.equal(state.history[0].winner,0);
 assert.equal(state.players[0].delta,0);
 assert.equal(state.players[0].raceScore.change,1);
});
test('settlement distinguishes a printed blessing and zero stress actually removed',()=>{
 const state=setup(23);
 const rendered=raceBreakdown({event:{id:23},history:[{stressEffects:[{seat:0,amount:-2,card:65}]}]},
  {seat:0,stress:0,bid:2,points:1,raceScore:{base:0,modifier:0,change:0}});
 assert.match(rendered,/은총 효과 −2 \(2칸 감소\) · 실제 0/);
 assert.match(rendered,/실제 스트레스 변화 0칸/);
});
