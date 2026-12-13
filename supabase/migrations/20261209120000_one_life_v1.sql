-- One Life V1 — schéma initial.
-- Migration additive : aucune suppression de données métier.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Moi',
  priority_domain text not null default 'sante' check (priority_domain in ('sante','travail','argent','relations','esprit','maison')),
  timezone text not null default 'Europe/Paris',
  morning_reminder_time time not null default '08:00',
  evening_reminder_time time not null default '21:00',
  theme text not null default 'systeme' check (theme in ('clair','sombre','systeme')),
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  title text not null check (char_length(title) between 1 and 160),
  domain text not null check (domain in ('sante','travail','argent','relations','esprit','maison')),
  start_date date not null,
  end_date date not null,
  status text not null default 'actif' check (status in ('actif','termine','archive')),
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (user_id, client_id),
  check (end_date >= start_date)
);

create unique index if not exists goals_one_active_per_user
on public.goals (user_id)
where status = 'actif' and archived_at is null;

create table if not exists public.actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  client_id text not null,
  title text not null check (char_length(title) between 1 and 120),
  note text check (note is null or char_length(note) <= 500),
  domain text not null check (domain in ('sante','travail','argent','relations','esprit','maison')),
  scheduled_date date not null,
  duration_minutes integer not null check (duration_minutes in (5,15,30,60)),
  effort text not null check (effort in ('facile','moyen','important')),
  is_primary boolean not null default false,
  status text not null default 'a_faire' check (status in ('a_faire','faite','reportee','archivee')),
  completed_at timestamptz,
  postponed_reason text check (postponed_reason is null or char_length(postponed_reason) <= 120),
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  unique (user_id, client_id)
);

create unique index if not exists actions_one_primary_per_user_day
on public.actions (user_id, scheduled_date)
where is_primary = true and archived_at is null and status <> 'archivee';

create index if not exists actions_user_date_idx on public.actions (user_id, scheduled_date);
create index if not exists actions_user_updated_idx on public.actions (user_id, updated_at);

create table if not exists public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,
  review_date date not null,
  action_done boolean not null default false,
  energy_score integer not null check (energy_score between 1 and 5),
  mood_score integer not null check (mood_score between 1 and 5),
  note text check (note is null or char_length(note) <= 500),
  next_action_client_id text,
  version integer not null default 1 check (version >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, client_id),
  unique (user_id, review_date)
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  is_active boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

create table if not exists public.sync_ops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  op_id text not null,
  entity text not null check (entity in ('profile','goal','action','review')),
  entity_client_id text not null,
  operation text not null check (operation in ('create','update','archive','restore','complete','postpone')),
  result_version integer,
  created_at timestamptz not null default now(),
  unique (user_id, op_id)
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', 'Moi'))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.actions enable row level security;
alter table public.daily_reviews enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.sync_ops enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "goals_select_own" on public.goals for select to authenticated using (user_id = auth.uid());
create policy "goals_insert_own" on public.goals for insert to authenticated with check (user_id = auth.uid());
create policy "goals_update_own" on public.goals for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "actions_select_own" on public.actions for select to authenticated using (user_id = auth.uid());
create policy "actions_insert_own" on public.actions for insert to authenticated with check (user_id = auth.uid());
create policy "actions_update_own" on public.actions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "daily_reviews_select_own" on public.daily_reviews for select to authenticated using (user_id = auth.uid());
create policy "daily_reviews_insert_own" on public.daily_reviews for insert to authenticated with check (user_id = auth.uid());
create policy "daily_reviews_update_own" on public.daily_reviews for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "push_subscriptions_select_own" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy "push_subscriptions_insert_own" on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
create policy "push_subscriptions_update_own" on public.push_subscriptions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "sync_ops_select_own" on public.sync_ops for select to authenticated using (user_id = auth.uid());
create policy "sync_ops_insert_own" on public.sync_ops for insert to authenticated with check (user_id = auth.uid());
