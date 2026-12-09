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
-- Phase 2 & 3: calendars, conversations, email templates, automations,
-- proposals & invoices, in-app alerts
-- =====================================================================
alter table public.settings add column if not exists sender_name text default 'TAVORYN';
alter table public.settings add column if not exists sender_email text default '';
alter table public.settings add column if not exists address text default '';
alter table public.settings add column if not exists tax_rate numeric(5,2) default 20;
alter table public.settings add column if not exists invoice_prefix text default 'TAV';
alter table public.settings add column if not exists payment_details text default '';
alter table public.settings add column if not exists timezone text default 'Europe/London';

create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null, subject text not null default '', preheader text not null default '',
  design jsonb not null default '{}'::jsonb, category text not null default 'Other',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.calendars (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique, description text not null default '',
  owner_id uuid references public.profiles(id) on delete set null, color text not null default '#ec7a22', active boolean not null default true,
  duration int not null default 30, buffer int not null default 0, min_notice_hours int not null default 4, max_days_ahead int not null default 30, slot_step int not null default 30,
  availability jsonb not null default '{}'::jsonb, timezone text not null default 'Europe/London',
  location_type text not null default 'google_meet', location_value text not null default '', questions jsonb not null default '[]'::jsonb,
  pipeline_id uuid references public.pipelines(id) on delete set null, stage_id uuid references public.stages(id) on delete set null,
  confirmation_template_id uuid references public.email_templates(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references public.calendars(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  assignee_id uuid references public.profiles(id) on delete set null,
  title text not null default '', start_at timestamptz not null, end_at timestamptz not null,
  status text not null default 'booked' check (status in ('booked','confirmed','completed','no_show','cancelled')),
  location text not null default '', notes text not null default '', answers jsonb not null default '{}'::jsonb,
  source text not null default 'manual', created_at timestamptz not null default now()
);
create index if not exists appointments_start_idx on public.appointments (start_at);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts(id) on delete cascade,
  direction text not null check (direction in ('in','out')), channel text not null default 'email',
  subject text not null default '', body text not null default '', html text not null default '',
  status text not null default 'queued', template_id uuid references public.email_templates(id) on delete set null,
  automation_id uuid, sent_by uuid references public.profiles(id) on delete set null, read boolean not null default false,
  provider_id text, created_at timestamptz not null default now()
);
create index if not exists messages_contact_idx on public.messages (contact_id, created_at desc);

create table if not exists public.automations (
  id uuid primary key default gen_random_uuid(),
  name text not null, active boolean not null default false,
  trigger jsonb not null default '{"type":"manual","config":{}}'::jsonb, steps jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  status text not null default 'running' check (status in ('running','waiting','done','failed','stopped')),
  queue jsonb not null default '[]'::jsonb, wake_at timestamptz, wait_for text, context jsonb not null default '{}'::jsonb,
  log jsonb not null default '[]'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists runs_due_idx on public.automation_runs (status, wake_at);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('proposal','invoice')), number text not null, title text not null default '',
  contact_id uuid references public.contacts(id) on delete set null, opportunity_id uuid references public.opportunities(id) on delete set null,
  intro text not null default '', items jsonb not null default '[]'::jsonb, tax_rate numeric(5,2) not null default 0, discount numeric(12,2) not null default 0,
  currency text not null default 'GBP', terms text not null default '',
  status text not null default 'draft' check (status in ('draft','sent','viewed','accepted','declined','paid','void')),
  issue_date timestamptz not null default now(), due_date timestamptz, token text not null unique default encode(gen_random_bytes(12),'hex'),
  accepted_name text not null default '', accepted_at timestamptz, paid_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  text text not null, link text not null default '', read boolean not null default false,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['email_templates','calendars','appointments','messages','automations','automation_runs','documents'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "team read" on public.%I', t);
    execute format('create policy "team read" on public.%I for select to authenticated using (public.my_role() is not null)', t);
    execute format('drop policy if exists "team write" on public.%I', t);
    execute format('create policy "team write" on public.%I for insert to authenticated with check (public.my_role() is not null)', t);
    execute format('drop policy if exists "team edit" on public.%I', t);
    execute format('create policy "team edit" on public.%I for update to authenticated using (public.my_role() is not null)', t);
    execute format('drop policy if exists "managers delete" on public.%I', t);
    execute format('create policy "managers delete" on public.%I for delete to authenticated using (public.my_role() in (''admin'',''manager''))', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null; end;
  end loop;
end $$;

-- alerts: each person sees and clears only their own; anyone on the team can create one for a colleague
alter table public.notifications enable row level security;
drop policy if exists "own alerts" on public.notifications;
create policy "own alerts" on public.notifications for select to authenticated using (user_id = auth.uid());
drop policy if exists "own alerts update" on public.notifications;
create policy "own alerts update" on public.notifications for update to authenticated using (user_id = auth.uid());
drop policy if exists "own alerts delete" on public.notifications;
create policy "own alerts delete" on public.notifications for delete to authenticated using (user_id = auth.uid());
drop policy if exists "team creates alerts" on public.notifications;
create policy "team creates alerts" on public.notifications for insert to authenticated with check (public.my_role() is not null);
do $$ begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end $$;


-- =====================================================================
-- Automations on the server: database events → runner
-- =====================================================================
alter table public.automation_runs add column if not exists locked_until timestamptz;

create table if not exists public.events (
  id bigint generated always as identity primary key,
  type text not null, payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists events_todo_idx on public.events (created_at) where processed_at is null;
alter table public.events enable row level security;
drop policy if exists "team adds events" on public.events;
create policy "team adds events" on public.events for insert to authenticated with check (public.my_role() is not null and type = 'manual');

create or replace function public.emit(t text, p jsonb) returns void language sql security definer set search_path = public as $$
  insert into public.events (type, payload) values (t, p);
$$;

create or replace function public.on_contact_change() returns trigger language plpgsql security definer set search_path = public as $$
declare tg text;
begin
  if tg_op = 'INSERT' then perform public.emit('contact_created', jsonb_build_object('contact_id', new.id, 'source', new.source)); end if;
  foreach tg in array coalesce(new.tags, '{}') loop
    if tg_op = 'INSERT' or not (tg = any(coalesce(old.tags, '{}'))) then
      perform public.emit('tag_added', jsonb_build_object('contact_id', new.id, 'tag', tg));
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists contacts_events on public.contacts;
create trigger contacts_events after insert or update of tags on public.contacts for each row execute function public.on_contact_change();

create or replace function public.on_opportunity_change() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.stage_id is distinct from old.stage_id then
    perform public.emit('stage_changed', jsonb_build_object('contact_id', new.contact_id, 'opportunity_id', new.id, 'stage_id', new.stage_id, 'pipeline_id', new.pipeline_id));
  end if;
  if new.status = 'won' and (tg_op = 'INSERT' or old.status is distinct from 'won') then
    perform public.emit('opportunity_won', jsonb_build_object('contact_id', new.contact_id, 'opportunity_id', new.id, 'pipeline_id', new.pipeline_id));
  end if;
  return new;
end $$;
drop trigger if exists opportunities_events on public.opportunities;
create trigger opportunities_events after insert or update of stage_id, status on public.opportunities for each row execute function public.on_opportunity_change();

create or replace function public.on_appointment_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status <> 'cancelled' then perform public.emit('appointment_booked', jsonb_build_object('contact_id', new.contact_id, 'calendar_id', new.calendar_id, 'appointment_id', new.id)); end if;
  return new;
end $$;
drop trigger if exists appointments_events on public.appointments;
create trigger appointments_events after insert on public.appointments for each row execute function public.on_appointment_insert();

create or replace function public.on_message_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.direction = 'in' then perform public.emit('message_received', jsonb_build_object('contact_id', new.contact_id)); end if;
  return new;
end $$;
drop trigger if exists messages_events on public.messages;
create trigger messages_events after insert on public.messages for each row execute function public.on_message_insert();

-- the runner claims work so two overlapping runs never process the same row
create or replace function public.claim_events(max_rows int default 200) returns setof public.events
language sql security definer set search_path = public as $$
  update public.events set processed_at = now()
  where id in (select id from public.events where processed_at is null order by id limit max_rows for update skip locked)
  returning *;
$$;
create or replace function public.claim_runs(max_rows int default 100, force_id uuid default null) returns setof public.automation_runs
language sql security definer set search_path = public as $$
  update public.automation_runs set locked_until = now() + interval '2 minutes'
  where id in (
    select id from public.automation_runs
    where (locked_until is null or locked_until < now())
      and (status = 'running' or (status = 'waiting' and (wait_for is not null or wake_at <= now())) or id = force_id)
      and status in ('running','waiting')
    order by updated_at limit max_rows for update skip locked)
  returning *;
$$;
revoke execute on function public.claim_events(int) from public, anon, authenticated;
revoke execute on function public.claim_runs(int, uuid) from public, anon, authenticated;
revoke execute on function public.emit(text, jsonb) from public, anon, authenticated;
grant execute on function public.claim_events(int) to service_role;
grant execute on function public.claim_runs(int, uuid) to service_role;

-- =====================================================================
-- API access (this project does not expose new tables automatically)
-- Row-level security above still decides what each person can see.
-- =====================================================================
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on function public.my_role() to authenticated;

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
