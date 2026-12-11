import {test} from 'node:test';
import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
import {room,act,view} from '../supabase/functions/game/rules.mjs';
import {peerSnapshots} from '../supabase/functions/game/peer-snapshot.mjs';
import {finalRankLabels} from '../docs/race-summary.mjs';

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

const finalState={phase:'end',exitRace:true,stressLimit:4,winners:[0]};
const participant=(seat,stress,flags={})=>({seat,stress,out:stress>=4,...flags});

test('a ranked departure receives the last-place badge after three resignations',()=>{
 const players=[participant(0,4),participant(1,4),participant(2,4),participant(3,2,{left:true,out:true})];
 const state={...finalState,players,rankGroups:[[0],[1,2],[3]]};
 assert.deepEqual([...finalRankLabels(state).values()],['퇴사 성공','퇴사 성공','퇴사 성공','임원 등기']);
 assert.equal(finalRankLabels({...state,phase:'score'}).size,0);
 assert.equal(finalRankLabels({...state,exitRace:false}).size,0);
});

test('final results label three to six participants without splitting ties',()=>{
 for(const n of [3,4,5,6]){
  const players=Array.from({length:n},(_,seat)=>participant(seat,seat===0?4:0));
  const rankGroups=players.map(({seat})=>[seat]);
  assert.deepEqual([...finalRankLabels({...finalState,players,rankGroups}).values()],
   ['퇴사 성공',...Array(n-3).fill('만년 PM'),'팀장 진급','임원 등기']);
 }
 const players=[participant(0,4,{left:true}),participant(1,2),participant(2,2,{left:true,timedOut:true,out:true}),
  participant(3,1),participant(4,1,{left:true}),participant(5,0,{left:true,timedOut:true})];
 assert.deepEqual([...finalRankLabels({...finalState,players,rankGroups:[[0],[1,2],[3,4]]}).values()],
  ['퇴사 성공','팀장 진급','팀장 진급','임원 등기','임원 등기']);
});

test('forfeit and legacy final rows receive titles from the displayed ranks',()=>{
 const players=[participant(0,3),participant(1,1,{left:true,out:true})];
 assert.deepEqual([...finalRankLabels({...finalState,players,rankGroups:[[0]],forfeitEnd:true}).values()],['임원 등기']);
 const legacy=[participant(0,4),participant(1,2),participant(2,1)];
 assert.deepEqual([...finalRankLabels({...finalState,players:legacy}).values()],['퇴사 성공','팀장 진급','임원 등기']);
});
