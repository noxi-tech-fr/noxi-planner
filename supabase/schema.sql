-- Noxi Planner : schéma Supabase
-- À coller dans Supabase > SQL Editor > New query, puis "Run".

create table if not exists public.posts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null default '',
  pillar       text not null default 'projets'   check (pillar in ('projets', 'etudes', 'coulisses')),
  format       text not null default 'carrousel' check (format in ('carrousel', 'reel', 'photo')),
  status       text not null default 'idee'      check (status in ('idee', 'en_cours', 'pret', 'publie')),
  scheduled_at timestamptz,               -- null = reste dans la banque d'idées
  idea         text not null default '',  -- l'idée brute, en vrac
  hook         text not null default '',  -- la phrase d'accroche (slide 1 ou 1re seconde du réel)
  caption      text not null default '',
  hashtags     text not null default '',
  slides       jsonb not null default '[]'::jsonb,  -- carrousel : [{ "title": "...", "text": "..." }]
  script       jsonb not null default '[]'::jsonb,  -- réel : [{ "shot": "...", "text": "...", "duration": 3 }]
  notes        text not null default '',
  reminded_prep    boolean not null default false,  -- rappel « prépare ton post » envoyé
  reminded_publish boolean not null default false,  -- rappel « c'est l'heure de publier » envoyé
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists posts_user_scheduled_idx on public.posts (user_id, scheduled_at);

create table if not exists public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  device     text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  user_id          uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  prep_hours_before    int  not null default 24,   -- rappel de préparation : X heures avant
  publish_minutes_before int not null default 30,  -- rappel de publication : X minutes avant
  weekly_goal      int  not null default 2,
  default_hashtags text not null default '#noxitech #developpeuse #devweb #ia #automatisation',
  updated_at       timestamptz not null default now()
);

-- Remet les rappels à zéro si la date change, et met à jour updated_at
create or replace function public.posts_before_update() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if new.scheduled_at is distinct from old.scheduled_at then
    new.reminded_prep := false;
    new.reminded_publish := false;
  end if;
  return new;
end $$;

drop trigger if exists posts_before_update on public.posts;
create trigger posts_before_update before update on public.posts
for each row execute function public.posts_before_update();

-- Sécurité : chaque compte ne voit que ses propres données
alter table public.posts enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.settings enable row level security;

drop policy if exists "posts: own rows" on public.posts;
create policy "posts: own rows" on public.posts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "push: own rows" on public.push_subscriptions;
create policy "push: own rows" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "settings: own rows" on public.settings;
create policy "settings: own rows" on public.settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
