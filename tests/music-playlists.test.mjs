import test from 'node:test';
import assert from 'node:assert/strict';

test('background music shuffles by scene, skips on request, advances on end and cancels stale loads',async t=>{
 const begun=[], fetched=[], titles=[], delayed=new Map();
 const node=()=>({connect(destination){return destination},disconnect(){}});
 const param=()=>({setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},cancelAndHoldAtTime(){}});
 class AudioContext {
  state='running';
  currentTime=0;
  destination={};
  createDynamicsCompressor(){return {...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}}
  createWaveShaper(){return node()}
  createGain(){return {...node(),gain:param()}}
  createBufferSource(){
   return {...node(),loop:false,start(){begun.push(this)},stop(){this.stopped=true}};
  }
  async decodeAudioData(buffer){return buffer}
 }
 t.mock.method(Math,'random',()=>0);
 t.mock.method(globalThis,'fetch',async url=>{
  const file=url.pathname.split('/').at(-1);
  fetched.push([file,url.search]);
  if(delayed.has(file))await delayed.get(file);
  return {ok:true,arrayBuffer:async()=>file};
 });
 const descriptors={
  window:Object.getOwnPropertyDescriptor(globalThis,'window'),
  document:Object.getOwnPropertyDescriptor(globalThis,'document'),
  localStorage:Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 };
 for(const [key,value] of Object.entries({
  window:{AudioContext},document:{addEventListener(){}},
  localStorage:{getItem:()=>null,setItem(){}}
 }))Object.defineProperty(globalThis,key,{value,configurable:true});
 t.after(()=>{
  for(const [key,descriptor] of Object.entries(descriptors)){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else delete globalThis[key];
  }
 });
 const audio=await import('../docs/sound.js');
 const settle=()=>new Promise(setImmediate);
 const actual=()=>begun.at(-1)?.buffer;
 audio.onMusicChange(info=>titles.push(info));
 await audio.unlockSound();await settle();
 assert.equal(actual(),'lobby-jazz.mp3');
 assert.equal(titles.at(-1).title,'Checking the Time');
 assert.equal(titles.at(-1).canSkip,true);
 assert.equal(begun.at(-1).loop,false);
 audio.nextMusic();
 audio.nextMusic();
 await settle();
 assert.equal(actual(),'lobby-alt.mp3');
 assert.equal(begun.length,2);
 begun[0].onended();
 await settle();
 assert.equal(begun.length,2);
 begun.at(-1).onended();
 await settle();
 assert.equal(actual(),'lobby-jazz.mp3');
 audio.setMusicScene('match');
 await settle();
 assert.equal(actual(),'match.mp3');
 audio.nextMusic();await settle();
 assert.equal(actual(),'confidential-file.mp3');
 assert.equal(titles.at(-1).title,'The Confidential File');
 t.mock.method(Math,'random',()=>.3);
 begun.at(-1).onended();await settle();
 assert.equal(actual(),'confidential-file-alt.mp3');
 assert.equal(titles.at(-1).title,'The Sealed Dossier');
 audio.setMusicVolume(0);
 assert.equal(titles.at(-1).muted,true);
 const count=begun.length;
 begun.at(-1).onended();await settle();
 assert.equal(begun.length,count);
 audio.setMusicVolume(36);await settle();
 assert.notEqual(actual(),'confidential-file-alt.mp3');
 let resume;
 const hold=new Promise(ok=>{resume=ok});
 delayed.set('lobby-alt.mp3',hold);
 audio.setMusicScene('lobby');
 audio.setMusicScene('end');
 resume();await settle();
 assert.equal(titles.at(-1).title,undefined);
 assert.equal(titles.at(-1).canSkip,false);
 assert.equal(begun.at(-1).stopped,true);
 t.mock.method(Math,'random',()=>.99);
 audio.setMusicScene('lobby');await settle();
 assert.equal(actual(),'resignation-king.mp3');
 assert.equal(titles.at(-1).title,'퇴사킹');
 audio.setMusicScene('match');await settle();
 assert.equal(actual(),'see-you-tomorrow-maybe.mp3');
 assert.equal(titles.at(-1).title,'내일 봐요 아마도');
 audio.nextMusic();await settle();
 assert.equal(actual(),'pretending-not-to-know.mp3');
 assert.equal(titles.at(-1).title,'모르는 척');
 assert.ok(fetched.some(([file,search])=>file==='office-effects.wav'&&!search));
 assert.ok(fetched.filter(([file])=>file.endsWith('.mp3')).every(([,search])=>search==='?v=office-bgm3'));
});
