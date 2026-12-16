// Offline Windows preview. Supply PLAYWRIGHT_PATH, CHROME_PATH and FFMPEG_PATH.
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {eventFlavor,specialFlavor} from '../docs/card-flavor.mjs';
import {manageBot} from '../supabase/functions/game/office-bots.mjs';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {act,view,advanceSettlement} from '../supabase/functions/game/rules.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const legacy14=process.argv.includes('--legacy14');
const after=process.argv.find(x=>x.startsWith('--after='))?.split('=')[1];
const music=process.argv.includes('--music');
const dubReview=process.argv.includes('--dub-review');
const dub=dubReview||process.argv.includes('--dub');
const voice=process.argv.includes('--voice');
const stories=process.argv.includes('--stories');
const hold=process.argv.includes('--hold');
const paper=process.argv.includes('--paper');
const scenes=process.argv.includes('--scenes');
const event34=process.argv.includes('--event34')||legacy14;
const eventId=legacy14?14:34;
const variant=process.argv.find(x=>x.startsWith('--options='))?.split('=')[1];
const reviewOn=!variant||variant==='review',teamOn=!variant||variant==='team';
const mobile=process.argv.includes('--mobile'),prefix=mobile?'mobile':'desktop';
const out=path.resolve(process.env.PREVIEW_DIR||'../office-preview');
fs.mkdirSync(out,{recursive:true});
const file=name=>path.join(out,prefix+'-'+name);
const docs=fileURLToPath(new URL('../docs/',import.meta.url));
const browser=await chromium.launch({env:{...process.env,CHROME_LOG_FILE:file('chrome.log')},executablePath:process.env.CHROME_PATH,headless:true,args:['--disable-background-networking','--disable-extensions']});
try{
const page=await browser.newPage({viewport:mobile?{width:412,height:915}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile&&(event34||paper||scenes||music),deviceScaleFactor:1,serviceWorkers:'block'});
page.setDefaultTimeout(6000);
const errors=[];
page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
let s,code,version=0,disconnect=false,watching=false;
let testChat=[];
const snapshot=()=>({code,version,serverNow:Date.now(),...view(s,watching?'watch':'P0',watching),chat:testChat,waiting:[],spectators:watching?['관전PM']:[],spectating:watching});
const names=['모카PM','구름PM','토리PM','두부PM','후추PM','보리PM'];
async function api(a){
 if(a.type==='create'){
  assert.equal(a.peerReview,reviewOn);assert.equal(a.teamReward,teamOn);
  await dispatch({create:async(c,state)=>{code=c;s=state;return true}},'P0',a);
  names.slice(1,variant&&!reviewOn?5:6).forEach((name,i)=>act(s,'P'+(i+1),{type:'join',name}));
  version++;
 }else if(scenes&&a.type==='rematch'){
  await dispatch({get:async()=>({state:s,version}),create:async(c,state)=>{code=c;s=state;return true}},'P0',a);
  names.slice(1).forEach((name,i)=>act(s,'P'+(i+1),{type:'join',name}));
  version++;
 }else if(['bot-add','bot-remove'].includes(a.type)){
  manageBot(s,s.players[0],a,version,Date.now());version++;
 }else if(['start','play','bid','next','confirm-teams-review'].includes(a.type)){
  if(a.type==='bid'&&s.round===1)assert.equal(a.review,reviewOn?1:undefined);
  act(s,'P0',a);
  if(a.type==='confirm-teams-review')advanceSettlement(s,Date.now());
  version++;
  if(a.type==='start')deal(event34?2:1,[12,1,2,3,4,5]);
 }else if(!['read','pulse'].includes(a.type))return {rooms:[],notes:[],messages:[],version:0,image:''};
 return snapshot();
}
await page.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url());
 if(url.origin!=='http://127.0.0.1:8732')return route.abort();
 const p=url.pathname;
 if(p==='/api/session')return route.fulfill({json:{token:'local'}});
 if(p==='/api/game'){
  if(disconnect&&req.postDataJSON().type==='read'){
   disconnect=false;return route.abort();
  }
  try{return await route.fulfill({json:await api(req.postDataJSON())})}catch(e){errors.push(e.message);console.error(e);return route.fulfill({status:400,json:{error:e.message}})}
 }
 const asset=path.resolve(docs,p==='/'?'index.html':'.'+p);
 if(!asset.startsWith(docs)||!fs.existsSync(asset))return route.fulfill({status:404});
 if(p==='/')return route.fulfill({contentType:'text/html',body:fs.readFileSync(asset,'utf8').replace(/^---[\s\S]*?---/,'').replaceAll('{{ site.github.build_revision }}','preview')});
 if(p==='/config.js')return route.fulfill({contentType:'text/javascript',body:"export const url='',publishableKey=''"});
 return route.fulfill({path:asset});
});
// Capture only the Web Audio graph of this tab, without microphone or system audio.
await page.addInitScript(()=>{
 localStorage.setItem('resignation-king-music-volume','0');
 window.sfx=[];window.lines=[];
 const spoken=new WeakSet();
 const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(when,offset,...rest){
  const caption=document.querySelector('[data-voice]');
  if(arguments.length===0&&this.buffer&&caption&&!spoken.has(caption)){
   spoken.add(caption);
   const line={duration:this.buffer.duration,start:this.context.currentTime};
   window.lines.push(line);
   this.addEventListener('ended',()=>line.played=this.context.currentTime-line.start);
  }
  sfx.push([Date.now(),offset,this.playbackRate.value,Math.round(1000*(when-this.context.currentTime))]);
  return start.call(this,when,offset,...rest);
 };
 const connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(dest,...rest){
  if(dest===this.context.destination){
   const tap=this.context.createMediaStreamDestination();
   connect.call(this,tap);
   const rec=new MediaRecorder(tap.stream,{mimeType:'audio/webm;codecs=opus'});
   const chunks=[];
   rec.ondataavailable=e=>chunks.push(e.data);
   window.begin=()=>{rec.start();return Date.now()};
   window.finish=()=>new Promise(resolve=>{
    rec.onstop=()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks))};
    rec.stop();
   });
  }
  return connect.call(this,dest,...rest);
 };
});
function deal(round,cards,out=false){
 if(legacy14)delete s.outcomesV1;
 Object.assign(s,{round,phase:'bid',event:event34?eventId:23,turn:out?1:0,trick:1,history:[],table:[],order:[],winners:[],boundedBids:true,rankGroups:out?[[0]]:[]});
 for(const k of ['scoreUntil','scoreConfirmed','reviewCounts','reviewResult','officeStory'])delete s[k];
 for(const p of s.players){
  const i=p.seat,retired=out&&i===0;
  Object.assign(p,{hand:retired?[]:[cards[i],...Array.from({length:round-1},(_,j)=>13+i+j*6)],bid:null,delta:0,points:0,stress:retired?6:0,out:retired});
  if(out&&!retired)p.hand=[cards[i],...[13,18,26,31,39,44].slice(0,round-1).map(base=>base+5-i)];
  delete p.raceScore;
  if(!retired)s.order.push(i);
 }
 version++;
}
function bids(values){
 for(const seat of s.order)if(s.players[seat].bid===null)
  act(s,s.players[seat].uid,{type:'bid',value:values[seat],review:s.round===1&&seat<=3?0:undefined});
 version++;
}
function cards(){
 const trick=s.history.length;
 while(s.phase==='play'&&s.history.length===trick){
  const p=s.players[s.turn];act(s,p.uid,{type:'play',value:p.hand[0]});
 }
 advanceSettlement(s,Date.now());version++;
}
const wait=ms=>page.waitForTimeout(ms);
const shot=async name=>{
 await wait(320);
 await page.screenshot({path:file(name+'.png')});
 const dims=await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:innerHeight,
  hand:document.querySelector('.hand-cards')?.getBoundingClientRect().bottom,
  scroll:document.querySelector('.round-action')?.scrollHeight,client:document.querySelector('.round-action')?.clientHeight}));
 console.log(name,dims);
 assert.ok(dims.width<=(mobile?412:1440)+1);
 if(dims.hand)assert.ok(dims.hand<=dims.height+1);
};
const see=async sel=>page.locator(sel).first().waitFor({state:'visible'});
const cue=async kind=>{await see('[data-office="'+kind+'"] .office-caption');await wait(kind==='shutdown'?1300:485);await shot(kind)};
const click=sel=>page.locator(sel).first().click();
const frames=[];
const cdp=await page.context().newCDPSession(page);
cdp.on('Page.screencastFrame',f=>{
 cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});
 frames.push([f.metadata.timestamp*1000,Buffer.from(f.data,'base64')]);
});
async function checkCatalog(legacy){
 await click('#open-collection');
 for(const [group,expected] of [['special',specialFlavor],['event',eventFlavor.slice(0,34)]]){
  if(group==='event'&&!legacy)expected[14]=eventFlavor[34];
  await page.selectOption('#catalog-group',group);
  const cards=page.locator('#collected-cards article');
  const lines=await cards.evaluateAll(items=>items.map(item=>item.querySelector('.card-flavor')?.innerText));
  assert.ok(lines.every(line=>line?.trim()));
  assert.deepEqual(lines,expected);
  assert.equal(await cards.locator('.card-flavor:visible').count(),expected.length);
 }
}
async function checkArt(selector,name,id=eventId){
 const src=id===34?'events/34.webp':'events/today-deadline-approved-clock.webp';
 const art=page.locator(selector+'[src*="'+src+'"]');
 await art.scrollIntoViewIfNeeded();
 await art.evaluate(img=>img.decode());
 if(id===34)assert.deepEqual(await art.evaluate(img=>[img.naturalWidth,img.naturalHeight]),[672,672]);
 assert.ok(await art.isVisible());
 await shot(name);
}
const songs=[["leave-first.mp3","먼저 퇴사할게"],["flying-resignation.mp3","사직서를 날릴래"],["funky-funky-office.mp3","Funky Funky Office"],["work-my-pay.mp3","월급만큼만 일하겠습니다"],["not-my-job.mp3","그건 제 업무가 아닌데요"],["we-worked-hard.mp3","우리 참 열심히 살았죠"],["evening-freedom.mp3","저녁이라는 자유"],["uneventful-day.mp3","아무 일도 없는 하루"],["my-midnight.mp3","나만의 Midnight"],["rain-on-glass.mp3","유리 위의 새벽"],["last-train-blue-hour.mp3","막차 전의 블루아워"],["sea-after-dark.mp3","아무도 안 보는 바다"],["slow-steps.mp3","느린 걸음"],["one-more-lap.mp3","한 바퀴만 더"],["dont-turn-it-off.mp3","아직 끄지 마"]];
const instrumentalFiles=['lobby-jazz.mp3','lobby-alt.mp3','match.mp3','confidential-file.mp3','confidential-file-alt.mp3'];
const requests=[];
if(music){
 page.on('request',r=>{if(r.url().includes('office-bgm3'))requests.push(new URL(r.url()).pathname.split('/').at(-1))});
 await page.addInitScript(()=>{
  // Start on a track outside the manual selections below.
  const random=Math.random;
  Math.random=()=>.17;
  window.restoreMusicRandom=()=>{Math.random=random};
  window.musicStarts=[];window.playing=new Set();
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.duration>60&&args.length===2){
    musicStarts.push([this.buffer.duration,args[1]]);
    playing.add(this);this.addEventListener('ended',()=>playing.delete(this));
   }
   return start.apply(this,args);
  };
 });
}
async function level(n){
 await click('.sound-settings summary');
 await page.locator('#music-volume').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))},n);
 await click('.sound-settings summary');await wait(350);
}
async function chooseSong(i){
 await click('#music-list-open');
 assert.equal(await page.locator('#music-list li:visible').count(),22);
 const [file,title]=songs[i];
 await page.getByRole('button',{name:title,exact:true}).click();
 await page.waitForFunction(t=>document.getElementById('music-track').textContent===t,title);
 await wait(250);
 assert.equal(requests.at(-1),file);
 assert.equal(await page.evaluate(()=>playing.size),1);
 if(i===2)await shot('songs');
 await wait(2600);
 await page.keyboard.press('Escape');
}
try{
await page.goto('http://127.0.0.1:8732/');
if(event34)assert.deepEqual(await page.evaluate(()=>sfx),[]);
await page.fill('#nick',names[0]);await click('#confirm-nick');
if(mobile)await click('[data-lobby-tab=create]');
if(paper){
 const checkSound=async selector=>{
  await wait(300);await page.evaluate(()=>{sfx.length=0});
  if(mobile)await page.locator(selector).first().tap();else await click(selector);
  await wait(150);assert.deepEqual(await page.evaluate(()=>sfx.map(x=>x[1])),[4.55]);
 };
 await click('.sound-settings summary');
 await checkSound('#game-motion');await checkSound('#game-motion');
 await click('.sound-settings summary');await click('#music-list-open');
 await checkSound('.music-exclude input');await page.keyboard.press('Escape');
}
if(event34){
 const toggle=async(id,method,audible=true)=>{
  const input=page.locator('#'+id);
  const before=await input.isChecked();
  await page.evaluate(()=>{sfx.length=0});
  if(method==='keyboard')await input.press('Space');
  else await input.locator('..')[method]();
  await wait(220);
  assert.equal(await input.isChecked(),!before);
  assert.deepEqual(await page.evaluate(()=>sfx.map(x=>x[1])),audible?[4.55]:[],id+' '+method);
 };
 await wait(350);
 for(const id of ['peer-review','team-reward']){
  for(const method of mobile?['tap']:['click','keyboard']){
   await toggle(id,method);await toggle(id,method);
  }
 }
 await click('#sound-toggle');
 await toggle('peer-review',mobile?'tap':'click',false);
 await click('#sound-toggle');
 const volume=page.locator('#sound-volume');
 const setVolume=value=>volume.evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},value);
 const original=await volume.inputValue();
 await setVolume('0');await toggle('team-reward',mobile?'tap':'click',false);
 await setVolume(original);
 await page.evaluate(()=>{for(const id of ['peer-review','team-reward'])document.getElementById(id).checked=false});
 await wait(200);assert.deepEqual(await page.evaluate(()=>sfx),[]);
 await checkCatalog(false);
 await checkArt('#collected-cards img','catalog',34);await page.keyboard.press('Escape');
}
for(const id of ['peer-review','team-reward']){
 assert.equal(await page.isChecked('#'+id),false);if(id==='peer-review'?reviewOn:teamOn)await page.check('#'+id);
}
await shot(variant?'options-'+variant:'options');
await click('#create');await see('.lobby-ready');
let begin;
if(music){
 assert.deepEqual(requests,[]);
 await level(25);
 await page.waitForFunction(()=>musicStarts.length===1);
 await page.evaluate(()=>window.restoreMusicRandom());
 assert.equal(requests.length,1);
 assert.ok(!instrumentalFiles.includes(requests[0]));
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1});
 begin=await page.evaluate(()=>window.begin());
 await chooseSong(0);
 assert.deepEqual(requests.slice(1),[songs[0][0]]);
 await shot('lobby-track');
}
if(scenes){
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1});
 begin=await page.evaluate(()=>window.begin());
 await shot('lobby');
}
if(variant&&!reviewOn){
 await page.getByRole('button',{name:'AI 추가'}).click();await see('.bot-remove');
 assert.equal(s.players.at(-1).bot,true);
 await click('.bot-remove');await page.locator('.bot-remove').waitFor({state:'detached'});
 assert.equal(s.players.length,5);
 if(!reviewOn){await page.getByRole('button',{name:'AI 추가'}).click();await see('.bot-remove')}
}
await page.getByRole('button',{name:'게임 시작',exact:true}).click();
await see('.bid-choices');
assert.equal(await page.locator('.office-review').count(),Number(reviewOn));
assert.equal(await page.locator('.office-rule').count(),Number(teamOn));
if(reviewOn)await page.selectOption('.office-review','1');
await page.locator('.bid-choices button').nth(1).click();
if(scenes){await see('.blinds');await shot('opening');await wait(1250)}
await shot(variant?variant+'-bid':'bid');
if(process.argv.includes('--seven')){
 let heard=0;
 const hear=async kind=>{
  await page.locator('[data-voice="'+kind+'"]').waitFor({timeout:13500});
  await shot('voice-'+kind);
  await page.waitForFunction(n=>lines[n]?.played>0,heard);
  const played=await page.evaluate(()=>lines);
  assert.equal(played.length,++heard);
  const last=played.at(-1);
  assert.ok(last.played>=last.duration-.04);
  console.log('PASS',kind,last.played);
 };
 const beginRound=async (round,values)=>{
  deal(round,[12,1,2,3,4,5]);
  await see('.office-review');
  bids(values);
  await see('.hand-cards .can-play');
 };
 await click('.confirm-bid');await see('.bid-wait');
 testChat=[{id:1,name:'PM',bot:true,text:'확인했습니다.'}];version++;
 await page.waitForFunction(()=>document.querySelector('#chat-log .bot-badge'));
 await wait(1100);assert.equal(await page.evaluate(()=>lines.length),0);
 bids([1,0,0,0,0,0]);await hear('refusal');
 await click('#sound-toggle');
 await beginRound(2,[0,0,0,0,0,0]);
 await wait(2300);
 assert.equal(await page.evaluate(()=>lines.length),heard);
 await click('#sound-toggle');
 await beginRound(3,[0,0,0,0,0,0]);await hear('nobody');
 const score=async (round,stress,final=false)=>{
  await beginRound(round,[1,0,1,1,1,1]);
  s.players.forEach((p,i)=>p.hand=Array.from({length:round},(_,n)=>13*(n%4)+(i||12)));
  for(let n=1;n<round;n++)cards();
  await page.waitForFunction(n=>document.querySelector('.hand-cards')?.querySelectorAll('[data-card]').length===n,1);
  await wait(300);
  cards();
  s.players[0].stress=stress;
  if(final){
   s.phase='end';s.rankGroups=[[1],[2],[3],[4],[0],[5]];s.winners=[1];
   Object.assign(s.players[1],{out:true,stress:s.stressLimit});
  }
  await see('#settlement[open]');
 };
 await score(2,-1);await hear('handoff');
 await score(3,-1);await hear('employee');
 await score(4,-3);await hear('candidate');
 await score(5,0,true);await hear('lead');
 await page.locator('.office-epilogue').scrollIntoViewIfNeeded();
 await hear('hr');await hear('rep');
 assert.deepEqual(errors,[]);
 console.log('PASS seven',prefix);
}else if(event34){
 await checkCatalog(legacy14);
 await checkArt('#collected-cards img','room-catalog');await page.keyboard.press('Escape');
 assert.equal(await page.innerText('.event-preview-caption .card-flavor'),eventFlavor[eventId]);
 await checkArt('.event-preview-image','preview');
 const trigger=page.locator('.event-summary-trigger');
 if(mobile)await trigger.tap();else await trigger.hover();
 await checkArt('.comic-event img','detail');
 assert.equal(await page.innerText('.comic-event .event-flavor'),eventFlavor[eventId]);
 assert.deepEqual(errors,[]);console.log('PASS',prefix,'event',eventId);
}else if(variant){
 await click('.confirm-bid');await see('.bid-wait');
 bids([1,0,0,0,0,0]);await see('[data-office=refusal]');await click('.hand-cards [data-card="12"]');await see('.live-table');cards();
 await see('#settlement[open]');
 assert.equal(s.players[0].stress,teamOn?2:1);
 assert.equal(!!s.reviewResult,reviewOn);
 await shot(variant+'-score');assert.deepEqual(errors,[]);
 console.log('PASS',prefix,variant);
}else if(process.argv.includes('--checks')){
 await click('#sound-toggle');
 assert.equal(await page.getAttribute('#sound-toggle','aria-pressed'),'false');
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.gameMotion),'on');
 const eventAnimationName=()=>page.evaluate(()=>{
  const card=document.createElement('div');card.className='event-card-fresh';
  document.querySelector('#game').append(card);
  const name=getComputedStyle(card).animationName;card.remove();return name;
 });
 assert.equal(await eventAnimationName(),'effect-ink');
 await click('.sound-settings summary');await page.uncheck('#game-motion');await click('.sound-settings summary');
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.gameMotion),'off');
 assert.equal(await eventAnimationName(),'none');
 await click('.confirm-bid');await see('.bid-wait');
 await page.evaluate(()=>{sfx.length=0});
 bids([1,0,0,0,0,0]);await see('.office-caption');
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.gameMotion),'off');
 assert.equal(await page.evaluate(()=>document.getAnimations().filter(x=>x.animationName?.startsWith('office-')).length),0);
 await wait(1050);
 assert.equal(await page.evaluate(()=>sfx.length),0);
 assert.equal(await page.locator('.scene-flash').count(),0);
 await page.reload();await see('.hand-cards');assert.equal(await page.locator('.office-caption').count(),0);
 assert.equal(await page.getAttribute('#sound-toggle','aria-pressed'),'false');
 deal(2,[57,1,2,3,4,5]);
 s.players[0].avatar={gender:0,hair:1,face:0,glasses:1,hairColor:0,outfit:0};
 s.players[0].stress=5;
 bids([1,1,1,1,1,1]);
 await see('#round-players [data-mood=critical] canvas[data-ready]');
 assert.equal(await page.locator('.day-fx,.office-reaction').count(),0);
 await see('.hand-cards [data-card="57"]');await click('.hand-cards [data-card="57"]');
 await see('.live-table');await wait(550);
 assert.equal(await page.locator('.scene-flash').count(),0);
 assert.equal(await page.evaluate(()=>sfx.length),0);
 await page.emulateMedia({reducedMotion:'no-preference'});
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.gameMotion),'off');
 await click('.sound-settings summary');await page.check('#game-motion');await click('.sound-settings summary');
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.gameMotion),'on');
 assert.equal(await eventAnimationName(),'effect-ink');
 await click('.sound-settings summary');await page.uncheck('#game-motion');await click('.sound-settings summary');
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.gameMotion),'off');
 await click('#sound-toggle');
 deal(2,[59,1,2,3,4,5]);await see('.office-review');
 disconnect=true;await see('#error[data-offline]');
 bids([0,0,0,0,0,0]);await see('.hand-cards [data-card="59"]');
 await see('.table-area');assert.equal(await page.locator('.office-caption').count(),0);
 cards();await see('[data-office=shutdown]');
 await wait(1200);
 assert.equal(await page.evaluate(()=>sfx.filter(x=>x[1]===.92&&Math.abs(x[2]-.79)<.01).length),1);
 deal(5,[0,12,2,3,4,5],true);bids([0,5,0,0,0,0]);
 await see('.watch-pick button');await see('.vacated .art-vacancy');await shot('vacant');await click('.watch-pick button');await page.reload();
 await see('.watch-pick');assert.match(await page.innerText('.watch-pick'),/구름PM/);
 assert.equal(await page.locator('.watch-pick button').count(),0);
 watching=true;version++;await page.reload();await see('.watch-pick button');
 await page.locator('.watch-pick button').last().click();
 assert.match(await page.innerText('.watch-pick'),/아무도 없음/);
 assert.equal(await page.locator('.hand-cards').count(),0);
 assert.deepEqual(errors,[]);console.log('PASS mute, reduced motion, refresh, reconnect, duplicate, saved pick');
}else{
if(!scenes&&!music){await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1});begin=await page.evaluate(()=>window.begin())}
if(music){
 assert.equal(await page.innerText('#music-track'),songs[0][1]);
 assert.equal(await page.evaluate(()=>musicStarts.length),2);
 assert.equal(await page.evaluate(()=>playing.size),1);
 await wait(850);
 for(let i=1;i<songs.length;i++)await chooseSong(i);
 assert.deepEqual(requests.slice(1),songs.map(([file])=>file));
 await click('#music-pause');await wait(320);assert.equal(await page.evaluate(()=>playing.size),0);
 await click('#music-pause');await wait(350);assert.equal(await page.evaluate(()=>playing.size),1);
 assert.equal(requests.length,songs.length+1);
 await level(0);assert.equal(await page.innerText('#music-track'),'음악 꺼짐');
 await level(25);assert.equal(requests.length,songs.length+1);
 await click('#music-next');
 await page.waitForFunction(t=>document.getElementById('music-track').textContent!==t,songs.at(-1)[1]);
 await wait(400);assert.equal(await page.evaluate(()=>playing.size),1);
 const instrumentalTitles=['Checking the Time','One More Glance at the Clock','Cheeky Four-Note Hook','The Confidential File','The Sealed Dossier'];
 assert.ok(!instrumentalTitles.includes(await page.innerText('#music-track')));
 await click('#music-list-open');
 const pref=page.locator('#instrumental-only');
 assert.equal(await pref.isChecked(),false);
 await pref.check();
 assert.equal(await page.locator('#music-list li:visible').count(),5);
 assert.equal(await page.getByRole('button',{name:'Checking the Time',exact:true}).count(),1);
 await page.waitForFunction(()=>playing.size===1);
 await page.waitForFunction(titles=>titles.includes(document.getElementById('music-track').textContent),instrumentalTitles);
 await shot('instrumentals');
 await pref.uncheck();
 assert.equal(await page.locator('#music-list li:visible').count(),22);
 assert.equal(await page.getByRole('button',{name:'Checking the Time',exact:true}).count(),0);
 await page.waitForFunction(()=>playing.size===1);
 await page.waitForFunction(titles=>!titles.includes(document.getElementById('music-track').textContent),instrumentalTitles);
 const preRoundRequests=requests.length;
 await page.keyboard.press('Escape');
 bids([1,0,0,0,0,0]);await see('.hand-cards .can-play');cards();
 await see('[data-voice=perfect]');await shot('music-voice');
 await page.waitForFunction(()=>lines[0]?.played>0);
 assert.equal(await page.evaluate(()=>playing.size),1);
 assert.equal(requests.length,preRoundRequests);
 assert.deepEqual(errors,[]);
 console.log('music PASS',requests,await page.evaluate(()=>musicStarts));
}else if(after){
 const hear=async kind=>{
  const node=page.locator('[data-voice="'+kind+'"]');
  await node.waitFor({timeout:11000});
  await shot('spoken-'+kind);
  await page.waitForFunction(()=>lines.at(-1)?.played>0);
  const line=await page.evaluate(()=>lines.at(-1));
  assert.ok(line.played>=line.duration-.04,kind);
  console.log(kind,line);await wait(220);
 };
 const play=async values=>{bids(values);await see('.hand-cards .can-play');await wait(200);cards()};
 if(after==='exit'){
  await play([1,0,0,0,0,0]);await hear('perfect');
  deal(2,[12,61,3,4,5,6]);await see('.office-review');
  await play([1,1,1,1,1,1]);await hear('copy');
  // Start an independent one-card fixture, without the earlier round's reward marker.
  delete s.rewardRound;deal(1,[12,1,2,3,4,5]);await see('.office-review');
  await play([1,1,0,0,0,0]);await see('.glances');await shot('glances');await hear('alone');
  deal(2,[1,12,2,3,4,5]);await see('.office-review');
  await play([0,1,1,1,1,1]);await see('.last-trick');await page.locator('.last-trick').waitFor({state:'detached'});
  cards();await hear('zeroWin');
 }
 deal(3,[12,1,2,3,4,5]);s.maxRounds=3;
 s.players.forEach((p,i)=>{
  p.stress=[after==='exit'?5:after==='pm'?1:-2,4,3,2,1,0][i];
  p.hand=[0,13,26].map(base=>base+(i||12));
 });
 await see('.office-review');
 await play([after==='director'?1:3,1,1,1,1,1]);
 await see('.last-trick');await shot('lamps-'+after);
 await page.locator('.last-trick').waitFor({state:'detached'});
 cards();await see('.last-trick');await page.locator('.last-trick').waitFor({state:'detached'});
 cards();await see('.last-light');
 assert.equal(await page.locator('.last-light .lit').count(),0);
 await see('#settlement.final-result[open]');
 if(after!=='director'){await see(after==='exit'?'.walkout':'.late-worker');await wait(360);await shot('act-'+after);assert.equal(await page.locator('.score-act').count(),1)}
 await hear(after);
 assert.equal(await page.locator('#settlement-ranking li').count(),6);
 await page.locator('.office-epilogue').scrollIntoViewIfNeeded();
 await shot('ending-'+after);
 assert.match(await page.innerText('.office-epilogue'),after==='exit'?/전화 좀/:after==='pm'?/아직 회사/:/등기/);
 assert.equal(await page.evaluate(()=>lines.length),after==='exit'?5:1);
}else if(dub){
 const listen=async(kind,i)=>{
  await see('[data-voice="'+kind+'"]');
  if(kind==='miss'){
   assert.equal(await page.innerText('#settlement .missed-report'),'점심 회식은 없던 걸로 하죠.');
   assert.equal(await page.innerText('[data-voice=miss]'),'전원 비딩 실패');
  }
  await shot('line-'+kind);
  await page.waitForFunction(i=>lines[i]?.played!==undefined,i);
  const line=await page.evaluate(()=>lines.at(-1));
  assert.equal(await page.evaluate(()=>lines.length),i+1);
  assert.ok(line.played>=line.duration-.04,kind);
  console.log(kind,line);await wait(320);
 };
 if(dubReview){
  deal(2,[12,1,2,3,4,5]);await see('.office-review');
  s.specialCardsV3=true;
  s.players[0].hand[1]=64;
  s.players[1].hand[1]=25;
  bids([2,2,2,2,2,2]);await see('.hand-cards .can-play');
  cards();await see('.last-trick');await page.locator('.last-trick').waitFor({state:'detached'});
  cards();await see('#teams-review-dialog[open]');
  assert.equal(await page.evaluate(()=>lines.length),0);
  await click('#teams-review-confirm');
  await listen('miss',0);
 }else{
  // A void first trick leaves all six positive bids short.
  s.players[1].hand=[59];bids([1,1,1,1,1,1]);await see('.hand-cards .can-play');
  cards();await listen('miss',0);
  deal(2,[12,1,2,3,4,5]);await see('.office-review');
  s.players.forEach((p,i)=>p.hand[1]=i?13+i:25);
  bids([1,0,0,0,0,0]);await see('.hand-cards .can-play');
  cards();await see('.last-trick');await page.locator('.last-trick').waitFor({state:'detached'});
  cards();await listen('handoff',1);
  deal(3,[12,62,10,3,4,5]);await see('.office-review');
  bids([1,1,1,1,1,1]);await see('.hand-cards .can-play');cards();await listen('hold',2);
  deal(4,[12,59,10,3,4,5]);await see('.office-review');
  bids([1,1,1,1,1,1]);await see('.hand-cards .can-play');cards();await listen('clock',3);
  assert.equal(await page.evaluate(()=>lines.length),4);
 }
}else if(voice){
 for(const [i,kind] of ['idle','next','summary','mute'].entries()){
  const round=i+2;
  deal(round,[1,12,2,3,4,5]);
  await see('.office-review');bids([1,0,1,1,1,1]);await see('.hand-cards .can-play');
  if(kind==='summary'){
   for(let j=0;j<round-1;j++){
    s.players.forEach((p,k)=>p.hand[0]=k===0?12:1+k);
    cards();await see('.last-trick');await page.locator('.last-trick').waitFor({state:'detached'});
   }
   s.players.forEach((p,k)=>p.hand[0]=k===1?12:1+k);
  }
  cards();
  if(kind==='idle')await see('[data-reaction=soul] .art-coffee');
  await see('.rejection-caption');await shot(kind);
  if(kind!=='summary')assert.equal(await page.locator('.table-area .rejection-caption').count(),1);
  if(kind==='next'){
   const p=s.players[s.turn];act(s,p.uid,{type:'play',value:p.hand[0]});version++;
  }
  if(kind==='summary')await click('#settlement-breakdown summary');
  if(kind==='idle'){
   await page.locator('.last-trick').waitFor({state:'detached'});
   assert.equal(await page.locator('.table-area > .rejection-caption').count(),1);
  }
  if(kind==='mute')await click('#sound-toggle');
  await page.waitForFunction(i=>lines[i]?.played!==undefined,i);
  const measured=await page.evaluate(()=>lines.at(-1));
  console.log(kind,measured);
  assert.ok(kind==='mute'?measured.played<1.8:measured.played>=measured.duration-.04);
  await wait(220);
 }
 assert.equal(await page.locator('.rejection-caption').count(),0);
 assert.equal(await page.evaluate(()=>lines.length),4);
}else if(stories){
 const resolve=async(round,first,predictions,stress=[])=>{
  deal(round,first);
  if(round===3)s.turn=1;
  s.players.forEach((p,i)=>{
   p.stress=stress[i]||0;
   p.hand=[first[i],...[13,19,26,32].slice(0,round-1).map(base=>base+i)];
  });
  await see('.office-review');bids(predictions);await see('.play-arena .table-area');
  for(let i=0;i<round;i++){
   cards();
   if(i===0&&round<=3){await see('.last-trick');await wait(380);await shot('reaction-'+round)}
   if(round===3&&i===2)await see('[data-reaction=slump]');
   if(i<round-1){await see('.last-trick');await page.locator('.last-trick').waitFor({state:'detached'})}
  }
  await see('#settlement[open]');
 };
 await resolve(1,[12,62,11,1,2,3],[1,1,0,1,1,1]);
 await resolve(2,[12,62,11,1,2,3],[1,1,0,1,1,1]);
 await see('.office-relations');
 assert.match(await page.innerText('#settlement-breakdown'),/서운한/);
 assert.match(await page.innerText('#settlement-breakdown'),/인사팀/);
 await shot('rivals');
 await resolve(3,[62,12,11,1,2,3],[1,1,1,1,1,1]);
 await see('.office-relations');assert.match(await page.innerText('#settlement-breakdown'),/잘 기억/);
 await shot('revenge');
 await resolve(4,[1,2,3,4,5,12],[0,0,0,0,0,4],[5,5]);
 await see('[data-art="8"]');await page.locator('.office-surprise').scrollIntoViewIfNeeded();assert.match(await page.innerText('#settlement-breakdown'),/이직처/);await shot('pizza');
 await resolve(5,[1,2,3,4,5,12],[0,0,0,0,0,5],[5,5,5,5,5,5]);
 await see('[data-art="9"]');await page.locator('.office-surprise').scrollIntoViewIfNeeded();await shot('closed');
}else if(hold){
 const play=()=>{const p=s.players[s.turn];act(s,p.uid,{type:'play',value:p.hand[0]});version++};
 const ink=page.locator('.hold-stamp');
 const tool=ink.locator('[data-grip=hold]');
 deal(2,[12,1,62,3,4,5]);await see('.office-review');
 bids([1,1,1,1,1,1]);await see('.hand-cards .can-play');
 play();play();await see('.live-table .trick-entry:nth-child(2)');await wait(650);
 play();await tool.waitFor({state:'attached'});await see('[data-reaction=shock]');await wait(540);
 await page.screenshot({path:file('press.png')});
 await wait(550);await shot('held');
 const fits=()=>ink.evaluate(n=>{
  const r=n.getBoundingClientRect(),c=n.parentElement.querySelector('.playing-card').getBoundingClientRect();
  return r.left>=c.left&&r.right<=c.right&&r.top>=c.top&&r.bottom<=c.bottom&&n.offsetHeight<parseFloat(getComputedStyle(n).lineHeight)*2;
 });
 assert.ok(await fits());
 assert.equal(await ink.count(),1);
 assert.equal(await page.locator('.live-table .trick-entry:first-child .hold-stamp').count(),1);
 cards();await see('.last-trick .hold-stamp');await wait(880);await shot('result');assert.ok(await fits());
 await see('.previous-trick');await click('.previous-trick');await shot('recap');
 assert.equal(await page.locator('.trick-recap li:first-child .hold-record').count(),1);
 await click('.trick-recap button');
 await page.getByRole('button',{name:'트릭 기록',exact:true}).click();
 await see('#trick-history-body .hold-record');await page.keyboard.press('Escape');
 deal(3,[12,59,62,3,4,5]);await see('.office-review');bids([1,1,1,1,1,1]);await see('.hand-cards');
 play();play();play();await see('.live-table .trick-entry:nth-child(3)');assert.equal(await ink.count(),0);
 cards();await see('.last-trick');assert.equal(await ink.count(),0);
}else if(scenes){
 const setHands=hands=>s.players.forEach((p,i)=>p.hand=hands[i]);
 const turn=()=>{
  const p=s.players[s.turn];act(s,p.uid,{type:'play',value:p.hand[0]});version++;
 };
 const art=async kind=>{
  await see('.scene-flash.art-'+kind);
  if(kind==='phone')await see('[data-reaction=sweat]');
  if(kind==='clock')await see('[data-reaction=cheer]');
  await wait(295);await shot(kind);await wait(540);
  if(kind==='halo')assert.equal(await page.locator('.trick-stress li').count(),1);
 };
 const score=async round=>{
  await page.waitForFunction(r=>document.querySelector('#settlement').open&&document.querySelector('#settlement-kicker').textContent===r+'라운드',round);
  const board=page.locator('.settled-arena .table-area');
  const light=await board.getAttribute('data-light');
  assert.equal(await page.getAttribute('#settlement','data-light'),light);
  for(const node of [board,page.locator('.settlement-header')]){
   assert.ok((await node.evaluate(n=>getComputedStyle(n).backgroundImage)).includes('window-'+light+'.webp'));
  }
  assert.equal(await board.locator('.last-trick .playing-card').count(),6);
 };
 s.players[0].stress=s.stressLimit-1;
 s.players[1].stress=s.stressLimit-2;
 bids([0,0,0,0,0,0]);await see('.office-caption [data-art="6"]');await art('orbit');cards();
 await see('[data-reaction=soul]');
 await see('.desk-props .packing');await shot('morning-score');
 await score(1);await see('.filing');await shot('return');await wait(1200);
 assert.match(await page.innerText('.office-news'),/짐 풀어/);
 deal(2,[12,61,52,55,57,65]);
 setHands([[12,0],[61,62],[52,63],[55,64],[57,60],[65,59]]);
 await see('.office-review');bids([1,1,1,1,1,1]);await see('.hand-cards .can-play');
 turn();await see('.live-table');
 for(const kind of ['copy','chair','phone','capture','halo']){turn();await art(kind)}
 await wait(2100);
 const second=['hold','claim','chat','mail','clock'];
 for(let i=0;i<6;i++){
  const card=s.players[s.turn].hand[0];turn();
  if(card===0)await wait(900);else await art(second[card===59?4:card===60?3:card-62]);
 }
 await score(2);await wait(600);
 deal(3,[1,17,18,19,20,21]);s.maxRounds=4;
 setHands([[1,12,25],[17,22,30],[18,23,31],[19,24,32],[20,26,33],[21,27,34]]);
 await see('.office-review');await see('.lunch');await shot('lunch');bids([3,1,1,1,1,1]);await see('.hand-cards .can-play');
 cards();await art('dump');await wait(2000);
 cards();await see('.trick-victory-fresh');await wait(3000);
 cards();await art('pile');await score(3);await wait(550);
 deal(4,[12,1,2,3,4,5]);s.maxRounds=4;
 s.players.forEach((p,i)=>{
  p.stress=[5,3,-2,1,2,0][i];
  p.hand=[0,13,26,39].map(n=>n+(i||12));
 });
 await see('.office-review');bids([4,1,1,1,1,1]);await see('.after-hours');await shot('sunset');
 const sky=()=>page.locator('.after-hours').evaluate(e=>getComputedStyle(e).backgroundImage);
 const sunset=await sky();assert.match(sunset,/window-sunset/);
 for(let i=0;i<4;i++){
  cards();await see('.trick-victory-fresh');
  if(i===2){await shot('night');assert.match(await sky(),/window-night/)}
  if(i===3){await see('.last-light');
   assert.equal(await page.locator('.last-light').evaluate(n=>getComputedStyle(n,'::before').zIndex),'-1');
   await shot('night-score');assert.match(await sky(),/window-night/)}
  if(i===1)await see('.overtime');
  await wait(i===1?450:3000);
 }
 await score(4);await see('.paper-tower');await wait(420);await shot('personnel');
 assert.equal(await page.innerText('#settlement-title'),'인사발령 공고');
 await wait(1000);await shot('appointments');
 await see('.office-surprise [data-art="7"]');
 await click('.office-awards summary');
 await page.locator('.office-awards').evaluate(n=>n.scrollIntoView({block:'start'}));
 assert.ok(await page.locator('.prize-row').count()>=3);await shot('awards');
 await click('.office-awards summary');await click('.office-file summary');
 await page.locator('.office-file').evaluate(n=>n.scrollIntoView({block:'nearest'}));await shot('report');
 assert.match(await page.innerText('.office-file'),/보류·호출 차단/);
 await wait(1200);await click('#settlement-rematch');await see('.lobby-ready');
 await see('.replay-memo');await shot('replay');
 await page.getByRole('button',{name:'게임 시작',exact:true}).click();await see('.bid-choices');
 s.maxRounds=1;bids([1,1,1,1,1,1]);await see('.hand-cards .can-play');cards();
 await score(1);await click('.office-file summary');
 assert.match(await page.innerText('.office-file'),/연속 전적 · 2판/);
 await page.locator('.office-file').evaluate(n=>n.scrollIntoView({block:'nearest'}));await shot('series');await wait(1200);
}else if(paper){
 await page.locator('.bid-choices button').first().click();
 await click('.confirm-bid');await see('.bid-wait');
 bids([0,1,1,1,1,1]);await see('.last-sheet');await shot('corner');
 await click('.hand-cards [data-card="12"]');await see('.live-table');cards();
 await see('#settlement[open] .missed-report');await see('.lights-out');await shot('miss');
 assert.equal(await page.locator('.exit-lanyard').count(),0);
 await wait(900);
 deal(2,[12,1,2,3,4,5]);s.players[0].stress=s.stressLimit-1;
 await see('.office-review');await wait(850);
 bids([1,1,1,1,1,1]);await see('.hand-cards .can-play');await wait(600);cards();
 await see('.trick-victory-fresh');await wait(280);await shot('winner');
 await see('.last-sheet .can-play');await wait(750);cards();
 await see('#settlement[open] .exit-lanyard');await wait(170);await shot('badge');
 assert.ok(s.players[0].out);
 assert.equal(await page.locator('.missed-report').count(),0);
 await wait(1400);assert.equal(await page.locator('.exit-lanyard').count(),0);
 await click('#settlement-next');await see('.settled-arena .last-trick');
 await page.emulateMedia({colorScheme:'dark'});
 const settledBoard=page.locator('.settled-arena .table-area');
 assert.match(await settledBoard.evaluate(el=>getComputedStyle(el).backgroundImage),/window-morning/);
 assert.equal(await settledBoard.locator('.playing-card').count(),6);
 await shot('after-close');
 await page.getByRole('button',{name:'정산 다시 보기',exact:true}).click();
 await see('#settlement[open]');
 assert.equal(await page.locator('.exit-lanyard,.scene-flash').count(),0);
 await page.emulateMedia({colorScheme:'light'});
 deal(6,[12,1,2,3,4,5]);await see('.hand-card-slot:nth-child(6)');await wait(900);
 deal(7,[12,1,2,3,4,5]);await see('.hand-card-slot:nth-child(7)');
 const slots=page.locator('.hand-card-slot');
 const delays=await slots.evaluateAll(nodes=>nodes.map(n=>Math.round(1000*parseFloat(getComputedStyle(n).animationDelay))));
 assert.deepEqual(delays,[0,43,87,130,173,217,260]);
 await wait(850);
 if(!mobile){
  await slots.nth(3).hover();await wait(250);
  const hoverTimes=()=>page.evaluate(()=>sfx.filter(x=>x[1]===1.49&&Math.abs(x[2]-.94)<.001).map(x=>x[0]));
  const count=(await hoverTimes()).length;
  for(let seat=1;seat<=3;seat++){
   act(s,'P'+seat,{type:'bid',value:1});version++;await wait(1050);
  }
  assert.equal((await hoverTimes()).length,count);
  const a=await slots.first().boundingBox(),b=await slots.last().boundingBox();
  await page.mouse.move(a.x+5,a.y+a.height/2);
  await page.mouse.move(b.x+b.width-5,b.y+b.height/2,{steps:14});
  const times=(await hoverTimes()).slice(count);
  console.log('sweep ms',times.map(t=>t-times[0]));
  assert.ok(times.length&&times.every((t,i)=>!i||t-times[i-1]>=98));
 }
 await wait(500);
}else{
await shot('selection');
await wait(650);
await click('.confirm-bid');await see('.bid-wait');
bids([1,0,0,0,0,0]);await cue('refusal');
await wait(800);
await click('.hand-cards [data-card="12"]');await see('.live-table');cards();
await see('#settlement[open]');
assert.match(await page.innerText('#settlement-overview'),/전원 적중/);
assert.match(await page.innerText('#settlement-overview'),/실패 예상 3명/);
await shot('team');await wait(1400);
deal(2,[59,1,2,3,4,5]);await see('.office-review');bids([0,0,0,0,0,0]);await cue('nobody');
await wait(900);cards();await cue('shutdown');await wait(1200);
deal(3,[12,61,3,4,5,6]);bids([1,1,1,0,0,0]);
await see('.hand-cards [data-card="12"]');await wait(600);cards();await cue('copy');await wait(2050);
deal(4,[12,1,2,3,4,5]);bids([2,1,1,0,0,0]);
for(const p of s.players){
 const i=p.seat;
 p.hand=[18-i,31-i,39+(i===1?5:i===5?1:i),p.hand[0]];
}
for(let i=0;i<3;i++)cards();
await see('.hand-cards [data-card="12"]');await wait(1200);cards();await cue('handoff');
await see('#settlement[open]');await wait(950);
deal(5,[0,12,2,3,4,5],true);bids([0,5,0,0,0,0]);
await see('.watch-pick button');await shot('watch');await click('.watch-pick button');await wait(750);
await see('.watch-pick');
assert.match(await page.innerText('.watch-pick'),/구름PM/);
assert.equal(await page.locator('.office-caption').count(),0);
await wait(650);
for(let i=0;i<5;i++)cards();
await see('#settlement[open]');
assert.match(await page.innerText('#settlement-overview'),/몰래 예측 성공/);
await shot('prediction');await wait(1250);
deal(7,[0,12,2,3,4,5],true);await see('.first-lead-note');await wait(650);bids([0,0,1,1,1,1]);
for(let i=0;i<7;i++)cards();
await see('#settlement.final-result[open]');await page.waitForFunction(()=>document.querySelector('#settlement-kicker').textContent==='7라운드');await shot('story');assert.equal(await page.locator('#settlement-ranking .ranking-list li').count(),6);
assert.match(await page.innerText('#settlement-overview'),/서로 다른 내용/);
await wait(1850);
}
const end=await page.evaluate(()=>Date.now());
const audio=await page.evaluate(()=>finish());
fs.writeFileSync(file('effects.webm'),Buffer.from(audio,'base64'));
await cdp.send('Page.stopScreencast');
const cues=await page.evaluate(()=>sfx);
fs.writeFileSync(file('cues.json'),JSON.stringify(cues));
console.log('recorded',frames.length,begin,end,frames[0]?.[0],audio.length);
const ff=spawn(process.env.FFMPEG_PATH||'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-i',file('effects.webm'),'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-threads','4','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',file('preview.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']});
let idx=0;
for(let i=0;i<(end-begin)*.06;i++){
 while(frames[idx+1]?.[0]<=begin+i*1000/60)idx++;
 if(!ff.stdin.write(frames[idx][1]))await once(ff.stdin,'drain');
}
ff.stdin.end();assert.equal((await once(ff,'exit'))[0],0);
assert.deepEqual(errors,[]);
if(voice||dub||after||music){console.log('voice',await page.evaluate(()=>lines))}else if(hold||stories){console.log('PASS',stories?'stories':'hold')}else if(scenes){
 for(const rate of [1.52,2.17,1.32,1.67])assert.ok(cues.some(c=>Math.abs(c[2]-rate)<.001),'missing '+rate);
 assert.ok(cues.some(c=>c[1]===1.49&&Math.abs(c[2]-1.35)<.001));
 assert.ok(cues.some(c=>c[1]===.4&&Math.abs(c[2]-.8)<.001));
}else if(paper){
 assert.ok(cues.some(c=>c[1]===1.55&&Math.abs(c[2]-1.87)<.001));
 assert.ok(cues.some(c=>c[1]===.4&&Math.abs(c[2]-1.34)<.001));
 assert.ok(cues.some(c=>c[1]===.24&&Math.abs(c[2]-1.28)<.001));
}else for(const rate of [.76,.79,1.42,.72])assert.ok(cues.some(c=>Math.abs(c[2]-rate)<.001&&c[3]>=420&&c[3]<620),'cue '+rate);
}
} catch(e){await page.screenshot({path:file('failure.png')});console.error(await page.locator('#error').textContent());throw e}
}finally{await browser.close()}
