import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {test} from 'node:test';
import {act,advanceSettlement,deck,room,view} from '../supabase/functions/game/rules.mjs';
import {dispatch,sweep} from '../supabase/functions/game/service.mjs';
import {peerSnapshots} from '../supabase/functions/game/peer-snapshot.mjs';
import {publicRoomSnapshot,roomVerifier} from '../docs/room-peers.js';

const code='ABC234';
const blessing=65, teams=64;
const client={cardRulesV2:true,balanceRulesV1:true,allBidMissV1:true,bidErrorPenaltyV1:true,
 bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true,specialCardsV3:true};

function game({mode='short',size=3,versioned=true}={}){
 const s=room(mode,true,true);
 Object.assign(s,{cardRulesV2:true,teamsLossBonus:true,deepGraceV1:true,balanceRulesV1:true,
  maxRounds:mode==='short'?4:7,stressLimit:mode==='short'?4:6,specialCardsV3:versioned});
 for(let seat=0;seat<size;seat++)act(s,'p'+seat,{type:'join',name:'P'+seat});
 s.remaining=[23,23,23,23,23,23,23];
 return s;
}
function play(s,hands,{round=1,trick=1,event=23}={}){
 const order=s.players.map(p=>p.seat);
 Object.assign(s,{round,trick,event,phase:'play',order,leader:0,turn:0,table:[],history:[],handGrowth:true});
 for(const p of s.players)Object.assign(p,{hand:hands[p.seat].slice(),bid:0});
}
function submit(s,...cards){
 cards.forEach(card=>act(s,'p'+s.turn,{type:'play',value:card},0));
}
function memoryStore(initial){
 let record=initial&&{version:1,state:structuredClone(initial)};
 return {
  current:()=>record,
  async create(_code,state){record={version:1,state:structuredClone(state)};return true},
  async get(){return structuredClone(record)},
  async list(){return [{code}]},
  async save(_code,version,state){
   if(version!==record.version)return false;
   record={version:version+1,state:structuredClone(state)};
   return true;
  }
 };
}
test('only capable clients create versioned rooms; existing rooms accept the old capability set',async()=>{
 const store=memoryStore();
 const legacy={...client,specialCardsV3:false};
 const send=(uid,options)=>dispatch(store,uid,options,()=>0);
 for(const [flags,enabled] of [[legacy,false],[client,true]]){
  const first=await send('p0',{type:'create',name:'P0',mode:'standard',...flags});
  assert.equal(first.specialCardsV3,enabled||undefined);
  assert.equal(first.maxRounds,7);
  assert.equal(first.stressLimit,6);
  const read={type:'read',code:first.code,...legacy};
  if(enabled)await assert.rejects(send('p0',read),/새로고침/);
  else assert.equal((await send('p0',read)).phase,'lobby');
  assert.equal((await send('p0',{...read,...client})).phase,'lobby');
 }
});

test('actual physical specials are used even on a void trick; unused duplicate IDs can return',t=>{
 t.mock.method(crypto,'getRandomValues',buffer=>{
  buffer[0]=buffer instanceof Uint8Array?255:0;
  return buffer;
 });
 const s=game({size:6});
 act(s,'p0',{type:'start',value:'round-hand-ai-events-v5'},0);
 play(s,[[55],[59],[0],[1],[2],[3]]);
 submit(s,55,59,0,1,2,3);
 assert.equal(s.history[0].voided,true);
 assert.equal(s.phase,'score');
 assert.deepEqual(s.playedSpecials,[55,59]);
 // Start the next round and inspect the entire eligible stock, not a single random hand.
 advanceSettlement(s,30_000);
 advanceSettlement(s,60_000);
 const cards=[...s.players.flatMap(p=>p.hand),...s.undealtCards];
 assert(!cards.includes(55)&&!cards.includes(59));
 assert(cards.includes(56)&&cards.includes(52)&&cards.includes(teams));
 assert(!cards.includes(blessing));
 assert(!cards.includes(53)&&!cards.includes(54));
 assert.equal(cards.length,new Set(cards).size);
 const fresh=game();
 act(fresh,'p0',{type:'start',value:'round-hand-ai-events-v5'},0);
 assert.deepEqual(fresh.playedSpecials,[]);
 assert([...fresh.players.flatMap(p=>p.hand),...fresh.undealtCards].includes(55));
});

