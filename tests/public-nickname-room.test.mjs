import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {gameAlias,connectLobbyPresence} from '../docs/lobby-presence.js';

const app=readFileSync(new URL('../docs/app.js',import.meta.url),'utf8');
const section=(from,to)=>app.slice(app.indexOf(from),app.indexOf(to));
const identity=section('const nickInput=', 'async function startPresence(');
const entry=section('async function enter(', 'const ready=setup()');
const aliasKey='test-presence-consent';
const el=(tag,textContent)=>({
 tag,textContent,children:[],handlers:{},focus(){},showModal(){this.open=true},
 addEventListener(type,fn){this.handlers[type]=fn},
 replaceChildren(){this.children=[]}, append(...nodes){this.children.push(...nodes)}
});
const storage=values=>({
 getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)
});
function fixture(){
 const rooms=new Map(), active={}, subscriptions=new Set();
 const store={
  async create(code,state){rooms.set(code,{version:1,state:structuredClone(state)});return true},
  async get(code){return structuredClone(rooms.get(code))},
  async save(code,version,state){
   if(rooms.get(code)?.version!==version)return false;
   rooms.set(code,{version:version+1,state:structuredClone(state)});return true;
  }
 };
 const send=(user,command)=>dispatch(store,user,command,()=>1000);
 function browser(user,{saved=new Map(),session=new Map()}={}){
  const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,el(id));return nodes.get(id)};
  $('nick').value=saved.get('test-name')??'';
  const sandbox={
   $,el,s:null,idleDisconnected:false,key:'test',refreshFeedback(){},gameAlias,window:{addEventListener(){}},
   localStorage:storage(saved),sessionStorage:storage(session),
   chosenAvatar:null,ready:Promise.resolve(),error(){},playSound(){},listRooms:async()=>{},
   request:command=>send(user,command)
  };
  const api=runInNewContext(identity+entry+`
   function accept(snapshot){s=snapshot;publishPresence()}
   ({enter,accept,renderPresence,openPresence,useTrack(fn){updatePresence=fn;publishPresence()}})
  `,sandbox);
  const peer={
   on(event,filter,fn){if(event==='presence')subscriptions.add(fn);return this},
   subscribe(fn){fn('SUBSCRIBED')},
   async track(payload){active[user]=[payload];for(const sync of subscriptions)sync();return 'ok'},
   presenceState:()=>active
  };
  const provider=connectLobbyPresence({channel:()=>peer},user,api.renderPresence);
  api.useTrack(provider.update);
  const edit=name=>{
   const input=$('nick');input.value=name;input.handlers.input?.({inputType:'insertText',isComposing:false});
  };
  const list=()=>$('presence-aliases').children.map(row=>row.children.map(cell=>cell.textContent));
  return {...api,edit,list,saved,$,confirm:()=>$('confirm-nick').onclick()};
 }
 return {send,browser,active};
}

test('two people must confirm a name before joining by invite and appear in another browser',async()=>{
 globalThis.window={addEventListener(){}};
 Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true});
 const game=fixture();
 const lobby=await game.send('host',{type:'create',name:'호스트',mode:'short'});
 const observer=game.browser('viewer');
 const a=game.browser('a'), b=game.browser('b',{saved:new Map([[aliasKey,'']])});
 a.edit('예시 가');b.edit('예시 나');
 await assert.rejects(a.enter('join',lobby.code),/확인/);
 a.confirm();b.confirm();
 await a.enter('join',lobby.code);await b.enter('join',lobby.code);
 await new Promise(resolve=>setImmediate(resolve));
 observer.openPresence();
 assert.deepEqual(observer.list(),[['대기방','예시 가'],['대기방','예시 나']]);
 assert.match(observer.$('presence-summary').textContent,/접속 3명.*메인 대기 1명.*대기방 2명/);
 const reopened=game.browser('a',{saved:a.saved});
 reopened.accept(await game.send('a',{type:'pulse',code:lobby.code}));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(game.active.a[0].alias,'예시 가');
});

test('autofill alone remains private on join and pulse; a previously public legacy alias still works',async()=>{
 globalThis.window={addEventListener(){}};
 Object.defineProperty(globalThis,'navigator',{value:{onLine:true},configurable:true});
 const game=fixture();
 const lobby=await game.send('host',{type:'create',name:'호스트',mode:'short'});
 const saved=new Map([['test-name','저장된 이름']]);
 const a=game.browser('a',{saved});
 await assert.rejects(a.enter('join',lobby.code),/확인/);
 await game.send('a',{type:'join',code:lobby.code,name:'저장된 이름'});
 const b=game.browser('b',{saved:new Map([['test-name','이전공개']]),session:new Map([[aliasKey,'이전공개']])});
 await b.enter('join',lobby.code);
 const untouched=game.browser('a',{saved});
 untouched.accept(await game.send('a',{type:'pulse',code:lobby.code}));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(game.active.a[0].activity,'room');
 assert.equal(game.active.a[0].alias,undefined);
 assert.equal(game.active.b[0].alias,'이전공개');
});
