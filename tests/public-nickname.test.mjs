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
 const note={textContent:''},confirm={};
 const scope={
  $:id=>id==='nick'?nick:id==='confirm-nick'?confirm:note,key:'test',refreshFeedback(){},s:null,gameAlias,
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
  sessionStorage:{getItem:()=>legacy},
  window:{addEventListener:(k,f)=>{events[k]=f}},
  clearTimeout(){},setTimeout:f=>f(),error:m=>errors.push(m)
 };
 const api=runInNewContext(source+'\nupdatePresence=track; ({publish:publishPresence,confirmedNickname,room(state){s=state;publishPresence()}});', {...scope,track:(...args)=>sent.push(args)});
 return {nick,note,confirm,sent,events,inputEvents,errors,...api};
}
const aliasKey='test-presence-consent';
test('an autofilled game nickname with no known public preference remains anonymous',()=>{
 const store=new Map(),tab=browser(store);
 tab.publish();
 assert.deepEqual(tab.sent,[['main','']]);
 assert.equal(store.has(aliasKey),false);
});
test('confirming the nickname publishes and survives reload in the main lobby and waiting room',()=>{
 const store=new Map(),tab=browser(store);
 tab.nick.value='새별명';tab.inputEvents.input();
 assert.equal(tab.confirmedNickname(),'');
 tab.confirm.onclick();
 assert.deepEqual(tab.sent.at(-1),['main','새별명']);
 const again=browser(store);again.publish();
 assert.deepEqual(again.sent.at(-1),['main','새별명']);
 again.room({phase:'lobby',me:0,players:[{name:'방 참가 이름'}]});
 assert.deepEqual(again.sent.at(-1),['room','새별명']);
});
test('previous opt-outs stay anonymous on load until the player confirms the name after the notice',()=>{
 const store=new Map([[aliasKey,'공개별명']]),other=browser(store);
 store.set(aliasKey,'');
 other.events.storage({key:aliasKey,newValue:''});
 assert.deepEqual(other.sent.at(-1),['main','']);
 assert.equal(store.get(aliasKey),'');
 assert.match(other.note.textContent,/공개됩니다.*확인/);
 other.inputEvents.keydown({key:'Enter',isComposing:true});
 assert.equal(store.get(aliasKey),'');
 other.nick.value='확인한별명';other.inputEvents.keydown({key:'Enter',preventDefault(){}});
 assert.deepEqual(other.sent.at(-1),['main','확인한별명']);
 const legacy=browser(new Map(),'');
 legacy.publish();
 assert.deepEqual(legacy.sent.at(-1),['main','']);
 legacy.confirm.onclick();
 assert.deepEqual(legacy.sent.at(-1),['main','게임별명']);
});
test('an edited or empty nickname cannot be used before confirmation',()=>{
 const store=new Map([[aliasKey,'이전별명']]),tab=browser(store);
 tab.nick.value='';tab.inputEvents.input();
 assert.equal(tab.confirmedNickname(),'');
 tab.nick.value='새별명';tab.inputEvents.input();
 assert.equal(tab.confirmedNickname(),'');
 tab.confirm.onclick();
 assert.deepEqual(tab.sent.at(-1),['main','새별명']);
});
test('a failed preference write does not publish the newly entered nickname',()=>{
 const store=new Map();store.set=()=>{throw Error('denied')};
 const tab=browser(store);tab.confirm.onclick();
 assert.deepEqual(tab.sent.at(-1),['main','']);
 assert.equal(tab.errors.length,1);
});