test('only a lost, non-void Teams trick opens the review and replaces the previous stress bonus',()=>{
 for(const [versioned,cards,actor,winner,phase] of [
  [true,[teams,0,1],0,2,'teams-review'],
  [true,[teams,52,56],0,2,'teams-review'],
  [true,[teams,52,62],0,0,'score'],
  [true,[teams,59,0],0,null,'score'],
  [false,[teams,0,1],0,2,'score'],
 ]){
  const s=game({versioned});
  play(s,cards.map(card=>[card]));
  s.undealtCards=[15,16];
  submit(s,...cards);
  assert.equal(s.history[0].winner,winner);
  assert.equal(s.phase,phase);
  assert.equal(s.history[0].stressEffects.some(x=>x.card===teams),!versioned);
  if(phase==='teams-review'){
   assert.deepEqual(view(s,'p'+actor).teamsReviewCards,[15,16]);
   act(s,'p'+actor,{type:'confirm-teams-review'},50);
   assert.equal(s.phase,'score');
   assert.equal(s.history.length,1);
  }
 }
});

test('authoritative pause survives reads and calls, leaks no list to nonowners or peers, and confirms once',async()=>{
 const s=game();
 play(s,[[teams,9],[0,10],[1,11]],{round:2});
 s.undealtCards=deck.filter(card=>![teams,9,0,10,1,11,blessing,55].includes(card));
 s.playedSpecials=[55];
 s.spectators={watcher:{name:'관전자'}};
 const store=memoryStore(s);
 let now=0;
 const signer=peerSnapshots(value=>createHmac('sha256','fixture-key').update(value).digest('hex'));
 const send=(uid,type,value,extra={})=>{
  const {phase,round,trick}=store.current().state;
  return dispatch(store,uid,{...client,code,type,value,phase,round,trick,...extra},()=>now,signer);
 };
 await send('p0','play',teams);
 await send('p1','play',0);
 const paused=await send('p2','play',1);
 assert.deepEqual(paused.teamsReview,{pending:[0]});
 assert.equal(paused.phase,'teams-review');
 assert.equal(paused.trick,1);
 assert.equal(paused.history[0].winner,2);
 assert.equal(paused.players[2].points,1);
 assert(!('teamsReviewCards' in paused));
 assert(!('teamsReviewCards' in await send('watcher','read')));
 assert(!('blessingRound' in paused)&&!('playedSpecials' in paused)&&!('undealtCards' in paused));
 const owner=await send('p0','read',null,{peerSync:true,peerKey:true,peerPublish:true});
 const publicPeer=publicRoomSnapshot(owner);
 const verify=await roomVerifier(owner.peerKey);
 assert.ok(await verify(publicPeer,...owner.peerProof));
 assert(!JSON.stringify(publicPeer).includes('teamsReviewCards'));
 assert.deepEqual(owner.teamsReviewCards,s.undealtCards);
 assert.deepEqual(owner.legal,[]);
 await assert.rejects(send('p1','confirm-teams-review'),/목록을 받은/);
 await assert.rejects(send('watcher','confirm-teams-review'),/참가자만/);
 await assert.rejects(send('p2','play',11),/현재 단계/);
 const call=await send('p1','call-turn',0);
 assert.equal(call.teamsReviewCalls[0].seat,0);
 await assert.rejects(send('p2','call-turn',0),/이미 호출/);
 await assert.rejects(send('p1','call-turn',2),/호출/);
 now=60_000;
 await send('p0','pulse');
 await send('p1','pulse');
 await send('p2','pulse');
 await sweep(store,()=>now);
 assert.equal((await send('p0','read')).phase,'teams-review');
 const confirmations=await Promise.allSettled([
  send('p0','confirm-teams-review'),send('p0','confirm-teams-review')
 ]);
 assert.equal(confirmations.filter(result=>result.status==='fulfilled').length,1);
 const next=await send('p1','read');
 assert.equal(next.phase,'play');
 assert.equal(next.trick,2);
 assert.equal(next.turn,2);
 assert.equal(next.history.length,1);
 assert(!('teamsReview' in next)&&!('teamsReviewCalls' in next));
});

