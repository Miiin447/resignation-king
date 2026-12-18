import {dispatch,sweep,withBotTurns} from './service.mjs';
import {peerSnapshots} from './peer-snapshot.mjs';
const roomRelease=2;
const url=Deno.env.get('SUPABASE_URL')!;
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const headers={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'};
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-office-session','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const encoder=new TextEncoder();
const signingKey=crypto.subtle.importKey('raw',encoder.encode(service),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
async function sign(value:string){
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',await signingKey,encoder.encode(value)));
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
}
async function sessionUser(token:string){
 const match=/^([a-f0-9-]{36})\.([a-f0-9]{64})$/.exec(token);
 if(!match)return null;
 const signature=Uint8Array.from(match[2].match(/../g)!,part=>parseInt(part,16));
 return await crypto.subtle.verify('HMAC',await signingKey,signature,encoder.encode('office-session:'+match[1]))?match[1]:null;
}
const addPeerSnapshot=peerSnapshots(sign);
const endpoint=url+'/rest/v1/office_games';
async function database(path:string,init:RequestInit={},target=endpoint){
 const r=await fetch(target+path,{...init,headers:{...headers,...init.headers}});
 if(!r.ok)throw Error('데이터베이스 요청 실패');
 return r.json();
}
const lobbyChatEndpoint=url+'/rest/v1/office_lobby_chat';
const feedbackEndpoint=url+'/rest/v1/office_feedback';
const feedbackKey=(uid:string,submissionId?:string)=>sign('office-feedback:'+uid+(submissionId?':'+submissionId:''));
// Keep the 64-hex column shape. Only the author sees the per-post handle.
// The second half binds that handle to a verified session and the original alias.
async function signedNote(uid:string,name:string,handle:string){
 const tag=await sign(JSON.stringify(['guestbook-v1',uid,name,handle]));
 return handle+tag.slice(0,32);
}
// v75 first signed posts at 07:02:32 UTC. Leave a safety margin.
// created_at is database-generated; clients have no direct insert/update grant.
const legacyBefore='2026-12-18T07:00:00.000Z';
const feedbackPage='?select=note,date:created_at,author_key&published=is.true&order=created_at.desc,author_key.asc&limit=';
type FeedbackRow={note:string,date:string,author_key:string};
function isLegacy(row:FeedbackRow){
 return typeof row.note==='string'&&row.note.length>0&&row.note.length<=160&&row.note===row.note.trim()&&
  !/[\r\n\u2028\u2029]/u.test(row.note)&&typeof row.author_key==='string'&&/^[a-f0-9]{64}$/.test(row.author_key)&&
  typeof row.date==='string'&&/^2026-12-(0[1-9]|1[0-8])T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,6})?(Z|\+00:00)$/.test(row.date)&&
  Date.parse(row.date)<Date.parse(legacyBefore);
}
const legacyTicket=(uid:string,row:FeedbackRow)=>sign(JSON.stringify(['legacy-hide-v1',uid,row.author_key,row.date,row.note]));
// Bound legacy writes per warm worker before reading the current page.
const recentHides=new Map<string,number>();
let nextHide=0;
function limitLegacy(uid:string){
 const now=Date.now();
 if(now<nextHide||now<(recentHides.get(uid)??0))throw Error('예전 글은 잠시 후 다시 삭제해 주세요.');
 for(const [id,until] of recentHides)if(until<=now)recentHides.delete(id);
 nextHide=now+3000;
 recentHides.set(uid,now+30000);
}
const store={
 async hasFeedback(uid:string){
  const key=await feedbackKey(uid);
  const rows=await database('?select=author_key&author_key=eq.'+key,{},feedbackEndpoint);
  return rows.length===1;
 },
 async listFeedback(limit:number,uid:string,name:string){
  const rows:FeedbackRow[]=await database(feedbackPage+limit,{},feedbackEndpoint);
  return Promise.all(rows.map(async row=>{
   const {note,date,author_key}=row;
   if(typeof author_key!=='string')return {note,date};
   const handle=author_key.slice(0,32);
   if(name&&author_key===await signedNote(uid,name,handle))return {note,date,handle};
   if(isLegacy(row))return {note,date,legacyTicket:await legacyTicket(uid,row)};
   return {note,date};
  }));
 },
 async hideLegacy(uid:string,ticket:string){
  limitLegacy(uid);
  const rows:FeedbackRow[]=await database(feedbackPage+30,{},feedbackEndpoint);
  const matches=await Promise.all(rows.map(async row=>isLegacy(row)&&await legacyTicket(uid,row)===ticket));
  const row=rows[matches.indexOf(true)];
  if(!row)return false;
  // Check the immutable row identity, original timestamp and cutoff again at write time.
  const path='?author_key=eq.'+row.author_key+'&published=is.true&created_at=eq.'+
   encodeURIComponent(row.date)+'&created_at=lt.'+legacyBefore+'&select=created_at';
  const changed=await database(path,{method:'PATCH',headers:{Prefer:'return=representation'},
   body:JSON.stringify({published:false})},feedbackEndpoint);
  return changed.length===1;
 },
 async deleteFeedback(uid:string,name:string,handle:string){
  const key=await signedNote(uid,name,handle);
  const rows=await database('?author_key=eq.'+key+'&published=is.true&select=created_at',{
   method:'DELETE',headers:{Prefer:'return=representation'}
  },feedbackEndpoint);
  return rows.length===1;
 },
 async saveFeedback(uid:string,note:string,published:boolean,submissionId?:string,name?:string){
  const author_key=published&&submissionId&&name
   ?await signedNote(uid,name,(await sign('guestbook-handle:'+uid+':'+submissionId)).slice(0,32))
   :await feedbackKey(uid,submissionId);
  await database('?on_conflict=author_key',{
   method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=representation'},
   body:JSON.stringify({author_key,note,published})
  },feedbackEndpoint);
 },
 async readLobbyChat(){
  const [chat]=await database('?id=eq.1&select=version,messages',{},lobbyChatEndpoint);
  return chat;
 },
 async saveLobbyChat(version:number,messages:object[]){
  const rows=await database('?id=eq.1&version=eq.'+version,{
   method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({version:version+1,messages})
  },lobbyChatEndpoint);
  return rows.length===1;
 },
 async art(id:number){
  const rows=await database('?select=image&id=eq.'+id,{},url+'/rest/v1/office_event_art');
  if(!rows[0])throw Error('이벤트 그림을 찾을 수 없습니다.');
  return rows[0].image;
 },
 async list(currentRelease?:number,publicOnly=false){
  const rooms=[];
  const directory=url+'/rest/v1/office_directory';
  let cursor='';
  for(;;){
   const batch=await database('?select=code,count,waiting,mode,createdAt:created_at_ms&order=code.asc&limit=100'+cursor,{},directory);
   const details=batch.filter((room:{waiting:boolean;mode:string})=>currentRelease!==undefined||room.waiting||room.mode==='short');
   const limits=new Map<string,number>();
   const names=new Map<string,string>();
   const currentRooms=new Set<string>();
   const rematchLobbies=new Set<string>();
   if(details.length){
    const codes=details.map((room:{code:string})=>encodeURIComponent(room.code)).join(',');
    const rows=await database('?select=code,maxRounds:state->>maxRounds,phase:state->>phase,publicHostName:state->players->0->>publicRoomAlias,roomRelease:state->>roomRelease,rematchSource:state->>rematchSource&code=in.('+codes+')');
    for(const row of rows){
     if(row.phase==='lobby'&&row.rematchSource)rematchLobbies.add(row.code);
     if(Number(row.maxRounds)>0)limits.set(row.code,Number(row.maxRounds));
     if(row.phase==='lobby'&&row.publicHostName)names.set(row.code,row.publicHostName);
     if(Number(row.roomRelease)===currentRelease)currentRooms.add(row.code);
    }
   }
   for(const room of batch){
    if(publicOnly&&rematchLobbies.has(room.code))continue;
    if(currentRelease!==undefined&&!currentRooms.has(room.code))continue;
    const name=room.waiting?names.get(room.code):undefined;
    rooms.push({...room,maxRounds:limits.get(room.code)??(room.mode==='short'?(room.waiting?5:3):10),...(name?{publicHostName:name}:{})});
   }
   if(batch.length<100)return rooms;
   cursor='&code=gt.'+encodeURIComponent(batch[batch.length-1].code);
  }
 },
 async create(code:string,state:object){
  const withTopic={...state,signalTopic:'office-'+await sign('office-room:'+code)};
  const rows=await database('?on_conflict=code',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=representation'},body:JSON.stringify({code,state:withTopic,version:1})});
  return rows.length===1;
 },
 async get(code:string){return (await database('?select=state,version&code=eq.'+code))[0]},
 async save(code:string,version:number,state:object){
  const rows=await database('?code=eq.'+code+'&version=eq.'+version,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify({state,version:version+1})});
  return rows.length===1;
 }
};
const gameStore=withBotTurns(store,(task:Promise<void>)=>EdgeRuntime.waitUntil(task));
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 const reply=(body:object,status:number)=>Response.json(body,{status,headers:cors});
 if(req.method!=='POST')return reply({error:'POST 요청이 필요합니다.'},405);
 try{
  const payload=await req.json();
  if(payload?.type==='sweep'){
   const supplied=req.headers.get('x-office-sweep')??'';
   if(!/^[a-f0-9]{64}$/.test(supplied))return reply({error:'접근이 제한됩니다.'},403);
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(supplied))),b=>b.toString(16).padStart(2,'0')).join('');
   const [match]=await database('?select=name&name=eq.sweep&secret_hash=eq.'+hash,{},url+'/rest/v1/office_jobs');
   if(!match)return reply({error:'접근이 제한됩니다.'},403);
   await sweep(store,Date.now,roomRelease);
   return reply({ok:true},200);
  }
  if(payload?.type==='session'){
   const id=crypto.randomUUID();
   return reply({token:id+'.'+await sign('office-session:'+id)},200);
  }
  const id=await sessionUser(req.headers.get('x-office-session')??'');
  if(!id)return reply({error:'게임 세션이 필요합니다.'},401);
  const metrics=payload.peerMetrics;
  if(Date.now()<Date.parse('2026-12-11T15:00:00Z')&&Array.isArray(metrics)&&metrics.length===3&&
     metrics.every(value=>Number.isInteger(value)&&value>=0&&value<=128)&&metrics.some(Boolean)){
   console.log('RK_PEER_V1 '+metrics.join(' '));
  }
  const result=await dispatch(gameStore,id,payload,Date.now,addPeerSnapshot,roomRelease);
  if('hand' in result)return reply({...result,signalTopic:'office-'+await sign('office-room:'+result.code)},200);
  return reply(result,200);
 }catch(e){return reply({error:e instanceof Error?e.message:'요청 실패'},400)}
});
