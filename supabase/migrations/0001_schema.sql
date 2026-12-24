-- CivicFix AI 2.0: schema, business rules and row level security.
-- Run this file first, then 0002_catalog.sql, in the Supabase SQL editor.

create type public.user_role as enum ('citizen', 'admin');
create type public.complaint_status as enum
  ('submitted', 'in_review', 'assigned', 'in_progress', 'resolved', 'rejected');
-- Declared from lowest to highest, so "order by priority desc" puts critical first.
create type public.complaint_priority as enum ('low', 'medium', 'high', 'critical');

-- ---------------------------------------------------------------- tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null check (char_length(full_name) between 2 and 80),
  phone text check (char_length(phone) <= 20),
  role public.user_role not null default 'citizen',
  created_at timestamptz not null default now()
);

create table public.departments (
  id text primary key,
  name text not null,
  name_ur text not null
);

create table public.categories (
  id text primary key,
  name text not null,
  name_ur text not null,
  department_id text not null references public.departments (id),
  default_priority public.complaint_priority not null default 'medium',
  sla_hours integer not null check (sla_hours between 1 and 2160),
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table public.officers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  department_id text not null references public.departments (id),
  is_active boolean not null default true
);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  citizen_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 2000),
  language text not null check (language in ('en', 'ur', 'roman_ur')),
  category_id text not null references public.categories (id),
  priority public.complaint_priority not null,
  status public.complaint_status not null default 'submitted',
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  address text not null default '' check (char_length(address) <= 200),
  area text not null,
  image_path text,
  department_id text references public.departments (id),
  officer_id uuid references public.officers (id),
  duplicate_of uuid references public.complaints (id) on delete set null,
  ai jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  due_at timestamptz not null,
  resolved_at timestamptz,
  check (duplicate_of is null or duplicate_of <> id)
);
create index complaints_citizen_idx on public.complaints (citizen_id, created_at desc);
create index complaints_status_idx on public.complaints (status, created_at desc);
create index complaints_created_idx on public.complaints (created_at desc);
create index complaints_open_due_idx on public.complaints (due_at)
  where status not in ('resolved', 'rejected');

create table public.complaint_events (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints (id) on delete cascade,
  type text not null check
    (type in ('created', 'status', 'assignment', 'priority', 'category', 'duplicate', 'note')),
  from_value text,
  to_value text,
  note text check (char_length(note) <= 1000),
  actor_name text not null,
  is_public boolean not null default true,
  created_at timestamptz not null default clock_timestamp()
);
create index complaint_events_idx on public.complaint_events (complaint_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  complaint_id uuid references public.complaints (id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default clock_timestamp()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------- helpers

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

create function public.new_reference() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKMNPQRSTVWXYZ';
  candidate text;
begin
  loop
    select 'CFX-' || string_agg(substr(alphabet, 1 + floor(random() * 30)::int, 1), '')
      into candidate from generate_series(1, 7);
    exit when not exists (select 1 from public.complaints where reference = candidate);
  end loop;
  return candidate;
end;
$$;

-- Every new account is a citizen, whatever the sign-up request claims.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  given_name text := left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80);
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    case when char_length(given_name) >= 2 then given_name else 'Citizen' end,
    nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), 20), '')
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- complaint rules

create function public.complaints_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  hours integer;
begin
  select sla_hours into hours from public.categories where id = new.category_id and is_active;
  if hours is null then
    raise exception 'This category is not accepting complaints.' using errcode = '22023';
  end if;
  if new.image_path is not null and split_part(new.image_path, '/', 1) <> new.citizen_id::text then
    raise exception 'Invalid image path.' using errcode = '22023';
  end if;
  new.reference := public.new_reference();
  new.status := 'submitted';
  new.department_id := null;
  new.officer_id := null;
  new.duplicate_of := null;
  new.created_at := now();
  new.updated_at := now();
  new.due_at := now() + make_interval(hours => hours);
  new.resolved_at := null;
  return new;
end;
$$;
create trigger complaints_before_insert before insert on public.complaints
  for each row execute function public.complaints_before_insert();

