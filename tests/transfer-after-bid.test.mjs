import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {act,expireSeats,room,view} from '../supabase/functions/game/rules.mjs';

function setup(mode,count,updated){
 const state=room(mode,true,true);
 if(updated)state.bidBeforeTransfer=true;
 for(let i=0;i<count;i++)act(state,'p'+i,{type:'join',name:'P'+i});
 state.remaining=[11];
 act(state,'p0',{type:'start'});
 const hands=state.players.map(p=>p.hand[0]);
 return {state,hands};
}
for(const [mode,count] of [['short',3],['standard',6]]){
 test(mode+' bids lock before simultaneous transfer to the right and a fresh view sees the final hand',()=>{
  const {state,hands}=setup(mode,count,true);
  assert.equal(state.phase,'bid');
  const opener=state.turn;
  assert.equal(view(state,'p0').firstTrickLead,opener);
  assert.throws(()=>act(state,'p0',{type:'choose',value:hands[0]}));
  for(let i=0;i<count;i++){
   act(state,'p'+i,{type:'bid',value:i%2});
   assert.equal(state.phase,i===count-1?'choose':'bid');
  }
  assert.equal(view(state,'p1').firstTrickLead,opener);
  const bids=state.players.map(p=>p.bid);
  assert.deepEqual(view(state,'p0').players.map(p=>p.bid),bids);
  assert.throws(()=>act(state,'p0',{type:'bid',value:1}));
  for(let i=0;i<count;i++){
   act(state,'p'+i,{type:'choose',value:hands[i]});
   if(i<count-1){
    assert.deepEqual(view(state,'p'+i).hand,[hands[i]]);
    assert.equal(view(state,'p'+i).players[i].submitted,true);
    assert.equal(view(state,'p'+i).revealed,undefined);
    assert.throws(()=>act(state,'p'+i,{type:'choose',value:hands[i]}));
   }
  }
  assert.equal(state.phase,'play');
  assert.equal(view(state,'p0').trickLead,opener);
  assert.deepEqual(state.players.map(p=>p.bid),bids);
  const received=hands.slice(-1).concat(hands.slice(0,-1));
  assert.deepEqual(state.players.map(p=>view(state,p.uid).hand[0]),received);
  assert.ok(state.players.every(p=>p.hand.length===1));
  assert.throws(()=>act(state,'p0',{type:'choose',value:hands[0]}));
 });
}
test('created rooms save the transfer policy while older rooms keep transfer before bids',async()=>{
 let state;
 await dispatch({create(_code,next){state=next;return true}},'p0',{type:'create',name:'P0',mode:'short'});
 assert.equal(state.bidBeforeTransfer,true);
 const old=setup('short',3,false);
 assert.equal(old.state.phase,'choose');
 assert.match(view(old.state,'p0').event.text,/비딩 전/);
 const opener=old.state.turn;
 assert.equal(view(old.state,'p0').firstTrickLead,opener);
 for(let i=0;i<3;i++)act(old.state,'p'+i,{type:'choose',value:old.hands[i]});
 assert.equal(old.state.phase,'bid');
 assert.equal(view(old.state,'p1').firstTrickLead,opener);
 for(let i=0;i<3;i++)act(old.state,'p'+i,{type:'bid',value:0});
 assert.equal(view(old.state,'p2').trickLead,opener);
});
test('a timed out player auto-selects once and surviving bids remain fixed while the others send',()=>{
 const {state,hands}=setup('short',4,true);
 for(let i=0;i<4;i++)act(state,'p'+i,{type:'bid',value:i%2});
 act(state,'p0',{type:'choose',value:hands[0]});
 expireSeats(state,[1],[],100);
 assert.equal(state.phase,'choose');
 assert.equal(state.players[1].choice,hands[1]);
 for(const i of [2,3])act(state,'p'+i,{type:'choose',value:hands[i]});
 assert.equal(state.phase,'play');
 assert.deepEqual(state.players.map(p=>p.bid),[0,1,0,1]);
 assert.equal(state.players[2].hand[0],hands[1]);
});
