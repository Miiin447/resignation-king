import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const source=file=>readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
const app=source('app.js');
const section=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end));
const moment=()=>new Promise(resolve=>setImmediate(resolve));
const noop=()=>{};
const roomKey='room';
const storage=values=>({
 getItem:key=>values.get(key)??null,
 setItem:(key,value)=>values.set(key,value),
 removeItem:key=>values.delete(key)
});
const snapshot=(code,version=1)=>({code,version,serverNow:version,phase:'play',round:1,players:[],spectating:true,history:[]});

function browser(shared,invite,tab=new Map()){
 const sent=[],navigations=[],arrivalSources=[];
 const context={
  url:'https://test.invalid',invite,roomKey,ready:Promise.resolve(),previewOnly:false,localStorage:storage(shared),sessionStorage:storage(tab),
  s:null,roomPeers:undefined,peerTag:undefined,synchronizedAt:0,skipRoomMotion:false,roomExitVersion:0,trickRevealUntil:0,readyCuePending:false,heartbeat:null,client:null,
  restoreLobbyView:()=>navigations.push('/resignation-king/'),roomInAnotherTab:false,idleDisconnected:false,updatePresence:undefined,peerRefreshTimer:undefined,clearTimeout,
  location:{pathname:'/resignation-king/',replace:path=>navigations.push(path)},
  document:{hidden:false},performance:{now:()=>1},entrance:{hidden:false},roomPlayerCount:()=>1,
  setMusicScene:noop,soundForUpdate:noop,receiveTurnCall:noop,announceLobbyReady:noop,soundEnabled:()=>false,
  tableStamps:{clear:noop},avatarStamps:{clear:noop},rankingStamps:{clear:noop},cancelStampMotion:noop,
  clearZeroBidCue:noop,zeroBidBreak:()=>null,publishPresence:noop,updateRoomGuide:noop,renderChat:noop,cardArrivals:previous=>{arrivalSources.push(previous);return {live:[]}},render:noop,
  updateCountdown:noop,updateSettlementProgress:noop,updateBidRevisionProgress:noop,startHeartbeat:noop,
  run:fn=>fn(),request:async ({type,code})=>{sent.push([type,code]);return snapshot(code,9)}
 };
 const game=runInNewContext(section('const roomPollMs=','let skipRoomMotion=')+section('function accept(','function pollRoom()')+
  section('function returnToEntrance(','function restoreLobbyView(')+'\n({accept,returnToEntrance})',context);
 const restore=()=>runInNewContext(section('const sharedRoom=','startPresence(restored);')+'\nrestored',context);
 return {...game,context,restore,sent,navigations,tab,arrivalSources};
}

test('an invited spectator reloads the right room while another tab receives heartbeats',async()=>{
 const shared=new Map(),a=browser(shared,'AAA234'),b=browser(shared,'BBB234');
 a.accept(snapshot('AAA234'));b.accept(snapshot('BBB234'));a.accept(snapshot('AAA234',2));
 assert.equal(shared.get(roomKey),'BBB234');
 const afterUpdate=browser(shared,'BBB234',b.tab);
 await afterUpdate.restore();
 assert.deepEqual(afterUpdate.sent,[['pulse','BBB234']]);
 assert.equal(afterUpdate.context.s.spectating,true);
 const withoutInvite=browser(shared,null,a.tab);
 await withoutInvite.restore();
 assert.deepEqual(withoutInvite.sent,[['pulse','AAA234']]);
});

test('leaving one tab does not restore an unrelated room and a fresh tab has legacy fallback',async()=>{
 const shared=new Map(),a=browser(shared,null),b=browser(shared,null);
 a.accept(snapshot('AAA234'));b.accept(snapshot('BBB234'));
 a.returnToEntrance();
 assert.deepEqual(a.navigations,['/resignation-king/']);
 assert.equal(shared.get(roomKey),'BBB234');
 const left=browser(shared,null,a.tab);
 await left.restore();
 assert.deepEqual(left.sent,[]);
 const fresh=browser(shared,null);
 await fresh.restore();
 assert.deepEqual(fresh.sent,[['pulse','BBB234']]);
});

test('an older snapshot of the same room version cannot hide a newer disconnect countdown',()=>{
 const tab=browser(new Map(),null);
 tab.accept({...snapshot('AAA234'),serverNow:200,waiting:[{seat:1,until:900}]});
 tab.accept({...snapshot('AAA234'),serverNow:100,waiting:[]});
 assert.equal(tab.context.s.serverNow,200);
 assert.deepEqual(tab.context.s.waiting,[{seat:1,until:900}]);
});

