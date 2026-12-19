const preference='resignation-king-effects';
let enabled=localStorage.getItem(preference)!=='off';
let context, master, stampContactBuffer;
let soundChange=0;
const volumePreference='resignation-king-volume';
const defaultVolume=100;
const outputGain=()=>.80*(volume/100)**1.15;
const musicPreference='resignation-king-music-volume';
const instrumentalPreference='resignation-king-instrumental-only';
let instrumentalOnly=localStorage.getItem(instrumentalPreference)==='on';
const storedMusic=localStorage.getItem(musicPreference);
let musicLevel=storedMusic!==null&&Number.isFinite(Number(storedMusic))
 ? Math.min(100,Math.max(0,Number(storedMusic))) : 50;
let musicGain, playingMusic;
// Android can suspend Web Audio when the screen locks. Keep one media
// element, independent of the effects graph, across tracks and seeks.
const browser=window.navigator;
const agent=browser?.userAgent??'';
// Chrome's desktop-site mode can identify an Android device as Linux.
const androidMusic=typeof Audio==='function'&&(
 /Android/i.test(agent)||browser?.userAgentData?.platform==='Android'||
 (/X11; Linux/.test(agent)&&/Chrome\//.test(agent)&&browser.maxTouchPoints>0&&!!browser.mediaSession)
);
let player;
function musicAsset(track){
 const version=track.version??'office-bgm3';
 if(!androidMusic)return fetchAudio(track.file,version);
 const url=new URL('./audio/'+track.file,import.meta.url);
 url.searchParams.set('v',version);
 return {url:url.href};
}
function startPlayer(next,offset,count,remember){
 const audio=player??=new Audio();
 const {track,buffer}=next;
 const current=playingMusic={track,buffer,source:audio,offset};
 const valid=()=>playingMusic===current;
 const session=browser.mediaSession;
 // Binding the element to the document also makes native playback inspectable.
 if(!audio.isConnected&&document.body){
  audio.hidden=true;
  document.body.append(audio);
 }
 audio.volume=musicLevel*.008;
 if(audio.src!==buffer.url)audio.src=buffer.url;
 audio.onloadedmetadata=()=>{
  if(!valid())return;
  buffer.duration=audio.duration;
  publishMusic();
 };
 audio.currentTime=offset;
 audio.onended=()=>{
  if(!valid()||!audio.ended)return;
  playingMusic=null;
  publishMusic();
  syncMusic();
 };
 // Respect OS pauses (calls, headphones, other media) and rejected play().
 const paused=()=>{
  if(!valid()||audio.ended||!audio.paused)return;
  current.interrupted=true;
  if(session)session.playbackState='paused';
  publishMusic();
 };
 audio.onpause=paused;
 audio.onplaying=()=>{
  if(!valid())return;
  current.interrupted=false;
  recoverEffects();
  if(count){trackMusic(track,remember);count=false}
  publishMusic();
  if(!session)return;
  try{
   session.playbackState='playing';
   if(typeof MediaMetadata==='function')session.metadata=new MediaMetadata({title:track.title,artist:'퇴사킹'});
   session.setActionHandler('pause',()=>{if(playingMusic&&!manuallyPaused)toggleMusicPause()});
   session.setActionHandler('play',()=>{if((manuallyPaused||playingMusic?.interrupted)&&musicLevel&&!recording)toggleMusicPause()});
  }catch{}
 };
 audio.play().catch(paused);
}
let loadingMusic=false, musicListener, lastTrack, musicRequest=0;
let recording, pausedMusic, manuallyPaused=false;
const musicHistory=[];
let previousMusicPress;
const exclusionPreference='resignation-king-music-exclusions';
const excludedTracks=new Set();
try{
 const saved=JSON.parse(localStorage.getItem(exclusionPreference)??'[]');
 if(Array.isArray(saved))for(const file of saved)if(typeof file==='string')excludedTracks.add(file);
}catch{}
const recentTracks=[];
export const musicTracks=[
  {file:'resignation-king.mp3',title:'퇴사킹'},
  {file:'lobby-jazz.mp3',instrumental:true,title:'Checking the Time'},
  {file:'lobby-alt.mp3',instrumental:true,title:'One More Glance at the Clock'},
  {file:'match.mp3',instrumental:true,title:'Cheeky Four-Note Hook'},
  {file:'confidential-file.mp3',instrumental:true,title:'The Confidential File'},
  {file:'confidential-file-alt.mp3',instrumental:true,title:'The Sealed Dossier'},
  {file:'pretending-not-to-know.mp3',title:'모르는 척'},
  {file:'see-you-tomorrow-maybe.mp3',title:'내일 봐요 아마도'},
  {file:'final-for-real.mp3',title:'최종, 진짜 최종',version:'final-song2'},
  {file:'innovative-afternoon.mp3',title:'혁신적인 오후'},
  {file:'ordinary-lunch.mp3',title:'평범한 점심',version:'lunch-song2'},
  {file:'claude-does-it-all.mp3',title:'클로드가 다 해줘'},
  {file:'leave-first.mp3',title:'먼저 퇴사할게'},
  {file:'flying-resignation.mp3',title:'사직서를 날릴래'},
  {file:'funky-funky-office.mp3',title:'Funky Funky Office'},
  {file:'work-my-pay.mp3',title:'월급만큼만 일하겠습니다'},
  {file:'not-my-job.mp3',title:'그건 제 업무가 아닌데요'},
  {file:'we-worked-hard.mp3',title:'우리 참 열심히 살았죠'},
  {file:'evening-freedom.mp3',title:'저녁이라는 자유'},
  {file:'uneventful-day.mp3',title:'아무 일도 없는 하루'},
  {file:'my-midnight.mp3',title:'나만의 Midnight'},
  {file:'rain-on-glass.mp3',title:'유리 위의 새벽'},
  {file:'last-train-blue-hour.mp3',title:'막차 전의 블루아워'},
  {file:'sea-after-dark.mp3',title:'아무도 안 보는 바다'},
  {file:'slow-steps.mp3',title:'느린 걸음'},
  {file:'one-more-lap.mp3',title:'한 바퀴만 더'},
  {file:'dont-turn-it-off.mp3',title:'아직 끄지 마',version:'replacement3'},
  {file:'save-and-go.mp3',title:'저장했으면 나가자'},
  {file:'quarter-day-off.mp3',title:'낼까 말까 반반차'},
  {file:'still-458.mp3',title:'아직도 네 시 오십팔 분'},
  {file:'between-frequencies.mp3',title:'주파수 사이'},
  {file:'lunch-at-ten-thirty.mp3',title:'열 시 반, 점심 뭐 먹지?'},
  {file:'one-more-stop.mp3',title:'한 정거장만 더'},
  {file:'lunch-call.mp3',title:'밥 먹고 합시다'},
  {file:'speaker-volume.mp3',title:'스피커 볼륨 함부로 건들지 마세요'},
  {file:'stay-a-little-longer.mp3',title:'그냥 좀 더 있어'},
  {file:'lets-meet.mp3',title:'자 회의합시다'},
  {file:'its-friday.mp3',title:'금요일이잖아요',version:'friday-f71'},
  {file:'eyes-closed.mp3',title:'눈을 뜨지 말았어야 했다',version:'eyes-closed2'},
  {file:'still-one-minute.mp3',title:'아직도 일 분'},
  {file:'no-rain.mp3',title:'비 안 온댔잖아'},
  {file:'company-home.mp3',title:'회사 집 회사 집 (푹 쉬었죠?)'},
  {file:'three-stations.mp3',title:'세 정거장 더'}
];
const audioBuffers=new Map();
let effectsBuffer;
const sampleRanges = {
 paper:[0,0.23],
 paperAlt:[0.24,0.15],
 chime:[0.4,0.51],
 chimeAlt:[0.92,0.56],
 click:[1.49,0.05],
 clickAlt:[1.55,0.24],
 score:[1.8,1.1],
 scoreAlt:[2.91,1.33],
 stamp:[4.25,0.13],
 stampAlt:[4.39,0.15],
 select:[4.55,0.1],
 // Intense Door Knocking 02 by Universfield, edited for this game (Pixabay Content License).
 // https://pixabay.com/tr/sound-effects/film-ve-%C3%B6zel-efektler-intense-door-knocking-02-637241/
 // https://pixabay.com/service/license-summary/
 doorKnock:[4.72,1.12],
};
// Each entry selects a recorded take, playback speed, and level.
// Office cue replacement point. Reuse samples from the local effects sprite.
const officeCues={
 refusal:[['paperAlt',.76,.62],['clickAlt',.68,.55,.18]],
 nobody:[['paperAlt',.76,.62],['clickAlt',.68,.55,.18],['clickAlt',.58,.42,.34]],
 handoff:[['paper',.78,.9],['stampAlt',.72,.93,.14]],
 copy:[['select',1.42,.55],['paper',1.2,.74,.11],['paperAlt',1.1,.8,.24]],
 shutdown:[['chimeAlt',.79,.65],['click',.8,.58,.36]]
};
const effects = {
 ...officeCues,
 tap:[['click',1,.57]],
 select:[['select',.89,.65]],
 open:[['paperAlt',.93,.57]],
 close:[['clickAlt',.87,.57]],
 'bid-confirm':[['clickAlt',1.87,.55],['click',1.54,.7,.135]],
 blinds:[['paper',1.52,.52],['click',1.24,.31,.16],['paperAlt',1.28,.42,.21],['click',1.33,.38,.34],['stampAlt',1.21,.33,.4]],
 fluorescent:[['clickAlt',1.72,.51],['click',1.14,.52,.16],['chime',2.17,.15,.22]],
 'badge-return':[['stamp',1.32,.54],['select',1.38,.48,.13],['clickAlt',.78,.47,.24],['paperAlt',.83,.4,.55]],
 printer:[0,.24,.48,.72].flatMap(t=>[['click',1.67,.32,t],['paperAlt',1.09,.49,t+.05]]),
 confirm:[['stampAlt',1.07,.78]],
 'chat-send':[['chimeAlt',1.15,.64]],
 blocked:[['clickAlt',.65,.76]],
 reconnect:[['chimeAlt',1.03,.91]],
 card:[['paper',1,.82]],
 'card-hover':[['click',.94,.34]],
 capture:[['click',1.35,.6],['clickAlt',1.65,.41,.055]],
 halo:[['chime',.8,.32],['chime',1,.28,.05],['chime',1.2,.28,.1]],
 'door-close':[['paperAlt',.74,.35],['stampAlt',.67,.72,.11]],
 round:[['score',1.12,.84]],
 'round-end':[['scoreAlt',.96,.89]],
 feed:[['click',.8,.29],['paperAlt',1.28,.42,.045],['paperAlt',1.13,.36,.17],['click',1.1,.26,.29]],
 trick:[['click',.88,.45],['chime',1.34,.69,.045]],
 win:[['score',1,1]],
 'resign-win':[['scoreAlt',1,1,.19]],
 stress:[['stampAlt',.79,.81]],
 retire:[['stamp',.82,.87]],
 end:[['scoreAlt',.85,.73]],
 join:[['chimeAlt',1.12,.77]],
 leave:[['clickAlt',.78,.73]],
 chat:[['chimeAlt',1.25,.65]],
 ready:[['score',1.18,.85]],
 bids:[['paperAlt',1.16,.66],['chimeAlt',1.12,.66,.08]],
 turn:[['chime',1,1.06]],
 enabled:[['chimeAlt',.96,.73]],
};
export const musicVolume=()=>musicLevel;
export const musicExcluded=file=>excludedTracks.has(file);
const matchesMusicPreference=track=>Boolean(track.instrumental)===instrumentalOnly;
const eligibleForShuffle=track=>matchesMusicPreference(track)&&!musicExcluded(track.file);
const randomCandidates=()=>musicTracks.filter(track=>track!==lastTrack&&eligibleForShuffle(track));
export const prefersInstrumentals=()=>instrumentalOnly;
export function setInstrumentalPreference(value){
 if(instrumentalOnly===value)return;
 instrumentalOnly=value;
 localStorage.setItem(instrumentalPreference,value?'on':'off');
 // An old decode must not start a track after the listener changes the pool.
 ++musicRequest;
 loadingMusic=false;
 if(pausedMusic&&!matchesMusicPreference(pausedMusic.track))pausedMusic=undefined;
 if(playingMusic&&!matchesMusicPreference(playingMusic.track))stopMusic();
 publishMusic();
 if(context?.state==='running')syncMusic();
}
export function setMusicExcluded(file,excluded){
 if(excluded)excludedTracks.add(file);else excludedTracks.delete(file);
 localStorage.setItem(exclusionPreference,JSON.stringify([...excludedTracks]));
 publishMusic();
 if(!excluded)syncMusic();
}
export function musicPosition(){
 const active=playingMusic??pausedMusic;
 if(androidMusic&&active&&musicLevel&&!recording&&!loadingMusic){
  const duration=playingMusic?player.duration:active.buffer.duration;
  return Number.isFinite(duration)&&duration>0?{time:playingMusic?player.currentTime:active.offset,duration}:null;
 }
 const duration=playingMusic?.source.buffer?.duration??pausedMusic?.buffer.duration;
 if(!musicLevel||recording||loadingMusic||!active||!Number.isFinite(duration)||duration<=0)return null;
 const elapsed=playingMusic?Math.max(0,context.currentTime-playingMusic.startedAt):0;
 return {time:Math.min(duration,active.offset+elapsed),duration};
}
export function seekMusic(time){
 const position=musicPosition();
 if(!position||!Number.isFinite(time))return;
 const offset=Math.max(0,Math.min(time,position.duration));
 if(playingMusic){
  if(androidMusic){player.currentTime=offset;return}
  const {track,source}=playingMusic;
  startMusic({track,buffer:source.buffer},offset,false);
 }else pausedMusic.offset=offset;
}
export async function previousMusic(now=performance.now(),direct=false){
 if(!musicPosition())return false;
 const index=musicHistory.findLastIndex(matchesMusicPreference);
 const goBack=direct||previousMusicPress!==undefined&&now-previousMusicPress<=350;
 previousMusicPress=goBack?undefined:now;
 if(!goBack||index<0){seekMusic(0);return true}

 const track=musicHistory[index], request=++musicRequest;
 loadingMusic=true;
 publishMusic();
 try{
  const buffer=await musicAsset(track);
  if(request!==musicRequest||!musicLevel)return false;
  musicHistory.splice(index);
  if(manuallyPaused){
   pausedMusic={track,buffer,offset:0};
   trackMusic(track,false);
  }else startMusic({track,buffer},0,true,false);
  return true;
 }catch{
  return false;
 }finally{
  if(request===musicRequest){
   loadingMusic=false;
   publishMusic();
   // The current track can finish while the previous track is loading.
   if(!playingMusic&&!manuallyPaused)syncMusic();
  }
 }
}
function publishMusic(){
 musicListener?.({
  paused:manuallyPaused||!!playingMusic?.interrupted,
  currentFile:(playingMusic??pausedMusic)?.track.file,
  title:musicLevel?(playingMusic??pausedMusic)?.track.title:null,
  canSkip:!!(musicLevel&&!recording&&(playingMusic||pausedMusic)&&!loadingMusic&&randomCandidates().length),
  autoUnavailable:!randomCandidates().length,
  muted:!musicLevel
 });
}
export function onMusicChange(listener){
 musicListener=listener;
 publishMusic();
}
export function nextMusic(){
 if(playingMusic||pausedMusic)syncMusic(true);
}
export async function selectMusic(file){
 const track=musicTracks.find(item=>item.file===file);
 if(!track||!musicLevel||recording||!await prepareAudio())return false;
 manuallyPaused=false;
 return syncMusic(true,track);
}
export async function toggleMusicPause(){
 if(playingMusic?.interrupted){
  if(!musicLevel||recording)return;
  try{await player.play()}catch{publishMusic()}
  return;
 }
 manuallyPaused=!manuallyPaused;
 if(manuallyPaused){
  pausePlayingMusic();
  ++musicRequest;
  loadingMusic=false;
  publishMusic();
  return;
 }
 publishMusic();
 if(musicLevel&&!recording&&((androidMusic&&player)||await prepareAudio()))syncMusic();
}
export function setMusicVolume(value){
 musicLevel=Math.min(100,Math.max(0,value));
 localStorage.setItem(musicPreference,String(musicLevel));
 updateMusicGain();
 publishMusic();
 if(musicLevel&&context?.state==='running')syncMusic();
}
function updateMusicGain(){
 if(player)player.volume=musicLevel*.008;
 if(!musicGain)return;
 musicGain.gain.setTargetAtTime(musicLevel*.008,context.currentTime,.12);
}
// Only try to wake effects alongside already playing music. Never fight an interruption.
function canWakeEffects(){
 return androidMusic&&context?.state==='suspended'&&playingMusic&&musicLevel&&player&&!player.paused&&!player.ended;
}
let pendingEffect;
function recoverEffects(){
 if(!pendingEffect&&canWakeEffects()&&enabled&&volume){
  const job=pendingEffect={};
  context.resume().then(()=>{
   if(job.cue&&Date.now()-job.at<500&&context.state==='running'&&playingMusic===job.music)
    playSound(job.cue,job.delay);
  }).catch(()=>{}).finally(()=>{pendingEffect=undefined});
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){cancelVoice();recoverEffects()}
 if(!document.hidden&&context?.state!=='running'&&context)unlockSound();
});
// Opt-in, local-only playback check. No timers, identifiers or network reporting.
if(window.location&&new URLSearchParams(window.location.search).get('audioCheck')==='1'){
 const status=document.createElement('output');
 status.style.cssText='position:fixed;bottom:env(safe-area-inset-bottom,0);left:0;right:0;z-index:99999;padding:8px;background:#152721;color:white;font:14px/1.5 sans-serif;pointer-events:none';
 document.body.append(status);
 status.textContent='음악을 재생한 뒤 다른 앱에 10초 머물렀다가 돌아오세요.';
 let start;
 const clock=()=>player?.currentTime??musicPosition()?.time;
 const delta=(end,begin)=>Number.isFinite(end)&&Number.isFinite(begin)?(end-begin).toFixed(1)+'초':'미확인';
 document.addEventListener('freeze',()=>{if(start)start.frozen=true});
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
   start={at:Date.now(),music:clock(),track:playingMusic?.track,effects:context?.currentTime};
  }else if(start){
   const elapsed=delta(Date.now()/1000,start.at/1000);
   const music=start.track===playingMusic?.track?delta(clock(),start.music):'곡 변경';
   const effects=delta(context?.currentTime,start.effects);
   status.textContent=[player?'미디어':'웹 오디오','화면 밖 '+elapsed,'음악 '+music,'효과음 시계 '+effects,
    player?.paused?'음악 정지':'',context?.state,start.frozen?'페이지 동결':''].filter(Boolean).join(' · ');
   start=undefined;
  }
 });
}
async function fetchAudio(file,version){
 const url=new URL('./audio/'+file,import.meta.url);
 if(version)url.searchParams.set('v',version);
 const response=await fetch(url);
 if(!response.ok)throw new Error('Audio unavailable');
 return context.decodeAudioData(await response.arrayBuffer());
}
function loadAudio(file){
 if(!audioBuffers.has(file)){
  audioBuffers.set(file,fetchAudio(file).catch(error=>{
   audioBuffers.delete(file);
   throw error;
  }));
 }
 return audioBuffers.get(file);
}
async function loadNextTrack(request){
 const candidates=randomCandidates();
 const fresh=candidates.filter(track=>!recentTracks.includes(track));
 const recent=candidates.filter(track=>recentTracks.includes(track));
 // Only fall back to recent tracks when the fresh pool is empty or unavailable.
 for(const pool of [fresh,recent]){
  while(request===musicRequest&&pool.length){
   const index=Math.floor(Math.random()*pool.length);
   const [track]=pool.splice(index,1);
   if(!eligibleForShuffle(track))continue;
   try{
    const buffer=await musicAsset(track);
    if(eligibleForShuffle(track))return {track,buffer};
   }catch{
    // Try another track if this asset could not be decoded.
   }
  }
 }
 return null;
}

