# Supabase 설정 안내 (Step 5, Step 6, Step 7)

관리자가 직접 하는 일이에요. 위에서부터 차례대로 하면 돼요. 15분쯤 걸려요.
키 값, 가입 코드, 비밀번호는 Claude에게 보여 주지 말고, `.env.local`과 Vercel에만 넣어 주세요.
Supabase를 연결하면 앱은 **아이디로 로그인한 회원만** 쓸 수 있어요 (Step 7). 연결 전에는 예전처럼 접속 코드(ACCESS_CODE)로 잠겨요.

## 1. 프로젝트 만들기
1. https://supabase.com 에 들어가 가입하고 로그인해요 (깃허브 계정으로 해도 돼요).
2. **New project**를 눌러요.
   - Name: `nihongo-talk`
   - Database Password: 아무도 모르는 긴 비밀번호 (따로 적어 두세요. 앱에는 넣지 않아요)
   - Region: **Northeast Asia (Seoul)** (한국에서 가장 빨라요)
   - Plan: Free
3. 만들어질 때까지 1~2분 기다려요.

## 2. 로그인 설정 (Step 7)
회원은 아이디·비밀번호로 가입해요. 앱이 아이디를 받을 수 없는 주소(`아이디@nihongo-talk.local`)로 바꿔 Supabase에 넘기기 때문에, 확인 메일을 보내지 않게 해야 해요.
1. 왼쪽 메뉴 **Authentication** → **Sign In / Providers** (주소: `https://supabase.com/dashboard/project/_/auth/providers`)
2. **Allow new users to sign up**(새 사용자 가입)은 **켜 둬요.** (가입 코드는 DB가 확인해요)
3. **Allow anonymous sign-ins**(익명 로그인)는 **꺼요.** (더 쓰지 않아요)
4. 아래 **Email** 항목을 눌러 **Confirm email**(이메일 확인)을 **꺼요.** 그리고 **Save**를 눌러요.
   - 켜져 있으면 가입한 뒤 "가입은 됐지만 로그인하지 못했어요"가 나와요.

## 3. 표 만들기
1. 왼쪽 메뉴 **SQL Editor** → **New query**
2. 이 폴더의 `docs/sql/001_tables.sql` 내용을 전부 복사해 붙여 넣고 **Run**을 눌러요. "Success"가 나오면 돼요.
3. 다시 **New query**를 누르고 `docs/sql/002_seed.sql` 내용을 붙여 넣고 **Run**을 눌러요.
   - 이 파일은 지금 앱의 테마·챕터·카드·상황극을 넣어요. 여러 번 실행해도 괜찮아요.
4. 왼쪽 메뉴 **Table Editor**에서 표 8개(themes, chapters, items, scenarios, progress, words, daily_activity, mate_memories)가 보이는지, 이름 옆에 RLS가 꺼져 있다는 경고(**RLS disabled**)가 없는지 봐요.
   - items 표에 223줄, chapters 표에 16줄이 있으면 맞아요.

## 3-1. 관리자 권한 표 만들기 (Step 6)
1. 다시 **New query**를 누르고 `docs/sql/003_admin.sql` 내용을 붙여 넣고 **Run**을 눌러요. 여러 번 실행해도 괜찮아요.
2. **Table Editor**에 `admins` 표가 생기고 RLS 경고가 없는지 봐요.

## 3-2. 회원 표와 가입 코드 (Step 7)
1. **New query**에 `docs/sql/004_members.sql` 내용을 붙여 넣고 **Run**을 눌러요. 여러 번 실행해도 괜찮아요.
2. **Table Editor**에 `members`, `invite_code` 표가 생기고 RLS 경고가 없는지 봐요.
3. 처음 가입 코드를 정해요. **New query**에 아래 한 줄을 붙여 넣고, `가입-코드`를 모임에 알려 줄 코드(4~40자, 대소문자는 가리지 않아요)로 바꾼 뒤 **Run**을 눌러요.
   ```
   select public.set_invite_code_from_dashboard('가입-코드');
   ```
   - 코드는 바꾼 값(해시)으로만 저장돼서 나중에 다시 볼 수 없어요. 따로 적어 두세요. 다음부터는 관리자 화면에서 바꿔요.
- 이 파일을 실행한 뒤에는 대시보드의 **Add user**로 사용자를 만들 수 없어요 (가입 코드가 없어서 막혀요). 모두 앱의 가입 화면으로 가입해요.
- 화면 이름이 조금 다르면 비슷한 메뉴를 찾아 주세요. Supabase 화면은 가끔 바뀌어요.

## 3-3. 틀린 문장 다시 말하기 표 (2026-12-01)
1. **New query**에 `docs/sql/005_retry.sql` 내용을 붙여 넣고 **Run**을 눌러요. 여러 번 실행해도 괜찮아요.
2. **Table Editor**에 `retry_sentences` 표가 생기고 RLS 경고가 없는지 봐요.
- AI 대화와 발표에서 고친 문장(글자)만 저장해요. 목소리는 저장하지 않아요.

