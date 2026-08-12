-- ============================================================
--  0004_storage_buckets.sql
--  Buckets do Supabase Storage
-- ============================================================

-- Bucket público para escudos das equipes
insert into storage.buckets (id, name, public)
values ('team-logos', 'team-logos', true)
on conflict (id) do nothing;

-- Bucket público para fotos dos atletas
insert into storage.buckets (id, name, public)
values ('athlete-photos', 'athlete-photos', true)
on conflict (id) do nothing;

-- Bucket privado para documentos
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- ---------- Policies do Storage ----------
-- Usuários autenticados podem fazer upload/read nas suas pastas.

-- team-logos: admin e coach podem escrever; todos podem ler
drop policy if exists "team_logos_read" on storage.objects;
create policy "team_logos_read"
  on storage.objects for select
  using (bucket_id = 'team-logos');

drop policy if exists "team_logos_write" on storage.objects;
create policy "team_logos_write"
  on storage.objects for insert
  with check (
    bucket_id = 'team-logos'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('admin','coach')
    )
  );

drop policy if exists "team_logos_update" on storage.objects;
create policy "team_logos_update"
  on storage.objects for update
  using (
    bucket_id = 'team-logos'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('admin','coach')
    )
  );

-- athlete-photos
drop policy if exists "athlete_photos_read" on storage.objects;
create policy "athlete_photos_read"
  on storage.objects for select
  using (bucket_id = 'athlete-photos');

drop policy if exists "athlete_photos_write" on storage.objects;
create policy "athlete_photos_write"
  on storage.objects for insert
  with check (
    bucket_id = 'athlete-photos'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('admin','coach','athlete')
    )
  );

drop policy if exists "athlete_photos_update" on storage.objects;
create policy "athlete_photos_update"
  on storage.objects for update
  using (
    bucket_id = 'athlete-photos'
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('admin','coach','athlete')
    )
  );
