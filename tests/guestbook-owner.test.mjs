import test from 'node:test';
import assert from 'node:assert/strict';

test('guestbook Edge handler binds one published post to signed session and confirmed alias',async t=>{
 let serve;
 const rows=new Map(),deletes=[];
 globalThis.Deno={env:{get:key=>key==='SUPABASE_URL'?'https://fixture.invalid':'fixture-only'},serve:fn=>serve=fn};
 t.after(()=>{delete globalThis.Deno});
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  const {pathname,searchParams:q}=new URL(url);
  assert.equal(pathname,'/rest/v1/office_feedback');
  if(init.method==='POST'){
   const data=JSON.parse(init.body);
   assert.match(data.author_key,/^[a-f0-9]{64}$/);
   if(!rows.has(data.author_key))rows.set(data.author_key,{...data,date:'2026-12-18T07:03:00Z'});
   return Response.json([]);
  }
  assert.equal(q.get('published'),'is.true');
  if(init.method==='DELETE'){
   assert.match(q.get('author_key'),/^eq\.[a-f0-9]{64}$/);
   const key=q.get('author_key').slice(3);
   deletes.push(key);
   if(!rows.get(key)?.published)return Response.json([]);
   rows.delete(key);
   return Response.json([{}]);
  }
  assert.equal(q.get('limit'),'30');
  assert.equal(q.get('order'),'created_at.desc,author_key.asc');
  return Response.json([...rows.values()].filter(r=>r.published));
 });
 await import('../supabase/functions/game/index.ts');
 const call=async(token,type,extra={})=>{
  const response=await serve(new Request('https://fixture.invalid/game',{method:'POST',
   headers:{'x-office-session':token},body:JSON.stringify({type,roomRelease:2,confirmedNickname:'동명',...extra})}));
  return {status:response.status,...await response.json()};
 };
 const owner=(await call('','session')).token,other=(await call('','session')).token;
 const submit={submissionId:crypto.randomUUID(),publish:true,value:'같은 글'};
 for(const input of [submit,submit,{...submit,submissionId:crypto.randomUUID()},{publish:true,value:'기존 글'},
  {...submit,submissionId:crypto.randomUUID(),publish:false}])
  assert.equal((await call(owner,'feedback-submit',input)).submitted,true);
 assert.equal(rows.size,4);
 const list=async(token,extra)=>(await call(token,'feedback-list',extra)).notes;
 const notes=await list(owner);
 assert.equal(notes.length,3);
 assert.ok(notes[0].handle&&notes[1].handle!==notes[0].handle);
 assert.deepEqual(Object.keys(notes[2]),['note','date']);
 for(const result of [await list(other),await list(owner,{confirmedNickname:'다름'}),await list(owner,{confirmedNickname:''})])
  for(const row of result)assert.deepEqual(Object.keys(row),['note','date']);
 const remove=(token,extra)=>call(token,'feedback-delete',{handle:notes[0].handle,...extra});
 for(const token of ['',owner.slice(0,-2)+'zz'])assert.equal((await remove(token)).status,401);
 for(const handle of [null,'',{},'a'.repeat(33)])assert.equal((await remove(owner,{handle})).status,400);
 assert.equal(deletes.length,0);
 assert.equal((await remove(other,{uid:owner.split('.')[0]})).status,400);
 assert.equal((await remove(owner,{confirmedNickname:'다름'})).status,400);
 assert.equal((await remove(owner,{handle:[...rows.keys()][2].slice(0,32)})).status,400);
 assert.equal((await remove(owner,{handle:[...rows.keys()][3].slice(0,32)})).status,400);
 assert.equal(rows.size,4);
 assert.equal((await remove(owner)).deleted,true);
 assert.equal((await remove(owner)).status,400);
 assert.equal(rows.size,3);
 assert.deepEqual(await list(owner),notes.slice(1));
});

