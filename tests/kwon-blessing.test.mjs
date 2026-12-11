import test from 'node:test';
import assert from 'node:assert/strict';
import {KWON_BLESSING_CARD as blessing,act,advanceSettlement,deck,label,room,view,winning} from '../supabase/functions/game/rules.mjs';

function fixture({rebalanced=false,race=true,mode='short',stress=[0,0,0],event=23,hands=stress.map(()=>[]),order=stress.map((_,i)=>i),round=1}={}){
 const state=room(mode,race,race);
 for(let i=0;i<stress.length;i++)act(state,String(i),{type:'join',name:'P'+i});
 state.remaining=[event];
 act(state,'0',{type:'start',value:'round-hand-ai-events-v4'},0);
 if(!rebalanced)delete state.rebalancedBlessing;
 Object.assign(state,{round,event,order,leader:order[0],turn:order[0],phase:'bid'});
 for(const p of state.players)Object.assign(p,{stress:stress[p.seat],hand:hands[p.seat].slice()});
 return state;
}
const send=(state,seat,type,value)=>act(state,String(seat),{type,value},1);
const bids=(state,values)=>values.forEach((n,seat)=>send(state,seat,'bid',n));
const play=(state,cards)=>cards.forEach(c=>send(state,state.turn,'play',c));
const gauges=state=>state.players.map(p=>p.stress);
const effects=state=>state.history.flatMap(trick=>trick.stressEffects.filter(x=>x.card===blessing));

test('one copy, stable ID, no old card indices removed, honest label',()=>{
 assert.equal(blessing,65);assert.equal(label(blessing),'권영찬 선생님의 은총');
 assert.equal(deck.filter(c=>c===blessing).length,1);
 assert.equal(deck.length,64);assert(!deck.includes(53));assert(!deck.includes(54));
});

test('hosts without card support skip the blessing and supported new games use the rebalance',()=>{
 for(const protocol of ['round-hand-ai-events-v3','round-hand-ai-events-v4']){
  const state=room('short',true,true);
  for(let i=0;i<3;i++)act(state,String(i),{type:'join',name:'P'+i});
  act(state,'0',{type:'start',value:protocol},0);
  assert.equal(Boolean(state.blessingCard),protocol.endsWith('v4'));
  assert.equal(Boolean(state.rebalancedBlessing),protocol.endsWith('v4'));
 }
});

test('blessing never wins an all-special trick, at any seating/order',()=>{
 const others=[52,59,60,62,63,64];
 for(const a of others)for(const b of others)for(let i=0;i<3;i++){
  const cards=[a,b];cards.splice(i,0,blessing);
  const table=cards.map((card,seat)=>({card,seat}));
  for(const event of [6,15,23,25])assert.notEqual(winning(table,event,1,1).card,blessing);
 }
 assert.equal(winning([{card:44,seat:0},{card:62,seat:1,holds:0},{card:blessing,seat:2}],23,1,1).card,62);
});

test('no temporary trick leader on a lone blessing',()=>{
 const state=fixture({hands:[[blessing],[0],[13]]});
 bids(state,[1,1,1]);play(state,[blessing]);
 assert.equal(view(state,'1').tableLeader,null);
});

test('short race applies real −2 after successful or missed bids, floors zero and prevents premature resignation',()=>{
 const state=fixture({mode:'short',stress:[1,2,1,0],hands:[[blessing],[0],[13],[26]]});
 bids(state,[1,1,1,1]);play(state,[blessing,0,13,26]);
 assert.equal(state.history[0].winner,1);
 assert.deepEqual(effects(state),[1,2,3].map(seat=>({seat,amount:-2,card:blessing})));
 assert.deepEqual(gauges(state),[1,1,0,0]);
 assert.equal(state.players[1].raceScore.blessingRecovery,2);
 assert.equal(state.players[2].raceScore.blessingRecovery,1);
 assert.equal(state.players[3].raceScore.blessingRecovery,undefined);
 assert.equal(state.phase,'score');assert.deepEqual(state.winners,[]);
});

