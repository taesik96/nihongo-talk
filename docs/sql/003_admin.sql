-- nihongo-talk 관리자 화면 권한 (Step 6, 2026-11-30)
-- 001_tables.sql, 002_seed.sql을 실행한 뒤에 Supabase 대시보드 → SQL Editor → New query에 이 파일 전체를 붙여 넣고 Run을 누른다.
-- 여러 번 실행해도 괜찮다.
--
-- 권한 원칙
--   - 관리자는 admins 표에 있는 사람이다. 이 표에는 대시보드(SQL Editor)에서만 넣을 수 있다 (앱에서는 넣을 수 없다).
--   - 익명 사용자(휴대폰마다 자동으로 만든 사람)는 admins 표에 있어도 관리자가 아니다.
--   - 관리자만 챕터·카드·상황극을 넣고 고치고 지운다. 테마는 그대로 읽기만 한다.
--   - 모든 권한을 가진 비밀 키(secret key)는 쓰지 않는다. 관리자도 RLS 규칙을 지나야 쓸 수 있다.

-------------------------------------------------------------------------------
-- 1. 관리자 표
-------------------------------------------------------------------------------

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;
grant select on table public.admins to authenticated;

-- 자기 줄만 볼 수 있다 (내가 관리자인지 확인용). 넣기·고치기·지우기 규칙은 두지 않는다 = 앱에서는 못 한다.
drop policy if exists "Admins can see themselves" on public.admins;
create policy "Admins can see themselves" on public.admins
  for select to authenticated using ((select auth.uid()) = user_id);

-- 지금 로그인한 사람이 관리자인가. admins 표는 자기 줄만 보이므로, 표 주인 권한(security definer)으로 확인한다.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    and exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-------------------------------------------------------------------------------
-- 2. 콘텐츠 쓰기 규칙 (관리자만)
-------------------------------------------------------------------------------