create function public.complaints_before_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    -- Same rules as TRANSITIONS in lib/domain.ts.
    if not (case old.status
      when 'submitted' then new.status in ('in_review', 'assigned', 'in_progress', 'resolved', 'rejected')
      when 'in_review' then new.status in ('assigned', 'in_progress', 'resolved', 'rejected')
      when 'assigned' then new.status in ('in_review', 'in_progress', 'resolved', 'rejected')
      when 'in_progress' then new.status in ('assigned', 'resolved', 'rejected')
      when 'resolved' then new.status = 'in_progress'
      when 'rejected' then new.status = 'in_review'
    end) then
      raise exception 'A complaint cannot move from % to %.', old.status, new.status using errcode = '22023';
    end if;
    new.resolved_at := case when new.status = 'resolved' then now() end;
  end if;
  if new.category_id is distinct from old.category_id then
    select old.created_at + make_interval(hours => sla_hours) into new.due_at
      from public.categories where id = new.category_id;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger complaints_before_update before update on public.complaints
  for each row execute function public.complaints_before_update();

create function public.complaints_after_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.complaint_events (complaint_id, type, to_value, actor_name)
  values (new.id, 'created', 'submitted', 'Citizen');
  return null;
end;
$$;
create trigger complaints_after_insert after insert on public.complaints
  for each row execute function public.complaints_after_insert();

create function public.complaints_after_update() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who text := coalesce((select full_name from public.profiles where id = auth.uid()), 'System');
begin
  if new.category_id is distinct from old.category_id then
    insert into public.complaint_events (complaint_id, type, from_value, to_value, actor_name)
    values (new.id, 'category', old.category_id, new.category_id, who);
  end if;
  if new.priority is distinct from old.priority then
    insert into public.complaint_events (complaint_id, type, from_value, to_value, actor_name, is_public)
    values (new.id, 'priority', old.priority::text, new.priority::text, who, false);
  end if;
  if (new.department_id, new.officer_id) is distinct from (old.department_id, old.officer_id) then
    insert into public.complaint_events (complaint_id, type, to_value, actor_name)
    values (new.id, 'assignment', new.department_id || ':' || coalesce(new.officer_id::text, ''), who);
  end if;
  if new.duplicate_of is distinct from old.duplicate_of then
    insert into public.complaint_events (complaint_id, type, to_value, actor_name, is_public)
    values (new.id, 'duplicate', new.duplicate_of::text, who, false);
  end if;
  if new.status is distinct from old.status then
    insert into public.complaint_events (complaint_id, type, from_value, to_value, actor_name)
    values (new.id, 'status', old.status::text, new.status::text, who);
    -- Same wording as STATUS_META in lib/domain.ts.
    insert into public.notifications (user_id, complaint_id, title, body)
    select new.citizen_id, new.id, new.reference || ': ' || m.label, m.body
    from (values
      ('submitted', 'Submitted', 'We have received your complaint. It is waiting for review.'),
      ('in_review', 'In review', 'The municipal team is checking the details.'),
      ('assigned', 'Assigned', 'Your complaint has been assigned to the responsible department.'),
      ('in_progress', 'In progress', 'A field team is working on it.'),
      ('resolved', 'Resolved', 'The department has marked this problem as fixed.'),
      ('rejected', 'Closed, not actioned', 'This complaint was closed without action. See the note for the reason.')
    ) as m (status, label, body)
    where m.status = new.status::text;
  end if;
  return null;
end;
$$;
create trigger complaints_after_update after update on public.complaints
  for each row execute function public.complaints_after_update();

