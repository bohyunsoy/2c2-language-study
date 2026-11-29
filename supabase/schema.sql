begin;
-- Authentication identities are managed by Supabase in auth.users.
create or replace view public.users with (security_invoker = true) as
 select id, created_at from auth.users where id = auth.uid();
revoke all on public.users from anon, authenticated;

-- The current client stores an atomic workspace snapshot under the signed-in user's ID.
create table if not exists public.learning_state (
 user_id uuid primary key references auth.users(id) on delete cascade,
 snapshot jsonb not null default '{}'::jsonb check (jsonb_typeof(snapshot) = 'object')
);
alter table public.learning_state enable row level security;
drop policy if exists member_workspace on public.learning_state;
create policy member_workspace on public.learning_state for all to authenticated
 using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.learning_state from anon;
grant select, insert, update, delete on public.learning_state to authenticated;

-- Relational schema for moving individual records out of workspace snapshots.
create table if not exists public.user_profiles (user_id uuid primary key references auth.users on delete cascade, display_name text);
create table if not exists public.language_profiles (user_id uuid references auth.users on delete cascade, id uuid default gen_random_uuid(), language text not null, level text not null, active boolean not null default false, primary key(user_id,id), unique(user_id,language));
create unique index if not exists active_language_per_user on public.language_profiles(user_id) where active;
create table if not exists public.learning_goals (user_id uuid not null, id uuid default gen_random_uuid(), language_id uuid not null, title text not null, primary key(user_id,id), foreign key(user_id,language_id) references public.language_profiles on delete cascade);
create table if not exists public.curricula (user_id uuid not null, id uuid default gen_random_uuid(), language_id uuid not null, preferences jsonb not null default '{}', primary key(user_id,id), foreign key(user_id,language_id) references public.language_profiles on delete cascade);
create table if not exists public.curriculum_milestones (user_id uuid not null, id uuid default gen_random_uuid(), curriculum_id uuid not null, parent_id uuid, title text not null, position integer not null, primary key(user_id,id), foreign key(user_id,curriculum_id) references public.curricula on delete cascade, foreign key(user_id,parent_id) references public.curriculum_milestones on delete cascade);
create table if not exists public.content_sources (user_id uuid references auth.users on delete cascade, id uuid default gen_random_uuid(), title text not null, url text, origin text not null, body text, primary key(user_id,id));
create table if not exists public.learning_projects (user_id uuid not null, id uuid default gen_random_uuid(), milestone_id uuid, source_id uuid, title text not null, objective text, primary key(user_id,id), foreign key(user_id,milestone_id) references public.curriculum_milestones, foreign key(user_id,source_id) references public.content_sources);
create table if not exists public.learning_chunks (user_id uuid not null, id uuid default gen_random_uuid(), project_id uuid not null, title text not null, objective text, difficulty text, skill text not null, estimated_minutes int not null check (estimated_minutes>0), required_environment smallint check(required_environment between 0 and 2), completion_criteria jsonb default '{}', progress int default 0 check(progress between 0 and 100), status text default 'pending', resume_point int default 0, review_due_at timestamptz, primary key(user_id,id), foreign key(user_id,project_id) references public.learning_projects on delete cascade);
create table if not exists public.chunk_prerequisites (user_id uuid not null, chunk_id uuid not null, prerequisite_id uuid not null, primary key(user_id,chunk_id,prerequisite_id), check(chunk_id<>prerequisite_id), foreign key(user_id,chunk_id) references public.learning_chunks on delete cascade, foreign key(user_id,prerequisite_id) references public.learning_chunks on delete cascade);
create table if not exists public.learning_activities (user_id uuid not null, id uuid default gen_random_uuid(), chunk_id uuid not null, position int not null, payload jsonb not null, primary key(user_id,id), unique(user_id,chunk_id,position), foreign key(user_id,chunk_id) references public.learning_chunks on delete cascade);
create table if not exists public.learning_sessions (user_id uuid not null, id uuid default gen_random_uuid(), chunk_id uuid not null, started_at timestamptz not null default now(), completed_at timestamptz, minutes int check(minutes>=0), primary key(user_id,id), foreign key(user_id,chunk_id) references public.learning_chunks);
create unique index if not exists one_completion_per_chunk on public.learning_sessions(user_id,chunk_id) where completed_at is not null;
create table if not exists public.vocabulary_items (user_id uuid references auth.users on delete cascade, id uuid default gen_random_uuid(), source_id uuid, term text not null, meaning text not null, example text, pronunciation text, primary key(user_id,id), foreign key(user_id,source_id) references public.content_sources);
create table if not exists public.user_vocabulary (user_id uuid not null, item_id uuid not null, added_at timestamptz not null default now(), attempts int default 0, correct int default 0, mastery int default 0, primary key(user_id,item_id), foreign key(user_id,item_id) references public.vocabulary_items on delete cascade);
create table if not exists public.grammar_items (user_id uuid references auth.users on delete cascade, id uuid default gen_random_uuid(), source_id uuid, expression text not null, explanation text, primary key(user_id,id), foreign key(user_id,source_id) references public.content_sources);
create table if not exists public.review_schedules (user_id uuid not null, id uuid default gen_random_uuid(), item_id uuid, grammar_id uuid, due_at timestamptz not null, last_reviewed_at timestamptz, primary key(user_id,id), check(num_nonnulls(item_id,grammar_id)=1), foreign key(user_id,item_id) references public.user_vocabulary on delete cascade, foreign key(user_id,grammar_id) references public.grammar_items on delete cascade);
create table if not exists public.assessment_results (user_id uuid references auth.users on delete cascade, id uuid default gen_random_uuid(), kind text not null, result jsonb not null, created_at timestamptz default now(), primary key(user_id,id));
create table if not exists public.learning_feedback (user_id uuid not null, id uuid default gen_random_uuid(), session_id uuid, response text, feedback jsonb not null, primary key(user_id,id), foreign key(user_id,session_id) references public.learning_sessions on delete cascade);
create table if not exists public.daily_availability (user_id uuid references auth.users on delete cascade, id uuid default gen_random_uuid(), title text not null, starts_at time not null, ends_at time not null, environment smallint check(environment between 0 and 2), provider text not null default 'manual', approved boolean not null default true, primary key(user_id,id));
create table if not exists public.notification_preferences (user_id uuid primary key references auth.users on delete cascade, enabled boolean not null default false);
create table if not exists public.user_settings (user_id uuid primary key references auth.users on delete cascade, settings jsonb not null default '{}');
create table if not exists public.analytics_events (user_id uuid references auth.users on delete cascade, id uuid default gen_random_uuid(), name text not null, occurred_at timestamptz not null default now(), payload jsonb, experiment_variant text check(experiment_variant in ('integrated','segmented')), primary key(user_id,id));

do $$
declare t text;
begin
 foreach t in array array['user_profiles','language_profiles','learning_goals','curricula','curriculum_milestones','content_sources','learning_projects','learning_chunks','chunk_prerequisites','learning_activities','learning_sessions','vocabulary_items','user_vocabulary','grammar_items','review_schedules','assessment_results','learning_feedback','daily_availability','notification_preferences','user_settings','analytics_events'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists member_records on public.%I',t);
  execute format('create policy member_records on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())',t);
  execute format('revoke all on public.%I from anon',t);
  execute format('grant select, insert, update, delete on public.%I to authenticated',t);
 end loop;
end $$;
commit;
