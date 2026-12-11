import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {test} from 'node:test';
import {publicRoomSnapshot,roomVerifier} from '../../../docs/room-peers.js';
import {peerSnapshots} from './peer-snapshot.mjs';
import {dispatch} from './service.mjs';

test('server signs public room updates without sharing any private cards or player identifiers',async()=>{
 const sign=value=>createHmac('sha256','test-key').update(value).digest('hex');
 const addSnapshot=peerSnapshots(sign);
 let roomCode, record;
 const store={
  async create(code,state){
   roomCode=code;
   record={state:structuredClone(state),version:1};
   return true;
  },
  async get(code){
   assert.equal(code,roomCode);
   return structuredClone(record);
  },
  async save(code,version,state){
   assert.equal(code,roomCode);
   assert.equal(version,record.version);
   record={state:structuredClone(state),version:version+1};
   return true;
  }
 };
 const now=()=>100000;
 const call=(uid,action)=>dispatch(store,uid,action,now,addSnapshot);
 const author=await call('fixture-author',{type:'create',name:'방장',peerSync:true,peerKey:true});
 const viewer=await call('fixture-viewer',{code:roomCode,type:'join',name:'참가자',peerSync:true,peerKey:true});
 const packet=await call('fixture-author',{code:roomCode,type:'chat',value:'공개 채팅',peerSync:true,peerPublish:true});
 assert.equal(author.peerKey,viewer.peerKey);
 assert.equal(author.peerKey,(await peerSnapshots(sign)(author,record.state,null,{peerSync:true,peerKey:true})).peerKey);
 const shared=publicRoomSnapshot(packet);
 const [tags,signature]=packet.peerProof;
 const verify=await roomVerifier(author.peerKey);
 assert.ok(await verify(shared,tags,signature));
 assert.equal(tags[viewer.me],viewer.peerTag);
 assert.notEqual(tags[author.me],tags[viewer.me]);
 for(const field of ['hand','legal','myBid','me','spectating','signalTopic','peerTag']){
  assert.equal(Object.hasOwn(shared,field),false,field);
 }
 assert.doesNotMatch(JSON.stringify(shared),/fixture-author|fixture-viewer/);
 assert.equal(await verify({...shared,phase:'end'},tags,signature),false);
 assert.equal(await verify(shared,{...tags,1:tags[0]},signature),false);
 const legacy=await call('fixture-viewer',{code:roomCode,type:'read'});
 assert.equal(Object.hasOwn(legacy,'peerTag'),false);
});

test('a handoff changes the private peer tag even with identical cards and bids',async()=>{
 const sign=value=>createHmac('sha256','test-key').update(value).digest('hex');
 const snapshot=peerSnapshots(sign);
 const view={code:'AAAAAA',me:0,hand:[1],legal:[1],myBid:0};
 const options={peerSync:true};
 const before=await snapshot(view,{players:[{uid:'old'}]},null,options);
 const after=await snapshot(view,{players:[{uid:'new'}]},null,options);
 assert.notEqual(before.peerTag,after.peerTag);
});
