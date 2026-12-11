import {test} from 'node:test';
import assert from 'node:assert/strict';
import {act,room,view} from '../supabase/functions/game/rules.mjs';
import {dispatch} from '../supabase/functions/game/service.mjs';

function play({mode='short',remove=true,bid=0,specials=false,card=59}={}){
 const state=room(mode,true,true);
 for(let i=0;i<3;i++)act(state,'p'+i,{type:'join',name:'P'+i});
 state.remaining=[23];
 if(remove)state.noEscapePenalty=true;
 act(state,'p0',{type:'start'});
 Object.assign(state,{leader:0,turn:0,order:[0,1,2]});
 const hands=specials?[card,52,60]:[card,1,2];
 state.players.forEach((p,i)=>{p.hand=[hands[i]];p.stress=1});
 [bid,0,1].forEach((value,i)=>act(state,'p'+i,{type:'bid',value}));
 for(let i=0;i<3;i++)act(state,'p'+i,{type:'play',value:hands[i]});
 return view(state,'p0');
}
for(const mode of ['short','standard']){
 test(mode+' card 59 keeps its tricks and loses only its own new-room stress modifier',()=>{
  const hit=play({mode});
  assert.equal(hit.history[0].winner,2);
  assert.equal(hit.players[0].raceScore.change,2);
  assert.equal(hit.history[0].stressEffects.some(x=>x.card===59),false);
  const miss=play({mode,bid:1});
  assert.equal(miss.history[0].winner,2);
  assert.equal(miss.players[0].raceScore.change,0);
  const specialWin=play({mode,bid:1,specials:true});
  assert.equal(specialWin.history[0].winner,0);
  assert.equal(specialWin.players[0].raceScore.change,1);
  assert.equal(specialWin.history[0].stressEffects.some(x=>x.card===60&&x.amount===-1),true);
 });
}
test('existing rooms keep their card 59 rule while newly created rooms remove its penalty',async()=>{
 const legacy=play({remove:false});
 assert.equal(legacy.players[0].raceScore.change,1);
 assert.equal(legacy.history[0].stressEffects.some(x=>x.card===59&&x.amount===-1),true);
 const other=play({card:60});
 assert.equal(other.players[0].raceScore.change,1);
 const created=await dispatch({create(){return true}},'p0',{type:'create',name:'P0'});
 assert.equal(created.noEscapePenalty,true);
});
