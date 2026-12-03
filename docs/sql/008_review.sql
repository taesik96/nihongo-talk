-- nihongo-talk 복습 일정 (2026-12-04 관리자: 배운 말을 잊지 않게 날짜를 정해 다시 보기)
-- 001·005를 실행한 뒤에 Supabase 대시보드 → SQL Editor → New query에 이 파일 전체를 붙여 넣고 Run을 누른다.
-- 여러 번 실행해도 괜찮다.
--
-- 단어장(words)과 틀린 문장(retry_sentences)에 "복습 단계"와 "다음 복습 날"을 붙인다.
-- 맞히면 1일 → 3일 → 7일 → 14일 → 30일 뒤로 미루고, 다섯 번 다 맞히면 끝(단어: 외웠어요, 문장: done_at).
-- 틀리면 단계를 처음으로 돌리고 내일 다시 본다. 계산은 화면(lib/review.ts)이 하고, 여기에는 값만 저장한다 (RLS는 그대로: 내 줄만).

alter table public.words add column if not exists review_stage int not null default 0 check (review_stage between 0 and 10);
alter table public.words add column if not exists due_at timestamptz not null default now();

alter table public.retry_sentences add column if not exists review_stage int not null default 0 check (review_stage between 0 and 10);
-- 새로 고친 문장은 다음 날부터 (이미 있던 문장은 지금 바로)
alter table public.retry_sentences add column if not exists due_at timestamptz not null default now();
alter table public.retry_sentences alter column due_at set default now() + interval '1 day';

create index if not exists words_due_idx on public.words (user_id, due_at);
create index if not exists retry_sentences_due_idx on public.retry_sentences (user_id, done_at, due_at);
