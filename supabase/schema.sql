-- =====================================================
-- CIVIC TRACKER INDIA - PRODUCTION SUPABASE SCHEMA
-- Supports all Indian cities, towns, and villages via `cities` (GeoNames import).
-- Idempotent script: safe to paste and run twice in SQL Editor.
-- =====================================================

-- ---------- 1. CITIES / PLACES (GeoNames-ready) ----------
create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  state text,
  latitude double precision not null,
  longitude double precision not null,
  population integer default 0,
  radius_km numeric not null default 40,
  is_active boolean not null default true
);

-- Allow duplicate place names across different states/districts
alter table public.cities drop constraint if exists cities_name_key;
alter table public.cities add column if not exists population integer default 0;

create index if not exists cities_lat_lng_idx on public.cities (latitude, longitude);
create index if not exists cities_state_idx on public.cities (state);
create index if not exists cities_name_idx on public.cities (lower(name));

-- Fast RPC for the State dropdown (returns only distinct state names, never thousands of rows)
create or replace function public.get_distinct_states()
returns table(state text)
language sql
security definer set search_path = public
stable
as $$
  select distinct c.state
  from public.cities c
  where c.is_active and c.state is not null and c.state <> ''
  order by c.state;
$$;

-- ---------- 2. DEPARTMENTS & ROUTING ----------
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  email text,
  city_id uuid references public.cities(id) on delete set null
);

alter table public.departments add column if not exists city_id uuid references public.cities(id) on delete set null;

create table if not exists public.category_routing (
  city_id uuid not null references public.cities(id) on delete cascade,
  category text not null
    check (category in ('pothole', 'streetlight', 'waterlogging', 'traffic')),
  department_id uuid not null references public.departments(id) on delete cascade,
  primary key (city_id, category)
);

-- National default department per category (used when a place has no local officers yet)
create table if not exists public.default_routing (
  category text primary key
    check (category in ('pothole', 'streetlight', 'waterlogging', 'traffic')),
  department_id uuid not null references public.departments(id) on delete cascade
);

insert into public.departments (name, email, city_id) values
  ('Local Body - Roads', null, null),
  ('Local Body - Streetlights', null, null),
  ('Local Body - Drains and Water', null, null),
  ('Local Body - Traffic', null, null)
on conflict (name) do nothing;

insert into public.default_routing (category, department_id)
select 'pothole', id from public.departments where name = 'Local Body - Roads'
union all select 'streetlight', id from public.departments where name = 'Local Body - Streetlights'
union all select 'waterlogging', id from public.departments where name = 'Local Body - Drains and Water'
union all select 'traffic', id from public.departments where name = 'Local Body - Traffic'
on conflict (category) do nothing;

-- ---------- 3. PROFILES ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'user' check (role in ('user', 'admin')),
  department_id uuid references public.departments(id) on delete set null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- 4. ISSUES ----------
create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  description text,
  category text not null
    check (category in ('pothole', 'streetlight', 'waterlogging', 'traffic')),
  latitude double precision not null,
  longitude double precision not null,
  photo_url text not null,
  upvotes integer not null default 0,
  status text not null default 'reported'
    check (status in ('reported', 'in_progress', 'resolved')),
  is_verified boolean not null default false,
  report_count integer not null default 0,
  city_id uuid references public.cities(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint issues_india_bounds check (
    latitude between 6.5 and 37.5
    and longitude between 68.0 and 97.5
  )
);

alter table public.issues add column if not exists is_verified boolean not null default false;
alter table public.issues add column if not exists report_count integer not null default 0;
alter table public.issues add column if not exists city_id uuid references public.cities(id) on delete set null;
alter table public.issues add column if not exists department_id uuid references public.departments(id) on delete set null;

alter table public.issues drop constraint if exists issues_bengaluru_bounds;
alter table public.issues drop constraint if exists issues_india_bounds;
alter table public.issues add constraint issues_india_bounds check (
  latitude between 6.5 and 37.5 and longitude between 68.0 and 97.5
);

create index if not exists issues_status_idx on public.issues(status);
create index if not exists issues_category_idx on public.issues(category);
create index if not exists issues_city_idx on public.issues(city_id);
create index if not exists issues_upvotes_idx on public.issues(upvotes desc);
create index if not exists issues_lat_lng_idx on public.issues(latitude, longitude);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists issues_set_updated_at on public.issues;
create trigger issues_set_updated_at
  before update on public.issues
  for each row execute function public.set_updated_at();

-- Pick the nearest place anywhere in India and route to local or default department
create or replace function public.assign_department()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  box numeric;
begin
  foreach box in array array[0.3, 1.0, 3.0] loop
    select c.id into new.city_id
    from public.cities c
    where c.is_active
      and c.latitude  between new.latitude  - box and new.latitude  + box
      and c.longitude between new.longitude - box and new.longitude + box
    order by (c.latitude - new.latitude)^2
           + ((c.longitude - new.longitude) * cos(radians(new.latitude)))^2
    limit 1;
    exit when new.city_id is not null;
  end loop;

  if new.city_id is null then
    raise exception 'We could not find a place near this location.';
  end if;

  select department_id into new.department_id
  from public.category_routing
  where city_id = new.city_id and category = new.category;

  if new.department_id is null then
    select department_id into new.department_id
    from public.default_routing where category = new.category;
  end if;

  return new;
