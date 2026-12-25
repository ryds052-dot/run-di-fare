-- Run Di Fare accounts. Paste all of this into Supabase > SQL Editor and click Run.
-- It is safe to run again after a change.
--
-- The game can't read or write any table directly. It can only call the functions marked "grant" below,
-- and each one works only on the signed-in player's own details. The leaderboard shows nicknames and scores.

create schema if not exists private; -- not reachable from the game
revoke all on schema private from public;

create table if not exists private.players (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null,
  place text not null,
  confirmed_16 timestamptz not null, -- when they ticked it
  news_since timestamptz, -- when they agreed to emails from us, or empty
  offers_since timestamptz, -- when they agreed to sponsor offers sent by us, or empty
  policy text not null, -- which privacy policy they agreed to
  created_at timestamptz not null default now()
);
create unique index if not exists one_nickname on private.players (lower(nickname));
create table if not exists private.scores (
  player uuid not null references private.players (id) on delete cascade,
  day date not null,
  score int not null check (score between 0 and 28000 and score % 500 = 0),
  hidden boolean not null default false, -- tick to take a score off the board
  primary key (player, day)
);
create index if not exists scores_by_day on private.scores (day, score desc);
create table if not exists private.stamps (
  player uuid not null references private.players (id) on delete cascade,
  day date not null,
  city text not null check (city in ('', 'Grand Cayman', 'Miami', 'New York', 'Toronto', 'London')),
  primary key (player, day)
);
create table if not exists private.places (name text primary key);
insert into private.places (name) values
  ('Kingston'), ('St Andrew'), ('St Thomas'), ('Portland'), ('St Mary'), ('St Ann'), ('Trelawny'), ('St James'),
  ('Hanover'), ('Westmoreland'), ('St Elizabeth'), ('Manchester'), ('Clarendon'), ('St Catherine'),
  ('USA'), ('UK'), ('Canada'), ('Cayman Islands'), ('Elsewhere in the Caribbean'), ('Somewhere else')
on conflict do nothing;

alter table private.players enable row level security;
alter table private.scores enable row level security;
alter table private.stamps enable row level security;
alter table private.places enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;

-- Words a nickname can't contain. "anywhere" ones are blocked inside a longer name too.
create table if not exists private.bad_names (pattern text primary key, anywhere boolean not null);
alter table private.bad_names enable row level security;
revoke all on private.bad_names from public, anon, authenticated;
insert into private.bad_names (pattern, anywhere) values
  ('f+u+c+k+', true),
  ('f+u+k+', true),
  ('s+h+i+t+', true),
  ('b+i+t+c+h+', true),
  ('c+u+n+t+', true),
  ('p+u+s{2,}y+', true),
  ('p+u+z{2,}y+', true),
  ('n+i+g{2,}e+r+', true),
  ('n+i+g{2,}a+', true),
  ('f+a+g{2,}o+t+', true),
  ('w+h+o+r+e+', true),
  ('p+e+n+i+s+', true),
  ('v+a+g+i+n+a+', true),
  ('d+i+l+d+o+', true),
  ('a+s{2,}h+o+l+e+', true),
  ('m+o+t+h+e+r+f+', true),
  ('h+i+t+l+e+r+', true),
  ('n+a+z+i+', true),
  ('r+a+p+i+s+t+', true),
  ('p+e+d+o+p+h+i+l+e+', true),
  ('p+a+e+d+o+p+h+i+l+e+', true),
  ('p+o+r+n+', true),
  ('c+l+a{2,}t+', true),
  ('c+l+a{2,}r+t+', true),
  ('c+l+a+w+t+', true),
  ('b+u+m+b+o+c+', true),
  ('b+o+m+b+o+c+', true),
  ('b+u+m+b+o+h+o+l+e+', true),
  ('b+u+m+b+o+r+a+s+', true),
  ('b+o+m+b+o+r+a+s+', true),
  ('r+a+s{2,}c+l+a+t+', true),
  ('r+a+s+c+l+a+t+', true),
  ('b+l+o{2,}d+c+l+a+t+', true),
  ('p+u+s{2,}y+c+l+a+t+', true),
  ('r+a+s{2,}h+o+l+e+', true),
  ('r+a+s+h+o+l+e+', true),
  ('b+a+t{2,}y+m+a+n+', true),
  ('b+a+t{2,}y+b+o+y+', true),
  ('b+a+t{2,}y+b+w+o+y+', true),
  ('b+a+t{2,}y+b+w+a+i+', true),
  ('c+h+i+c+h+i+m+a+n+', true),
  ('h+o{2,}d+i+e+h+o+l+e+', true),
  ('s+k+e+t+e+l+', true),
  ('m+u+m+a+h+o+l+e+', true),
  ('m+a+m+a+h+o+l+e+', true),
  ('^r+a{2,}s+$', false),
  ('^r+a+s{2,}$', false),
  ('^b+u+m+b+o+$', false),
  ('^b+o+m+b+o+$', false),
  ('^b+a+t{2,}y+$', false),
  ('^h+o{2,}d+$', false),
  ('^c+o+c+k+$', false),
  ('^d+i+c+k+$', false),
  ('^c+u+m+$', false),
  ('^s+e+x+$', false),
  ('^s+e+x+y+$', false),
  ('^r+a+p+e+$', false),
  ('^f+a+g+$', false),
  ('^s+l+u+t+$', false),
  ('^t+i+t+s+$', false),
  ('^a+s{2,}$', false),
  ('^a+r+s+e+$', false),
  ('^a+n+u+s+$', false),
  ('^k{2,}$', false),
  ('^c+o{2,}n+$', false),
  ('^s+p+i+c+$', false),
  ('^c+h+i+n+k+$', false),
  ('^p+a+k+i+$', false),
  ('^c+o{2,}l+i+e+$', false),
  ('^t+r+a+n{2,}y+$', false),
  ('^s+o+d+o+m+i+t+e+$', false),
  ('^b+u+g{2,}e+r+y+$', false),
  ('^w+a+n+k+$', false),
  ('^t+w+a+t+$', false),
  ('^c+r+a+p+$', false),
  ('^p+i+s{2,}$', false),
  ('^a+d+m+i+n+$', false),
  ('^m+o+d+e+r+a+t+o+r+$', false)
