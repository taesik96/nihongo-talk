# Supabase 설정 안내 (Step 5)

관리자가 직접 하는 일이에요. 위에서부터 차례대로 하면 돼요. 10분쯤 걸려요.
키 값은 Claude에게 보여 주지 말고, `.env.local`과 Vercel에만 넣어 주세요.

## 1. 프로젝트 만들기
1. https://supabase.com 에 들어가 가입하고 로그인해요 (깃허브 계정으로 해도 돼요).
2. **New project**를 눌러요.
   - Name: `nihongo-talk`
   - Database Password: 아무도 모르는 긴 비밀번호 (따로 적어 두세요. 앱에는 넣지 않아요)
   - Region: **Northeast Asia (Seoul)** (한국에서 가장 빨라요)
   - Plan: Free
3. 만들어질 때까지 1~2분 기다려요.

## 2. 익명 로그인 켜기
가입 기능(Step 7)이 생기기 전에는 휴대폰마다 이름 없는 사용자를 자동으로 만들어요. 이 기능을 켜야 해요.
1. 왼쪽 메뉴 **Authentication** → **Sign In / Providers** (주소: `https://supabase.com/dashboard/project/_/auth/providers`)
2. **Allow anonymous sign-ins**(익명 로그인)를 켜고 **Save changes**를 눌러요.

## 3. 표 만들기
1. 왼쪽 메뉴 **SQL Editor** → **New query**
2. 이 폴더의 `docs/sql/001_tables.sql` 내용을 전부 복사해 붙여 넣고 **Run**을 눌러요. "Success"가 나오면 돼요.
3. 다시 **New query**를 누르고 `docs/sql/002_seed.sql` 내용을 붙여 넣고 **Run**을 눌러요.
   - 이 파일은 지금 앱의 테마·챕터·카드·상황극을 넣어요. 여러 번 실행해도 괜찮아요.
4. 왼쪽 메뉴 **Table Editor**에서 표 8개(themes, chapters, items, scenarios, progress, words, daily_activity, mate_memories)가 보이는지, 이름 옆에 RLS가 꺼져 있다는 경고(**RLS disabled**)가 없는지 봐요.
   - items 표에 218줄, chapters 표에 16줄이 있으면 맞아요.

## 3-1. 관리자 권한 표 만들기 (Step 6)
1. 다시 **New query**를 누르고 `docs/sql/003_admin.sql` 내용을 붙여 넣고 **Run**을 눌러요. 여러 번 실행해도 괜찮아요.
2. **Table Editor**에 `admins` 표가 생기고 RLS 경고가 없는지 봐요.

## 3-2. 관리자 계정 만들기 (Step 6)
관리자 화면(`/admin`)에 들어갈 계정이에요. 진짜 이메일이 아니어도 돼요 (예: `admin@nihongo-talk.app`). 이메일과 비밀번호는 Claude에게 알려 주지 마세요.
1. 왼쪽 메뉴 **Authentication** → **Users** → 오른쪽 위 **Add user** → **Create new user**
2. 이메일과 비밀번호를 넣고, **Auto Confirm User**(자동 확인)를 켠 채로 **Create user**를 눌러요. (켜야 확인 메일 없이 바로 써요)
3. **SQL Editor** → **New query**에 아래 한 줄을 붙여 넣고, `관리자-이메일`을 방금 넣은 이메일로 바꾼 뒤 **Run**을 눌러요.
   ```
   insert into public.admins (user_id) select id from auth.users where email = '관리자-이메일' on conflict do nothing;
   ```
4. **Table Editor** → `admins` 표에 한 줄이 생겼으면 돼요.
- 비밀번호를 잊으면: Users에서 그 계정을 지우고 1~3을 다시 해요 (진짜 이메일이 아니면 비밀번호 찾기 메일이 오지 않아요).
- 화면 이름이 조금 다르면 비슷한 메뉴를 찾아 주세요. Supabase 화면은 가끔 바뀌어요.

## 4. 값 두 개를 앱에 넣기
1. 왼쪽 아래 **Project Settings** → **API Keys**
2. 두 값을 복사해요.
   - **Project URL** (`https://…supabase.co` 모양. Data API 메뉴에 있을 수도 있어요)
   - **Publishable key** (`sb_publishable_…` 모양)
   - 아래쪽 **Secret key**(`sb_secret_…`)는 복사하지 않아요. 모든 권한을 가진 열쇠라 이 앱에는 넣지 않아요.
3. 컴퓨터의 `.env.local` 파일 맨 아래에 이렇게 적어요 (`=` 뒤에 값을 붙여 넣기):
   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
   ```
4. Vercel → 이 프로젝트 → **Settings** → **Environment Variables**에도 같은 이름과 값으로 두 개를 넣어요 (Production, Preview 둘 다). 넣은 뒤에는 다시 배포해야 반영돼요.
5. (해 봐도 되고 Claude에게 맡겨도 돼요) 터미널에서 아래 명령을 실행하면 설정이 맞는지 한 번에 검사해요. 마지막에 "모두 통과했어요."가 나오면 돼요.
   ```
   node scripts/check-supabase.ts
   ```
6. 다 넣었으면 Claude에게 "넣었어"라고 말해 주세요. 개발 서버를 다시 켜고 시험해 볼게요.

## 알아 둘 것
- **무료 프로젝트는 1주일 동안 아무도 쓰지 않으면 멈춰요.** 멈추면 앱은 샘플 데이터로 계속 열리지만 진도와 단어장이 저장되지 않아요. 대시보드에 들어가 **Restore project**를 누르면 다시 켜져요.
- **익명 로그인은 같은 인터넷(와이파이)에서 1시간에 30명까지예요** (Supabase 기본값). 교회에서 여러 명이 같은 와이파이로 한꺼번에 처음 들어오면 막힐 수 있어요. 그럴 때는 **Authentication** → **Rate Limits**에서 숫자를 올려요.
- 카드는 **관리자 화면(`/admin`)에서 고치면 저장하자마자 반영돼요.** 대시보드에서 직접 고치면 앱에는 1시간 안에 반영돼요 (빠르게 열리도록 1시간 동안 기억해 둬요).
- 카드를 `lib/sample-data.ts`에서 고쳤다면 `node scripts/make-seed-sql.ts`로 `002_seed.sql`을 다시 만들고 SQL Editor에서 다시 실행해요.
- 휴대폰에서 브라우저 기록(쿠키)을 지우면 이름 없는 사용자도 새로 만들어져서 진도가 처음부터 시작돼요. 가입 기능(Step 7)이 생기면 해결돼요.