end;
$$;

drop trigger if exists issues_assign_department on public.issues;
create trigger issues_assign_department
  before insert on public.issues
  for each row execute function public.assign_department();

-- One-command helper to add a city/place with its 4 dedicated departments
create or replace function public.add_city(
  p_name text,
  p_state text,
  p_lat double precision,
  p_lng double precision,
  p_email text default null
) returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_city uuid;
  v_dept uuid;
  v_cat text;
  v_dept_name text;
begin
  select id into v_city
  from public.cities
  where lower(name) = lower(p_name) and state is not distinct from p_state
  limit 1;

  if v_city is null then
    insert into public.cities (name, state, latitude, longitude)
    values (p_name, p_state, p_lat, p_lng)
    returning id into v_city;
  end if;

  foreach v_cat in array array['pothole', 'streetlight', 'waterlogging', 'traffic'] loop
    v_dept_name := p_name || ' - ' || case v_cat
      when 'pothole' then 'Roads'
      when 'streetlight' then 'Streetlights'
      when 'waterlogging' then 'Storm Water and Drains'
      else 'Traffic Police'
    end;

    insert into public.departments (name, email, city_id)
    values (v_dept_name, p_email, v_city)
    on conflict (name) do update set city_id = excluded.city_id
    returning id into v_dept;

    insert into public.category_routing (city_id, category, department_id)
    values (v_city, v_cat, v_dept)
    on conflict (city_id, category) do nothing;
  end loop;
end;
$$;

-- ---------- 5. VOTES ----------
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (issue_id, user_id)
);

create index if not exists votes_user_idx on public.votes(user_id);

create or replace function public.update_upvote_count()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.issues set upvotes = upvotes + 1 where id = new.issue_id;
  elsif (tg_op = 'DELETE') then
    update public.issues set upvotes = greatest(upvotes - 1, 0) where id = old.issue_id;
  end if;
  return null;
end;
$$;

drop trigger if exists votes_count_trigger on public.votes;
create trigger votes_count_trigger
  after insert or delete on public.votes
  for each row execute function public.update_upvote_count();

-- ---------- 6. STATUS HISTORY ----------
create table if not exists public.status_history (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  status text not null check (status in ('reported', 'in_progress', 'resolved')),
  changed_by uuid references public.profiles(id) on delete set null,
  changed_at timestamptz not null default now()
);

create index if not exists status_history_issue_idx on public.status_history(issue_id);

create or replace function public.log_status_change()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.status_history (issue_id, status, changed_by)
    values (new.id, new.status, new.created_by);
  elsif (tg_op = 'UPDATE' and new.status is distinct from old.status) then
    insert into public.status_history (issue_id, status, changed_by)
    values (new.id, new.status, auth.uid());
  end if;
  return null;
end;
$$;

drop trigger if exists issues_status_trigger on public.issues;
create trigger issues_status_trigger
  after insert or update on public.issues
  for each row execute function public.log_status_change();

-- ---------- 7. NOTIFICATIONS ----------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  issue_id uuid references public.issues(id) on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

create or replace function public.notify_officers()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.notifications (user_id, issue_id, message)
  select p.id, new.id, 'New ' || new.category || ' issue: ' || new.title
  from public.profiles p
  where p.department_id = new.department_id and p.role = 'admin';
  return null;
end;
$$;

drop trigger if exists issues_notify_officers on public.issues;
create trigger issues_notify_officers
  after insert on public.issues
  for each row execute function public.notify_officers();

create or replace function public.notify_reporter()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.status is distinct from old.status and new.created_by is not null then
    insert into public.notifications (user_id, issue_id, message)
    values (
      new.created_by,
      new.id,
      'Your issue "' || new.title || '" is now ' || replace(new.status, '_', ' ')
    );
  end if;
  return null;
end;
$$;

drop trigger if exists issues_notify_reporter on public.issues;
create trigger issues_notify_reporter
  after update on public.issues
  for each row execute function public.notify_reporter();

-- ---------- 8. ABUSE REPORTS ----------
create table if not exists public.abuse_reports (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  reported_by uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 240),
  created_at timestamptz not null default now(),
  unique (issue_id, reported_by)
);

create or replace function public.increment_report_count()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.issues
  set report_count = report_count + 1
  where id = new.issue_id;
  return null;
end;
$$;

drop trigger if exists abuse_reports_count_trigger on public.abuse_reports;
create trigger abuse_reports_count_trigger
  after insert on public.abuse_reports
  for each row execute function public.increment_report_count();

-- ---------- 9. ROW LEVEL SECURITY (RLS) ----------
alter table public.cities           enable row level security;
alter table public.departments      enable row level security;
alter table public.category_routing enable row level security;
alter table public.default_routing  enable row level security;
alter table public.profiles         enable row level security;
alter table public.issues           enable row level security;
alter table public.votes            enable row level security;
alter table public.status_history   enable row level security;
alter table public.notifications    enable row level security;
alter table public.abuse_reports    enable row level security;

