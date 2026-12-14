-- =====================================================================
-- Media library: images the team uploads once and reuses in emails,
-- proposals and anywhere else. Files live in Supabase Storage (public
-- bucket "media", so links work inside Gmail and Outlook); this table
-- keeps names, folders and sizes for browsing and search.
-- Safe to run more than once.
-- =====================================================================
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  folder text not null default '',
  path text not null unique,
  url text not null,
  mime text not null default 'image/jpeg',
  size integer not null default 0,
  width integer not null default 0,
  height integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists media_folder_idx on public.media (folder, created_at desc);

alter table public.media enable row level security;
drop policy if exists "team read" on public.media;
create policy "team read" on public.media for select to authenticated using (public.my_role() is not null);
drop policy if exists "team write" on public.media;
create policy "team write" on public.media for insert to authenticated with check (public.my_role() is not null);
drop policy if exists "team edit" on public.media;
create policy "team edit" on public.media for update to authenticated using (public.my_role() is not null);
drop policy if exists "owner or managers delete" on public.media;
create policy "owner or managers delete" on public.media for delete to authenticated
  using (created_by = auth.uid() or public.my_role() in ('admin','manager'));
grant select, insert, update, delete on public.media to authenticated, service_role;
do $$ begin alter publication supabase_realtime add table public.media; exception when duplicate_object then null; end $$;

-- storage bucket: public read (emails need plain links), team-only upload, 10 MB images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/png','image/jpeg','image/gif','image/webp','image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media team upload" on storage.objects;
create policy "media team upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.my_role() is not null);
drop policy if exists "media team update" on storage.objects;
create policy "media team update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.my_role() is not null);
drop policy if exists "media team delete" on storage.objects;
create policy "media team delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (owner = auth.uid() or public.my_role() in ('admin','manager')));
