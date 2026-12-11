import assert from 'node:assert/strict';
import test from 'node:test';
import {act,room} from '../supabase/functions/game/rules.mjs';
import {dispatch,sweep} from '../supabase/functions/game/service.mjs';
import {finalRankLabels,settlementRanks} from '../docs/race-summary.mjs';

const code='ABCDEF';
const capabilities={cardRulesV2:true,balanceRulesV1:true,agreedRetirementV1:true};
function fixture({started=true,enabled=true,final=false,players=3}={}){
 let now=100_000;
 const s=room('short',true,true);
 Object.assign(s,{cardRulesV2:true,balanceRulesV1:true,...(enabled?{agreedRetirementV1:true}:{}),
  maxRounds:final?1:4,stressLimit:4,remaining:[23],presence:{},spectators:{watcher:{name:'Watcher',lastSeen:now}}});
 for(let i=0;i<players;i++){
  act(s,'p'+i,{type:'join',name:'P'+i},now);
  s.presence['p'+i]=now;
 }
 if(started){
  act(s,'p0',{type:'start',value:'round-hand-ai-events-v5'},now);
  s.order=s.players.map(p=>p.seat);
  s.leader=s.turn=0;
  s.players.forEach((p,i)=>{p.hand=[12-i]});
 }
 const records=new Map([[code,{version:1,state:s}]]);
 const store={
  async get(key){return structuredClone(records.get(key));},
  async create(key,state){if(records.has(key))return false;records.set(key,{version:1,state:structuredClone(state)});return true;},
  async save(key,version,state){
   if(records.get(key)?.version!==version)return false;
   records.set(key,{version:version+1,state:structuredClone(state)});
   return true;
  },
  async list(){return [...records.keys()].map(code=>({code}));}
 };
 const send=(uid,type,extra={})=>dispatch(store,uid,{code,type,...capabilities,...extra},()=>now);
 const read=uid=>send(uid,'read');
 const open=(uid='p0')=>send(uid,'retirement-open');
 const vote=(uid,id,agree=true)=>send(uid,'retirement-vote',{value:{id,agree}});
 const step=(uid,type,value)=>send(uid,type,{value,phase:state().phase,round:state().round,trick:state().trick});
 const state=()=>records.get(code).state;
 return {state,store,send,read,open,vote,step,tick:ms=>{now+=ms;},clock:()=>now};
}

test('all eligible seats must vote, and no new winner or unresolved ranks are recorded',async()=>{
 const g=fixture({players:4});
 g.state().players[3].out=true;
 g.state().players[3].stress=4;
 g.state().rankGroups=[[3]];
 const {retirementVote:poll}=await g.open();
 assert.deepEqual(poll,{id:2,openedBy:0,until:120_000,voters:[0,1,2],yes:[0]});
 const active=await g.vote('p1',poll.id);
 assert.equal(active.phase,'bid');
 assert.deepEqual(active.retirementVote.yes,[0,1]);
 const stopped=await g.vote('p2',poll.id);
 assert.equal(stopped.phase,'end');
 assert.equal(stopped.agreedRetirement,true);
 assert.deepEqual(stopped.winners,[]);
 assert.deepEqual(stopped.rankGroups,[[3]]);
 assert.equal(stopped.retirementVote,undefined);
 assert.deepEqual(settlementRanks(stopped).map(r=>[r.player.seat,r.rank,r.winner]),[[3,1,false]]);
 assert.deepEqual([...finalRankLabels(stopped)],[[3,'퇴사 성공']]);
 assert.equal((await g.read('watcher')).agreedRetirement,true);
 assert.equal((await g.vote('p2',poll.id)).version,stopped.version);
});

test('an agreed stop before any resignation yields no ranking or last-place title',async()=>{
 const g=fixture();
 const {retirementVote:{id}}=await g.open();
 await g.vote('p1',id);
 const result=await g.vote('p2',id);
 assert.deepEqual(settlementRanks(result),[]);
 assert.equal(finalRankLabels(result).size,0);
 assert.deepEqual(result.winners,[]);
});

test('one opposing vote closes the poll, and a stale ballot cannot reach a new poll',async()=>{
 const g=fixture();
 const {retirementVote:{id}}=await g.open();
 const opposed=await g.vote('p1',id,false);
 assert.equal(opposed.phase,'bid');
 assert.deepEqual(opposed.retirementVoteResult,{reason:'opposed',retryAt:160_000});
 assert.equal((await g.vote('p2',id)).version,opposed.version);
 await assert.rejects(g.open('p1'),/60초/);
 g.tick(60_000);
 const {retirementVote:next}=await g.open('p2');
 assert.notEqual(next.id,id);
 assert.deepEqual(next.yes,[2]);
 assert.equal((await g.vote('p1',id)).retirementVote.id,next.id);
});

test('a ballot at the deadline is too late, and the existing sweep clears idle polls',async()=>{
 const g=fixture();
 const {retirementVote:{id}}=await g.open();
 await g.vote('p1',id);
 g.tick(20_000);
 const expired=await g.vote('p2',id);
 assert.equal(expired.phase,'bid');
 assert.equal(expired.retirementVote,undefined);
 assert.deepEqual(expired.retirementVoteResult,{reason:'expired',retryAt:180_000});
 const idle=fixture();
 await idle.open();
 idle.tick(65_000);
 await sweep(idle.store,idle.clock);
 assert.equal(idle.state().retirementVote,undefined);
 assert.equal(idle.state().retirementVoteResult.retryAt,180_000);
});

