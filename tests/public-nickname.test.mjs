import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import {gameAlias} from '../docs/lobby-presence.js';

const app=readFileSync(new URL('../docs/app.js',import.meta.url),'utf8');
const source=app.slice(app.indexOf('const nickInput='),app.indexOf('const presenceDialog='));
function browser(store,legacy=null){
 const sent=[],events={},inputEvents={},errors=[];
 const nick={value:'게임별명',focus(){},addEventListener:(k,f)=>{inputEvents[k]=f}};
 const consent={checked:false};
 const scope={
  $:id=>id==='nick'?nick:consent,key:'test',s:null,gameAlias,
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
  sessionStorage:{getItem:()=>legacy},
  window:{addEventListener:(k,f)=>{events[k]=f}},
  clearTimeout(){},setTimeout:f=>f(),error:m=>errors.push(m)
 };
 const publish=runInNewContext(source+'\nupdatePresence=track; publishPresence;', {...scope,track:(...args)=>sent.push(args)});
 return {nick,consent,sent,events,inputEvents,errors,publish};
}
const aliasKey='test-presence-consent';
test('a saved private nickname and edits remain anonymous without explicit consent',()=>{
 const store=new Map(),tab=browser(store);
 tab.publish();
 tab.nick.value='비공개';tab.inputEvents.input({});
 assert.deepEqual(tab.sent,[['main','']]);
 assert.equal(store.has(aliasKey),false);
});
test('explicit public nickname choice survives a reload or another tab',()=>{
 const store=new Map(),tab=browser(store);
 tab.consent.checked=true;tab.consent.onchange();
 assert.deepEqual(tab.sent.at(-1),['main','게임별명']);
 const again=browser(store);again.publish();
 assert.equal(again.consent.checked,true);
 assert.deepEqual(again.sent.at(-1),['main','게임별명']);
});
test('withdrawal propagates to another tab and overrides older session choices',()=>{
 const store=new Map([[aliasKey,'공개별명']]),tab=browser(store),other=browser(store);
 tab.consent.checked=false;tab.consent.onchange();
 other.events.storage({key:aliasKey,newValue:store.get(aliasKey)});
 assert.deepEqual(other.sent.at(-1),['main','']);
 assert.equal(other.consent.checked,false);
 assert.equal(browser(store,'이전별명').consent.checked,false);
});
test('a failed preference write does not publish the newly entered nickname',()=>{
 const store=new Map();store.set=()=>{throw Error('denied')};
 const tab=browser(store);tab.consent.checked=true;tab.consent.onchange();
 assert.equal(tab.consent.checked,false);
 assert.deepEqual(tab.sent.at(-1),['main','']);
 assert.equal(tab.errors.length,1);
});
