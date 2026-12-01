-- nihongo-talk Step 8 마무리와 내 기록 (2026-12-01)
-- 001~005를 실행한 뒤에 Supabase 대시보드 → SQL Editor → New query에 이 파일 전체를 붙여 넣고 Run을 누른다.
-- 여러 번 실행해도 괜찮다.
--
-- 1) talk_sessions: AI 대화를 마칠 때 한 줄. 몇 마디 말했는지, 힌트 없이 혼자 말한 수, 교정 받은 수, 대화 목표,
--    AI 총평(3문장)과 다음에 해 볼 것. 대화 전문과 음성은 저장하지 않는다 (관리자 결정). 내 줄만 읽고 쓴다 (RLS).
-- 2) daily_activity에 말하기 일치율 합계·횟수: 날마다 말하기(따라 말하기) 판정 점수를 더해 "일치율이 늘었는지" 본다.
-- 교정 문장은 005_retry.sql의 retry_sentences를 그대로 쓴다 (따로 mistakes 표를 만들지 않는다).

create table if not exists public.talk_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- 챕터 id 또는 MATE id (MATE는 chapters 표에 없어서 참조하지 않는다)
  chapter_id text not null check (char_length(chapter_id) between 1 and 60),
  title text not null default '' check (char_length(title) <= 60),
  -- 상대에게 보낸 내 말 수
  said int not null default 0 check (said between 0 and 200),
  -- 그중 힌트·한국어 옮기기 없이 혼자 일본어로 말한 수
  unaided int not null default 0 check (unaided between 0 and 200),
  -- 교정을 받은 말 수
  corrected int not null default 0 check (corrected between 0 and 200),
  goal_reached boolean not null default false,
  -- AI 총평 (문장 배열, 3개까지)
  summary jsonb not null default '[]'::jsonb check (jsonb_typeof(summary) = 'array' and jsonb_array_length(summary) <= 5),
  tip text not null default '' check (char_length(tip) <= 300),
  created_at timestamptz not null default now(),
  check (unaided <= said)
);
create index if not exists talk_sessions_user_idx on public.talk_sessions (user_id, created_at desc);

alter table public.talk_sessions enable row level security;
revoke all on table public.talk_sessions from anon, authenticated;
grant select, insert, delete on table public.talk_sessions to authenticated;

drop policy if exists "Own talk sessions select" on public.talk_sessions;
create policy "Own talk sessions select" on public.talk_sessions
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Own talk sessions insert" on public.talk_sessions;
create policy "Own talk sessions insert" on public.talk_sessions
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Own talk sessions delete" on public.talk_sessions;
create policy "Own talk sessions delete" on public.talk_sessions
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 말하기 일치율 (0~100점의 합과 횟수)
alter table public.daily_activity add column if not exists speak_score_sum int not null default 0;
alter table public.daily_activity add column if not exists speak_score_count int not null default 0;

create or replace function public.bump_speak_score(p_sum int default 0, p_count int default 0)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.daily_activity (user_id, day, speak_score_sum, speak_score_count)
  values (
    auth.uid(),
    (now() at time zone 'Asia/Seoul')::date,
    greatest(least(p_sum, 100 * least(p_count, 50)), 0),
    greatest(least(p_count, 50), 0)
  )
  on conflict (user_id, day) do update set
    speak_score_sum = public.daily_activity.speak_score_sum + excluded.speak_score_sum,
    speak_score_count = public.daily_activity.speak_score_count + excluded.speak_score_count;
$$;
revoke all on function public.bump_speak_score(int, int) from public, anon;
grant execute on function public.bump_speak_score(int, int) to authenticated;
