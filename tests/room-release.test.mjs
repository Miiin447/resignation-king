import assert from 'node:assert/strict';
import test from 'node:test';
import {dispatch,sweep} from '../supabase/functions/game/service.mjs';

test('a release retires older open rooms without changing their records and requires a confirmed name',async()=>{
 const records=new Map(), listCalls=[];
 let saved=0;
 const store={
  async create(code,state){records.set(code,{version:1,state:structuredClone(state)});return true},
  async get(code){return structuredClone(records.get(code))},
  async list(release){listCalls.push(release);return [...records].filter(([,r])=>release===undefined||r.state.roomRelease===release).map(([code])=>({code}))},
  async save(code,version,state){saved++;records.set(code,{version:version+1,state:structuredClone(state)});return true}
 };
 const send=(uid,command,release)=>dispatch(store,uid,command,()=>1000,undefined,release);
 const old=await send('host',{type:'create',name:'이전 방'});
 await send('viewer',{type:'join',code:old.code,name:'이전 참가자'});
 const record=structuredClone(records.get(old.code));
 const before=saved;
 assert.deepEqual(await send('viewer',{type:'pulse',code:old.code},2),{
  code:old.code,version:record.version,roomAccessExpired:true,roomReset:true
 });
 await assert.rejects(send('unrelated',{type:'join',code:old.code,name:'새 별명',confirmedNickname:'새 별명',roomRelease:2},2),/닫힌 방/);
 await assert.rejects(send('host',{type:'create',name:'이전 화면'},2),/새로고침/);
 await assert.rejects(send('host',{type:'create',name:'입력만',roomRelease:2},2),/별명.*확인/);
 await assert.rejects(send('host',{type:'create',name:'다른 별명',confirmedNickname:'확인한 별명',roomRelease:2},2),/별명.*확인/);
 for(const type of ['lobby-chat-send','feedback-submit'])
  await assert.rejects(send('host',{type,roomRelease:2},2),/별명.*확인/);
 assert.deepEqual(await send('host',{type:'list'},2),{rooms:[]});
 await sweep(store,()=>1000,2);
 assert.deepEqual(records.get(old.code),record);
 assert.equal(saved,before);
 const newer=await send('host',{type:'create',name:'확인 별명',confirmedNickname:'확인 별명',roomRelease:2},2);
 await send('viewer',{type:'join',code:newer.code,name:'확인 참가자',confirmedNickname:'확인 참가자',roomRelease:2},2);
 assert.deepEqual(await send('host',{type:'list'},2),{rooms:[{code:newer.code}]});
 assert.equal((await send('viewer',{type:'pulse',code:newer.code},2)).phase,'lobby');
 assert.equal(records.get(newer.code).state.roomRelease,2);
 assert(listCalls.every(release=>release===2));
});
