import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import {dispatch,sweep} from '../supabase/functions/game/service.mjs';

const app=readFileSync(new URL('../docs/app.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../docs/lobby.css',import.meta.url),'utf8');
const section=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end));

function fixture(){
 let now=1_000_000;
 const records=new Map();
 const store={
  async create(code,state){
   if(records.has(code))return false;
   records.set(code,{version:1,state:structuredClone(state)});
   return true;
  },
  async get(code){return structuredClone(records.get(code))},
  async list(){return [...records.keys()].map(code=>({code}))},
  async save(code,version,state){
   if(records.get(code)?.version!==version)return false;
   records.set(code,{version:version+1,state:structuredClone(state)});
   return true;
  }
 };
 const send=(uid,type,payload={})=>dispatch(store,uid,{type,...payload},()=>now);
 async function lobby(){
  const room=await send('host','create',{name:'방장',mode:'short'});
  for(const name of ['P1','P2'])await send(name,'join',{code:room.code,name});
  return room.code;
 }
 const tick=ms=>{now+=ms};
 return {records,send,lobby,tick,sweep:()=>sweep(store,()=>now)};
}

test('room creation survives a dropped response, browser reload and parallel retries',async()=>{
 const game=fixture();
 const storage=new Map();
 let requests=0, message, received, lost, attempts=[];
 function browser(){
  return runInNewContext(section('async function run(fn)','async function setup()')+
   section('async function enter(type,code)','const ready=setup()')+'\n()=>run(()=>enter("create"))',{
   busy:false,s:null,idleDisconnected:false,confirmedNickname:()=>'방장',sharedAlias:'',error:text=>{message=text},playSound(){},crypto:{randomUUID},
   $:()=>({value:'방장'}),ready:Promise.resolve(),key:'test',chosenAvatar:null,
   document:{querySelector:()=>({value:'short'})},localStorage:{setItem(){}},
   sessionStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},
   listRooms:async()=>{},notifyRoomCreated(){},accept:result=>{received=result},
   request:async ({type,...payload})=>{
    attempts.push(payload.createRequestId);
    const response=await game.send('host',type,payload);
    if(++requests===1){lost=response;throw Error('response lost')}
    return response;
   }
  });
 }
 const first=browser();
 await Promise.all([first(),first()]);
 assert.equal(requests,1);
 assert.equal(message,'response lost');
 await browser()();
 assert.equal(received.code,lost.code);
 assert.equal(game.records.size,1);
 assert.equal(storage.size,0);
 const payload={name:'방장',mode:'short',createRequestId:attempts[0]};
 assert.deepEqual((await Promise.all(Array.from({length:6},()=>game.send('host','create',payload)))).map(r=>r.code),Array(6).fill(lost.code));
 assert.notEqual((await game.send('other','create',payload)).code,lost.code);
 const old=await game.send('host','create',{name:'이전 클라이언트'});
 assert.notEqual(old.code,lost.code);
 game.tick(90_000);
 assert.deepEqual(await game.send('host','create',payload),{createExpired:true});
 assert.equal(game.records.size,3);
});

test('lobby-to-match leave race updates the screen before asking for forfeiture',async()=>{
 for(const consent of [false,true]){
  const game=fixture(),code=await game.lobby();
  const stale=await game.send('P1','read',{code});
  game.records.get(code).state.remaining=[23];
  await game.send('host','start',{code,phase:'lobby',round:0,trick:0,value:'round-hand-ai-events-v4'});
  const prompts=[];
  const context={
   s:stale,roomExitVersion:0,
   window:{confirm(){prompts.push(context.s.phase);return consent}},
   request:({type,...payload})=>game.send('P1',type,payload),
   accept(next){context.s=next},
   returnToEntrance(){context.s=null},
   playSound(){return false},
   url:''
  };
  const leave=runInNewContext(section('async function leaveRoom()','window.addEventListener(\'storage\',e=>')+'\nleaveRoom',context);
  await leave();
  assert.deepEqual(prompts,['bid']);
  assert.equal(Boolean(game.records.get(code).state.players[1].left),consent);
  assert.equal(context.s?.phase,consent?undefined:'bid');
 }
});

