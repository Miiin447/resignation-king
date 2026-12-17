import test from 'node:test';
import assert from 'node:assert/strict';
import {withBotTurns,dispatch} from './service.mjs';
import {view,act,legal,advanceSettlement} from './rules.mjs';
import {decide,candidate} from './bot-plan.mjs';
import {observation,afterMove} from './office-bots.mjs';

const flags={cardRulesV2:true,balanceRulesV1:true,agreedRetirementV1:true,allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true,specialCardsV3:true,outcomesV1:true,presenceV2:true};
async function fixture(count=2,mode='short'){
 let record,time=1900000000000,code;
 const store={
  async create(k,state){code=k;record={version:1,state};return true},
  async get(k){if(k===code)return structuredClone(record)},
  async save(k,v,state){if(k!==code||record.version!==v)return false;record={version:v+1,state};return true}
 };
 const send=(type,value,uid='human',extra={})=>dispatch(store,uid,{...flags,code,phase:record?.state.phase,round:record?.state.round,trick:record?.state.trick??0,type,value,...extra},()=>time);
 await send('create',null,'human',{mode,name:'오후반차'});
 const f={send,get s(){return record.state},get v(){return record.version},
  add:()=>send('bot-add',{version:record.version}),tick:(n=1600)=>{time+=n;return send('pulse')},
  start:()=>send('start','round-hand-ai-events-v5'),get time(){return time}};
 for(let i=0;i<count;i++)await f.add();
 return f;
}
test('opening seats including bots set both goals once and preserve ongoing matches',async()=>{
 for(const mode of ['standard','short'])for(const seats of [3,4,5,6]){
  const f=await fixture(seats-1,mode);
  const goal=mode==='short'?(seats>=5?5:4):(seats>=5?7:6);
  assert.equal(view(f.s,'human').stressLimit,goal);
  assert.equal(view(f.s,null,true).stressLimit,goal);
  if(seats===5){
   await f.send('bot-remove',{version:f.v,id:f.s.players[4].botId});
   assert.equal(view(f.s,'human').stressLimit,mode==='short'?4:6);
   await f.add();
  }
  await f.start();
  assert.equal(f.s.stressLimit,goal);
  assert.equal(f.s.maxRounds,mode==='short'?4:7);
  if(seats===5){
   f.s.players[4].left=true;
   Object.assign(f.s,{phase:'score',scoreUntil:0});
   assert.ok(advanceSettlement(f.s,f.time));
   assert.equal(view(f.s,'human').stressLimit,goal);
  }
  if(seats===6){
   const previous=mode==='short'?4:6;
   Object.assign(f.s,{stressLimit:previous,phase:'score',scoreUntil:0});
   assert.ok(advanceSettlement(f.s,f.time));
   assert.equal(view(f.s,'human').stressLimit,previous);
  }
 }
});
async function scene(event=23){
 const f=await fixture();f.s.remaining=[4,23];await f.start();
 const s=f.s;
 Object.assign(s,{phase:'play',round:3,event,turn:2,trick:1,order:[0,1,2],leader:0,history:[],table:[{seat:0,card:9},{seat:1,card:4}]});
 s.players.forEach((p,i)=>Object.assign(p,{bid:[0,1,0][i],hand:[[2,19],[0,15],[1,11,26]][i]}));
 afterMove(s,null,f.time,1);
 return f;
}
test('host manages AI only, minimum three, maximum six and no duplicate addition under CAS',async()=>{
 const f=await fixture(0);
 await f.send('join',null,'guest',{name:'테스트'});
 await assert.rejects(f.start());
 await assert.rejects(f.send('bot-add',{version:f.v},'guest'));
 const both=await Promise.allSettled([f.add(),f.add()]);
 assert.equal(both.filter(x=>x.status==='fulfilled').length,1);
 await assert.rejects(f.send('bot-remove',{version:f.v,id:undefined}));
 await assert.rejects(f.send('bot-add',{version:f.v},'human',{code:'NEW222'}));
 const id=f.s.players[2].botId;
 await assert.rejects(f.send('bot-remove',{version:f.v,id},'guest'));
 await f.send('bot-remove',{version:f.v,id});
 for(let i=0;i<4;i++)await f.add();
 await assert.rejects(f.send('bot-remove',{version:f.v,id}));
 await assert.rejects(f.add());
 assert.equal(f.s.players.length,6);
 await f.start();
 await f.send('spectate',null,'viewer',{name:'관전'});
 for(const uid of ['viewer','human','bot:2'])await assert.rejects(f.send('bot-add',{version:f.v},uid));
 await assert.rejects(f.send('recover',null,'outsider',{name:f.s.players[2].name}));
 await assert.rejects(f.send('rematch',null,'viewer',{name:'관전'}));
});
test('AI never inherits a lobby or expires, last human departure closes it',async()=>{
 const f=await fixture();
 await f.send('join',null,'guest',{name:'동료'});
 await f.send('leave');
 assert.equal(f.s.players[0].uid,'guest');
 await f.send('leave',null,'guest');
 assert.equal(f.s.phase,'closed');
 assert.equal(f.s.players.length,0);
});
test('filtered bid view, hidden hands, undisclosed revisions and undealt cards cannot change decision',async()=>{
 const f=await fixture();f.s.remaining=[23];await f.start();
 const s=f.s,p=s.players[2];
 const before=observation(s,p);
 s.players[0].bid=1;s.players[1].bid=0;s.players[0].hand=[55];s.players[1].bidRevision=-1;s.undealtCards=[62];s.blessingRound=4;
 assert.deepEqual(observation(s,p),before);
 assert.deepEqual(decide(observation(s,p)),decide(before));
 assert.equal(before.players[0].bid,null);
 assert.ok(!('uid' in before.players[0]));
 assert.equal(decide({...before,hand:[55]}).value,1);
 assert.equal(decide({...before,hand:[65]}).value,0);
 const b=await scene(),v=observation(b.s,b.s.players[2]);
 b.s.players[0].hand=[56,63];b.s.players[1].hand=[58,59];
 assert.deepEqual(observation(b.s,b.s.players[2]),v);
});
test('ducks AI 10 to break a rival zero even when the bot needs a win',async()=>{
 const f=await scene(),v=observation(f.s,f.s.players[2]);
 assert.deepEqual(v.legal,[1,11]);
 assert.equal(decide(v).value,1);
 assert.equal(decide({...v,bid:1}).value,1);
 assert.equal(decide({...v,bid:3}).value,1);
 for(const change of [{bid:null},{bid:1},{points:1},{left:true}]){
  const players=v.players.map(p=>p.seat===0?{...p,...change}:p);
  assert.equal(decide({...v,bid:1,players}).value,11);
 }
 await f.tick(200);assert.equal(f.s.history.length,0);
 const [a,b]=await Promise.all([f.tick(5000),f.send('read')]);
 assert.equal(a.history.length,1);assert.equal(b.history.length,1);
 assert.equal(f.s.history[0].winner,0);
 assert.equal(f.s.history[0].table[2].card,1);
 assert.equal(f.s.chat.filter(x=>x.text==='0비딩 승인 반려됐습니다.').length,1);
 assert.ok(!JSON.stringify(a).includes('botMove'));
 await assert.rejects(f.send('call-turn',2));
});
test('public candidate equals actual winner for reversal, copy, hold, void, silence, special and meeting',async()=>{
 for(const [event,cards] of [[6,[9,4,1]],[23,[9,10,61]],[23,[9,4,62]],[23,[9,4,59]],[15,[9,4,55]],[23,[55,9,57]],[9,[40,41,50]],[23,[55,56,65]]]){
  const f=await scene(event),s=f.s,p=s.players[2];
  s.table=cards.slice(0,2).map((card,seat)=>({card,seat}));p.hand=[cards[2]];
  const v=observation(s,p),choice=decide(v),prediction=candidate(v,choice.value);
  act(s,p.uid,choice,f.time);
  assert.equal(s.history[0].winner,prediction.winner);
  if(prediction.winner!==null)assert.equal(s.players[prediction.winner].points,prediction.points);
 }
});
test('feedback waits for actual revised zero, no false announcement on void or escape',async()=>{
 for(const revision of [0,1]){
  const f=await scene(28);
  await f.tick(5000);assert.equal(f.s.phase,'bid-revision');
  assert.ok(!f.s.chat.some(x=>x.text.includes('반려')));
  await f.send('revise-bid',revision);
  await f.tick(2850);
  assert.equal(f.s.phase,'play');
  assert.equal(f.s.chat.some(x=>x.text.includes('반려')),revision===0);
 }
 const f=await scene();f.s.players[2].hand=[59];
 await f.tick(5000);assert.ok(f.s.history[0].voided);
 assert.ok(!f.s.chat.some(x=>x.text.includes('반려')));
});
test('human Teams review pauses bots; no bot call, private cards or AI rematch',async()=>{
 const f=await scene();f.s.table[0].card=64;
 await f.tick();
 assert.equal(f.s.phase,'teams-review');
 await f.tick(6000);assert.equal(f.s.phase,'teams-review');
 const spectator=await f.send('spectate',null,'watch',{name:'관전중'});
 assert.equal(spectator.teamsReviewCards,undefined);assert.deepEqual(spectator.hand,[]);
 await f.send('confirm-teams-review');
 assert.equal(f.s.phase,'play');
 await assert.rejects(f.send('call-turn',f.s.turn));
 f.s.phase='end';await assert.rejects(f.send('rematch',null,'human',{name:'오후반차'}),/3명/);
});
test('one short match through the normal API: both choices, feedback, score, and AI-only finish',async()=>{
 const f=await fixture(3);f.s.remaining=[28,11,13,23];
 await f.start();
 const phases=new Set();
 for(let i=0;i<100&&f.s.phase!=='end';i++){
  const s=f.s,p=s.players[0];phases.add(s.phase);
  if(!p.out&&s.phase==='bid'&&p.bid===null)await f.send('bid',0);
  else if(!p.out&&s.phase==='choose'&&p.choice===null)await f.send('choose',p.hand[0]);
  else if(!p.out&&s.phase==='play'&&s.turn===0)await f.send('play',legal(s,p)[0]);
  else if(s.phase==='teams-review')await f.send('confirm-teams-review');
  else if(!p.out&&s.phase==='score'&&!s.scoreConfirmed?.includes(0))await f.send('next');
  else if(!p.out&&s.phase==='bid-revision'&&p.bidRevision===undefined)await f.send('revise-bid',0);
  else await f.tick();
  if(f.s.phase==='score'&&f.s.round===2)f.s.players[0].out=true;
 }
 assert.equal(f.s.phase,'end');
 assert.ok(['play','bid','choose','score'].every(phase=>phases.has(phase)));
 assert.ok(f.s.players.slice(1).every(p=>!p.timedOut&&!p.left));
 assert.deepEqual(view(f.s,'human').hand,[]);
});

