import assert from 'node:assert/strict';
import test from 'node:test';
import {createHmac} from 'node:crypto';
import {dispatch,sweep} from '../supabase/functions/game/service.mjs';
import {peerSnapshots} from '../supabase/functions/game/peer-snapshot.mjs';
import {settlementRanks} from '../docs/race-summary.mjs';

const peer=peerSnapshots(async message=>createHmac('sha256','local test').update(message).digest('hex'));

async function match(mode,count){
 let now=1_000_000;
 let record;
 const clock=()=>now;
 const store={
  async create(code,state){record=structuredClone({code,state,version:1});return true},
  async get(){return structuredClone(record)},
  async list(){return [{code:record.code}]},
  async save(code,version,state){
   if(code!==record.code||version!==record.version)return false;
   record=structuredClone({code,state,version:version+1});
   return true;
  }
 };
 const send=(seat,type,extra={})=>{
  const state=record?.state;
  return dispatch(store,'p'+seat,{type,code:record?.code,phase:state?.phase,round:state?.round,trick:state?.trick??0,...extra},clock,peer);
 };
 await send(0,'create',{name:'P0',mode});
 for(let seat=1;seat<count;seat++)await send(seat,'join',{name:'P'+seat});
 // Use the neutral event to control scoring. Start, turns, settlement and deadlines still go through dispatch.
 record.state.remaining=Array(10).fill(23);
 const start=await send(0,'start',{value:'round-hand-ai-events-v4'});
 return {send,start,get state(){return record.state},get version(){return record.version},tick:ms=>{now+=ms},sweep:()=>sweep(store,clock)};
}

async function playRound(game,bids){
 for(const [seat,value] of bids)await game.send(seat,'bid',{value});
 let result;
 while(game.state.phase==='play'){
  const seat=game.state.turn;
  const player=await game.send(seat,'read');
  assert(player.legal.length>0);
  result=await game.send(seat,'play',{value:player.legal[0]});
 }
 return result;
}

function firstTrick(game,stress,bids){
 // Seat 0 wins with the first lead. Subsequent seats can be made to tie or miss independently.
 Object.assign(game.state,{leader:0,turn:0,order:stress.map((_,seat)=>seat)});
 game.state.players.forEach((p,seat)=>Object.assign(p,{stress:stress[seat],hand:[seat===0?12:seat-1]}));
 return playRound(game,bids.map((bid,seat)=>[seat,bid]));
}

const places=state=>settlementRanks(state).map(({player,rank,tied,winner})=>[player.seat,rank,tied,winner]);

for(const mode of ['short','standard']){
 for(const count of [3,4,5,6]){
  test(`${mode} / ${count}: full games through the service rank every seat once`,async()=>{
   const game=await match(mode,count);
   let state=game.start;
   const locked=[];
   while(state.phase!=='end'){
    const eligible=state.players.filter(p=>!p.out);
    assert(eligible.length>=2);
    state=await playRound(game,eligible.map(p=>[p.seat,state.round===1?0:state.bidMax]));
    assert.equal(state.history.length,state.trickCount);
    assert(state.history.every(trick=>trick.table.length===eligible.length));
    if(state.round===1){
     assert.equal(state.players.filter(p=>p.raceScore.base===2).length,count-1);
     for(const p of state.players.filter(p=>p.points===0)){
      assert.equal(p.stress,Math.max(0,2+p.raceScore.modifier-(p.raceScore.blessingRecovery??0)));
     }
    }
    const ranks=state.rankGroups??[];
    assert.deepEqual(ranks.slice(0,locked.length),locked);
    if(state.phase==='score'){
     locked.splice(0,locked.length,...ranks);
     const remaining=state.players.filter(p=>!p.out);
     assert.equal(state.settlement.total,remaining.length);
     for(const {seat} of remaining)state=await game.send(seat,'next');
     assert.equal(state.phase,'bid');
     assert.equal(game.state.order.length,remaining.length);
    }
   }
   assert(state.round<=game.start.maxRounds);
   assert.deepEqual(state.rankGroups.flat().sort((a,b)=>a-b),Array.from({length:count},(_,seat)=>seat));
   assert.deepEqual(state.winners,state.rankGroups[0]);
  });
 }
}

test('a first-round 0 bid at 0 stress earns exactly two with neutral cards',async()=>{
 const game=await match('short',3);
 const state=await firstTrick(game,[0,0,0],[1,0,0]);
 assert.deepEqual(state.players.map(p=>p.stress),[1,2,2]);
 assert.deepEqual(state.players[2].raceScore,{base:2,modifier:0,change:2});
});