test('spectators renew independently and only modern observers who stop pulsing expire',async()=>{
 const game=fixture(),code=await game.lobby();
 game.records.get(code).state.remaining=[23];
 await game.send('host','start',{code,phase:'lobby',round:0,trick:0,value:'round-hand-ai-events-v4'});
 const active=['host','P1','P2'];
 for(const [name,presenceV2] of [['vanished',true],['present',true],['legacy',undefined]]){
  await game.send(name,'spectate',{code,name,presenceV2});
 }
 // Older rooms can already have a retired observer with a fixed first place.
 const raw=game.records.get(code).state;
 raw.players.push({uid:'retired',seat:3,name:'퇴사자',out:true,stress:3,hand:[]});
 raw.rankGroups=[[3]];
 for(let i=0;i<2;i++){
  game.tick(30_000);
  for(const player of active)await game.send(player,'pulse',{code,presenceV2:true});
  await game.send('present','pulse',{code,presenceV2:true});
 }
 game.tick(29_999);
 assert.deepEqual((await game.send('host','read',{code})).spectators,['vanished','present','legacy']);
 game.tick(1);
 await game.sweep();
 const after=await game.send('host','read',{code});
 assert.deepEqual(after.spectators,['present','legacy']);
 assert.deepEqual(after.rankGroups,[[3]]);
 assert.equal(after.players[3].out,true);
 assert.equal(after.players.filter(p=>p.left).length,0);
 assert.equal((await game.send('vanished','pulse',{code,presenceV2:true})).roomAccessExpired,true);
 await game.send('vanished','spectate',{code,name:'복귀',presenceV2:true});
 assert.deepEqual((await game.send('host','read',{code})).spectators,['present','legacy','복귀']);
 assert.deepEqual(await game.send('present','leave',{code}),{left:true});
});

test('a held lead is named separately when an off-suit card wins',()=>{
 const explain=runInNewContext(section('function trickReason(','function trickHint(')+'\ntrickReason',{
  label:c=>({4:'AI 5',14:'수작업 2',26:'간식 1'}[c]),face:String,
  symbols:['AI','수작업','간식','회의'],KWON_BLESSING_CARD:65,lowWins:()=>false,trumpSuit:()=>-1
 });
 assert.equal(explain({winner:2,table:[{seat:0,card:4},{seat:1,card:62,holds:0},{seat:2,card:14},{seat:3,card:26}]},23,1,1),
  'AI 5에 보류 도장이 찍혔어요. 선도 수트는 AI예요. 보류 후 남은 카드 중 수작업 2 카드가 이겼어요.');
});

