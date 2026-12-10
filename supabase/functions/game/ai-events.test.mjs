import {test} from 'node:test';
import assert from 'node:assert/strict';
import {act,advanceRevisionDeadline,room,suits,events,view,legal,winning,BID_FEEDBACK_EVENT as A,AI_INDEPENDENCE_EVENT as B} from './rules.mjs';
import {dispatch} from './service.mjs';
const time=100000;
function fixture(event,round=2,mode='standard',fixed=false){
 const state=room(mode,true,true);
 for(const [ix,uid] of ['A','B','C'].entries())act(state,uid,{type:'join',name:'Player '+ix});
 Object.assign(state,{event,round,order:[0,1,2],turn:0,trick:1,phase:'play',handGrowth:!fixed,remaining:[],presence:{A:time,B:time,C:time}});
 for(let i=0;i<3;i++)Object.assign(state.players[i],{hand:[i*2,i*2+1].slice(0,round),bid:1});
 return state;
}
function startFeedback(s){
 for(let i=0;i<3;i++)act(s,['A','B','C'][i],{type:'play',value:i*2},time);
}
for(const mode of ['standard','short']) test('feedback choices are private, single-use, simultaneous, '+mode,()=>{
 const s=fixture(A,2,mode);
 startFeedback(s);
 assert.equal(s.phase,'bid-revision');
 assert.equal(s.trick,2);
 assert.equal(s.turn,2);
 assert.equal(s.history.length,1);
 assert.equal(s.bidRevisionUntil,time+20000);
 assert.throws(()=>act(s,'C',{type:'play',value:5},time));
 assert.equal(view(s,'A').players[2].submitted,false);
 act(s,'A',{type:'revise-bid',value:1},time);
 assert.equal(view(s,'A').myBid,1);
 const observed=view(s,'B');
 assert.equal(observed.players[0].bid,1);
 assert.equal(observed.players[0].submitted,true);
 assert.equal(observed.bidRevision.until,time+20000);
 assert.ok(!Object.hasOwn(observed.players[0],'bidRevision'));
 assert.ok(!Object.hasOwn(view(s,'audience',true).players[0],'bidRevision'));
 assert.throws(()=>act(s,'A',{type:'revise-bid',value:-1},time));
 act(s,'B',{type:'revise-bid',value:-1},time);
 act(s,'C',{type:'revise-bid',value:0},time);
 assert.equal(s.phase,'play');
 assert.deepEqual(s.players.map(x=>x.bid),[2,0,1]);
 assert.deepEqual(s.players.map(x=>x.delta),[0,0,0]);
 assert.equal(s.turn,2);
 assert.equal(view(s,'C').bidRevision,null);
});
test('one-trick round bypasses feedback stage',()=>{
 const s=fixture(A,1);
 startFeedback(s);assert.ok(['score','end'].includes(s.phase));
});
test('deadline keeps missing/left/bot bids, applies one submitted choice, and advances vacant lead',()=>{
 const s=fixture(A);
 startFeedback(s);
 s.players[2].left=true;
 act(s,'A',{type:'revise-bid',value:1},time);
 assert.equal(advanceRevisionDeadline(s,time+19999),false);
 assert.equal(advanceRevisionDeadline(s,time+20000),true);
 assert.deepEqual(s.players.map(x=>x.bid),[2,1,1]);
 assert.equal(s.table[0].seat,2);
 const t=fixture(A);t.players[2].bot=true;
 startFeedback(t);
 act(t,'A',{type:'revise-bid',value:0},time);
 act(t,'B',{type:'revise-bid',value:0},time);
 assert.equal(t.phase,'play');assert.equal(t.players[2].bid,1);
});
test('feedback bounds and explicit choices',()=>{
 const s=fixture(A);s.players[0].bid=0;s.players[1].bid=2;
 startFeedback(s);
 for(const [uid,delta] of [['A',-1],['B',1],['C',2],['C','0'],['C',NaN]])assert.throws(()=>act(s,uid,{type:'revise-bid',value:delta},time));
 assert.equal(view(s,'A').players[0].submitted,false);
 assert.throws(()=>act(s,'A',{type:'revise-bid',value:1},time+20000));
});
test('server timeout/read commits once and rejects stale client phase',async()=>{
 const s=fixture(A);startFeedback(s);
 let record={state:structuredClone(s),version:1};
 const store={get:async()=>structuredClone(record),save:async(_,version,state)=>{if(version!==record.version)return false;record={state:structuredClone(state),version:version+1};return true}};
 const req={code:'ABCDEF',round:2,phase:'bid-revision',trick:2};
 const old=await dispatch(store,'A',{...req,type:'revise-bid',value:1},()=>time+1000);
 assert.equal(old.myBid,1);
 assert.equal((await dispatch(store,'A',{...req,type:'read'},()=>time+21000)).myBid,2);
 const reread=await dispatch(store,'A',{...req,type:'read'},()=>time+22000);
 assert.equal(reread.phase,'play');
 assert.equal(reread.version,record.version);
 await assert.rejects(dispatch(store,'B',{...req,type:'revise-bid',value:+1},()=>time+23000),/이미 진행/);
});
test('off-suit exception consumed only on actual AI follow break; winners unaffected',()=>{
 const s=fixture(B,3);
 Object.assign(s.players[0],{hand:[0,2,4]});Object.assign(s.players[1],{hand:[1,25,26]});Object.assign(s.players[2],{hand:[3,5,7]});
 act(s,'A',{type:'play',value:0},time);
 assert.ok(legal(s,s.players[1]).includes(25));
 act(s,'B',{type:'play',value:25},time);
 assert.equal(s.players[1].aiIndependenceUsed,true);
 assert.equal(winning(s.table,B,1).seat,0);
 act(s,'C',{type:'play',value:3},time);
 assert.equal(s.history[0].winner,2);
 act(s,'C',{type:'play',value:5},time);
 act(s,'A',{type:'play',value:2},time);
 assert.deepEqual(legal(s,s.players[1]),[1]);
 assert.throws(()=>act(s,'B',{type:'play',value:26},time));
});
test('legal special, no matching card, and non-AI lead never use exception',()=>{
 const s=fixture(B,3);
 s.players[0].hand=[0,2,18];s.players[1].hand=[1,25,52];s.players[2].hand=[26,27,28];
 act(s,'A',{type:'play',value:0},time);
 act(s,'B',{type:'play',value:52},time);
 act(s,'C',{type:'play',value:27},time);
 assert.equal(s.players[1].aiIndependenceUsed,undefined);
 assert.equal(s.players[2].aiIndependenceUsed,undefined);
 act(s,'A',{type:'play',value:18},time);
 assert.ok(!legal(s,s.players[1]).includes(1));
 act(s,'B',{type:'play',value:25},time);
 assert.equal(s.players[1].aiIndependenceUsed,undefined);
});
test('old host omits new events and current host can enter either mode',()=>{
 for(const mode of ['standard','short']){
  const s=room(mode,true,true);
  for(const id of ['A','B','C'])act(s,id,{type:'join',name:id});
  s.remaining=[3,A,B];act(s,'A',{type:'start',value:'round-hand-v1'},time);assert.equal(s.event,3);
  const u=room(mode,true,true);
  for(const id of ['A','B','C'])act(u,id,{type:'join',name:id});
  u.remaining=[3,A,B];act(u,'A',{type:'start',value:'round-hand-ai-events-v2'},time);assert.equal(u.event,B);
 }
});
test('catalog, server and IDs are consistent',async()=>{
 const {events:catalog}=await import('../../../docs/catalog-events.js');
 assert.deepEqual(catalog,events);
 assert.equal(suits[0],'AI');
 assert.equal(events[11][0],'조직개편');
});

test('first-round zero works at zero stress even as the last bidder',()=>{
 for(const mode of ['short','standard']){
  const s=fixture(23,1,mode);s.phase='bid';
  for(const p of s.players)p.bid=null;
  for(const uid of ['A','B','C'])act(s,uid,{type:'bid',value:uid==='A'?1:0},time);
  assert.equal(s.phase,'play');assert.equal(view(s,'C').myBid,0);
 }
});