test('a bot sacrifices a required win, then stops targeting the broken zero',async()=>{
 const f=await scene(),s=f.s,p=s.players[2];
 p.bid=3;
 const v=observation(s,p);
 assert.equal(decide({...v,hand:[59,11,1],legal:[59,11,1]}).value,1);
 await f.tick(5000);
 assert.equal(f.s.history[0].winner,0);
 assert.equal(f.s.players[2].points,0);
 assert.equal(f.s.players[2].hand.length,2);
 assert.equal(f.s.players[0].points,1);
});
test('with a winning call held back the bot can duck safely, and avoids a suit already shown void',async()=>{
 const f=await scene(),v=observation(f.s,f.s.players[2]);
 assert.equal(decide({...v,hand:[1,11,55],legal:[1,11,55],bid:1}).value,1);
 const lead={...v,table:[],lead:2,legal:[0,13],hand:[0,13],voidSuits:[{seat:0,family:0}]};
 assert.equal(decide(lead).value,13);
});
test('miss line uses settled scores, even when a human closes the trick; cooldown rejects spam',async()=>{
 const f=await scene(),s=f.s;
 Object.assign(s,{trick:3,turn:0,table:[{seat:1,card:2},{seat:2,card:1}],history:[
  {table:[{seat:0,card:8},{seat:1,card:3},{seat:2,card:5}],winner:0,stressEffects:[]},
  {table:[{seat:0,card:4},{seat:1,card:6},{seat:2,card:7}],winner:2,stressEffects:[]}]});
 s.players[0].points=1;s.players[2].points=1;s.players[0].hand=[9];s.players[1].hand=[];s.players[2].hand=[];
 s.botSpokeAt=f.time-6000;
 await f.send('play',9);
 assert.equal(f.s.phase,'score');
 assert.equal(f.s.players[1].raceScore.base,-1);
 assert.equal(f.s.chat.at(-1).text,'방금 건 검토 중입니다.');
 const size=f.s.chat.length;
 await f.tick(2900);await f.send('next');
 assert.equal(f.s.chat.length,size);
});
test('AI does not inherit or claim a disconnected host, influence a vote, or join an opt-in rematch',async()=>{
 const f=await fixture(1);
 for(const uid of ['g1','g2','g3'])await f.send('join',null,uid,{name:uid});
 f.s.presence.human-=91000;
 await f.send('read',null,'g1');
 assert.equal(f.s.players[0].uid,'g1');
 await f.send('start','round-hand-ai-events-v5','g1');
 const v=await f.send('retirement-open',null,'g1');
 assert.equal(v.retirementVote.voters.length,3);
 assert.ok(!v.retirementVote.voters.includes(f.s.players.find(p=>p.bot).seat));
 f.s.phase='end';delete f.s.retirementVote;
 const r=await f.send('rematch',null,'g1',{name:'g1'});
 assert.equal(r.players.length,1);
 assert.equal(r.players[0].name,'g1');
 assert.ok(!r.players[0].bot);
});