-- Applies an administrator's changes and note together, so neither can be saved without the other.
create function public.admin_update_complaint(
  p_id uuid, p_patch jsonb, p_note text default null, p_note_public boolean default false
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.complaints;
begin
  if not public.is_admin() then
    raise exception 'Administrators only.' using errcode = '42501';
  end if;
  select * into c from public.complaints where id = p_id for update;
  if not found then
    raise exception 'Complaint not found.' using errcode = 'P0002';
  end if;

  if p_patch <> '{}'::jsonb then
    update public.complaints set
      status = case when p_patch ? 'status' then (p_patch ->> 'status')::public.complaint_status else status end,
      priority = case when p_patch ? 'priority' then (p_patch ->> 'priority')::public.complaint_priority else priority end,
      category_id = case when p_patch ? 'category_id' then p_patch ->> 'category_id' else category_id end,
      department_id = case when p_patch ? 'department_id' then p_patch ->> 'department_id' else department_id end,
      officer_id = case when p_patch ? 'officer_id' then (p_patch ->> 'officer_id')::uuid else officer_id end,
      duplicate_of = case when p_patch ? 'duplicate_of' then (p_patch ->> 'duplicate_of')::uuid else duplicate_of end
    where id = p_id;
  end if;

  if nullif(trim(p_note), '') is not null then
    insert into public.complaint_events (complaint_id, type, note, actor_name, is_public)
    select p_id, 'note', trim(p_note), full_name, p_note_public
      from public.profiles where id = auth.uid();
    if p_note_public then
      insert into public.notifications (user_id, complaint_id, title, body)
      values (c.citizen_id, p_id, c.reference || ': new message', trim(p_note));
    end if;
  end if;
end;
$$;

-- ---------------------------------------------------------------- public, privacy-safe reads

-- Map data: no description, photo, address or citizen.
create function public.list_public_complaints() returns table (
  id uuid, title text, category_id text, priority public.complaint_priority,
  status public.complaint_status, lat double precision, lng double precision,
  area text, created_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select c.id, c.title, c.category_id, c.priority, c.status, c.lat, c.lng, c.area, c.created_at
  from public.complaints c
  where c.status <> 'rejected'
  order by c.created_at desc, c.id;
$$;

create function public.track_complaint(p_reference text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'reference', c.reference, 'title', c.title, 'category_id', c.category_id, 'status', c.status,
    'area', c.area, 'created_at', c.created_at, 'updated_at', c.updated_at, 'due_at', c.due_at,
    'department_id', c.department_id,
    'history', (
      select jsonb_agg(jsonb_build_object('status', e.to_value, 'at', e.created_at) order by e.created_at)
      from public.complaint_events e
      where e.complaint_id = c.id and e.type in ('created', 'status')
    )
  )
  from public.complaints c where c.reference = p_reference;
$$;

-- ---------------------------------------------------------------- row level security

alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.categories enable row level security;
alter table public.officers enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_events enable row level security;
alter table public.notifications enable row level security;

create policy "own profile or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "departments are public" on public.departments for select to anon, authenticated using (true);
create policy "categories are public" on public.categories for select to anon, authenticated using (true);
create policy "admins edit categories" on public.categories for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "admins read officers" on public.officers for select to authenticated
  using ((select public.is_admin()));
create policy "admins add officers" on public.officers for insert to authenticated
  with check ((select public.is_admin()));
create policy "admins edit officers" on public.officers for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "own complaints or admin" on public.complaints for select to authenticated
  using (citizen_id = (select auth.uid()) or (select public.is_admin()));
create policy "file own complaints" on public.complaints for insert to authenticated
  with check (citizen_id = (select auth.uid()));
-- No update or delete policy: changes go through admin_update_complaint().

create policy "public events of own complaints" on public.complaint_events for select to authenticated
  using (
    (select public.is_admin())
    or (is_public and exists (
      select 1 from public.complaints c
      where c.id = complaint_id and c.citizen_id = (select auth.uid())
    ))
  );

create policy "own notifications" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "mark own notifications" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Start from nothing, then grant exactly what the app uses. Column grants stop a citizen
-- from changing their own role or a notification's text.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.departments, public.categories to anon, authenticated;
grant select on public.profiles, public.officers, public.complaints,
  public.complaint_events, public.notifications to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant update (department_id, default_priority, sla_hours, is_active) on public.categories to authenticated;
grant insert (name, department_id), update (is_active) on public.officers to authenticated;
grant insert (citizen_id, title, description, language, category_id, priority, lat, lng,
  address, area, image_path, ai) on public.complaints to authenticated;
grant update (read_at) on public.notifications to authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.list_public_complaints() to anon, authenticated;
grant execute on function public.track_complaint(text) to anon, authenticated;
grant execute on function public.admin_update_complaint(uuid, jsonb, text, boolean) to authenticated;

-- ---------------------------------------------------------------- photos

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('complaint-images', 'complaint-images', false, 4194304,
  array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "upload own complaint photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'complaint-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "view own complaint photos or admin" on storage.objects for select to authenticated
  using (bucket_id = 'complaint-images'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
