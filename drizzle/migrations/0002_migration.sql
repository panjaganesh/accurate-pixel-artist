create table public.ai_job_suggestions (
  user_id uuid primary key,
  suggestions jsonb not null default '[]',
  summary text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.ai_job_suggestions to authenticated;
grant all on public.ai_job_suggestions to service_role;
alter table public.ai_job_suggestions enable row level security;
create policy "own ai suggestions" on public.ai_job_suggestions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);