grant insert, update, delete on table public.chapters, public.items, public.scenarios to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array['chapters', 'items', 'scenarios'] loop
    execute format('drop policy if exists "Admins insert %1$s" on public.%1$I', t);
    execute format('create policy "Admins insert %1$s" on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('drop policy if exists "Admins update %1$s" on public.%1$I', t);
    execute format('create policy "Admins update %1$s" on public.%1$I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('drop policy if exists "Admins delete %1$s" on public.%1$I', t);
    execute format('create policy "Admins delete %1$s" on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end
$$;

-------------------------------------------------------------------------------
-- 3. 챕터 한 번에 저장하기
-------------------------------------------------------------------------------
-- 관리자 화면의 [저장]: 챕터 정보, 카드 목록, 상황극을 한 번에 저장한다. 중간에 실패하면 아무것도 바뀌지 않는다.
-- 부르는 사람의 권한으로 실행해서(security invoker) 위의 RLS 규칙이 그대로 지킨다.
--   p_chapter:  {"id","theme_id","title","description","sort_order","ai_locked"}
--   p_items:    [{"id","kind","ja","reading","pron_ko","meaning_ko","sort_order","source"}, ...]  (목록에 없는 카드는 지운다)
--   p_scenario: {"description_ko","learner_role","ai_role","setting","first_speaker","opening_item_id","reactions","goal","steps"} 또는 null (null이면 상황극을 지운다)
create or replace function public.admin_save_chapter(p_chapter jsonb, p_items jsonb, p_scenario jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id text := p_chapter ->> 'id';
  v_items jsonb := coalesce(p_items, '[]'::jsonb);
begin
  if not public.is_admin() then
    raise exception '관리자만 저장할 수 있어요.' using errcode = '42501';
  end if;
  if v_id is null or v_id !~ '^[a-z0-9-]{1,80}$' then
    raise exception '챕터 id가 올바르지 않아요.';
  end if;
  if jsonb_typeof(v_items) <> 'array' then
    raise exception '카드 목록이 올바르지 않아요.';
  end if;
  -- 다른 챕터의 카드를 이 챕터로 옮기지 않는다
  if exists (
    select 1 from public.items i
    join jsonb_array_elements(v_items) x on i.id = x ->> 'id'
    where i.chapter_id <> v_id
  ) then
    raise exception '다른 챕터에 있는 카드 id예요.';
  end if;

  insert into public.chapters (id, theme_id, title, description, sort_order, ai_locked)
  values (
    v_id,
    p_chapter ->> 'theme_id',
    p_chapter ->> 'title',
    coalesce(p_chapter ->> 'description', ''),
    coalesce((p_chapter ->> 'sort_order')::int, 0),
    coalesce((p_chapter ->> 'ai_locked')::boolean, false)
  )
  on conflict (id) do update set
    theme_id = excluded.theme_id,
    title = excluded.title,
    description = excluded.description,
    sort_order = excluded.sort_order,
    ai_locked = excluded.ai_locked;

  delete from public.items i
  where i.chapter_id = v_id
    and i.id not in (select x ->> 'id' from jsonb_array_elements(v_items) x);

  insert into public.items (id, chapter_id, kind, ja, reading, pron_ko, meaning_ko, sort_order, source)
  select
    x ->> 'id', v_id, x ->> 'kind', x ->> 'ja', x ->> 'reading', x ->> 'pron_ko', x ->> 'meaning_ko',
    coalesce((x ->> 'sort_order')::int, 0), nullif(x ->> 'source', '')
  from jsonb_array_elements(v_items) x
  on conflict (id) do update set
    kind = excluded.kind,
    ja = excluded.ja,
    reading = excluded.reading,
    pron_ko = excluded.pron_ko,
    meaning_ko = excluded.meaning_ko,
    sort_order = excluded.sort_order,
    source = excluded.source;

  if p_scenario is null or jsonb_typeof(p_scenario) = 'null' then
    delete from public.scenarios where chapter_id = v_id;
  else
    insert into public.scenarios (
      id, chapter_id, description_ko, learner_role, ai_role, setting,
      first_speaker, opening_item_id, reactions, goal, steps
    )
    values (
      v_id || '-talk',
      v_id,
      p_scenario ->> 'description_ko',
      p_scenario ->> 'learner_role',
      p_scenario ->> 'ai_role',
      p_scenario ->> 'setting',
      p_scenario ->> 'first_speaker',
      nullif(p_scenario ->> 'opening_item_id', ''),
      case when jsonb_typeof(p_scenario -> 'reactions') = 'object' then p_scenario -> 'reactions' end,
      coalesce(p_scenario ->> 'goal', ''),
      case when jsonb_typeof(p_scenario -> 'steps') = 'array' then p_scenario -> 'steps' else '[]'::jsonb end
    )
    on conflict (chapter_id) do update set
      description_ko = excluded.description_ko,
      learner_role = excluded.learner_role,
      ai_role = excluded.ai_role,
      setting = excluded.setting,
      first_speaker = excluded.first_speaker,
      opening_item_id = excluded.opening_item_id,
      reactions = excluded.reactions,
      goal = excluded.goal,
      steps = excluded.steps;
  end if;
end;
$$;
revoke all on function public.admin_save_chapter(jsonb, jsonb, jsonb) from public, anon;
grant execute on function public.admin_save_chapter(jsonb, jsonb, jsonb) to authenticated;

-------------------------------------------------------------------------------
-- 4. 나를 관리자로 넣기 (이 파일과 따로, 관리자가 직접 한 번 실행)
-------------------------------------------------------------------------------
-- Authentication → Users에서 관리자 계정을 만든 뒤, 아래 한 줄의 이메일을 그 계정 이메일로 바꿔 New query에서 실행한다.
-- insert into public.admins (user_id) select id from auth.users where email = '관리자-이메일' on conflict do nothing;
