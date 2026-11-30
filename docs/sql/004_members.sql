-- nihongo-talk 아이디·비밀번호 가입 (Step 7, 2026-12-01 관리자 결정)
-- 001·002·003을 실행한 뒤에 Supabase 대시보드 → SQL Editor → New query에 이 파일 전체를 붙여 넣고 Run을 누른다.
-- 여러 번 실행해도 괜찮다.
--
-- 가입 방식
--   - 회원은 아이디·닉네임·비밀번호로 가입한다. 실명·이메일·전화번호는 받지 않는다.
--   - Supabase 로그인은 이메일이 있어야 해서, 앱이 아이디를 "아이디@nihongo-talk.local"로 바꿔 넘긴다.
--     실제로 받을 수 없는 주소다 (대시보드에서 Confirm email을 꺼서 메일을 보내지 않는다).
--     도메인은 lib/login-id.ts의 LOGIN_EMAIL_DOMAIN과 같아야 한다.
--   - 가입 코드가 맞아야 계정이 만들어진다. auth.users에 줄이 들어가기 전에 DB가 확인한다 (트리거).
--     그래서 앱을 거치지 않고 가입을 시도해도 코드 없이는 계정이 생기지 않는다.
--   - 익명 사용자는 더 쓰지 않는다 (대시보드의 Allow anonymous sign-ins도 끈다).
--   - 비밀 키(secret key)는 쓰지 않는다. 관리자 일도 RLS와 is_admin()을 지난다.
--
-- 처음 한 번 (이 파일을 실행한 뒤, SQL Editor에서): 가입 코드 정하기
--   select public.set_invite_code_from_dashboard('여기에-가입-코드');
-- 그다음 관리자도 앱의 가입 화면(/signup)에서 가입하고, docs/SUPABASE-SETUP.md 3-2대로 admins 표에 넣는다.
-- 이 파일을 실행한 뒤에는 대시보드의 "Add user"로 사용자를 만들 수 없다 (가입 코드가 없어서 막힌다).

-------------------------------------------------------------------------------
-- 1. 회원 표: 아이디와 닉네임만
-------------------------------------------------------------------------------

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  login_id text not null unique check (login_id ~ '^[a-z0-9]{4,20}$'),
  nickname text not null check (char_length(nickname) between 1 and 12),
  joined_at timestamptz not null default now()
);

alter table public.members enable row level security;
revoke all on table public.members from anon, authenticated;
grant select on table public.members to authenticated;

-- 내 줄은 내가 보고, 관리자는 모든 회원을 본다. 넣기는 가입 트리거만 한다 (앱에서 직접 넣기·고치기·지우기 없음).
drop policy if exists "Members see themselves" on public.members;
create policy "Members see themselves" on public.members
  for select to authenticated using ((select auth.uid()) = user_id or (select public.is_admin()));

-------------------------------------------------------------------------------
-- 2. 가입 코드 (한 개). 코드 자체가 아니라 바꾼 값(sha256)만 둔다. 아무도 직접 읽을 수 없다.
-------------------------------------------------------------------------------

create table if not exists public.invite_code (
  id smallint primary key default 1 check (id = 1),
  code_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.invite_code enable row level security;
revoke all on table public.invite_code from anon, authenticated;

-- 앞뒤 빈칸을 빼고 대소문자를 가리지 않는다 (휴대폰 자판에서 첫 글자가 대문자가 되어도 맞게).
create or replace function public.hash_invite_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(lower(btrim(coalesce(p_code, ''))), 'UTF8')), 'hex');
$$;
revoke all on function public.hash_invite_code(text) from public, anon, authenticated;

