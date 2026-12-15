-- Bots have internal IDs such as bot:1 and never own a user session.
-- Replace only the membership block and fail closed on unexpected trigger drift.
do $migration$
declare
 definition text := pg_get_functiondef('public.office_sync()'::regprocedure);
 old_membership text := $old$insert into public.office_members(code,uid)
 select new.code,(p->>'uid')::uuid from jsonb_array_elements(new.state->'players') p
 where not coalesce((p->>'left')::boolean,false) on conflict do nothing;
 delete from public.office_members m where m.code=new.code and not exists(
  select 1 from jsonb_array_elements(new.state->'players') p
  where (p->>'uid')::uuid=m.uid and not coalesce((p->>'left')::boolean,false)
 );$old$;
 new_membership text := $new$insert into public.office_members(code,uid)
 select new.code,(p->>'uid')::uuid from jsonb_array_elements(new.state->'players') p
 where not coalesce((p->>'left')::boolean,false)
   and not coalesce((p->>'bot')::boolean,false)
 on conflict do nothing;
 delete from public.office_members m where m.code=new.code and not exists(
  select 1 from jsonb_array_elements(new.state->'players') p
  where case when not coalesce((p->>'bot')::boolean,false)
             then (p->>'uid')::uuid end = m.uid
    and not coalesce((p->>'left')::boolean,false)
 );$new$;
begin
 if length(definition)-length(replace(definition,old_membership,'')) <> length(old_membership) then
  raise exception 'Unexpected office_sync membership definition';
 end if;
 execute replace(definition,old_membership,new_membership);
end
$migration$;