async function chatter(){
 const f=await fixture(), s=f.s;
 Object.assign(s,{createdAt:100,phase:'bid',handGrowth:true,boundedBids:true,zeroBidRisk:true,round:3,event:23,leader:0,turn:0,order:[0,1,2],history:[],table:[],trick:1});
 s.players.forEach((x,i)=>Object.assign(x,{points:0,hand:[[5,2,19],[4,0,15],[1,6,26]][i],bid:null}));
 afterMove(s,{round:2,phase:'score',tricks:2},f.time,f.v);
 const t=f.time;
 await f.tick(2350);await f.send('bid',0);
 for(const card of [5,2,19]){
  await f.tick(card===5?1100:3100);
  await f.send('play',card);
  await f.tick();if(f.s.phase==='play'&&f.s.turn!==0)await f.tick();
 }
 return {phase:f.s.phase,plays:f.s.history.map(t=>t.table.map(e=>e.card)),scores:f.s.players.map(p=>p.stress),chat:f.s.chat.map(x=>[x.sentAt-t,x.name,x.text])};
}
test('chatty round: five separated public beats without changing cards or scores',async()=>{
 const {chat,phase,plays,scores}=await chatter();
 assert.equal(phase,'score');
 assert.deepEqual(plays,[[5,4,1],[2,0,6],[26,19,15]]);
 assert.deepEqual(scores,[-3,3,-3]);
 assert.deepEqual(chat.map(x=>x[0]),[0,2350,6650,12950,17650]);
 assert.equal(new Set(chat.map(x=>x[2])).size,5);
 assert.equal(new Set(chat.map(x=>x[1])).size,2);
 assert.doesNotMatch(chat[0][2],/[0-9]|비딩|AI|수작업|간식|회의/);
 assert.match(chat[2][2],/반려/);
 assert.match(chat.at(-1)[2],/검토/);
});
test('five bots share one chat budget on a one-card round, identical private changes cannot leak',async()=>{
 const f=await fixture(5);
 f.s.remaining=[23];
 await f.start();
 const s=f.s;
 assert.equal(s.chat.length,1);
 const other=structuredClone(s);
 other.players[0].bid=1;other.players[0].hand=[55];
 for(const copy of [s,other]){
  copy.chat=[];delete copy.botSpokeAt;delete copy.botLine;delete copy.lastSpeaker;delete copy.lastDealJoke;
  afterMove(copy,{round:0,phase:'lobby',tricks:0},f.time,10);
 }
 assert.deepEqual(s.chat,other.chat);
 await f.tick(2600);await f.send('bid',0);
 assert.equal(f.s.chat.length,1);
 for(let i=0;i<8&&f.s.phase==='play';i++){
  if(f.s.turn===0)await f.send('play',f.s.players[0].hand[0]);
  else await f.tick(2000);
 }
 assert.ok(f.s.chat.length<=2);
 assert.equal(new Set(f.s.chat.map(x=>x.id)).size,f.s.chat.length);
});