test('a new card still animates during the realtime polling window, with stale and reconnect snapshots remaining quiet',()=>{
 const tab=browser(new Map(),null);
 tab.accept(snapshot('AAA234'));
 assert.equal(tab.arrivalSources.at(-1),null);
 tab.context.performance.now=()=>19_001;
 tab.accept({...snapshot('AAA234',2),table:[{seat:0,card:10}]});
 assert.ok(tab.arrivalSources.at(-1));
 tab.context.performance.now=()=>50_001;
 tab.accept({...snapshot('AAA234',3),table:[{seat:0,card:10},{seat:1,card:11}]});
 assert.equal(tab.arrivalSources.at(-1),null);
 tab.context.skipRoomMotion=true;
 tab.context.performance.now=()=>50_100;
 tab.accept({...snapshot('AAA234',4),table:[{seat:2,card:12}]});
 assert.equal(tab.arrivalSources.at(-1),null);
});

function worker(fetch){
 const posted=[],timers=[];
 const ctx={onmessage:null,fetch,AbortSignal,postMessage:value=>posted.push(value),setInterval:(_,ms)=>timers.push(ms),clearInterval:noop};
 runInNewContext(source('heartbeat.js'),ctx);
 return {posted,timers,send:data=>ctx.onmessage({data})};
}
const config=code=>({code,endpoint:'https://test.invalid',spectating:true});

test('explicit foreground pulses retry after an in-flight failure and coalesce',async()=>{
 const deferred=[];
 const heartbeat=worker(()=>new Promise((resolve,reject)=>deferred.push({resolve,reject})));
 heartbeat.send(config('AAA234'));
 heartbeat.send('pulse');
 heartbeat.send('pulse');
 assert.equal(deferred.length,1);
 deferred[0].reject(Error('temporary offline'));
 await moment();
 assert.equal(deferred.length,2);
 deferred[1].resolve({ok:true,json:async()=>snapshot('AAA234')});
 await moment();
 assert.equal(heartbeat.posted.length,1);
 assert.equal(deferred.length,2);
 assert.deepEqual(heartbeat.timers,[30_000]);
});

test('a worker switches rooms even when the previous snapshot body is still loading',async()=>{
 const seen=[];
 let finishOld;
 const heartbeat=worker(async (_url,options)=>{
  const {code}=JSON.parse(options.body);
  seen.push(code);
  return {ok:true,json:()=>code==='AAA234'?new Promise(resolve=>{finishOld=resolve}):Promise.resolve(snapshot(code))};
 });
 heartbeat.send(config('AAA234'));
 await moment();
 heartbeat.send(config('BBB234'));
 finishOld(snapshot('AAA234'));
 await moment();
 assert.deepEqual(seen,['AAA234','BBB234']);
 assert.deepEqual(heartbeat.posted.map(p=>p.code),['BBB234']);
});

test('a delayed room read cannot repaint the lobby or a newly opened session of the same room',async()=>{
 for(const current of [null,snapshot('AAA234',2)]){
  let resolveRead;
  const accepted=[];
  const context={
   s:snapshot('AAA234'),polling:false,roomExitVersion:0,document:{hidden:false},roomUpdatePending:false,
   request:()=>new Promise(resolve=>{resolveRead=resolve}),accept:next=>accepted.push(next)
  };
  const refresh=runInNewContext(section('async function refresh(','const notificationButton=')+'\nrefresh',context);
  const pending=refresh();
  context.s=current;
  context.roomExitVersion++;
  resolveRead(snapshot('AAA234',3));
  await pending;
  assert.deepEqual(accepted,[]);
  assert.equal(context.polling,false);
 }
});
test('hidden room signals refresh only with active effects and ignore duplicate versions',async()=>{
 const reads=[];
 const ctx={document:{hidden:true},s:{version:1,code:'ROOM'},polling:false,roomPeers:null,roomExitVersion:0,
  roomUpdatePending:false,canHearEffects:()=>false,measureSkippedRead:noop,
  request:async msg=>{reads.push(msg.type);return {version:2}},
  accept:next=>{ctx.s.version=next.version},$:()=>({dataset:{}})};
 const functions=section('function queueRoomRefresh(','async function applyPeerSnapshot(')+section('async function refresh(forceRead','const notificationButton=');
 const update=runInNewContext(functions+'\nroomChanged',ctx);
 update({payload:{version:2}});
 assert.deepEqual(reads,[]);
 ctx.canHearEffects=()=>true;
 update({payload:{version:2}});
 await moment();
 update({payload:{version:2}});
 assert.deepEqual(reads,['read']);
});
