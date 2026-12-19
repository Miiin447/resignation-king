import {createLyrics} from './lyrics.js?v=4';
import {closing,scoredStaff,endingMessages} from './after-hours.mjs?v=2';
import {officeReport,linkReplay,replayNotes} from './office-report.mjs?v=stories1';
import {decorateDesk,tableScenes,cardScene,unpack,windowLight,expression,portraitMood,shiftStart,transient,react} from './office-scenes.mjs?v=after1';
import {officeMoment,officeOptions,officeLines,captions,reviewChoice,watchPick,missedByAll,voiceFor} from './office-moments.mjs?v=voice4';
import {eventFlavor,specialFlavor} from './card-flavor.mjs?v=event34';
import {peerSyncAvailable,connectRoomPeers,roomVerifier} from './room-peers.js?v=teams-review1';
import {connectLobbyPresence,gameAlias} from './lobby-presence.js?v=lobby-idle1';
import {avatarOptions,defaultAvatar,validAvatar,customPortrait} from './avatar.js?v=hair-mask1';
import {events,raceEvents,legacyRaceEvents,rebalancedRaceEvents,cardRulesV2Catalog,balanceRulesCatalog,bidRewardCatalog,fullBidRewardCatalog} from './catalog-events.js?v=resignation-outcomes1';
import {liveZeroBid,blockedReason,triggeredEffects,bidResult} from './match-insights.mjs?v=1';
import {raceBreakdown,preventedRetirement,settlementRanks,finalRankLabels,stressValue,negativeStressStamp,resignationReason,retirementRecap} from './race-summary.mjs?v=office1';
import {cardArrivals,cardFlight,zeroBidBreak,wordTrapRecipient} from './card-arrival.mjs?v=trick-result1';
import {pressStamp,stampContacts,stampTimeline,stopStampPresses} from './stamp-motion.mjs?v=studio-ten1';
import {url as hostedUrl,publishableKey} from './config.js';
import {cardArt} from './scene.js?v=kwon-blessing1';
import {queueVoice,queueEpilogue,effectsTailMs,unlockSound,soundEnabled,canHearEffects,setSound,soundVolume,setVolume,previewSound,playSound,playStampContact,playInteractionSound,leaveCueMs,roomPlayerCount,soundForUpdate,musicVolume,setMusicVolume,onMusicChange,nextMusic,previousMusic,musicPosition,seekMusic,musicTracks,prefersInstrumentals,setInstrumentalPreference,musicExcluded,setMusicExcluded,selectMusic,toggleMusicPause,toggleEmployeeRecording,employeeRecordingPlaying,playTurnCall} from './sound.js?v=company-home42';
const url=['localhost','127.0.0.1','[::1]'].includes(location.hostname)?'':hostedUrl;
const $=id=>document.getElementById(id), entrance=$('entrance'), game=$('game');
const soundButton=$('sound-toggle'), volumeInput=$('sound-volume'), soundPreview=$('sound-preview');
const musicVolumes=['music','music-list'].map(id=>({
 input:$(id+'-volume'), value:$(id+'-value')
}));
const motionSetting=$('game-motion');
$('settlement').addEventListener('close',()=>{
 rankingStamps.cancel();
 contactSounds.cancel();
 stopStampPresses($('settlement'));
});
const gameMotionAllowed=()=>motionSetting.checked;
const gameMotionKey='resignation-king-game-motion';
motionSetting.checked=localStorage.getItem(gameMotionKey)!=='off';
function updateGameMotion(){
 document.documentElement.dataset.gameMotion=gameMotionAllowed()?'on':'off';
}
updateGameMotion();
motionSetting.onchange=()=>{
 localStorage.setItem(gameMotionKey,motionSetting.checked?'on':'off');
 syncGameMotion();
};
function syncGameMotion(){
 updateGameMotion();
 if(!gameMotionAllowed()){
  for(const {animation} of activeCardFlights.values())animation.cancel();
  activeCardFlights.clear();
  stopStampPresses(document.documentElement);
 }
}
const musicTrack=$('music-track'), musicNext=$('music-next'), musicPause=$('music-pause');
const musicDialog=$('music-list-dialog'), musicListOpen=$('music-list-open'), musicListStatus=$('music-list-status');
let musicSelection=0;
const instrumentals=$('instrumental-only');
instrumentals.checked=prefersInstrumentals();
instrumentals.onchange=()=>{
 setInstrumentalPreference(instrumentals.checked);
 renderMusicChoices();
};
const musicChoices=musicTracks.map(track=>{
 const row=el('li'), button=el('button');
 button.append(el('span',track.title));
 button.type='button';
 button.onclick=async()=>{
  const request=++musicSelection;
  musicListStatus.hidden=true;
  if(!await selectMusic(track.file)&&request===musicSelection){
   musicListStatus.textContent=employeeRecordingPlaying()?'녹음을 정지한 뒤 곡을 선택해 주세요.':musicVolume()?'이 곡을 재생할 수 없어요. 다시 시도해 주세요.':'배경음악 음량을 올리면 곡을 선택할 수 있어요.';
   musicListStatus.hidden=false;
  }
 };
 const label=el('label',undefined,'music-exclude');
 const exclude=el('input');exclude.type='checkbox';exclude.checked=musicExcluded(track.file);
 exclude.setAttribute('aria-label',track.title+' 랜덤 재생에서 제외');
 exclude.onchange=()=>setMusicExcluded(track.file,exclude.checked);
 label.append(exclude);
 row.append(button,label);$('music-list').append(row);
 return {file:track.file,instrumental:Boolean(track.instrumental),row,button};
});
function renderMusicChoices(){
 for(const choice of musicChoices)choice.row.hidden=choice.instrumental!==prefersInstrumentals();
}
renderMusicChoices();
const lyrics=createLyrics(musicDialog,musicPosition);
// Move the live player into the modal so it keeps the same clock, lyrics and seek handlers.
const musicPlayer=musicListOpen.closest('.music-player');
const playerHome=musicPlayer.parentElement, playerSibling=musicPlayer.nextSibling;
const musicPrevious=$('music-previous'), musicSeek=$('music-seek'), musicTime=$('music-time');
const previousLabel=musicPrevious.getAttribute('aria-label'), previousTitle=musicPrevious.title;
const nextTitle=musicNext.title;
function syncToolbarTitles(){
 const sheet=document.documentElement.dataset.skin==='sheet'&&musicPlayer.parentElement===playerHome;
 musicPrevious.title=sheet?'처음으로 · 더블클릭으로 이전 항목':musicDialog.contains(musicPlayer)?'이전 곡':previousTitle;
 musicPause.title=sheet?(musicPause.dataset.paused==='true'?'처리 계속':'처리 보류'):musicPause.getAttribute('aria-label');
 musicNext.title=sheet?'다음 항목':nextTitle;
}
new MutationObserver(syncToolbarTitles).observe(document.documentElement,{attributes:true,attributeFilter:['data-skin']});
musicListOpen.onclick=()=>{
 musicDialog.querySelector('.music-list-heading').after(musicPlayer);
 syncToolbarTitles();
 musicPrevious.setAttribute('aria-label','이전 곡');
 musicListStatus.hidden=true;musicDialog.showModal();
 lyrics.reveal();
 const visible=musicChoices.filter(({row})=>!row.hidden);
 const current=visible.find(({button})=>button.hasAttribute('aria-current'))??visible[0];
 (current?.button??instrumentals).focus();
};
musicDialog.onclose=()=>{
 playerHome.insertBefore(musicPlayer,playerSibling);
 syncToolbarTitles();
 musicPrevious.setAttribute('aria-label',previousLabel);
 musicListOpen.focus({preventScroll:true});
};
musicPause.onclick=toggleMusicPause;
let seekingMusic=false, musicClock;
function formatMusicTime(seconds){
 const whole=Math.floor(seconds);
 return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0');
}
function displayMusicTime(time,duration){
 lyrics.update(time);
 const total=Math.ceil(duration);
 const elapsed=time>=duration?total:time;
 const label=formatMusicTime(elapsed)+' / '+formatMusicTime(total);
 musicSeek.style.setProperty('--music-progress',100*time/duration+'%');
 const percent=Math.floor(100*time/duration)+'%';
 if(musicTime.dataset.progress!==percent)musicTime.dataset.progress=percent;
 if(musicTime.textContent!==label)musicTime.textContent=label;
 musicSeek.setAttribute('aria-valuetext',label);
}
function updateMusicPosition(){
 clearTimeout(musicClock);
 const position=musicPosition();
 musicSeek.disabled=musicPrevious.disabled=!position;
 if(seekingMusic&&position)return;
 if(!position)seekingMusic=false;
 musicSeek.max=position?.duration??0;
 musicSeek.value=position?.time??0;
 if(position){
  displayMusicTime(position.time,position.duration);
  if(musicPause.dataset.paused!=='true'){
   musicClock=setTimeout(updateMusicPosition,lyrics.nextDelay(position.time));
  }
 }else{
  lyrics.update(null);
  musicTime.dataset.progress='0%';
  musicTime.textContent='–:–– / –:––';
  musicSeek.removeAttribute('aria-valuetext');
  musicSeek.style.removeProperty('--music-progress');
 }
}
musicPrevious.onkeydown=event=>{
 if(event.key==='Enter'&&event.repeat)event.preventDefault();
};
musicPrevious.onclick=()=>{
 previousMusic(undefined,musicDialog.open);
 updateMusicPosition();
};
musicSeek.oninput=()=>{
 seekingMusic=true;
 displayMusicTime(Number(musicSeek.value),Number(musicSeek.max));
};
function commitMusicSeek(){
 seekMusic(Number(musicSeek.value));
 seekingMusic=false;
 updateMusicPosition();
}
musicSeek.onchange=commitMusicSeek;
musicSeek.onkeydown=event=>{
 const forward=event.key==='ArrowRight'||event.key==='ArrowUp';
 const backward=event.key==='ArrowLeft'||event.key==='ArrowDown';
 if((!forward&&!backward)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||seekingMusic)return;
 const position=musicPosition();
 if(!position)return;
 event.preventDefault();
 seekMusic(position.time+(forward?5:-5));
 updateMusicPosition();
};
function previewPointerSeek(event){
 const bounds=musicSeek.getBoundingClientRect();
 const inset=parseFloat(getComputedStyle(musicSeek).getPropertyValue('--music-thumb'))/2;
 const fraction=(event.clientX-bounds.left-inset)/Math.max(1,bounds.width-inset*2);
 const duration=Number(musicSeek.max);
 musicSeek.value=Math.min(1,Math.max(0,fraction))*duration;
 musicSeek.oninput();
}
musicSeek.onpointerdown=event=>{
 if(event.button!==0||!event.isPrimary||musicSeek.disabled)return;
 event.preventDefault();
 musicSeek.focus({preventScroll:true});
 musicSeek.setPointerCapture(event.pointerId);
 previewPointerSeek(event);
};
musicSeek.onpointermove=event=>{
 if(musicSeek.hasPointerCapture(event.pointerId)&&!musicSeek.disabled)previewPointerSeek(event);
};
musicSeek.onpointerup=event=>{
 if(!musicSeek.hasPointerCapture(event.pointerId)||musicSeek.disabled)return;
 previewPointerSeek(event);
 commitMusicSeek();
};
musicSeek.onpointercancel=musicSeek.onblur=()=>{
 seekingMusic=false;
 updateMusicPosition();
};
onMusicChange(({title,canSkip,muted,currentFile,paused,autoUnavailable})=>{
 lyrics.select(muted?undefined:musicTracks.find(track=>track.file===currentFile));
 const action=paused?'배경음악 계속 재생':'배경음악 일시정지';
 musicPause.dataset.paused=String(paused);
 musicPause.setAttribute('aria-label',action);
 syncToolbarTitles();
 for(const {file,button} of musicChoices){
  if(file===currentFile)button.setAttribute('aria-current','true');
  else button.removeAttribute('aria-current');
 }
 const label=title??(muted?'음악 꺼짐':autoUnavailable?'랜덤 재생할 곡 없음':'재생 대기');
 if(musicTrack.textContent!==label)musicTrack.textContent=label;
 musicTrack.title=label;
 musicNext.setAttribute('aria-disabled',String(!canSkip));
 seekingMusic=false;
 updateMusicPosition();
});
musicNext.onclick=nextMusic;
function showMusicVolume(){
 const level=musicVolume();
 for(const {input,value} of musicVolumes){
  input.value=level;
  value.textContent=level+'%';
  input.setAttribute('aria-valuetext',level+'%');
 }
}
showMusicVolume();
for(const {input} of musicVolumes){
 input.oninput=()=>{
  setMusicVolume(Number(input.value));
  showMusicVolume();
  musicListStatus.hidden=true;
  unlockSound();
 };
}
let readyCuePending=false;
function announceLobbyReady(delay=0){
 if(readyCuePending&&playSound('ready',delay))readyCuePending=false;
}
volumeInput.value=soundVolume();
volumeInput.oninput=()=>{
 setVolume(Number(volumeInput.value));
 if(!soundVolume())readyCuePending=false;
 showSoundSetting();
};
soundPreview.onclick=previewSound;
function showSoundSetting(){
 const active=soundEnabled();
 $('sound-value').textContent=soundVolume()+'%';
 soundPreview.disabled=!active||soundVolume()===0;
 soundButton.textContent=active?'효과음 켜짐':'효과음 꺼짐';
 soundButton.setAttribute('aria-pressed',String(active));
}
showSoundSetting();
soundButton.onclick=()=>{
 const enabled=!soundEnabled();
 if(!enabled)readyCuePending=false;
 setSound(enabled);
 showSoundSetting();
};
function unlockInteractionAudio(event){
 if(event.target.closest?.('#employee-recording,#music-pause,#music-previous,#music-seek'))return;
 unlockSound().then(()=>{announceLobbyReady();announceTurn()});
}
document.addEventListener('pointerdown',unlockInteractionAudio);
document.addEventListener('keydown',unlockInteractionAudio);
const recordingButton=$('employee-recording');
recordingButton.onclick=()=>toggleEmployeeRecording((playing,failed)=>{
 recordingButton.setAttribute('aria-pressed',String(playing));
 recordingButton.textContent=playing?'직원 녹음 정지':'결국 정신이 나가버린 직원';
 const status=$('employee-recording-status');
 status.hidden=!failed;
 if(failed)status.textContent='직원 녹음을 재생하지 못했어요.';
});
document.addEventListener('click',event=>{
 const control=event.target.closest('button,summary');
 if(!control||control.disabled)return;
 const cue=control.dataset.sound??(control.matches('summary')?(control.parentElement.open?'close':'open'):'tap');
 if(cue!=='none')playInteractionSound(cue);
},true);
document.addEventListener('change',event=>{
 if(event.target.matches('select,input[type=radio],#peer-review,#team-reward,#game-motion,#instrumental-only,.music-exclude input'))playInteractionSound('select');
});
document.addEventListener('cancel',()=>playSound('close'),true);
volumeInput.addEventListener('change',previewSound);
const symbols=['AI','수작업','간식','회의'], special=['연차','대표 직통 호출','업무 지시 캡처','기적의 칼퇴근','저한테 말씀 안 하셨는데요?','최종_진짜최종','그 건은 보류할게요','저희 회사가 하겠습니다','팀즈 좀 봐주세요','권영찬 선생님의 은총'];
const KWON_BLESSING_CARD=65;
const face=c=>c<52?symbols[Math.floor(c/13)]:special[faceIndexFor(c)-52];
const label=c=>face(c)+(c<52?' '+(c%13+1):'');
const workCards = [
 ['캔바','템플릿 선택'], ['블로그','글감 정리'], ['포토샵','배경 제거'],
 ['영상 편집','컷 편집'], ['캔바','카드뉴스 구성'], ['블로그','초안 작성'],
 ['포토샵','레이어 마스크'], ['영상 편집','자막 편집'], ['캔바','포스터 레이아웃'],
 ['블로그','제목·본문 퇴고'], ['포토샵','이미지 합성'], ['영상 편집','색 보정'],
 ['영상 편집','최종본 편집']
];
const isWork=card=>card>=13 && card<26;
const playedLabel=card=>isWork(card)?label(card)+' · '+workCards[card-13].join(' / '):label(card);
function el(tag,txt,cls){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e}
function faceIndexFor(card){return card<52?card:card<55?52:card<57?53:card<59?54:card-4}
function cardFace(node,card){
 const faceIndex=faceIndexFor(card);
 node.classList.add('card','playing-card');
 if(card>=52)node.classList.add('special-face');
 node.setAttribute('aria-label',playedLabel(card));
 node.dataset.sheetSuit=card<52?face(card):'예외';
 node.dataset.sheetValue=card<52?String(card%13+1):face(card);
 const image=el('img');image.alt='';image.src=cardArt[faceIndex];image.decoding='async';
 node.replaceChildren(image);
}
function btn(txt,action,disabled=false,cue){const b=el('button',txt);b.disabled=disabled;if(cue)b.dataset.sound=cue;b.onclick=()=>run(action);return b}
let client,token,s,channel,busy=false,polling=false;
const previewOnly=!url && location.hostname.endsWith('.github.io');
const key='office-'+location.pathname+'-'+url;
const avatarKey=key+'-avatar';
let chosenAvatar=null;
try{
 const savedAvatar=JSON.parse(localStorage.getItem(avatarKey));
 if(validAvatar(savedAvatar))chosenAvatar=Object.fromEntries(Object.keys(avatarOptions).map(option=>[option,savedAvatar[option]]));
}catch{}
const avatarLabels={gender:'성별 표현',hair:'헤어스타일',face:'얼굴형',glasses:'안경',hairColor:'머리색',outfit:'복장'};
const avatarInputs=Object.entries(avatarOptions).map(([option,values])=>{
 const field=el('label',avatarLabels[option]),select=el('select');
 select.setAttribute('aria-label',avatarLabels[option]);
 values.forEach((value,index)=>{const entry=el('option',value);entry.value=index;select.append(entry)});
 field.append(select);$('avatar-fields').append(field);
 return [option,select];
});
function avatarDraft(){
 return Object.fromEntries(avatarInputs.map(([option,select])=>[option,Number(select.value)]));
}
function updateAvatarPreview(){
 $('avatar-preview').replaceChildren(customPortrait(avatarDraft()));
}
function saveAvatar(value){
 chosenAvatar=value;
 if(value)localStorage.setItem(avatarKey,JSON.stringify(value));
 else localStorage.removeItem(avatarKey);
 $('open-avatar').textContent=value?'아바타 · 설정됨':'아바타 · 랜덤';
}
$('open-avatar').textContent=chosenAvatar?'아바타 · 설정됨':'아바타 · 랜덤';
$('open-avatar').onclick=()=>{
 const value=chosenAvatar??defaultAvatar;
 for(const [option,select] of avatarInputs)select.value=value[option];
 updateAvatarPreview();
 $('avatar-editor').showModal();
};
$('avatar-fields').onchange=updateAvatarPreview;
$('avatar-save').onclick=()=>{saveAvatar(avatarDraft());$('avatar-editor').close()};
$('avatar-random').onclick=()=>{saveAvatar(null);$('avatar-editor').close()};
const raceSpecialEffects={
 3:'일반 카드에 집니다. 내면 스트레스 −1.',
 4:'일반 카드에 집니다. 이 트릭에서 지고 비딩을 맞히면 라운드 정산에서 스트레스 −1. 패배형 카드만 나오면 먼저 낸 카드가 이길 수 있어요.',
 8:'패배형 카드예요. 이 트릭에서 지면 스트레스 −1, 이기면 스트레스 +1.',
};
const raceEventText=new Map();
const usesPressure=()=>!s||!!s.carryPressure;
const showingRace=()=>!s||s.exitRace;
function specialEffect(index,race){
 if(!s||s.cardRulesV2){
  if(index===3)return '이 트릭 전체를 무효로 해요. 카드는 소모하고 아무도 승수나 이 트릭의 효과를 얻지 않아요. 이 카드가 없었으면 이길 사람이 다음 트릭을 시작해요.';
  if(index===4)return '이 카드로 유효한 트릭에서 지고 1 이상 비딩을 했을 때, 정산 승수가 비딩보다 정확히 1 높으면 이번 비딩을 적중으로 인정해요. 라운드에 한 번만 적용해요.';
 }
 if(index===3&&(!s||s.noEscapePenalty))return '일반 카드에 집니다. 패배형 카드만 나오면 먼저 낸 카드가 이길 수 있어요.';
 if(index===9){
  const reduced=!s||s.phase==='lobby'||s.rebalancedBlessing;
  const deep=!s||s.deepGraceV1;
  const effect='이 트릭에서는 반드시 집니다. 라운드 정산 때 나를 제외한 재직자 모두에게 스트레스 '+(reduced&&!deep?'−1':'−2')+'. 비딩 결과와 무관하게 적용돼요. '+(deep?'이미 0 이하라도 최저 −6칸까지 내려가요.':s.balanceRulesV1?'이미 0 이하라면 그대로예요.':'최저 0칸이에요.');
  if(!s||s.specialCardsV3)return effect+' 게임마다 25% 확률로 예정된 라운드 중 한 곳에 한 장만 배분돼요.';
  return reduced?effect+' 라운드마다 50% 확률로 덱에 들어가요.':effect;
 }
 if(index===8&&(!s||s.specialCardsV3))return '패배형 카드예요. 유효한 트릭에서 지면 이번 라운드에 배분되지 않은 카드 목록을 나만 봐요. 확인하면 게임이 이어져요.';
 if(index===8 && race && (!s||s.teamsLossBonus))return '패배형 카드예요. 이 트릭에서 지면 나에게 스트레스 +1. 비딩 적중 시 정산에 반영해요. 이기면 추가 효과가 없어요.';
 return (race&&raceSpecialEffects[index])||specialRules[index];
}
const updatedEventArt={
 0:'./events/ai-absolutism-approved-portrait.webp',
 1:'./events/human-reasoning-approved-portrait.webp',
 2:'./events/good-mood-approved-portrait.webp',
 9:'./events/meeting-approved-faces.webp',
 10:'./events/autonomy-approved-redraw.webp',
 11:'./events/organization-approved-face.webp',
 14:'./events/today-deadline-approved-clock.webp',
 34:'./events/34.webp',
};
const sheetMode=()=>document.documentElement.dataset.skin==='sheet';
function sheetCardTable(label,columns){
 const table=el('table',undefined,'sheet-card-table');
 table.setAttribute('aria-label',label);
 const head=table.createTHead().insertRow();
 for(const title of columns){
  const cell=el('th',title);cell.scope='col';head.append(cell);
 }
 const body=table.createTBody();
 return {table,add(values){const row=body.insertRow();for(const text of values)row.append(el('td',text))}};
}
function showCatalogGroup(){
 const group=$('catalog-group').value;
 const grid=$('collected-cards');
 grid.replaceChildren();
 const isEvent=group==='event',isSpecial=group==='special';
 const sheet=sheetMode()?sheetCardTable('항목 사전',['번호','분류','항목','효과']):null;
 if(sheet)grid.append(sheet.table);
 const stressNote=showingRace()?' 보통 스트레스 효과는 비딩을 맞히면 적용돼요.':'';
 $('catalog-rule').textContent=isEvent?'라운드마다 이벤트 한 장을 공개해요.'+stressNote:
  isSpecial?'특수 카드는 선도 수트와 관계없이 낼 수 있어요.'+(showingRace()?' 보통 스트레스 효과는 비딩 적중 시 반영돼요. 〈권영찬 선생님의 은총〉은 예외예요.':''):
  '보통 선도 수트 중 숫자가 가장 높은 카드가 이겨요. 으뜸패는 다른 수트의 일반 카드를 이겨요. 이벤트에 따라 달라져요.';
 const count=isEvent?events.length-1:isSpecial?special.length:13;
 for(let slot=0;slot<count;slot++){
  const i=isEvent&&slot===14&&(!s||s.outcomesV1)?34:slot;
  const eventEntry=events[i];
  const card=Number(group)*13+i;
  const title=isEvent?eventEntry[0]:isSpecial?special[i]:playedLabel(card);
  const revisedText=((!s||s.fullBidRewardV1)?fullBidRewardCatalog[i]:null)??((!s||s.bidRewardV1)?bidRewardCatalog[i]:null)??((!s||s.balanceRulesV1)?balanceRulesCatalog[i]:null)??((!s||s.cardRulesV2)?cardRulesV2Catalog[i]:null)??((!s||s.rebalancedEvents)?rebalancedRaceEvents[i]:null);
  const effect=isEvent?((s?.event?.id===i?s.event.text:null)||revisedText||(showingRace()&&(raceEventText.get(usesPressure())??(usesPressure()?raceEvents:legacyRaceEvents))[i])||eventEntry[1]):isSpecial?specialEffect(i,showingRace()):symbols[Number(group)]+' 수트 · 숫자 '+(i+1);
  if(sheet){
   sheet.add([String(slot+1),isEvent?'공지':isSpecial?'예외':face(card),title,stressText(effect)]);
   continue;
  }
  const item=el('article');
  const art=el('img');
  art.alt='';art.loading='lazy';
  art.src=isEvent?(updatedEventArt[i]||'./events/'+i+'.webp?v='+(i===32?'leave-empty-seats1':'leave-laptop1')):cardArt[isSpecial?52+i:card];
  item.append(art,isEvent?eventTitle('h3',i,title):el('h3',title));
  if((isEvent&&eventFlavor[i])||isSpecial)item.append(el('p',isEvent?eventFlavor[i]:specialFlavor[i],'card-flavor'));
  item.append(el('p',stressText(effect)));grid.append(item);
 }
}
$('catalog-group').querySelector('option[value="event"]').textContent='회사 이벤트 · '+(events.length-1)+'종';
$('catalog-group').querySelector('option[value="special"]').textContent='특수 카드 · '+special.length+'종';
$('catalog-group').onchange=showCatalogGroup;
$('open-collection').onclick=async()=>{
 const pressure=usesPressure();
 const dialog=$('collection');
 showCatalogGroup();
 dialog.showModal();
 if(showingRace()&&!raceEventText.has(pressure)&&!previewOnly){
  try{
   await ready;
   raceEventText.set(pressure,(await request({type:'race-guide',legacyPressure:!pressure})).events);
   if(dialog.open&&usesPressure()===pressure)showCatalogGroup();
  }
  catch{/* The catalog already includes the matching rule text. */}
 }
};
const idleStorageKey=key+'-idle-disconnected';
let idleDisconnected=sessionStorage.getItem(idleStorageKey)==='yes', idleLeaving=false;
let lastLobbyActivity=Date.now();
let invite=new URL(location.href).searchParams.get('room')?.toUpperCase();
$('nick').value=localStorage.getItem(key+'-name')||'';
$('invite').hidden=!invite;
const nickInput=$('nick');
const aliasNotice=$('public-nick-note');
const aliasKey=key+'-presence-consent', roomKey=key+'-room';
let disconnectPresence, notifyRoomCreated, updatePresence;
function publicAliasPreference(){
 try{return localStorage.getItem(aliasKey)??sessionStorage.getItem(aliasKey)}
 catch{return ''}
}
function showAliasNotice(){
 const disclosure='별명은 로비 접속 목록에 공개됩니다.';
 aliasNotice.textContent=confirmedNickname()?disclosure+' 별명 확인 완료.':disclosure+' 입력 후 확인을 누르세요.';
}
let sharedAlias=gameAlias(publicAliasPreference());
let roomInAnotherTab=false;
if(sharedAlias)nickInput.value=sharedAlias;
showAliasNotice();

