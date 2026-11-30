-- nihongo-talk 틀린 문장 다시 말하기 (2026-12-01 관리자 결정: 새 표에 저장)
-- 001~004를 실행한 뒤에 Supabase 대시보드 → SQL Editor → New query에 이 파일 전체를 붙여 넣고 Run을 누른다.
-- 여러 번 실행해도 괜찮다.
--
-- AI 대화와 발표 검수에서 고친 문장을 모아 두었다가, 다음 날 HOME "오늘은 이것만"에서 다시 말해 보게 한다.
-- 저장하는 것: 고친 문장(일본어, 뜻, 후리가나·발음 표시), 내가 했던 말(글자), 어디서 고쳤는지.
-- 음성은 저장하지 않는다. 대화 전문도 저장하지 않는다. 내 줄만 읽고 쓴다 (RLS).

create table if not exists public.retry_sentences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  ja text not null check (char_length(ja) between 1 and 300),
  ko text not null default '' check (char_length(ko) <= 300),
  -- 후리가나 조각과 한글 발음 {"ruby":[...],"pron":"..."} (없으면 null)
  display jsonb,
  -- 학습자가 했던 말 (글자). 비교해서 보여 주려고
  said text not null default '' check (char_length(said) <= 300),
  source text not null check (source in ('talk', 'present')),
  from_label text not null default '' check (char_length(from_label) <= 100),
  created_at timestamptz not null default now(),
  -- 맞게 다시 말한 때. null이면 아직 연습할 문장
  done_at timestamptz,
  unique (user_id, ja)
);
create index if not exists retry_sentences_user_idx on public.retry_sentences (user_id, done_at, created_at);

alter table public.retry_sentences enable row level security;
revoke all on table public.retry_sentences from anon, authenticated;
grant select, insert, update, delete on table public.retry_sentences to authenticated;

drop policy if exists "Own retry sentences select" on public.retry_sentences;
create policy "Own retry sentences select" on public.retry_sentences
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Own retry sentences insert" on public.retry_sentences;
create policy "Own retry sentences insert" on public.retry_sentences
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Own retry sentences update" on public.retry_sentences;
create policy "Own retry sentences update" on public.retry_sentences
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Own retry sentences delete" on public.retry_sentences;
create policy "Own retry sentences delete" on public.retry_sentences
  for delete to authenticated using ((select auth.uid()) = user_id);
