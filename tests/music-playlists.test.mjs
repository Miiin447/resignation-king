import test from 'node:test';
import assert from 'node:assert/strict';

test('background music starts shuffled and filters the automatic playlist without immediate repeats',async t=>{
 const begun=[], fetched=[], titles=[], delayed=new Map(), unavailable=new Set();
 let context;
 const settings=new Map();
 const node=()=>({connect(destination){this.output=destination;return destination},disconnect(){}});
 const param=()=>({events:[],setTargetAtTime(...args){this.events.push(['target',...args])},setValueAtTime(){},linearRampToValueAtTime(){},cancelAndHoldAtTime(){},cancelScheduledValues(...args){this.events.push(['cancel',...args])}});
 class AudioContext {
  constructor(){context=this}
  state='running';
  currentTime=0;
  destination={};
  createDynamicsCompressor(){return {...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}}
  createWaveShaper(){return node()}
  createGain(){return {...node(),gain:param()}}
  createBufferSource(){
   return {...node(),loop:false,playbackRate:{value:1},start(at,offset){this.offset=offset;begun.push(this)},stop(){this.stopped=true}};
  }
  async decodeAudioData(file){return {file,duration:180}}
 }
 t.mock.method(Math,'random',()=>0);
 t.mock.method(globalThis,'fetch',async url=>{
  const file=url.pathname.split('/').at(-1);
  fetched.push([file,url.search]);
  if(delayed.has(file))await delayed.get(file);
  if(unavailable.has(file))return {ok:false};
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
 assert.equal(actual(),'resignation-king.mp3');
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
 assert.equal(audio.musicTracks.length,43);
 assert.equal(audio.musicTracks.filter(t=>t.file==='three-stations.mp3' && t.title==='세 정거장 더' && !t.instrumental).length,1);
 assert.equal(audio.musicTracks.filter(t=>t.file==='company-home.mp3' && t.title==='회사 집 회사 집 (푹 쉬었죠?)' && !t.instrumental).length,1);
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
 const vocalFiles=audio.musicTracks.filter(t=>!t.instrumental).map(t=>t.file);
 const lastThree=vocalFiles.slice(0,3);
 const freshFiles=vocalFiles.slice(3);
 const resetRecent=async()=>{
  for(const file of lastThree)assert.equal(await audio.selectMusic(file),true);
 };
 for(const [index,file] of freshFiles.entries()){
  await resetRecent();
  t.mock.method(Math,'random',()=> (index+.001)/freshFiles.length);
  audio.nextMusic();await settle();
  assert.equal(actual(),file);
  await resetRecent();
  t.mock.method(Math,'random',()=> (index+.999)/freshFiles.length);
  begun.at(-1).onended();await settle();
  assert.equal(actual(),file);
 }
 await resetRecent();
 t.mock.method(Math,'random',()=>0);
 unavailable.add(freshFiles[0]);
 audio.nextMusic();await settle();
 assert.equal(actual(),freshFiles[1]);
 unavailable.clear();
 for(const file of freshFiles)audio.setMusicExcluded(file,true);
 await resetRecent();
 t.mock.method(Math,'random',()=>.999);
 audio.nextMusic();await settle();
 assert.equal(actual(),lastThree[1]);
 for(const file of freshFiles)audio.setMusicExcluded(file,false);
 await resetRecent();
 let seed=27321;
 t.mock.method(Math,'random',()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/2**32;
 });
 const distribution=new Map();
 const recent=[...lastThree];
 for(let draw=0;draw<vocalFiles.length*200;draw++){
  begun.at(-1).onended();await settle();
  assert.ok(!recent.includes(actual()));
  distribution.set(actual(),(distribution.get(actual())??0)+1);
  recent.shift();
  recent.push(actual());
 }
 for(const file of vocalFiles)assert.ok(Math.abs(distribution.get(file)-200)<50,file);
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

 // Playlist transport can skip both ways without unpausing.
 await first.toggleMusicPause();
 const beforeSkip=begun.length;
 first.nextMusic();await settle();
 assert.equal(first.musicPosition().time,0);
 assert.equal(await first.previousMusic(undefined,true),true);
 assert.equal(begun.length,beforeSkip);
 await first.toggleMusicPause();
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

 const updatedVersions={'final-for-real.mp3':'final-song2','ordinary-lunch.mp3':'lunch-song2','dont-turn-it-off.mp3':'replacement3','eyes-closed.mp3':'eyes-closed2','its-friday.mp3':'friday-f71'};
 for(const [file,search] of fetched.filter(([file])=>audio.musicTracks.some(track=>track.file===file))){
  assert.equal(search,'?v='+(updatedVersions[file]??'office-bgm3'),file);
 }

 // All game cues, including the door knock, must leave the playing BGM's
 // gain automation untouched, even at maximum effects volume.
 const activeMusic=begun.at(-1), musicGains=[];
 for(let route=activeMusic.output;route;route=route.output){
  if(route.gain)musicGains.push(route.gain);
 }
 assert.equal(musicGains.length,2);
 const before=musicGains.map(gain=>gain.events.slice());
 const position=first.musicPosition();
 for(const cue of ['turn','bids','bid-confirm','round','round-end','win','resign-win'])assert.ok(first.playSound(cue),cue);
 assert.equal(await first.playTurnCall(()=>true),true);
 assert.deepEqual(musicGains.map(gain=>gain.events),before);
 assert.deepEqual(first.musicPosition(),position);
 assert.ok(!activeMusic.stopped);
 first.setMusicVolume(25);
 assert.deepEqual(musicGains[1].events.at(-1),['target',.2,context.currentTime,.12]);

 await t.test('Android uses a single media clock and respects external pauses',async()=>{
  settings.clear();
  let player,instances=0;
  const actions={};
  window.navigator={userAgent:'Android',mediaSession:{setActionHandler(name,handler){actions[name]=handler}}};
  const original=Object.getOwnPropertyDescriptor(globalThis,'Audio');
  t.after(()=>{if(original)Object.defineProperty(globalThis,'Audio',original);else delete globalThis.Audio});
  globalThis.Audio=class{
   constructor(){instances++;player=this}
   duration=180;
   async play(){this.ended=false;this.paused=false;this.onloadedmetadata();this.onplaying()}
   pause(){this.paused=true;this.onpause()}
  };
  const mobile=await import('../docs/sound.js?android');
  await mobile.unlockSound();await settle();
  let info;
  mobile.onMusicChange(value=>info=value);
  const first=player.src;
  player.currentTime=42;
  assert.equal(mobile.musicPosition().time,42);
  player.ended=true;player.onended();await settle();
  assert.notEqual(player.src,first);
  assert.equal(instances,1);
  mobile.seekMusic(25);
  player.pause();
  await mobile.unlockSound();await settle();
  assert.ok(player.paused);
  assert.ok(info.paused);
  // Chrome can restore playback itself when a transient interruption ends.
  await player.play();
  assert.equal(info.paused,false);
  player.currentTime=28;
  assert.equal(mobile.musicPosition().time,28);
  actions.pause();
  await mobile.unlockSound();await settle();
  assert.ok(player.paused);
  actions.play();await settle();
  assert.equal(player.currentTime,28);
  assert.equal(window.navigator.mediaSession.playbackState,'playing');
  mobile.setMusicVolume(0);
  assert.equal(player.volume,0);
  mobile.setMusicVolume(40);
  context.state='suspended';
  let wake;
  context.resume=()=>new Promise(resolve=>{wake=()=>{context.state='running';resolve()}});
  const before=begun.length;
  mobile.playSound('chat');mobile.playSound('turn');
  wake();await settle();
  assert.equal(begun.length,before+1);
  assert.equal(player.volume,.32);
  window.navigator.userAgent='Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0 Safari/537.36';
  window.navigator.maxTouchPoints=5;
  const desktopMode=await import('../docs/sound.js?android-desktop');
  await desktopMode.unlockSound();await settle();
  assert.equal(instances,2);
 });
});
