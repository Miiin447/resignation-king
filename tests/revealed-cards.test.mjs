import {test} from 'node:test';
import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
import {room,act,view} from '../supabase/functions/game/rules.mjs';
import {peerSnapshots} from '../supabase/functions/game/peer-snapshot.mjs';
import {executiveSeats,teamLeadSeats,finalRankLabels} from '../docs/race-summary.mjs';

test('selected cards appear only for eligible players after everyone chooses',async()=>{
 const session=(state,seat)=>view(state,'p'+seat);
 const state=room('short',true,true);
 for(const seat of [0,1,2,3])act(state,'p'+seat,{type:'join',name:'P'+seat});
 state.remaining=[13];
 act(state,'p0',{type:'start',value:'round-hand-ai-events-v5'});
 const choices=state.players.map(p=>p.hand[0]);
 act(state,'p0',{type:'choose',value:choices[0]});
 assert.equal(session(state,0).revealed,undefined);
 assert.equal(session(state,1).revealed,undefined);
 assert.deepEqual(session(state,1).hand,[choices[1]]);
 for(const seat of [1,2,3])act(state,'p'+seat,{type:'choose',value:choices[seat]});
 const expected=choices.map((card,seat)=>({seat,card}));
 assert.deepEqual(session(state,0).revealed,expected);
 assert.deepEqual(session(state,1).revealed,expected);
 assert.equal(view(state,'spectator',true).revealed,undefined);
 const sign=async value=>createHmac('sha256','fixture').update(value).digest('hex');
 const snapshot=session(state,1);
 const packet=await peerSnapshots(sign)(snapshot,state,view,{peerSync:true,peerPublish:true,peerKey:true});
 assert.deepEqual(packet.revealed,expected);
 assert.equal(packet.peerProof,undefined);
 assert.equal(typeof packet.peerKey,'string');
 for(const seat of [0,1,2,3])act(state,'p'+seat,{type:'bid',value:0});
 assert.deepEqual(session(state,1).revealed,expected);
 state.players[3].out=true;
 assert.equal(session(state,3).revealed,undefined);
 state.event=11;
 assert.equal(session(state,1).revealed,undefined);
 state.event=13;
 for(const phase of ['score','end']){
  state.phase=phase;
  assert.equal(session(state,1).revealed,undefined);
 }
});

test('only the lowest officially ranked group in a completed game becomes executives',()=>{
 const state={exitRace:true,phase:'end',rankGroups:[[0],[1,2]]};
 assert.deepEqual(executiveSeats(state),[1,2]);
 assert.deepEqual(executiveSeats({...state,phase:'score'}),[]);
 assert.deepEqual(executiveSeats({...state,rankGroups:[[0,1,2]]}),[]);
 assert.deepEqual(executiveSeats({...state,forfeitEnd:true}),[]);
 assert.deepEqual(executiveSeats({...state,rankGroups:undefined}),[]);
 assert.deepEqual(executiveSeats({...state,exitRace:false}),[]);
});

test('team lead title follows the penultimate ranked group without splitting ties or assigning it to winners',()=>{
 const state={exitRace:true,phase:'end'};
 for(const n of [3,4,5,6]){
  const rankGroups=Array.from({length:n},(_,i)=>[i]);
  assert.deepEqual(teamLeadSeats({...state,rankGroups}),[n-2]);
  assert.deepEqual(executiveSeats({...state,rankGroups}),[n-1]);
 }
 assert.deepEqual(teamLeadSeats({...state,rankGroups:[[0],[1,2],[3,4]]}),[1,2]);
 assert.deepEqual(teamLeadSeats({...state,rankGroups:[[0,1],[2,3]]}),[]);
 assert.deepEqual(teamLeadSeats({...state,phase:'score',rankGroups:[[0],[1],[2]]}),[]);
 assert.deepEqual(teamLeadSeats({...state,forfeitEnd:true,rankGroups:[[0],[1],[2]]}),[]);
});

test('final result labels separate resignation from promotions for three to six participants',()=>{
 const state={phase:'end',exitRace:true};
 for(const n of [3,4,5,6]){
  const players=Array.from({length:n},(_,seat)=>({seat,out:seat===0}));
  const rankGroups=players.map(({seat})=>[seat]);
  assert.deepEqual([...finalRankLabels({...state,players,rankGroups}).values()],
   ['퇴사 성공',...Array(n-3).fill('만년 PM'),'팀장 진급','임원 등기']);
 }
 const players=[{seat:0,out:true},{seat:1,out:false},{seat:2,out:true},{seat:3,out:false},{seat:4,out:true,timedOut:true}];
 const rankGroups=[[0],[1,2],[3,4]];
 const labels=finalRankLabels({...state,players,rankGroups});
 assert.deepEqual([...labels.values()],['퇴사 성공','팀장 진급','퇴사 성공','임원 등기']);
 assert.equal(finalRankLabels({...state,phase:'score',players,rankGroups}).size,0);
});
