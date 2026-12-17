import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const source=file=>readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
const app=source('app.js'),sound=source('sound.js');
const slice=(src,start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
function fixture(phase){
 let now=0,due=0,visible=[];
 const starts=[];
 const context={state:'running',get currentTime(){return now/1000},
  createGain:()=>({gain:{}}),createBufferSource:()=>({
   playbackRate:{value:1},connect(){return this},start(at=context.currentTime,offset,duration=.3){
    starts.push({offset,start:at*1000,end:1000*(at+duration/this.playbackRate.value)});
   }
  })};
 const s={phase,round:3,code:'TEST',chat:[],history:[]};
 const ctx={s,context,performance:{now:()=>now},document:{hidden:false},$:()=>({}),chatCursors:new Map(),
  soundEnabled:()=>true,soundVolume:()=>100,enabled:true,volume:100,effectsBuffer:{},stampContactBuffer:{duration:.3},
  master:{},prepareAudio:async()=>true,ensureEffects:async()=>true,
  setTimeout:(fn,ms)=>{due=now+ms},clearTimeout:()=>{},appendMessages:(_,msgs)=>{visible=msgs.map(m=>m.id)}};
 vm.runInNewContext((slice(sound,'const sampleRanges','export const musicVolume')+'\n'+
  slice(sound,'let effectsUntil','export function roomPlayerCount')+slice(app,'const botChatQueue','function renderChat')).replaceAll('export ',''),ctx);
 ctx.presentRoomChat([],1,false,false,s);
 s.chat=[{id:1,bot:true}];ctx.presentRoomChat(s.chat,2,false,true,s);
 s.chat.push({id:2});ctx.presentRoomChat(s.chat,3,true,true,s);
 assert.deepEqual([...visible],[2]);
 return {ctx,starts,late:(ms)=>{now=due-ms},release(){
  for(let i=0;i<5&&visible.length<2;i++){now=due;ctx.releaseBotChat()}
  assert.deepEqual([...visible],[1,2]);
  return starts.at(-1).start-Math.max(...starts.slice(0,-1).map(x=>x.end));
 }};
}
for(const cue of ['stamp','handoff','round-end','knock'])test('late '+cue+' leaves breathing room before AI chat; human chat immediate',async()=>{
 const f=fixture(cue==='knock'?'play':'score');
 f.late(90);
 if(cue==='knock')await f.ctx.playTurnCall(()=>true);
 else if(cue==='stamp')f.ctx.playStampContact();
 else f.ctx.playSound(cue);
 const gap=f.release();
 assert.ok(gap>=(cue==='knock'?250:800),'gap '+Math.round(gap)+' ms');
});

test('a delayed bot notification plays once in a hidden tab and survives a return refresh',()=>{
 const f=fixture('play');
 f.ctx.document.hidden=true;
 f.ctx.presentRoomChat(f.ctx.s.chat,3,false,false,f.ctx.s);
 f.release();
 assert.equal(f.starts.length,1);
 f.ctx.document.hidden=false;
 f.ctx.presentRoomChat(f.ctx.s.chat,3,false,false,f.ctx.s);
 f.ctx.releaseBotChat();
 assert.equal(f.starts.length,1);
});
test('a timer delayed by browser sleep does not replay stale bot chat',()=>{
 const f=fixture('play');
 f.late(-6000);
 f.ctx.releaseBotChat();
 assert.equal(f.starts.length,0);
});