drop policy if exists "cities_read_all" on public.cities;
create policy "cities_read_all" on public.cities for select using (true);

drop policy if exists "departments_read_all" on public.departments;
create policy "departments_read_all" on public.departments for select using (true);

drop policy if exists "routing_read_all" on public.category_routing;
create policy "routing_read_all" on public.category_routing for select using (true);

drop policy if exists "default_routing_read" on public.default_routing;
create policy "default_routing_read" on public.default_routing for select using (true);

drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "issues_read_all" on public.issues;
create policy "issues_read_all" on public.issues for select using (true);

drop policy if exists "issues_insert_own" on public.issues;
create policy "issues_insert_own" on public.issues
  for insert to authenticated
  with check (created_by = auth.uid());

drop policy if exists "issues_update_admin" on public.issues;
create policy "issues_update_admin" on public.issues
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "votes_read_all" on public.votes;
create policy "votes_read_all" on public.votes for select using (true);

drop policy if exists "votes_insert_own" on public.votes;
create policy "votes_insert_own" on public.votes
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "votes_delete_own" on public.votes;
create policy "votes_delete_own" on public.votes
  for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "history_read_all" on public.status_history;
create policy "history_read_all" on public.status_history for select using (true);

drop policy if exists "notif_read_own" on public.notifications;
create policy "notif_read_own" on public.notifications
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "notif_update_own" on public.notifications;
create policy "notif_update_own" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "abuse_insert_own" on public.abuse_reports;
create policy "abuse_insert_own" on public.abuse_reports
  for insert to authenticated
  with check (reported_by = auth.uid());

drop policy if exists "abuse_read_admin_only" on public.abuse_reports;
create policy "abuse_read_admin_only" on public.abuse_reports
  for select to authenticated
  using (public.is_admin());

-- ---------- 10. STORAGE BUCKET ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'issue-photos', 'issue-photos', true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "photos_read_all" on storage.objects;
create policy "photos_read_all" on storage.objects
  for select using (bucket_id = 'issue-photos');

drop policy if exists "photos_upload_logged_in" on storage.objects;
create policy "photos_upload_logged_in" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'issue-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------- 11. SEED INITIAL CITIES & 10 BENGALURU ISSUES ----------
select public.add_city('Bengaluru', 'Karnataka', 12.9716, 77.5946, 'bengaluru-demo@example.com');
select public.add_city('Mumbai', 'Maharashtra', 19.0760, 72.8777, 'mumbai-demo@example.com');
select public.add_city('Delhi', 'Delhi', 28.6139, 77.2090, 'delhi-demo@example.com');
select public.add_city('Chennai', 'Tamil Nadu', 13.0827, 80.2707, 'chennai-demo@example.com');
select public.add_city('Hyderabad', 'Telangana', 17.3850, 78.4867, 'hyderabad-demo@example.com');
select public.add_city('Pune', 'Maharashtra', 18.5204, 73.8567, 'pune-demo@example.com');
select public.add_city('Kolkata', 'West Bengal', 22.5726, 88.3639, 'kolkata-demo@example.com');

insert into public.issues (title, description, category, latitude, longitude, status, photo_url)
select v.title, v.description, v.category, v.latitude, v.longitude, v.status, '/images/issue-placeholder.svg'
from (values
  ('Huge pothole near Silk Board junction', 'Deep pothole in the left lane, bikes swerving dangerously.', 'pothole', 12.9177, 77.6233, 'reported'),
  ('Waterlogging on Marathahalli bridge', 'Road floods after even light rain, traffic stops.', 'waterlogging', 12.9569, 77.7011, 'in_progress'),
  ('Streetlight not working, Koramangala 5th Block', 'Dark stretch for 2 weeks, unsafe at night.', 'streetlight', 12.9352, 77.6245, 'reported'),
  ('Traffic bottleneck at 100 Feet Road, Indiranagar', 'Signal timing causes long queues every evening.', 'traffic', 12.9784, 77.6408, 'reported'),
  ('Broken road near Hebbal flyover', 'Multiple potholes on the service road.', 'pothole', 13.0358, 77.5970, 'in_progress'),
  ('Streetlights off on Electronic City flyover', 'Entire stretch dark after 7 PM.', 'streetlight', 12.8452, 77.6602, 'resolved'),
  ('Waterlogging at Whitefield Main Road', 'Stagnant water near the bus stop.', 'waterlogging', 12.9698, 77.7500, 'reported'),
  ('Pothole cluster on Jayanagar 4th Block road', 'Road surface is broken over 50 meters.', 'pothole', 12.9250, 77.5938, 'resolved'),
  ('Heavy jam at KR Puram junction', 'No traffic police at peak hours.', 'traffic', 13.0012, 77.6960, 'in_progress'),
  ('Open drain overflowing in HSR Layout', 'Sewage water spilling onto the road.', 'waterlogging', 12.9116, 77.6474, 'reported')
) as v(title, description, category, latitude, longitude, status)
where not exists (select 1 from public.issues limit 1);

-- ---------- 12. REALTIME ----------
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.issues;
exception when duplicate_object then null;
end $$;
