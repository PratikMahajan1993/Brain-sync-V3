-- Create table to store raw uploaded files during Synapse knowledge chatbot flow
-- These raw files are only stored for reference and are not used by the main app logic

begin;

create table if not exists public.bootstrap_raw_uploads (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.project_bootstrap_sessions(id) on delete cascade,
  filename text not null,
  raw_content text not null,
  created_at timestamptz default now()
);

comment on table public.bootstrap_raw_uploads is 'Raw uploaded text/markdown files captured during Synapse chatbot flow. Stored for reference only.';

-- RLS: follow project_bootstrap_sessions policy by joining via session_id
alter table public.bootstrap_raw_uploads enable row level security;

-- Simple policies mirroring ownership via the bootstrap session
create policy if not exists bootstrap_raw_uploads_select on public.bootstrap_raw_uploads
  for select using (
    exists (
      select 1 from public.project_bootstrap_sessions s
      where s.id = bootstrap_raw_uploads.session_id
        and s.user_id = auth.uid()
    )
  );

create policy if not exists bootstrap_raw_uploads_insert on public.bootstrap_raw_uploads
  for insert with check (
    exists (
      select 1 from public.project_bootstrap_sessions s
      where s.id = session_id
        and s.user_id = auth.uid()
    )
  );

create policy if not exists bootstrap_raw_uploads_delete on public.bootstrap_raw_uploads
  for delete using (
    exists (
      select 1 from public.project_bootstrap_sessions s
      where s.id = bootstrap_raw_uploads.session_id
        and s.user_id = auth.uid()
    )
  );

commit;