test('standard race cancels even capped successful 0 bid reward, and no round-long repeat',()=>{
 const state=fixture({mode:'standard',stress:[0,3,2],round:2,hands:[[blessing,25],[52,13],[0,14]]});
 bids(state,[1,0,1]);play(state,[blessing,52,0,14,25,13]);
 assert.deepEqual(effects(state),[1,2].map(seat=>({seat,amount:-2,card:blessing})));
 assert.deepEqual(state.players.map(p=>p.points),[1,0,1]);
 assert.deepEqual(gauges(state),[1,3,1]);
 assert.equal(state.players[1].raceScore.base,2);
 assert.equal(state.players[1].raceScore.change,0);
 assert.equal(state.phase,'score');
});

test('classic uses the same fixed recovery before stress knockout, excluding departed players',()=>{
 const state=fixture({race:false,mode:'standard',stress:[0,4,4,4],round:1,hands:[[blessing],[0],[13],[26]]});
 state.handGrowth=true; // v4 is progressive also in classic.
 bids(state,[1,1,1,1]);
 send(state,3,'leave');
 play(state,[blessing,0,13]); // Left seat is filled automatically by engine.
 assert.deepEqual(effects(state),[1,2].map(seat=>({seat,amount:-2,card:blessing})));
 assert.deepEqual(gauges(state),[1,2,3,4]);
 assert.equal(state.players[3].out,true);
 assert.equal(state.players[2].out,false);
});

test('event #25 does not count blessing as second place',()=>{
 const state=fixture({event:25,hands:[[0],[blessing],[59]]});
 bids(state,[1,1,1]);play(state,[0,blessing,59]);
 assert.equal(state.history[0].stressEffects.some(x=>x.card===undefined),false);
});

test('two results preserve ordinary zero-bid or retirement gains for the card owner',()=>{
 const state=fixture({stress:[1,2,1],hands:[[blessing],[0],[26]]});
 bids(state,[0,1,1]);play(state,[blessing,0,26]);
 assert.deepEqual(gauges(state),[3,1,0]);
 assert.deepEqual(state.rankGroups,[[0]]);
 assert.equal(state.phase,'score');
});

test('the new deal includes the blessing on exactly half of coin values in either mode',t=>{
 let coin=0, shuffleCalls=0;
 t.mock.method(crypto,'getRandomValues',buffer=>{
  buffer[0]=buffer instanceof Uint8Array?coin:(shuffleCalls++===0?0:1);
  return buffer;
 });
 for(const mode of ['short','standard'])for(const size of [3,6]){
  for(coin=0;coin<256;coin++){
   const state=room(mode,true,true);
   for(let i=0;i<size;i++)act(state,String(i),{type:'join',name:'P'+i});
   shuffleCalls=0;
   act(state,'0',{type:'start',value:'round-hand-ai-events-v5'},0);
   const hand=state.players.flatMap(player=>player.hand);
   assert.equal(hand.includes(blessing),coin<128);
   assert.equal(new Set(hand).size,hand.length);
   if(coin===255){
    delete state.rebalancedBlessing;
    Object.assign(state,{phase:'score',scoreUntil:0});
    shuffleCalls=0;
    assert.equal(advanceSettlement(state,0),true);
    assert.equal(state.players.flatMap(player=>player.hand).includes(blessing),true);
   }
  }
 }
});

test('new short and standard matches apply −1 at settlement even on a missed bid',()=>{
 for(const mode of ['short','standard']){
  const state=fixture({mode,rebalanced:true,stress:[1,4,4,0],hands:[[blessing],[0],[13],[26]]});
  bids(state,[1,1,1,1]);play(state,[blessing,0,13,26]);
  assert.equal(view(state,'1').rebalancedBlessing,true);
  assert.deepEqual(effects(state),[1,2,3].map(seat=>({seat,amount:-1,card:blessing})));
  assert.deepEqual(gauges(state),[1,4,3,0]);
  assert.equal(state.players[2].raceScore.blessingRecovery,1);
 }
});
