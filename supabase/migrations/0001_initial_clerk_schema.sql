-- StageMate initial schema. Clerk is the identity provider.
-- Clerk subject IDs are stored as TEXT; no auth.users foreign keys are used.
-- Configure Clerk as a Supabase third-party JWT provider before direct
-- browser-to-Supabase access. Express must enforce ownership independently.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  clerk_user_id text primary key,
  display_name text,
  avatar_url text,
  preferred_language text not null default 'te',
  preferred_instrument text not null default 'guitar',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  owner_clerk_user_id text not null references public.profiles(clerk_user_id) on delete cascade,
  title text not null,
  artist text,
  album text,
  language_code text not null default 'te',
  source_type text not null default 'manual' check (source_type in ('manual','upload','provider','import')),
  metadata jsonb not null default '{}'::jsonb,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.song_versions (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  name text not null default 'Original arrangement',
  original_key text,
  capo integer not null default 0 check (capo between 0 and 12),
  instrument text not null default 'guitar',
  created_at timestamptz not null default now(),
  unique (id, song_id)
);

create table if not exists public.song_sections (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.song_versions(id) on delete cascade,
  title text not null,
  section_type text not null default 'verse' check (section_type in ('intro','verse','pre_chorus','chorus','bridge','interlude','outro','other')),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  unique (version_id, position)
);

create table if not exists public.lyric_lines (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.song_sections(id) on delete cascade,
  position integer not null check (position >= 0),
  native_text text not null,
  roman_text text,
  translation_text text,
  language_code text not null default 'te',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (section_id, position)
);

