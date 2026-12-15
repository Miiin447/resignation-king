// Run with PLAYWRIGHT_PATH and CHROME_PATH as in office-preview.mjs.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const docs=fileURLToPath(new URL('../docs/',import.meta.url));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--mute-audio']});
try{
 const page=await browser.newPage();
 await page.route('http://music.test/**',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<button id="start">Start</button><div class="table-area"></div>'});
  return route.fulfill({path:path.join(docs,url.pathname)});
 });
 await page.addInitScript(()=>{
  Math.random=()=>0;
  const connections=new WeakMap(), changes=new WeakMap();
  window.started=[];
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(dest,...args){connections.set(this,dest);return connect.call(this,dest,...args)};
  const target=AudioParam.prototype.setTargetAtTime;
  AudioParam.prototype.setTargetAtTime=function(...args){
   if(!changes.has(this))changes.set(this,[]);changes.get(this).push(args);return target.apply(this,args);
  };
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){started.push({source:this,args});return start.apply(this,args)};
  window.musicGains=()=>{
   const source=started.find(({source})=>source.buffer?.duration>60)?.source;
   const gains=[];for(let n=connections.get(source);n;n=connections.get(n))if(n instanceof GainNode)gains.push(changes.get(n.gain)||[]);
   return gains;
  };
 });
 await page.goto('http://music.test/');
 await page.evaluate(async()=>{
  window.audio=await import('/sound.js');
  document.querySelector('#start').onclick=()=>audio.unlockSound();
 });
 await page.click('#start');
 await page.waitForFunction(()=>audio.musicPosition()?.duration>60);
 const before=await page.evaluate(()=>musicGains());
 assert.equal(before.length,2);
 assert.ok(before[1].some(([value])=>value===.4));
 const played=await page.evaluate(async()=>{
  const cues=['turn','bids','bid-confirm','round','round-end','win','resign-win'];
  const ok=cues.every(cue=>audio.playSound(cue));
  return ok&&await audio.playTurnCall(()=>true);
 });
 assert.equal(played,true);
 await page.evaluate(()=>{
  const state={code:'TEST',round:1,phase:'play',history:[],table:[]};
  audio.queueVoice('hold',state,()=>state);
 });
 await page.waitForFunction(()=>started.some(({args})=>args.length===0));
 assert.deepEqual(await page.evaluate(()=>musicGains()),before);
 await page.evaluate(()=>audio.setMusicVolume(25));
 assert.equal(await page.evaluate(()=>musicGains()[1].at(-1)[0]),.2);
 console.log('PASS real Web Audio: music gain unchanged by effects, turn call and voice');
}finally{await browser.close()}