function publishPresence(){
 if(!updatePresence)return;
 if(!s){
  updatePresence(roomInAnotherTab?'hidden':'main',sharedAlias);
  return;
 }
 const player=s.players[s.me];
 if(s.spectating||!player||player.left||player.out||player.bot||s.phase==='end'||s.timedOut){
  updatePresence('hidden');
 }else if(s.phase==='lobby'){
  updatePresence('room',sharedAlias);
 }else{
  updatePresence('playing');
 }
}
function confirmedNickname(){
 const name=gameAlias(nickInput.value);
 return name&&name===sharedAlias?name:'';
}
function confirmNickname(){
 const value=gameAlias(nickInput.value);
 if(!value){
  error('게임 별명을 1~12자로 입력해 주세요.');
  nickInput.focus();
  return;
 }
 try{
  localStorage.setItem(aliasKey,value);
  sharedAlias=value;
  error('');
 }catch{
  sharedAlias='';
  error('공개 별명 설정을 저장하지 못했어요. 브라우저 저장소를 확인해 주세요.');
 }
 showAliasNotice();
 refreshFeedback();
 publishPresence();
 if(s?.phase==='lobby'&&s.me===0)startHeartbeat();
}
$('confirm-nick').onclick=confirmNickname;
nickInput.addEventListener('input',showAliasNotice);
nickInput.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.isComposing||event.keyCode===229)return;
 event.preventDefault();
 confirmNickname();
});
window.addEventListener('storage',event=>{
 if(event.key===aliasKey||event.key===null){
  sharedAlias=event.key===null?'':gameAlias(event.newValue);
  if(sharedAlias)nickInput.value=sharedAlias;
  showAliasNotice();
  refreshFeedback();
  publishPresence();
  if(s?.phase==='lobby'&&s.me===0)startHeartbeat();
  return;
 }
 if(event.key!==roomKey)return;
 roomInAnotherTab=!!event.newValue;
 publishPresence();
});

const presenceDialog=$('presence-dialog');
let presenceSnapshot, presencePage=0, roomLobbyLabel='로비 ···';
function renderPresencePage(){
 const groups=presenceSnapshot?.aliases;
 const entries=groups?[...groups.main.map(name=>['메인 대기',name]),...groups.room.map(name=>['대기방',name])]:[];
 const pages=Math.max(1,Math.ceil(entries.length/4));
 presencePage=Math.min(presencePage,pages-1);
 $('presence-summary').textContent=$('presence-counts').textContent;
 const list=$('presence-aliases');list.replaceChildren();
 for(const [group,name] of entries.slice(presencePage*4,presencePage*4+4)){
  const row=el('li');row.append(el('span',group),el('strong',name));list.append(row);
 }
 if(groups&&!entries.length)list.append(el('li','공개한 대기 별명이 없어요.'));
 $('presence-pages').hidden=pages===1;
 $('presence-page').textContent=(presencePage+1)+' / '+pages;
 $('presence-prev').disabled=presencePage===0;
 $('presence-next').disabled=presencePage===pages-1;
}
function openPresence(){
 presencePage=0;renderPresencePage();presenceDialog.showModal();
}
$('lobby-presence').onclick=openPresence;
$('presence-prev').onclick=()=>{presencePage--;renderPresencePage()};
$('presence-next').onclick=()=>{presencePage++;renderPresencePage()};
presenceDialog.onclose=()=>{const trigger=s?$('room-lobby-count'):$('lobby-presence');trigger?.focus({preventScroll:true})};
function renderPresence(summary,state){
 presenceSnapshot=summary;
 roomLobbyLabel=summary?'로비 '+summary.main+'명':'로비 확인 불가';
 const roomCount=$('room-lobby-count');
 if(roomCount)roomCount.textContent=roomLobbyLabel;
 $('presence-counts').textContent=summary
  ? '접속 '+(summary.main+summary.room+summary.playing)+'명 · 메인 대기 '+summary.main+'명 · 대기방 '+summary.room+'명 · 경기 중 '+summary.playing+'명'
  : state==='unsupported'?'이 환경에서는 접속 현황을 표시할 수 없어요.':'접속 현황을 확인할 수 없어요.';
 if(presenceDialog.open)renderPresencePage();
}

async function startPresence(restored){
 if(idleDisconnected)return;
 try{
  await ready;
  if(!client){renderPresence(null,'unsupported');return}
  await restored;
  if(idleDisconnected||updatePresence)return;
  const idKey=key+'-presence-id';
  function getPresenceId(){
   const id=localStorage.getItem(idKey)||crypto.randomUUID();
   localStorage.setItem(idKey,id);
   return id;
  }
  const id=navigator.locks?await navigator.locks.request(idKey,getPresenceId):getPresenceId();
  if(idleDisconnected||updatePresence)return;
  ({update:updatePresence,notifyRoomCreated,disconnect:disconnectPresence}=connectLobbyPresence(client,id,renderPresence,scheduleDirectoryRefresh));
  publishPresence();
 }catch{
  renderPresence(null,'unavailable');
 }
}

