-- =====================================================================
-- TAVORYN CRM · database schema (Supabase / PostgreSQL)
-- Run this once in Supabase → SQL Editor → New query → Run.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- team ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role text not null default 'member' check (role in ('admin','manager','member')),
  title text not null default '',
  color text not null default '#ec7a22',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id text primary key default 'workspace',
  company_name text not null default 'TAVORYN',
  currency text not null default 'GBP',
  intake_pipeline_id uuid,
  created_at timestamptz not null default now()
);
insert into public.settings (id) values ('workspace') on conflict do nothing;

-- ---------- contacts ----------
create table if not exists public.field_defs (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  type text not null default 'text' check (type in ('text','number','date','select','url','textarea')),
  options text[] not null default '{}',
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  first_name text not null default '',
  last_name text not null default '',
  email text not null default '',
  phone text not null default '',
  company text not null default '',
  source text not null default 'Manual',
  service text not null default '',
  tags text[] not null default '{}',
  owner_id uuid references public.profiles(id) on delete set null,
  custom jsonb not null default '{}'::jsonb,
  dnd boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists contacts_email_idx on public.contacts (lower(email));

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  body text not null,
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------- pipelines ----------
create table if not exists public.pipelines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id) on delete cascade,
  name text not null,
  position int not null default 0,
  color text not null default '#9aa0a6',
  created_at timestamptz not null default now()
);
alter table public.settings drop constraint if exists settings_intake_fk;
alter table public.settings add constraint settings_intake_fk foreign key (intake_pipeline_id) references public.pipelines(id) on delete set null;

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  contact_id uuid references public.contacts(id) on delete set null,
  pipeline_id uuid not null references public.pipelines(id) on delete cascade,
  stage_id uuid not null references public.stages(id) on delete cascade,
  value numeric(12,2) not null default 0,
  status text not null default 'open' check (status in ('open','won','lost')),
  owner_id uuid references public.profiles(id) on delete set null,
  service text not null default '',
  close_date timestamptz,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  stage_changed_at timestamptz not null default now()
);

-- ---------- tasks & history ----------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  due_at timestamptz,
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  assignee_id uuid references public.profiles(id) on delete set null,
  contact_id uuid references public.contacts(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  recurrence text not null default 'none' check (recurrence in ('none','daily','weekly','monthly')),
  checklist jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid references public.contacts(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete cascade,
  type text not null,
  summary text not null,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- Security: only signed-in, active team members can see anything.
-- Members can't delete records or change pipelines, fields or the team.
-- =====================================================================
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','settings','field_defs','contacts','notes','pipelines','stages','opportunities','tasks','activities'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "team read" on public.%I', t);
    execute format('create policy "team read" on public.%I for select to authenticated using (public.my_role() is not null)', t);
  end loop;

  -- day-to-day records: every team member can add and edit; managers and admins can delete
  foreach t in array array['contacts','notes','opportunities','tasks','activities'] loop
    execute format('drop policy if exists "team write" on public.%I', t);
    execute format('create policy "team write" on public.%I for insert to authenticated with check (public.my_role() is not null)', t);
    execute format('drop policy if exists "team edit" on public.%I', t);
    execute format('create policy "team edit" on public.%I for update to authenticated using (public.my_role() is not null)', t);
    execute format('drop policy if exists "managers delete" on public.%I', t);
    execute format('create policy "managers delete" on public.%I for delete to authenticated using (public.my_role() in (''admin'',''manager''))', t);
  end loop;

  -- structure: pipelines, stages, custom fields → managers and admins only
  foreach t in array array['pipelines','stages','field_defs'] loop
    execute format('drop policy if exists "managers manage" on public.%I', t);
    execute format('create policy "managers manage" on public.%I for all to authenticated using (public.my_role() in (''admin'',''manager'')) with check (public.my_role() in (''admin'',''manager''))', t);
  end loop;

  -- team and workspace settings → admins only
  foreach t in array array['profiles','settings'] loop
    execute format('drop policy if exists "admins manage" on public.%I', t);
    execute format('create policy "admins manage" on public.%I for all to authenticated using (public.my_role() = ''admin'') with check (public.my_role() = ''admin'')', t);
  end loop;
end $$;

-- anyone can edit their own name/colour, but not their own role
drop policy if exists "edit own profile" on public.profiles;
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role() and active);

-- live updates for the whole team
do $$
declare t text;
begin
  foreach t in array array['profiles','settings','field_defs','contacts','notes','pipelines','stages','opportunities','tasks','activities'] loop
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; end;
  end loop;
end $$;

-- =====================================================================
-- Starter pipelines (only if none exist yet)
-- =====================================================================
do $$
declare s uuid; w uuid; a uuid; c uuid;
begin
  if not exists (select 1 from public.pipelines) then
    insert into public.pipelines (name, position) values ('Sales',0) returning id into s;
    insert into public.pipelines (name, position) values ('Website Delivery',1) returning id into w;
    insert into public.pipelines (name, position) values ('App Delivery',2) returning id into a;
    insert into public.pipelines (name, position) values ('Client Care & Upsell',3) returning id into c;
    insert into public.stages (pipeline_id,name,position,color) values
      (s,'New lead',0,'#9aa0a6'),(s,'Contacted',1,'#4aa3df'),(s,'Discovery call',2,'#8b7cf6'),(s,'Proposal sent',3,'#e8c547'),(s,'Negotiation',4,'#f2a65a'),(s,'Won',5,'#5fb88c'),
      (w,'Kickoff',0,'#4aa3df'),(w,'Design',1,'#8b7cf6'),(w,'Build',2,'#ec7a22'),(w,'Client review',3,'#e8c547'),(w,'Launched',4,'#5fb88c'),
      (a,'Discovery',0,'#4aa3df'),(a,'UX & screens',1,'#8b7cf6'),(a,'Development',2,'#ec7a22'),(a,'Testing',3,'#e8c547'),(a,'Store launch',4,'#5fb88c'),
      (c,'Onboarded',0,'#4aa3df'),(c,'Monthly check-in',1,'#e8c547'),(c,'Upsell offered',2,'#f2a65a'),(c,'Retained',3,'#5fb88c');
    update public.settings set intake_pipeline_id = s where id = 'workspace';
    insert into public.field_defs (key,label,type,options,position) values
      ('budget','Budget','select','{"Under £1k","£1k–£3k","£3k–£7k","£7k+"}',0),
      ('website','Website','url','{}',1),
      ('industry','Industry','text','{}',2),
      ('country','Country','select','{"United Kingdom","United States","Canada","Australia","UAE","Other"}',3)
    on conflict (key) do nothing;
  end if;
end $$;

-- =====================================================================
-- First admin: after creating your own user in Authentication → Users,
-- run this once with your email to make yourself the admin:
--
--   insert into public.profiles (id, email, full_name, role, title)
--   select id, email, 'Your Name', 'admin', 'Founder & Creative Director'
--   from auth.users where email = 'you@tavoryn.com';
-- =====================================================================
