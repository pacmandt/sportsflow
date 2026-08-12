-- ============================================================
--  0003_rls_policies.sql
--  Row Level Security — Plataforma de Gestão Esportiva
-- ============================================================
-- Regra fundamental: um usuário nunca acessa dados de uma
-- equipe à qual não pertence apenas alterando um ID.
-- ============================================================

-- ---------- Helper: equipes do usuário atual ----------
create or replace function public.current_user_team_ids()
returns uuid[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(team_id), '{}'::uuid[])
  from public.team_members
  where profile_id = auth.uid();
$$;

-- ---------- Habilita RLS em todas as tabelas ----------
alter table public.profiles             enable row level security;
alter table public.teams                enable row level security;
alter table public.team_members         enable row level security;
alter table public.athletes             enable row level security;
alter table public.trainings            enable row level security;
alter table public.training_attendance  enable row level security;
alter table public.matches              enable row level security;
alter table public.player_statistics    enable row level security;
alter table public.notifications        enable row level security;

-- ============================================================
-- profiles
-- ============================================================
create policy "profiles_select_own_or_team"
  on public.profiles for select
  using (
    id = auth.uid()
    or id in (
      select tm.profile_id from public.team_members tm
      where tm.team_id = any(public.current_user_team_ids())
    )
  );

create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "profiles_insert_self"
  on public.profiles for insert
  with check (id = auth.uid());

-- admin pode gerenciar todos os profiles de suas equipes
create policy "profiles_admin_all"
  on public.profiles for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- ============================================================
-- teams — enxerga apenas equipes das quais é membro
-- ============================================================
create policy "teams_select_member"
  on public.teams for select
  using (id = any(public.current_user_team_ids()));

create policy "teams_insert_admin_coach"
  on public.teams for insert
  with check (
    exists (select 1 from public.profiles p
            where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "teams_update_admin_coach"
  on public.teams for update
  using (id = any(public.current_user_team_ids()))
  with check (id = any(public.current_user_team_ids()));

create policy "teams_delete_admin"
  on public.teams for delete
  using (
    owner_id = auth.uid()
    or exists (select 1 from public.profiles p
               where p.id = auth.uid() and p.role = 'admin')
  );

-- ============================================================
-- team_members
-- ============================================================
create policy "tm_select_team_member"
  on public.team_members for select
  using (team_id = any(public.current_user_team_ids()));

create policy "tm_insert_admin_coach"
  on public.team_members for insert
  with check (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "tm_update_admin_coach"
  on public.team_members for update
  using (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "tm_delete_admin_coach"
  on public.team_members for delete
  using (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

-- ============================================================
-- athletes
-- ============================================================
create policy "athletes_select_team"
  on public.athletes for select
  using (team_id = any(public.current_user_team_ids()));

create policy "athletes_insert_admin_coach"
  on public.athletes for insert
  with check (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "athletes_update_admin_coach"
  on public.athletes for update
  using (team_id = any(public.current_user_team_ids()))
  with check (team_id = any(public.current_user_team_ids()));

create policy "athletes_delete_admin_coach"
  on public.athletes for delete
  using (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

-- ============================================================
-- trainings
-- ============================================================
create policy "trainings_select_team"
  on public.trainings for select
  using (team_id = any(public.current_user_team_ids()));

create policy "trainings_insert_admin_coach"
  on public.trainings for insert
  with check (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "trainings_update_admin_coach"
  on public.trainings for update
  using (team_id = any(public.current_user_team_ids()))
  with check (team_id = any(public.current_user_team_ids()));

create policy "trainings_delete_admin_coach"
  on public.trainings for delete
  using (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

-- ============================================================
-- training_attendance
-- ============================================================
create policy "attendance_select_team"
  on public.training_attendance for select
  using (
    training_id in (
      select t.id from public.trainings t
      where t.team_id = any(public.current_user_team_ids())
    )
  );

create policy "attendance_insert_admin_coach"
  on public.training_attendance for insert
  with check (
    training_id in (
      select t.id from public.trainings t
      where t.team_id = any(public.current_user_team_ids())
    )
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "attendance_update_admin_coach"
  on public.training_attendance for update
  using (
    training_id in (
      select t.id from public.trainings t
      where t.team_id = any(public.current_user_team_ids())
    )
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "attendance_delete_admin_coach"
  on public.training_attendance for delete
  using (
    training_id in (
      select t.id from public.trainings t
      where t.team_id = any(public.current_user_team_ids())
    )
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

-- ============================================================
-- matches
-- ============================================================
create policy "matches_select_team"
  on public.matches for select
  using (team_id = any(public.current_user_team_ids()));

create policy "matches_insert_admin_coach"
  on public.matches for insert
  with check (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "matches_update_admin_coach"
  on public.matches for update
  using (team_id = any(public.current_user_team_ids()))
  with check (team_id = any(public.current_user_team_ids()));

create policy "matches_delete_admin_coach"
  on public.matches for delete
  using (
    team_id = any(public.current_user_team_ids())
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

-- ============================================================
-- player_statistics
-- ============================================================
create policy "stats_select_team"
  on public.player_statistics for select
  using (
    match_id in (
      select m.id from public.matches m
      where m.team_id = any(public.current_user_team_ids())
    )
  );

create policy "stats_insert_admin_coach"
  on public.player_statistics for insert
  with check (
    match_id in (
      select m.id from public.matches m
      where m.team_id = any(public.current_user_team_ids())
    )
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "stats_update_admin_coach"
  on public.player_statistics for update
  using (
    match_id in (
      select m.id from public.matches m
      where m.team_id = any(public.current_user_team_ids())
    )
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

create policy "stats_delete_admin_coach"
  on public.player_statistics for delete
  using (
    match_id in (
      select m.id from public.matches m
      where m.team_id = any(public.current_user_team_ids())
    )
    and exists (select 1 from public.profiles p
                where p.id = auth.uid() and p.role in ('admin','coach'))
  );

-- ============================================================
-- notifications — apenas o dono vê/manipula
-- ============================================================
create policy "notifications_select_own"
  on public.notifications for select
  using (profile_id = auth.uid());

create policy "notifications_insert_own_or_system"
  on public.notifications for insert
  with check (true);

create policy "notifications_update_own"
  on public.notifications for update
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "notifications_delete_own"
  on public.notifications for delete
  using (profile_id = auth.uid());
