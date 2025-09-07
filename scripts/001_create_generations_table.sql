-- Create table to store AI generation metadata
create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  original_image_url text,
  edited_image_url text,
  audio_url text,
  video_url text,
  edit_prompt text,
  status text default 'processing',
  session_id text not null
);

-- Enable RLS for security
alter table public.generations enable row level security;

-- Allow anyone to insert and read their own generations based on session_id
create policy "Allow insert generations" on public.generations
  for insert with check (true);

create policy "Allow read own generations" on public.generations
  for select using (session_id = current_setting('request.jwt.claims', true)::json->>'session_id' or session_id = '');

create policy "Allow update own generations" on public.generations
  for update using (session_id = current_setting('request.jwt.claims', true)::json->>'session_id' or session_id = '');
