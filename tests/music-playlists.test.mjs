import test from 'node:test';
import assert from 'node:assert/strict';

test('background music starts with the theme and shuffles the unified playlist without immediate repeats',async t=>{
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
 assert.equal(actual(),'resignation-king.mp3');
 assert.equal(titles.at(-1).title,'퇴사킹');
 assert.equal(titles.at(-1).canSkip,true);
 assert.equal(begun.at(-1).loop,false);
 const visited=new Set([actual()]);
 for(const [random,file,title] of [
  [0,'lobby-jazz.mp3','Checking the Time'],
  [.15,'lobby-alt.mp3','One More Glance at the Clock'],
  [.3,'match.mp3','Cheeky Four-Note Hook'],
  [.4,'confidential-file.mp3','The Confidential File'],
  [.55,'confidential-file-alt.mp3','The Sealed Dossier'],
  [.65,'pretending-not-to-know.mp3','모르는 척'],
  [.8,'see-you-tomorrow-maybe.mp3','내일 봐요 아마도'],
  [.99,'final-for-real.mp3','최중, 진짜 최종']
 ]){
  t.mock.method(Math,'random',()=>random);
  audio.nextMusic();await settle();
  assert.equal(actual(),file);
  assert.equal(titles.at(-1).title,title);
  assert.ok(!visited.has(actual()));visited.add(actual());
 }
 begun[0].onended();await settle();
 assert.equal(actual(),'final-for-real.mp3');
 t.mock.method(Math,'random',()=>0);
 begun.at(-1).onended();await settle();
 assert.equal(actual(),'resignation-king.mp3');
 audio.setMusicVolume(0);
 assert.equal(titles.at(-1).muted,true);
 const count=begun.length;
 begun.at(-1).onended();await settle();
 assert.equal(begun.length,count);
 audio.setMusicVolume(36);await settle();
 assert.notEqual(actual(),'resignation-king.mp3');
 const previous=begun.at(-1);
 let finish;
 delayed.set('final-for-real.mp3',new Promise(resolve=>{finish=resolve}));
 const slow=audio.selectMusic('final-for-real.mp3');
 await settle();
 assert.equal(previous.stopped,true);
 assert.equal(await audio.selectMusic('pretending-not-to-know.mp3'),true);
 const selected=begun.at(-1);
 finish();assert.equal(await slow,false);
 assert.equal(begun.at(-1),selected);
 assert.equal(titles.at(-1).currentFile,'pretending-not-to-know.mp3');
 selected.onended();await settle();
 assert.notEqual(actual(),'pretending-not-to-know.mp3');
 assert.ok(fetched.some(([file,search])=>file==='office-effects.wav'&&!search));
 assert.ok(fetched.filter(([file])=>file.endsWith('.mp3')).every(([,search])=>search==='?v=office-bgm3'));
});