async function scheduledRoom(){
 let time=1900000000000,record,reads=0,writes=0,fail=false;
 const tasks=[],waits=[];
 const store=withBotTurns({
  async get(){reads++;return structuredClone(record)},
  async save(code,v,state){
   if(fail){fail=false;throw Error('synthetic interruption')}
   if(record.version!==v)return false;
   writes++;
   record=structuredClone({version:v+1,state});
   return true;
  }
 },task=>tasks.push(task),()=>time,ms=>new Promise(resolve=>waits.push(()=>{time+=ms;resolve()})));
 const f=await fixture();f.s.remaining=[4,23];f.s.createdAt=time;
 record={version:f.v,state:f.s};
 const send=(type,value)=>dispatch(store,'human',{...flags,type,value,code:'ABC234',phase:record.state.phase,round:record.state.round,trick:record.state.trick??0},()=>time);
 return {get record(){return record},counts:()=>[reads,writes],send,waits,tasks,interrupt(){fail=true},
 async release(){waits.shift()();await new Promise(resolve=>setImmediate(resolve))}};
}
test('one response starts both bids without polling, sending any private state, or altering the returned view',async()=>{
 const room=await scheduledRoom();
 const snapshot=await room.send('start','round-hand-ai-events-v5');
 assert.equal(room.tasks.length,1);
 assert.deepEqual(snapshot.players.map(p=>p.submitted),[false,false,false]);
 await room.release();await room.tasks[0];
 assert.deepEqual(room.counts(),[1,2]);
 assert.deepEqual(snapshot.players.map(p=>p.submitted),[false,false,false]);
 const latest=await room.send('read');
 assert.deepEqual(latest.players.map(p=>p.submitted),[false,true,true]);
 assert.ok(latest.players.every(p=>p.bid===null&&!('hand' in p)&&!('uid' in p)));
 assert.ok(!('botMove' in latest));
 assert.equal(room.tasks.length,1);
});
test('newer player input wins the delayed write race; only the new owner saves',async()=>{
 const room=await scheduledRoom();
 await room.send('start','round-hand-ai-events-v5');
 await room.send('chat','유지 확인');
 await room.release();
 assert.deepEqual(room.counts(),[2,2]);
 await room.release();
 assert.deepEqual(room.counts(),[2,3]);
 assert.equal(room.record.state.chat.at(-1).text,'유지 확인');
 assert.ok(room.record.state.players.slice(1).every(p=>p.bid!==null));
});
test('failed delayed write is retried by an ordinary heartbeat, human rooms schedule no jobs',async()=>{
 const room=await scheduledRoom();
 await room.send('start','round-hand-ai-events-v5');
 room.interrupt();await room.release();await room.tasks[0];
 assert.deepEqual(room.counts(),[1,1]);
 const retry=await room.send('pulse');
 assert.ok(retry.players.slice(1).every(p=>p.submitted));
 assert.deepEqual(room.counts(),[2,2]);
 const plain=await scheduledRoom();
 for(const p of plain.record.state.players){delete p.bot;delete p.botId}
 delete plain.record.state.botSerial;
 await plain.send('start','round-hand-ai-events-v5');
 assert.equal(plain.tasks.length,0);
});
