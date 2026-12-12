import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {act,events,settle,AFTER_HOURS_EVENT,LEAVE_PRESSURE_EVENT,EXTRA_WORK_EVENT} from '../supabase/functions/game/rules.mjs';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {raceBreakdown} from '../docs/race-summary.mjs';

const quoteIds=[31,32,33];
function storeFixture(){
 const records=new Map();
 const store={
  async create(code,state){records.set(code,{version:1,state:structuredClone(state)});return true},
  async get(code){return structuredClone(records.get(code))},
  async save(code,version,state){
   if(records.get(code)?.version!==version)return false;
   records.set(code,{version:version+1,state:structuredClone(state)});return true;
  }
 };
 const send=(uid,type,fields={})=>dispatch(store,uid,{type,...fields},()=>1000);
 return {records,send};
}
test('only newly opted-in rooms on the capable host enter the full event pool',async()=>{
 for(const [flag,version,enabled] of [[true,5,true],[true,4,false],[false,5,false]]){
  const {records,send}=storeFixture();
  const {code,quoteEvents}=await send('host','create',{name:'호스트',quoteEvents:flag});
  assert.equal(Boolean(quoteEvents),flag);
  for(const uid of ['a','b'])await send(uid,'join',{code,name:uid});
  const live=await send('host','start',{code,round:0,phase:'lobby',trick:0,value:'round-hand-ai-events-v'+version});
  const state=records.get(code).state;
  const pool=[live.event.id,...state.remaining];
  assert.equal(new Set(pool).size,enabled?34:31);
  assert.deepEqual(pool.filter(id=>id>=31).sort(),enabled?quoteIds:[]);
 }
});
test('the three titles are fixed and the local artwork is available',()=>{
 assert.deepEqual(events.slice(31,34).map(event=>event[0]),[
  '여러분은 PM입니다. 주인의식을 가지세요.','연차가 너무 많아요','숨 쉴 틈이 있으면 일을 안 했다는 겁니다'
 ]);
 for(const id of quoteIds){
  const bytes=readFileSync(new URL('../docs/events/'+id+'.webp',import.meta.url));
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
 }
});
const player=(seat,fields)=>({uid:'p'+seat,seat,name:'P'+seat,stress:0,bid:1,points:0,delta:0,out:false,hand:[],...fields});
const race=(event,players,mode='standard')=>({
 exitRace:true,carryPressure:true,handGrowth:true,phase:'play',event,round:2,
 mode,maxRounds:mode==='short'?5:10,
 stressLimit:mode==='short'?3:5,table:[],history:[],players,order:players.map(p=>p.seat),leader:0,turn:0,trick:1
});
test('after hours rewards only the final opener after a hit and does not change who won',()=>{
 for(const [bid,expected] of [[1,2],[2,0]]){
  const s=race(AFTER_HOURS_EVENT,[player(0,{hand:[0,1],bid:0}),player(1,{hand:[6,7],bid}),player(2,{hand:[2,12]})]);
  for(const card of [0,6,2,7,12,1])act(s,s.players[s.turn].uid,{type:'play',value:card},0);
  assert.deepEqual(s.history.map(trick=>trick.winner),[1,2]);
  assert.deepEqual(s.history.flatMap(trick=>trick.stressEffects),[{seat:1,amount:1}]);
  assert.deepEqual(s.players.map(p=>p.stress),[2,expected,1]);
  assert.throws(()=>act(s,'p0',{type:'play',value:1},1));
  assert.deepEqual(s.players.map(p=>p.stress),[2,expected,1]);
 }
});
test('leave pressure uses pre-settlement minimum and eligible ties, respecting 0-bid cap',()=>{
 for(const mode of ['short','standard']){
  const players=[player(0,{stress:1,points:1}),player(1,{stress:1,bid:0}),player(2,{stress:1}),player(3,{stress:2,points:1}),player(4,{left:true}),player(5,{out:true})];
  const s=race(LEAVE_PRESSURE_EVENT,players,mode);
  settle(s);
  assert.deepEqual(players.map(p=>p.stress),[3,3,1,3,0,0]);
  assert.deepEqual(players.map(p=>p.raceScore?.eventBonus),[1,1,undefined,undefined,undefined,undefined]);
  assert.match(raceBreakdown({...s,event:{id:LEAVE_PRESSURE_EVENT}},players[1]),/정산 이벤트 \+1.*상한 \+2/);
  if(mode==='short'){
   assert.equal(s.phase,'end');
   assert.deepEqual(s.rankGroups,[[0,1,3],[2]]);
  }else assert.equal(s.phase,'score');
 }
});
test('extra work only rewards positive accurate co-leaders, never overshooting or departed seats',()=>{
 const players=[player(0,{points:1}),player(1,{points:1}),player(2,{points:2}),player(3,{bid:0}),player(4,{left:true,bid:2,points:2})];
 const s=race(EXTRA_WORK_EVENT,players);
 settle(s);
 assert.deepEqual(players.map(p=>p.stress),[2,2,0,2,0]);
 assert.deepEqual(players.map(p=>p.raceScore?.eventBonus),[1,1,undefined,undefined,undefined]);
 const onlyZero=race(EXTRA_WORK_EVENT,[player(0,{bid:0}),player(1,{points:2}),player(2,{})]);
 settle(onlyZero);
 assert.equal(onlyZero.players[0].raceScore.eventBonus,undefined);
});
test('a lobby title uses only the member-host’s confirmed matching alias',async()=>{
 const {records,send}=storeFixture();
 const {code}=await send('host','create',{name:'호스트',publicRoomAlias:'호스트'});
 const alias=()=>records.get(code).state.players[0].publicRoomAlias;
 assert.equal(alias(),'호스트');
 await send('a','join',{code,name:'게스트'});
 await send('a','pulse',{code,publicRoomAlias:'게스트'});
 assert.equal(alias(),'호스트');
 await send('host','pulse',{code,publicRoomAlias:''});
 assert.equal(alias(),undefined);
 await send('host','pulse',{code,publicRoomAlias:'다른별명'});
 assert.equal(alias(),undefined);
 await send('host','pulse',{code,publicRoomAlias:'호스트'});
 await send('host','leave',{code,round:0,phase:'lobby',trick:0});
 assert.equal(alias(),undefined);
 await send('a','pulse',{code,publicRoomAlias:'게스트'});
 assert.equal(alias(),'게스트');
});
