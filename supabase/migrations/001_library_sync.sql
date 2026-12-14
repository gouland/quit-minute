begin;

create table if not exists public.library_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_key text not null check (char_length(entry_key) <= 512 and entry_key ~ '^(log|movie):.+$'),
  payload jsonb check (payload is null or (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 16000)),
  primary key (user_id, entry_key)
);

alter table public.library_items enable row level security;

revoke all on public.library_items from public, anon, authenticated;
grant select, insert, update on public.library_items to authenticated;

drop policy if exists library_read_own on public.library_items;
create policy library_read_own on public.library_items
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists library_insert_own on public.library_items;
create policy library_insert_own on public.library_items
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists library_update_own on public.library_items;
create policy library_update_own on public.library_items
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
