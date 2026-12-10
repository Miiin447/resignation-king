create or replace view public.office_directory with (security_invoker=true) as
select g.code,
       (array_agg(p.value->>'name' order by p.seat))[1] as host,
       count(*)::integer as count,
       g.state->>'phase' = 'lobby' as waiting,
       coalesce(g.state->>'mode','standard') as mode,
       (g.state->>'createdAt')::bigint as created_at_ms
from public.office_games g
cross join lateral jsonb_array_elements(g.state->'players') with ordinality p(value,seat)
where g.state->>'phase' not in ('closed','end')
  and not coalesce((p.value->>'left')::boolean,false)
group by g.code;
