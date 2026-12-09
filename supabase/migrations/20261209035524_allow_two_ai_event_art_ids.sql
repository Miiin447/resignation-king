set local lock_timeout = '4s';
alter table public.office_event_art
  drop constraint office_event_art_id_check,
  add constraint office_event_art_id_check check (id between 0 and 29);
