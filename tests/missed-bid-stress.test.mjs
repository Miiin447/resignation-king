import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act,room,view,legal} from '../supabase/functions/game/rules.mjs';

for(const mode of ['short','standard']){
 for(const [bid,wins] of [[3,2],[2,3]]){
  test(mode+' misses '+bid+' with '+wins+' wins without adding stress, even with provisional event effects',()=>{
   for(const event of [7,23]){
    const state=room(mode,true,true);
    for(let i=0;i<3;i++)act(state,'p'+i,{type:'join',name:'P'+i});
    state.stressLimit=mode==='short'?6:10;
    state.remaining=[event];
    act(state,'p0',{type:'start'});
    Object.assign(state,{round:3,handGrowth:true,leader:0,turn:0,order:[0,1,2]});
    const hands=wins===2?[[12,11,0],[1,2,10],[3,4,5]]:[[12,11,10],[1,2,0],[3,4,5]];
    state.players.forEach((p,i)=>{p.hand=hands[i];p.stress=2});
    [bid,1,1].forEach((value,i)=>act(state,'p'+i,{type:'bid',value}));
    while(state.phase==='play'){
     const player=state.players[state.turn];
     act(state,player.uid,{type:'play',value:legal(state,player)[0]});
     if(state.phase==='play')assert.equal(view(state,'p0').players[0].stress,2);
    }
    const [p0]=view(state,'p0').players;
    assert.equal(p0.points,wins);
    assert.equal(p0.stress,2);
    assert.equal(p0.raceScore.change,0);
    assert.equal(p0.delta,event===7?wins:0);
   }
  });
 }
}
