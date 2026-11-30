-- nihongo-talk 표 만들기 (Step 5, 2026-11-29)
-- Supabase 대시보드 → SQL Editor → New query에 이 파일 전체를 붙여 넣고 Run을 누른다.
-- 여러 번 실행해도 괜찮다 (이미 있으면 건너뛴다).
--
-- 권한 원칙 (공식 안내: https://supabase.com/docs/guides/database/postgres/row-level-security)
--   - 모든 표에 RLS를 켠다.
--   - 콘텐츠 표(themes, chapters, items, scenarios): 누구나 읽기만. 관리자 쓰기 규칙은 003_admin.sql (Step 6).
--   - 내 기록 표(progress, words, daily_activity, mate_memories): 로그인한 사람(익명 사용자 포함)이 자기 줄만 읽고 쓴다.
--   - 실명·연락처·음성 녹음은 어디에도 저장하지 않는다. 대화는 전문이 아니라 짧은 요약만 저장한다.

-------------------------------------------------------------------------------
-- 1. 콘텐츠 표
-------------------------------------------------------------------------------

create table if not exists public.themes (
  id text primary key,
  title text not null,
  description text not null default '',
  sort_order int not null default 0
);

create table if not exists public.chapters (
  id text primary key,
  theme_id text not null references public.themes (id) on delete cascade,
  title text not null,
  description text not null default '',
  sort_order int not null default 0,
  -- true면 관리자가 넣은 문장만 쓰고 AI가 교리 문장을 만들지 않는다
  ai_locked boolean not null default false
);
create index if not exists chapters_theme_id_idx on public.chapters (theme_id);

create table if not exists public.items (
  id text primary key,
  chapter_id text not null references public.chapters (id) on delete cascade,
  kind text not null check (kind in ('word', 'sentence')),
  ja text not null,
  reading text not null,
  pron_ko text not null,
  meaning_ko text not null,
  sort_order int not null default 0,
  source text
);
create index if not exists items_chapter_id_idx on public.items (chapter_id);

create table if not exists public.scenarios (
  id text primary key,
  chapter_id text not null unique references public.chapters (id) on delete cascade,
  description_ko text not null,
  learner_role text not null,
  ai_role text not null,
  setting text not null,
  first_speaker text not null check (first_speaker in ('ai', 'user')),
  opening_item_id text references public.items (id) on delete set null,
  -- {"accept": "...", "refuse": "..."} 또는 null
  reactions jsonb,
  goal text not null default '',
  -- ["장면 1", "장면 2", ...]
  steps jsonb not null default '[]'::jsonb
);

alter table public.themes enable row level security;
alter table public.chapters enable row level security;
alter table public.items enable row level security;
alter table public.scenarios enable row level security;

revoke all on table public.themes, public.chapters, public.items, public.scenarios from anon, authenticated;
grant select on table public.themes, public.chapters, public.items, public.scenarios to anon, authenticated;

drop policy if exists "Anyone can read themes" on public.themes;
create policy "Anyone can read themes" on public.themes for select to anon, authenticated using (true);
drop policy if exists "Anyone can read chapters" on public.chapters;
create policy "Anyone can read chapters" on public.chapters for select to anon, authenticated using (true);
drop policy if exists "Anyone can read items" on public.items;
create policy "Anyone can read items" on public.items for select to anon, authenticated using (true);
drop policy if exists "Anyone can read scenarios" on public.scenarios;
create policy "Anyone can read scenarios" on public.scenarios for select to anon, authenticated using (true);

-------------------------------------------------------------------------------
-- 2. 내 기록 표 (사람마다 따로)
-------------------------------------------------------------------------------

-- 챕터 진도: 배우기에서 몇 번째 카드까지 봤는지, 말하기·대화를 마쳤는지
create table if not exists public.progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chapter_id text not null references public.chapters (id) on delete cascade,
  learn_index int not null default 0 check (learn_index >= 0),
  learn_done boolean not null default false,
  speak_done boolean not null default false,
  talk_done boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);

-- 단어장 (★로 담은 말)
create table if not exists public.words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ja text not null check (char_length(ja) between 1 and 200),
  ko text not null default '' check (char_length(ko) <= 200),
  -- 후리가나·한글 발음 (화면이 만든 모양 그대로)
  display jsonb,
  source text not null check (source in ('card', 'correction', 'teacher', 'ai', 'mine')),
  from_label text not null default '' check (char_length(from_label) <= 100),
  status text not null default 'learning' check (status in ('learning', 'known')),
  reviews int not null default 0 check (reviews >= 0),
  added_at timestamptz not null default now()
);
create index if not exists words_user_id_idx on public.words (user_id);

-- 하루 학습 기록 (HOME의 출석·학습량에 쓸 숫자). 날짜는 한국 시간.
create table if not exists public.daily_activity (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  cards_seen int not null default 0 check (cards_seen >= 0),
  speak_passed int not null default 0 check (speak_passed >= 0),
  talk_turns int not null default 0 check (talk_turns >= 0),
  primary key (user_id, day)
);

-- MATE 대화 기억: 캐릭터마다 짧은 요약 하나 (대화 전문은 저장하지 않는다)
create table if not exists public.mate_memories (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mate_id text not null check (char_length(mate_id) between 1 and 40),
  summary text not null check (char_length(summary) between 1 and 1000),
  updated_at timestamptz not null default now(),
  primary key (user_id, mate_id)
);

alter table public.progress enable row level security;
alter table public.words enable row level security;
alter table public.daily_activity enable row level security;
alter table public.mate_memories enable row level security;

revoke all on table public.progress, public.words, public.daily_activity, public.mate_memories from anon, authenticated;
grant select, insert, update, delete on table public.progress, public.words, public.daily_activity, public.mate_memories to authenticated;

-- 표마다 읽기·넣기·고치기·지우기 규칙을 따로 둔다 (공식 안내 권장). 자기 줄(user_id)만.
do $$
declare
  t text;
begin
  foreach t in array array['progress', 'words', 'daily_activity', 'mate_memories'] loop
    execute format('drop policy if exists "Users read own rows" on public.%I', t);
    execute format('create policy "Users read own rows" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format('drop policy if exists "Users insert own rows" on public.%I', t);
    execute format('create policy "Users insert own rows" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format('drop policy if exists "Users update own rows" on public.%I', t);
    execute format('create policy "Users update own rows" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('drop policy if exists "Users delete own rows" on public.%I', t);
    execute format('create policy "Users delete own rows" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end
$$;

-- 하루 기록 숫자 더하기. 부르는 사람의 권한으로 실행해서(security invoker) RLS가 그대로 지킨다.
create or replace function public.bump_activity(p_cards int default 0, p_speak int default 0, p_talk int default 0)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.daily_activity (user_id, day, cards_seen, speak_passed, talk_turns)
  values (
    auth.uid(),
    (now() at time zone 'Asia/Seoul')::date,
    greatest(least(p_cards, 50), 0),
    greatest(least(p_speak, 50), 0),
    greatest(least(p_talk, 50), 0)
  )
  on conflict (user_id, day) do update set
    cards_seen = public.daily_activity.cards_seen + excluded.cards_seen,
    speak_passed = public.daily_activity.speak_passed + excluded.speak_passed,
    talk_turns = public.daily_activity.talk_turns + excluded.talk_turns;
$$;
revoke all on function public.bump_activity(int, int, int) from public, anon;
grant execute on function public.bump_activity(int, int, int) to authenticated;
