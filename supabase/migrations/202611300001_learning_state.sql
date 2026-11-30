begin;

create table if not exists public.learning_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(snapshot) = 'object')
);

alter table public.learning_state enable row level security;
drop policy if exists member_workspace on public.learning_state;
create policy member_workspace on public.learning_state
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.learning_state from anon;
grant select, insert, update, delete on public.learning_state to authenticated;
notify pgrst, 'reload schema';

commit;
