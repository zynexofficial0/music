-- Karsaaz Studio: projects table storing full project JSON
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null default 'Untitled Project',
  bpm integer not null default 120,
  data jsonb not null default '{}'::jsonb,
  duration numeric not null default 0,
  track_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;

create policy "select_own_projects" on public.projects for select
  to authenticated using (auth.uid() = user_id);
create policy "insert_own_projects" on public.projects for insert
  to authenticated with check (auth.uid() = user_id);
create policy "update_own_projects" on public.projects for update
  to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete_own_projects" on public.projects for delete
  to authenticated using (auth.uid() = user_id);

create index if not exists projects_user_idx on public.projects(user_id);
create index if not exists projects_updated_idx on public.projects(updated_at desc);