test('legacy exception is session-bound, cutoff-bound, rate limited and only unpublishes one row',async t=>{
 let serve,now=Date.parse('2026-12-18T08:00:00Z'),writes=0,reads=0;
 const before='2026-12-18T06:59:59.999999+00:00',cutoff='2026-12-18T07:00:00.000Z';
 const rows=[before,'2026-12-17T10:30:00Z',cutoff,'2026-12-18T07:00:00.001Z',
  '2026-12-18T07:05:00Z','2026-12-18','2026-12-00T00:00:00Z',null,before,before]
  .map((date,i)=>({author_key:i===8?'broken':String(i).repeat(64),note:'같은 글',date,published:i!==9}));
 t.mock.method(Date,'now',()=>now);
 globalThis.Deno={env:{get:key=>key==='SUPABASE_URL'?'https://fixture.invalid':'fixture-only'},serve:fn=>serve=fn};
 t.after(()=>{delete globalThis.Deno});
 t.mock.method(globalThis,'fetch',async(url,init)=>{
  const q=new URL(url).searchParams;
  assert.equal(q.get('published'),'is.true');
  if(!init.method){
   reads++;
   assert.equal(q.get('limit'),'30');
   return Response.json(rows.filter(r=>r.published));
  }
  assert.equal(init.method,'PATCH');
  assert.deepEqual(JSON.parse(init.body),{published:false});
  const row=rows.find(r=>'eq.'+r.author_key===q.get('author_key'));
  assert.ok(row.published);
  assert.deepEqual(q.getAll('created_at'),['eq.'+row.date,'lt.'+cutoff]);
  assert.ok(Date.parse(row.date)<Date.parse(cutoff));
  row.published=false;writes++;
  return Response.json([{}]);
 });
 await import('../supabase/functions/game/index.ts?legacy');
 async function send(token,type,extra={}){
  const res=await serve(new Request('https://fixture.invalid/game',{method:'POST',headers:{'x-office-session':token},
   body:JSON.stringify({type,...extra})}));
  return {status:res.status,...await res.json()};
 }
 const a=(await send('','session')).token,b=(await send('','session')).token;
 const list=async token=>(await send(token,'feedback-list')).notes;
 const first=await list(a),other=await list(b);
 assert.equal(first.length,9);
 assert.equal(first.filter(r=>r.legacyTicket).length,2);
 assert.ok(first[0].legacyTicket&&first[1].legacyTicket);
 assert.notEqual(first[0].legacyTicket,other[0].legacyTicket);
 assert.ok(first.every(r=>!('author_key' in r)));
 const hide=(token,ticket)=>send(token,'feedback-hide-legacy',{ticket,legacy:true,date:before,author_key:rows[4].author_key});
 assert.equal((await hide('',first[0].legacyTicket)).status,401);
 for(const bad of [null,first,[],{},'x',first[0].legacyTicket+',*'])assert.equal((await hide(a,bad)).status,400);
 assert.equal((await hide(b,first[0].legacyTicket)).status,400);
 now+=31000;
 assert.equal((await hide(a,rows[4].author_key)).status,400);
 assert.equal(writes,0);
 now+=31000;
 const results=await Promise.all(first.slice(0,2).map(r=>hide(a,r.legacyTicket)));
 assert.deepEqual(results.map(r=>r.status),[200,400]);
 const n=reads;
 assert.equal((await hide(b,other[1].legacyTicket)).status,400);
 now+=4000;
 assert.equal((await hide(a,first[1].legacyTicket)).status,400);
 assert.equal(reads,n);
 assert.equal(writes,1);
 assert.equal(rows[0].published,false);
 assert.equal(rows[0].note,'같은 글');
 assert.ok(rows.slice(1,9).every(r=>r.published));
 now+=31000;
 assert.equal((await hide(a,first[0].legacyTicket)).status,400);
 rows[1].date=cutoff;
 now+=31000;
 assert.equal((await hide(a,first[1].legacyTicket)).status,400);
 assert.equal(writes,1);
});
