import {test} from 'node:test';
import assert from 'node:assert/strict';
import {act,room,view,expireSeats,advanceSettlement,events,SAME_OPENER_EVENT as N} from './rules.mjs';
import {dispatch} from './service.mjs';
const now=100_000, ids=['A','B','C'];
function fixture(event=N,tricks=5,mode='standard',opener=0){
 const s=room(mode,true,true);
 for(const uid of ids)act(s,uid,{type:'join',name:uid});
 Object.assign(s,{round:tricks,mode,event,trick:1,leader:opener,turn:opener,order:[opener,(opener+1)%3,(opener+2)%3],phase:'play',handGrowth:true,presence:{A:now,B:now,C:now}});
 for(const [seat, p] of s.players.entries()){
  Object.assign(p,{hand:Array.from({length:tricks},(_,i)=>[0,6,12][seat]-i+(seat===0?tricks-1:0)),bid:1});
 }
 return s;
}
function playTrick(s){
 const startingSeat=s.turn;
 for(let i=0;i<3;i++){
  const p=s.players[s.turn];
  const visible=view(s,p.uid);
  assert.equal(visible.trickLead,startingSeat);
  act(s,p.uid,{type:'play',value:p.hand[0]},now);
 }
}
test('first three tricks keep the opener, fourth onward use just-finished winner; no scoring side effects',()=>{
 const s=fixture();
 for(let round=1;round<=5;round++){
  assert.equal(s.turn,round<=3?0:2);
  assert.equal(view(s,'outside',true).trickLead,s.turn);
  playTrick(s);
  assert.equal(s.history[round-1].winner,2);
  assert.equal(s.history[round-1].stressEffects.length,0);
 }
 assert.deepEqual(s.players.map(p=>p.points),[0,0,5]);
 assert.equal(view(s,'outside',true).trickLead,null);
});
test('short mode stops at the current number of tricks; original opener can be any seat',()=>{
 for(const tricks of [1,2,3]){
  const s=fixture(N,tricks,'short',1);
  for(let i=0;i<tricks;i++){
   assert.equal(s.turn,1);
   playTrick(s);
  }
  assert.equal(s.history.length,tricks);
  assert.ok(['score','end'].includes(s.phase));
 }
});
test('normal current turn can differ from card-play opener; viewer and reconnect receive the same lead',async()=>{
 const s=fixture(23,4);
 act(s,'A',{type:'play',value:s.players[0].hand[0]},now);
 assert.equal(s.turn,1);
 assert.equal(view(s,'A').trickLead,0);
 assert.equal(view(s,'C').trickLead,0);
 s.spectators={viewer:{name:'viewer'}};
 const store={get:async()=>({state:structuredClone(s),version:2})};
 assert.equal((await dispatch(store,'viewer',{code:'ABCDEF',type:'read'},()=>now)).trickLead,0);
 assert.equal((await dispatch(store,'A',{code:'ABCDEF',type:'pulse'},()=>now)).trickLead,0);
 act(s,'B',{type:'play',value:s.players[1].hand[0]},now);
 act(s,'C',{type:'play',value:s.players[2].hand[0]},now);
 assert.equal(s.turn,2);
 assert.equal(view(s,'A').trickLead,2);
});
test('departure or expiration before a trick starts falls back to next active seat',()=>{
 for(const depart of [s=>act(s,'A',{type:'leave'},now),s=>expireSeats(s,[0],[],now)]){
  const s=fixture(N,3,'short');
  playTrick(s);
  depart(s);
  assert.equal(s.phase,'play');assert.equal(s.turn,1);assert.equal(s.table.length,0);
  assert.equal(view(s,'C').trickLead,1);
  act(s,'B',{type:'play',value:s.players[1].hand[0]},now);
  assert.equal(view(s,'C').trickLead,1);
  act(s,'C',{type:'play',value:s.players[2].hand[0]},now);
  assert.equal(s.history[1].table[0].seat,1);
  assert.equal(s.turn,1);
 }
});
test('same-opener is deferred to round two only on clients that support it',()=>{
 for(const [protocol,wanted,supported] of [
  ['round-hand-v1',23,false],
  ['round-hand-ai-events-v2',29,false],
  ['round-hand-ai-events-v3',29,true],
  ['round-hand-ai-events-v4',29,true]
 ]){
  const s=room('short',true,true);
  for(const uid of ids)act(s,uid,{type:'join',name:uid});
  s.remaining=[23,29,N];
  act(s,'A',{type:'start',value:protocol},now);
  assert.equal(s.event,wanted);
  assert.equal(s.remaining.includes(N),supported);
  if(!supported)continue;
  for(const uid of ids)act(s,uid,{type:'bid',value:1},now);
  playTrick(s);
  assert.equal(s.phase,'score');
  for(const uid of ids)act(s,uid,{type:'next'},now);
  assert.equal(advanceSettlement(s,now),true);
  assert.equal(s.round,2);
  assert.equal(s.event,N);
 }
});
test('the same-opener event keeps its catalog position and the catalog matches the server',async()=>{
 const {events:catalog}=await import('../../../docs/catalog-events.js');
 assert.deepEqual(catalog,events);
 assert.equal(N,30);assert.equal(events[N][0],'넵. 넵. 넵.');
});