test('compact lobby and guide provide scroll containers for oversized content',()=>{
 assert.match(css,/#lobby-guide-page\s*\{[^}]*overflow-y:auto/);
 assert.match(css,/@media\(max-width:760px\), \(max-height:480px\)\s*\{\s*#entrance #rooms\s*\{[^}]*min-height:44px;[^}]*overflow-y:auto/);
 assert.match(readFileSync(new URL('../docs/index.html',import.meta.url),'utf8'),/id="lobby-guide-page" tabindex="0"/);
});

test('the card catalog opens with bundled rule text during a failed request',async()=>{
 let shown=0;
 const opener={},dialog={showModal(){this.open=true}};
 runInNewContext(section("$('open-collection').onclick=async()=>{",'const idleStorageKey='),{
  $:id=>id==='collection'?dialog:opener,
  usesPressure:()=>true,showingRace:()=>true,raceEventText:new Map(),previewOnly:false,
  ready:Promise.resolve(),request:async()=>{throw Error('offline')},showCatalogGroup(){shown++}
 });
 const opening=opener.onclick();
 assert.equal(dialog.open,true);
 await opening;
 assert.equal(shown,1);
});

test('mobile lobby chat restores all cached messages in the scrollable drawer',()=>{
 const log={id:'lobby-chat-log',children:[],scrollHeight:200,clientHeight:90,scrollTop:0,replaceChildren(...children){this.children=children}};
 const context={
  chatCursors:new Map(),entrance:{hidden:false},mobileChat:{open:false},
  lobbyChatPager:{update(rows){log.children=rows.slice(0,1)}},$:()=>log,
  el:(tag,text)=>({tag,text,dataset:{},append(){}}),playSound(){}
 };
 const functions=runInNewContext(section('function renderCachedLobbyChat()','let readingLobbyChat')+
  '\n({appendMessages,renderCachedLobbyChat})',context);
 const messages=Array.from({length:4},(_,i)=>({id:i+1,name:'직원',text:'예시'}));
 functions.appendMessages(log,messages,4);
 assert.equal(log.children.length,1);
 context.mobileChat.open=true;
 functions.renderCachedLobbyChat();
 assert.equal(log.children.length,4);
 assert.equal(log.children[0].dataset.entry,'1');
 context.mobileChat.open=false;
 functions.renderCachedLobbyChat();
 assert.equal(log.children.length,1);
 assert.equal(log.children[0].dataset.entry,'4');
});

test('a different browser can recover only one disconnected exact-name seat during grace',async()=>{
 const g=fixture(),code=await g.lobby();
 const stored=g.records.get(code).state;
 stored.phase='play';stored.round=2;stored.trick=1;stored.turn=0;stored.order=[0,1,2];
 stored.event=23;stored.players[0].hand=[5,6];stored.players[0].bid=1;
 const recover=(uid,name='방장')=>g.send(uid,'recover',{code,name,presenceV2:true});
 await assert.rejects(g.send('active','join',{code,name:'방장'}),/이어하기/);
 await assert.rejects(recover('different','방 장'),/같은 별명의 자리가 없어요/);
 stored.players[1].name='방장';
 await assert.rejects(recover('ambiguous'),/여러 자리/);
 stored.players[1].name='P1';
 const results=await Promise.allSettled([recover('new',' 방장 '),recover('racing')]);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
 const transferred=results.find(r=>r.status==='fulfilled').value;
 assert.equal(transferred.me,0);assert.deepEqual(transferred.hand,[5,6]);assert.equal(transferred.myBid,1);
 assert.equal(transferred.trick,1);assert.equal(transferred.event.id,23);
 assert.equal((await g.send('host','pulse',{code,presenceV2:true})).roomAccessExpired,true);
 await assert.rejects(g.send('host','play',{code,phase:'play',round:2,trick:1,value:5}));
 g.tick(90000);
 await assert.rejects(recover('late'));
});

test('waiting room does not create duplicate seats and preserves configured game limits',async()=>{
 for(const mode of ['short','standard']){
  const g=fixture();
  const {code}=await g.send('original','create',{name:'동일',mode});
  const join=()=>g.send('new','join',{code,name:' 동일 '});
  await assert.rejects(join(),/이어하기/);
  const state=await g.send('new','recover',{code,name:' 동일 '});
  assert.equal(state.players.length,1);assert.equal(state.me,0);
  assert.equal(state.maxRounds,mode==='short'?4:7);
  assert.equal(state.stressLimit,state.maxRounds);
 }
});

test('call notification migration preserves legacy opt-outs and new settings',()=>{
 const initialize=runInNewContext(section('function initializeCallNotifications','initializeCallNotifications(localStorage')+'\ninitializeCallNotifications');
 for(const [saved,permission,expected] of [[null,'granted','off'],[null,'default','on'],[null,'denied','on'],[null,undefined,'on'],['on','granted','on'],['off','granted','off'],['off','default','off']]){
  let value=saved;
  const storage={getItem:()=>value,setItem:(_,next)=>{value=next}};
  initialize(storage,'calls',permission);
  assert.equal(value,expected);
  initialize(storage,'calls','granted');
  assert.equal(value,expected);
 }
});

test('lobby idle expires at 180 seconds, promotes host and ignores automatic heartbeats',async()=>{
 const g=fixture();
 const {code}=await g.send('host','create',{name:'방장',mode:'short',lobbyIdleV1:true});
 await g.send('guest','join',{code,name:'참가자',lobbyIdleV1:true});
 g.tick(179000);
 const before=await g.send('host','pulse',{code,lobbyIdleAge:179000,presenceV2:true});
 assert.equal(before.me,0);
 await g.send('guest','pulse',{code,lobbyIdleAge:0,presenceV2:true});
 g.tick(1000);
 const expired=await g.send('host','pulse',{code,lobbyIdleAge:180000,presenceV2:true});
 assert.equal(expired.lobbyIdleExpired,true);
 const promoted=await g.send('guest','read',{code});
 assert.equal(promoted.me,0);assert.equal(promoted.players.length,1);
});

test('another heartbeat can expire the lobby host before a fresh reload',async()=>{
 const g=fixture();
 const {code}=await g.send('host','create',{name:'방장',mode:'short',lobbyIdleV1:true});
 g.tick(5000);
 await g.send('guest','join',{code,name:'참가자',lobbyIdleV1:true});
 g.tick(175001);
 const promoted=await g.send('guest','pulse',{code,lobbyIdleAge:0,presenceV2:true});
 assert.equal(promoted.me,0);
 for(const type of ['read','pulse']){
  const result=await g.send('host',type,{code,lobbyIdleAge:0,presenceV2:true});
  assert.equal(result.timedOut,true);
  assert.equal(result.lobbyIdleExpired,true);
 }
 const rejoined=await g.send('host','join',{code,name:'방장',lobbyIdleV1:true});
 assert.equal(rejoined.me,1);
});

test('a start that wins the race against idle leave preserves in-game membership',async()=>{
 const g=fixture();
 const {code}=await g.send('host','create',{name:'방장',mode:'short',lobbyIdleV1:true});
 for(const id of ['guest','other'])await g.send(id,'join',{code,name:id,lobbyIdleV1:true});
 g.tick(179000);
 const started=await g.send('host','start',{code,round:0,trick:0,phase:'lobby',value:'round-hand-ai-events-v4'});
 assert.equal(started.round,1);
 g.tick(1000);
 await assert.rejects(g.send('guest','leave',{code,round:0,trick:0,phase:'lobby'}),/이미 진행/);
 const fresh=await g.send('guest','pulse',{code,lobbyIdleAge:180000,presenceV2:true});
 assert.equal(fresh.players.length,3);assert.equal(fresh.players[1].left,false);
 assert.equal(g.records.get(code).state.lobbyActivity,undefined);
});