function error(msg){$('error').textContent=msg}
let copyNoticeTimer;
error(sessionStorage.getItem(key+'-notice')||'');sessionStorage.removeItem(key+'-notice');
async function run(fn){if(busy)return;busy=true;error('');try{await fn()}catch(e){playSound('blocked');error(e.message);if(s)await refresh()}finally{busy=false}}
async function setup(){
 if(previewOnly){
  for(const id of ['nick','create','invite','reload-rooms'])$(id).disabled=true;
  $('rooms').textContent='온라인 방은 서버 연결 준비 중입니다. 게임 방법을 먼저 살펴보세요.';
  return;
 }
 if(url){
  await new Promise((ok,no)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/dist/umd/supabase.min.js';script.onload=ok;script.onerror=()=>no(Error('Supabase 연결 모듈을 불러오지 못했습니다.'));document.head.append(script)});
  client=window.supabase.createClient(url,publishableKey);
 }
 async function loadSession(){
  token=localStorage.getItem(key+'-token');
  if(token)return;
  if(!client)return newSession();
  const r=await client.functions.invoke('game',{body:{type:'session'}});
  if(r.error)throw r.error;
  token=r.data.token;localStorage.setItem(key+'-token',token);
 }
 if(navigator.locks)await navigator.locks.request(key+'-session',loadSession);
 else await loadSession();
}
async function newSession(){const r=await fetch('./api/session',{method:'POST'});if(!r.ok)throw Error('로컬 서버로 실행하거나 배포 연결을 설정하세요.');token=(await r.json()).token;localStorage.setItem(key+'-token',token)}
let roomPeers, verifyPeerSnapshot, peerTag, peerRefreshTimer, peerRefreshVersion;
let peerAppliedVersion=0, measuredPeerVersion=0, peerMetrics=[0,0,0];
const peerMetricsEnd=Date.parse('2026-12-11T15:00:00Z');
function measurePeer(index){
 if(Date.now()>=peerMetricsEnd)return;
 if(heartbeat)heartbeat.postMessage({peerMetric:index});
 else peerMetrics[index]++;
}
function measureSkippedRead(version){
 if(version===peerAppliedVersion&&version>measuredPeerVersion){
  measuredPeerVersion=version;
  measurePeer(2);
 }
}
const roomChanges=new Set(['bot-add','bot-remove','start','bid','revise-bid','choose','play','next','chat','retirement-open','retirement-vote','confirm-teams-review']);
async function request(a){
 a={...a,cardRulesV2:true,balanceRulesV1:true,agreedRetirementV1:true,allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true,specialCardsV3:true,outcomesV1:true};
 if(['create','rematch','join','recover'].includes(a.type))a={...a,lobbyIdleV1:true};
 if(['create','rematch','join','recover','spectate','lobby-chat-send','feedback-submit'].includes(a.type))
  a={...a,roomRelease:2,confirmedNickname:confirmedNickname()};
 if(a.type==='feedback-list'||a.type==='feedback-delete')a={...a,confirmedNickname:confirmedNickname()};
 if(a.type==='pulse'||a.type==='spectate'||a.type==='read')a={...a,presenceV2:true,...(a.type==='pulse'?{publicRoomAlias:sharedAlias}:{})};
 if(client){
  if(peerSyncAvailable&&(a.code||a.type==='create')){
   a={...a,peerSync:true,peerKey:!s||a.type==='rematch',peerPublish:roomPeers?.connected===true&&roomChanges.has(a.type)};
  }
  if(a.code&&Date.now()<peerMetricsEnd&&peerMetrics.some(Boolean)){
   a={...a,peerMetrics};
   peerMetrics=[0,0,0];
  }
  const {data,error:err}=await client.functions.invoke('game',{body:a,headers:{'x-office-session':token}});
  if(err){const info=await err.context?.json?.().catch(()=>null);throw Error(info?.error||err.message)}return data;
 }
 async function post(){return fetch('./api/game',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(a)})}
 let r=await post();
 if(r.status===401){await newSession();r=await post()}
 const data=await r.json();if(!r.ok)throw Error(data.error);return data;
}
const modeName=mode=>mode==='short'?'단축':'정식';
function updateGuideGoal(race,pressure,allBidMiss=true,rebalancedBlessing=true,bidErrorPenalty=true,bidReward=true,fullBidReward=true,deepGrace=true,specialCardsV3=true){
 $('guide-special-cards-v3').hidden=!specialCardsV3;
 $('guide-race-full-bid-reward').hidden=!fullBidReward;
 $('guide-race-bid-reward').hidden=!bidReward||fullBidReward;
 $('guide-race-legacy-cap').hidden=bidReward;
 $('guide-blessing-amount').textContent=deepGrace||!rebalancedBlessing?'2':'1';
 $('guide-blessing-floor').textContent=deepGrace?'이미 0 이하라도 최저 −6칸까지 내려가요.':'이미 0 이하라면 그대로예요.';
 $('guide-full-bid-floor').textContent=deepGrace?'−6':'−5';
 $('guide-race-bid-error').hidden=!bidErrorPenalty||bidReward;
 $('guide-race-all-bid-miss').hidden=!allBidMiss||bidErrorPenalty;
 $('guide-race-legacy-bid-miss').hidden=allBidMiss;
 $('guide-race-scoring').hidden=!race;
 $('guide-pressure').hidden=!pressure;
 $('guide-race-penalty').hidden=!!pressure;
 document.querySelectorAll('[data-survival-guide]').forEach(section=>{section.hidden=!!race});
 $('guide-score-intro').textContent=race?'3~6명이 플레이해요. 스트레스는 라운드 정산에서 바뀌어요.':'3~6명이 플레이해요. 스트레스는 라운드 정산에서 적용돼요.';
}
function updateRoomGuide(state){
 updateGuideGoal(state.exitRace,state.carryPressure,state.allBidMissV1===true,state.phase==='lobby'||state.rebalancedBlessing===true,state.bidErrorPenaltyV1===true,state.bidRewardV1===true,state.fullBidRewardV1===true,state.deepGraceV1===true,state.specialCardsV3===true);
 const rounds=state.maxRounds??(state.mode==='short'?5:10);
 const stress=state.stressLimit??(state.round>0?10:state.mode==='short'?3:5);
 $('guide-mode-options').hidden=true;
 $('guide-mode-title').textContent='이 방의 경기 기준';
 $('guide-room-profile').hidden=false;
 $('guide-room-mode').textContent=modeName(state.mode)+' 모드 · '+(state.exitRace?'먼저 퇴사하기':'생존 규칙');
 $('guide-round-limit').textContent='최대 '+rounds+'라운드';
 $('guide-stress-limit').textContent=state.exitRace?'스트레스 '+stress+'칸에 먼저 도달하면 우승':'스트레스 '+stress+' 이상이면 퇴사';
 if(state.phase==='lobby'&&state.exitRace&&state.balanceRulesV1){
  const goals=state.mode==='short'?'3~4인은 4칸, 5~6인은 5칸':'3~4인은 6칸, 5~6인은 7칸';
  $('guide-stress-limit').textContent+=' · 시작할 때 '+goals+'으로 확정해요. (AI 포함, 관전자 제외)';
 }
 const hand=$('guide-room-hand');
 hand.hidden=!state.round||!state.trickCount;
 if(!hand.hidden)hand.textContent='이번 라운드 손패 '+state.trickCount+'장';
}
const roomPollMs=url?5_000:800, realtimeQuietMs=20_000;
let skipRoomMotion=false, roomExitVersion=0;
let heartbeat, synchronizedAt=0, roomRealtime=false, roomUpdatePending=false, pendingForcedRefresh=false;
function playerCall(state,seat){
 return state?.phase==='bid'?state.bidCalls?.[seat]:state?.phase==='teams-review'?state.teamsReviewCalls?.[seat]:
  state?.phase==='play'&&state.turnCall?.seat===seat?state.turnCall:undefined;
}
const agreedRetirementTitle='합의 퇴근으로 게임이 종료됐습니다';
const retirementStopReasons={
 opposed:'반대가 있어 투표가 끝났어요.',
 expired:'시간 안에 전원 응답하지 않아 투표가 끝났어요.',
 changed:'재직자 구성이 바뀌어 투표가 끝났어요.'
};
let retirementBallotPending;
function retirementTimeLeft(until){
 return Math.max(0,Math.ceil((until-s.serverNow-performance.now()+synchronizedAt)/1000));
}
function updateRetirementClock(){
 if(!s?.retirementVote)return;
 const seconds=retirementTimeLeft(s.retirementVote.until);
 for(const label of document.querySelectorAll('[data-retirement-timer]')){
  const text=seconds?seconds+'초 남음':'투표 마감';
  if(label.textContent!==text)label.textContent=text;
 }
 for(const button of document.querySelectorAll('[data-retirement-ballot]')){
  button.disabled=!seconds||retirementBallotPending===s.retirementVote.id;
 }
}
function retirementVotePanel(state){
 const vote=state.retirementVote;
 if(!vote)return null;
 const strip=el('section',undefined,'retirement-vote-strip');
 strip.setAttribute('aria-label','합의 퇴근 투표');
 const label=el('div',undefined,'retirement-vote-label');
 const timer=el('small');timer.dataset.retirementTimer='';
 label.append(el('strong','합의 퇴근'),el('small','찬성 '+vote.yes.length+'/'+vote.voters.length),timer);
 strip.append(label);
 if(!vote.voters.includes(state.me))return strip;
 if(vote.yes.includes(state.me)){strip.append(el('small','찬성 완료'));return strip}
 const actions=el('div',undefined,'retirement-vote-actions');
 for(const [title,agree] of [['찬성',true],['반대',false]]){
  const button=btn(title,async()=>{
   if(s?.code!==state.code||s.retirementVote?.id!==vote.id||retirementBallotPending===vote.id)return;
   retirementBallotPending=vote.id;updateRetirementClock();
   try{await action('retirement-vote',{id:vote.id,agree});}
   finally{retirementBallotPending=undefined;updateRetirementClock();}
  },false,'none');
  button.dataset.retirementBallot='';
  button.setAttribute('aria-label','합의 퇴근 '+title);
  actions.append(button);
 }
 strip.append(actions);
 return strip;
}
function showRetirementConfirmation(settings,contents,code){
 if(s?.code!==code||s.retirementVote||s.phase==='end'){settings.close();return}
 const confirm=btn('찬성하고 투표 시작',async()=>{
  settings.close();
  if(s?.code===code)await action('retirement-open');
 },false,'none');
 contents.replaceChildren(
  el('p','20초 안에 재직자 전원이 찬성하면 경기를 끝내요. 투표를 열면 내 찬성도 함께 제출돼요.','retirement-vote-confirm'),
  btn('취소',()=>settings.close(),false,'none'),confirm);
 confirm.focus();
}
function updateCountdown(){
 updateRetirementClock();
 const now=s?.serverNow+performance.now()-synchronizedAt;
 for(const button of game.querySelectorAll('.turn-call-button:disabled')){
  const call=playerCall(s,Number(button.dataset.callSeat));
  if(call&&now-call.at>=15_000)button.disabled=false;
 }

 for(const label of game.querySelectorAll('[data-reconnect-seat]')){
  const wait=s?.waiting?.find(p=>String(p.seat)===label.dataset.reconnectSeat);
  label.hidden=!wait;
  if(wait){
   const now=s.serverNow+performance.now()-synchronizedAt;
   label.textContent='연결 끊김 · 재접속 가능 시간 '+Math.max(0,Math.ceil((wait.until-now)/1000))+'초';
  }
 }
}
function startHeartbeat(){
 heartbeat??=new Worker(new URL('./heartbeat.js?v=office-chat1',import.meta.url));
 heartbeat.onmessage=({data})=>{if(s?.code===data.code)accept(data)};
 const endpoint=client?url+'/functions/v1/game':new URL('./api/game',location.href).href;
 const headers={'Content-Type':'application/json',...(client?{apikey:publishableKey,'x-office-session':token}:{Authorization:'Bearer '+token})};
 heartbeat.postMessage({code:s.code,endpoint,headers,spectating:s.spectating,lobbyInteractionAt:s.phase==='lobby'?lastLobbyActivity:undefined,publicRoomAlias:sharedAlias,peerSync:!!client&&peerSyncAvailable});
}
function lobbyPages(list,{newestLast=false}={}){
 const nav=el('nav',undefined,'lobby-pager lobby-pager-empty');
 nav.setAttribute('aria-label',(list.getAttribute('aria-label')??'방 목록')+' 페이지');
 const previous=btn('이전',()=>{page--;show()},true),next=btn('다음',()=>{page++;show()},true);
 const counter=el('span');counter.setAttribute('aria-live','polite');
 nav.append(previous,counter,next);
 list.after(nav);
 let rows=[...list.children], pages=[], page=0, scheduled=0, enabled=true;
 function show(){
  const visible=pages[page]??[];
  list.replaceChildren(...(newestLast?[...visible].reverse():visible));
  nav.classList.toggle('lobby-pager-empty',pages.length<=1);
  previous.disabled=page===0;
  next.disabled=page>=pages.length-1;
  counter.textContent=(page+1)+' / '+Math.max(1,pages.length);
 }
 function reflow(){
  scheduled=0;
  if(!enabled||!list.clientHeight||!list.clientWidth)return;
  const anchor=page>0?pages[page]?.[0]?.dataset.entry:undefined;
  const css=getComputedStyle(list), gap=parseFloat(css.rowGap)||0;
  const available=list.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
  list.replaceChildren(...rows);
  const measured=rows.map(row=>row.getBoundingClientRect().height);
  pages=[];
  let current=[], height=0;
  for(const [index,row] of rows.entries()){
   const rowHeight=measured[index];
   if(current.length&&height+gap+rowHeight>available+.5){
    pages.push(current);current=[];height=0;
   }
   height+=rowHeight+(current.length?gap:0);
   current.push(row);
  }
  if(current.length)pages.push(current);
  const anchored=anchor===undefined?-1:pages.findIndex(group=>group.some(row=>row.dataset.entry===anchor));
  page=anchored<0?Math.max(0,Math.min(page,pages.length-1)):anchored;
  show();
 }
 function schedule(){
  if(enabled&&!scheduled)scheduled=requestAnimationFrame(reflow);
 }
 const observer=new ResizeObserver(schedule);
 observer.observe(list);
 document.fonts?.ready.then(schedule);
 return {
  update(entries,reset=false){
   rows=entries;
   if(reset||!rows.length)page=0;
   if(!rows.length){pages=[];show()}
   else schedule();
  },
  disable(){enabled=false;observer.disconnect();nav.hidden=true},
  enable(){enabled=true;observer.observe(list);nav.hidden=false;schedule()},
  enable(){enabled=true;observer.observe(list);nav.hidden=false;schedule()},
 };
}
const roomsPager=lobbyPages($('rooms'));
const notesPager=lobbyPages($('feedback-notes'));
const lobbyChatPager=lobbyPages($('lobby-chat-log'),{newestLast:true});
const lobbyTabButtons=[...entrance.querySelectorAll('[data-lobby-tab]')];
for(const button of lobbyTabButtons)button.onclick=()=>{
 entrance.dataset.lobbyView=button.dataset.lobbyTab;
 for(const tab of lobbyTabButtons)tab.setAttribute('aria-pressed',String(tab===button));
 refreshVisibleLobby();
};
const lobbyGuide=$('lobby-guide'),guideContent=$('lobby-guide-page');
let guidePage=0,guidePages=[];
function showLobbyGuide(){
 guideContent.replaceChildren(guidePages[guidePage]);
 guideContent.scrollTop=0;
 $('lobby-guide-counter').textContent=(guidePage+1)+' / '+guidePages.length;
 $('lobby-guide-prev').disabled=guidePage===0;
 $('lobby-guide-next').disabled=guidePage>=guidePages.length-1;
}
function paginateLobbyGuide(){
 if(!lobbyGuide.open||!guideContent.clientHeight)return;
 const topics=document.querySelectorAll('#room-layout .game-guide > section:not([hidden])');
 const pages=[];
 function startPage(title){
  const page=el('section');
  page.append(el('h3',title));
  guideContent.replaceChildren(page);
  return page;
 }
 for(const topic of topics){
  const title=topic.querySelector('h3').textContent;
  let page=startPage(title);
  for(const original of topic.children){
   if(original.tagName==='H3'||original.hidden)continue;
   const blocks=original.matches('ol,ul')?Array.from(original.children,(item,index)=>{
    const list=original.cloneNode(false);
    if(original.tagName==='OL')list.start=original.start+index;
    list.append(item.cloneNode(true));
    return list;
   }):[original.cloneNode(true)];
   for(const block of blocks){
    for(const node of [block,...block.querySelectorAll('[id]')])node.removeAttribute('id');
    page.append(block);
    if(guideContent.scrollHeight>guideContent.clientHeight+1&&page.children.length>2){
     block.remove();
     pages.push(page);
     page=startPage(title);
     page.append(block);
    }
   }
  }
  pages.push(page);
 }
 guidePages=pages;
 guidePage=Math.min(guidePage,guidePages.length-1);
 showLobbyGuide();
}
new ResizeObserver(paginateLobbyGuide).observe(guideContent);
$('open-lobby-guide').onclick=()=>{
 guidePage=0;
 lobbyGuide.showModal();
 paginateLobbyGuide();
};
$('lobby-guide-prev').onclick=()=>{guidePage--;showLobbyGuide()};
$('lobby-guide-next').onclick=()=>{guidePage++;showLobbyGuide()};
const mobileChat=$('mobile-chat'), mobileChatToggle=$('mobile-chat-toggle');
const mobileChatTabs=mobileChat.querySelector('.mobile-chat-tabs');
const mobileChatViewport=matchMedia('(max-width:760px)');
let selectedChat='lobby';
function showMobileChatTab(channel){
 selectedChat=channel;
 mobileChat.dataset.channel=channel;
 for(const button of mobileChatTabs.querySelectorAll('button')){
  button.setAttribute('aria-pressed',String(button.dataset.chat===channel));
 }
 if(channel==='lobby')refreshLobbyChat(true);
 const log=$(channel==='room'?'chat-log':'lobby-chat-log');
 log.scrollTop=log.scrollHeight;
}
mobileChatToggle.onclick=()=>{
 const body=$('mobile-chat-body'), inRoom=!$('chat-stack').hidden;
 if(inRoom)body.append($('room-chat'));
 body.append($('lobby-chat'));
 lobbyChatPager.disable();
 mobileChatTabs.hidden=!inRoom;
 mobileChat.showModal();
 renderCachedLobbyChat();
 mobileChatToggle.setAttribute('aria-expanded','true');
 showMobileChatTab(inRoom?selectedChat:'lobby');
};
mobileChatTabs.onclick=event=>{
 const button=event.target.closest('button[data-chat]');
 if(button)showMobileChatTab(button.dataset.chat);
};
mobileChat.onclose=()=>{
 if(mobileChat.open)return;
 const stack=$('chat-stack');
 stack.prepend($('room-chat'));
 if(stack.hidden){
  entrance.querySelector('.feedback-board').before($('lobby-chat'));
  lobbyChatPager.enable();
 }
 else stack.append($('lobby-chat'));
 renderCachedLobbyChat();
 mobileChatToggle.setAttribute('aria-expanded','false');
};
mobileChatViewport.addEventListener('change',event=>{
 if(!event.matches&&mobileChat.open&&(!s||s.phase==='lobby'))mobileChat.close();
 if(event.matches&&entrance.dataset.lobbyView==='chat')lobbyTabButtons[0].click();
});
const chatCursors=new Map();
function renderCachedLobbyChat(){
 const log=$('lobby-chat-log'), recent=chatCursors.get(log);
 if(recent?.messages)appendMessages(log,recent.messages,recent.revision,true);
}
function sheetReader(title,text){
 const open=el('button',undefined,'sheet-reader');
 open.type='button';
 open.ariaLabel=title+' 원문 보기';
 open.ariaHasPopup='dialog';
 open.onclick=()=>{
  const dialog=$('sheet-detail'),body=dialog.querySelector('p');
  $('sheet-detail-title').textContent=title;
  body.textContent=text;
  const source=open.closest('li')?.querySelector('.delete-note:not([hidden]):enabled');
  const remove=dialog.querySelector('button[type=button]');
  remove.hidden=!source;
  remove.onclick=()=>{
   dialog.close();
   if(source?.isConnected&&!source.hidden)source.click();
  };
  dialog.onclose=()=>{remove.onclick=null;body.textContent=''};
  dialog.showModal();
  body.scrollTop=0;
 };
 return open;
}
function appendMessages(log,messages,revision,sent=false){
 const previous=chatCursors.get(log);
 if(previous && revision<previous.revision)return;
 const last=messages.at(-1)?.id??0;
 const first=messages[0]?.id??0;
 const inLobby=log.id==='lobby-chat-log'&&!entrance.hidden&&!mobileChat.open;
 if(previous && previous.first===first && previous.last===last && previous.inLobby===inLobby){
  previous.revision=revision;
  return;
 }
 chatCursors.set(log,{first,last,revision,inLobby});
 const pinned=log.scrollHeight-log.scrollTop-log.clientHeight<28;
 const oldTop=log.scrollTop;
 const rows=messages.map(message=>{
  const line=el('p');
  line.dataset.entry=String(message.id);
  const author=el('strong',message.name+(message.spectator?' · 입사 예정자':''));
  if(message.bot)author.append(el('b','AI','bot-badge'));
  line.append(author,el('span',message.text));
  if(log.id==='lobby-chat-log')line.append(sheetReader('공용 메모 · '+message.name,message.text));
  return line;
 });
 if(!rows.length)rows.push(el('p','아직 메시지가 없어요.','chat-empty'));
 if(inLobby)lobbyChatPager.update(rows.reverse(),sent);
 else{
  log.replaceChildren(...rows);
  log.scrollTop=pinned?log.scrollHeight:oldTop;
 }
 if(log.id==='lobby-chat-log')chatCursors.get(log).messages=messages;
 if(!sent&&previous&&last>previous.last)playSound('chat');
}
let readingLobbyChat=false, quietChatReads=0, nextChatRead=0;
async function refreshLobbyChat(immediate=false){
 if(idleDisconnected||previewOnly||readingLobbyChat||(document.hidden&&!canHearEffects())||!$('lobby-chat').getClientRects().length)return;
 const now=Date.now();
 if(!immediate&&now<nextChatRead)return;
 readingLobbyChat=true;
 try{
  await ready;
  const {messages,version}=await request({type:'lobby-chat-read'});
  const log=$('lobby-chat-log'), previous=chatCursors.get(log);
  const unchanged=previous?.revision===version&&previous.first===(messages[0]?.id??0);
  quietChatReads=unchanged&&!immediate?quietChatReads+1:0;
  nextChatRead=quietChatReads>=3?now+10000:0;
  appendMessages(log,messages,version);
 }catch(error){
  nextChatRead=now+10000;
  const log=$('lobby-chat-log');
  if(!chatCursors.has(log))lobbyChatPager.update([el('p',error.message)]);
 }finally{readingLobbyChat=false;}
}
$('lobby-chat-form').onsubmit=async event=>{
 event.preventDefault();
 const input=$('lobby-chat-input'),button=event.currentTarget.querySelector('button');
 if(idleDisconnected)return;
 const alert=$('lobby-chat-error'),name=confirmedNickname(),text=input.value.trim();
 if(!text||button.disabled)return;
 if(!name){playSound('blocked');alert.textContent='먼저 게임 별명을 입력하고 확인해 주세요.';nickInput.focus();return;}
 button.disabled=true;alert.textContent='';
 try{
  await ready;
  const {messages,version}=await request({type:'lobby-chat-send',name,value:text});
  quietChatReads=0;
  nextChatRead=0;
  appendMessages($('lobby-chat-log'),messages,version,true);
  playSound('chat-send');
  localStorage.setItem(key+'-name',name);
  if(input.value.trim()===text)input.value='';
 }catch(error){playSound('blocked');alert.textContent=error.message}
 finally{button.disabled=false}
};
// Keep the authoritative log intact. Only the visible AI lines wait for
// the card, ink and settlement cues; human messages always pass through.
const botChatQueue=new Map();
let botChatTimer,botChatLast=0,botChatSeen=0,botChatRoom;
function resetBotChat(){
 clearTimeout(botChatTimer);
 botChatQueue.clear();
 botChatLast=botChatSeen=0;
 botChatRoom=undefined;
}
function visibleChat(messages){
 return messages.filter(m=>!botChatQueue.has(m.id));
}
function releaseBotChat(){
 const entry=botChatQueue.values().next().value;
 if(!entry||s?.code!==botChatRoom)return;
 const now=performance.now();
 const remaining=effectsTailMs();
 if(remaining>0)entry.due=Math.max(entry.due,now+remaining+(entry.settled?800:350));
 const wait=Math.max(entry.due,botChatLast?botChatLast+2500:0)-now;
 if(wait>0){
  botChatTimer=setTimeout(releaseBotChat,Math.ceil(wait));
  return;
 }
 botChatQueue.delete(entry.id);
 if(s.chat?.some(m=>m.id===entry.id)){
  // A later human line may already be visible. Repaint even if the last
  // ID is unchanged, without replaying that human's notification.
  const log=$('chat-log');
  chatCursors.delete(log);
  appendMessages(log,visibleChat(s.chat),s.version,true);
  if(entry.audible&&now-entry.due<5000)playSound('chat');
  botChatLast=now;
 }
 if(botChatQueue.size)releaseBotChat();
}
function presentRoomChat(messages,version,sent,fresh,previous){
 const log=$('chat-log');
 const same=botChatRoom===s.code;
 const added=messages.filter(m=>m.id>botChatSeen);
 const human=added.some(m=>!m.bot);
 // The first refresh after returning can repeat the same pending bot message.
 if(!same||(!fresh&&(!botChatQueue.size||added.length))){
  const pending=botChatQueue.size;
  resetBotChat();
  if(pending)chatCursors.delete(log);
 }else{
  const newBots=added.filter(m=>m.bot);
  if(newBots.length===1){
   const id=newBots[0].id;
   const settled=['score','end'].includes(s.phase);
   const trick=previous?.round===s.round&&s.history.length>previous.history.length;
   const pause=settled?4950:trick?2030:1450;
   const due=performance.now()+Math.max(pause,effectsTailMs()+(settled?800:250));
   botChatQueue.set(id,{id,due,settled,audible:soundEnabled()&&soundVolume()>0});
   if(botChatQueue.size===1)botChatTimer=setTimeout(releaseBotChat,Math.ceil(due-performance.now()));
  }
 }
 botChatRoom=s.code;
 botChatSeen=messages.at(-1)?.id??0;
 appendMessages(log,visibleChat(messages),version,sent||(!human&&(!same||!fresh||added.length>1)));
}
function renderChat(messages,version,sent,fresh,previous){
 const stack=$('chat-stack');
 if(stack.hidden){
  const destination=mobileChat.open?$('mobile-chat-body'):stack;
  destination.append($('room-chat'),$('lobby-chat'));
  lobbyChatPager.disable();
  const log=$('lobby-chat-log'),recent=chatCursors.get(log);
  if(recent?.messages){chatCursors.delete(log);appendMessages(log,recent.messages,recent.revision,true)}
  stack.hidden=false;
  $('room-chat').hidden=false;
  selectedChat='room';
  if(mobileChat.open){
   mobileChatTabs.hidden=false;
   showMobileChatTab('room');
  }
 }
 presentRoomChat(messages,version,sent,fresh,previous);
}
$('chat-form').onsubmit=async event=>{
 event.preventDefault();
 const input=$('chat-input'),button=event.currentTarget.querySelector('button');
 const text=input.value.trim();
 if(!s || !text || button.disabled)return;
 button.disabled=true;
 $('chat-error').textContent='';
 try{
  const exitVersion=roomExitVersion;
  const next=await request({type:'chat',code:s.code,value:text});
  if(exitVersion!==roomExitVersion)return;
  accept(next,true);
  playSound('chat-send');
  if(input.value.trim()===text)input.value='';
 }catch(error){playSound('blocked');$('chat-error').textContent=error.message}
 finally{button.disabled=false}
};
let lastHoverAt=-Infinity;
function handHover(slot){
 let entered=false;
 slot.addEventListener('pointerleave',()=>{entered=false});
 slot.addEventListener('pointermove',event=>{
  if(entered||event.pointerType!=='mouse')return;
  entered=true;
  const now=performance.now();
  if(now-lastHoverAt>=100&&playSound('card-hover'))lastHoverAt=now;
 });
}
let trickRevealUntil=0;
// Preserve the existing reveal window. The slowest arrival is 404ms, leaving
// more than two seconds with the completed cards readable before the next view.
const trickRevealMs=2850;
const trickCardsLandMs=410;
let trickRevealTimer, zeroBidTimer, zeroBidCue;
const tableStamps=stampTimeline(), avatarStamps=stampTimeline(), rankingStamps=stampTimeline();
const contactSounds=stampContacts(playStampContact);
function renderPress(ink,at,withBody=true){
 if(document.hidden||!Number.isFinite(at))return;
 const motion=gameMotionAllowed();
 if(motion)pressStamp(ink,at,withBody);
 if(withBody)contactSounds.schedule(ink,at,motion);
}
function cancelStampMotion(){
 contactSounds.cancel();
 for(const timeline of [tableStamps,avatarStamps,rankingStamps])timeline.cancel();
 stopStampPresses(document.documentElement);
}
function tableStamp(ink,slot,number,seat,fresh,started,body=true){
 const at=tableStamps.observe(slot+':'+number+':'+seat,true,fresh&&!document.hidden,started);
 renderPress(ink,at,body);
 return ink;
}
function clearZeroBidCue(){
 clearTimeout(zeroBidTimer);
 zeroBidCue=undefined;
 for(const seal of game.querySelectorAll('.zero-bid-seal')){
  const card=seal.closest('.playing-card');
  if(card)card.setAttribute('aria-label',card.getAttribute('aria-label').replace(/ · 0비딩 깨짐$/u,''));
  seal.remove();
 }
}
function showZeroBidCue(cue){
 clearZeroBidCue();
 zeroBidCue=cue;
 zeroBidTimer=setTimeout(clearZeroBidCue,cue.deferred?1250:trickRevealMs);
}
function zeroBidSeal(fresh){
 const stamp=el('span',undefined,'zero-bid-seal');
 if(fresh)stamp.setAttribute('role','status');
 stamp.append(el('span','0비딩'),' ',el('span','깨짐'));
 return stamp;
}
function queueRoomRefresh(forceRead=false){
 if(polling){
  roomUpdatePending=true;
  pendingForcedRefresh ||= forceRead;
 }else refresh(forceRead);
}
function roomChanged({payload}){
 const version=payload?.version;
 if(Number.isSafeInteger(version)&&version<=s.version){measureSkippedRead(version);return}
 if(!Number.isSafeInteger(version)||!roomPeers?.connected){
  queueRoomRefresh(document.hidden&&canHearEffects());
  return;
 }
 peerRefreshVersion=Math.max(peerRefreshVersion??0,version);
 if(peerRefreshTimer)return;
 peerRefreshTimer=setTimeout(()=>{
  peerRefreshTimer=undefined;
  const wanted=peerRefreshVersion;
  peerRefreshVersion=undefined;
  if(s&&s.version<wanted)queueRoomRefresh(document.hidden&&canHearEffects());
  else measureSkippedRead(wanted);
 },250);
}
async function applyPeerSnapshot([shared,tags,signature]){
 if(!s||(document.hidden&&!canHearEffects())||!verifyPeerSnapshot||shared?.code!==s.code||!Number.isSafeInteger(shared.version)||shared.version<=s.version)return;
 if(!s.spectating&&(typeof peerTag!=='string'||tags?.[s.me]!==peerTag))return;
 const serverTime=s.serverNow+performance.now()-synchronizedAt;
 if(!Number.isFinite(shared.serverNow)||Math.abs(shared.serverNow-serverTime)>15000)return;
 if(!await verifyPeerSnapshot(shared,tags,signature)||s?.code!==shared.code||s.version>=shared.version)return;
 if(!s.spectating&&(typeof peerTag!=='string'||tags?.[s.me]!==peerTag))return;
 // Let the existing version-notification refresh fetch the private list for its owner.
 if(!s.spectating&&shared.teamsReview?.pending.includes(s.me))return;
 peerAppliedVersion=shared.version;
 accept({...shared,me:s.me,hand:s.hand,legal:s.legal,myBid:s.myBid,spectating:s.spectating,signalTopic:s.signalTopic,peerTag});
}
function accept(next,sentChat=false){
 if(s&&s.code===next.code&&(s.version>next.version||
  (s.version===next.version&&s.serverNow>next.serverNow)))return;
 if(next.timedOut||next.roomAccessExpired){
  if(next.lobbyIdleExpired||(next.timedOut&&s?.phase==='lobby'&&idleAge()>=lobbyIdleMs))disconnectIdleLobby();
  s=next;sessionStorage.setItem(key+'-notice',next.lobbyIdleExpired?'자리 비움으로 대기방에서 나왔어요.':next.roomReset?'업데이트로 기존 방이 닫혔어요. 새 방에 입장해 주세요.':next.timedOut?'재접속 시간이 지나 이 경기에서 탈락했어요.':'방 접속 시간이 지나 로비로 돌아왔어요.');
  returnToEntrance(next.roomReset);return;
 }
 const {peerKey,peerTag:nextTag,peerProof,...state}=next;
 if(state.agreedRetirement&&$('match-settings').open)$('match-settings').close();
 if(peerProof){
  const {teamsReviewCards,...peerState}=next;
  roomPeers?.publish(peerState);
 }
 peerTag=nextTag;
 next=state;
 const first=!s, {version,serverNow,waiting,signalTopic,chat,...screen}=next;
 const sameRound=s?.code===next.code && s.round===next.round;
 const historyAdded=(next.history?.length??0)-(s?.history?.length??0);
 const recent=!!s&&performance.now()-synchronizedAt<realtimeQuietMs+roomPollMs;
 const freshScene=recent&&!skipRoomMotion&&!document.hidden;
 const liveChat=freshScene||(recent&&document.hidden&&canHearEffects());
 const freshStep=sameRound&&freshScene&&version>s.version&&historyAdded>=0&&historyAdded<=1;
 skipRoomMotion=document.hidden;
 if(!sameRound||document.hidden||(!freshStep&&version!==s?.version)){
  clearZeroBidCue();
  tableStamps.clear();
  cancelStampMotion();
 }
 if(s?.code!==next.code){avatarStamps.clear();rankingStamps.clear();}
 const broken=freshStep?zeroBidBreak(s,next):null;
 if(broken)showZeroBidCue(broken);
 const previous=s&&Object.fromEntries(Object.entries(s).filter(([field])=>!['version','serverNow','waiting','signalTopic','chat'].includes(field)));

 if(!sameRound||next.forfeitEnd||next.agreedRetirement||(!freshStep&&version!==s?.version))trickRevealUntil=0;
 else if(freshStep&&historyAdded===1)trickRevealUntil=performance.now()+trickRevealMs;
 const readyLobby=next.phase==='lobby'&&roomPlayerCount(next)>=3;
 if(!readyLobby)readyCuePending=false;
 else if(!s||s.code!==next.code||roomPlayerCount(s)<3)readyCuePending=soundEnabled()&&soundVolume()>0;
 const moment=freshStep&&next.exitRace&&!broken?officeMoment(s,next):null;
 const liveStep=document.hidden&&liveChat&&sameRound&&version>s.version&&historyAdded>=0&&historyAdded<=1;
 const audioMoment=liveStep&&next.exitRace&&!zeroBidBreak(s,next)?officeMoment(s,next):moment;
 soundForUpdate(s,next,audioMoment);
 s=next;synchronizedAt=performance.now();
 if(previous?.phase==='lobby'&&s.phase!=='lobby')heartbeat?.postMessage({lobbyActivity:null});
 receiveTurnCall(next);
 announceLobbyReady(.17);
 entrance.hidden=true;
 if(first){
  sessionStorage.setItem(roomKey,s.code);
  localStorage.setItem(roomKey,s.code);
 }
 publishPresence();
 updateRoomGuide(next);
 renderChat(chat??[],version,sentChat,liveChat,previous);
 if(!previous||JSON.stringify(screen)!==JSON.stringify(previous)){
  const newRound=freshScene&&previous?.code===next.code&&next.round===previous.round+1;
  const newPlay=freshStep&&next.phase==='play'&&previous?.phase!=='play';
  const arrivals=cardArrivals(freshStep?previous:null,next), placed=arrivals.live.length>0;
  const newTurn=next.phase==='play' && next.turn===next.me &&
   (newPlay||next.trick!==previous?.trick||next.turn!==previous?.turn);
  const phaseChanged=freshScene&&previous?.phase!==next.phase;
  const bidSubmitted=previous?.phase==='bid' && next.myBid!=null && previous.myBid==null;
  render({moment,freshZeroBid:!!broken,freshSettlement:freshStep&&['play','teams-review'].includes(previous?.phase),trickResolved:freshStep&&historyAdded===1,newRound,newPlay,placed,arrivals,newTurn,freshStamps:freshStep||newRound,phaseChanged,bidSubmitted});
  const scored=freshStep&&['play','teams-review'].includes(previous?.phase)&&['score','end'].includes(next.phase);
  if(freshStep&&(broken||moment||historyAdded===1||scored)){
   const result=scored?closing(next,scoredStaff(next),finalRankLabels(next),previous):{};
   const cue=voiceFor(next,broken,moment,historyAdded===1,scored);
   const line=result.role||cue||(moment==='copy'&&!next.timedOut?'copy':result.round)||result.stamp;
   if(line)queueVoice(line,next,()=>s);
  }
 }
 updateCountdown();
 updateSettlementProgress();
 updateBidRevisionProgress();
 if(first&&s.phase!=='end')startHeartbeat();
 if(s.phase==='end'){heartbeat?.terminate();heartbeat=null;}
 if(first&&client&&s.signalTopic){
  const code=s.code;
  channel=client.channel(s.signalTopic).on('broadcast',{event:'update'},message=>{
   if(s?.code===code)roomChanged(message);
  }).on('broadcast',{event:'turn-call'},({payload})=>{
   if(s?.code===code&&payload?.seat===s.me&&Number.isSafeInteger(payload.version)&&payload.version>s.version){
    queueRoomRefresh(true);
   }
  }).subscribe(status=>{
   if(s?.code!==code)return;
   roomRealtime=status==='SUBSCRIBED';
   if(roomRealtime)roomPeers?.announce();
   refresh();
  });
  if(peerKey)roomVerifier(peerKey).then(verifier=>{
   if(!verifier||s?.code!==code)return;
   verifyPeerSnapshot=verifier;
   roomPeers=connectRoomPeers(channel,packet=>applyPeerSnapshot(packet).catch(()=>{}),{spectating:s.spectating,onOutcome:success=>measurePeer(success?0:1)});
   if(roomRealtime)roomPeers.announce();
  }).catch(()=>{});
 }
}
function pollRoom(){
 if(roomRealtime&&performance.now()-synchronizedAt<realtimeQuietMs)return;
 refresh();
}
async function refresh(forceRead=false){
 if(!s||polling||(document.hidden&&!forceRead))return;polling=true;
 const code=s.code, exitVersion=roomExitVersion;
 try{const next=await request({type:'read',code});if(s?.code!==code||exitVersion!==roomExitVersion)return;accept(next);if($('error').dataset.offline){error('');delete $('error').dataset.offline}}
 catch(e){if(exitVersion===roomExitVersion){skipRoomMotion=true;error(e.message);$('error').dataset.offline='1'}}
 finally{
  polling=false;
  if(roomUpdatePending){
   const force=pendingForcedRefresh;
   roomUpdatePending=false;
   pendingForcedRefresh=false;
   refresh(force);
  }
 }
}
const notificationButton=$('call-notifications');
const notificationStatus=$('call-notification-status');
const notificationPermission=$('call-notification-permission');
const notificationKey=key+'-call-notifications';
const notificationPromptKey=key+'-call-notification-prompt-seen';
const notificationPrompt=$('lobby-notification-prompt');
const notificationAllow=$('lobby-notification-allow');
const notificationEnable=$('lobby-notification-enable');
const notificationLater=$('lobby-notification-later');
const notificationHelp=$('lobby-notification-help'), notificationGuide=$('notification-help');
const notificationDesktop=matchMedia('(hover: hover) and (pointer: fine)');
const canNotify=window.isSecureContext&&typeof Notification!=='undefined'&&typeof Notification.requestPermission==='function';
let notificationWorker, notificationRequestFailed=false;
function initializeCallNotifications(storage, key, permission){
 if(storage.getItem(key)===null)storage.setItem(key,permission==='granted'?'off':'on');
}
initializeCallNotifications(localStorage,notificationKey,canNotify?Notification.permission:undefined);
function callNotificationsEnabled(){
 return localStorage.getItem(notificationKey)!=='off';
}
function canShowCallNotification(){
 return canNotify&&Notification.permission==='granted'&&callNotificationsEnabled();
}
function getNotificationWorker(){
 if(!navigator.serviceWorker)return;
 notificationWorker??=navigator.serviceWorker.register('./call-notifications.js')
  .then(()=>navigator.serviceWorker.ready).catch(()=>null);
 return notificationWorker;
}
function updateLobbyNotification(enabled,permission){
 let state, title, detail;
 if(!enabled){state='off';title='호출 알림이 꺼져 있어요.'}
 else if(permission==='granted')state='active';
 else if(permission==='denied'){
  state='blocked';title='브라우저에서 호출 알림을 차단했어요.';
  detail='주소창의 사이트 설정에서 알림을 허용해 주세요.';
 }else if(!canNotify||notificationRequestFailed){
  state='unsupported';title='게임 화면에서 호출 알림을 받을 수 있어요.';
  detail='이 브라우저에서는 다른 탭으로 알림을 보낼 수 없어요.';
 }else{
  state='permission';title='게임 알림은 켜져 있지만,';
  detail='다른 탭에서 받으려면 브라우저 알림을 허용해야 해요.';
 }
 notificationPrompt.dataset.state=state;
 notificationPrompt.hidden=state==='active';
 const label=$('lobby-notification-label'), description=$('lobby-notification-detail');
 if(label.textContent!==(title??''))label.textContent=title??'';
 if(description.textContent!==(detail??''))description.textContent=detail??'';
 description.hidden=!detail;
 notificationEnable.hidden=state!=='off';
 notificationAllow.hidden=state!=='permission';
 notificationLater.hidden=state!=='permission'||localStorage.getItem(notificationPromptKey)!==null;
 updateNotificationHelp();
}
function updateNotificationSetting(){
 const enabled=callNotificationsEnabled(), permission=canNotify?Notification.permission:undefined;
 updateLobbyNotification(enabled,permission);
 notificationButton.hidden=false;
 const blocked=permission==='denied';
 notificationPermission.hidden=!enabled||permission!=='default';
 if(!enabled||blocked){
  notificationStatus.textContent=enabled?'주소창의 사이트 설정에서 알림을 허용해 주세요.':'설정에서 언제든 다시 켤 수 있어요.';
  notificationStatus.hidden=false;
 }else if(notificationStatus.textContent!=='이 브라우저에서 알림을 허용할 수 없어요.')notificationStatus.hidden=true;
 notificationButton.setAttribute('aria-pressed',String(enabled));
 notificationButton.textContent=enabled?'호출 알림 끄기':'호출 알림 켜기';
}
updateNotificationSetting();
if(canShowCallNotification())getNotificationWorker();
function setCallNotifications(enabled){
 localStorage.setItem(notificationKey,enabled?'on':'off');
 notificationStatus.textContent='';
 if(!callNotificationsEnabled())$('turn-call-notice').hidden=true;
 if(canShowCallNotification())getNotificationWorker();
 updateNotificationSetting();
}
notificationButton.onclick=()=>setCallNotifications(!callNotificationsEnabled());
notificationEnable.onclick=()=>{
 setCallNotifications(true);
 (notificationAllow.hidden?$('nick'):notificationAllow).focus();
};
async function requestCallNotificationPermission(){
 if(!canNotify||Notification.permission!=='default'||!callNotificationsEnabled()||notificationPermission.disabled)return;
 notificationStatus.textContent='';
 notificationPermission.disabled=notificationAllow.disabled=true;
 try{
  const permission=await Notification.requestPermission();
  notificationRequestFailed=false;
  if(permission==='granted')getNotificationWorker();
 }catch{
  notificationRequestFailed=true;
  notificationStatus.textContent='이 브라우저에서 알림을 허용할 수 없어요.';
  notificationStatus.hidden=false;
 }finally{notificationPermission.disabled=notificationAllow.disabled=false;updateNotificationSetting()}
}
notificationPermission.onclick=requestCallNotificationPermission;
notificationAllow.onclick=async()=>{
 const wasFocused=document.activeElement===notificationAllow;
 localStorage.setItem(notificationPromptKey,'1');
 await requestCallNotificationPermission();
 if(wasFocused&&notificationAllow.hidden&&document.activeElement===document.body)$('nick').focus();
};
notificationLater.onclick=()=>{
 localStorage.setItem(notificationPromptKey,'1');
 updateNotificationSetting();
 notificationAllow.focus();
};
function updateNotificationHelp(){
 notificationHelp.hidden=notificationPrompt.dataset.state!=='blocked'||!notificationDesktop.matches;
 if(notificationHelp.hidden&&notificationGuide.open)notificationGuide.close();
}
notificationHelp.onclick=()=>{
 if(notificationHelp.hidden)return;
 const image=$('notification-help-image');
 if(!image.hasAttribute('src'))image.src='./notification-help-chrome.webp';
 notificationGuide.showModal();
};
notificationDesktop.addEventListener('change',updateNotificationHelp);
window.addEventListener('focus',updateNotificationSetting);
async function showCallNotification(body,isCurrent){
 if(!document.hidden||!canShowCallNotification())return;
 const worker=await getNotificationWorker();
 if(!document.hidden||!canShowCallNotification()||!isCurrent())return;
 const options={body,tag:'resignation-king-call',silent:true};
 try{
  if(worker){await worker.showNotification('퇴사킹 호출',options);return}
  const notification=new Notification('퇴사킹 호출',options);
  notification.onclick=()=>{window.focus();notification.close()};
 }catch{/* The in-game message and sound remain available. */}
}
let turnCallTimer;
function receiveTurnCall(state){
 const notice=$('turn-call-notice'), call=playerCall(state,state.me);
 if(!call||state.me==null||!callNotificationsEnabled()){
  notice.hidden=true;
  return;
 }
 const identity=state.code+':'+call.id;
 const storageKey=key+'-last-turn-call';
 if(localStorage.getItem(storageKey)===identity)return;
 localStorage.setItem(storageKey,identity);
 notice.textContent=state.phase==='bid'?'호출이 왔어요. 비딩을 제출해 주세요.':
  state.phase==='teams-review'?'호출이 왔어요. 미배분 카드 목록을 확인해 주세요.':'호출이 왔어요. 내 차례입니다.';
 notice.hidden=false;
 clearTimeout(turnCallTimer);
 turnCallTimer=setTimeout(()=>{notice.hidden=true},6_000);
 const isCurrent=()=>s?.code===state.code&&playerCall(s,state.me)?.id===call.id&&
  s.serverNow+performance.now()-synchronizedAt-call.at<15_000;
 playTurnCall(isCurrent);
 showCallNotification(notice.textContent,isCurrent);
}
async function action(type,value){
 const exitVersion=roomExitVersion;
 const next=await request({type,value,...(type==='bid'?{review:bidDraft.review}:{}),code:s.code,round:s.round,phase:s.phase,trick:s.trick??0});
 if(exitVersion!==roomExitVersion)return;
 if((type==='choose'||type==='next'||type==='confirm-teams-review')&&!next.timedOut)playSound('confirm');
 if(type==='call-turn'&&playerCall(next,value)?.id===next.version){
  playSound('confirm');
  channel?.send({type:'broadcast',event:'turn-call',payload:{seat:value,version:next.version}});
 }
 accept(next);
}
function returnToEntrance(roomReset=false,switching=false){
 if(!switching&&localStorage.getItem(roomKey)===s?.code)localStorage.removeItem(roomKey);
 sessionStorage.setItem(roomKey,'');
 updatePresence?.('hidden');
 roomPeers?.close();
 clearTimeout(peerRefreshTimer);
 heartbeat?.terminate();
 roomExitVersion++;
 s=null;
 if(roomReset){location.replace(location.pathname+'?updated='+Date.now());return}
 restoreLobbyView(switching);
}
function restoreLobbyView(switching=false){
 if(channel)client.removeChannel(channel).catch(()=>{});
 channel=roomPeers=verifyPeerSnapshot=peerTag=heartbeat=undefined;
 peerRefreshVersion=undefined;
 roomRealtime=roomUpdatePending=pendingForcedRefresh=false;
 roomInAnotherTab=!!localStorage.getItem(roomKey);
 settlementKey=bidDraft=undefined;
 retirementBallotPending=undefined;
 $('settlement-retirement-vote').replaceChildren();
 for(const timer of [trickRevealTimer,turnCallTimer])clearTimeout(timer);
 trickRevealUntil=0;
 clearZeroBidCue();
 cancelStampMotion();
 for(const timeline of [tableStamps,avatarStamps,rankingStamps])timeline.clear();
 closeNote();
 handObserver?.disconnect();
 for(const {animation} of activeCardFlights.values())animation.cancel();
 activeCardFlights.clear();
 delete game.dataset.stage;
 delete game.dataset.phase;
 $('round-sidebar').hidden=true;
 $('round-players').replaceChildren();
 updateEventPreview(null);
 for(const child of [...game.children])if(child.id!=='round-sidebar')child.remove();
 for(const id of ['settlement','trick-history','match-settings','mobile-chat','revealed-cards','teams-review-dialog','presence-dialog']){
  const dialog=$(id);if(dialog?.open)dialog.close();
 }
 $('teams-review-list').replaceChildren();
 $('teams-review-error').textContent='';
 $('turn-call-notice').hidden=true;
 $('chat-stack').hidden=true;
 $('room-chat').hidden=true;
 resetBotChat();
 const roomLog=$('chat-log');
 chatCursors.delete(roomLog);roomLog.replaceChildren();
 entrance.querySelector('.feedback-board').before($('lobby-chat'));
 lobbyChatPager.enable();
 invite=null;$('invite').hidden=true;
 history.replaceState(null,'',location.pathname);
 entrance.hidden=false;window.scrollTo(0,0);
 updateGuideGoal(true,true);
 $('guide-mode-options').hidden=false;
 $('guide-mode-title').textContent='모드별 퇴사 기준';
 $('guide-room-profile').hidden=true;
 paginateLobbyGuide();
 if(!idleDisconnected)lastLobbyActivity=Date.now();
 renderCachedLobbyChat();
 const notice=sessionStorage.getItem(key+'-notice');
 if(notice){sessionStorage.removeItem(key+'-notice');error(notice)}
 if(!switching){publishPresence();refreshVisibleLobby()}
}
async function leaveRoom(){
 const {code,phase}=s, exitVersion=roomExitVersion;
 const competing=!s.spectating&&!['lobby','end'].includes(phase)&&!s.players[s.me].out;
 if(competing && !window.confirm('경기를 포기하고 나갈까요? 이 경기에는 다시 참가할 수 없습니다.'))return;
 try{
  const result=await request({type:'leave',code,phase,round:s.round,trick:s.trick??0});
  if(result.left){
   if(playSound('leave'))await new Promise(resolve=>setTimeout(resolve,leaveCueMs));
   if(exitVersion===roomExitVersion)returnToEntrance();
  }
 }catch(e){
  if(exitVersion!==roomExitVersion)return;
  if(phase==='lobby'&&e.message==='게임이 이미 진행되었습니다. 현재 화면을 확인하세요.'){
   const next=await request({type:'read',code});
   if(s?.code!==code||exitVersion!==roomExitVersion)return;
   accept(next);
   if(s?.code===code&&s.phase!=='lobby')return leaveRoom();
  }
  const legacyLocal=!url && ['현재 단계에서 처리할 수 없는 행동입니다.','퇴사 후에는 관전할 수 있습니다.'].includes(e.message);
  if(!legacyLocal)throw e;
  if(window.confirm('이 방은 이전 버전 서버에서 열렸습니다. 화면을 나가도 이 방의 자리는 남습니다. 로비로 돌아갈까요?'))returnToEntrance();
 }
}
window.addEventListener('storage',e=>{
 if(s && e.key===roomKey && e.oldValue===s.code && e.newValue===null)returnToEntrance();
});
const specialRules = [
 '일반 카드에 집니다.',
 '모든 일반 카드를 이깁니다. 같은 트릭에 업무 지시 캡처가 나오면 캡처가 이깁니다.',
 '같은 트릭에 대표 직통 호출이 있으면 호출을 이깁니다. 호출이 없으면 일반 카드에 집니다.',
 '일반 카드에 집니다. 내면 라운드 정산 때 스트레스 −1.',
 '일반 카드에 집니다. 이 트릭에서 지면 라운드 정산 때 스트레스 −1.',
 '바로 앞 일반 카드의 수트와 숫자를 복사해요. 원본과 공동 1위면 이 카드가 이겨요. 복사할 수 없으면 낼 수 없지만, 마지막 한 장이면 효과 없이 냅니다.',
 '이미 나온 가장 강한 일반 카드 한 장을 승리 후보에서 제외해요. 선도 수트는 유지돼요. 앞에 일반 카드가 없으면 효과 없이 내는 패배형 카드예요.',
 '이번 트릭의 선도 수트 14가 돼요. 먼저 내면 뒤에 처음 나온 일반 카드의 수트를 따르고, 끝까지 일반 카드가 없으면 패배형이에요. 낮은 숫자가 이기는 규칙도 적용돼요.',
 '패배형 카드예요. 이 트릭에서 지면 스트레스 −2, 이기면 스트레스 +1이에요.',
];
const eventImages=new Map();
function eventTitle(tag,id,title){
 const heading=el(tag);
 if(id===31){
  const [first,second]=title.split(' 주인의식을 ');
  heading.append(el('span',first,'event-title-line'),' ',el('span','주인의식을 '+second,'event-title-line'));
 }else heading.textContent=title;
 return heading;
}
function eventIllustration(id,preview=false,animate=false){
 const image=el('img',undefined,preview?'event-preview-image':undefined);
 image.alt='';image.decoding='async';image.hidden=true;
 image.addEventListener('load',()=>{
  image.hidden=false;
  if(animate&&!document.hidden&&gameMotionAllowed())image.classList.add('event-art-arrival');
 },{once:true});
 image.addEventListener('error',()=>image.remove(),{once:true});
 loadEventArt(id,image);
 return image;
}
async function loadEventArt(id,image){
 if(updatedEventArt[id]||id>=31){
  image.src=updatedEventArt[id]||'./events/'+id+'.webp'+(id===32?'?v=leave-empty-seats1':'');
  return;
 }
 const code=s.code, key=code+'-'+id;
 if(!eventImages.has(key)){
  eventImages.set(key,request({type:'art',code,event:id}).then(result=>result.image).catch(()=>{
   eventImages.delete(key);
   return null;
  }));
 }
 const source=await eventImages.get(key);
 image.src=source||'./events/'+id+'.webp';
}
function eventPanel(id, title, rule, round){
 const card=el('article',undefined,'comic-event');
 const img=eventIllustration(id);
 const text=el('div',undefined,'comic-caption');
 const label=([20,28,30].includes(id)?'팀장':id<16||id===25||id===26||id===29||id>=31?'대표':'부대표')+' 이벤트';
 text.append(el('small',round?round+'라운드 · '+label:label),
  eventTitle(round?'h2':'strong',id,title));
 if(eventFlavor[id])text.append(el('p',eventFlavor[id],'event-flavor'));
 text.append(el('p',stressText(rule)));
 card.append(img,text);return card;
}
function sheetEventOptions(event,round){
 const panel=el('section',undefined,'sheet-event-options');
 const header=el('header',undefined,'sheet-event-options-header');
 header.append(el('h2','이벤트 옵션'),el('small',round+'라운드'));
 const fields=el('dl');
 fields.append(el('dt','이벤트'),el('dd',event.title),
  el('dt','효과'),el('dd',stressText(event.text)));
 panel.append(header,fields);
 return panel;
}
const eventPreview=$('current-round-event'), eventDetails=$('round-event-details');
function closeEventDetails(){
 if(eventDetails.matches(':popover-open'))eventDetails.hidePopover();
 eventPreview.querySelector('.event-summary-trigger')?.setAttribute('aria-expanded','false');
}
function openEventDetails(){
 if(!s?.event||eventDetails.matches(':popover-open'))return;
 const sheet=sheetMode();
 const presentation=sheet?'sheet':'card';
 if(!eventDetails.firstChild||eventDetails.dataset.presentation!==presentation){
  eventDetails.dataset.presentation=presentation;
  eventDetails.replaceChildren(sheet
   ? sheetEventOptions(s.event,s.round)
   : eventPanel(s.event.id,s.event.title,s.event.text,s.round));
 }
 eventDetails.showPopover();
 eventPreview.querySelector('.event-summary-trigger')?.setAttribute('aria-expanded','true');
}
document.addEventListener('skinchange',()=>{
 closeEventDetails();
 closeNote();
 if($('collection').open)showCatalogGroup();
 if($('revealed-cards').open)$('revealed-cards').close();
});
eventPreview.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')openEventDetails()});
eventPreview.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')closeEventDetails()});
eventPreview.addEventListener('focusin',event=>{if(event.target.matches(':focus-visible'))openEventDetails()});
eventPreview.addEventListener('focusout',event=>{if(!eventPreview.contains(event.relatedTarget))closeEventDetails()});
eventPreview.addEventListener('click',event=>{
 if(event.detail===0){openEventDetails();return}
 if(event.pointerType!=='touch'&&!matchMedia('(hover: none)').matches)return;
 if(eventDetails.matches(':popover-open'))closeEventDetails();
 else openEventDetails();
});
document.addEventListener('pointerdown',event=>{
 if(!eventPreview.contains(event.target)&&!eventDetails.contains(event.target))closeEventDetails();
});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeEventDetails()});
function updateEventPreview(event,round,code,animate){
 const key=event?code+':'+round+':'+event.id:'';
 if(eventPreview.dataset.eventKey===key){
  if(!event||eventPreview.dataset.eventRule===event.text)return;
  eventPreview.dataset.eventRule=event.text;
  closeEventDetails();
  eventDetails.replaceChildren();
  eventPreview.querySelector('.event-preview-rule').textContent=stressText(roundEventSummary(event));
  return;
 }
 closeEventDetails();
 eventPreview.dataset.eventKey=key;
 eventPreview.dataset.eventRule=event?.text??'';
 eventDetails.replaceChildren();
 eventPreview.replaceChildren();
 eventPreview.hidden=!event;
 if(!event)return;
 const image=eventIllustration(event.id,true,animate);
 const caption=el('div',undefined,'event-preview-caption');
 const title=el('button',event.title,'event-summary-trigger');
 title.type='button';title.dataset.sound='none';
 title.setAttribute('aria-controls',eventDetails.id);
 title.setAttribute('aria-expanded','false');
 caption.append(title);
 if(eventFlavor[event.id])caption.append(el('p',eventFlavor[event.id],'card-flavor'));
 caption.append(el('p',stressText(roundEventSummary(event)),'event-preview-rule'));
 eventPreview.append(image,caption);
}
function trumpSuit(event,trick,trickCount=5){
 return event<4?event:event===22?2:event===8?(trick<=Math.ceil(trickCount/2)?0:1):-1;
}
function lowWins(event,suit){return event===6||(event===17&&suit===2)}
function heldIn(table,seat,voided){
 return !voided&&table.some(play=>play.holds===seat);
}
function playedEffect(entry,table,silencedCall){
 if(silencedCall===entry.seat)return ' · 호출 우선권 없음';
 if(entry.copiedCard!==undefined)return ' · '+label(entry.copiedCard)+' 복사';
 if(entry.card===63){
  const lead=table.find(play=>play.card<52);
  return lead?' · '+symbols[Math.floor(lead.card/13)]+' 14':'';
 }
 return '';
}
function stressEffect(amount){
 if(!amount)return '스트레스 변화 0칸';
 const count=Math.abs(amount);
 return '스트레스 '+(amount>0?'+':'−')+count+' ('+count+'칸 '+(amount>0?'증가':'감소')+')';
}
function stressText(text){
 return text.replace(/스트레스 ([+−-])(\d+)/gu,(_,sign,count)=>stressEffect((sign==='+'?1:-1)*Number(count)));
}
function roundEventSummary(event){
 const sign=event.text.match(/[+−-]\d+/u)?.[0];
 switch(event.id){
  case 4:return event.text.startsWith('비딩을 맞히면')?'이번 비딩 적중 시 스트레스 +1.':event.text;
  case 9:return event.text.includes('까지만')?'회의 승리는 2번으로 계산해요. 각 참가자의 환산 승수는 라운드 트릭 수까지만.':event.text;
  case 11:return event.text.startsWith('모두')?'비딩 확정 후 오른쪽에 한 장 전달.':'비딩 전 오른쪽에 한 장 전달.';
  case 18:return '상대 간식을 간식 이외로 이기면 한 번 스트레스 '+sign+'.';
  case 21:return sign&&event.text.includes('예약')?'초과 승리 시 다음 적중에 스트레스 '+sign+' 예약.':event.text;
  case 24:return '2연승 시 한 번 스트레스 +1.';
  case 25:return '트릭 2위일 때 한 번 스트레스 +1.';
  case 26:return sign&&event.text.includes('예약')?'최대 비딩 오차는 다음 적중에 스트레스 '+sign+'.':event.text;
  case 27:return '수작업 승리 시 다음 선을 오른쪽에 넘겨요.';
  case 28:return '첫 트릭 후 20초 안에 비딩을 한 번 ±1 수정.';
  case 29:return 'AI가 선도일 때 한 번 다른 일반 수트 가능.';
  case 30:return '첫 3트릭은 같은 참가자가 시작해요.';
  case 31:return event.text;
  case 32:return '최저 스트레스 참가자는 적중 시 스트레스 +1.';
  case 33:return '1승 이상 적중자 중 최다승은 스트레스 +1.';
  default:return event.text;
 }
}
function appendTrickStress(container,state,trick){
 if(!trick.stressEffects?.length)return;
 const list=el('ul',undefined,'trick-stress');
 list.setAttribute('aria-label','이번 트릭에서 발생한 정산 후보 효과');
 const blessings=trick.stressEffects.filter(e=>e.card===KWON_BLESSING_CARD);
 for(const effect of trick.stressEffects){
  const {seat,amount,card}=effect;
  let target=state.players[seat].name;
  if(card===KWON_BLESSING_CARD&&blessings.length>1&&blessings.every(e=>e.amount===amount)){
   if(effect!==blessings[0])continue;
   target=blessings.map(e=>state.players[e.seat].name).join(', ');
  }
  const source=card===undefined?state.event.title:face(card);
  const item=el('li',target+' · '+source+' 효과로 ');
  item.append(el('strong',stressEffect(amount)));
  if(state.exitRace)item.append(card===KWON_BLESSING_CARD?' · 비딩 결과와 무관하게 정산':' · 비딩 적중 시 반영');
  list.append(item);
 }
 container.append(list);
}
function trickReason(result,event,trick,trickCount,balanceRules){
 const held=result.table.find(entry=>entry.holds!==undefined);
 const neutralized=result.silencedCall===undefined?'':'첫 대표 직통 호출은 우선권을 잃었어요. ';
 const reason=neutralized+baseTrickReason(result,event,trick,trickCount,balanceRules);
 if(!held)return reason;
 const target=result.table.find(entry=>entry.seat===held.holds);
 return label(target.card)+'에 보류 도장이 찍혔어요. '+reason;
}
function baseTrickReason(result,event,trick,trickCount,balanceRules){
 const heldSeats=new Set(result.table.filter(entry=>entry.holds!==undefined).map(entry=>entry.holds));
 const lead=result.table.find(entry=>entry.card<52)?.card;
 const winner=result.table.find(t=>t.seat===result.winner);
 if(winner.copiedCard!==undefined && result.table.some(t=>t.card===winner.copiedCard && heldSeats.has(t.seat)))return '원본은 보류됐고 '+label(winner.copiedCard)+'를 복사한 최종_진짜최종이 이겼어요.';
 if(winner.copiedCard!==undefined)return '최종_진짜최종이 '+label(winner.copiedCard)+'를 복사해 원본과 동률로 앞섰어요.';
 const card=winner.card;
 const others=result.table.filter(t=>t.seat!==result.winner&&t.seat!==result.silencedCall&&!heldSeats.has(t.seat)).map(t=>t.copiedCard??t.card);
 if(winner.card===63 && lead!==undefined)return '저희 회사가 하겠습니다가 '+symbols[Math.floor(lead/13)]+' 14가 되어 이겼어요.';
 const isCall=c=>c===55||c===56;
 const isCapture=c=>c===57||c===58;
 if(card>=52){
  if(isCapture(card)&&(event!==15||balanceRules)&&others.some(isCall)){
   return others.some(isCapture)?'호출을 막은 캡처 두 장 중 먼저 나온 카드예요.':'업무 지시 캡처로 대표 직통 호출을 막았어요.';
  }
  if(isCall(card)&&winner.seat!==result.silencedCall){
   if(others.some(isCall))return '대표 직통 호출 두 장 중 먼저 나온 카드예요.';
   if(event===15&&!balanceRules&&others.some(isCapture))return '오늘은 캡처가 호출을 막을 수 없어 대표 직통 호출이 이겼어요.';
   return '대표 직통 호출이 이번 트릭에서 가장 강한 카드예요.';
  }
  if(heldSeats.size)return '보류 후 남은 승리 후보 중 '+face(card)+' 카드가 우선이에요.';
  if(result.table[0]?.card===KWON_BLESSING_CARD)return '〈권영찬 선생님의 은총〉은 반드시 지므로 다음으로 먼저 낸 '+face(card)+' 카드가 이겼어요.';
  return '모두 패배형 특수 카드라 먼저 낸 '+face(card)+' 카드가 이겼어요.';
 }
 const suit=Math.floor(card/13), low=lowWins(event,suit);
 if(others.includes(63)&&lead!==undefined){
  const family=Math.floor(lead/13);
  if(family===suit && low)return '낮은 숫자 우선으로 '+label(card)+'이 '+symbols[family]+' 14가 된 〈저희 회사가 하겠습니다〉를 이겼어요.';
  if(family!==suit && suit===trumpSuit(event,trick,trickCount))return '으뜸패인 '+label(card)+'이 '+symbols[family]+' 14를 이겼어요.';
 }
 const rivals=others.filter(c=>c<52&&Math.floor(c/13)===suit);
 if(rivals.length){
  const nearest=low?Math.min(...rivals):Math.max(...rivals);
  return label(nearest)+'보다 '+(low?'낮은':'높은')+' '+label(card)+' 카드가 이겼어요.';
 }
 if(others.every(c=>c>=52))return label(card)+' 카드가 패배형 특수 카드를 이겼어요.';
 if(suit===trumpSuit(event,trick,trickCount))return '이번 으뜸패인 '+symbols[suit]+' 카드가 다른 종류를 이겼어요.';
 if(heldSeats.size&&lead!==undefined&&Math.floor(lead/13)!==suit)return '선도 수트는 '+symbols[Math.floor(lead/13)]+'예요. 보류 후 남은 카드 중 '+label(card)+' 카드가 이겼어요.';
 return '처음 나온 일반 카드와 같은 종류는 '+label(card)+' 한 장뿐이었어요.';
}
function trickHint(state){
 if(state.tableVoiding)return '기적의 칼퇴근으로 이 트릭은 무효예요. 남은 참가자도 카드 한 장씩을 내면 끝나요.';
 const leadCard=state.table.find(t=>t.card<52)?.card;
 const event=state.event.id;
 const trump=trumpSuit(event,state.trick,state.trickCount);
 if(leadCard===undefined){
  const start=state.table.length?'지금까지는 특수 카드만 나왔어요. ':'';
  return start+'처음 나온 일반 카드가 선도 수트를 정해요.'+(trump>=0?' 이번 으뜸패는 '+symbols[trump]+'예요.':'');
 }
 const suit=Math.floor(leadCard/13), name=symbols[suit];
 const low=lowWins(event,suit);
 const follows=state.hand.some(c=>c<52 && Math.floor(c/13)===suit);
 const rule='같은 '+name+'끼리는 '+(low?'낮은':'높은')+' 숫자가 이겨요.';
 const held=state.table.find(entry=>entry.holds!==undefined);
 const heldCard=held&&state.table.find(entry=>entry.seat===held.holds)?.card;
 const exception=heldCard!==undefined?' '+label(heldCard)+'은 승리 후보에서 제외됐어요. 선도 수트는 '+name+' 그대로예요.':trump>=0 && trump!==suit?' 다른 일반 카드 중에는 으뜸패('+symbols[trump]+')만 '+name+' 카드를 이겨요.':' 다른 종류의 일반 카드는 '+name+' 카드를 이길 수 없어요.';
 if(event===10)return '이번에는 선도 수트를 따르지 않아도 돼요. '+rule+exception;
 if(event===29 && suit===0 && state.turn!==state.me)return 'AI가 선도 수트예요. 이 이벤트에서는 AI가 있어도 라운드에 한 번 다른 일반 수트를 낼 수 있어요. '+rule+exception;
 if(state.spectating||state.players[state.me]?.out)return name+' 카드가 있으면 '+name+'나 사용 가능한 특수 카드를 낼 수 있어요. '+rule+exception;
 if(event===29 && suit===0 && follows && state.legal.some(c=>c>=13&&c<52))return 'AI 카드가 있지만, 이번 라운드에 한 번 다른 일반 수트를 낼 수 있어요. '+rule+exception;
 if(follows)return name+' 카드가 있으니 '+name+' 또는 지금 낼 수 있는 특수 카드를 고르세요. '+rule+exception;
 return name+' 카드가 없으니 다른 수트를 내도 돼요.'+exception+' '+rule;
}
function roundHint(state){
 switch(state.phase){
  case 'choose':
   if(state.event.id===11)return state.bidBeforeTransfer
    ?'비딩은 확정됐어요. 고른 카드를 오른쪽 참가자에게 동시에 건네고 첫 트릭을 시작해요.'
    :'고른 카드를 오른쪽 참가자에게 동시에 건네요. 왼쪽에서 받은 카드를 포함한 손패로 비딩해요.';
   return '고른 카드를 동시에 공개해요. 공개한 카드도 손패에 남아 이번 라운드에 쓸 수 있어요.';
  case 'bid':return '이번 손패는 '+(state.trickCount??5)+'장이에요. 모두 비딩을 제출하면 예측을 동시에 공개해요.'+(state.event.id===9?' '+state.event.text:'');
  case 'bid-revision':return '수정은 모두 고른 뒤 동시에 공개돼요. 고르지 않으면 기존 비딩을 유지해요.';
  case 'play':return trickHint(state);
  case 'score':return state.exitRace?'이번 비딩 결과와 카드·이벤트의 스트레스 효과를 정산했어요.':'비딩 오차와 카드·이벤트 효과를 합산했어요. 이 방에서는 스트레스 '+(state.stressLimit??10)+' 이상이면 퇴사예요.';
  default:return '';
 }
}
let openNote=null;
function closeNote(){
 if(!openNote)return;
 openNote.tip.hidden=true;
 
 openNote=null;
}
document.addEventListener('pointerdown',e=>{if(openNote&&!openNote.wrap.contains(e.target))closeNote()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNote()});
function specialCardEffect(card){
 const index=faceIndexFor(card)-52, effect=specialEffect(index,s.exitRace), event=s.event.id;
 const activeEffect=event===15&&s.balanceRulesV1&&[1,2].includes(index)?effect+' '+balanceRulesCatalog[15]:
  event===15&&index===2?'오늘은 호출 방어가 무효예요. 호출과 일반 카드에 모두 집니다.':
  event===15&&index===1?'오늘은 모든 일반 카드와 업무 지시 캡처를 이깁니다.':effect;
 return stressText(activeEffect+(event===20&&index===0?' 오늘은 연차로 지면 스트레스 +1.':''));
}
function specialCardInfo(card){
 const info=el('div',undefined,'special-card-info');
 info.append(el('strong',face(card)),el('p',specialFlavor[faceIndexFor(card)-52],'card-flavor'),el('p',specialCardEffect(card)));
 return info;
}
function withCardNote(card,node,reason=''){
 if(card<52&&!reason)return node;
 const wrap=el('span',undefined,'special-card');
 const tip=el('span',undefined,'card-note');tip.hidden=true;
 if(reason)tip.append(el('strong',reason,'blocked-reason'));
 if(card>=52)tip.append(el('strong',face(card)),el('em','“'+specialFlavor[faceIndexFor(card)-52]+'”'),el('span',specialCardEffect(card)),el('small',card===61?'바로 앞에 일반 카드가 있어야 내고 복사할 수 있어요. 손패가 이 카드 한 장뿐이면 복사 효과 없이 낼 수 있어요.':'선도 수트와 관계없이 낼 수 있어요.'));
 tip.id='card-note-'+(++noteId);
 tip.setAttribute('role','tooltip');
 node.setAttribute('aria-describedby',tip.id);
 if(!(node instanceof HTMLButtonElement)||node.disabled){
  wrap.tabIndex=0;
  wrap.setAttribute('aria-label',face(card)+' 설명');
  wrap.setAttribute('aria-describedby',tip.id);
 }
 function show(pin=false){
  if(openNote?.wrap!==wrap){closeNote();openNote={wrap,tip,pinned:false}}
  if(pin)openNote.pinned=true;
  tip.hidden=false;
  const bounds=wrap.getBoundingClientRect();
  const viewport=document.documentElement;
  const margin=8;
  const left=Math.min(Math.max(bounds.left,margin),viewport.clientWidth-tip.offsetWidth-margin);
  const panel=reason&&wrap.closest('.round-action');
  const area=panel&&panel.getBoundingClientRect();
  const bottom=area?Math.min(area.bottom,viewport.clientHeight):viewport.clientHeight;
  const below=bounds.bottom+tip.offsetHeight+4<=bottom-margin;
  const progress=reason&&wrap.closest('.hand-area')?.querySelector('.hand-progress');
  const above=progress?progress.getBoundingClientRect().top:bounds.top;
  const top=below?bounds.bottom+4:Math.max(area?area.top+margin:margin,above-tip.offsetHeight-4);
  tip.style.left=(left-bounds.left)+'px';
  tip.style.top=(top-bounds.top)+'px';
 }
 wrap.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show()});
 wrap.addEventListener('pointerleave',()=>{if(openNote?.wrap===wrap&&!openNote.pinned&&!wrap.contains(document.activeElement))closeNote()});
 wrap.addEventListener('focusin',()=>show());
 wrap.addEventListener('focusout',e=>{if(openNote?.wrap===wrap&&!wrap.contains(e.relatedTarget))closeNote()});
 let hold, touchOpensNote;
 wrap.addEventListener('pointerdown',event=>{
  touchOpensNote=false;
  if(event.pointerType==='touch')hold=setTimeout(()=>{if(wrap.isConnected){touchOpensNote=true;show(true)}},500);
 });
 for(const type of ['pointerup','pointercancel','pointerleave'])wrap.addEventListener(type,()=>clearTimeout(hold));
 wrap.addEventListener('contextmenu',event=>{if(touchOpensNote)event.preventDefault()});
 wrap.addEventListener('click',event=>{
  if(!touchOpensNote)return;
  touchOpensNote=false;
  event.preventDefault();
  event.stopPropagation();
 },true);
 wrap.append(node,tip);return wrap;
}
let noteId=0;
let handObserver, bidDraft, settlementKey;
function bidOutcomes(state){
 if(state.exitRace){
  const panel=el('div',undefined,'bid-outcomes');
  const regularReward=state.fullBidRewardV1?'적중 시 비딩한 수만큼 증가':state.bidRewardV1?'1 적중 +1, 2 적중 +2, 3 이상 적중 +3':'적중 +1';
  const zeroReward=state.bidRewardV1?'적중 +'+state.round:'적중 +2';
  for(const [title,good,bad] of [['일반 비딩',regularReward,state.bidErrorPenaltyV1?'실패 시 오차만큼 감소':state.allBidMissV1?'실패 −1':'실패 기본 0'],['0 비딩',zeroReward,state.bidErrorPenaltyV1?'실패 −'+state.round:'실패 −1']]){
   const item=el('div',undefined,'bid-outcome');
   item.append(el('strong',title),el('p',good+' · '+bad));
   panel.append(item);
  }
  panel.append(el('p','적중 시 카드·이벤트로 최대 1칸을 보정해요. '+(state.bidRewardV1?
   (state.fullBidRewardV1?'0 비딩은 이번 라운드에 최대 +'+state.round+'까지 올라요.':'이번 라운드 증가 상한은 일반 비딩 +3, 0 비딩 +'+state.round+'이에요.'):'라운드당 최대 +2칸이에요.'),'bid-event-note'));
  if(state.balanceRulesV1)panel.append(el('p',state.deepGraceV1?
   '비딩 실패와 은총은 스트레스를 최저 −6칸까지 낮출 수 있어요. 다른 이벤트는 0 아래로 더 낮추지 않아요.':
   (state.allBidMissV1?'비딩 실패로':'0 비딩 실패로')+' 스트레스가 −5칸까지 내려가요. 은총과 이벤트의 감소는 0 이하에서 적용되지 않아요.','bid-event-note'));
  const pending=state.players[state.me]?.pendingPressure;
  if(pending)panel.append(el('p','이번 비딩을 맞히면 지난 예약 효과를 적용해요. '+stressEffect(pending===-1?-1:1),'bid-event-note'));
  return panel;
 }
 const event=state.event.id;
 const rate=event===4?2:1;
 const reward=event===5?1:0;
 const panel=el('div',undefined,'bid-outcomes');
 const regular=el('div',undefined,'bid-outcome');
 regular.append(el('strong',state.zeroBidRisk?'일반 비딩':'비딩 정산'),
  el('p',reward?'적중하면 스트레스 −1.':'적중하면 스트레스가 그대로예요.'),
  el('p','초과하거나 모자라면 차이 1회당 스트레스 +'+rate+'.'));
 panel.append(regular);
 if(state.zeroBidRisk){
  const zero=el('div',undefined,'bid-outcome zero-outcome');
  zero.append(el('strong','0 비딩'),
   el('p','한 번도 이기지 않으면 스트레스 −'+(1+reward)+'.'),
   el('p','한 번이라도 이기면 오차 벌점에 스트레스 +1 추가.'));
  panel.append(zero);
 }
 if(event===21)panel.append(el('p','이번 이벤트에서는 예측보다 많이 이기면 스트레스 +1이 더 붙어요.','bid-event-note'));
 if(event===26)panel.append(el('p','이번 이벤트는 비딩 벌점이 가장 큰 직원 모두에게 스트레스 +1. 최고 벌점이 0이면 추가 벌점이 없어요.','bid-event-note'));
 return panel;
}