create table if not exists public.chord_placements (
  id uuid primary key default gen_random_uuid(),
  lyric_line_id uuid not null references public.lyric_lines(id) on delete cascade,
  chord_symbol text not null,
  token_index integer not null default 0 check (token_index >= 0),
  source text not null default 'manual' check (source in ('manual','ai_suggested','imported')),
  confidence numeric(4,3) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  is_confirmed boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.setlists (
  id uuid primary key default gen_random_uuid(),
  owner_clerk_user_id text not null references public.profiles(clerk_user_id) on delete cascade,
  name text not null,
  description text,
  event_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.setlist_songs (
  id uuid primary key default gen_random_uuid(),
  setlist_id uuid not null references public.setlists(id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  song_version_id uuid,
  position integer not null check (position >= 0),
  performance_key text,
  capo_override integer check (capo_override is null or capo_override between 0 and 12),
  performance_notes text,
  created_at timestamptz not null default now(),
  foreign key (song_version_id, song_id) references public.song_versions(id, song_id),
  unique (setlist_id, position)
);

create table if not exists public.song_assets (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  owner_clerk_user_id text not null references public.profiles(clerk_user_id) on delete cascade,
  asset_type text not null check (asset_type in ('audio','pdf','document','lyrics','image')),
  storage_path text not null,
  mime_type text,
  file_size bigint check (file_size is null or file_size >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.processing_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_clerk_user_id text not null references public.profiles(clerk_user_id) on delete cascade,
  song_id uuid not null references public.songs(id) on delete cascade,
  asset_id uuid references public.song_assets(id) on delete set null,
  job_type text not null check (job_type in ('audio_analysis','chord_detection','transcription','transliteration')),
  status text not null default 'queued' check (status in ('queued','processing','review_required','completed','failed')),
  progress integer not null default 0 check (progress between 0 and 100),
  result jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.songs enable row level security;
alter table public.song_versions enable row level security;
alter table public.song_sections enable row level security;
alter table public.lyric_lines enable row level security;
alter table public.chord_placements enable row level security;
alter table public.setlists enable row level security;
alter table public.setlist_songs enable row level security;
alter table public.song_assets enable row level security;
alter table public.processing_jobs enable row level security;

-- Make policy creation repeatable if this migration is re-run.
drop policy if exists "profile owner access" on public.profiles;
drop policy if exists "song owner access" on public.songs;
drop policy if exists "song versions owner access" on public.song_versions;
drop policy if exists "sections owner access" on public.song_sections;
drop policy if exists "lyrics owner access" on public.lyric_lines;
drop policy if exists "chords owner access" on public.chord_placements;
drop policy if exists "setlist owner access" on public.setlists;
drop policy if exists "setlist song owner access" on public.setlist_songs;
drop policy if exists "asset owner access" on public.song_assets;
drop policy if exists "processing job owner access" on public.processing_jobs;

create policy "profile owner access" on public.profiles for all to authenticated
  using (clerk_user_id = (select auth.jwt() ->> 'sub'))
  with check (clerk_user_id = (select auth.jwt() ->> 'sub'));

create policy "song owner access" on public.songs for all to authenticated
  using (owner_clerk_user_id = (select auth.jwt() ->> 'sub'))
  with check (owner_clerk_user_id = (select auth.jwt() ->> 'sub'));

create policy "song versions owner access" on public.song_versions for all to authenticated
  using (exists (select 1 from public.songs s where s.id = song_versions.song_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub')))
  with check (exists (select 1 from public.songs s where s.id = song_versions.song_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub')));

create policy "sections owner access" on public.song_sections for all to authenticated
  using (exists (select 1 from public.song_versions v join public.songs s on s.id = v.song_id where v.id = song_sections.version_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub')))
  with check (exists (select 1 from public.song_versions v join public.songs s on s.id = v.song_id where v.id = song_sections.version_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub')));

create policy "lyrics owner access" on public.lyric_lines for all to authenticated
  using (exists (select 1 from public.song_sections sec join public.song_versions v on v.id = sec.version_id join public.songs s on s.id = v.song_id where sec.id = lyric_lines.section_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub')))
  with check (exists (select 1 from public.song_sections sec join public.song_versions v on v.id = sec.version_id join public.songs s on s.id = v.song_id where sec.id = lyric_lines.section_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub')));

create policy "chords owner access" on public.chord_placements for all to authenticated
  using (exists (select 1 from public.lyric_lines l join public.song_sections sec on sec.id = l.section_id join public.song_versions v on v.id = sec.version_id join public.songs s on s.id = v.song_id where l.id = chord_placements.lyric_line_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub')))
  with check (exists (select 1 from public.lyric_lines l join public.song_sections sec on sec.id = l.section_id join public.song_versions v on v.id = sec.version_id join public.songs s on s.id = v.song_id where l.id = chord_placements.lyric_line_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub')));

create policy "setlist owner access" on public.setlists for all to authenticated
  using (owner_clerk_user_id = (select auth.jwt() ->> 'sub'))
  with check (owner_clerk_user_id = (select auth.jwt() ->> 'sub'));

create policy "setlist song owner access" on public.setlist_songs for all to authenticated
  using (exists (select 1 from public.setlists sl where sl.id = setlist_songs.setlist_id and sl.owner_clerk_user_id = (select auth.jwt() ->> 'sub')))
  with check (
    exists (select 1 from public.setlists sl where sl.id = setlist_songs.setlist_id and sl.owner_clerk_user_id = (select auth.jwt() ->> 'sub'))
    and exists (select 1 from public.songs s where s.id = setlist_songs.song_id and s.owner_clerk_user_id = (select auth.jwt() ->> 'sub'))
  );

create policy "asset owner access" on public.song_assets for all to authenticated
  using (owner_clerk_user_id = (select auth.jwt() ->> 'sub'))
  with check (owner_clerk_user_id = (select auth.jwt() ->> 'sub'));

create policy "processing job owner access" on public.processing_jobs for all to authenticated
  using (owner_clerk_user_id = (select auth.jwt() ->> 'sub'))
  with check (owner_clerk_user_id = (select auth.jwt() ->> 'sub'));

create index if not exists idx_songs_owner on public.songs(owner_clerk_user_id);
create index if not exists idx_songs_title on public.songs using gin (to_tsvector('simple', title));
create index if not exists idx_versions_song on public.song_versions(song_id);
create index if not exists idx_sections_version on public.song_sections(version_id, position);
create index if not exists idx_lyrics_section on public.lyric_lines(section_id, position);
create index if not exists idx_chords_line on public.chord_placements(lyric_line_id);
create index if not exists idx_setlists_owner on public.setlists(owner_clerk_user_id);
create index if not exists idx_setlist_songs_order on public.setlist_songs(setlist_id, position);
create index if not exists idx_processing_status on public.processing_jobs(status, created_at);