test('normal disconnection grace keeps a final-trick pause; permanent expiry unlocks settlement',async()=>{
 const s=game();
 play(s,[[teams],[0],[1]]);
 s.undealtCards=[33];
 submit(s,teams,0,1);
 s.presence={p0:0,p1:50_000,p2:50_000};
 const store=memoryStore(s);
 await sweep(store,()=>89_999);
 assert.equal(store.current().state.phase,'teams-review');
 await sweep(store,()=>90_000);
 const saved=store.current().state;
 assert.equal(saved.players[0].timedOut,true);
 assert.equal(saved.phase,'score');
 assert.equal(saved.history.length,1);
 assert.equal(saved.scoreUntil,120_000);
 assert.equal(saved.teamsReview,undefined);
});

test('blessing is drawn at game start on exactly 64 of 256 choices in both modes and deals only once',t=>{
 let coin=0,rng=1,draws=0;
 t.mock.method(crypto,'getRandomValues',buffer=>{
  if(buffer instanceof Uint8Array){buffer[0]=coin;draws++}
  else{rng=(Math.imul(rng,1664525)+1013904223)>>>0;buffer[0]=rng}
  return buffer;
 });
 for(const mode of ['short','standard'])for(const size of [3,6]){
  const rounds=new Set();
  for(coin=0;coin<256;coin++){
   rng=coin+1;draws=0;
   const s=game({mode,size});
   act(s,'p0',{type:'start',value:'round-hand-ai-events-v5'},0);
   const scheduled=s.blessingRound;
   assert.equal(scheduled!==undefined,coin<64);
   if(scheduled)rounds.add(scheduled);
   assert(!('blessingRound' in view(s,'p0')));
   let seen=0;
   for(let round=1;round<=s.maxRounds;round++){
    if(round>1){s.phase='score';s.scoreUntil=0;advanceSettlement(s,0)}
    const hand=s.players.flatMap(p=>p.hand);
    assert.equal(hand.length,round*size);
    assert.equal(new Set(hand).size,hand.length);
    assert.equal(hand.includes(blessing),round===scheduled);
    assert(!s.undealtCards.includes(blessing));
    seen+=hand.filter(card=>card===blessing).length;
   }
   assert.equal(seen,Number(coin<64));
   assert.equal(draws,1);
  }
  assert.equal(rounds.size,mode==='short'?4:7);
 }
});

test('independent blessing does not replace any other special, even for an all-special opening sample',t=>{
 let rng=0;
 t.mock.method(crypto,'getRandomValues',buffer=>{buffer[0]=rng;return buffer});
 const base=game();
 act(base,'p0',{type:'start'},0);
 base.round=1;
 base.phase='score';
 base.scoreUntil=0;
 for(rng=0;rng<257;rng++){
  const without=structuredClone(base),withBlessing=structuredClone(base);
  delete without.blessingRound;
  withBlessing.blessingRound=2;
  advanceSettlement(without,0);advanceSettlement(withBlessing,0);
  const specials=s=>s.players.flatMap(p=>p.hand).filter(card=>card>=52&&card!==blessing);
  assert.deepEqual(specials(withBlessing),specials(without));
 }
});
