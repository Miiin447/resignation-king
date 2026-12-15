// Offline regression. Set PGLITE to the local @electric-sql/pglite dist/index.js.
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const {PGlite} = await import(pathToFileURL(process.env.PGLITE));
const db = new PGlite();
const migration = fs.readFileSync(new URL('../supabase/migrations/20261215044426_exclude_bots_from_office_members.sql', import.meta.url), 'utf8').replaceAll('\r', '');
const host = crypto.randomUUID();
const guest = crypto.randomUUID();
const bot = {uid:'bot:1', bot:true, botId:1};
const members = async () => (await db.query('select uid from office_members order by uid')).rows.map(row=>row.uid);
const save = players => db.query('update office_games set state=$1, version=version+1', [{players,signalTopic:'local'}]);

try {
 // Reproduce the original trigger in a disposable database with a local broadcast sink.
 await db.exec(`
create table office_games(code text primary key,version int,state jsonb);
create table office_members(code text references office_games,uid uuid,primary key(uid,code));
create table office_ticks(code text primary key,version int);
create schema realtime;
create table notices(payload jsonb);
create function realtime.send(jsonb,text,text,boolean) returns void language sql as 'insert into public.notices values ($1)';
CREATE OR REPLACE FUNCTION public.office_sync()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
 if tg_op='UPDATE' and (new.state - 'presence')=(old.state - 'presence') then
  return new;
 end if;
 insert into public.office_members(code,uid)
 select new.code,(p->>'uid')::uuid from jsonb_array_elements(new.state->'players') p
 where not coalesce((p->>'left')::boolean,false) on conflict do nothing;
 delete from public.office_members m where m.code=new.code and not exists(
  select 1 from jsonb_array_elements(new.state->'players') p
  where (p->>'uid')::uuid=m.uid and not coalesce((p->>'left')::boolean,false)
 );
 insert into public.office_ticks(code,version) values(new.code,new.version)
 on conflict(code) do update set version=excluded.version;
 if new.state ? 'signalTopic' then
  perform realtime.send(jsonb_build_object('version',new.version),'update',new.state->>'signalTopic',false);
 end if;
 return new;
end $function$;
create trigger office_changed after insert or update on office_games for each row execute function office_sync();
`);
 await db.query("insert into office_games values ('local',1,$1)", [{players:[{uid:host}],signalTopic:'local'}]);
 await assert.rejects(save([{uid:host},bot]), {code:'22P02'});
 assert.deepEqual(await members(), [host]);
 await db.exec(migration);
 await save([bot,{uid:host}]);
 assert.deepEqual(await members(), [host]);
 await save([{uid:host},bot,{uid:guest}]);
 assert.deepEqual(await members(), [host,guest].sort());
 await save([{uid:host,left:true},bot,{uid:guest}]);
 assert.deepEqual(await members(), [guest]);
 await save([{uid:guest}]);
 assert.deepEqual(await members(), [guest]);
 await assert.rejects(save([{uid:'invalid-human'}]), {code:'22P02'});
 await db.exec("update office_games set state=state || '{\"presence\":{}}'::jsonb, version=version+1");
 assert.deepEqual((await db.query('select version from office_ticks')).rows, [{version:5}]);
 assert.deepEqual((await db.query("select (payload->>'version')::int as v from notices order by v")).rows.map(row=>row.v), [1,2,3,4,5]);
 console.log('PASS: bot membership, human joins and leaves, rollback, ticks and broadcasts');
} finally {
 await db.close();
}
