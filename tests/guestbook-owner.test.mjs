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
   if(!rows.has(data.author_key))rows.set(data.author_key,{...data,date:'2026-12-18T00:00:00Z'});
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