function scoreCard(state,player,name,compact=false){
 const mine=player.seat===state.me;
 const card=el('article',undefined,'round-score'+(mine?' my-score':''));
 if(!compact)card.append(el('h3',mine?'내 정산':name));
 const bidLine=bidResult(state,player);
 if(!compact||bidLine.includes('환산')||player.raceScore?.excused)
  card.append(el('p',bidLine,'bid-result'));
 if(state.exitRace){
  if(player.raceScore&&['base','modifier','change'].every(k=>Number.isFinite(player.raceScore[k]))){
   const rows=el('div',undefined,'score-lines');
   const lines=raceBreakdown(state,player,true);
   for(const line of compact?lines.slice(0,-1):lines)rows.append(el('p',line));
   if(rows.childElementCount)card.append(rows);
  }
  if(!compact&&player.bid===0&&player.points===0&&Number.isFinite(player.raceScore?.change)){
   const change=player.raceScore.change;
   const gain=change===0?'스트레스 변동 없음':'스트레스 '+(change>0?'+':'')+stressValue(change)+'칸';
   const retired=player.out&&!player.left&&player.stress>=state.stressLimit;
   const settled=el('p','0비딩 적중 · '+gain,'settled-zero-bid');
   if(retired)settled.append(' ',el('span','· 사직 수리','settled-departure'));
   card.append(settled);
  }
  if(!compact)card.append(el('p','스트레스 '+stressValue(player.stress)+' / '+state.stressLimit));
  if(player.pendingPressure&&state.phase==='score')card.append(el('p','〈'+state.event.title+'〉 다음 라운드 비딩 적중 시 '+stressEffect(player.pendingPressure===-1?-1:1)));
  return card;
 }
 const effects=[];
 let cardDelta=0;
 for(const trick of state.history){
  const play=trick.table.find(t=>t.seat===player.seat);
  if(play?.card===64){
   const change=trick.winner===player.seat?1:-2;
   effects.push('〈'+face(play.card)+'〉 '+stressEffect(change));
   cardDelta+=change;
  }
  if(play && ((play.card===59&&!state.noEscapePenalty) || (play.card===60 && trick.winner!==player.seat))){
   effects.push('〈'+face(play.card)+'〉 '+stressEffect(-1));
   cardDelta--;
  }
 }
 const zeroDelta=state.zeroBidRisk && player.bid===0?(player.points===0?-1:1):0;
 const eventDelta=player.delta-cardDelta+player.penalty-error-zeroDelta;
 if(eventDelta)effects.push('〈'+state.event.title+'〉 '+stressEffect(eventDelta));
 if(zeroDelta)effects.push('0 비딩 '+(zeroDelta<0?'성공 −1':'실패 +1'));
 const recovered=state.history.reduce((sum,trick)=>sum-((trick.stressEffects??[]).find(effect=>effect.card===KWON_BLESSING_CARD&&effect.seat===player.seat)?.amount??0),0);
 if(recovered)effects.push('〈권영찬 선생님의 은총〉 '+stressEffect(-recovered));
 const net=player.delta+player.penalty-recovered;
 const outcome='스트레스 '+player.stress+(net===0?' 유지':player.stress===0?' (최저 0)':'');
 effects.push(outcome);
 card.append(el('p',effects.join(' → ')));
 return card;
}
function winnerReason(state,player){
 if(state.forfeitEnd&&(!state.exitRace||!player.out))return player.name+' · 경기 가능한 마지막 참가자로 부전승';
 if(!state.exitRace)return player.name+' · '+(state.players.filter(p=>!p.left&&!p.out).length===1?'마지막까지 생존':'정산 기준 최저 스트레스 '+player.stress);
 if(!player.out)return player.name+' · '+state.round+'라운드 종료, 가장 높은 스트레스 '+stressValue(player.stress)+'칸';
 if(!player.raceScore)return player.name+' · 퇴사 목표 '+state.stressLimit+'칸 도달';
 if(state.outcomesV1)return player.name+' · '+resignationReason(player)+' → 퇴사 목표 '+state.stressLimit+'칸 도달';
 const bid=player.bid===0?'0 비딩':'비딩';
 return player.name+' · '+bid+' 적중으로 '+player.raceScore.change+'칸 획득 → 퇴사 목표 '+state.stressLimit+'칸 도달';
}
function resultBadge(title){
 const color={'임원 등기':'','팀장 진급':' team-lead-badge','만년 PM':' pm-badge','퇴사 성공':' retired-badge'}[title];
 return el('span',title,'executive-badge'+color);
}
function renderRanking(state,{rows,labels},freshStamps){
 const ranking=$('settlement-ranking');
 const list=el('ol',undefined,'ranking-list');
 for(const {player,rank,tied,winner} of rows){
  const row=el('li',undefined,player.seat===state.me?'ranking-mine':'');
  const name=el('span',undefined,'ranking-name');
  const nickname=el('span',player.name,'ranking-nickname');
  nickname.title=player.name;
  name.append(nickname);
  if(player.bot)name.append(el('b','AI','bot-badge'));
  if(winner)row.classList.add('ranking-winner');
  if(player.seat===state.me)name.append(el('small',' (나)'));
  const badge=labels.get(player.seat);
  if(badge)name.append(resultBadge(badge));
  const place=rank===null?'퇴사':(tied?'공동 ':'')+rank+'위';
  const identity=state.outcomesV1&&state.phase==='end'&&badge?el('div',undefined,'ranking-identity'):name;
  if(identity!==name){
   const portrait=playerAvatar(player,roomAvatars(state.code)[player.seat],state.stressLimit,false,'',badge);
   const ink=portrait.querySelector('.resignation-stamp');
   if(ink)renderPress(ink,rankingStamps.observe('rank:'+player.seat,ink.textContent,
    freshStamps&&!document.hidden,Math.max(performance.now(),trickRevealUntil)));
   identity.append(portrait,name);
  }
  const stress=el('span',state.phase==='end'?stressValue(player.stress)+'칸':'스트레스 '+stressValue(player.stress),'ranking-stress');
  stress.setAttribute('aria-label','스트레스 '+stressValue(player.stress)+'칸');
  row.append(el('strong',place,'ranking-place'),identity,stress);
  list.append(row);
 }
 ranking.replaceChildren(el('h3',state.agreedRetirement?'확정된 퇴사 순위':state.phase==='end'?'최종 순위':'현재 순위'),
  list.childElementCount?list:el('p',state.agreedRetirement?'확정된 퇴사 순위가 없어요.':'순위를 표시할 참가자가 없어요.'));
}
function renderResignationReasons(state,players){
 const block=el('section',undefined,'resignation-reasons');
 block.append(el('h3','퇴사 사유서'));
 const retired=players.filter(p=>p.out&&!p.left&&p.stress>=state.stressLimit);
 if(!retired.length){
  const leader=state.phase==='end'?state.players[state.winners[0]]:undefined;
  const message=leader&&!leader.out?'최종 최고 스트레스 '+stressValue(leader.stress)+'칸 · 퇴사 목표 '+state.stressLimit+'칸':
   players.length?'이번 정산에서 퇴사한 참가자가 없어요.':'이 라운드의 상세 정산 기록이 없어요.';
  block.append(el('p',message));
  return block;
 }
 for(const player of retired){
  const reason=resignationReason(player);
  block.append(el('p',player.name+' · '+(reason?reason+' · ':'목표 도달 · ')+
   '스트레스 '+stressValue(player.stress)+'/'+state.stressLimit));
  const recap=retirementRecap(state,player);
  if(!recap)continue;
  const details=el('details',undefined,'resignation-recap');
  details.append(el('summary',recap.number+'번째 트릭 다시 보기 · '+recap.label));
  const cards=el('ul',undefined,'resignation-recap-cards');
  for(const entry of recap.trick.table){
   const item=el('li'), face=el('span');
   face.setAttribute('role','img');cardFace(face,entry.card);
   item.append(face,el('small',state.players[entry.seat].name+(entry.seat===recap.trick.winner?' · 승리':'')));
   cards.append(item);
  }
  details.append(cards);
  block.append(details);
 }
 return block;
}
function settlementOverview(state,ranking,mine,freshStamps){
 const player=state.players[state.me];
 const overview=el('div',undefined,'settlement-at-a-glance');
 const winners=state.winners.map(seat=>state.players[seat]);
 const ownRetirement=player&&ranking.labels.get(player.seat)==='퇴사 성공';
 const showWinners=winners.length>1||winners[0]!==player||!ownRetirement;
 if(state.phase==='end'&&winners.length&&showWinners){
  const allRetired=state.exitRace&&winners.every(p=>p.out&&!p.left&&p.stress>=state.stressLimit);
  const outcome=allRetired?'퇴사 성공':state.forfeitEnd?'부전승':'우승';
  overview.append(el('p',outcome+' · '+winners.map(p=>p.name).join(', '),'settlement-winners'));
 }
 if(!player||state.spectating)return overview;
 const title=ranking.labels.get(player.seat)||
  (state.exitRace&&player.out&&!player.left&&player.stress>=state.stressLimit?'퇴사 성공':'');
 const identity=el('div',undefined,'ranking-identity');
 const portrait=playerAvatar(player,roomAvatars(state.code)[player.seat],state.stressLimit,true,'',title);
 const ink=portrait.querySelector('.resignation-stamp');
 if(ink){
  const fresh=freshStamps&&(title!=='퇴사 성공'||avatarStamps.justPressed(player.seat,performance.now()));
  const at=rankingStamps.observe(player.seat+':'+ink.textContent,ink.textContent,fresh&&!document.hidden,
   Math.max(performance.now(),trickRevealUntil));
  renderPress(ink,at);
 }
 const name=el('div',undefined,'settlement-self-name');
 name.append(el('small','내 결과'),el('strong',title||(!player.out&&!player.left&&state.exitRace?'재직 중':player.name)));
 identity.append(portrait,name);
 const card=el('section',undefined,'settlement-self');
 const stress=el('div',undefined,'settlement-self-stress');
 stress.append(el('small','현재 스트레스'),
  el('b',stressValue(player.stress)+(state.exitRace?' / '+state.stressLimit:'')+'칸'));
 const change=mine?.raceScore?.change;
 if(Number.isFinite(change)){
  const delta=el('strong','이번 '+(change>0?'+':'')+stressValue(change)+'칸','settlement-delta');
  stress.append(delta);
 }
 card.append(identity,stress);
 if(Number.isInteger(mine?.bid)&&Number.isInteger(mine.points)){
  const converted=Number.isInteger(mine.actualWins)&&mine.actualWins!==mine.points;
  const line=mine.bid===0&&mine.points===0?'0비딩 적중':mine.bid+'비딩 · '+(converted?'환산 ':'')+mine.points+'승';
  card.append(el('p',line,'settlement-bid-short'));
 }
 overview.append(card);
 return overview;
}
function dropEmployeeBadge(dialog){
 const badge=el('span',undefined,'exit-lanyard');
 badge.setAttribute('aria-hidden','true');
 badge.append(el('i'),el('b'));
 const remove=()=>{badge.remove();dialog.removeEventListener('close',remove)};
 badge.addEventListener('animationend',e=>{if(e.target===badge)remove()});
 badge.addEventListener('animationcancel',remove);
 dialog.addEventListener('close',remove);
 dialog.querySelector('.settlement-header').append(badge);
}
function officeIllustration(index){
 const art=el('span',undefined,'office-illustration');
 art.dataset.art=index;
 art.setAttribute('aria-hidden','true');
 art.style.backgroundPosition=(index%5)*25+'% '+(index<5?0:100)+'%';
 return art;
}
function appendOfficeReport(body,state,report){
 if(!report)return;
 if(report.egg){
  const [index,title,message]=report.egg;
  const strip=el('div',undefined,'office-surprise');
  const copy=el('div');
  copy.append(el('strong',title),el('div',message));
  strip.append(officeIllustration(index),copy);
  body.append(strip);
 }
 for(const text of report.relations)body.append(el('p',text,'office-relations'));
 if(report.prizes.length){
  const ceremony=el('details',undefined,'office-awards');
  ceremony.append(el('summary','사내 시상식 · '+report.prizes.length+'개 부문'),
   el('small','이 탭에서 확인한 '+report.rounds+'개 라운드 정산 기준 · 동률은 공동 수상'));
  for(const prize of report.prizes){
   const row=el('div',undefined,'prize-row');
   const copy=el('div');
   copy.append(el('strong',prize.title),el('small',prize.reason),el('div',prize.names.join(' · ')));
   row.append(officeIllustration(prize.icon),copy);
   ceremony.append(row);
  }
  body.append(ceremony);
 }
 if(report.news){
  const news=el('p',undefined,'office-news');
  news.append(el('b','사내 뉴스'),document.createTextNode(report.news));
  body.append(news);
 }
 if(!report.reports.length&&!report.series)return;
 const panel=el('details',undefined,'office-file');
 const title=[report.reports.length?'퇴사자 인수인계서':'',report.series?'연속 전적 · '+report.series.games+'판':''].filter(Boolean).join(' / ');
 panel.append(el('summary',title));
 if(report.reports.length){
  panel.append(el('small','이 탭에서 확인한 '+report.rounds+'개 라운드 정산 기준'));
  for(const [heading,...lines] of report.reports){
   const sheet=el('section');
   sheet.append(el('strong',heading),...lines.map(line=>el('p',line)));
   panel.append(sheet);
  }
 }
 if(report.series){
  panel.append(el('small','이 탭에서 같은 명단으로 한 판 더 · 닉네임 기준'));
  for(const [index,row] of report.series.rows.entries()){
   const score=el('p',undefined,'office-totals');
   score.append(el('strong',state.players[index].name),el('span','퇴사 '+row.retired+'회 · 만년 PM '+row.pm+'회'));
   panel.append(score);
  }
 }
 body.append(panel);
}
function officeEpilogue(state,labels){
 const lines=endingMessages(state,labels);
 if(!lines)return;
 const box=el('section',undefined,'office-epilogue');
 box.append(el('strong','사내 메신저 · 에필로그'));
 for(const [who,text] of lines){
  const line=el('p');
  line.append(el('b',who),el('span',text));
  box.append(line);
 }
 return box;
}
function scoreAct(dialog,state,players,labels,allMiss){
 const header=dialog.querySelector('.settlement-header');
 const {role,alone}=closing(state,players,labels);
 const act=role==='exit'?'walkout':role==='pm'?'late-worker':allMiss?'apology':alone?'glances':null;
 if(!act)return;
 const scene=el('span',undefined,'score-act '+act);
 scene.setAttribute('aria-hidden','true');
 if(act==='glances'||act==='walkout'){
  const peers=players.filter(p=>p!==alone);
  const cast=act==='glances'?[peers[0],alone,peers[1]]:[state.players[state.me]];
  const portraits=roomAvatars(state.code);
  for(const p of cast){
   const head=el('i');
   if(validAvatar(p.avatar))head.append(customPortrait(p.avatar));
   else{const img=el('img');img.src='./pm-avatars/'+portraits[p.seat]+'.webp';img.alt='';head.append(img)}
   scene.append(head);
  }
 }
 if(act==='apology')scene.append(el('b','시말서'));
 header.append(scene);
 const clear=()=>{scene.remove();dialog.removeEventListener('close',clear)};
 dialog.addEventListener('close',clear);
 scene.onanimationend=scene.onanimationcancel=e=>{if(e.animationName==='score-curtain')clear()};
}
function settlementFinale(dialog,key,exit,print){
 const start=performance.now();
 function ready(){
  if(closed||!dialog.open||settlementKey!==key||document.hidden||performance.now()-start>4400)return;
  const tail=effectsTailMs();
  if(tail>0){setTimeout(ready,tail+65);return}
  if(exit){
   exit=false;
   playSound('badge-return');
   if(print)setTimeout(ready,790);
   return;
  }
  if(print){
   if(gameMotionAllowed())for(const face of dialog.querySelectorAll('.ranking-identity .player-avatar:has([data-seal="만년 PM"])'))transient(face,'paper-tower');
   playSound('printer');
  }
 }
 dialog.addEventListener('close',()=>{closed=true},{once:true});
 let closed=false;
 setTimeout(ready,1250);
}
function renderSettlement(state,title,players,freshSettlement,ranking,freshStamps){
 const dialog=$('settlement');
 const final=state.phase==='end';
 dialog.classList.toggle('final-result',final);
 dialog.dataset.light=windowLight(state,state.history.length);
 const again=$('settlement-rematch');
 again.hidden=!final||state.spectating||!state.players[state.me]||state.players[state.me].left||
  (state.players.some(p=>p.bot)&&state.players.filter(p=>!p.bot&&!p.left&&!p.timedOut).length<3);
 again.replaceChildren(modeName(state.mode)+' 한 판 더',el('small','선택한 멤버만'));
 again.setAttribute('aria-label',modeName(state.mode)+' 한 판 더 · 이전 참가자 중 누른 사람만 새 대기방에 참가');
 const key=state.code+':'+state.round+':'+state.phase;
 const votePanel=retirementVotePanel(state);
 $('settlement-retirement-vote').replaceChildren(...(votePanel?[votePanel]:[]));
 const mine=players.find(player=>player.seat===state.me);
 $('settlement-overview').replaceChildren(settlementOverview(state,ranking,mine,freshStamps),
  ...officeLines(state).map(line=>el('p',line,'office-line')));
 const allMiss=missedByAll(players);
 if(allMiss)$('settlement-overview').prepend(el('p','점심 회식은 없던 걸로 하죠.','missed-report'));
 const standings=$('settlement-ranking');
 const otherScores=$('settlement-other-scores');
 if(final&&standings.parentNode!==$('settlement-body'))$('settlement-overview').after(standings);
 if(!final&&standings.parentNode!==$('settlement-others'))otherScores.before(standings);
 renderRanking(state,ranking,freshStamps);
 if(settlementKey!==key){
  settlementKey=key;
  $('settlement-error').textContent='';
  $('settlement-title').textContent=final?(state.agreedRetirement?title:state.outcomesV1&&state.exitRace&&!state.forfeitEnd?'인사발령 공고':'최종 결과'):'라운드 정산';
  $('settlement-kicker').textContent=state.round+'라운드';
  const body=$('settlement-breakdown');
  body.replaceChildren();
  const epilogue=officeEpilogue(state,ranking.labels);
  if(epilogue)body.append(epilogue);
  const report=officeReport(state,players,ranking.labels,label);
  const own=el('details');
  own.append(el('summary','내 정산 자세히'));
  if(mine)own.append(scoreCard(state,mine,mine.name,state.exitRace));
  if(mine?.out&&state.outcomesV1&&state.exitRace&&mine.stress>=state.stressLimit&&retirementRecap(state,mine))
   own.append(renderResignationReasons(state,[mine]));
  if(mine?.out&&state.phase==='score')own.append(el('p','퇴사 판정을 받았어요. 지금 자리에서 경기를 계속 관전할 수 있어요.','rule-hint'));
  if(mine)body.append(own);
  appendOfficeReport(body,state,report);
  const others=$('settlement-other-scores');
  others.replaceChildren();
  $('settlement-others').open=false;
  $('settlement-others').querySelector('summary').textContent=final?'다른 참가자 정산':'현재 순위와 다른 참가자 정산';
  for(const {player} of ranking.rows.filter(row=>row.winner))
   others.append(el('p',winnerReason(state,player),'ranking-reason'));
  if(state.outcomesV1&&state.exitRace&&!state.forfeitEnd&&!state.agreedRetirement)others.append(renderResignationReasons(state,players));
  if(final&&state.event?.text.includes('경기가 끝나 다음 라운드 예약'))others.append(el('p',state.event.text,'rule-hint'));
  const saved=players.filter(p=>preventedRetirement(state,p));
  const notice=saved.length?el('p',saved.map(p=>p.name+' · '+(p.stress+p.raceScore.blessingRecovery)+' → '+p.stress+'칸').join(', ')+' · 은총으로 퇴사 목표 '+state.stressLimit+'칸 아래가 됐어요.','blessing-save'):null;
  if(notice)others.append(notice);
  for(const player of players.filter(p=>p!==mine))others.append(scoreCard(state,player,player.name));
  setTimeout(()=>{
   if(settlementKey===key && !dialog.open && !$('collection').open){
    dialog.showModal();
    if(freshSettlement&&!document.hidden&&!state.timedOut){
     if(epilogue&&[...ranking.labels.values()].includes('퇴사 성공')){
      queueEpilogue(epilogue,dialog,state,()=>s);
     }
     const print=final&&[...ranking.labels.values()].includes('만년 PM');
     if(gameMotionAllowed()){
      if(epilogue){
       epilogue.classList.add('incoming');
       dialog.addEventListener('close',()=>epilogue.classList.remove('incoming'),{once:true});
      }
      scoreAct(dialog,state,players,ranking.labels,allMiss);
     }
     if(allMiss&&gameMotionAllowed())transient(dialog.querySelector('.settlement-header'),'lights-out');
     const exit=state.exitRace&&mine?.out&&mine.stress>=state.stressLimit&&!state.spectating;
     if(exit||print)settlementFinale(dialog,key,exit,print);
    }
    if(freshSettlement&&state.exitRace&&mine?.out&&!mine.left&&mine.stress>=state.stressLimit&&
     !state.spectating&&!document.hidden&&gameMotionAllowed())dropEmployeeBadge(dialog);
    if(freshSettlement&&state.exitRace&&mine?.raceScore&&!mine.out&&!state.spectating&&
     mine.stress<state.stressLimit-1&&mine.stress-mine.raceScore.change===state.stressLimit-1&&
     !document.hidden&&gameMotionAllowed()){
     unpack(dialog);playSound('door-close',.55);
    }
    if(freshSettlement && notice && !document.hidden && gameMotionAllowed()){
     notice.animate([{backgroundColor:'#ffd45c',boxShadow:'inset 0 0 0 2px #b1801c'},{backgroundColor:'#fff2c6',boxShadow:'inset 0 0 0 0 transparent'}],{duration:850,easing:'ease-out'});
    }
   }
  },Math.max(0,trickRevealUntil-performance.now()));
 }
}
let requestedBidRevisionDeadline;
function updateBidRevisionProgress(){
 const until=s?.phase==='bid-revision'?s.bidRevision?.until:null;
 if(!until){requestedBidRevisionDeadline=undefined;return}
 const seconds=Math.max(0,Math.ceil((until-s.serverNow-performance.now()+synchronizedAt)/1000));
 const status=game.querySelector('.bid-revision-progress');
 const message=seconds?seconds+'초 남았어요.':'선택을 반영하는 중이에요.';
 if(status&&status.textContent!==message)status.textContent=message;
 if(!seconds){
  for(const button of game.querySelectorAll('.bid-revision-options button'))button.disabled=true;
  if(until!==requestedBidRevisionDeadline){requestedBidRevisionDeadline=until;refresh();}
 }
}
let requestedSettlementDeadline, submittedSettlement;
function currentSettlementId(){
 return s?.phase==='score'?roomExitVersion+':'+s.code+':'+s.round:null;
}
function canConfirmSettlement(){
 const id=currentSettlementId(), player=s?.players[s.me];
 return !!(id&&id!==submittedSettlement&&s.settlement&&player&&!player.out&&!player.left&&!player.timedOut&&
  !s.settlement.confirmed.includes(s.me)&&s.settlement.until>s.serverNow+performance.now()-synchronizedAt);
}
async function confirmAndCloseSettlement(){
 const dialog=$('settlement');
 if(dialog.open)dialog.close();
 if(!canConfirmSettlement())return;
 const id=currentSettlementId();
 submittedSettlement=id;
 updateSettlementProgress();
 try{await action('next')}
 catch{
  if(currentSettlementId()!==id)return;
  submittedSettlement=undefined;
  const message='정산 확인을 전송하지 못했어요. 다시 시도해 주세요.';
  $('settlement-error').textContent=message;
  error(message);
  updateSettlementProgress();
 }
}
function updateSettlementProgress(){
 const progress=$('settlement-progress'), confirm=$('settlement-next');
 const settlement=s?.phase==='score'?s.settlement:null;
 const canConfirm=canConfirmSettlement();
 progress.hidden=!settlement;
 confirm.textContent=canConfirm?'정산 확인':'닫기';
 if(!settlement){requestedSettlementDeadline=undefined;return}
 const {until,confirmed,total}=settlement;
 const checked=confirmed.includes(s.me)||currentSettlementId()===submittedSettlement;
 const seconds=Math.max(0,Math.ceil((until-s.serverNow-performance.now()+synchronizedAt)/1000));
 const message=confirmed.length+'/'+total+' 확인 · '+(seconds?seconds+'초 뒤 다음 라운드':'다음 라운드 준비 중');
 for(const line of [progress,...game.querySelectorAll('.settlement-progress')]){
  if(line.textContent!==message)line.textContent=message;
 }
 for(const button of game.querySelectorAll('.settlement-confirm')){
  button.disabled=!canConfirm;
  button.textContent=checked?'확인 완료':'정산 확인';
 }
 if(!seconds&&until!==requestedSettlementDeadline){
  requestedSettlementDeadline=until;
  refresh();
 }
}
$('settlement-next').onclick=confirmAndCloseSettlement;
async function exitSettlement(){
 const alert=$('settlement-error');
 alert.textContent='';
 try{await leaveRoom()}catch(failure){
  alert.textContent=failure.message;
  error(failure.message);
 }
}
$('settlement-leave').onclick=()=>run(exitSettlement);
$('settlement-rematch').onclick=()=>run(async()=>{
 if(s?.phase!=='end'||s.spectating||!s.players[s.me]||s.players[s.me].left)return;
 const {code,me,players}=s, version=roomExitVersion;
 const button=$('settlement-rematch');
 button.disabled=true;
 $('settlement-error').textContent='';
 try{
  const result=await request({type:'rematch',code,name:players[me].name,publicRoomAlias:sharedAlias});
  if(roomExitVersion!==version||s?.code!==code)return;
  if(result.phase!=='lobby'||result.code===code||result.me==null)throw Error('재경기 대기방을 확인할 수 없어요.');
  linkReplay(code,result.code);
  returnToEntrance(false,true);
  accept(result);
  playSound('join');
 }catch(e){$('settlement-error').textContent=e.message}
 finally{button.disabled=false}
});
function roomAvatars(code){
 const portraits=[0,1,2,3,4,5];
 let seed=2166136261;
 for(const letter of code)seed=Math.imul(seed^letter.charCodeAt(0),16777619);
 for(let i=portraits.length-1;i>0;i--){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const pick=Math.floor(seed / 4294967296 * (i+1));
  [portraits[i],portraits[pick]]=[portraits[pick],portraits[i]];
 }
 return portraits;
}
function playerAvatar(player,portrait,stressLimit,hasFinalTitle,stressStamp,finalTitle){
 const avatar=el('div',undefined,'player-avatar');
 avatar.dataset.row=String(player.seat+1);
 const stress=player.stress;
 const retired=finalTitle==='퇴사 성공'||(!hasFinalTitle&&player.out&&stress>=stressLimit);
 const mood=portraitMood(stress,stressLimit,retired,finalTitle);
 avatar.dataset.stress=mood;
 if(validAvatar(player.avatar))avatar.append(customPortrait(mood==='director'?{...player.avatar,outfit:3}:player.avatar));
 else{
  const image=el('img');image.src='./pm-avatars/'+portrait+'.webp';image.alt='';
  avatar.append(image);
 }
 avatar.append(el('span',undefined,'eye-shadow'));
 expression(avatar,portrait,mood,validAvatar(player.avatar));
 const stamp=retired?'사직 수리':finalTitle||stressStamp;
 if(stamp){
  const badge=el('strong',undefined,'resignation-stamp');
  badge.dataset.seal=stamp;
  for(const [i,word] of stamp.split(' ').entries()){
   if(i)badge.append(' ');
   badge.append(el('span',word));
  }
  if(!retired)badge.classList.add(stamp==='임원 후보'||stamp==='임원 등기'?'candidate-avatar-stamp':'employee-avatar-stamp');
  avatar.append(badge);
 }
 return avatar;
}
let announcedTurn;
function announceTurn(delay=0){
 if(s?.phase!=='play'||s.turn!==s.me||trickRevealUntil>performance.now())return;
 const turnKey=s.code+':'+s.round+':'+s.trick+':'+s.me;
 if(announcedTurn!==turnKey&&playSound('turn',delay))announcedTurn=turnKey;
}
const teamsReviewDialog=$('teams-review-dialog');
const teamsReviewButton=$('teams-review-confirm');
teamsReviewDialog.addEventListener('cancel',event=>event.preventDefault());
teamsReviewButton.onclick=async()=>{
 if(teamsReviewButton.disabled)return;
 const exitVersion=roomExitVersion;
 const failure=$('teams-review-error');
 failure.textContent='';
 teamsReviewButton.disabled=true;
 try{await action('confirm-teams-review')}
 catch(e){
  if(exitVersion===roomExitVersion){
   failure.textContent=e.message;
   await refresh();
  }
 }finally{teamsReviewButton.disabled=false}
};
function renderTeamsReview(state){
 const list=$('teams-review-list');
 if(!Array.isArray(state.teamsReviewCards)){
  if(teamsReviewDialog.open)teamsReviewDialog.close();
  list.replaceChildren();
  $('teams-review-error').textContent='';
  return;
 }
 if(teamsReviewDialog.open)return;
 const result=state.history.at(-1);
 const winner=result?.table.find(entry=>entry.seat===result.winner);
 const recap=$('teams-resolved-trick');
 recap.replaceChildren();
 recap.hidden=!winner;
 if(winner){
  const card=el('span');
  card.setAttribute('role','img');
  cardFace(card,winner.card);
  const broken=zeroBidCue?.seat===winner.seat&&zeroBidCue.number===state.history.length;
  recap.append(card,el('span',state.players[winner.seat].name+' · 트릭 승리'+(broken?' · 0비딩 깨짐':'')));
 }
 list.replaceChildren(...state.teamsReviewCards.map(card=>{
  const item=el('li');
  const face=el('span');face.setAttribute('role','img');cardFace(face,card);
  item.append(face);
  return item;
 }));
 if(!state.teamsReviewCards.length)list.append(el('li','이번 라운드에 남은 카드가 없어요.'));
 $('teams-review-count').textContent='미배분 카드 '+state.teamsReviewCards.length+'장';
 // Keep the settled cards in front until the owner has reviewed their list.
 teamsReviewDialog.showModal();
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&$('previous-trick-body'))$('previous-trick-body').querySelector('button').click();
});
let activeCardFlights=new Map();
function render(motion={}){
 const animateCards=!document.hidden&&gameMotionAllowed();
 const ownArrival=animateCards&&(motion.arrivals?.live.includes(s.me)?s.table:
  motion.arrivals?.completed.includes(s.me)?s.history.at(-1)?.table:undefined)?.find(entry=>entry.seat===s.me);
 const ownOrigin=ownArrival&&game.querySelector('.hand-cards [data-card="'+ownArrival.card+'"]')?.getBoundingClientRect();
 closeNote();noteId=0;
 handObserver?.disconnect();
 clearTimeout(trickRevealTimer);
 const revealRemaining=trickRevealUntil-performance.now();
 const reviewing=s.phase==='teams-review';
 const revealing=!reviewing&&revealRemaining>0;
 const cueOnCard=zeroBidCue&&(revealing||reviewing)&&zeroBidCue.number===s.history.length;
 const cueDelay=motion.trickResolved&&animateCards?trickCardsLandMs:0;
 if(revealing)trickRevealTimer=setTimeout(()=>{
  const myTurn=s.phase==='play'&&s.turn===s.me;
  render({nextTrick:s.phase==='play',newTurn:myTurn});
 },Math.ceil(revealRemaining));
 if(!revealing)announceTurn(motion.newPlay?(motion.bidSubmitted ? .73 : .29):(motion.placed ? .13 : 0));
 if(!['score','end'].includes(s.phase) && $('settlement').open)$('settlement').close();
 if(!['score','end'].includes(s.phase)){
  settlementKey=undefined;
  $('settlement-retirement-vote').replaceChildren();
 }
 const revealed=$('revealed-cards'), revealedList=$('revealed-card-list');
 const openCards=s.event?.id===13&&s.me!==null&&!s.spectating&&!s.players[s.me]?.out&&['bid','play'].includes(s.phase)?s.revealed:[];
 if(!openCards?.length){
  if(revealed.open)revealed.close();
  revealedList.replaceChildren();
 }else if(revealed.open)renderRevealedCards();
 game.dataset.stage=s.phase==='lobby'?'lobby':'match';
 game.dataset.phase=s.phase;
 const eventKey=s.event?s.code+':'+s.round+':'+s.event.id:null;
 updateEventPreview(s.event,s.round,s.code,motion.newRound);
 if(s.event){
  const report=el('div',undefined,'sheet-stress');
  report.setAttribute('aria-hidden','true');
  report.append(el('strong','라운드 '+s.round+' · 스트레스 현황'));
  for(const p of s.players){
   const row=el('div'),meter=el('span',String(p.stress));
   meter.style.setProperty('--progress',Math.min(100,Math.max(0,100*p.stress/(s.stressLimit||10)))+'%');
   row.append(el('span',p.name),meter);
   report.append(row);
  }
  const old=eventPreview.querySelector('.sheet-stress');
  if(old)old.replaceWith(report);else eventPreview.append(report);
 }
 const tableCards=[], seatSources=new Map();
 let sceneCue;
 const trackFlight=(entry,element,trick,fresh)=>{
  if(fresh&&entry.card>=52&&!s.forfeitEnd&&!s.agreedRetirement){
   const kind=cardScene(element,entry,animateCards);
   if(kind==='halo'||(kind==='capture'&&!sceneCue))sceneCue=kind;
  }
  if(animateCards)tableCards.push({entry,element,fresh,key:[s.code,s.round,trick,entry.seat,entry.card].join(':')});
 };
 const sidebar=$('round-sidebar'), roster=$('round-players');
 const previousRoster=roster.firstElementChild;
 const previousAction=game.querySelector(':scope > .round-action');
 const lastLight=previousAction?.querySelector('.table-area')?.dataset.light;
 const actionKey=[s.code,s.round,s.phase,(revealing||reviewing)?'result-'+s.history.length:s.trick].join(':');
 const oldLead=animateCards&&motion.arrivals?.live.length&&previousAction?.dataset.view===actionKey
  ?previousAction.querySelector('.leader-tag'):null;
 const oldBox=oldLead?.getBoundingClientRect();
 const actionScroll=previousAction?.dataset.view===actionKey?previousAction.scrollTop:0;
 const rosterScroll=previousRoster?.scrollTop??0;
 const rosterFocused=document.activeElement===previousRoster;
 sidebar.hidden=s.phase==='lobby';
 roster.replaceChildren();
 for(const child of [...game.children])if(child!==sidebar)child.remove();
 const panel=(cls='')=>{const box=el('section',undefined,'panel '+cls);game.append(box);return box};
 const name=i=>s.players[i].name+' · '+(i+1)+'번';
 function renderRevealedCards(){
  if(sheetMode()){
   const sheet=sheetCardTable('공개 항목',['번호','담당자','항목','효과']);
   openCards.forEach(({seat,card},index)=>sheet.add([String(index+1),name(seat),playedLabel(card),
    card>=52?specialCardEffect(card):'기준 분류 내 숫자 비교']));
   revealedList.replaceChildren(sheet.table);
   return;
  }
  const cards=openCards.map(({seat,card})=>{
   const figure=el('figure');
   const face=el('span');face.setAttribute('role','img');cardFace(face,card);
   const caption=el('figcaption',s.players[seat].name+' · '+(seat+1)+'번');
   if(card>=52){figure.classList.add('revealed-special');caption.append(specialCardInfo(card))}
   figure.append(face,caption);
   return figure;
  });
  revealedList.replaceChildren(...cards);
 }
 const owner=s.players.find(p=>!p.left&&!p.bot)??s.players[0];
 const me=s.players[s.me]??{out:true};
 const retiredWatching=s.me!==null&&me.out&&!['lobby','end'].includes(s.phase);
 const roomState=s.spectating?'관전':retiredWatching?'퇴사 · 관전 중':s.phase==='lobby'?'대기실':'경기';
 const bar=panel('bar');bar.append(el('h2',owner.name+'의 회의실'),btn('초대 링크 복사',async()=>{
  const link=new URL(location.href);
  link.search='';
  link.hash='';
  link.searchParams.set('room',s.code);
  await navigator.clipboard.writeText(link.href);
  const notice=$('copy-notice');
  notice.textContent='방 링크를 복사했습니다.';
  playSound('confirm');
  clearTimeout(copyNoticeTimer);
  copyNoticeTimer=setTimeout(()=>{notice.textContent=''},2400);
 },false,'none'));
 const roomTitle=el('div',undefined,'room-title');
 const roomHeading=el('div',undefined,'room-heading-line');
 const lobbyButton=el('button',roomLobbyLabel,'room-presence-trigger');
 lobbyButton.type='button';lobbyButton.id='room-lobby-count';lobbyButton.onclick=openPresence;
 lobbyButton.setAttribute('aria-haspopup','dialog');lobbyButton.setAttribute('aria-controls','presence-dialog');
 roomHeading.append(bar.firstChild,lobbyButton);
 roomTitle.append(roomHeading,el('p',roomState+' · '+modeName(s.mode)+' · '+(s.exitRace?'퇴사 목표 '+s.stressLimit+'칸':'생존 규칙')+' · '+(s.round?s.round+'/':'최대 ')+(s.maxRounds??10)+'라운드','meta'));
 bar.prepend(roomTitle);
 const controls=el('div',undefined,'room-controls');
 if(s.rematchLobby)bar.lastChild.replaceWith(el('span','재경기 · 이전 결과에서 각자 참가','meta'));
 controls.append(bar.lastChild,btn('방 나가기',leaveRoom,false,'none'));bar.append(controls);
 if(eventKey){
  const inviteControl=controls.firstChild;
  const leaveControl=controls.lastChild;
  controls.replaceChildren();
  const dialogButton=(text,dialog,open=()=>dialog.showModal())=>{
   const button=btn(text,open,false,'open');
   button.setAttribute('aria-haspopup','dialog');
   button.setAttribute('aria-controls',dialog.id);
   return button;
  };
  if(openCards?.length)controls.append(dialogButton('공개 카드 보기',revealed,()=>{
   renderRevealedCards();revealed.showModal();
  }));
  controls.append(dialogButton('채팅 더 보기',mobileChat,()=>{mobileChatToggle.click()}));
  const settings=$('match-settings');
  controls.append(dialogButton('메뉴',settings,()=>{
   const contents=$('match-settings-body');
   contents.replaceChildren(inviteControl,btn('게임 방법',()=>{
    settings.close();$('open-lobby-guide').click();
   },false,'open'),leaveControl);
   if(s.agreedRetirementV1&&!s.spectating&&!me.out&&!me.left&&s.phase!=='end'&&s.players.filter(p=>!p.out&&!p.left&&!p.bot).length>=2){
    const code=s.code;
    const retryAt=s.retirementVoteResult?.retryAt;
    const waiting=retryAt>0&&retirementTimeLeft(retryAt)>0;
    contents.append(btn('합의 퇴근',()=>showRetirementConfirmation(settings,contents,code),waiting||!!s.retirementVote,'none'));
    if(waiting)contents.append(el('p',retirementStopReasons[s.retirementVoteResult.reason]+' 잠시 뒤 다시 열 수 있어요.','match-hint'));
   }
   if(officeOptions(s))contents.append(el('p',officeOptions(s),'match-hint'));
   const hint=roundHint(s);
   if(hint&&s.phase!=='play')contents.append(el('p',hint,'match-hint'));
   contents.append(el('p',roomTitle.lastChild.textContent,'match-hint'));
   if(s.spectators?.length)contents.append(el('p','관전자 · '+s.spectators.join(', '),'match-hint'));
   settings.showModal();
  }));
 }
 const votePanel=retirementVotePanel(s);
 if(votePanel){bar.classList.add('retirement-vote-room');bar.append(votePanel)}
 const preplay=['bid','choose'].includes(s.phase);
 const firstLead=preplay?(s.firstTrickLead??s.turn):null;
 const board=panel('player-board'), people=el('div',undefined,'people');
 const transferBids=s.event?.id===11&&s.bidBeforeTransfer;
 if(transferBids?s.phase==='choose'&&motion.phaseChanged:motion.newPlay){
  const label=el('p',s.event?.id===28&&s.trick===2?'최종 비딩 공개':'비딩 공개','bid-reveal-label');
  label.setAttribute('role','status');
  board.append(label);
  people.classList.add('motion-bids');
 }
 board.append(people);
 const portraits=roomAvatars(s.code);
 const stressLimit=s.stressLimit??10;
 const rankingRows=['score','end'].includes(s.phase)?settlementRanks(s):[];
 const rankLabels=finalRankLabels(s,rankingRows);
 for(const p of s.players){const item=el('div',undefined,'person'+(p.seat===s.me?' mine':'')), profile=el('div',undefined,'person-copy');
 const rankTitle=rankLabels.get(p.seat);
 const avatar=playerAvatar(p,portraits[p.seat],stressLimit,!!rankTitle,negativeStressStamp(s,p),s.outcomesV1?rankTitle:undefined);
 const ink=avatar.querySelector('.resignation-stamp');
 const avatarPress=avatarStamps.observe(p.seat,ink?.textContent??'',motion.freshStamps&&!document.hidden,performance.now());
 if(ink)renderPress(ink,avatarPress);
 seatSources.set(p.seat,avatar);
 if(['nobody','refusal'].includes(motion.moment)&&p.bid===0&&!p.left&&!p.out)item.classList.add('office-retreat');
 item.append(avatar,profile);
 if(s.phase!=='lobby')decorateDesk(avatar,s,p,animateCards&&motion.freshSettlement);
 if(animateCards&&s.exitRace)react(avatar,portraits[p.seat],s,motion,p,zeroBidCue);
 const playerName=el('strong',name(p.seat)+(p.seat===s.me?' (나)':''));
 const playerStatus=el('div',p.left?(p.timedOut?'연결 끊김으로 탈락':'방 나감'):s.phase==='lobby'?(p.seat===0?'방장':'참가자'):p.out?'퇴사':'스트레스 '+stressValue(p.stress)+' / '+stressLimit,'person-status');
 playerName.title=playerName.textContent;
 playerStatus.title=playerStatus.textContent;
 if(s.phase!=='lobby'&&!p.left&&!p.out){
  playerStatus.classList.add('has-stress-value');
  playerStatus.replaceChildren(el('span','스트레스 '+stressValue(p.stress)+' / '+stressLimit,'stress-full'),
   el('span',stressValue(p.stress)+'/'+stressLimit,'stress-short'));
  playerStatus.setAttribute('aria-label',playerStatus.title);
 }
 const nameLine=el('div',undefined,'person-heading');
 nameLine.append(playerName);
 if(p.bot){
  nameLine.append(el('b','AI','bot-badge'));
  if(s.phase==='lobby'&&s.me===0){
   const remove=btn('제거',()=>action('bot-remove',{id:p.botId,version:s.version}));
   remove.className='bot-remove';
   remove.setAttribute('aria-label',p.name+' AI 제거');
   playerStatus.replaceChildren(remove);
  }
 }
 const needsCall=s.phase==='bid'?!p.submitted:reviewing?s.teamsReview.pending.includes(p.seat):s.phase==='play'&&!revealing&&p.seat===s.turn;
 if(needsCall&&!p.bot&&p.seat!==s.me&&!p.left&&!p.out&&me&&!me.out&&!me.left){
  const call=btn('호출',()=>action('call-turn',p.seat),!!playerCall(s,p.seat),'none');
  call.className='turn-call-button';
  call.dataset.callSeat=p.seat;
  call.setAttribute('aria-label',p.name+(s.phase==='bid'?'님에게 비딩 알리기':reviewing?'님에게 카드 목록 확인 알리기':'님에게 차례 알리기'));
  nameLine.append(call);
 }
 profile.append(nameLine);
 if(zeroBidCue?.deferred&&zeroBidCue.seat===p.seat&&!cueOnCard){
  profile.append(tableStamp(zeroBidSeal(motion.freshZeroBid),'zero',zeroBidCue.number,p.seat,motion.freshZeroBid,performance.now()));
 }
 if(rankTitle&&!s.outcomesV1){
  const badge=resultBadge(rankTitle);
  badge.classList.add('profile-result-badge');
  profile.append(badge);
 }
 const trickLead=s.phase==='play'?(s.trickLead??s.table[0]?.seat??s.turn):firstLead;
 if(trickLead===p.seat){
  const badge=el('span','선','trick-lead-badge');
  badge.setAttribute('role','img');
  badge.setAttribute('aria-label',preplay?'첫 트릭을 시작할 참가자':'이번 트릭을 시작한 참가자');
  badge.title=badge.getAttribute('aria-label');
  const roles=el('div',undefined,'person-role-row');
  roles.append(badge,playerStatus);
  profile.append(roles);
 }else profile.append(playerStatus);
 if(s.outcomesV1&&Number.isInteger(p.bid)){
  const wins=p.actualWins??p.points;
  const label=(s.phase==='bid-revision'?'기존 ':'')+p.bid+'비딩 · '+wins+'승'+(wins!==p.points?' (정산 '+p.points+'회)':'');
  const line=el('small',label,'public-bid-line');line.title=label;profile.append(line);
  if(p.retirementOnCurrentResult){
   const oneAway=stressLimit-p.stress===1;
   const marker=el('small',oneAway?'퇴사까지 한 칸':'적중 시 퇴사','retirement-projection');
   marker.title='현재 공개된 결과로 정산하고 비딩에 적중하면 퇴사 기준을 충족해요.';
   marker.setAttribute('aria-label',marker.textContent+' · '+marker.title);
   profile.append(marker);
  }
  if(s.phase==='choose')profile.append(el('small',p.submitted?'전달 선택 완료':'전달 선택 중','bid-tally'));
 }else if(s.phase==='choose'&&s.event?.id===11&&s.bidBeforeTransfer){
  profile.append(el('small','비딩 '+p.bid,'bid-badge'),el('small',p.submitted?'전달 선택 완료':'전달 선택 중','bid-tally'));
 }else if(s.phase==='choose'||s.phase==='bid')profile.append(el('small',p.out?'':s.phase==='bid'?(p.submitted?'비딩 제출 완료':'비딩 중'):(p.submitted?'카드 선택 완료':'카드 선택 중')));
 else if(Number.isInteger(p.bid)){
  profile.append(el('small',p.bid===0 && s.zeroBidRisk?'0번 도전':'비딩 '+p.bid,'bid-badge'),el('small','획득 '+p.points,'bid-tally'));
 }
 const reconnect=el('div',undefined,'presence-note');reconnect.dataset.reconnectSeat=p.seat;reconnect.hidden=true;profile.append(reconnect);people.append(item)}
 if(s.spectators?.length){
  const audience=el('div',undefined,'spectator-board');
  audience.append(el('h3','관전자 · '+s.spectators.length+'명'));
  for(const nickname of s.spectators){
   const profile=el('div',undefined,'spectator-profile');
   profile.title=nickname;
   profile.append(el('span',undefined,'spectator-silhouette'),el('strong','입사 예정자'),el('span',nickname));
   audience.append(profile);
  }
  board.append(audience);
 }
 const actionPanel=panel('round-action'+(motion.phaseChanged?' motion-phase':''));
 actionPanel.dataset.view=actionKey;
 const box=el('div',undefined,'round-content'),heading=t=>box.append(el('h2',t));
 actionPanel.append(box);
 if(window.sheetRibbon)actionPanel.prepend(window.sheetRibbon);
 if(s.phase==='bid'||s.phase==='choose'){
  actionPanel.classList.add('work-plan');
  actionPanel.dataset.light=windowLight(s,0);
  const shift=motion.newRound&&shiftStart(s);
  if(shift&&animateCards)transient(actionPanel,shift);
  if(shift==='blinds'&&!s.timedOut)playSound('blinds',1.04);
 }
 if(s.phase==='lobby'){
  const count=roomPlayerCount(s), canStart=count>=3;
  heading('출근 대기 · '+count+'/6명');
  actionPanel.classList.add('office-lobby');
  const status=el('p',canStart?'게임 시작 가능 · '+count+'명 참가':'3명이 모이면 시작할 수 있어요.',canStart?'lobby-status lobby-ready':'lobby-status');
  status.setAttribute('role','status');
  box.append(status);
  if(officeOptions(s))box.append(el('p',officeOptions(s),'rule-hint'));
  if(s.me===0){
   const actions=el('div',undefined,'bot-actions');
   const add=btn('＋ AI 추가',()=>action('bot-add',{version:s.version}),count>=6);
   add.setAttribute('aria-label','AI 추가');
   actions.append(add,btn('게임 시작',()=>action('start',s.quoteEvents?'round-hand-ai-events-v5':'round-hand-ai-events-v4'),!canStart,'none'));
   box.append(actions);
  }else box.append(el('p','방장이 시작하면 손패를 받아요.'));
  for(const note of replayNotes(s))box.append(el('p',note,'replay-memo'));
  return;
 }
 if(s.phase==='bid-revision'){
  heading('피드백 반영 · 비딩 조정');
  box.append(el('p',undefined,'bid-revision-progress'));
  if(s.me===null||me.out)box.append(el('p','참가자들이 비딩을 조정하는 중이에요.'));
  else if(me.submitted)box.append(el('p','선택 완료 · 다른 참가자를 기다려요.','bid-wait'));
  else{
   box.append(el('p','기존 비딩: '+s.myBid+'번'));
   const choices=el('div',undefined,'bid-choices bid-revision-options');
   for(const [delta,label] of [[-1,'−1'],[0,'유지'],[1,'+1']]){
    const target=s.myBid+delta;
    if(target<0||target>s.trickCount)continue;
    const button=btn(label+' ('+s.myBid+' → '+target+')',()=>action('revise-bid',delta),false,'none');
    choices.append(button);
   }
   box.append(choices);
  }
 }
 if(firstLead!==null&&s.players[firstLead]){
  const starter=s.players[firstLead];
  box.append(el('p','이번 라운드 이벤트 · '+s.event.title+'　/　첫 선: '+starter.name+(starter.left?' (자동)':''),'first-lead-note'));
 }
 if(s.phase==='choose')heading(retiredWatching?'다른 참가자가 카드를 고르는 중':s.event.id===11?'오른쪽에 건넬 한 장':'공개할 한 장');
 const settledTable=['score','end'].includes(s.phase)&&!s.forfeitEnd&&!s.agreedRetirement&&s.history.length>0;
 const arena=s.phase==='play'||reviewing||settledTable?el('div',undefined,'play-arena'):null;
 const tableArea=arena?el('div',undefined,'table-area'):box;
 const handArea=s.hand.length&&!me.out?el('div',undefined,'hand-area'):box;
 if(s.phase==='play'||reviewing){
  const turnHeading=el('h2','트릭 '+s.trick+' / '+(s.trickCount??5),motion.nextTrick?'motion-next-trick':'');
  const mast=el('div',undefined,'trick-mast');
  mast.append(turnHeading);
  if(reviewing){
   const names=s.teamsReview.pending.map(seat=>s.players[seat].name).join(', ');
   const waiting=el('p',names+' 님이 미배분 카드 목록을 확인할 때까지 기다려요.','turn-banner');
   waiting.setAttribute('role','status');
   mast.append(waiting);
  }else mast.append(el('p',revealing?'트릭 결과를 확인하는 중이에요.':s.turn===s.me?'내 차례입니다. 카드를 한 장 내세요.':name(s.turn)+' 차례입니다.',s.turn===s.me?'turn-banner my-turn'+(motion.newTurn&&!revealing?' motion-turn':''):'turn-banner'));
  box.append(mast);
  // Only the server's public winning entry, never a prediction from a hand.
  const leader=!revealing&&!reviewing&&!s.tableVoiding&&s.tableLeader&&
   s.table.find(t=>t.seat===s.tableLeader.seat&&t.card===s.tableLeader.card&&t.copiedCard===s.tableLeader.copiedCard);
  if(!revealing&&!reviewing){
   const leadCard=s.table.find(play=>play.card<52)?.card;
   const lead=leadCard===undefined?null:symbols[Math.floor(leadCard/13)];
   const status=el('div',undefined,'trick-status');
   status.append(el('span',s.event.id===10?'수트 자유':lead?'선도 수트 · '+lead:'선도 수트 · 아직 없음'));
   const trump=trumpSuit(s.event.id,s.trick,s.trickCount);
   if(trump>=0)status.append(el('span','으뜸패 · '+symbols[trump]));
   if(!leader){
    const standing=s.tableVoiding?'트릭 무효 예정':!s.table.length?'첫 카드 대기':
     s.table.every(t=>t.card===65)?'승리 후보 대기 · 은총은 이 트릭에서 져요.':'승리 후보 대기';
    const leaderStatus=el('span',standing);leaderStatus.title=standing;
    status.append(leaderStatus);
   }
   if(s.history.length)mast.append(previousTrickButton());
   const rule=el('p',trickHint(s),'trick-rule');
   const prompt=mast.querySelector('.my-turn');
   if(prompt&&handArea!==box){
    mast.append(status);
    const guide=el('div',undefined,'hand-guide');
    guide.append(prompt,rule);
    handArea.append(guide);
   }else box.append(status,rule);
  }
  tableArea.append(el('h3','테이블','table-heading'));
  arena.append(tableArea);
  if(handArea!==box)arena.append(handArea);
  box.append(arena);
  if(s.table.length && !revealing){
   const table=el('div',undefined,'cards trick-table live-table');
   for(const [index,t] of s.table.entries()){
    const played=el('div',undefined,'trick-entry'), card=el('span');
    card.setAttribute('role','img');cardFace(card,t.card);
    const effect=s.tableVoiding?'':playedEffect(t,s.table,s.tableSilencedCall);
    const caption=el('small',undefined,'played-by');
    caption.title=name(t.seat)+effect;
    caption.append(el('span',s.players[t.seat].name,'play-name'),el('span',(t.seat+1)+'번'+effect,'play-number'));
    if(t===leader){
     played.classList.add('table-front-runner');
     const tag=el('span','현재 우세','leader-tag');
     tag.dataset.seat=t.seat;
     played.append(tag);
    }
    if(heldIn(s.table,t.seat,s.tableVoiding)){
     played.append(tableStamp(el('strong','보류','hold-stamp'),'hold',s.trick,t.seat,
      motion.arrivals?.live.length>0,performance.now()+(animateCards?trickCardsLandMs:0)));
    }
    played.append(withCardNote(t.card,card),caption);
    table.append(played);
    trackFlight(t,card,s.trick,motion.arrivals?.live.includes(t.seat));
   }
   const columns=el('div',undefined,'sheet-columns');
   columns.setAttribute('aria-hidden','true');
   for(const letter of ['순서','A','B','C','D','E','F'])columns.append(el('span',letter));
   const fields=el('div',undefined,'sheet-fields');
   for(const field of ['분류','값','담당'])fields.append(el('span',field));
   columns.append(fields);
   tableArea.append(columns);
   tableArea.append(table);
  }
 }
 if(s.phase==='score'||s.phase==='end'){
  const resultLabel=s.exitRace&&s.winners.some(seat=>s.players[seat].out)?'퇴사 성공':s.forfeitEnd&&s.exitRace?'부전승':'승리';
  const title=s.agreedRetirement?agreedRetirementTitle:s.phase==='end'?(s.winners.length?resultLabel+' · '+s.winners.map(name).join(', '):'경기 종료'):'라운드 정산';
  heading(title);
  const scored=scoredStaff(s);
  renderSettlement(s,title,scored,motion.freshSettlement,{rows:rankingRows,labels:rankLabels},motion.freshStamps);
  if(!revealing)box.append(btn(s.forfeitEnd||s.agreedRetirement?'결과 다시 보기':'정산 다시 보기',()=>$('settlement').showModal()));
  if(s.settlement){
   box.append(el('p',undefined,'settlement-progress'));
   if(!revealing&&s.me!==null&&!me.out){
    const confirm=btn('정산 확인',confirmAndCloseSettlement,false,'none');
    confirm.className='settlement-confirm';
    box.append(confirm);
   }
  }
  if(s.forfeitEnd)box.append(el('p','남은 재직자가 한 명 이하라 경기가 종료됐습니다.'));
 }
 function previousTrickButton(){
  const trigger=el('button','직전 트릭','previous-trick');
  trigger.type='button';
  trigger.setAttribute('aria-expanded','false');
  trigger.setAttribute('aria-controls','previous-trick-body');
  trigger.onclick=()=>{
   const existing=$('previous-trick-body');
   if(existing){existing.remove();trigger.setAttribute('aria-expanded','false');return}
   const last=s.history.at(-1);
   const panel=el('section',undefined,'trick-recap');
   panel.id='previous-trick-body';
   panel.setAttribute('aria-label','직전 트릭 기록');
   const close=el('button','닫기');
   close.onclick=()=>{panel.remove();trigger.setAttribute('aria-expanded','false');trigger.focus({preventScroll:true})};
   panel.append(close,el('strong',results.at(-1)));
   const list=el('ol');
   for(const entry of last.table){
    const won=!last.voided&&entry.seat===last.winner;
    const line=el('li',undefined,won?'recap-winner':'');
    line.append(el('span',name(entry.seat)),el('b',playedLabel(entry.card)+(last.voided?'':playedEffect(entry,last.table,last.silencedCall))+(won?' · 승리':'')));
    if(heldIn(last.table,entry.seat,last.voided))line.lastElementChild.append(el('span','보류','hold-record'));
    list.append(line);
   }
   panel.append(list);
   appendTrickStress(panel,s,last);
   trigger.after(panel);
   trigger.setAttribute('aria-expanded','true');
  };
  return trigger;
 }
 const results=(s.history||[]).map((h,i)=>{
  if(h.voided){
   const lead=s.players[h.nextLead];
   const hasNext=i+1<s.trickCount;
   const currentLead=i+1===s.history.length&&!s.table.length&&['play','bid-revision'].includes(s.phase)?s.players[s.turn]:null;
   const next=currentLead??lead;
   return (i+1)+'트릭 · '+(h.table.some(t=>t.card===59)?'기적의 칼퇴근으로 ':'')+'무효'+(hasNext&&next?' · 다음 선 '+next.name:'');
  }
  if(!s.players[h.winner]||!h.table.some(entry=>entry.seat===h.winner))return (i+1)+'트릭 · 승자 확인 중';
  const reason=(i+1)+'트릭 · '+name(h.winner)+' 승리 — '+trickReason(h,s.event.id,i+1,s.trickCount,s.balanceRulesV1);
  return h.nextLead===undefined?reason:reason+' 스테이플러 수집가 효과로 '+s.players[h.nextLead].name+'님이 다음 트릭을 시작해요.';
 });
 if(results.length && (['play','teams-review','bid-revision'].includes(s.phase) || (!s.forfeitEnd&&!s.agreedRetirement && ['score','end'].includes(s.phase)))){
  const last=s.history.at(-1);
  if(settledTable){
   arena.classList.add('settled-arena');
   arena.append(tableArea);box.append(arena);
  }
  if(revealing||reviewing||settledTable){
   const result=el('section',undefined,'last-trick');
   const title=el('h3',reviewing?'트릭 결과':'직전 트릭');
   const effects=motion.trickResolved?triggeredEffects(last,s):[];
   if(effects.length){
    if(reviewing)setTimeout(()=>{
     if(!result.isConnected)return;
     result.querySelector('.event-hit')?.remove();
     for(const card of result.querySelectorAll('.event-card-hit'))card.classList.remove('event-card-hit','event-card-fresh');
    },trickRevealMs);
    const effect=effects[0];
    const badge=el('span','이벤트 발동 · '+(effect.settled?'첫·마지막 승리 ':s.event.id===25?'말꼬리 ':'보정 ')+(effect.amount>0?'+':'')+stressValue(effect.amount),'event-hit');
    badge.setAttribute('role','status');
    title.append(' ',badge);
   }
   result.append(title);
   const cards=el('div',undefined,'cards trick-table');
   const wordTrap=wordTrapRecipient(s,last);
   for(const entry of last.table){
    const winner=entry.seat===last.winner;
    const caught=entry.seat===wordTrap;
    const item=el('div',undefined,'trick-entry'+(winner?' winning-card':''));
    item.style.setProperty('--trick-cue-delay',cueDelay+'ms');
    const broken=winner&&cueOnCard&&zeroBidCue.seat===entry.seat;
    if(winner&&motion.trickResolved)item.classList.add('trick-victory-fresh');
    const card=el('span');card.setAttribute('role','img');cardFace(card,entry.card);
    if(effects.some(e=>e.seat===entry.seat)){
     card.classList.add('event-card-hit');
     if(animateCards)card.classList.add('event-card-fresh');
    }
    const stampAt=performance.now()+cueDelay;
    const stampTrick=s.history.length;
    if(heldIn(last.table,entry.seat,last.voided)){
     item.append(tableStamp(el('strong','보류','hold-stamp'),'hold',stampTrick,entry.seat,motion.trickResolved,stampAt));
    }
    const playedBy=s.players[entry.seat].name+(last.voided?'':playedEffect(entry,last.table,last.silencedCall));
    const caption=el('small',winner||caught?undefined:playedBy,'played-by');
    caption.title=winner?playedBy+' · 트릭 승리':caught?playedBy+' · 말꼬리 +1':playedBy;
    if(winner){
     const stamp=el('span',undefined,'trick-victory-stamp');
     stamp.append(el('span','트릭 ','trick-victory-prefix'),'승리');
     caption.append(el('span',playedBy+' · ','trick-victory-player'),
      tableStamp(stamp,'win',stampTrick,entry.seat,motion.trickResolved,stampAt,!broken));
    }
    if(caught){
     const note=el('span','말꼬리 +1','word-trap-stamp');
     if(motion.trickResolved)note.setAttribute('role','status');
     note.setAttribute('aria-label',s.players[entry.seat].name+' · 말꼬리 +1'+(s.exitRace?' · 비딩 적중 시 정산에 반영':''));
     caption.append(tableStamp(note,'word',stampTrick,entry.seat,motion.trickResolved,stampAt));
    }
    if(broken){
     const seal=zeroBidSeal(motion.freshZeroBid);
     seal.removeAttribute('role');
     seal.setAttribute('aria-hidden','true');
     card.setAttribute('aria-label',card.getAttribute('aria-label')+' · 0비딩 깨짐');
     card.append(tableStamp(seal,'zero',stampTrick,entry.seat,motion.freshZeroBid,stampAt));
    }
    if(motion.moment==='copy'&&entry.card===last.table.find(t=>t.seat===last.winner)?.copiedCard)
     item.classList.add('office-source');
    item.append(card,caption);
    cards.append(item);
    trackFlight(entry,card,s.history.length,motion.arrivals?.completed.includes(entry.seat));
   }
   result.append(cards);
   tableArea.append(result);
  }
  const summary=el('div',undefined,'trick-result');
  summary.append(el('p',results.at(-1)));
  appendTrickStress(summary,s,last);
  // During play the recap is available on demand without displacing the hand.
  if(s.phase!=='play'||revealing)tableArea.append(summary);
 }
 if(motion.moment){
  const kind=motion.moment;
  const late=kind==='handoff'&&!revealing;
  const host=late?$('settlement-overview'):box.querySelector('.last-trick h3')??box.querySelector('.table-heading')??
   box.querySelector('.first-lead-note')??box.querySelector('h2');
  if(host){
   const tag=el('span',captions[kind],'office-caption');
   tag.setAttribute('role','status');
   if(kind==='nobody')tag.prepend(officeIllustration(6));
   if(late)host.append(tag);
   else if(host.matches('.first-lead-note,h2'))host.after(tag);
   else{
    if(host.firstChild?.nodeType===3)host.firstChild.textContent='';
    host.prepend(tag);
   }
   box.dataset.office=kind;
   setTimeout(()=>{if(tag.isConnected){
    tag.remove();
    if(host.matches('h3'))host.prepend(host.matches('.table-heading')?'테이블':'직전 트릭');
    delete box.dataset.office;
   }},2450);
  }
 }
 if(sceneCue&&!s.timedOut&&!motion.moment&&!motion.freshZeroBid)playSound(sceneCue,motion.trickResolved ? .93 : .38);
 tableScenes(s,motion,tableArea,animateCards);
 if(lastLight==='sunset'&&tableArea.dataset.light==='night'&&(motion.nextTrick||motion.trickResolved||motion.placed)){
  if(animateCards)transient(tableArea,'overtime');
  if(!s.timedOut&&!motion.freshZeroBid&&!motion.moment)playSound('fluorescent',effectsTailMs()/1000+.07);
 }
 const pick=watchPick(s);
 if(pick&&!revealing)box.append(pick);
 const hint=roundHint(s);
 if(s.hand.length && !me.out){
 if(!arena)box.append(handArea);
 handArea.append(el('h3',s.phase==='choose'&&me.submitted?'선택 완료 · 다른 직원 대기':'내 손패 · '+s.hand.length+'장'));
 if(s.phase==='play'){
  const progress=el('div',undefined,'hand-progress');
  const gap=me.bid-me.points;
  const status=liveZeroBid(s)||(gap>0?gap+'번 더 필요':gap===0?'더 안 이기면 적중':(-gap)+'번 초과');
  progress.append(el('strong','비딩 '+me.bid+'번 · '+(me.actualWins!==undefined&&me.actualWins!==me.points?'정산 '+me.points+'회 (실제 '+me.actualWins+'승)':'현재 '+me.points+'승')),el('span',status));
  handArea.append(progress);
 }
 const handClass=s.phase==='bid'?'cards hand-cards bid-hand':'cards hand-cards';
 const choosingCard=s.phase==='play'&&!revealing&&s.turn===s.me;
 const warning=el('p',undefined,'card-play-warning');
 warning.setAttribute('role','status');
 const row=el('div',undefined,handClass+(motion.newRound?' motion-deal':''));
 row.style.setProperty('--hand-count',s.trickCount??s.hand.length);
 // Keep the original five-card cadence and finish longer deals in the same window.
 const feedStep=260/Math.max(4,s.hand.length-1);
 if(motion.newRound&&s.hand.length>1&&s.round!==1)playSound('feed');
 if(choosingCard&&s.hand.length===1)row.classList.add('last-sheet');
 for(const c of s.hand){
  const allowed=s.phase==='choose'?!me.submitted:choosingCard&&s.legal.includes(c);
  const reason=choosingCard&&!allowed?blockedReason(s,c,symbols):'';
  const b=btn('',()=>{
   if(allowed)return action(s.phase==='choose'?'choose':'play',c);
   playSound('blocked');
   warning.textContent=reason;
  },!allowed&&!choosingCard,'none');
  cardFace(b,c);
  b.dataset.card=c;
  if(choosingCard){
   b.classList.add(allowed?'can-play':'cannot-play');
   if(!allowed)b.setAttribute('aria-disabled','true');
  }
  const decorated=withCardNote(c,b,reason);
  const slot=decorated===b?el('span'):decorated;
  if(slot!==decorated)slot.append(b);
  slot.classList.add('hand-card-slot');
  if(motion.newRound)slot.style.setProperty('--feed-delay',row.childElementCount*feedStep+'ms');
  handHover(slot);
  row.append(slot);
 }
 warning.id='card-play-warning';
 handArea.append(row,warning);
 if(s.phase==='play' && !revealing && s.turn===s.me && s.legal.length){
  const jump=btn('내 차례 · 손패로 이동',()=>{
   row.querySelector('button.playing-card.can-play')?.focus({preventScroll:true});
   row.scrollIntoView({block:'center'});
  });
  jump.className='hand-jump';jump.hidden=true;
  jump.replaceChildren(el('span','내 차례 · '),'손패로 이동');
  jump.setAttribute('aria-label','내 차례 · 손패로 이동');
  controls.lastElementChild.before(jump);
  handObserver=new IntersectionObserver(([entry])=>{jump.hidden=entry.intersectionRatio>=0.5},{threshold:[0,.5]});
  handObserver.observe(row);
 }
 }
 if(hint && ['choose','bid-revision'].includes(s.phase))box.append(el('p',hint,'rule-hint'));
 if(s.phase==='bid'){
  board.before(actionPanel);
  if(s.teamReward)box.prepend(el('small','전원 적중 시 재직자 모두 +1','office-rule'));
  box.prepend(el('h2',retiredWatching?'다른 참가자가 비딩하는 중':'이번에 몇 번 이길까요?'));
  if(s.event.id===11&&s.bidBeforeTransfer)box.append(el('p','비딩을 제출한 뒤에 전달할 카드 한 장을 골라요.','rule-hint'));
  if(!me.out){
   if(me.submitted)box.append(el('p','내 예측 '+s.myBid+'번 · 다른 참가자의 비딩을 기다리고 있어요.',motion.bidSubmitted?'bid-wait motion-bid-saved':'bid-wait'));
   else{
    const draftKey=s.code+':'+s.round;
    if(bidDraft?.key!==draftKey)bidDraft={key:draftKey,value:null};
    const choices=el('div',undefined,'bid-choices');
    const confirm=btn('',()=>action('bid',bidDraft.value),false,'none');
    confirm.className='confirm-bid';
    function updateChoice(){
     const value=bidDraft.value;
     for(const [i,option] of [...choices.children].entries())option.setAttribute('aria-pressed',String(i===value));
     confirm.disabled=value===null;
     confirm.textContent=value===null?'예측 횟수를 고르세요':value+'번으로 제출';
    }
    for(let i=0;i<=(s.bidMax??s.trickCount??5);i++){
     choices.append(btn(String(i),()=>{bidDraft.value=i;updateChoice()},false,'select'));
    }
    updateChoice();
    const advice=el('details',undefined,'bid-advice');
    advice.append(el('summary','비딩 정산 도움말'),bidOutcomes(s));
    const settings=$('match-settings-body');
    const menu=controls.querySelector('[aria-controls=match-settings]');
    menu.addEventListener('click',()=>settings.prepend(advice));
    const review=reviewChoice(s,bidDraft);
    if(review)box.append(review);
    box.append(choices,confirm);
   }
  }
 }
 if(['choose','bid-revision','play','teams-review','score','end'].includes(s.phase))board.before(actionPanel);
 if(s.phase==='play' && s.turn===s.me && !me.out && s.hand.includes(61) && !(s.table.at(-1)?.card<52)){
  const reason=s.hand.length===1?'마지막 한 장이라 복사 효과 없이 낼 수 있어요.':s.table.length?'바로 앞이 특수 카드라 지금은 복사할 수 없어요.':'첫 카드로는 복사할 대상이 없어요.';
  box.append(el('p','최종_진짜최종 · '+reason,'rule-hint'));
 }
 const historyDialog=$('trick-history');
 const tableSpecials=s.table.filter(({card})=>card>=52);
 if(results.length||tableSpecials.length){
  const renderHistory=()=>{
   const log=$('trick-history-body');
   log.replaceChildren(...s.history.map((h,i)=>{
    const entry=el('article');
    const cards=el('small',undefined,'trick-cards');
    for(const t of h.table){
     if(cards.hasChildNodes())cards.append(' / ');
     cards.append(name(t.seat)+' '+playedLabel(t.card)+(h.voided||t.copiedCard===undefined?'':' ('+label(t.copiedCard)+' 복사)'));
     if(heldIn(h.table,t.seat,h.voided))cards.append(el('span','보류','hold-record'));
    }
    entry.append(el('p',results[i]),cards);
    appendTrickStress(entry,s,h);
    for(const {card} of h.table)if(card>=52)entry.append(specialCardInfo(card));
    return entry;
   }));
   if(tableSpecials.length){
    const current=el('article');
    current.append(el('h3','이번 트릭의 특수 카드'),...tableSpecials.map(({card})=>specialCardInfo(card)));
    log.prepend(current);
   }
  };
  if(historyDialog.open)renderHistory();
  controls.prepend(btn('트릭 기록',()=>{renderHistory();historyDialog.showModal()},false,'open'));
 }else if(historyDialog.open)historyDialog.close();
 board.tabIndex=0;
 board.setAttribute('aria-label','참가자 및 관전자');
 roster.append(board);
 if(rosterFocused)board.focus({preventScroll:true});
 board.scrollTop=rosterScroll;
 if(actionScroll)actionPanel.scrollTop=actionScroll;
 const newLead=actionPanel.querySelector('.leader-tag');
 if(oldBox&&newLead&&oldLead.dataset.seat!==newLead.dataset.seat){
  const dest=newLead.getBoundingClientRect();
  const dx=oldBox.left+oldBox.width/2-dest.left-dest.width/2;
  newLead.animate([{transform:'translateX('+dx+'px)'},{transform:'none'}],
   {duration:290,easing:'cubic-bezier(.36,.05,.24,1)'}).id='lead-shift';
 }
 const now=performance.now(), nextFlights=new Map(), flights=[];
 for(const [index,{entry,element,fresh,key}] of tableCards.entries()){
  const running=activeCardFlights.get(key);
  if(typeof element.animate!=='function')continue;
  if(running){
   const elapsed=now-running.started;
   if(elapsed<running.options.duration+running.options.delay)flights.push({key,element,flight:running,elapsed});
   continue;
  }
  if(!fresh)continue;
  const own=entry.seat===s.me;
  const from=own?(ownOrigin??handArea.querySelector('.hand-cards')?.getBoundingClientRect()):seatSources.get(entry.seat)?.getBoundingClientRect();
  const dest=element.getBoundingClientRect();
  if(dest.width&&dest.height)flights.push({key,element,flight:{started:now,...cardFlight(from,dest,own,index)},elapsed:0});
 }
 for(const {animation} of activeCardFlights.values()){
  if(animation.playState==='running'||animation.pending)animation.cancel();
 }
 for(const {key,element,flight,elapsed} of flights){
  const animation=element.animate(flight.frames,flight.options);
  if(elapsed)animation.currentTime=elapsed;
  nextFlights.set(key,{...flight,animation});
 }
 activeCardFlights=nextFlights;
 renderTeamsReview(s);
}
let listing=false, directoryState=null, knownRooms=new Set();
let directoryRefreshTimer, refreshAfterListing=false;
function scheduleDirectoryRefresh(){
 if(s||document.hidden||directoryRefreshTimer)return;
 directoryRefreshTimer=setTimeout(()=>{
  directoryRefreshTimer=undefined;
  if(listing)refreshAfterListing=true;
  else listRooms();
 },400);
}
async function listRooms(){
 if(idleDisconnected||previewOnly||s||listing||document.hidden)return;
 listing=true;
 try{
  await ready;
  const {rooms}=await request({type:'list'});
  if(s)return;
  const joinable=r=>r.waiting&&r.count<6;
  rooms.sort((a,b)=>Number(joinable(b))-Number(joinable(a))||(b.createdAt??0)-(a.createdAt??0)||a.code.localeCompare(b.code));
  const signature=JSON.stringify(rooms.map(({code,waiting,count,mode,maxRounds,title,publicHostName})=>[code,waiting,count,mode,maxRounds,title,publicHostName]));
  if(signature===directoryState)return;
  const newRoom=rooms.some(r=>joinable(r)&&!knownRooms.has(r.code));
  knownRooms=new Set(rooms.map(r=>r.code));
  directoryState=signature;
  if(!rooms.length){roomsPager.update([el('p','열려 있는 방이 없어요. 첫 방을 만들어 보세요.','meta')]);return}
  roomsPager.update(rooms.map((room,index)=>{
   const row=el('div',undefined,'room-row'),copy=el('div');
   const title=room.title||(room.publicHostName?room.publicHostName+'의 회의실':'회의실 '+(index+1));
   copy.append(el('strong',title),el('small',room.count+' / 6명 · '+modeName(room.mode)+' · 최대 '+(room.maxRounds??(room.mode==='short'?5:10))+'라운드'));
   const caption=!room.waiting?'관전':room.count===6?'이어하기':'입장';
   row.dataset.entry=room.code;
   const actions=el('div',undefined,'directory-actions');
   actions.append(btn(caption,()=>enter(room.waiting?(room.count===6?'recover':'join'):'spectate',room.code),false,'none'));
   if(caption!=='이어하기')actions.prepend(btn('이어하기',()=>enter('recover',room.code),false,'none'));
   row.append(copy,actions);return row;
  }),newRoom);
 }catch(e){directoryState=null;roomsPager.update([el('p','방 목록을 불러오지 못했습니다.','meta')])}
 finally{
  listing=false;
  if(refreshAfterListing){refreshAfterListing=false;scheduleDirectoryRefresh()}
 }
}
async function enter(type,code){
 if(idleDisconnected){error('로비에 다시 연결한 뒤 이용해 주세요.');return}
 const name=confirmedNickname();
 if(!name){nickInput.focus();throw Error('게임 별명을 입력하고 확인해 주세요.')}

 if(type==='recover'&&!window.confirm('같은 별명의 자리를 이 기기로 옮길까요? 이전 기기에서는 더 이상 조작할 수 없어요.'))return;
 localStorage.setItem(key+'-name',name);await ready;
 const mode=type==='create'?document.querySelector('input[name=mode]:checked').value:undefined;
 const avatar=type==='spectate'?undefined:chosenAvatar;
 const extras={peerReview:$('peer-review').checked,teamReward:$('team-reward').checked};
 const createKey=key+'-pending-create';
 let createRequestId;
 if(type==='create'){
  const options=JSON.stringify([name,mode,avatar,extras]);
  const pending=JSON.parse(sessionStorage.getItem(createKey)??'null');
  createRequestId=pending?.options===options?pending.id:crypto.randomUUID();
  sessionStorage.setItem(createKey,JSON.stringify({options,id:createRequestId}));
 }
 try{
  const result=await request({type,name,code,avatar,mode,createRequestId,...(type==='create'?{...extras,quoteEvents:true,publicRoomAlias:sharedAlias}:{})});
  if(type==='create'){
   sessionStorage.removeItem(createKey);
   $('peer-review').checked=$('team-reward').checked=false;
  }
  if(result.createExpired)throw Error('이전에 만든 방이 만료됐어요. 다시 만들어 주세요.');
  accept(result);
  if(type==='create')notifyRoomCreated?.();
  playSound('join');
 }catch(e){await listRooms();throw e}
}
const ready=setup();ready.catch(e=>error(e.message));
const feedbackNote=$('feedback-note'),feedbackSend=$('feedback-send'),feedbackStatus=$('feedback-status');
const feedbackNotes=$('feedback-notes'),feedbackEmpty=$('feedback-empty');
const feedbackDate=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric'});
let feedbackRequest=0,feedbackSignature,feedbackRows=[],deletingNote;
function showFeedbackRows(){
 notesPager.update(feedbackRows);
 feedbackNotes.hidden=!feedbackRows.length;
 feedbackEmpty.hidden=!!feedbackRows.length;
 feedbackEmpty.textContent='아직 남겨진 글이 없어요.';
}
function updateDeleteButtons(){
 for(const row of feedbackRows){
  const button=row.querySelector('.delete-note');
  if(!button)continue;
  button.hidden=button.dataset.alias!==undefined&&button.dataset.alias!==confirmedNickname();
  button.disabled=!!deletingNote;
 }
}
nickInput.addEventListener('input',updateDeleteButtons);
async function removeNote(handle,note,alias,legacy){
 if(deletingNote||idleDisconnected||(!legacy&&(!alias||alias!==confirmedNickname())))return;
 const question=legacy?'작성자 확인 기능이 생기기 전 글은 누구나 삭제할 수 있어요. 이 글 한 건을 모두의 방명록에서 숨길까요?':
  '이 글을 삭제할까요? 삭제하면 되돌릴 수 없어요.';
 if(!confirm(question+'\n\n'+note))return;
 deletingNote=handle;
 updateDeleteButtons();
 feedbackStatus.textContent='삭제 중…';
 try{
  const result=await request(legacy?{type:'feedback-hide-legacy',ticket:handle}:{type:'feedback-delete',handle});
  if(!result.deleted)throw Error();
  ++feedbackRequest;
  feedbackSignature=undefined;
  feedbackRows=feedbackRows.filter(row=>row.dataset.entry!==handle);
  showFeedbackRows();
  feedbackStatus.textContent='글을 삭제했어요.';
 }catch(err){
  feedbackStatus.textContent=err.message==='예전 글은 잠시 후 다시 삭제해 주세요.'?err.message:'삭제하지 못했어요. 다시 시도해 주세요.';
  refreshFeedback();
 }finally{
  deletingNote=undefined;
  updateDeleteButtons();
 }
}
async function refreshFeedback(){
 updateDeleteButtons();
 if(idleDisconnected||s||document.hidden)return;
 if(previewOnly){feedbackEmpty.textContent='온라인에서 방명록을 볼 수 있어요.';return}
 const current=++feedbackRequest;
 try{
  await ready;
  const alias=confirmedNickname();
  const {notes}=await request({type:'feedback-list'});
  if(current!==feedbackRequest)return;
  const signature=JSON.stringify([alias,notes]);
  if(signature===feedbackSignature)return;
  feedbackSignature=signature;
  feedbackRows=notes.map(({note,date,handle,legacyTicket})=>{
   const entry=el('li'),time=el('time',feedbackDate.format(new Date(date)));
   entry.dataset.entry=date+note;
   time.dateTime=date;
   const body=el('p',note);
   body.append(sheetReader('검토 의견 · '+time.textContent,note));
   entry.append(body,time);
   const legacy=!!legacyTicket&&!handle;
   if(legacy||(handle&&alias)){
    const key=legacy?legacyTicket:handle;
    const button=el('button','삭제','delete-note');
    button.type='button';
    if(!legacy)button.dataset.alias=alias;
    button.setAttribute('aria-label',(legacy?'예전 글 삭제':'내 글 삭제')+' · '+note.slice(0,24));
    button.onclick=()=>removeNote(key,note,alias,legacy);
    entry.dataset.entry=key;
    entry.append(button);
   }
   return entry;
  });
  updateDeleteButtons();
  showFeedbackRows();
 }catch{
  if(current===feedbackRequest&&feedbackSignature===undefined)feedbackEmpty.textContent='방명록을 불러오지 못했어요.';
 }
}
function setFeedbackLocked(locked){feedbackNote.disabled=locked;feedbackSend.disabled=locked}
let feedbackDraft;
if(!previewOnly)ready.then(()=>setFeedbackLocked(idleDisconnected)).catch(()=>{
 feedbackStatus.textContent='연결을 확인하고 페이지를 새로고침해 주세요.';
});
$('game-feedback').onsubmit=async event=>{
 event.preventDefault();
 if(idleDisconnected||feedbackSend.disabled)return;
 if(!confirmedNickname()){feedbackStatus.textContent='게임 별명을 입력하고 확인해 주세요.';nickInput.focus();return}
 const value=feedbackNote.value.trim();
 if(!value){feedbackStatus.textContent='의견을 한 줄로 입력해 주세요.';feedbackNote.focus();return}
 setFeedbackLocked(true);
 feedbackStatus.textContent='보내는 중…';
 try{
  await ready;
  const alias=confirmedNickname();
  if(feedbackDraft?.value!==value||feedbackDraft.alias!==alias)feedbackDraft={value,alias,id:crypto.randomUUID()};
  const {submitted}=await request({type:'feedback-submit',value,publish:true,submissionId:feedbackDraft.id});
  if(!submitted)throw Error('의견을 보내지 못했어요.');
  feedbackDraft=undefined;
  feedbackNote.value='';
  feedbackStatus.textContent='방명록에 남겼어요.';
  playSound('confirm');
  refreshFeedback();
 }catch{
  feedbackStatus.textContent='의견을 보내지 못했어요. 다시 시도해 주세요.';
 }finally{
  setFeedbackLocked(false);
 }
};
$('create').onclick=()=>run(()=>enter('create'));
$('invite').onclick=()=>run(()=>enter('join',invite));
$('reload-rooms').onclick=listRooms;
const sharedRoom=localStorage.getItem(roomKey);
const saved=sessionStorage.getItem(roomKey)??sharedRoom;
const restored=!idleDisconnected&&!previewOnly&&saved&&(!invite||invite===saved)
 ?run(async()=>{await ready;accept(await request({type:'pulse',code:saved,lobbyIdleAge:0}))})
 :undefined;