async function syncMusic(advance=false,selected){
 if((manuallyPaused&&!advance)||recording||!musicGain||!musicLevel||(!selected&&loadingMusic)||(!advance&&playingMusic))return false;
 const request=++musicRequest;
 previousMusicPress=undefined;
 if(selected){pausedMusic=undefined;stopMusic()}
 if(!selected&&!pausedMusic&&!randomCandidates().length)return false;
 loadingMusic=true;
 publishMusic();
 try{
  if(pausedMusic&&!advance){
   const saved=pausedMusic;pausedMusic=undefined;startMusic(saved,saved.offset,false);return true;
  }
  const next=selected?{track:selected,buffer:await musicAsset(selected)}:await loadNextTrack(request);
  if(request!==musicRequest||!musicLevel||!next)return false;
  if(manuallyPaused){
   pausedMusic={...next,offset:0};
   trackMusic(next.track,true);
  }else startMusic(next);
  return true;
 }catch{
  return false;
 }finally{
  if(request===musicRequest){
   loadingMusic=false;
   publishMusic();
   if(pausedMusic&&!manuallyPaused)syncMusic();
  }
 }
}
function startMusic(next,offset=0,count=true,remember=true){
 pausedMusic=undefined;
 const at=context.currentTime, fade=.16;
 stopMusic();
 if(androidMusic)return startPlayer(next,offset,count,remember);
 const source=context.createBufferSource(), gain=context.createGain();
 source.buffer=next.buffer;
 gain.gain.setValueAtTime(0,at);
 gain.gain.linearRampToValueAtTime(1,at+fade);
 source.connect(gain).connect(musicGain);
 source.onended=()=>{
  source.disconnect();
  gain.disconnect();
  if(playingMusic?.source!==source)return;
  playingMusic=null;
  publishMusic();
  syncMusic();
 };
 source.start(at,offset);
 if(count)trackMusic(next.track,remember);
 playingMusic={source,gain,track:next.track,startedAt:at,offset};
}
function trackMusic(track,remember){
 previousMusicPress=undefined;
 // Keep track metadata only so older decoded buffers can be released.
 if(remember&&lastTrack&&lastTrack!==track){
  musicHistory.push(lastTrack);
  if(musicHistory.length>100)musicHistory.shift();
 }
 lastTrack=track;
 recentTracks.push(track);
 if(recentTracks.length>3)recentTracks.shift();
}
function stopMusic(){
 const current=playingMusic;
 playingMusic=null;
 if(androidMusic){
  if(current){
   player.pause();
   if(browser.mediaSession)browser.mediaSession.playbackState='paused';
  }
  return;
 }
 current?.source.stop();
}
function pausePlayingMusic(){
 if(!playingMusic)return;
 if(androidMusic){
  const {track,buffer}=playingMusic;
  pausedMusic={track,buffer,offset:player.currentTime};
  stopMusic();
  return;
 }
 const {track,source,startedAt,offset}=playingMusic;
 const position=offset+Math.max(0,context.currentTime-startedAt);
 if(position<source.buffer.duration)pausedMusic={track,buffer:source.buffer,offset:position};
 stopMusic();
}
export function toggleEmployeeRecording(onChange){
 cancelVoice();
 if(recording){recording.stop();return}
 const clip=new Audio(new URL('./audio/employee-recording.mp3',import.meta.url));
 clip.volume=.65;
 recording={stop:()=>finish()};
 const active=recording;
 pausePlayingMusic();
 ++musicRequest;
 loadingMusic=false;
 publishMusic();
 function finish(error=false){
  if(recording!==active)return;
  recording=undefined;
  clip.pause();
  clip.removeAttribute('src');
  clip.load();
  onChange(false,error);
  if(pausedMusic&&musicLevel)syncMusic();
 }
 clip.onended=()=>finish();
 clip.onerror=()=>finish(true);
 onChange(true,false);
 clip.play().catch(()=>finish(true));
}
export const employeeRecordingPlaying=()=>!!recording;
let volume=savedVolume();
function savedVolume(){
 const stored=localStorage.getItem(volumePreference);
 const value=stored===null?defaultVolume:Number(stored);
 return Number.isFinite(value)?Math.min(100,Math.max(0,value)):defaultVolume;
}
export function soundVolume(){return volume}
export function setVolume(value){
 volume=Math.min(100,Math.max(0,value));
 localStorage.setItem(volumePreference,String(volume));
 updateGain();
}
function updateGain(){
 if(!enabled||!volume)cancelVoice();
 if(!master)return;
 const now=context.currentTime;
 master.gain.cancelScheduledValues(now);
 if(!enabled)master.gain.setValueAtTime(0,now);
 else master.gain.setTargetAtTime(outputGain(),now,.008);
}
export async function previewSound(){
 if(enabled&&volume>0)await playInteractionSound('turn');
}
export const leaveCueMs=330;
const AudioEngine=window.AudioContext||window.webkitAudioContext;

