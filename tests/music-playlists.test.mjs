import test from 'node:test';
import assert from 'node:assert/strict';

test('background music starts shuffled and filters the automatic playlist without immediate repeats',async t=>{
 const begun=[], fetched=[], titles=[], delayed=new Map();
 let context;
 const settings=new Map();
 const node=()=>({connect(destination){return destination},disconnect(){}});
 const param=()=>({setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},cancelAndHoldAtTime(){}});
 class AudioContext {
  constructor(){context=this}
  state='running';
  currentTime=0;
  destination={};
  createDynamicsCompressor(){return {...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}}
  createWaveShaper(){return node()}
  createGain(){return {...node(),gain:param()}}
  createBufferSource(){
   return {...node(),loop:false,start(at,offset){this.offset=offset;begun.push(this)},stop(){this.stopped=true}};
  }
  async decodeAudioData(file){return {file,duration:180}}
 }
 t.mock.method(Math,'random',()=>.17);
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
  localStorage:{getItem:key=>settings.get(key)??null,setItem:(key,value)=>settings.set(key,value)}
 }))Object.defineProperty(globalThis,key,{value,configurable:true});
 t.after(()=>{
  for(const [key,descriptor] of Object.entries(descriptors)){
   if(descriptor)Object.defineProperty(globalThis,key,descriptor);
   else delete globalThis[key];
  }
 });
 const audio=await import('../docs/sound.js');
 const settle=()=>new Promise(setImmediate);
 const actual=()=>begun.at(-1)?.buffer.file;
 audio.onMusicChange(info=>titles.push(info));
 await audio.unlockSound();await settle();
 assert.equal(actual(),'innovative-afternoon.mp3');
 assert.equal(audio.prefersInstrumentals(),false);
 assert.equal(titles.at(-1).canSkip,true);
 assert.equal(begun.at(-1).loop,false);
 const visited=new Set([actual()]);
 for(const [file,title] of [
  ['work-my-pay.mp3','월급만큼만 일하겠습니다'],
  ['not-my-job.mp3','그건 제 업무가 아닌데요'],
  ['leave-first.mp3','먼저 퇴사할게'],
  ['flying-resignation.mp3','사직서를 날릴래'],
  ['funky-funky-office.mp3','Funky Funky Office'],
  ['lobby-jazz.mp3','Checking the Time'],
  ['lobby-alt.mp3','One More Glance at the Clock'],
  ['match.mp3','Cheeky Four-Note Hook'],
  ['confidential-file.mp3','The Confidential File'],
  ['confidential-file-alt.mp3','The Sealed Dossier'],
  ['pretending-not-to-know.mp3','모르는 척'],
  ['see-you-tomorrow-maybe.mp3','내일 봐요 아마도'],
  ['final-for-real.mp3','최종, 진짜 최종']
 ]){
  assert.equal(await audio.selectMusic(file),true);
  assert.equal(actual(),file);
  assert.equal(titles.at(-1).title,title);
  assert.ok(!visited.has(actual()));visited.add(actual());
 }
 begun[0].onended();await settle();
 assert.equal(actual(),'final-for-real.mp3');
 t.mock.method(Math,'random',()=>.8);
 begun.at(-1).onended();await settle();
 assert.ok(!['see-you-tomorrow-maybe.mp3','final-for-real.mp3'].includes(actual()));
 const beforeMute=actual();
 audio.setMusicVolume(0);
 assert.equal(titles.at(-1).muted,true);
 const count=begun.length;
 begun.at(-1).onended();await settle();
 assert.equal(begun.length,count);
 audio.setMusicVolume(36);await settle();
 assert.notEqual(actual(),beforeMute);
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
 context.currentTime=12;
 const beforePause=begun.at(-1), pauseCount=begun.length;
 await audio.toggleMusicPause();
 assert.equal(beforePause.stopped,true);
 assert.equal(titles.at(-1).paused,true);
 await audio.unlockSound();await settle();
 assert.equal(begun.length,pauseCount);
 await audio.toggleMusicPause();await settle();
 assert.equal(titles.at(-1).paused,false);
 assert.equal(begun.at(-1).buffer,beforePause.buffer);
 assert.equal(begun.at(-1).offset,12);
 const byWeight=new Map(audio.musicTracks.map(t=>[t.file,t.shuffleWeight??1]));
 assert.deepEqual([...byWeight].filter(([,weight])=>weight!==1),[["ordinary-lunch.mp3",1.7],["flying-resignation.mp3",1.7],["funky-funky-office.mp3",0.65],["we-worked-hard.mp3",1.7],["evening-freedom.mp3",1.7],["uneventful-day.mp3",1.7],["my-midnight.mp3",1.7],["rain-on-glass.mp3",1.7],["last-train-blue-hour.mp3",1.7],["sea-after-dark.mp3",1.7],["slow-steps.mp3",1.7]]);
 assert.equal(byWeight.get('one-more-lap.mp3'),1);
 assert.equal(byWeight.get('dont-turn-it-off.mp3'),1);
 const instrumentalFiles=audio.musicTracks.filter(t=>t.instrumental).map(t=>t.file);
 assert.equal(instrumentalFiles.length,5);
 audio.setInstrumentalPreference(true);await settle();
 assert.ok(instrumentalFiles.includes(actual()));
 assert.equal(settings.get('resignation-king-instrumental-only'),'on');
 const firstInstrumental=actual();
 audio.nextMusic();await settle();
 assert.ok(instrumentalFiles.includes(actual()));
 assert.notEqual(actual(),firstInstrumental);
 audio.setInstrumentalPreference(false);await settle();
 assert.ok(!instrumentalFiles.includes(actual()));
 assert.equal(settings.get('resignation-king-instrumental-only'),'off');
 for(const track of audio.musicTracks)audio.setMusicExcluded(track.file,true);
 assert.equal(titles.at(-1).canSkip,false);
 begun.at(-1).onended();await settle();
 assert.equal(titles.at(-1).autoUnavailable,true);
 const alone=begun.length;
 await audio.unlockSound();await settle();assert.equal(begun.length,alone);
 assert.equal(await audio.selectMusic('innovative-afternoon.mp3'),true);
 assert.equal(actual(),'innovative-afternoon.mp3');
 assert.equal(await audio.selectMusic('ordinary-lunch.mp3'),true);
 assert.equal(actual(),'ordinary-lunch.mp3');
 audio.setMusicExcluded('ordinary-lunch.mp3',false);
 const only=begun.length;
 begun.at(-1).onended();await settle();
 assert.equal(begun.length,only);
 assert.ok(JSON.parse(settings.get('resignation-king-music-exclusions')).includes('resignation-king.mp3'));
 assert.ok(fetched.some(([file,search])=>file==='office-effects.wav'&&search==='?v=door-call1'));
 for(const track of audio.musicTracks)audio.setMusicExcluded(track.file,false);
 await settle();
 let seed=27321;
 t.mock.method(Math,'random',()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/2**32;
 });
 const distribution=new Map();
 for(let draw=0;draw<1600;draw++){
  begun.at(-1).onended();await settle();
  distribution.set(actual(),(distribution.get(actual())??0)+1);
 }
 const average=weight=>{
  const files=[...byWeight].filter(([,w])=>w===weight).map(([file])=>file).filter(file=>distribution.has(file));
  return files.reduce((sum,file)=>sum+distribution.get(file),0)/files.length;
 };
 assert.ok(average(1.7)>average(1)&&average(1)>average(.65),JSON.stringify([...distribution]));
 const first=await import('../docs/sound.js?fresh-transport');
 await first.unlockSound();await settle();
 const firstFile=actual();
 first.seekMusic(45);
 assert.deepEqual(first.musicPosition(),{time:45,duration:180});
 await first.previousMusic(100);
 await first.previousMusic(450);
 assert.equal(actual(),firstFile);
 assert.equal(first.musicPosition().time,0);

 await first.selectMusic('ordinary-lunch.mp3');
 await first.selectMusic('final-for-real.mp3');
 await first.toggleMusicPause();
 const pausedCount=begun.length;
 first.seekMusic(180);
 assert.deepEqual(first.musicPosition(),{time:180,duration:180});
 first.seekMusic(90);
 assert.equal(first.musicPosition().time,90);
 await first.previousMusic(500);
 assert.equal(first.musicPosition().time,0);
 await first.previousMusic(850);
 assert.equal(begun.length,pausedCount);
 assert.equal(first.musicPosition().time,0);
 assert.equal(actual(),'final-for-real.mp3');
 await first.toggleMusicPause();
 assert.equal(actual(),'ordinary-lunch.mp3');

 first.nextMusic();await settle();
 assert.notEqual(actual(),'ordinary-lunch.mp3');
 await first.previousMusic(1000);await first.previousMusic(1250);
 assert.equal(actual(),'ordinary-lunch.mp3');
 begun.at(-1).onended();await settle();
 assert.notEqual(actual(),'ordinary-lunch.mp3');
 await first.previousMusic(2000);await first.previousMusic(2250);
 assert.equal(actual(),'ordinary-lunch.mp3');

 let finishTransportLoad;
 delayed.set('final-for-real.mp3',new Promise(resolve=>{finishTransportLoad=resolve}));
 const loading=first.selectMusic('final-for-real.mp3');
 await settle();
 assert.equal(first.musicPosition(),null);
 assert.equal(await first.previousMusic(2300),false);
 first.seekMusic(120);
 finishTransportLoad();
 assert.equal(await loading,true);
 assert.equal(first.musicPosition().time,0);
 await first.previousMusic(2500);
 await first.previousMusic(2851);
 assert.equal(actual(),'final-for-real.mp3');
 await first.previousMusic(2900);
 assert.equal(actual(),'ordinary-lunch.mp3');

 const updatedVersions={'final-for-real.mp3':'final-song2','ordinary-lunch.mp3':'lunch-song2'};
 for(const [file,search] of fetched.filter(([file])=>audio.musicTracks.some(track=>track.file===file))){
  assert.equal(search,'?v='+(updatedVersions[file]??'office-bgm3'),file);
 }
});