on conflict do nothing;

create or replace function private.today() returns date language sql stable set search_path = '' as
  $$ select (now() at time zone 'America/Jamaica')::date $$;

-- The nickname tidied up, or null if it can't be used.
create or replace function private.clean_name(raw text) returns text language plpgsql stable set search_path = '' as $$
declare
  n text := trim(regexp_replace(replace(coalesce(raw, ''), '’', ''''), '\s+', ' ', 'g'));
  plain text;
  form text;
  joined text;
begin
  if length(n) not between 2 and 16 or n !~ '^[A-Za-z0-9À-ɏ][A-Za-z0-9À-ɏ ''-]*$' or n !~ '[A-Za-zÀ-ɏ]{2}' then return null; end if;
  if length(regexp_replace(n, '[^0-9]', '', 'g')) > 4 then return null; end if; -- no phone numbers
  plain := regexp_replace(lower(normalize(n, NFD)), '[\u0300-\u036f'']', '', 'g');
  foreach form in array array[plain, translate(plain, '0134578', 'oieastb'), replace(plain, '1', 'l')] loop
    joined := regexp_replace(form, '[^a-z]', '', 'g');
    if exists (
      select 1 from private.bad_names b
      where (b.anywhere and joined ~ b.pattern)
        or (not b.anywhere and exists (
          select 1 from unnest(regexp_split_to_array(form, '[^a-z]+') || joined) w where w ~ b.pattern))
    ) then return null; end if;
  end loop;
  return n;
end $$;

-- ---------- what the game can call ----------

create or replace function public.save_profile(
  nickname text, place text, is_16 boolean, news boolean, offers boolean, policy text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  n text := private.clean_name(save_profile.nickname);
begin
  if me is null then return '{"ok": false, "why": "signin"}'; end if;
  if n is null then return '{"ok": false, "why": "name"}'; end if;
  if not exists (select 1 from private.places p where p.name = save_profile.place) then return '{"ok": false, "why": "place"}'; end if;
  if save_profile.is_16 is not true and not exists (select 1 from private.players p where p.id = me) then
    return '{"ok": false, "why": "age"}';
  end if;
  insert into private.players as p (id, nickname, place, confirmed_16, news_since, offers_since, policy)
  values (me, n, save_profile.place, now(), case when news then now() end, case when offers then now() end, left(save_profile.policy, 20))
  on conflict (id) do update set
    nickname = excluded.nickname,
    place = excluded.place,
    -- keep the first date they agreed; clear it when they change their mind
    news_since = case when save_profile.news then coalesce(p.news_since, now()) end,
    offers_since = case when save_profile.offers then coalesce(p.offers_since, now()) end,
    policy = excluded.policy;
  return '{"ok": true}';
exception when unique_violation then return '{"ok": false, "why": "taken"}';
end $$;

-- Saves today's score once, and any new passport stamps. Sends back the whole passport.
create or replace function public.save_play(day date, score int, stamps jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from private.players p where p.id = me) then return '{"ok": false, "why": "signin"}'; end if;
  -- Someone who starts before midnight can finish after it.
  if save_play.score between 0 and 28000 and save_play.score % 500 = 0
    and save_play.day between private.today() - 1 and private.today() then
    insert into private.scores (player, day, score) values (me, save_play.day, save_play.score) on conflict do nothing;
  end if;
  if jsonb_typeof(save_play.stamps) = 'object' and length(save_play.stamps::text) < 60000 then
    insert into private.stamps (player, day, city)
    select me, k::date, v from jsonb_each_text(save_play.stamps) s (k, v)
    where k ~ '^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|1[0-9]|2[0-8])$|^20[0-9]{2}-(0[13-9]|1[0-2])-(29|30)$|^20[0-9]{2}-(0[13578]|1[02])-31$'
      and k between '2026-12-23' and private.today()::text
      and v in ('', 'Grand Cayman', 'Miami', 'New York', 'Toronto', 'London')
    on conflict do nothing;
  end if;
  return jsonb_build_object('ok', true, 'stamps',
    (select coalesce(jsonb_object_agg(s.day, s.city), '{}') from private.stamps s where s.player = me));
end $$;

-- Everything held about the signed-in player. Used to show the account, and for "Download mi data".
create or replace function public.my_data() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', (select u.email from auth.users u where u.id = auth.uid()),
    'profile', (select to_jsonb(p) - 'id' from private.players p where p.id = auth.uid()),
    'scores', (select coalesce(jsonb_object_agg(s.day, s.score), '{}') from private.scores s where s.player = auth.uid()),
    'stamps', (select coalesce(jsonb_object_agg(s.day, s.city), '{}') from private.stamps s where s.player = auth.uid()))
  where auth.uid() is not null $$;

create or replace function public.delete_me() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return '{"ok": false}'; end if;
  delete from auth.users where id = auth.uid(); -- takes the profile, scores and stamps with it
  return '{"ok": true}';
end $$;

-- Anyone can see the board: the top 20 nicknames, plus every score so the game can work out places.
create or replace function public.board(day date) returns jsonb language sql stable security definer set search_path = '' as $$
  with s as (
    select p.nickname, s.score, p.id = auth.uid() as me, row_number() over (order by s.score desc, p.created_at) as n
    from private.scores s join private.players p on p.id = s.player
    where s.day = board.day and s.score > 0 and not s.hidden
  )
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object('n', nickname, 's', score, 'me', coalesce(me, false)) order by n) from s where n <= 20), '[]'),
    'scores', coalesce((select jsonb_agg(score order by n) from s where n <= 3000), '[]'),
    'mine', (select score from s where me)) $$;

revoke all on function public.save_profile(text, text, boolean, boolean, boolean, text), public.save_play(date, int, jsonb),
  public.my_data(), public.delete_me(), public.board(date) from public, anon, authenticated;
grant execute on function public.save_profile(text, text, boolean, boolean, boolean, text), public.save_play(date, int, jsonb),
  public.my_data(), public.delete_me() to authenticated;
grant execute on function public.board(date) to anon, authenticated;

-- ---------- for you, in the Supabase dashboard ----------

-- Totals you can show a sponsor. Places with fewer than 10 players are grouped, so nobody can be picked out.
create or replace view private.sponsor_totals as
  with c as (select place, count(*) as n from private.players group by place)
  select case when n >= 10 then place else 'Places with fewer than 10' end as place, sum(n)::int as players
  from c group by 1 order by 2 desc;
create or replace view private.players_by_day as
  select day, count(*)::int as signed_in_players from private.scores group by day order by day desc;
-- Only people who agreed. Email them yourself: don't give this list to a sponsor.
create or replace view private.news_list as
  select u.email, p.nickname, p.news_since from private.players p join auth.users u on u.id = p.id where p.news_since is not null;
create or replace view private.offers_list as
  select u.email, p.nickname, p.offers_since from private.players p join auth.users u on u.id = p.id where p.offers_since is not null;
revoke all on private.sponsor_totals, private.players_by_day, private.news_list, private.offers_list from public, anon, authenticated;
