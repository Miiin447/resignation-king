import test from 'node:test';
import assert from 'node:assert/strict';
import {act,view,events,raceEvents,legacyRaceEvents} from '../supabase/functions/game/rules.mjs';
import * as catalog from '../docs/catalog-events.js';
import {dispatch} from '../supabase/functions/game/service.mjs';

test('new rooms persist the Teams rule through create and view',async()=>{
 let saved;
 const store={create:async(_,s)=>{saved=s;return true}};
 const response=await dispatch(store,'P0',{type:'create',mode:'short',name:'A'},()=>0);
 assert.equal(saved.teamsLossBonus,true);
 assert.equal(response.teamsLossBonus,true);
});

test('all preview event descriptions match all three server guides',()=>{
 assert.equal(events.length,31);
 assert.deepEqual(catalog.events,events);
 assert.deepEqual(catalog.raceEvents,raceEvents);
 assert.deepEqual(catalog.legacyRaceEvents,legacyRaceEvents);
});

for(const mode of ['short','standard'])for(const count of [3,6]){
 test(mode+' / '+count+' players: Teams rank, recipient, bid gate, cap and legacy rooms',()=>{
  const limit=mode==='short'?3:5;
  for(const updated of [false,true])for(const [result,bid,base] of [
   ['lose then win',1,1],['lose then win',2,0],['lose',0,2],['lose',1,0],['win',1,1],['win',0,-1]
  ]){
   const two=result==='lose then win';
   const hands=Array.from({length:count},(_,i)=>two?(i?[i-1,i+5]:[64,12]):[result==='win'?[64,52,59,60,61,63][i]:i?i-1:64]);
   const players=hands.map((hand,seat)=>({uid:'P'+seat,seat,name:'P'+seat,hand:[...hand],bid:seat?1:bid,points:0,delta:0,stress:limit-1,out:false}));
   const state={mode,exitRace:true,carryPressure:true,...(updated?{teamsLossBonus:true}:{}),handGrowth:true,round:two?2:1,stressLimit:limit,event:23,phase:'play',leader:0,trick:1,turn:0,table:[],history:[],order:players.map(p=>p.seat),players};
   for(let t=0;t<hands[0].length;t++)for(let j=0;j<count;j++){
    const p=players[state.turn];act(state,p.uid,{type:'play',value:hands[p.seat][t]},0);
   }
   const won=result==='win', effect=updated?(won?0:1):(won?1:-1);
   assert.equal(state.history[0].winner===0,won);
   assert.deepEqual(state.history[0].stressEffects.filter(e=>e.card===64),effect?[{seat:0,amount:effect,card:64}]:[]);
   const expected=base>0?Math.min(2,base+effect):base;
   assert.equal(players[0].raceScore.change,expected);
   assert.equal(players[0].out,expected>=1);
   assert.equal(Boolean(view(state,'P0').teamsLossBonus),updated);
  }
 });
}
