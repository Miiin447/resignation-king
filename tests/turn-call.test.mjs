import test from 'node:test';
import assert from 'node:assert/strict';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {room,act} from '../supabase/functions/game/rules.mjs';

function fixture(bidding=false){
 const state=room('standard',true,true);
 for(let i=0;i<3;i++)act(state,'p'+i,{type:'join',name:'직원'+i});
 state.remaining=[23];
 act(state,'p0',{type:'start'});
 Object.assign(state,{turn:1,leader:1,order:[1,2,0],spectators:{watcher:{name:'관전자'}}});
 if(!bidding)for(let i=0;i<3;i++)act(state,'p'+i,{type:'bid',value:0});
 let version=1,now=100_000;
 const store={
  async get(){return {state:structuredClone(state),version}},
  async save(_code,expected,next){
   if(expected!==version)return false;
   Object.assign(state,next);version++;return true;
  }
 };
 const send=(uid,type,value,extra={})=>dispatch(store,uid,
  {code:'ABC234',type,value,round:state.round,phase:state.phase,trick:state.trick,...extra},()=>now);
 return {state,send,advance(ms){now+=ms}};
}

test('call targets the current active player and simultaneous calls share the cooldown',async()=>{
 const {send}=fixture();
 await assert.rejects(send('watcher','call-turn',1));
 await assert.rejects(send('p1','call-turn',1));
 await assert.rejects(send('p0','call-turn',2));
 await assert.rejects(send('p0','call-turn',1,{trick:8}));
 const results=await Promise.allSettled([send('p0','call-turn',1),send('p2','call-turn',1)]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 const {turnCall}=await send('p1','read');
 assert.equal(turnCall.seat,1);
 assert.equal(turnCall.id,2);
 assert.equal('uid' in turnCall,false);
});
test('calls are cleared from views on turn change or expiry and active players can call again',async()=>{
 const {state,send,advance}=fixture();
 await send('p0','call-turn',1);
 advance(15_000);
 assert.equal((await send('p1','read')).turnCall,undefined);
 assert.equal((await send('p0','call-turn',1)).turnCall.id,3);
 await send('p1','play',state.players[1].hand[0]);
 assert.equal((await send('p1','read')).turnCall,undefined);
 assert.equal((await send('p0','call-turn',2)).turnCall.seat,2);
});

test('unsubmitted bidders have independent call cooldowns and submitting zero clears the call',async()=>{
 const {send,advance}=fixture(true);
 await send('p0','bid',0);
 await assert.rejects(send('watcher','call-turn',1));
 await assert.rejects(send('p1','call-turn',1));
 await assert.rejects(send('p1','call-turn',0));
 await assert.rejects(send('p0','call-turn',1,{phase:'play'}));
 const results=await Promise.allSettled([send('p0','call-turn',1),send('p2','call-turn',1),send('p0','call-turn',2)]);
 assert.equal(results.filter(result=>result.status==='fulfilled').length,2);
 const calls=(await send('p1','read')).bidCalls;
 assert.deepEqual(Object.keys(calls),['1','2']);
 assert.equal(calls[1].seat,1);
 assert.equal(calls[2].seat,2);
 const afterBid=await send('p1','bid',0);
 assert.deepEqual(Object.keys(afterBid.bidCalls),['2']);
 await assert.rejects(send('p0','call-turn',1));
 advance(15_000);
 assert.equal((await send('p2','read')).bidCalls,undefined);
 assert.equal((await send('p0','call-turn',2)).bidCalls[2].seat,2);
 const afterLastBid=await send('p2','bid',0);
 assert.equal(afterLastBid.phase,'play');
 assert.equal(afterLastBid.bidCalls,undefined);
 assert.equal((await send('p0','call-turn',1)).turnCall.seat,1);
});
