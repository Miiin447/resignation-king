import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {stampTimeline} from '../docs/stamp-motion.mjs';

test('only a new stamp impression starts a timeline, and rerenders retain its clock',()=>{
 const stamps=stampTimeline();
 assert.equal(stamps.observe(1,'우수 직원',false,10),undefined);
 assert.equal(stamps.observe(1,'우수 직원',true,20),undefined);
 assert.equal(stamps.observe(1,'임원 후보',true,30),30);
 assert.equal(stamps.observe(1,'임원 후보',true,40),30);
 assert.equal(stamps.justPressed(1,530),true);
 assert.equal(stamps.justPressed(1,550),false);
 assert.equal(stamps.observe(1,'',true,700),undefined);
 assert.equal(stamps.observe(1,'우수 직원',true,720),720);
});
test('hiding or closing cancels a press without replaying the same ink',()=>{
 const stamps=stampTimeline();
 assert.equal(stamps.observe('result:1','임원 등기',true,500),500);
 stamps.cancel();
 assert.equal(stamps.observe('result:1','임원 등기',false,650),undefined);
 assert.equal(stamps.observe('result:1','임원 등기',true,710),undefined);
 stamps.clear();
 assert.equal(stamps.observe('result:1','임원 등기',true,1240),1240);
});


test('audible stamp contacts coalesce by time, respect visible surfaces and cancel pending playback',()=>{
 const source=readFileSync(new URL('../docs/stamp-motion.mjs',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('export function stampContacts'),source.indexOf('export function pressStamp')).replace('export function','function');
 const queued=[];
 let now=0, count=0;
 const surface={contains:node=>node===surface};
 const document={hidden:false,elementFromPoint:()=>surface};
 const ink={isConnected:true,checkVisibility:()=>true,closest:()=>surface,getBoundingClientRect:()=>({left:0,top:0,width:20,height:10})};
 const create=runInNewContext('const CONTACT_MS=240;'+code+';stampContacts',{
  document,performance:{now:()=>now},setTimeout:fn=>queued.push(fn),requestAnimationFrame:fn=>queued.push(fn)
 });
 const contacts=create(()=>count++);
 const flush=()=>{while(queued.length)queued.shift()()};
 contacts.schedule(ink,0,true);contacts.schedule(ink,0,true);
 now=250;flush();assert.equal(count,1);
 contacts.schedule(ink,500,false);now=510;flush();assert.equal(count,2);
 contacts.schedule(ink,750,true);contacts.cancel();now=1000;flush();assert.equal(count,2);
 contacts.schedule(ink,1200,false);document.hidden=true;now=1210;flush();assert.equal(count,2);
 document.hidden=false;document.elementFromPoint=()=>null;
 contacts.schedule(ink,1450,false);now=1460;flush();assert.equal(count,2);
});
test('the new contact WAV is short and leaves peak headroom',()=>{
 const wav=readFileSync(new URL('../docs/audio/wood-stamp-contact.wav',import.meta.url));
 assert.equal(wav.toString('ascii',0,4),'RIFF');
 assert.equal(wav.readUInt16LE(22),1);
 const duration=wav.readUInt32LE(40)/2/wav.readUInt32LE(24);
 assert.ok(duration>=.12&&duration<=.25);
 let peak=0;
 for(let i=44;i<wav.length;i+=2)peak=Math.max(peak,Math.abs(wav.readInt16LE(i))/32768);
 assert.ok(peak>.45&&peak<.65);
});
