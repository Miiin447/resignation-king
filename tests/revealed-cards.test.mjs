import {test} from 'node:test';
import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
import {room,act,view} from '../supabase/functions/game/rules.mjs';
import {peerSnapshots} from '../supabase/functions/game/peer-snapshot.mjs';
import {executiveSeats} from '../docs/race-summary.mjs';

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