test('first rank survives spectator leave and a later simultaneous second place',async()=>{
 const game=await match('short',5);
 assert.equal(game.state.rankGroups,undefined);
 let result=await firstTrick(game,[game.start.stressLimit-1,0,0,0,0],[1,1,1,1,1]);
 assert.deepEqual(result.rankGroups,[[0]]);
 assert.equal(result.phase,'score');
 assert.equal(result.settlement.total,4);
 await assert.rejects(game.send(0,'next'),/관전/);
 const watching=await game.send(0,'pulse',{peerSync:true,peerPublish:true});
 assert.deepEqual(watching.rankGroups,[[0]]);
 assert.deepEqual(watching.hand,[]);
 assert.deepEqual(watching.legal,[]);
 assert(watching.peerProof);
 assert.deepEqual(await game.send(0,'leave'),{left:true});
 game.tick(30_000);
 await game.sweep();
 result=await game.send(1,'read');
 assert.equal(result.phase,'bid');
 assert.equal(result.round,2);
 for(const seat of [1,2]){
  game.state.players[seat].stress=game.start.stressLimit-2;
  game.state.players[seat].hand=[seat-1,seat+1];
 }
 game.state.players[3].hand=[12,11];
 game.state.players[4].hand=[13,14];
 game.state.turn=3;
 result=await playRound(game,[[1,0],[2,0],[3,0],[4,2]]);
 assert.deepEqual(result.rankGroups,[[0],[1,2]]);
 assert.deepEqual(places(result),[[0,1,false,true],[1,2,true,false],[2,2,true,false],[3,4,true,false],[4,4,true,false]]);
});

test('simultaneous first place skips to last place and settles without another round',async()=>{
 const game=await match('standard',3);
 const limit=game.start.stressLimit;
 const result=await firstTrick(game,[0,limit-2,limit-1],[1,0,0]);
 assert.equal(result.phase,'end');
 assert.deepEqual(result.rankGroups,[[1,2],[0]]);
 assert.deepEqual(result.winners,[1,2]);
 assert.deepEqual(places(result),[[1,1,true,true],[2,1,true,true],[0,3,false,false]]);
});

test('all remaining participants can resign together without an extra rank',async()=>{
 const game=await match('short',3);
 const limit=game.start.stressLimit;
 const result=await firstTrick(game,[limit-1,limit-2,limit-1],[1,0,0]);
 assert.equal(result.phase,'end');
 assert.deepEqual(result.rankGroups,[[0,1,2]]);
});

test('an already open short room reaches its saved round limit and ranks remaining stress ties',async()=>{
 const game=await match('short',5);
 game.state.stressLimit=3;
 game.state.maxRounds=3;
 assert.equal(game.state.rankGroups,undefined);
 for(let round=1;round<3;round++){
  for(const p of game.state.players)p.stress=0;
  await playRound(game,game.state.order.map(seat=>[seat,round]));
  for(const {seat} of game.state.players)await game.send(seat,'next');
 }
 for(const p of game.state.players){
  p.stress=[2,1,2,2,0][p.seat];
  p.hand=p.seat===0?[12,11,10]:[p.seat-1,p.seat+3,p.seat+18];
 }
 game.state.leader=game.state.turn=0;
 const result=await playRound(game,[[0,3],[1,2],[2,2],[3,2],[4,2]]);
 assert.equal(result.phase,'end');
 assert.deepEqual(result.rankGroups,[[0],[2,3],[1],[4]]);
});

test('leave before rank assigns the last active seat without replacing first place',async()=>{
 const game=await match('short',3);
 await firstTrick(game,[game.start.stressLimit-1,0,0],[1,1,1]);
 await game.send(1,'leave');
 const result=await game.send(2,'read');
 assert.equal(result.phase,'end');
 assert.equal(result.forfeitEnd,true);
 assert.deepEqual(result.rankGroups,[[0],[2]]);
 assert.deepEqual(result.winners,[0]);
 assert.deepEqual(places(result),[[0,1,false,true],[2,2,false,false]]);
});

test('grace, reconnection and survivor finalization preserve the earlier rank',async()=>{
 const game=await match('short',4);
 await firstTrick(game,[game.start.stressLimit-1,0,0,0],[1,1,1,1]);
 await game.send(0,'leave');
 game.tick(30_000);
 assert.deepEqual((await game.send(3,'read')).waiting.map(p=>p.seat),[1,2,3]);
 await game.send(3,'pulse');
 assert.deepEqual((await game.send(3,'read')).waiting.map(p=>p.seat),[1,2]);
 game.tick(60_000);
 const pending=await game.send(3,'read');
 assert.equal(game.state.awaitingSurvivor,3);
 assert.deepEqual(pending.rankGroups,[[0]]);
 assert.equal(pending.players[1].timedOut,true);
 const expired=await game.send(1,'pulse',{lobbyIdleAge:180000});
 assert.equal(expired.timedOut,true);
 assert.equal(expired.lobbyIdleExpired,undefined);
 const result=await game.send(3,'pulse',{peerSync:true,peerPublish:true});
 assert.equal(result.phase,'end');
 assert.deepEqual(result.rankGroups,[[0],[3]]);
 assert.deepEqual(result.winners,[0]);
 assert(result.peerProof);
 assert.deepEqual((await game.send(3,'pulse')).rankGroups,result.rankGroups);
 const version=game.version;
 game.tick(90_000);
 await game.sweep();
 assert.equal(game.version,version);
});