create or replace function public.store_invite_code(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if char_length(btrim(coalesce(p_code, ''))) not between 4 and 40 then
    raise exception '가입 코드는 4~40자로 정해 주세요.' using errcode = '22023';
  end if;
  insert into public.invite_code (id, code_hash, updated_at)
  values (1, public.hash_invite_code(p_code), now())
  on conflict (id) do update set code_hash = excluded.code_hash, updated_at = now();
end;
$$;
revoke all on function public.store_invite_code(text) from public, anon, authenticated;

-- SQL Editor에서 처음 정할 때 (앱에서는 부를 수 없다)
create or replace function public.set_invite_code_from_dashboard(p_code text)
returns void
language sql
security definer
set search_path = ''
as $$
  select public.store_invite_code(p_code);
$$;
revoke all on function public.set_invite_code_from_dashboard(text) from public, anon, authenticated;

-- 관리자 화면에서 바꿀 때
create or replace function public.admin_set_invite_code(p_code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 할 수 있어요.' using errcode = '42501';
  end if;
  perform public.store_invite_code(p_code);
end;
$$;
revoke all on function public.admin_set_invite_code(text) from public, anon;
grant execute on function public.admin_set_invite_code(text) to authenticated;

-- 관리자 화면: 가입 코드를 언제 정했는지 (정하지 않았으면 null). 코드 자체는 돌려주지 않는다.
create or replace function public.admin_invite_code_updated_at()
returns timestamptz
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 할 수 있어요.' using errcode = '42501';
  end if;
  return (select updated_at from public.invite_code where id = 1);
end;
$$;
revoke all on function public.admin_invite_code_updated_at() from public, anon;
grant execute on function public.admin_invite_code_updated_at() to authenticated;

-------------------------------------------------------------------------------
-- 3. 가입할 때 확인하는 트리거 (auth.users)
-------------------------------------------------------------------------------
-- 앱의 가입 화면은 signUp(email, password, { data: { invite_code, nickname } })로 보낸다.
-- 들어가기 전: 가입 코드·아이디·닉네임을 확인하고, 가입 코드는 지워서 저장하지 않는다.
-- 들어간 뒤: 회원 표에 아이디·닉네임을 넣는다.
-- 확인에 실패하면 계정이 만들어지지 않는다 (앱에는 "Database error saving new user"로 온다).

create or replace function public.nt_check_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(coalesce(new.email, ''));
  v_login text := split_part(v_email, '@', 1);
  v_nickname text := btrim(coalesce(new.raw_user_meta_data ->> 'nickname', ''));
begin
  if coalesce(new.is_anonymous, false) then
    raise exception 'anonymous sign-ins are not used' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.invite_code
    where id = 1 and code_hash = public.hash_invite_code(new.raw_user_meta_data ->> 'invite_code')
  ) then
    raise exception 'invite code mismatch' using errcode = '42501';
  end if;
  if v_email <> (v_login || '@nihongo-talk.local') or v_login !~ '^[a-z0-9]{4,20}$' then
    raise exception 'login id format' using errcode = '22023';
  end if;
  if char_length(v_nickname) not between 1 and 12 then
    raise exception 'nickname length' using errcode = '22023';
  end if;
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb) - 'invite_code';
  return new;
end;
$$;
revoke all on function public.nt_check_new_user() from public, anon, authenticated;

create or replace function public.nt_add_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.members (user_id, login_id, nickname)
  values (
    new.id,
    split_part(lower(new.email), '@', 1),
    btrim(new.raw_user_meta_data ->> 'nickname')
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.nt_add_member() from public, anon, authenticated;

drop trigger if exists nt_check_new_user on auth.users;
create trigger nt_check_new_user
  before insert on auth.users
  for each row execute function public.nt_check_new_user();

drop trigger if exists nt_add_member on auth.users;
create trigger nt_add_member
  after insert on auth.users
  for each row execute function public.nt_add_member();

-------------------------------------------------------------------------------
-- 4. 비밀번호를 잊은 회원: 관리자가 새 비밀번호를 정해 준다
-------------------------------------------------------------------------------
-- 이메일이 없어서 스스로 찾을 수 없다. 그 회원의 다른 기기 로그인은 끝난다 (새 비밀번호로 다시 로그인).
-- Supabase 로그인이 쓰는 bcrypt(pgcrypto의 crypt, gen_salt('bf'))로 저장한다.

create or replace function public.admin_set_member_password(p_user uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception '관리자만 할 수 있어요.' using errcode = '42501';
  end if;
  if char_length(coalesce(p_password, '')) not between 6 and 72 then
    raise exception '비밀번호는 6~72자로 정해 주세요.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.members where user_id = p_user) then
    raise exception '회원이 아니에요.' using errcode = '22023';
  end if;
  update auth.users
    set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
        updated_at = now()
    where id = p_user;
  delete from auth.sessions where user_id = p_user;
end;
$$;
revoke all on function public.admin_set_member_password(uuid, text) from public, anon;
grant execute on function public.admin_set_member_password(uuid, text) to authenticated;