## 3-4. 내 기록 표 (Step 8, 2026-12-01)
1. 3-3(005)을 먼저 실행해요. 그다음 **New query**에 `docs/sql/007_records.sql` 내용을 붙여 넣고 **Run**을 눌러요. 여러 번 실행해도 괜찮아요.
2. **Table Editor**에 `talk_sessions` 표가 생기고 RLS 경고가 없는지 봐요.
- 대화를 마칠 때 숫자(말한 수, 혼자 말한 수, 교정 수)와 AI 총평만 저장해요. 대화 전문과 목소리는 저장하지 않아요.

## 콘텐츠를 앱에서 고쳤을 때 (Claude가 새 챕터·카드를 더했을 때)
- Claude가 `lib/sample-data.ts`에 챕터를 더하면 `docs/sql/002_seed.sql`도 다시 만들어 둬요. **SQL Editor**에서 `002_seed.sql`을 다시 **Run**하면 앱에 나와요 (관리자 화면에서 고친 카드는 그대로 둬요).
- 2026-12-01: "왕초보 첫걸음" 챕터가 이렇게 더해졌어요.
- 2026-12-01: 유월절 이야기의 초대 이어 가기(한국 문화 체험 → 라인 교환 카드 5개, 대화 흐름)는 `docs/sql/006_invite.sql`만 **Run**하면 돼요. 유월절 이야기 상황극을 관리자 화면에서 고친 적이 있으면 이 파일이 상황극을 덮어써요 (카드는 새 5개만 더해요).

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
5. 다 넣었으면 Claude에게 "넣었어"라고 말해 주세요. 개발 서버를 다시 켜고 시험해 볼게요.

## 5. 관리자 계정 만들기 (Step 6, Step 7에서 바뀜)
관리자도 회원처럼 앱의 가입 화면에서 아이디로 가입한 뒤, 관리자 표에 넣어요. 아이디와 비밀번호는 Claude에게 알려 주지 마세요.
1. 앱(개발 서버 `http://localhost:3000/signup` 또는 배포 주소의 `/signup`)에서 가입 코드, 관리자 아이디, 닉네임, 비밀번호로 가입해요.
2. **SQL Editor** → **New query**에 아래 한 줄을 붙여 넣고, `관리자-아이디`를 방금 가입한 아이디로 바꾼 뒤 **Run**을 눌러요.
   ```
   insert into public.admins (user_id) select user_id from public.members where login_id = '관리자-아이디' on conflict do nothing;
   ```
3. **Table Editor** → `admins` 표에 한 줄이 생겼으면 돼요. 앱의 `/admin`을 열면 관리자 화면 아래에 가입 코드와 회원 목록이 보여요.
- 관리자 비밀번호를 잊으면: 앱에서 새 아이디로 가입하고 1~2를 다시 해요. 예전 관리자 계정은 **Authentication** → **Users**에서 지워요.

## 6. 설정 검사 (해 봐도 되고 Claude에게 맡겨도 돼요)
터미널(PowerShell)에서 아래 두 줄을 차례로 실행하면 설정이 맞는지 한 번에 검사해요. 첫 줄의 `지금-가입-코드`는 지금 가입 코드로 바꿔요 (이 창에서만 쓰고 저장하지 않아요). 마지막에 "모두 통과했어요."가 나오면 돼요.
```powershell
$env:CHECK_INVITE_CODE = "지금-가입-코드"
```
```powershell
node scripts/check-supabase.ts
```
- 검사하면서 시험 회원 2명(아이디가 check로 시작)이 생겨요. **Authentication** → **Users**에서 지우면 돼요.

## 알아 둘 것
- **무료 프로젝트는 1주일 동안 아무도 쓰지 않으면 멈춰요.** 멈추면 앱은 샘플 데이터로 계속 열리지만 진도와 단어장이 저장되지 않아요. 대시보드에 들어가 **Restore project**를 누르면 다시 켜져요.
- **가입·로그인은 같은 인터넷(와이파이)에서 5분에 30번까지예요** (Supabase 기본값). 교회에서 10명이 한꺼번에 가입해도 괜찮아요. 막히면 **Authentication** → **Rate Limits**에서 숫자를 올려요.
- **회원이 비밀번호를 잊으면** 관리자 화면(`/admin`) 아래 회원 목록에서 [비밀번호 새로 정하기]로 정해 주고 알려 줘요. 이메일이 없어서 스스로 찾을 수 없어요.
- **가입 코드를 바꾸면** 이전 코드로는 더 가입할 수 없어요. 이미 가입한 사람은 그대로 써요.
- 카드는 **관리자 화면(`/admin`)에서 고치면 저장하자마자 반영돼요.** 대시보드에서 직접 고치면 앱에는 1시간 안에 반영돼요 (빠르게 열리도록 1시간 동안 기억해 둬요).
- 카드를 `lib/sample-data.ts`에서 고쳤다면 `node scripts/make-seed-sql.ts`로 `002_seed.sql`을 다시 만들고 SQL Editor에서 다시 실행해요.
- 휴대폰에서 브라우저 기록(쿠키)을 지우거나 휴대폰을 바꾸면 다시 로그인하면 돼요. 진도·단어장·MATE 기억은 계정에 남아 있어요. 천국의 집·전도 데모 점수는 아직 그 휴대폰에만 저장돼요 (Step 10·11에서 계정으로 옮겨요).