test('a finished old room stays finished and displays its departed winner in first place',async()=>{
 const game=await match('short',3);
 game.state.stressLimit=3;
 await firstTrick(game,[2,0,0],[1,1,1]);
 Object.assign(game.state,{phase:'end',winners:[0]});
 delete game.state.rankGroups;
 await game.send(0,'leave');
 const version=game.version;
 game.tick(100_000);
 await game.sweep();
 const result=await game.send(1,'read');
 assert.equal(result.version,version);
 assert.equal(result.phase,'end');
 assert.equal(result.rankGroups,undefined);
 assert.deepEqual(result.winners,[0]);
 assert.deepEqual(places(result),[[0,1,false,true],[1,2,true,false],[2,2,true,false]]);
});

for(const [mode,limit,rounds] of [['short',4,4],['standard',7,7]]){
 test(mode+' uses the new threshold only for newly saved rooms',async()=>{
  const game=await match(mode,4);
  assert.equal(game.start.stressLimit,limit);
  assert.equal(game.start.maxRounds,rounds);
  assert.equal(game.start.rebalancedEvents,true);
  const result=await firstTrick(game,[limit-1,limit-1,0,0],[1,1,1,1]);
  assert.deepEqual(result.rankGroups,[[0]]);
  assert.equal(result.players[1].stress,limit-1);
  assert.equal(result.players[1].out,false);
  assert.equal(result.phase,'score');
  assert.equal((await game.send(2,'pulse')).stressLimit,limit);
  const old=await match(mode,3);
  const previous=mode==='short'?3:5;
  old.state.stressLimit=previous;
  assert.equal((await old.send(1,'pulse')).stressLimit,previous);
  assert.deepEqual((await firstTrick(old,[previous-1,0,0],[1,1,1])).rankGroups,[[0]]);
  const existing=await match(mode,3);
  const previousThreshold=mode==='short'?6:8;
  const previousRounds=mode==='short'?5:8;
  existing.state.stressLimit=previousThreshold;
  existing.state.maxRounds=previousRounds;
  const active=await existing.send(1,'read');
  assert.equal(active.stressLimit,previousThreshold);
  assert.equal(active.maxRounds,previousRounds);
  assert.equal(active.rebalancedEvents,true);
  await firstTrick(existing,[previousThreshold-2,0,0],[1,1,1]);
  assert.equal(existing.state.players[0].out,false);

  const beforeEights=await match(mode,3);
  beforeEights.state.stressLimit=mode==='short'?6:10;
  if(mode==='standard')delete beforeEights.state.maxRounds;
  else beforeEights.state.maxRounds=5;
  delete beforeEights.state.rebalancedEvents;
  const historical=await beforeEights.send(1,'read');
  assert.equal(historical.stressLimit,mode==='short'?6:10);
  assert.equal(historical.maxRounds,mode==='short'?5:10);
  assert.equal(historical.rebalancedEvents,undefined);
 });
}

for(const mode of ['short','standard']){
 test(mode+' three cards cap meeting bids and later bid revisions independently of stress',async()=>{
  const game=await match(mode,3);
  Object.assign(game.state,{round:3,event:9,leader:0,turn:0,order:[0,1,2]});
  game.state.players.forEach((p,i)=>{p.hand=[39+i*3,40+i*3,41+i*3]});
  assert.equal((await game.send(0,'read')).bidMax,3);
  for(const value of [4,6])await assert.rejects(game.send(0,'bid',{value}));
  const result=await playRound(game,[[0,0],[1,1],[2,3]]);
  assert.equal(result.players[2].points,3);
  assert.equal(result.players[2].raceScore.base,1);

  const revision=await match(mode,3);
  Object.assign(revision.state,{round:3,event:28,leader:0,turn:0,order:[0,1,2]});
  revision.state.players.forEach((p,i)=>{p.hand=[i*3,i*3+1,i*3+2]});
  for(const [seat,value] of [[0,1],[1,2],[2,3]])await revision.send(seat,'bid',{value});
  for(const [seat,value] of [[0,0],[1,3],[2,6]])await revision.send(seat,'play',{value});
  assert.equal(revision.state.phase,'bid-revision');
  assert.equal((await revision.send(2,'read')).hand.length,2);
  await assert.rejects(revision.send(2,'revise-bid',{value:1}));
  await assert.rejects(revision.send(2,'revise-bid',{value:3}));
  await revision.send(0,'revise-bid',{value:-1});
  await revision.send(1,'revise-bid',{value:1});
  const revised=await revision.send(2,'revise-bid',{value:0});
  assert.deepEqual(revised.players.map(p=>p.bid),[0,3,3]);
 });
}

test('legacy meeting bids stay valid after a player already submitted under the old rules',async()=>{
 const game=await match('short',3);
 delete game.state.boundedBids;
 Object.assign(game.state,{round:3,event:9,leader:0,turn:0,order:[0,1,2]});
 game.state.players.forEach((p,i)=>{p.hand=[39+i*3,40+i*3,41+i*3]});
 game.state.players[2].bid=6;
 assert.equal((await game.send(0,'read')).bidMax,6);
 const result=await playRound(game,[[0,0],[1,0]]);
 assert.equal(result.players[2].points,6);
 assert.equal(result.players[2].raceScore.base,1);
});
