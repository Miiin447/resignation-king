do $migration$
declare
 definition text := pg_get_functiondef('public.office_sync()'::regprocedure);
 before text := $body$perform realtime.send('{}'::jsonb,'update',new.state->>'signalTopic',false);$body$;
 after text := $body$perform realtime.send(jsonb_build_object('version',new.version),'update',new.state->>'signalTopic',false);$body$;
begin
 if (length(definition)-length(replace(definition,before,'')))<>length(before) then
  raise exception 'office_sync broadcast has changed';
 end if;
 execute replace(definition,before,after);
end
$migration$;