test('parallel open and duplicate ballots are idempotent under compare-and-swap',async()=>{
 const g=fixture();
 const [a,b]=await Promise.all([g.open('p0'),g.open('p1')]);
 assert.equal(a.retirementVote.id,b.retirementVote.id);
 const {openedBy,id}=g.state().retirementVote;
 const other=openedBy===0?'p1':'p0';
 assert.deepEqual(g.state().retirementVote.yes,[openedBy]);
 const old=await g.vote('p'+openedBy,id,false);
 assert.equal(old.retirementVote.id,id);
 const ballots=await Promise.all([g.vote(other,id),g.vote(other,id),g.vote('p2',id)]);
 assert.equal(g.state().phase,'end');
 assert.equal(g.state().agreedRetirement,true);
 assert.equal((await g.read('p0')).version,4);
 assert(ballots.some(result=>result.agreedRetirement));
});

test('spectators, retired participants, and one-person rooms cannot open or vote',async()=>{
 const g=fixture();
 const {retirementVote:{id}}=await g.open();
 await assert.rejects(g.vote('watcher',id),/재직 중인 참가자/);
 await assert.rejects(g.open('watcher'),/재직 중인 참가자/);
 g.state().players[2].out=true;
 await assert.rejects(g.vote('p2',id),/재직 중인 참가자/);
 const solo=fixture();
 solo.state().players[1].out=solo.state().players[2].out=true;
 await assert.rejects(solo.open(),/두 명 이상/);
 assert.equal(solo.state().phase,'bid');
 assert.equal(solo.state().retirementVote,undefined);
});

test('temporary disconnection retains the seat and an authenticated handoff retains its vote',async()=>{
 const g=fixture();
 g.state().presence.p2=65_000;
 const {retirementVote:{id,voters}}=await g.open();
 assert.deepEqual(voters,[0,1,2]);
 assert.equal((await g.vote('p1',id)).phase,'bid');
 const handoff=await g.send('new-p2','recover',{name:'P2'});
 assert.deepEqual(handoff.retirementVote.yes,[0,1]);
 assert.deepEqual(handoff.retirementVote.voters,[0,1,2]);
 await assert.rejects(g.vote('p2',id),/재직 중인 참가자/);
 assert.equal((await g.vote('new-p2',id)).agreedRetirement,true);
});

test('silent expiry or a voluntary departure cancels the vote before another ballot can pass',async()=>{
 const g=fixture();
 g.state().presence.p2=10_500;
 const {retirementVote:{id}}=await g.open();
 await g.vote('p1',id);
 g.tick(1_000);
 const after=await g.vote('p0',id);
 assert.equal(after.phase,'bid');
 assert.equal(after.agreedRetirement,undefined);
 assert.equal(after.retirementVoteResult.reason,'changed');
 assert.equal(g.state().players[2].timedOut,true);
 const leave=fixture();
 const {retirementVote:{id:other}}=await leave.open();
 await leave.step('p2','leave');
 assert.equal((await leave.vote('p1',other)).retirementVoteResult.reason,'changed');
});

test('playing and scoring proceed during the poll, and a completed game wins the race',async()=>{
 const g=fixture({final:true});
 const {retirementVote:{id}}=await g.open();
 await g.vote('p1',id);
 await g.step('p0','bid',1);
 await g.step('p1','bid',0);
 await g.step('p2','bid',0);
 await g.step('p0','play',12);
 await g.step('p1','play',11);
 const final=await g.step('p2','play',10);
 assert.equal(final.phase,'end');
 assert.equal(final.retirementVote,undefined);
 assert.equal(final.agreedRetirement,undefined);
 assert.notDeepEqual(final.winners,[]);
 const stale=await g.vote('p2',id);
 assert.deepEqual(stale.winners,final.winners);
 assert.equal(stale.version,final.version);
});

test('retirement from a round cancels the poll; otherwise the same poll can cross into the next round',async()=>{
 for(const retires of [true,false]){
  const g=fixture();
  if(retires)g.state().players[0].stress=3;
  const {retirementVote:{id}}=await g.open();
  for(let i=0;i<3;i++)await g.step('p'+i,'bid',i===0?1:0);
  for(let i=0;i<3;i++)await g.step('p'+i,'play',12-i);
  const result=await g.read('p1');
  assert.equal(result.phase,'score');
  if(retires){
   assert.equal(result.retirementVote,undefined);
   assert.equal(result.retirementVoteResult.reason,'changed');
  }else{
   assert.equal(result.retirementVote.id,id);
   g.state().remaining=[23];
   for(let i=0;i<3;i++)await g.step('p'+i,'next');
   const next=await g.read('p1');
   assert.equal(next.round,2);
   assert.equal(next.retirementVote.id,id);
  }
 }
});

test('lobby votes have no effect and older rooms keep their original rules',async()=>{
 const old=fixture({enabled:false});
 const read=await old.read('p0');
 assert.equal(read.agreedRetirementV1,undefined);
 assert.equal(read.stressLimit,4);
 await assert.rejects(old.open(),/할 수 없어요/);
 const lobby=fixture({started:false});
 assert.equal((await lobby.open()).phase,'lobby');
 assert.equal(lobby.state().retirementVote,undefined);
 const newRoom=await lobby.send('new','create',{name:'New'});
 assert.equal(newRoom.agreedRetirementV1,true);
 assert.equal(newRoom.stressLimit,6);
 await assert.rejects(lobby.send('new','read',{code:newRoom.code,agreedRetirementV1:false}),/새로고침/);
 const existing=await lobby.send('old','create',{name:'Old',agreedRetirementV1:false});
 assert.equal(existing.agreedRetirementV1,undefined);
 assert.equal(existing.stressLimit,6);
});