roomInAnotherTab=!!(sharedRoom&&(!saved||(invite&&invite!==saved)));
startPresence(restored);
function refreshVisibleLobby(){
 if(idleDisconnected)return;
 listRooms();
 refreshLobbyChat(true);
 refreshFeedback();
}
const lobbyIdleMs=180000, lobbyWarningMs=150000;
function idleAge(now=Date.now()){return !s||s.phase==='lobby'?now-lastLobbyActivity:0}
function updateIdleBanner(age){
 $('lobby-idle').hidden=!idleDisconnected&&age<lobbyWarningMs;
 const message=idleDisconnected?'자리 비움으로 로비 연결이 끊겼어요.':'30초 안에 조작하지 않으면 자리 비움으로 연결이 끊겨요.';
 const label=$('lobby-idle-message');
 if(label.textContent!==message)label.textContent=message;
 $('lobby-reconnect').hidden=!idleDisconnected;
}
function disconnectIdleLobby(){
 idleDisconnected=true;
 sessionStorage.setItem(idleStorageKey,'yes');
 disconnectPresence?.();
 disconnectPresence=updatePresence=notifyRoomCreated=undefined;
 renderPresence(null,'unavailable');
 $('rooms').setAttribute('inert','');
 for(const id of ['create','invite','reload-rooms'])$(id).disabled=true;
 setFeedbackLocked(true);
 updateIdleBanner(0);
}
function recordLobbyActivity(event){
 if(!event.isTrusted||idleDisconnected)return;
 const now=Date.now(),age=idleAge(now);
 lastLobbyActivity=now;
 if(s?.phase==='lobby')heartbeat?.postMessage({lobbyActivity:now,immediate:age>=lobbyWarningMs});
 updateIdleBanner(0);
}
async function checkLobbyIdle(){
 if(previewOnly||idleDisconnected||idleLeaving)return;
 const age=idleAge();
 updateIdleBanner(age);
 if(age<lobbyIdleMs||busy)return;
 if(!s){disconnectIdleLobby();return}
 const code=s.code;
 idleLeaving=true;
 try{
  const result=await request({type:'leave',code,phase:'lobby',round:s.round,trick:s.trick??0});
  if((result.left||result.timedOut)&&s?.code===code&&s.phase==='lobby'){disconnectIdleLobby();returnToEntrance()}
 }catch{if(s?.code===code)await refresh()}
 finally{idleLeaving=false}
}
$('lobby-reconnect').onclick=()=>{
 idleDisconnected=false;
 sessionStorage.removeItem(idleStorageKey);
 lastLobbyActivity=Date.now();
 $('rooms').removeAttribute('inert');
 for(const id of ['create','invite','reload-rooms'])$(id).disabled=false;
 setFeedbackLocked(false);
 updateIdleBanner(0);
 startPresence();refreshVisibleLobby();
};
function pollWhileActive(refreshPanel){
 if(!idleDisconnected&&idleAge()<lobbyIdleMs)refreshPanel();
}
for(const event of ['pointerdown','keydown','wheel','touchstart','click']){
 document.addEventListener(event,recordLobbyActivity,{passive:true,capture:true});
}
if(idleDisconnected)disconnectIdleLobby();
setInterval(checkLobbyIdle,1000);
refreshVisibleLobby();
setInterval(pollWhileActive,8000,listRooms);
setInterval(pollWhileActive,4000,refreshLobbyChat);
setInterval(()=>{updateCountdown();updateSettlementProgress();updateBidRevisionProgress()},500);
function quietBotChat(){
 if(!botChatQueue.size)return;
 resetBotChat();
 const log=$('chat-log');
 chatCursors.delete(log);
 if(s)appendMessages(log,s.chat??[],s.version,true);
}
window.addEventListener('offline',()=>{skipRoomMotion=true;cancelStampMotion();quietBotChat()});
window.addEventListener('online',()=>{checkLobbyIdle();if(!idleDisconnected&&idleAge()<lobbyIdleMs)heartbeat?.postMessage('pulse')});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){skipRoomMotion=true;cancelStampMotion();return}
 checkLobbyIdle();
 if(idleDisconnected||idleAge()>=lobbyIdleMs)return;
 heartbeat?.postMessage('pulse');
 refresh();
 refreshVisibleLobby();
 announceLobbyReady();
 announceTurn();
});
setInterval(pollRoom,roomPollMs);
window.addEventListener('focus',()=>{
 checkLobbyIdle();
 if(idleDisconnected||idleAge()>=lobbyIdleMs)return;
 if(s)refresh();else listRooms();
});
