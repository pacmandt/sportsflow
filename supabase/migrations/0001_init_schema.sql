-- ============================================================
--  0001_init_schema.sql
--  Plataforma de Gestão Esportiva — Esquema completo
--  Rodar no SQL Editor do Supabase
-- ============================================================

-- Extensões necessárias
create extension if not exists "pgcrypto";   -- gen_random_uuid()
create extension if not exists "uuid-ossp";

-- ============================================================
-- profiles  (dados adicionais dos usuários do Auth)
-- ============================================================
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null,
  role        text not null default 'athlete'
              check (role in ('admin','coach','athlete')),
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ============================================================
-- teams
-- ============================================================
create table if not exists public.teams (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  sport       text not null default 'Futebol',
  logo_url    text,
  description text,
  owner_id    uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ============================================================
-- team_members  (relação usuário <-> equipe)
-- ============================================================
create table if not exists public.team_members (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams(id) on delete cascade,
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  role        text not null default 'athlete'
              check (role in ('admin','coach','athlete')),
  created_at  timestamptz not null default now(),
  unique (team_id, profile_id)
);

-- ============================================================
-- athletes  (dados esportivos vinculados a um profile)
-- ============================================================
create table if not exists public.athletes (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles(id) on delete cascade,
  team_id       uuid not null references public.teams(id) on delete cascade,
  position      text,
  jersey_number integer,
  birth_date    date,
  height        numeric(5,2),
  weight        numeric(5,2),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (profile_id)
);

-- ============================================================
-- trainings
-- ============================================================
create table if not exists public.trainings (
  id          uuid primary key default gen_random_uuid(),
  team_id     uuid not null references public.teams(id) on delete cascade,
  title       text not null,
  description text,
  date        date not null,
  start_time  time not null,
  end_time    time not null,
  location    text,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ============================================================
-- training_attendance  (controle de presença)
-- ============================================================
create table if not exists public.training_attendance (
  id          uuid primary key default gen_random_uuid(),
  training_id uuid not null references public.trainings(id) on delete cascade,
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  status      text not null default 'present'
              check (status in ('present','absent','justified')),
  notes       text,
  created_at  timestamptz not null default now(),
  unique (training_id, athlete_id)
);

-- ============================================================
-- matches  (jogos)
-- ============================================================
create table if not exists public.matches (
  id             uuid primary key default gen_random_uuid(),
  team_id        uuid not null references public.teams(id) on delete cascade,
  opponent       text not null,
  date           date not null,
  time           time not null,
  location       text,
  competition    text,
  status         text not null default 'scheduled'
                 check (status in ('scheduled','in_progress','finished','cancelled')),
  team_score     integer not null default 0,
  opponent_score integer not null default 0,
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ============================================================
-- player_statistics  (estatísticas por partida)
-- ============================================================
create table if not exists public.player_statistics (
  id             uuid primary key default gen_random_uuid(),
  match_id       uuid not null references public.matches(id) on delete cascade,
  athlete_id     uuid not null references public.athletes(id) on delete cascade,
  minutes_played integer not null default 0,
  goals          integer not null default 0,
  assists        integer not null default 0,
  yellow_cards   integer not null default 0,
  red_cards      integer not null default 0,
  created_at     timestamptz not null default now(),
  unique (match_id, athlete_id)
);

-- ============================================================
-- notifications
-- ============================================================
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  title       text not null,
  message     text not null,
  type        text not null default 'info'
              check (type in ('info','training','match','success','warning')),
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- Índices
-- ============================================================
create index if not exists idx_profiles_role        on public.profiles(role);
create index if not exists idx_teams_owner           on public.teams(owner_id);
create index if not exists idx_team_members_team     on public.team_members(team_id);
create index if not exists idx_team_members_profile  on public.team_members(profile_id);
create index if not exists idx_athletes_team         on public.athletes(team_id);
create index if not exists idx_athletes_profile      on public.athletes(profile_id);
create index if not exists idx_trainings_team_date   on public.trainings(team_id, date);
create index if not exists idx_attendance_training   on public.training_attendance(training_id);
create index if not exists idx_attendance_athlete    on public.training_attendance(athlete_id);
create index if not exists idx_matches_team_date     on public.matches(team_id, date);
create index if not exists idx_matches_status        on public.matches(status);
create index if not exists idx_stats_match           on public.player_statistics(match_id);
create index if not exists idx_stats_athlete         on public.player_statistics(athlete_id);
create index if not exists idx_notifications_profile on public.notifications(profile_id, read);

-- ============================================================
-- Função updated_at
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','teams','athletes','trainings','matches']
  loop
    execute format('drop trigger if exists trg_%I_updated on public.%I;', t, t);
    execute format('create trigger trg_%I_updated before update on public.%I
                    for each row execute function public.set_updated_at();', t, t);
  end loop;
end$$;