async function prepareAudio(){
 if(!AudioEngine)return false;
 try{
  if(!context){
   context=new AudioEngine();
   const mix=context.createDynamicsCompressor();
   mix.threshold.value=-12;
   mix.knee.value=10;
   mix.ratio.value=3.2;
   mix.attack.value=.004;
   mix.release.value=.10;
   const limiter=context.createWaveShaper();
   limiter.curve=Float32Array.from({length:2049},(_,i)=>{
    const sample=(i/1024-1)*2;
    const magnitude=Math.abs(sample);
    const knee=.78, margin=.18;
    return Math.sign(sample)*(magnitude<=knee?magnitude:knee+margin*Math.tanh((magnitude-knee)/margin));
   });
   mix.connect(limiter).connect(context.destination);
   master=context.createGain();
   master.gain.value=enabled?outputGain():0;
   master.connect(mix);
   musicGain=context.createGain();
   musicGain.gain.value=0;
   // Music follows its own volume slider; effects share only peak protection.
   musicGain.connect(limiter);
   updateMusicGain();
  }
  if(context.state==='suspended'||(context.state==='interrupted'&&!document.hidden))await context.resume();
  return context.state==='running';
 }catch{return false}
}
const voiceClips={
 lead:['office-lead.mp3','아, 팀장 되셨어요. 축하드려요.'],
 employee:['office-employee.mp3','어, 이거 제가 받는 거예요?'],
 candidate:['office-candidate.mp3','후보요? 그럼 아직 직원이네요.'],
 refusal:['office-refusal.mp3','근데 이거 누가 하죠?'],
 nobody:['office-nobody.mp3','받는 사람은 없고 참조만 있네요.'],
 hr:['office-ending-hr.mp3','퇴사 처리가 완료됐습니다.'],
 rep:['office-ending-rep.mp3','잠깐만요. 전화 좀 받아봐요.'],
 zeroWin:['office-zeroWin.mp3','아, 저 오늘 한 게 없는데요?'],
 copy:['office-copy.mp3','이거 전에 하신 거 있죠?'],
 alone:['office-alone.mp3','저만 못 들은 거예요?'],
 perfect:['office-perfect.mp3','어? 오늘 왜 이렇게 잘돼?'],
 exit:['office-exit.mp3','인수인계는 메일로 드렸어요!'],
 pm:['office-pm.mp3','네… 제가 또 할게요.'],
 director:['office-director.mp3','어? 이게 아닌데…'],
 zero:['retired-bid-casual.mp3','0비딩 승인 반려됐습니다.'],
 hold:['office-hold.mp3?v=casual1','어… 이건 좀 이따 보죠.'],
 clock:['office-clock.mp3?v=clock2','저 먼저 갈게요!'],
 handoff:['office-handoff.mp3?v=casual1','어, 잠깐만요! 이것만 좀…'],
 miss:['office-miss.mp3?v=lunch1','점심 회식은 없던 걸로 하죠.']
};
async function ensureEffects(){
 if(!stampContactBuffer)loadAudio('wood-stamp-contact.wav?v=wood1').then(buffer=>{stampContactBuffer=buffer}).catch(()=>{});
 if(!effectsBuffer){
  try{effectsBuffer=await loadAudio('office-effects.wav?v=door-call1')}catch{return false}
 }
 return true;
}
export async function unlockSound(){
 if(!enabled&&!musicLevel)return false;
 if(!await prepareAudio())return false;
 syncMusic();
 return !enabled||!volume||await ensureEffects();
}
export function soundEnabled(){return enabled}
export function canHearEffects(){
 return enabled&&volume>0&&!recording&&(context?.state==='running'||!!canWakeEffects())&&!!effectsBuffer;
}
export async function setSound(value){
 enabled=value;
 localStorage.setItem(preference,value?'on':'off');
 updateGain();
 const change=++soundChange;
 if(!value||!volume||!await prepareAudio()||!await ensureEffects()||change!==soundChange)return;
 playSound('enabled');
}
// The chat presenter can wait on the actual audio clock, including delayed cues.
let effectsUntil=0,voiceJob,voiceUntil=0;
// A transient sound never owns the dialogue lifetime. Keep time-sensitive UI
// effects synchronous, but quieter while someone is speaking.
function effectOutput(at){
 if(!voiceJob?.source||at>=voiceUntil)return master;
 const soft=context.createGain();
 soft.gain.value=.22;
 soft.connect(master);
 return soft;
}
function cancelVoice(){
 const job=voiceJob;
 if(!job)return;
 voiceJob=undefined;
 voiceUntil=0;
 clearTimeout(job.timer);
 job.observer?.disconnect();
 job.caption?.remove();
 if(job.source){job.source.onended=null;job.source.stop();job.source.disconnect()}
}
// Only the retirement epilogue is voiced, once, while in view.
export function queueEpilogue(box,dialog,event,current){
 if(!enabled||!volume||recording||document.hidden)return;
 let timer,visible=false,started=false,closed=false;
 const observer=new IntersectionObserver(([entry])=>{
  visible=entry.intersectionRatio>=.5;
  if(visible&&!started){
   started=true;
   timer=setTimeout(()=>speak('hr'),1900);
  }
 },{threshold:.5});
 observer.observe(box);
 function valid(){
  return visible&&!closed&&dialog.open&&box.isConnected&&!document.hidden&&
   current()?.phase==='end'&&current().code===event.code&&current().round===event.round;
 }
 function speak(kind){
  if(!valid()||!enabled||!volume||recording)return;
  if(voiceJob||effectsTailMs()>0){
   timer=setTimeout(()=>speak(kind),250);
   return;
  }
  queueVoice(kind,event,current,{valid,done(){
   if(kind==='hr'&&valid())timer=setTimeout(()=>speak('rep'),260);
  }});
 }
 function stop(){
  closed=true;
  clearTimeout(timer);
  observer.disconnect();
  if(voiceJob?.epilogue===valid)cancelVoice();
  document.removeEventListener('visibilitychange',stop);
 }
 dialog.addEventListener('close',stop,{once:true});
 document.addEventListener('visibilitychange',stop,{once:true});
}
export function queueVoice(kind,event,current,epilogue){
 if(voiceJob?.source)return;
 cancelVoice();
 if(document.hidden||!enabled||!volume||context?.state!=='running'||recording)return;
 const [file,line]=voiceClips[kind];
 const job=voiceJob={epilogue:epilogue?.valid};
 const settled=['score','end'].includes(event.phase);
 const start=performance.now();
 function check(buffer){
  if(voiceJob!==job)return;
  const s=current();
  const elapsed=performance.now()-start;
  const dialog=document.querySelector('dialog[open]');
  if(document.hidden||!enabled||!volume||recording||context.state!=='running'||elapsed>(settled?9500:6000)||
    s?.code!==event.code||s.round!==event.round||s.phase!==event.phase||s.history.length!==event.history.length||
    s.table.length!==event.table.length||s.agreedRetirement||s.forfeitEnd||dialog&&dialog.id!=='settlement')return cancelVoice();
  if(epilogue&&!epilogue.valid())return cancelVoice();
  const delay=epilogue?0:settled?3000:890;
  const wait=Math.max(delay-elapsed,(effectsUntil-context.currentTime)*1000+95);
  if(wait>0){job.timer=setTimeout(()=>check(buffer),Math.ceil(wait));return}
  if(settled&&!dialog)return cancelVoice();
  const caption=job.caption=document.createElement('span');
  caption.className='rejection-caption';
  caption.dataset.voice=kind;
  caption.textContent=line;
  // The trick panel is replaced after 2850 ms, often mid-sentence.
  // Move the same subtitle when the surface changes. Never restart the audio.
  function position(){
   if(voiceJob!==job)return;
   if(current()?.code!==event.code||document.hidden)return cancelVoice();
   const modal=document.querySelector('dialog[open]');
   const anchor=modal?.querySelector('#settlement-kicker')??modal??
    document.querySelector('.table-area .last-trick h3')??document.querySelector('.table-area')??document.body;
   if(kind==='refusal'){
    const label=document.querySelector('[data-office="refusal"] .office-caption')?'3명 이상 0비딩':line;
    if(caption.textContent!==label)caption.textContent=label;
   }
   if(kind==='miss'){
    const label=modal?.querySelector('.missed-report')?'전원 비딩 실패':line;
    if(caption.textContent!==label)caption.textContent=label;
   }
   if(caption.parentElement!==anchor)anchor.append(caption);
  }
  position();
  if(!caption.getClientRects().length)return cancelVoice();
  job.observer=new MutationObserver(position);
  job.observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  const source=job.source=context.createBufferSource();
  source.buffer=buffer;
  source.connect(master);
  source.onended=()=>{
   if(voiceJob!==job)return;
   cancelVoice();
   epilogue?.done();
  };
  voiceUntil=context.currentTime+buffer.duration;
  source.start();
 }
 loadAudio(file).then(check).catch(()=>{if(voiceJob===job)cancelVoice()});
}
export function effectsTailMs(){
 return context?.state==='running'&&enabled&&volume?Math.max(0,(Math.max(effectsUntil,voiceUntil)-context.currentTime)*1000):0;
}
export function playSound(cue,delay=0){
 if(!enabled||!volume||!effectsBuffer||!Object.hasOwn(effects,cue))return false;
 if(context?.state!=='running'){
  if(!canWakeEffects())return false;
  recoverEffects();
  Object.assign(pendingEffect,{cue,delay,at:Date.now(),music:playingMusic});
  return true;
 }
 const at=context.currentTime+.012+delay;
 for(const [sample,rate,level,offset=0] of effects[cue]){
  const [start,length]=sampleRanges[sample];
  const source=context.createBufferSource(), gain=context.createGain();
  source.buffer=effectsBuffer;
  source.playbackRate.value=rate;
  gain.gain.value=level;
  source.connect(gain).connect(effectOutput(at+offset));
  source.start(at+offset,start,length);
  effectsUntil=Math.max(effectsUntil,at+offset+length/rate);
 }
 return true;
}
export function playStampContact(){
 if(!enabled||!volume||!stampContactBuffer||context?.state!=='running')return false;
 const source=context.createBufferSource();
 source.buffer=stampContactBuffer;
 source.connect(effectOutput(context.currentTime));
 source.onended=()=>source.disconnect();
 source.start();
 effectsUntil=Math.max(effectsUntil,context.currentTime+stampContactBuffer.duration);
 return true;
}
export async function playInteractionSound(cue){
 if(!playSound(cue)&&enabled&&volume&&await prepareAudio()&&await ensureEffects())playSound(cue);
}
export async function playTurnCall(isCurrent){
 const requested=Date.now();
 if(!enabled||!volume||!await prepareAudio())return false;
 try{
  if(!await ensureEffects()||(androidMusic&&Date.now()-requested>1500)||!enabled||!volume||!isCurrent())return false;
  const at=context.currentTime+.012;
  const [start,duration]=sampleRanges.doorKnock;
  const source=context.createBufferSource();
  source.buffer=effectsBuffer;
  source.connect(effectOutput(at));
  source.onended=()=>source.disconnect();
  source.start(at,start,duration);
  effectsUntil=Math.max(effectsUntil,at+duration);
  return true;
 }catch{return false}
}
export function roomPlayerCount(state){
 return state.players?.filter(player=>!player.left).length??0;
}
export function soundForUpdate(previous,next,moment){
 if(!previous||previous.code!==next.code||next.timedOut)return;
 const before=roomPlayerCount(previous),after=roomPlayerCount(next);
 const presenceShift=after-before+(next.spectators?.length??0)-(previous.spectators?.length??0);
 if(presenceShift)playSound(presenceShift>0?'join':'leave');
 const waiting=next.waiting??[], oldWaiting=previous.waiting??[];
 if(waiting.some(entry=>!oldWaiting.some(old=>old.seat===entry.seat)))playSound('blocked');
 else if(oldWaiting.some(entry=>!waiting.some(current=>current.seat===entry.seat)&&!next.players[entry.seat]?.left))playSound('reconnect');
 if(next.round>previous.round){playSound('round');return}
 const oldTricks=previous.history?.length??0, newTricks=next.history?.length??0;
 const cardPlayed=newTricks>oldTricks||(next.table?.length??0)>(previous.table?.length??0);
 if(cardPlayed)playSound('card');
 const ownBid=previous.phase==='bid'&&previous.myBid==null&&next.myBid!=null;
 if(ownBid)playInteractionSound('bid-confirm');
 if(previous.phase==='bid'&&(next.phase==='play'||next.phase==='choose'&&next.bidBeforeTransfer&&next.event.id===11))playSound('bids',ownBid ? .43 : 0);
 const won=next.phase==='end'&&next.winners.includes(next.me);
 const winCue=next.exitRace&&next.players[next.me]?.out?'resign-win':'win';
 const newSettlement=['score','end'].includes(next.phase)&&!['score','end'].includes(previous.phase)&&newTricks>oldTricks;
 if(moment)playSound(moment,ownBid ? .56 : .42);
 else if(newTricks>oldTricks){
  if(next.history.at(-1)?.voided)playSound('blocked',.12);
  else playSound('trick',.41);
 }
 if(!newSettlement){
  if(next.phase==='end'&&previous.phase!=='end')playSound(won?winCue:'end',.17);
  return;
 }
 playSound(won?winCue:'round-end',2.75);
 const player=next.players[next.me],beforePlayer=previous.players[previous.me];
 if(player?.out&&!beforePlayer?.out&&!won){
  if(player.stress<(next.stressLimit??10))playSound('retire',2.63);
 }
 else if(!won&&player?.stress>beforePlayer?.stress)playSound('stress',2.63);
}
