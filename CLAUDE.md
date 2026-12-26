# nihongo-talk

한국인 일본어 입문자용 회화 앱. Claude는 작업을 시작할 때 이 파일을 먼저 읽는다.
이 문서에서 "나"는 사용자이자 관리자를 말한다.

## 나에 대해
- 나는 전문 개발자가 아니다. 설명은 한국어로 쉽게, 명령어는 그대로 복사할 수 있게 적는다.
- 큰 결정(라이브러리 선택, 구조 변경)은 이유를 한 줄로 말하고 내 확인을 받는다.

## 문서 위치
아래 문서는 필요할 때 직접 열어서 읽는다.
- 세부 계획(Step 0~11)과 진행 상황: docs/PLAN.md
- 튜터 프롬프트: docs/prompts/tutor.md
- Next.js 사용법: node_modules/next/dist/docs/ (설치된 버전의 공식 문서, AGENTS.md 참고)

## 앱 요약
- 한국인 일본어 입문자용 회화 앱. 주 사용자는 40대 여성과 입문자, 관리자는 나.
- 테마 3개: 생활 일본어, 비즈니스 일본어, 선교 일본어. 테마 아래 챕터, 챕터 아래 레슨.
- 선교 챕터(상황극 1개 = 챕터 1개, 2026-11-22 관리자가 정함. 2026-12-05 전도 순서로 다시 놓음): "전도 순서대로" ① 첫 만남과 발표 부탁 ② 5분 스피치 1편 기본(바인더, 잠금) ③ 유월절 이야기(초대, 잠금)·교회 가는 길·연락처 교환과 약속·다시 연락해 약속 잡기(잠금)·약속 확인하고 교회로 안내 ④ 유월절 함께 지키기와 침례 권면(잠금). "더 배우기": 카페에서, 예배와 기도 설명(잠금), 5분 스피치 1편·2편·3편·마무리 멘트(모두 잠금, 상황극 없이 배우기·말하기만), 비워 둔 우리 교회 성경진리(잠금).
- 앱 구조 (2026-11-29 관리자 기획, 맥스AI 본뜸): 아래 탭 HOME·PT·전도·MATE·MY (2026-11-30 데모부터, 단어장은 MY 안). HOME은 Step 10부터 내 천국 공간(집·펫)이 되고, 그림 속 건물을 눌러도 PT·MATE·전도로 간다. PT는 테마·챕터 레슨, MATE는 캐릭터 3명과 자유 대화(Step 4.5). '천국의 집'(Step 10): 레벨(줄지 않음)로 집이 초가집 → … → 행성으로 자라고, 포인트로 꾸미고 펫을 키운다. 각자 자기 마을·도시를 가꾸고, 쉬어도 불이익이 없다. 아이템·펫 초안은 docs/heaven-items.md. '전도 여행 게임'(Step 11): 캐릭터를 움직여 일본 사람에게 말을 걸고 상황극들을 이어 교회로 인도하면 포인트. 거절당해도 용기 포인트, 인도한 사람은 내 천국 마을 주민이 되고, 배경은 일본 거리. 튜터는 아바타 없음, 게임 안에서만 캐릭터 그림. 그림은 Gemini·OpenAI 이미지 둘 다로 만들어 더 나은 쪽을 쓰고, 그림체는 귀엽게(둥근 파스텔 2D 또는 수채화 동화풍 시안 중 관리자가 고름). 연속 학습일은 교회 모임(그룹) 단위로 본다(Step 7 뒤). 자세한 순서는 docs/PLAN.md '맥스AI 구조 로드맵'.
- 레슨 흐름: ① 배우기(문장과 단어 카드) ② 말하기(받아쓰기 일치로 발음 확인) ③ AI 대화(자막, 해석 보기, 힌트, 교정) ④ 마무리(오늘의 교정, 다시 말해 볼 문장).
- 힌트: 상대 말에 이어서 할 수 있는 답 예시 2개 (예/아니오 질문이면 긍정 1개, 거절 1개). AI 답변과 함께 미리 받아 두고, 고르면 들려준 뒤 따라 말하게 한다. 화면에서는 접어 두고 [힌트 보기]로 연다 (2026-11-30).
- 콘텐츠: AI가 초안을 만들고 관리자가 고친다. ai_locked(잠금) 챕터에서 AI는 교리 내용을 챕터 문장으로만 말하고 새로 만들지 않는다. 인사와 짧은 대답은 써도 된다.
- 후리가나 원칙 (2026-11-23 관리자): 앱의 모든 한자에 후리가나를 단다. 일본어 아래에는 한글 발음과 뜻을 보여 준다. 히라가나 읽기 줄은 따로 두지 않는다.
- 화면 원칙: 모바일 우선, 본문 18px 이상, 버튼 높이 48px 이상, 한 화면에 주요 버튼 하나, 안내 문구는 한국어, 아바타 없음.
- 디자인 (2026-11-29 관리자 결정, Step 4.5에서 적용): 부드러운 둥근 카드, 색 "천국의 하늘 + 금빛"(주색 #0369A1, 보조 #0EA5E9, 금빛 #F59E0B, 배경 #F0F9FF, 글자 #0C4A6E), 글꼴 Pretendard + Noto Sans JP. 자세한 것은 docs/PLAN.md Step 4.5.
- 스택: Next.js + Vercel, Supabase(Step 5부터), Claude API(대화 claude-haiku-5-5, 콘텐츠 초안 claude-sonnet-5-5), 브라우저 Web Speech API(인식 ja-JP, 읽어주기 speechSynthesis).
- 테이블 (Step 5에서 만든 것): themes, chapters, items, scenarios, progress, words, daily_activity, mate_memories. Step 6에서 admins. Step 7에서 members(아이디·닉네임), invite_code. 사용자는 Supabase auth.users(아이디로 가입한 회원). sessions·messages·mistakes는 필요할 때(Step 8) 만든다.

## 작업 규칙
- 한 번에 Step 하나만. 다음 Step 기능을 미리 만들지 않는다.
- Step을 시작하면 계획부터 보여주고, 내가 OK하면 구현한다.
- Step이 끝나면 완료 조건을 하나씩 직접 확인한 결과를 보고한다.
- API 키와 비밀값은 서버 코드와 .env.local에만 둔다. 브라우저 코드와 git에는 넣지 않는다.
- Claude 호출은 서버(API 라우트)에서만 한다.
- 실명, 연락처, 음성 녹음은 저장하지 않는다.
- 모델 ID, 요금, 라이브러리 사용법처럼 바뀌는 정보는 공식 문서로 확인하고 쓴다.
- 보고 마지막에는 항상 바뀐 파일 목록과 내가 화면에서 확인할 방법을 적는다.

## Claude 모델 ID와 요금
2026-11-19에 공식 문서에서 확인했다. 요금은 100만 토큰(MTok)당 미국 달러다.
바뀔 수 있으니 코드에 쓰기 전에 다시 확인한다.

| 용도 | 모델 ID | 입력 (MTok당) | 출력 (MTok당) |
|---|---|---|---|
| AI 대화 | `claude-haiku-5-5` | $0.10 | $0.50 |
| 콘텐츠 초안 | `claude-sonnet-5-5` | $2 | $10 |

- claude-haiku-5-5는 프롬프트가 10만 토큰을 넘는 요청이면 입력 $0.50, 출력 $2.50으로 오른다. 프롬프트 길이에는 캐시 읽기와 캐시 쓰기 토큰도 들어간다.
- 프롬프트 캐시 읽기: claude-haiku-5-5 $0.01, claude-sonnet-5-5 $0.10.
- 프롬프트 캐시 쓰기(5분 / 1시간): claude-haiku-5-5 $0.125 / $0.20, claude-sonnet-5-5 $2.50 / $4.
- Batch API는 입력과 출력 모두 50% 할인.
- 두 ID는 날짜가 붙지 않은 고정(스냅샷) ID이고, 별칭도 같은 이름이다. 날짜를 붙여 쓰지 않는다.
- 출처: https://platform.claude.com/docs/en/about-claude/models/overview , https://platform.claude.com/docs/en/about-claude/pricing

## 환경변수
- .env.local.example에는 이름만 적는다: ANTHROPIC_API_KEY, ACCESS_CODE, OPENAI_API_KEY(음성 인식, 2026-11-29 추가. 비우면 브라우저 음성 인식), NEXT_PUBLIC_SUPABASE_URL·NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY(Step 5, 브라우저에 보여도 되는 값. 비밀 키는 쓰지 않는다).
- 실제 값은 .env.local에만 둔다. 값은 내가 직접 넣는다.
- .gitignore의 `.env*` 규칙 때문에 .env.local은 git에 올라가지 않는다. 예시 파일만 `!.env.local.example` 규칙으로 올린다.

## 자주 쓰는 명령어
- `npm run dev`: 개발 서버 실행 (http://localhost:3000, 튜터 시험은 /lab)
- `npm run build`: 배포 전에 빌드가 되는지 확인
- `npm run start`: 빌드 결과를 실제 서비스 모드로 실행 (Supabase 연결 전 접속 코드 잠금 시험용)
- `npm run lint`: 코드 검사

## 기술 메모
- Next.js 16.4.6 (App Router, Turbopack), React 19.3, TypeScript, Tailwind CSS 4.3, ESLint 9, @anthropic-ai/sdk 1.10(공식 SDK), zod 4(형식 검사).
- 튜터 호출은 lib/tutor.ts(서버 전용)에서만 한다. tutor.md의 "=== 시작 ===" ~ "=== 끝 ===" 사이를 시스템 프롬프트로 쓰고 [테스트] 부분은 보내지 않는다. 입력 변수는 태그로 묶어 사용자 메시지로 보낸다 (goal·steps·examples는 있는 챕터만). 개발 모드에서는 요청마다 tutor.md를 다시 읽는다.
- 튜터 답 형식은 structured outputs(output_config.format + zodOutputFormat)로 보장한다. 거절(refusal)을 먼저 확인하고, 형식이 깨지면(길이 초과 등) 한 번만 다시 요청한다. effort는 medium이다(2026-11-19 /lab에서 low와 비교: 규칙을 더 잘 지키고, 응답은 평균 약 4.7초).
- Anthropic 클라이언트는 공식 주소(baseURL)와 authToken: null을 고정한다. Claude 데스크톱 앱 안에서 켠 개발 서버에는 앱의 ANTHROPIC_* 환경변수가 섞여, 키가 맞아도 401이 났었다.
- 앱 잠금 (Step 7, 2026-12-01): Supabase 값이 있으면 아이디로 로그인한 회원만 (개발 서버도). 없으면 아래 접속 코드 잠금. 자세한 것은 "가입과 로그인 (Step 7) 메모".
- 접속 코드 잠금 (Supabase 연결 전): proxy.ts + lib/access.ts. NODE_ENV=production(배포, npm run start)에서만 잠근다. 쿠키 nt_access에는 코드 자체가 아니라 코드로 만든 HMAC 확인값을 180일 저장한다. ACCESS_CODE가 비면 전부 막는다. API 라우트 안에서도 다시 확인한다.
- 배포 결과에 docs/prompts/, docs/scripts/, kuromoji 사전이 들어가도록 next.config.ts의 outputFileTracingIncludes에 API별로 넣어 두었다. 챕터 화면(/chapters/**)도 카드 후리가나를 서버에서 만들어 사전이 필요하다. 빠뜨려서 Vercel에서만 챕터를 누르면 "This page couldn't load"가 났다 (2026-11-29, 내 컴퓨터는 node_modules가 다 있어서 안 보인다). 서버에서 파일을 읽는 코드를 새 화면·API에 쓰면 .next/server/app/**/*.nft.json에 그 파일이 들어갔는지 확인한다.
- /lab 테스트 6번(교리 잠금)은 "유월절 이야기" 챕터 문장을 쓴다(app/lab/test-cases.ts). 챕터 문장 밖의 문장에 교리 낱말이 있으면 "확인 필요"로 표시한다.
- next.config.ts에 cacheComponents와 partialPrefetching이 켜져 있다 (create-next-app 기본값). 데이터를 읽는 코드는 node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md를 보고 쓴다.
- 주소 값(params)을 읽는 화면은 그 부분을 Suspense 안에서 읽고, 그 화면으로 가는 Link에는 prefetch를 켠다 (화면 전환이 바로 되게. instant-navigation.md 참고).
- 화면은 테마·챕터·카드를 lib/content.ts의 함수로만 읽는다. Step 5부터 Supabase 네 표를 한 번에 읽어 1시간 캐시(use cache, cacheTag "content")하고, 값이 없거나 읽지 못하면 lib/sample-data.ts를 쓴다.
- 듣기는 lib/speech.ts(0.9배 속도). 일본어 음성이 없으면 한국어 음성이 엉터리로 읽지 않게 소리를 내지 않고 안내만 한다 (jlpt-n2-game speech.js에서 배운 점).
- 배우기 카드의 [이전]/[다음]은 화면 아래에 붙어 있다. 문장은 27px로 써서 375×812 휴대폰에서 카드 전체가 한 화면에 들어온다.

## 선교 콘텐츠 메모
- 이 교회는 토요일(안식일)에 예배한다. 일요일 예배 표현은 쓰지 않는다 (tutor.md 예시와 /lab 테스트도 토요일).
- tutor.md [규칙]에 "선교 상황극에서 예배는 토요일이다. 일요일 예배를 권하지 않는다."를 넣었다 (2026-11-20). "토요일은 일이 있어요" 시험에서 넣기 전 5번 중 3번 일요일을 권했고, 넣은 뒤 10번 중 0번이었다.
- 교리 문장은 잠금(ai_locked) 챕터에만 넣는다. 잠금이 아닌 챕터에는 교리 문장을 넣지 않는다. "우리 교회 성경진리" 챕터는 관리자가 채운다.
- tutor.md [규칙]의 잠금 문장을 "교리 내용은 chapter_items의 문장만 쓰고 … 인사와 짧은 대답 같은 일상 표현은 써도 된다"로 바꿨다 (2026-11-22, 관리자 허락). 잠금 챕터에서도 상대역으로 대답할 수 있게 하려고.
- tutor.md [처리 단계] 2번을 "chapter_items는 학습자가 연습하는 말이다 … 네가 대신 말하지 않는다"로 바꿨다 (2026-11-23, 관리자 허락). AI(상대)가 성도 대사를 대신 말해서. 시험: 선교 7챕터 42번 중 챕터 문장을 쓴 AI 말 16 → 8 (남은 것은 대부분 학습자가 답하게 묻는 질문).
- 상황극은 lib/sample-data.ts의 SCENARIOS(scenarios 표 모양). 누가 먼저 말하는지(first_speaker), 내가 먼저면 첫 문장 카드(opening_item_id), 시작할 때 고르는 상대 반응(reactions: 수락/거절)을 적는다.
- 선교 문장·뜻·한글 발음은 ~/Desktop/jlpt-n2-game의 교회 선교 자료(공주 이미지들/300문장.txt, 5분스피치.txt, src/data/mission.js, mission-vocab.js)를 그대로 쓴다. 2026-11-19 관리자가 사용을 허락했다.
- 단어 한글 발음은 jlpt-n2-game의 src/engine/romaji.js(kanaToKorean) 규칙으로 만든다. 문장은 조사(は→와 등)를 틀리게 읽어서 이 규칙을 쓰지 않고, 사람이 적은 발음을 쓴다.
- 글씨 크기: html 기본 글씨를 18px(112.5%)로 두고 크기는 rem 단위로 정한다. 본문은 text-base(18px) 이상, 버튼은 min-h-12(약 54px) 이상으로 만든다.
- 글자 크기 설정 (2026-11-29 관리자 요청, Step 9에서 앞당김): MY의 [보통 18px / 크게 20px / 아주 크게 22px]. lib/font-size.ts, 키 nt_font_size(이 기기). html에 data-font-size를 붙이고 globals.css가 html 글씨를 바꾼다. 화면이 그려지기 전에 layout.tsx head의 짧은 스크립트가 붙인다 (그래서 html에 suppressHydrationWarning). 아주 크게에서 긴 스피치 문장 카드는 화면을 넘어 스크롤된다 (버튼 띠는 아래에 붙어 있음).
- 5분 스피치 챕터 (2026-11-29 관리자 요청): jlpt-n2-game의 mission-generated.js speechStages(sp1~3)와 5분스피치.txt 마무리 멘트를 그대로 옮겼다. 마무리 멘트는 원문이 히라가나라 한자를 섞어 적었고, 두 줄로 끊긴 문장은 한 카드로 합쳤다. 자료 오타(읽기 むずしい, 숫자 읽기, ㄱ으로 적은 か행 발음 등)는 고치고 source에 적었다. 숫자(175개국 7,800곳, 자원봉사상 5,000회)는 관리자 결정으로 자료 그대로다. 상황극이 없는 챕터는 말하기를 마치면 [챕터 목록으로]만 나온다 (speak/page.tsx가 getScenario로 정함).
- AGENTS.md는 `next dev`가 다시 써 넣는 파일이다. 지우지 않고 함께 커밋한다.
- docs/PLAN.md 맨 위의 진행 상황 표는 Step이 끝날 때마다 고친다.

## 말하기 (Step 3) 메모
- 판정은 서버(app/api/speak/check, lib/reading.ts)에서 한다. 인식된 말과 목표 문장을 kuroshiro + kuromoji로 히라가나로 바꾸고, 문장부호·띄어쓰기를 빼고, 숫자는 한자로 바꾼 뒤 글자 차이(편집 거리)로 일치율을 낸다.
- 통과 기준 80%와 넘어가기까지 실패 3번은 lib/settings.ts에서 바꾼다.
- kuromoji 사전(약 17MB)은 next.config.ts의 serverExternalPackages와 outputFileTracingIncludes("/api/speak/check")로 배포 결과에 넣는다.
- 음성 인식은 lib/speech-recognition.ts(ja-JP, 후보 3개). 카카오톡·네이버·인스타그램 같은 앱 안 브라우저나 인식이 안 되는 브라우저는 "크롬이나 사파리로 열어 주세요" 안내와 글자 입력칸을 보여 준다.
- kuromoji가 틀리게 읽는 낱말(過越祭→かえつさい, 日本→にっぽん, 七日目, 何です, 숫자+分, 箱舟·隕石·お金·杯·一週間·~ている方, 三千·八百 같은 숫자 소리 바뀜)은 lib/reading.ts의 READING_FIXES 등에서 고친다. 「3,500」처럼 쉼표 든 숫자는 쉼표를 빼고 읽는다. 카드를 더하면 모든 문장의 ja를 판정 API에 넣어 일치율 100%가 나오는지 확인한다.
- 말한 소리는 저장하지 않는다. 인식은 브라우저(구글·애플) 서버가 처리한다고 화면에 알린다.

## 앱 틀·MATE·단어장·디자인 (Step 4.5) 메모
- 주소: 아래 탭이 있는 화면은 app/(tabs)/ 묶음 (/, /pt, /themes/[id], /mate, /words, /my) + components/BottomNav.tsx. 레슨 화면(/chapters/…)·MATE 대화(/mate/[id])·카드로 외우기(/words/review)는 탭 없이 자기 아래 버튼 띠를 쓴다.
- 디자인: app/globals.css의 brand(하늘, Tailwind sky 값)·gold(금빛, amber 값) 색과 shadow-card·shadow-float. 회색은 slate. lib/ui.ts의 CARD·PRESS·PRIMARY_BUTTON 등을 쓴다. 글꼴은 layout.tsx (Pretendard 가변 다이나믹 서브셋 jsDelivr v1.3.9, Noto Sans JP next/font/google --font-noto-jp). UI/UX 스킬(ui-ux-pro-max)의 claymorphism·하늘 색을 바탕으로 관리자가 골랐다.
- MATE: lib/mates.ts (캐릭터 3명, persona는 AI에게 보내는 설정, phrases는 힌트·음성 인식 낱말). lib/content.ts getTalkSetup(id)가 챕터 상황극이나 MATE 캐릭터를 같은 모양(chapter·scenario·items)으로 돌려주고, talk·talk/check·talk/report·transcribe API가 이것을 쓴다 (chapter_id 칸에 MATE id도 받는다). MATE는 goal·steps가 없어서 진행 막대가 숨고 done은 false. tutor.md에 "정해진 말투(반말) 지키기", "자유 대화 규칙"을 넣었다.
- 단어장: lib/wordbook.ts (localStorage nt_wordbook_v1, 500개까지, 막히면 이번 방문만). ★ components/SaveWordButton.tsx를 배우기 카드·상대 말·교정 카드·선생님 카드에 붙였다. 직접 적어 넣기는 /api/words/describe (check.md로 뜻·번역·고친 문장, describeJa로 후리가나). 카드로 외우기는 /words/review (따라 말하기는 브라우저 인식 + /api/speak/check). Step 5에서 저장소로 옮긴다.
- 개발 서버가 켜진 채로 폴더를 옮기면 윈도에서 "Permission denied"가 난다. 서버를 끄고 옮긴다. 화면 class를 많이 바꾼 뒤 "hydration mismatch"가 보이면 개발 서버를 다시 켠다 (옛 HTML이 남아 있던 것).

## AI 대화 (Step 4) 메모
- 화면 app/chapters/[chapterId]/talk, API app/api/talk. 화면은 챕터 id, 고른 상대 반응, 최근 대화 10개, 내 말만 보낸다. 상황극과 챕터 문장은 서버(lib/talk.ts)가 채운다.
- lib/talk.ts가 상황 설명에 "너는 상대 역할로만 말한다", 잠금 챕터에는 "교리 낱말이 든 말은 chapter_items 문장을 그대로 쓴다"를 붙이고, 챕터 문장은 "일본어 [읽기] (뜻)"으로 보낸다. AI 읽기 줄의 過越祭 오독은 fixReplyReadings로 고친다.
- 힌트는 AI 답과 함께 받은 것만 쓴다(추가 호출 없음). 힌트 따라 말하기는 /api/speak/check에 target_ja로 보내고, 서버가 같은 방법으로 읽기를 만들어 비교한다.
- 후리가나와 한글 발음은 lib/furigana.ts(서버 전용)가 만든다. 카드는 사람이 적은 읽기를 한자에 나눠 붙이고(사전 분할이 같으면 사전 분할), AI 말·내 말은 kuromoji로 만든다. 사전 오독 낱말은 FIXED_WORDS. 한글 발음 규칙은 lib/korean-pron.ts(jlpt-n2-game romaji.js를 옮김). 화면은 components/JaRuby.tsx.
- 대화를 자연스럽게 (2026-11-23 관리자 허락): 관리자 대화에서 상대가 학습자 말(「時間はありますか」)을 거꾸로 묻고, 매번 예/아니오 질문만 하고, 끝없이 「始めましょうか」를 되풀이했다. 그래서
  - 상황극(SCENARIOS)에 goal(대화 목표)과 steps(장면 순서)를 더했다. lib/talk.ts의 buildGoalText가 고른 반응("정해진 반응은 거절이다")을 goal 맨 앞에 적는다 (상황 설명 끝에만 적었을 때 거절인데 수락한 적이 있다).
  - tutor.md 답 형식: plan_ko(이번에 할 일, 맨 앞) → reply → hints {a, b}(답 예시 2개) → done(목표 결과가 나오면 true). goal이 없으면 done은 false. 화면은 done이면 "대화 목표를 이뤘어요"와 [마무리]를 보여 준다.
  - 상황극 대본: docs/scripts/<챕터 id>.md (사람이 읽는 표). lib/scripts.ts가 "학습자:/상대:" 줄로 바꿔 <examples>로 보낸다. 대본 제목의 (수락)/(거절)로 고른 반응에 맞는 대본만 보낸다. 상황극 11개 모두 대본이 있다 (첫 만남과 발표 부탁 5개, 나머지 2~3개. 2026-11-29 Claude 초안, 관리자 확인 전). 잠금 챕터 대본은 교리 문장을 카드 문장으로만 쓰고, 상대 말에는 교리 설명을 넣지 않는다. 반응이 없는 상황극은 대본 제목에 "수락/거절"을 쓰지 않는다.
  - 시험 결과는 docs/PLAN.md Step 4 완료 조건에 적었다.
- 교정은 보낸 뒤 카드로 보여 준다 (2026-11-29 관리자가 맥스AI 방식으로 바꿈. 처음에는 보내기 전 확인이었다): 말하거나 적으면 바로 보내고, /api/talk/check(docs/prompts/check.md, effort low, 약 1~2초)가 한국어 뜻과 고친 문장을 준다. 내 말풍선 아래에 "교정할 내용이 없어요" 또는 교정 카드(내가 말한 문장 / 고친 문장 / AI 피드백 + [듣기][따라 말하기])를 보여 준다. 따라 말하기는 연습이라 맞아도 보내지 않는다. AI에게는 check가 끝난 뒤 고친 문장을 보낸다. 튜터 답에는 user_ko·correction이 없다. 문장부호·띄어쓰기만 다른 교정은 lib/talk.ts에서 뺀다. 고친 문장은 틀린 곳만 고치게 했다 (처음에는 「あの、すみません」과 「わたしたち」를 빼고 카드 문장으로 바꿔 버렸다).
- /lab: tutor 시험(/api/tutor)과 check 시험(/api/check)을 함께 한다 (app/lab/test-cases.ts, 8개. 7번은 잘못 들린 낱말, 8번은 한국어 질문).
- 잘못 들린 말 추측 (2026-11-29 관리자 요청): 음성 인식이 「信仰生活」을 「進行性課長」으로 듣자, check가 엉뚱한 카드 문장(「バプテスマは水で受けます」)으로 바꿔치기했다. 원인은 "ai_locked면 교리는 카드 문장으로만 고친다" 규칙. 그래서 check.md를 "하려던 말을 소리가 비슷하고 문맥에 맞는 낱말로 추측해, 내 말을 바탕으로 고친다. 카드 문장으로 바꿔치기하지 않는다. 카드 문장과 다르다는 이유로 고치지 않는다"로 바꿨다 (관리자 요청이라 잠금 챕터에서도 학습자 말의 뜻을 지켜 고친다. 새 교리를 더하지는 않는다). 시험 18번 중 18번 통과. 고친 문장이 있으면 AI에게는 고친 문장을 보낸다 (TalkClient의 aiText). 그대로 보내면 AI가 "잘 모르겠어요"라고만 했다.
- Windows Git Bash에서 curl로 일본어를 보내면 글자가 깨져 AI가 "잘 알아듣지 못했어요"라고 한다. API 시험은 node fetch로 한다.
- Claude 호출은 lib/tutor.ts의 runTutor(tutor.md)와 runCheck(check.md)뿐이다. 둘 다 runStructured로 같은 방식(형식 보장, 거절 확인, 한 번 다시 요청)을 쓴다.
- 대화 화면(2026-11-29 맥스AI 본뜸, 관리자가 고른 것): 위에 뒤로·제목·설정(톱니: 한글 발음/자동 듣기) 띠와 대화 목표 장면 진행 막대(튜터 답의 step, 상황극 steps 수). 상대 말풍선은 왼쪽에 "日" 글자 동그라미와 상대 역할 이름 (아바타 없음 원칙은 그대로, 그림 대신 글자). 내 말풍선은 오른쪽 보라색. 힌트는 마이크 위 "이렇게 대답해 보세요!" 카드(새 AI 말마다 펼침, X로 닫고 말풍선의 [힌트]로 다시 엶). 아래 띠는 왼쪽 [한국어], 가운데 큰 마이크, 오른쪽 [글자]. 포인트 색은 보라색(violet). 학습 점수·북마크·남은 시간은 저장이 필요해서 Step 5·8에서 한다.
- 한국어로 말하기 (2026-11-29 관리자 요청): ja-JP 인식으로 한국어를 말하면 「Gmail 版の番号」처럼 엉터리가 되어서, [한국어]를 켜면 lib/speech-recognition.ts의 listenOnce("ko-KR")로 듣는다. 한국어(한글이 든 말, 글자로 적어도 같음)는 check.md가 이 상황에 맞는 일본어로 옮기고, 화면은 "일본어로는 이렇게 말해요" 카드에 그 일본어(후리가나·발음)와 [듣기][따라 말하기]를 보여 준다. AI에게는 옮긴 일본어를 바로 보낸다 (따라 말해야 보내지게 하지 않는다, 2026-11-29 관리자 결정).
- 내 말의 후리가나·발음은 /api/describe(AI 안 부름). 한국어 말에는 붙이지 않는다.
- 교정은 말한 소리 기준 (2026-12-01 관리자: 똑같이 말했는데 「過ぎ越し祭」를 「過越祭」로 적어야 한다고 틀렸다 했다): /api/talk/check가 내 말과 고친 문장의 히라가나 읽기(toHiragana)가 같으면 교정을 뺀다 (lib/talk.ts dropSameSoundCorrection). 단어장 직접 적기는 글자를 적는 곳이라 쓰지 않는다.
- 녹음 방식 (2026-11-29 관리자 요청): 누르면 듣기 시작, 가운데 버튼을 다시 누르면 끝. 잠깐 쉬어도 끊기지 않는다. 듣는 동안 왼쪽 [취소](버림), 오른쪽 [다시](버리고 처음부터). 브라우저 인식은 lib/speech-recognition.ts의 listenUntilStopped(continuous, 브라우저가 스스로 멈추면 다시 켠다, 60초까지). PT 말하기(Step 3, 바인더 연습 포함)도 2026-12-06부터 같은 마이크 띠(가운데 큰 마이크, 듣는 동안 [취소]·[다시], 듣지 않을 때 오른쪽 [넘어가기])로 듣고, 시간 제한이 없다 (listenUntilStopped의 maxMs: null). 발표 화면의 고친 문장 따라 말하기와 펫 카드는 아직 listenOnce.
- 서버 음성 인식 (2026-11-29 관리자 결정): .env.local에 OPENAI_API_KEY가 있으면 대화 화면은 lib/recorder.ts(MediaRecorder, webm/mp4 자동 선택, 60초까지)로 녹음해 /api/transcribe로 보낸다. 모델은 OpenAI gpt-transcribe(1분 $0.0045), languages[]=ja·ko, keywords[]=챕터 단어, 일본어 prompt. 한국어·일본어를 섞어 말해도 되고 [한국어] 버튼이 없다. 녹음은 저장하지 않는다. gpt-4o-mini-transcribe·whisper-1은 2027-02-26에 끝나서 쓰지 않는다. 출처: https://developers.openai.com/api/docs/models/gpt-transcribe , https://developers.openai.com/api/docs/guides/speech-to-text . 키가 없으면 501을 돌려주고, 화면은 브라우저 음성 인식과 [한국어] 버튼을 쓴다. 2026-11-29 시험(PC 음성으로 만든 소리): 일본어, 한국어, 「あの、すみません。」+한국어 섞인 말 모두 바르게 인식(약 1.5초). 過越祭도 바르게 나오고, 잘못 들려도 check가 고친다. 키가 없거나 크레딧이 없으면 OpenAI가 429를 준다 (서버 기록에 이유가 남는다). serverStt는 화면을 만들 때 OPENAI_API_KEY가 있는지로 정해서, 배포 환경변수에도 넣어야 한다.
- 상대가 학습자 카드 문장을 말하지 않게 (2026-11-29): tutor.md 처리 단계 4에 "chapter_items는 학습자가 연습하는 말이다. 너는 그 문장을 말하지 않는다"를 다시 넣었다 (11-23에 넣었던 규칙이 프롬프트를 다시 쓰면서 빠졌었다). /api/talk는 상대 말에 카드 문장(6글자 이상)이 있으면 note를 붙여 한 번 다시 요청한다 (lib/talk.ts findLearnerLine). 시험 6번 대화에서 0번.
- 힌트(답 예시)는 상대 질문에 맞는 대답부터 만든다 (2026-11-29): "어디"면 장소, "얼마나"면 시간. 카드 문장은 그 질문의 답일 때만 쓴다. 이미 말한 사실에 "いいえ" 답을 만들지 않는다.
- 맥스AI 가이드 반영 (2026-11-29 관리자가 질문에 답해 정함):
  - 메아리 코칭: AI에게 고친 문장(user_text)과 내가 실제로 한 말(user_original)을 함께 보낸다. tutor.md 처리 단계 3에서 자연스러울 때만 바른 표현으로 되받아 말한다 (잘못 들린 낱말, 질문, 한국어일 때는 하지 않는다). 시험 8번 중 4번 메아리, 억지 메아리 0번.
  - 한국어 질문: check.md가 kind를 정한다 (say: 상대에게 하는 말 / ask: "~는 일본어로 뭐야?"). ask면 상대에게 보내지 않고 "선생님" 카드(일본어, 설명, [듣기][따라 말하기 → 맞게 말하면 상대에게 보냄])를 보여 준다. ask는 AI 대화 기록과 내 말 수에서 뺀다. 시험 6번 중 6번 맞게 구분.
  - 듣기 속도: ⚙ 설정의 [느리게 0.75 / 보통 0.9 / 빠르게 1.1]. lib/prefs.ts useChoicePref, 키 nt_speech_rate, lib/speech.ts가 읽을 때마다 본다 (모든 화면에 적용).
  - 튜터 모습: 글자 동그라미 유지 (아바타 없음 원칙 그대로). 이름 옆에 "생각하는 중… / 말하는 중 / 듣고 있어요" 표시 (lib/speech.ts useSpeaking).
  - 학습 리포트: [마무리]를 누르면 /api/talk/report(docs/prompts/report.md, effort low)가 AI 총평 3문장, 잘한 표현(내 말 번호 최대 2개), 다음에 해 볼 것을 준다. 다시 말해 볼 문장은 화면이 교정 카드에서 모은다. 아무것도 저장하지 않는다 (저장·단어장은 Step 5·8). 잘못 들린 낱말은 실수로 평가하지 않게 했다.
  - 그대로 두기로 한 것: 상대 목소리는 브라우저 음성 (휴대폰에서 써 보고 다시 정함), 저장소는 Step 5에서 Supabase·Firebase 무료 조건을 공식 문서로 비교해 정함, LLM은 Claude 유지.
  - 나중에 할 일: 자유 대화(MATE) 모드 (docs/PLAN.md "다음에 할 일")
- 교정된 말은 바로 보내지 않는다 (2026-11-29 관리자 요청): 일본어로 말했는데 고친 문장이 있으면 내 말풍선이 "아직 보내지 않았어요"가 되고(delivery "held"), 교정 카드에 [고친 문장으로 말하고 보내기](맞게 따라 말하면 고친 문장을 상대에게 보냄, 원래 말은 "resent")와 [고치지 않고 내 말 그대로 보내기]가 나온다. 교정이 없거나 한국어를 옮긴 말은 그대로 바로 보낸다. AI에게는 delivery가 "sent"인 내 말만 보낸다. 선생님 카드(ask)는 따라 말하기를 바로 열고, 맞게 말하면 상대에게 보낸다. ask는 한글로 적힌 질문일 때만이다 (일본어 문장 속 질문은 say).
- AI 말·힌트의 후리가나와 한글 발음은 describeJaWithReading(lib/furigana.ts)으로 만든다: 사전(kuromoji) 결과에서 AI가 적어 준 읽기(reading)와 다른 한자 낱말만 AI 읽기로 바꾼다. 사전은 「辛い」를 늘 つらい로 읽어서 「辛いもの好き」가 "츠라이"로 나왔다 (2026-11-29). 고친 문장(교정 카드, 단어장 직접 적기)도 check.md가 주는 correction.reading으로 같은 방법을 쓴다 (通った: 교회에 다니다 かよった / 역 앞을 지나다 とおった). 내 말(/api/describe)은 읽기가 없어 사전만 쓰고, 사전이 늘 틀리는 문맥은 FIXED_WORDS에 넣었다: (장소)に通う → かよう, 음식 이야기의 辛い(辛いもの·辛すぎ 등) → からい. FIXED_WORDS를 고친 뒤에는 개발 서버를 다시 켜야 반영됐다. 후리가나가 한자보다 길 때 한자 사이가 벌어지지 않게 JaRuby의 ruby에 ruby-align:center를 준다.
- 자유 대화 주제 (2026-11-29): 유키가 「辛いもの好きなんだ！じゃあ、韓国ドラマ見る？」처럼 주제를 갑자기 바꿔서, tutor.md에 "대답에 먼저 반응하고 같은 주제로 두세 번 주고받은 뒤, 앞 이야기와 이어지게 넘어간다"를 넣었다 (전에 있던 "한 주제를 너무 오래 끌지 않는다"는 뺐다). 예시 문장을 일본어로 적었더니 AI가 그대로 베껴서 한국어 설명으로 바꿨다. 시험 12번 중 12번 같은 주제를 이어 감.
  - 그래도 「ケーキ → ラーメン好き？」처럼 넘어가서 다시 고쳤다: plan_ko에 "지금 주제 / 이미 들은 것 / 이번"을 적게 하고, 질문으로 끝나는 말과 감상으로 끝나는 말을 반반 섞고, 넘어갈 때는 「そういえば」처럼 앞 이야기의 낱말에서 꺼낸다. 힌트도 지금 주제 안에서 만든다(힌트가 「今日は何してた？」로 주제를 바꾼 적이 있다). 사토 persona의 "~에 대해 묻는다"는 질문 목록처럼 읽어서 "관심이 있다"로 바꿨다.
  - 유키 일본어 이름은 ゆき (한국어 "유키"와 맞춤. 전에는 ゆうき라서 교정이 「ユキ」를 「ゆうき」로 고쳤다).
  - 이 교회 예배는 토요일: /api/talk가 상대 말·힌트에 日曜와 教会·礼拝가 함께 나오면 한 번 다시 요청한다 (mentionsSundayWorship). 다나카 시험에서 힌트에 「日曜日に教会に行きます」가 나왔었다.
- 비용 (2026-11-29 개발 서버 기록, 개발 모드에서만 [api/talk] tokens를 남긴다): 상대 답 1번에 입력 약 5,000 · 출력 약 300~1,200 토큰 ≈ $0.0005~0.001. 내 말 확인(check)까지 합쳐 한 번 주고받기에 약 1원대.
- 한글 발음·자동 듣기 설정은 lib/prefs.ts(이 기기 localStorage, 막히면 이번 방문만). 대화 내용은 저장하지 않는다.
- 브라우저 음성은 Google 日本語 → Natural/Online → 향상된 음성 → Kyoko 순으로 고른다 (lib/speech.ts PREFERRED_VOICES).
- 소리로 읽을 때 틀리는 낱말은 lib/speech.ts의 SPEECH_FIXES(過越祭 → すぎこしさい, 避け → さけ: 「避ける」를 よける로 읽었다 2026-12-11)에 더한다.
- lib/settings.ts를 고친 뒤 개발 서버가 새 값을 못 읽은 적이 있다(2026-11-23). 이상하면 개발 서버를 껐다 켠다.

## 저장소 (Step 5) 메모
- 설정 안내는 docs/SUPABASE-SETUP.md, 표 SQL은 docs/sql/001_tables.sql, 샘플 데이터 SQL은 docs/sql/002_seed.sql (`node scripts/make-seed-sql.ts`로 다시 만든다. scripts/는 tsconfig에서 뺐다).
- 연결 코드는 lib/supabase/: config.ts(값), public.ts(쿠키 없는 콘텐츠 읽기, 캐시용), server.ts(API에서 그 사람으로 읽기, getClaims), browser.ts(화면, 익명 로그인 getMyUserId), proxy-session.ts(proxy.ts가 부르는 토큰 새로 고침). 공식 안내: https://supabase.com/docs/guides/auth/server-side/nextjs
- (Step 7 전) 가입 전에는 휴대폰마다 익명 사용자였다. Step 7부터 익명 사용자는 쓰지 않는다. 익명 사용자는 authenticated 역할이라 RLS 규칙은 `to authenticated using ((select auth.uid()) = user_id)`. 익명 로그인은 IP당 1시간 30명이 기본 한도 (같은 와이파이에서 여럿이 처음 들어오면 대시보드 Rate Limits에서 올린다).
- 진도·하루 기록 lib/progress.ts, 단어장 lib/wordbook.ts(이 기기 localStorage + words 표, 처음 열 때 합치고 옮긴다), 대화 기억 lib/memory.ts·/api/mate/memory·docs/prompts/memory.md. 대화 전문은 저장하지 않고 MATE 요약만 저장한다(관리자 결정). 요약은 실명·연락처 없이 만들고 서버가 전화번호·이메일 모양을 한 번 더 지운다. MY에서 지운다.
- 기억에는 언제 나눈 이야기인지 붙여 보낸다 (lib/memory.ts memoryForTutor, 2026-11-30): "(지난 대화: 30일 전. … 이미 지났으니 「どうだった？」로 묻는다)". 날짜 계산을 AI에게 맡기면 한 달 뒤에도 "다음 주 여행 준비는?"이라고 해서 코드가 풀어 적는다. memory.md는 "다음 주" 같은 말을 "~할 예정이라고 했다"로 적는다. 시험(캐릭터 3명 × 오늘·어제·3일·10일·30일 × 2번): 지난 일/아직 안 온 일 30번 중 30번 맞음, 이름·전화번호·교회 이름이 요약에 남은 적 0번.
- SQL 미리 시험 (2026-11-30): 001·002를 PGlite(브라우저용 Postgres)에 Supabase 흉내(auth.uid, anon/authenticated 역할)를 만들어 두 번씩 실행해 봤다. 오류 없음, 줄 수 맞음, RLS 38개 항목 통과. 진짜 Supabase 확인은 check-supabase.ts로 한다.
- 설정 확인: `$env:CHECK_INVITE_CODE = "가입 코드"` 뒤 `node scripts/check-supabase.ts` (콘텐츠 줄 수, 로그인 없이 막힘, 익명·틀린 코드 가입 막힘, 시험 회원 A·B로 RLS, 시험 기록 정리. 시험 회원 2명(check…)이 남는다).
- 휴대폰은 앱을 바꿀 때 페이지가 그냥 꺼지기도 해서, 하루 기록 보내기와 MATE 기억 저장은 pagehide뿐 아니라 visibilitychange(hidden)에서도 한다. MATE 대화 화면은 열자마자 getMyUserId()로 익명 로그인 쿠키를 만든다 (없으면 /api/mate/memory가 401).
- 2026-12-01 관리자가 Supabase를 연결했다 (서울 리전, 무료). 프로젝트 주소를 Data API 화면에서 복사하면 끝에 /rest/v1/가 붙어 와서 표를 못 읽었다. lib/supabase/config.ts가 주소 뒤를 떼어 낸다. .env.local은 열어 보지 않고, 값 모양만 node로 검사한다 (값은 찍지 않는다).
- 무료 프로젝트는 1주일 안 쓰면 멈춘다. 멈추면 콘텐츠는 샘플 데이터로 열리고 기록만 안 된다.

## 천국의 집·전도 여행 데모 (Step 10·11 데모, 2026-11-30) 메모
- 관리자가 Step 7보다 먼저 보고 싶어 해서 데모를 만들었다. 이 기기(localStorage nt_heaven_demo_v1)에만 저장한다. 정식으로 만들 때 Supabase 표와 하루 상한을 붙인다. 자세한 것은 docs/PLAN.md Step 10·11의 "데모".
- 코드: lib/heaven.ts(상태·레벨·보상·아이템·땅·펫), lib/trip.ts(장소 3곳·가상 인물 13명·걷는 곳 다각형), components/heaven/HeavenLand.tsx(타일 땅), app/(tabs)/HeavenHome.tsx, app/heaven(꾸미기, 전체 화면), app/trip(걷는 거리, 전체 화면), components/trip/TripTalkScene.tsx(말 걸기 장면). 대화 화면은 ?trip=&reaction= 이 있으면 반응을 고르지 않고, 목표를 이루면 recordTrip.
- 전도 거리 데모 3차 (2026-11-30 관리자): 한 사람과 첫 만남(evangelism) → 발표(/chapters/mission-speech-N/present?trip=) → 유월절 이야기(passover, 초대) → 시간이 없으면 연락처 교환(contact). 단계는 lib/heaven.ts trips(사람 id → present/invite/contact), 끝나면 met. 포인트: 거절 100, 녹음 발표 500·따라 읽기 300, 초대 수락 500(인도)·시간 없음 100, 라인 300, PT 발표 연습 100. 반응은 lib/trip.ts tripHref가 누를 때 그 사람 acceptRate로 정하고, 초대는 수락 아니면 persuade(처음엔 망설이다 초대 이유 두 가지 이상 들으면 수락. scenarios.reactions.persuade, 튜터 답 outcome으로 결과를 안다). 관리자 화면에는 persuade 칸이 없고 있던 값을 그대로 저장한다. 첫 만남 대화의 첫 마디는 「あの、すみません。」+카드 문장 (talk/page.tsx CALL_OUT_CHAPTERS). 말 걸 때 5%(거리에 올 때 한 명까지)로 지나가 버리는 사람 (TripGame passBy, recordTripIgnored: 용기 +1, +100).
- 포인트 10배 (2026-11-30 관리자: 상점과 비율만 맞게): 보상 points만 키우고 xp(레벨)는 그대로, 물건 100~2,500, 땅 3,000·8,000. 전에 저장한 상태는 pv가 없으면 한 번 points×10 (lib/heaven.ts parse).
- 발표 화면(app/chapters/[chapterId]/present): ① 녹음 발표(원고 보기/숨기기, 6분, 32kbps로 녹음해 /api/transcribe에 long=1 — Vercel 요청 한도 4.5MB 때문) → /api/speech/review(speech-review.md): 뜻이 통하면 통과, 틀린 문장은 내 표현을 살려 고침, 뜻이 달라지면 원고 문장. 카드에 듣기·따라 말하기·★단어장(source correction, from "발표 · 주제"). 점수 없음, 받아쓴 글 저장 안 함 ② 한 문장씩 따라 읽기(SpeakPractice 재사용). 서버 음성 인식(OPENAI_API_KEY)이 없으면 녹음 발표는 꺼진다. PT 스피치 챕터는 말하기를 마치면 [발표 연습하기].
- 대화 화면은 useRouter().bfcacheId를 key로 써서 들어올 때마다 새 대화로 시작한다 (2026-11-30: cacheComponents가 다녀간 화면 상태를 되살려, 다른 사람에게 말을 걸었는데 앞 사람의 "대화를 마쳤어요"가 나왔다). 뒤로 가기로 돌아올 때만 하던 대화가 남는다. 전도 거리에서는 대화 목표를 이룬 사람(met)에게 다시 말을 걸 수 없고, 가까이 있으면 아직 안 만난 사람을 먼저 고른다.
- 2차 데모 (2026-11-30 관리자가 예시 화면 https://claude.ai/artifact/AM2c52HF7ANb1d6qWB6vzr 을 보고 "이대로" 확정): 거리는 위에서 비스듬히 + 캐릭터 뒤 위 카메라 + 조이스틱, 장소마다 한 화면, 사람 4~6명. 집은 타일 땅(6×6 → 8×8 → 10×10, 레벨로 저절로 또는 포인트로). 자세한 것은 docs/PLAN.md Step 10·11 "데모 2차".
- 게임 그림: scripts/game-art/gen.mjs(OpenAI gpt-image-2.5-sunburst 투명 배경, 배경은 2.6 + 마스크)가 예시 그림(art/game/src)에서 떼어 다시 그리고, prep.mjs가 public/game/{trip,home}/*.webp와 lib/game-sprites.ts(크기 표)를 만든다. 새 사람·물건은 gen.mjs 목록에 더하고 두 스크립트를 다시 돌린다. 원본·중간 결과(art/game/work)는 git에 올리지 않는다. proxy.ts는 /game/ 그림을 건너뛴다.
- 그림: 시안 public/heaven/samples/. 그림 만들기 스크립트는 OpenAI Images API(gpt-image-2.6-sunburst)와 Gemini Interactions API(gemini-nano-banana-2.1)를 쓴다. 키는 .env.local의 OPENAI_API_KEY·GEMINI_API_KEY (앱 화면에서는 부르지 않는다).
- 아래 탭은 HOME · PT · 전도 · MATE · MY. 단어장은 MY 안(/words 주소 그대로, 탭은 MY가 켜진다).
- 아래 탭은 모든 화면에 (2026-12-01 관리자): components/BottomNav.tsx를 app/layout.tsx에 두고, 로그인·가입·접속 코드·관리자·/lab에서만 숨긴다. globals.css의 --nav-h(탭 높이, 탭이 없으면 0)를 body 아래 여백으로 쓰고, 화면 아래 버튼 띠는 sticky bottom-[var(--nav-h)], 아래 빈칸은 --bar-safe. 전도 거리·꾸미기 화면 높이는 calc(100dvh - var(--nav-h)). 주소를 읽는 부분은 Suspense 안 (빼면 배포 빌드에서 /admin/chapters/[chapterId] 미리 만들기가 실패한다). globals.css를 고쳤는데 화면에 안 바뀌면 개발 서버를 끄고 .next/dev를 지운 뒤 다시 켠다 (2026-12-01 옛 CSS가 남아 있었다).
- HOME 땅 표지판 둘째 줄 (2026-12-01): 공방(/heaven?tab=items), 목장(?tab=pet), 옷가게(?tab=avatar, 내 캐릭터 꾸미기는 그림을 만든 뒤 연다. 관리자 결정: 머리·옷·모자 따로 섞기).
- 다양한 거절 (2026-12-01 관리자: 현장에서 "일하는 중", "아르바이트", "바빠요" 같은 거절을 많이 들었다): lib/refusal-reasons.ts(거절 이유 16개), lib/trip.ts 사람마다 reasons. tripHref가 거절·망설임이면 이유 하나를 골라 ?reason=으로 붙이고, /api/talk가 goal 맨 앞에 "거절하거나 망설일 때 이유는 …"로 적는다. 거절 듣기 퀴즈(lib/refusals.ts)는 29개, 10문제.
- 발표 뒤 초대 순서 (2026-12-01 관리자): 유월절을 함께 지키자 → 어려우면 한국 문화 체험만이라도 → 오늘 시간이 없으면 라인 교환·다음 약속. 유월절 이야기 카드 s11~s15(Claude 초안)와 상황극 steps·reactions·goal을 바꿨다 (Supabase에는 docs/sql/006_invite.sql). 라인 교환·다음 약속에만 답하면 결과는 거절(그래서 전도 거리는 라인 교환 단계로 간다). tutor.md 처리 단계 8: 상대가 이유를 말하며 망설이면 hints는 그 이유에 맞는 다음 제안(시간 → 잠깐이라도·라인, 종교 → 한국 문화 체험), 두 번째 망설임에는 하나는 꼭 라인 교환. 시험: 시간 이유 3번 중 3번 라인 힌트, 라인만 교환 → refuse.
- 상황별 대답 (2026-12-04 관리자: "정확도가 더 중요하다. 틀린 말을 하는 게 더 안 좋다"): lib/response-bank.ts(상황 11개·대답 24개, Claude 초안, 관리자 확인 전, 말하기 판정 100% 확인). 화면 /trip/answers(현장 카드에서 연다). /api/talk가 그 챕터 상황의 대답을 verified_answers로 보내고, tutor.md는 맞는 것이 있으면 힌트에 그대로 쓴다. 시험: 칭찬·"얼마나 걸려요"에서 힌트 2개 모두 확인된 문장, 맞지 않는 질문에는 끼워 넣지 않음.
- 전도 거리에서 이야기를 끝낸 사람은 12시간 뒤 다시 만날 수 있다 (lib/heaven.ts metAt, metWaitMs, metNow. 2026-12-01 관리자). 아주 가끔 지나가 버리는 사람도 같은 규칙.
- 집 단계·펫·옷가게 그림 (2026-12-01, 약 $0.6): 집 단계 6장(기와집·정원 있는 큰 집·마을·도시·나라·행성, public/game/home/stage-*.webp)과 펫 5마리(백마 horse, 아기 사자 lion, 아기 사슴 fawn, 강아지 puppy, 아기 고양이 kitten)는 scripts/game-art/gen.mjs의 STAGE_ART·NEW_PETS → prep.mjs. lib/heaven.ts STAGES의 sprite·width로 땅 위 집 자리 그림이 레벨에 따라 바뀌고, HOME은 단계가 오르면 "집이 자랐어요" 창을 한 번 띄운다(seenStage). /heaven 땅 탭에 "집이 자라는 길". 옷가게(/heaven?tab=avatar, components/heaven/AvatarShop.tsx, lib/avatar.ts): 머리 6 × 머리 색 6, 옷 6, 안경, 모자 3(베레모·털모자·밀짚모자)을 같은 크기 투명 조각으로 겹친다(public/game/avatar/, scripts/avatar/v6-gen.mjs로 그리고 v4-face·v4-align으로 맞춘 뒤 v6-layers.cjs). 누르면 입어 보고, 사면 옷장(wardrobe)과 단어장에. 올림머리에는 모자를 못 쓴다(모자를 긴 머리 그림에서 떼어 냈다). 꾸민 모습은 HOME 땅·전도 거리·말 걸기 장면에서 앞·뒤·옆으로 걷는다 (2026-12-01, 약 $0.9: 뒷모습·옆모습 조각은 scripts/avatar/v7-gen.mjs가 맨머리 뒤·옆 그림(v7-<방향>-bald)에서 옷·머리·모자·옆 안경만 바꿔 그리고 v7-layers.cjs가 public/game/avatar/{back,side}/와 lib/avatar-views.ts(상자 크기, 기본 모습의 머리 끝·발끝·가운데 비율)를 만든다. 머리카락이 맨머리보다 작게 그려진 곳은 옆 머리카락 색으로 채운다. 모자는 머리카락과 색이 확실히 다르면 작은 차이도 모자로 보고, 아래 끝 틈은 양옆에 맞춰 채운다: 베레모 아래 어두운 와인색이 빠져 머리카락이 모자를 뚫고 나온 것처럼 보였다). 모자 맞추기(scripts/avatar/hat-fit.cjs, v6·v7-layers가 함께 씀): 모자는 긴 생머리에 씌워 그린 것이라 숏컷·단발보다 작아서, 아래 끝 가운데를 붙잡고 키우고(HAT_GROW 베레모 1.14·밀짚 1.08·털모자 1.2. 앞모습은 HAT_GROW_FRONT 베레모 0.97·털모자 1.0·밀짚 0.96: 키우니 머리보다 커 보였다. 앞모습 털모자 분홍 아랫단은 피부와 색이 비슷해 피부 규칙에 잘려 나갔었다: v6-layers hat()이 모자 윗부분·얼굴 피부·머리카락 색 분포로 아랫단을 되살린다(2026-12-01 관리자: 밑단이 다 보이게. 양옆 고르기 evenHatSides는 이제 안 쓴다). 앞모습 털모자는 finishHatEdge로 아랫단을 부드러운 곡선으로 맞추고 그 밑에 옅은 그림자를 그린다(경계가 붙여 놓은 것처럼 보였다). 가림판은 거의 불투명한(160 넘는) 모자만 모자로 보고 아래 끝 2px 위까지만 숨긴다(그림자 밑 머리카락까지 숨겨 밝은 줄이 생겼다)), 모자를 쓰면 머리카락 조각에 가림판(cut-<모자>.webp, 무손실)을 CSS mask로 씌워 모자 위로 삐져나온 머리카락을 숨긴다(lib/avatar.ts avatarHairMask·hairMaskStyle, AvatarFigure·TripGame의 두 번째 조각). 털모자 아랫단 실밥과 모자 속 바늘구멍도 고른다. 올림머리 뒤·옆 그림은 머리를 바짝 묶어 머리통이 몸 그림보다 작아서, 밖으로 나온 정수리를 머리카락 색으로 칠하면 머리통이 두 겹으로 보였다: 올림머리일 때는 몸 조각에 가림판(back·side/cut-bun.webp, v7-layers scalpCut, 옷 6벌 몸 그림을 합친 자리)을 씌워 숨긴다 (lib/avatar.ts avatarBodyMask·avatarLayerMasks). 옆모습 올림머리 그림은 AI가 머리만 오른쪽 아래로 약 45px 밀려 그려 귀가 머리카락에 가려졌다: v7-layers ALIGN(겹쳐 보기로 정한 이동·크기)으로 맨머리 그림의 눈·입·귀에 맞춘다. 포니테일은 모자 크기를 따로 맞춘 조각(hat-<모자>-ponytail, cut-<모자>-ponytail, hat-fit.cjs HAT_GROW_HAIR, lib/avatar.ts HAT_SIZED_HAIRS): 앞모습은 모자 크기만 따로(털모자 1.0 + 모자 아래 끝 위로 솟은 꼬리 숨김 extend "bottom", 밀짚 0.92). 뒷모습·옆모습은 꼬리를 잘라 숨기면 옆통수가 끊겨 보여서, 포니테일 그림 위에 모자를 함께 그린 그림(v7-gen.mjs ponyhat, 6장 약 $0.4. 머리 전체를 고칠 곳으로 열면 그림체·얼굴이 바뀌어서 얼굴·귀는 빼고 연다)에서 머리카락(hair-ponytail-<모자>-<색>, 꼬리가 모자 아래로 나온 낮은 묶음)과 모자를 떼어 쓴다. AI가 머리를 작고 낮게 다시 그려서 PONY_ALIGN으로 맨머리 그림의 눈·귀에 맞추고, 모자는 모자·피부·머리카락 색 분포(colorModel)로 고른다 (분홍 털모자·밀짚이 피부와 색이 비슷해 정한 색 규칙으로는 구멍이 났다). 키우면 방울이 그림 위로 잘려서 v7-layers는 그림 위에 여백 PAD 80을 붙여 일한다 (세로 문턱값은 모두 + PAD, hat-fit.cjs setCanvas). 모자를 쓰면 몸 조각에도 모자 가림판을 씌운다 (머리카락을 숨긴 자리로 맨머리 피부가 베이지색 띠처럼 비쳤다). 다른 머리가 맨머리를 덮을 때는 가장자리 색을 번지게 칠하지 않고 안쪽 머리카락을 거울처럼 비춰 채운다 (coverScalp). 기본 모습이면 원래 me-*.webp 그림을 쓴다. 키는 기본 그림과 같게 맞추고(lib/avatar.ts avatarStand) 모자는 위로 더 나온다. HeavenLand 바깥 상자에 isolate를 줬다 (땅 그림 z-index가 HOME 창 위로 올라왔었다).
- HOME 관리자 판 (2026-12-01): 레벨 +1·+5, 경험치 +100, 포인트 +1,000, 처음부터. 관리자에게만 보인다 (lib/use-is-admin.ts가 is_admin RPC. Supabase가 없는 개발 서버에서는 보인다). 집·포인트 데모는 아직 이 기기 저장이라 관리자 판도 이 기기에만 쓴다.
- 왕초보 방안 (2026-12-01 관리자): HOME 맨 위 "오늘은 이것만"(app/(tabs)/HomeToday.tsx: 어제까지 고친 문장 → 하다 만 챕터 → 추천 순서 왕초보 첫걸음·선교·생활·비즈니스의 다음 단계 하나), 전도 현장 카드(/trip/cards, 챕터 카드에서 모음, 전도 수첩·선교 테마에서 연다), 거절 표현 듣기 퀴즈(/trip/quiz, lib/refusals.ts Claude 초안 12개, 끝나면 +50), 틀린 문장 다시 말하기(docs/sql/005_retry.sql retry_sentences, lib/retry.ts addRetry를 대화 교정·발표 검수에서 부르고 /retry에서 다시 말하면 done_at), 내 목소리 다시 듣기(서버 음성 인식으로 녹음한 대화 말풍선의 [내 목소리 듣기], 발표 결과의 재생 막대. 녹음은 그 화면의 메모리에만 있고 떠나면 버린다). 말하기(Step 3) 화면은 브라우저 음성 인식과 녹음을 동시에 쓰면 휴대폰에서 마이크가 부딪칠 수 있어서 아직 넣지 않았다.
- 왕초보 생존 문장 (2026-12-01): PT 생활 일본어 맨 앞 "왕초보 첫걸음" 챕터(life-survival, 상황극·대본), 대화 화면 힌트 카드의 "못 알아들었으면" 3문장(lib/survival.ts). tutor.md [규칙]에 다시 말해 달라면 더 짧고 쉽게 다시 말하기. 새 챕터는 Supabase에 002_seed.sql을 다시 실행해야 앱에 나온다.
- 대화 화면 촘촘하게 (2026-11-30 관리자: 한 번 주고받을 때마다 스크롤했다): 힌트 카드는 접어 두고 마이크 위 [힌트 보기] 띠로 연다(상대가 마지막에 말했을 때만). 대화 화면만 일본어 18px, 발음·뜻 16px, 말풍선 여백·마이크(64px)를 줄였다. 배우기·말하기 화면은 그대로. 누르는 버튼은 48px 그대로.

## 관리자 화면 (Step 6) 메모
- 2026-11-30 관리자 결정으로 Step 5의 Supabase 확인보다 먼저 만들었다. 저장 확인은 Supabase 연결 뒤에 한다.
- 관리자 = 앱에서 아이디로 가입한 회원 + admins 표 (docs/sql/003_admin.sql, 넣는 법은 docs/SUPABASE-SETUP.md 5. Step 7 전에는 대시보드에서 만든 이메일 계정이었다). 비밀 키는 쓰지 않는다. 확인은 화면(lib/admin.ts getAdminState)·API·DB(is_admin, RLS) 세 번. 익명 사용자는 admins에 있어도 관리자가 아니다.
- 주소: /admin, /admin/login, /admin/chapters/[id], /admin/new/[themeId]. 편집 화면은 app/admin/ChapterEditor.tsx. 관리자 화면은 getAdminState 안의 connection()으로 요청 때마다 그린다 (Supabase가 없으면 새 챕터 id의 randomUUID에서 미리 만들기가 멈췄다).
- 저장은 DB 함수 admin_save_chapter 한 번 (챕터·카드·상황극, 목록에 없는 카드는 지움, 카드 순서 = 화면 순서). 저장 뒤 revalidateTag("content", { expire: 0 }) (Route Handler라 updateTag는 못 쓴다).
- AI 초안: docs/prompts/draft.md, claude-sonnet-5-5 effort medium (lib/tutor.ts runDraft, 답 길이 12,000·16,000, 120초). 결과는 목록에 "AI 초안"으로만 들어가고 [저장]을 눌러야 저장된다. 잠금 챕터는 버튼이 없고 API도 403. 다듬기는 lib/admin.ts tidyDraftCard, 검사는 checkCard (말하기 판정 100% 일치, 빈칸, 한글·숫자, 일요일 예배).
- 읽기·발음 채우기(/api/admin/fill): 문장은 바꾸지 않는다. 읽기·발음은 사전(describeJa), 뜻은 check.md의 user_ko (이 교회 용어: 過越祭=유월절, バプテスマ=침례, 安息日=안식일). 잠금 챕터에서도 쓴다.
- Supabase 값이 없는 개발 서버는 "미리 보기 모드"(샘플 데이터, AI 시험 가능, 저장 501). 배포(production)에서 Supabase가 없으면 관리자 화면은 닫힌다.
- 관리자도 /login으로 로그인한다 (/admin/login은 /admin으로 보낸다). 로그인·로그아웃 뒤에는 화면 전체를 새로 연다 (window.location).

## 가입과 로그인 (Step 7) 메모
- 2026-12-01 관리자 결정: 아이디·닉네임·비밀번호 + 가입 코드. 실명·이메일·전화번호는 받지 않는다. 하루 AI 횟수 제한은 없다.
- Supabase는 아이디 로그인이 없어서 lib/login-id.ts가 아이디를 `아이디@nihongo-talk.local`(받을 수 없는 주소)로 바꿔 signUp·signInWithPassword에 넘긴다. 대시보드에서 Confirm email을 끄고(가입하자마자 로그인), 익명 로그인도 끈다. 도메인을 바꾸면 004_members.sql 트리거도 바꾼다. 이 주소로 가입되는 것을 진짜 Supabase에서 확인했다 (2026-12-01).
- 가입 코드: docs/sql/004_members.sql. auth.users BEFORE INSERT 트리거(nt_check_new_user)가 user_metadata의 invite_code를 invite_code 표의 sha256과 비교하고, 아이디 모양·닉네임 길이·익명 여부를 본 뒤 invite_code를 지워 저장한다. AFTER INSERT 트리거가 members에 아이디·닉네임을 넣는다. 코드가 틀리면 Supabase는 "Database error saving new user"만 주므로 화면은 "가입 코드가 맞지 않아요"로 안내한다 (lib/auth-messages.ts). 앱을 거치지 않은 가입도 코드 없이는 안 된다. 그래서 proxy·API는 "익명이 아닌 로그인"만 확인한다 (DB를 다시 읽지 않는다).
- 처음 코드는 SQL Editor에서 set_invite_code_from_dashboard, 그 뒤로는 관리자 화면(admin_set_invite_code). 코드는 해시만 저장해 다시 볼 수 없다.
- 초대 링크 (2026-12-25 관리자: 같이 가는 6명이 코드를 넣지 않고 바로 가입하게. 코드를 없애면 주소를 아는 누구나 AI를 써서 링크로 정함): `/signup#code=…` (lib/invite-link.ts). # 뒤는 서버로 가지 않아 기록에 남지 않는다. 가입 화면은 코드 칸을 숨기고 "초대 링크로 들어왔어요"를 보여 주며, 코드가 틀리면 칸을 다시 보여 준다. 확인은 그대로 DB 트리거. 관리자 화면 가입 코드 카드: 새 코드를 정하면 바로 링크, 아니면 "초대 링크 만들기"에 지금 코드를 넣어 만든다([링크 복사][카톡 등으로 보내기]). 안드로이드 앱 안 브라우저에서 크롬으로 넘길 때는 intent에 #을 실을 수 없어 ?code=로 넘긴다(InAppBrowserNotice). 다 가입하면 코드를 바꿔 링크를 끝낸다. 2026-12-26 관리자("초대코드 보내는게 안 보여": 관리자 화면 맨 아래에 있었고 앱 안에 입구가 없었다): 관리자 화면 맨 위에 "초대 링크 보내기"(MembersPanel InvitePanel, #invite. 지금 코드를 넣으면 링크, [카톡 등으로 보내기]가 주요 버튼, 코드 바꾸기는 접어 둠), MY 맨 위에 관리자에게만 [초대 링크 보내기 · 관리자 화면] 카드(app/(tabs)/my/MyTopCards.tsx). 같은 날 단어장도 MY 맨 위 금빛 큰 카드(담은 말·외우는 중 수)로 올렸다. 초대 링크 주소는 늘 공개 주소 https://nihongo-talk-three.vercel.app (lib/invite-link.ts PUBLIC_ORIGIN, 개발 서버만 그 주소): 관리자가 …-dash-board2.vercel.app으로 앱을 열고 링크를 만들었더니 친구에게 Vercel 로그인이 떴다 (그 주소들은 배포 보호로 Vercel 회원만 열린다). 도메인을 바꾸면 PUBLIC_ORIGIN도 바꾼다.
- 비밀번호를 잊으면 관리자 화면 회원 목록의 [비밀번호 새로 정하기] (admin_set_member_password: is_admin 확인, extensions.crypt bf로 auth.users.encrypted_password를 바꾸고 그 회원의 auth.sessions를 지운다). 비밀 키 없이 하는 방법이라 공식 Admin API가 아니다. 진짜 Supabase에서 처음 쓸 때 그 회원이 새 비밀번호로 로그인되는지 확인한다.
- 화면: /login, /signup (components/auth/AuthFields.tsx), MY의 내 계정(app/(tabs)/my/MyAccount.tsx: 아이디·닉네임, 비밀번호 바꾸기 updateUser, 로그아웃), 관리자 화면 아래 MembersPanel(가입 코드, 회원 목록).
- 로그아웃하면 이 기기의 단어장 사본(nt_wordbook_v1)을 지운다 (lib/wordbook.ts forgetLocalWords: 다음 사람 계정으로 옮겨지지 않게). 로그인 전에 이 기기에 쌓인 단어장은 처음 로그인한 계정으로 옮겨진다 (원래 있던 syncOnce). 천국의 집·전도 데모(nt_heaven_demo_v1)는 기기에 그대로 남는다.
- SQL 시험: PGlite에 auth.users(is_anonymous, raw_user_meta_data, encrypted_password)·auth.sessions·extensions.crypt 흉내를 만들어 001~004를 여러 번 실행 (56개 통과, 2026-12-01). 화면 시험은 가짜 Supabase 주소(https://localhost:9)로 개발 서버를 켜서 잠금·이동·입력 확인만 봤다. 진짜 가입·로그인은 Supabase 연결 뒤에 본다.
- 관리자가 챕터를 더하거나 지우면 scripts/check-supabase.ts의 콘텐츠 줄 수는 샘플과 달라도 된다 (비어 있지 않으면 통과). 이 스크립트는 003 권한도 본다.

## 마무리와 내 기록 (Step 8) 메모
- docs/sql/007_records.sql: talk_sessions(대화를 마칠 때 한 줄: 보낸 말 수, 힌트·한국어 옮기기 없이 혼자 말한 수, 교정 수, 목표, AI 총평·다음에 해 볼 것. 대화 전문·음성은 저장 안 함) + daily_activity.speak_score_sum/count와 bump_speak_score(말하기 판정 점수 0~100). 교정 문장은 따로 mistakes 표를 만들지 않고 retry_sentences(005)를 쓴다. PGlite 시험 9개 통과 (내 줄만, 다른 계정으로 쓰기 막힘, 수정 막힘, 점수 합).
- 저장: lib/records.ts. TalkClient는 리포트를 받을 때 한 번만 saveTalkSession (리포트가 실패해도 숫자는 저장). 힌트·첫 문장·고친 문장 따라 말하기로 보낸 말은 aided. SpeakPractice는 판정마다 recordSpeakScore.
- 화면: MY → 내 기록 (/my/records): 실력 지표 3개(말하기 일치율 주별 4주, 혼자 말한 비율·한 대화에서 말한 수는 최근 대화 5번과 그 전 5번), 최근 대화 리포트(지우기), 최근 교정 5개, 챕터별 진도. 오늘 날짜는 화면을 연 뒤 정한다 (미리 그릴 때 new Date()를 쓰면 Next.js가 막는다).
- 전도 포인트 (2026-12-01 관리자 확인): 용기 +1마다 +100, 인도 +1마다 +500이 자동으로 들어간다. 라인 교환 단계에서 거절당하면 용기만 오르고 포인트가 없던 것을 고쳤다. 12시간 뒤 같은 사람을 다시 인도하면 +500은 들어오지만 인도 수(마을 주민)는 같은 사람이라 늘지 않는다.

## 복습 일정·듣기 연습 (2026-12-04) 메모
- 복습 일정: docs/sql/008_review.sql (words·retry_sentences에 review_stage·due_at. 2026-12-04 Supabase에 적용함). 계산은 lib/review.ts nextReview: 맞히면 1·3·7·14·30일 뒤, 다섯 번 다 맞히면 끝(단어 status known, 문장 done_at), 틀리면 처음 단계로 내일. 날이 안 된 것은 맞혀도 단계가 오르지 않는다. 새 단어는 담은 다음 날, 새로 고친 문장도 다음 날(due_at 기본값)부터.
- 단어: lib/wordbook.ts reviewWord, /words/review는 오늘 복습할 날이 된 말만 (없으면 "오늘 복습은 끝났어요"와 [그래도 외우는 중인 말 모두 보기]), 버튼은 [몰랐어요 (내일 다시)] [알았어요]. 틀린 문장: lib/retry.ts loadRetry가 due_at이 지난 것만, markRetryDone(row)이 다음 단계로. HOME "오늘은 이것만": 고친 문장 → 복습할 말 → 챕터 순서.
- 듣기 연습: 대화 화면 ⚙의 [듣기 연습 (자막 가리기)] (lib/prefs 키 nt_talk_listen). 켜면 상대 말풍선의 일본어·발음을 가리고 [자막 보기]로 연다. 해석·듣기 버튼은 그대로.
- 관리자 화면 카드 [순서만 보기]: 카드 한 줄씩(번호·일본어·뜻), ↑↓와 "번호 → [옮기기]"로 원하는 자리로 (ChapterEditor OrderList). 발표 원고 순서도 카드 순서를 따른다.
- 로그인 없이 화면을 보는 개발 서버: .claude/launch.json의 nihongo-talk-preview (Supabase 값을 비워 미리 보기 모드, 샘플 데이터). 시험한 뒤 브라우저 localStorage의 nt_wordbook_v1 같은 시험 값은 지운다 (정식 서버로 로그인하면 계정으로 옮겨진다).

## 앱 아이콘·5분 스피치 1편 순서 (2026-12-04) 메모
- 앱 아이콘: scripts/app-icon/gen.mjs가 시안 3장(art/app-icon/icon-bubble·me·house.png, 약 $0.15)을 그리고, apply.mjs <이름>이 app/icon.png(512)·app/apple-icon.png(180)·app/favicon.ico(48, ICO 속 PNG는 RGBA여야 Next.js가 읽는다)를 만든다. 지금은 bubble(말풍선 둘 + 벚꽃). proxy.ts matcher에서 icon.png·apple-icon.png를 빼 로그인 전에도 보인다. 홈 화면 설치(PWA manifest)는 Step 9.
- 5분 스피치 1편 순서 (관리자가 정함): 주제 소개(s33) → 매일 듣는 재앙 소식(s34) → 재앙의 종류(s1) → 누구에게나(s2) → 닥치면 어떻게 살까(s35) → 성경이 알려 준다(s4) → 노아(s5~s8) → 정리(s12) → 오늘날 구원의 장소는(s36) → 불 재앙 예언·시온(s13~s17) → 시온에서 어떻게(s37) → 유월절 설명(s18~s32). 롯(s9~s11)과 s3은 뺐다. lib/sample-data.ts SPEECH1_ORDER가 순서를 정하고, Supabase에도 같은 순서로 넣었다 (s33~s37은 관리자 요청 문장, 일본어는 Claude 초안, 판정 100%).

## 전도바인더 기본판 (2026-12-05) 메모
- 관리자가 준 전도바인더(대본 36문장 + 쪽 사진 7장)로 PT 선교 챕터 "5분 스피치 1편 기본 · 재앙과 유월절 (바인더)"(mission-speech-basic, 잠금)를 만들었다. 대본 문장은 그대로(손글씨는 무시), 성경 구절은 바인더에 적힌 부분만·책 이름은 줄이지 않음. 쪽 사진의 한국어 발음 줄 중 대본에 없는 13줄은 Claude가 일본어로 옮겨 카드로 더함(s37~s49, 관리자 결정: ① s37에 戦争 ② s45에 言う만 고침, s44는 바인더 그대로). 뜻이 같은 줄은 대본 문장만 쓴다. 순서는 lib/sample-data.ts SPEECH_BASIC_ORDER. Supabase에도 넣었다 (확인값 일치).
- 바인더 그림: art/binder/src(원본, git에 안 올림) → scripts/binder/clean.mjs가 한국어 발음 줄을 지워 public/binder/speech-basic/p0~p6.webp를 만든다. 단색 바탕은 주변 색으로 채우고(흰 바탕은 solid), 그림 위 글자 2곳은 OpenAI 이미지 편집(gpt-image-2.6-sunburst, 결과는 art/binder/work/ai-*.png에 두고 다시 돌려도 돈이 들지 않음, 약 $0.15)으로 채웠다. /binder/ 그림은 로그인해야 보인다(교회 자료).
- 배우기+말하기 한 화면 (관리자 결정, 이 챕터만): lib/binder.ts가 카드마다 확대할 쪽·부분(원본 1968×2784 좌표)을 정하고, learn·speak 주소 모두 speak/BinderPractice.tsx → SpeakPractice binder 모드. 문장마다 확대 그림(누르면 쪽 전체) → ① 한글 발음 보며 따라 읽기 → ② 한글 발음 없이 읽기 → 다음. 부연 설명은 넣지 않는다(관리자: 뉴스 인용·구절 전문은 그림 그대로). 마무리 인사(s33~s36)는 그림 없이 글자만.
- 쪽별 연습 (2026-12-05 관리자: "54문장이 한꺼번에 있으니 힘들다. 페이지별로"): speak/BinderPages.tsx가 쪽 목록(표지·1쪽…·마무리 인사 8묶음) → 그 쪽 전체 그림 → 문장마다 ①② → "이 쪽 끝내기" → [다음 쪽]. 끝낸 쪽은 이 기기 localStorage nt_binder_pages_v1, 진도 learn_index는 아직 안 끝낸 첫 쪽의 첫 문장, 모든 쪽을 끝내면 learn_done·speak_done. 쪽 묶음은 BinderPractice가 카드 그림의 쪽으로 정한다. ②는 [② 건너뛰고 다음 문장으로]로 건너뛸 수 있다 (①을 통과한 뒤나 ②를 하는 중, 2026-12-05 관리자). 1쪽의 「日本では地震が多いですよね？」(s38)는 무례하게 들릴 수 있어 뺐다 (관리자, Supabase에서도 지움). 하마스·이스라엘 전쟁 문장(s37)도 뺐다 (2026-12-06). 1쪽은 「核戦争、テロ、地震」(s4)로 끝나 2쪽 「コロナのような伝染病…」(s5)로 이어지고, 「聖書でその答えを探してみましょう」(s7)는 2쪽 마지막 문장이다 (2026-12-06 관리자, Supabase 순서도 같음).
- 쪽별 낱말·퀴즈 (2026-12-06 관리자): 쪽마다 주요 낱말 4~8개(w6~w54, Claude 초안, 관리자 확인 전, 말하기 판정 54개 모두 100%). 어느 쪽 낱말인지는 lib/binder.ts wordPages. 낱말이 많아져 sort_order는 낱말 1~54, 문장 55~ (SPEECH_BASIC_WORD_ORDER). 쪽 전체 화면에 "이 쪽 낱말"(누르면 듣기, ★단어장). 퀴즈는 speak/BinderQuiz.tsx: 5문제(낱말 듣고 뜻 고르기 2 → 낱말 보고 읽기 1 → 문장 듣고 뜻 고르기 1 → 문장 보고 읽기 1, 읽기는 30자 이하 문장만, 음성 인식이 없으면 듣기 문제로). 틀린 문제는 끝에 한 번 더(점수는 처음 것), 끝내면 +50(heaven binderQuiz), 쪽별 최고 점수는 이 기기 nt_binder_quiz_v1. 쪽 연습을 마치면 [이 쪽 퀴즈] → 퀴즈 결과에서 [다음 쪽], 쪽 목록 오른쪽에도 [퀴즈]. Supabase에도 낱말과 순서를 넣었다 (확인값 일치).
- 일반 배우기 카드도 자동 듣기 (2026-12-24 관리자): LearnCards가 카드가 나오면 한 번 listenItem (지난번 본 곳을 읽은 뒤부터). 바인더와 같은 설정 하나 nt_card_autoplay (components/AutoplaySwitch.tsx useCardAutoplay, 카드 아래 스위치). [이전]/[다음]에서 primeSpeech.
- 공부 방법 고르기·자동 듣기 (2026-12-18 관리자: "처음 듣기 안 눌러도 소리 나오게, 단어는 하나씩, 단어로 볼 사람·문장으로 볼 사람 고르게"): 쪽 전체 화면에서 [낱말부터 하나씩](speak/BinderWords.tsx: 낱말 카드 한 장씩, 그 낱말이 든 이 쪽 문장, 다 보면 [이 쪽 퀴즈][문장 읽기]) 또는 [문장 바로 읽기]를 고른다. 고른 방법은 이 기기 nt_binder_mode, 지난번 방법에 금빛 테두리. 낱말이 나오거나 문장 확대가 끝나면 ① 단계에서 한 번 저절로 들려준다(② 발음 없이 읽기는 들려주지 않음). 끄는 스위치는 쪽 전체 화면(nt_binder_autoplay). 휴대폰이 조금 뒤 나는 소리를 막지 않게 버튼을 누른 순간 lib/speech.ts primeSpeech로 소리 없는 읽기를 해 둔다.
- 한 카드에 한 문장 (2026-12-24 관리자: "2문장이라 초보한테 힘들어"): 두 문장이던 s2·s19·s36을 나눠 뒤 문장을 s50·s51·s52로 바로 뒤에 둔다 (SPEECH_BASIC_ORDER). 표지 두 줄은 줄마다 그림 자리(s2·s50), s51은 s19와 같은 구절 그림. 얇은 띠에서 그림이 위로 밀려 보여서 BinderFigure 테두리를 border → ring으로 바꿨다 (border가 안쪽 크기를 줄여 % 위치가 어긋났다). 다른 선교 챕터 9개의 두 문장 카드 17개도 같은 날 나눴다: lib/sample-data.ts CARD_SPLITS(앞 문장은 원래 id, 뒤 문장은 새 번호로 바로 뒤, 뒤 카드들은 한 칸씩 밀림). 상황극 첫 문장(mission-followup-s1, mission-baptism-s8)은 대화를 시작할 때 SPLIT_NEXT로 뒤 문장과 이어 말한다(talk/page.tsx). 영생의 길 녹음 구간도 나눴다(s36~s39). Supabase는 docs/sql/011_split_cards.sql. 새 카드를 넣은 뒤 캐시 때문에 앱에 안 보이면(최대 1시간) 다시 배포하거나 관리자 화면에서 아무 챕터나 [저장]한다 (2026-12-24: 배포 뒤에 Supabase를 넣었더니 천국 가족 챕터가 안 보였다).
- 마음대로 옮기기 (2026-12-11 관리자): 바인더 연습 카드 맨 위 [‹ 이전] 번호 [다음 ›]와 [① 따라 읽기][② 발음 없이]로 통과하지 않아도 문장·단계를 오간다 (SpeakPractice BinderStepNav, goTo). 연습·퀴즈·쪽 전체 화면 위에 [‹ 앞 쪽][뒤 쪽 ›] (BinderPages PageNav). [이 쪽 끝내기]는 그대로 마지막 문장에서.
- 줌인 (관리자: "확대하는 느낌으로 줌인 하듯이"): components/BinderFigure.tsx zoomIn. 문장마다 쪽 전체를 0.6초 보여 준 뒤 1.2초 동안 그 부분으로 확대하고, 확대가 끝나면 읽을 문장이 나타난다(SpeakPractice zoomedId). 움직이는 동안만 px, 끝나면 %로 돌아간다. 쪽 전체 카드는 확대하지 않고, 움직임 줄이기 설정이면 바로 끝 모습. 가로로 긴 띠는 "전체 보기" 표를 그림 아래에 둔다.
- 발표: SPEECH_TOPICS 맨 앞이 "1편 기본 (바인더)"라 전도 거리 발표 기본 주제도 이것. 녹음 발표는 시간 제한을 보이지 않고 [발표 끝]까지 녹음(안전 한도 20분, 24kbps 약 3.6MB, 4MB 넘으면 화면이 안내). 성경 구절 판정을 위해 lib/reading.ts READING_FIXES에 主の過越·出エジプト·祝祭の都·一節·八節·十節을 더했다 (281문장 모두 100%).

## 전도 순서 챕터 (2026-12-05) 메모
- 관리자: "앱의 1차 목표는 발표 부탁 → 바인더 발표 → 바로 교회로 안내하거나 연락처 교환·약속 → 시온에서 유월절을 함께 지키자며 침례 권면". 선교 테마 챕터 목록은 lib/mission-path.ts의 챕터를 "전도 순서대로"(단계 표시 ①~④) 먼저, 나머지를 "더 배우기"에 보여 준다. 순서는 chapters.sort_order (전도 순서 1~8, 더 배우기 20~26).
- 새 챕터: mission-followup "다시 연락해 약속 잡기"(잠금: 過越祭 문장이 있어서, 300문장 LV23 A·LV15·LV16, 이름 ヘレン → 예시 キム) · mission-meetup "약속 확인하고 교회로 안내"(LV23 B·LV15·LV17·LV3). 침례 권면은 "유월절 함께 지키기와 침례 권면"으로 바꾸고 LV19 유월절, 5분 스피치 2·3편, LV17 문장과 망설일 때 하는 말(Claude 초안 3문장)을 더했다 (순서 BAPTISM_ORDER, 상황극 첫 문장 s8). 天の母 문장은 넣지 않았다(관리자 결정). Claude 초안 문장은 source "Claude 초안", 관리자 확인 전.
- 대본: docs/scripts/mission-followup.md·mission-meetup.md (각 3개), mission-baptism.md (4개). 시험: 336문장 판정 100% (今お時間·明日車で 읽기 고침), 세 상황극 첫 답 정상.
- 튜터 입력 chapter_items 한 줄 한도를 200 → 300자로 (lib/tutor-schema.ts, 긴 스피치 문장 "일본어 [읽기] (뜻)"이 넘었다).
- Supabase에는 바뀐 세 챕터의 카드·상황극, 선교 챕터 순서, 침례 권면 제목만 넣었다 (다른 챕터는 관리자 수정을 지키려고 건드리지 않음, 확인값 일치).

## 처음 안내·로그인 화면 (2026-12-11) 메모
- 관리자 QA(엄마에게 링크를 보냄): 카톡 안 브라우저는 마이크가 막히고, 마이크 허락 창을 처음 보면 '차단'을 누르기 쉽고, 글자 크기는 MY 안에만 있었다.
- 처음 안내 /welcome (app/welcome/WelcomeClient.tsx): ① 글자 크기(미리 보기 카드) ② 소리(듣기, 듣기 속도) ③ 마이크(허락 창 모양을 먼저 보여 주고 「こんにちは」로 확인, 막히면 갤럭시·아이폰별 푸는 순서) ④ 아래 메뉴 5개 소개 → [시작하기](왕초보 첫걸음) / [먼저 HOME 둘러보기]. 단계마다 [안내 건너뛰기]. MY의 [처음 안내 다시 보기]로도 연다.
- 처음 로그인 때만 (관리자 결정): 마치거나 건너뛰면 lib/welcome.ts가 계정 user_metadata.welcome_done = true(updateUser 뒤 refreshSession)와 이 휴대폰 쿠키 nt_welcome_done(1년)에 적는다. proxy.ts가 로그인한 회원 중 둘 다 없는 사람의 화면 주소(GET, API·파일 아님)를 /welcome?next=로 보낸다 (refreshSession이 getClaims의 user_metadata로 welcomeDone을 준다). 이미 가입한 회원도 다음에 들어올 때 한 번 본다. Supabase가 없으면 보내지 않는다.
- 로그인·가입 화면 맨 위에 글자 크기(components/settings/FontSizePicker.tsx compact, MY와 같은 부품)와 앱 안 브라우저 안내(components/InAppBrowserNotice.tsx: 카톡은 kakaotalk://web/openExternal?url=, 다른 안드로이드 앱은 intent://…;package=com.android.chrome, 아이폰 다른 앱은 ⋯ → Safari로 열기 안내 + 주소 복사). 로그인 화면은 "처음이세요? [가입하기]"를 폼 위로 올렸다.
- 듣기 속도 버튼은 components/settings/SpeechRatePicker.tsx (MY와 처음 안내).


## 음성 읽기·대화 속도 (2026-12-13) 메모
- 관리자 요청: 何를 엉뚱하게 읽음, 발음 검수, 대화 중 Failed to fetch, 문맥에 안 맞는 답, 느린 답.
- 음성 읽기: lib/speech.ts speakJa(text, ruby). 후리가나(ruby)가 있으면 한자 대신 화면에 단 읽기(히라가나)를 넘긴다 (모든 듣기 버튼에 카드·단어장·AI 말의 ruby를 넘김). lang은 늘 ja-JP, 음성은 고른 일본어 음성. ruby가 없을 때만 SPEECH_FIXES를 쓴다.
- 발음 검수: `node scripts/pron-audit/run.mjs` (사전 비교, 무료) / `--audio --yes` (윈도 일본어 음성 Haruka로 WAV를 만들고 gpt-transcribe로 받아써서 비교, 436개 약 21분 ≈ $0.1). jiti로 lib/ 코드를 그대로 쓴다 (server-only는 empty.mjs로 바꿔 연다). 결과는 scripts/pron-audit/report.md, 받아쓰기는 .cache(git 제외)에 남아 다시 돌려도 돈이 들지 않는다. 2026-12-13 결과: 넘기는 글과 바른 읽기가 다른 것 0개, 소리 비교 11개가 90% 미만이었으나 받아쓰기 쪽(杉越祭, 十分, 낱말 하나의 끝소리)으로 보인다. 한자 그대로 넘기면 틀릴 수 있던 것은 80개(何です·過越祭·箱舟 등).
- Failed to fetch: Vercel 기록(무료는 1시간만 남음)에 7일 동안 함수 오류·시간 초과가 없었다. 서버 시간 초과는 504 응답이라 fetch가 던지지 않으므로, 휴대폰 연결이 기다리는 동안 끊긴 것으로 본다. 그래서 TalkClient의 postJson·streamTalk가 연결 끊김(TypeError)이나 502~504면 0.7초 뒤 한 번만 다시 하고, 그래도 안 되면 "인터넷 연결이 잠깐 끊겼어요" 안내. AI API에 maxDuration(talk 60, check·report·describe 30, transcribe 60, speech/review 120초)을 적었다.
- 답 스트리밍: /api/talk는 NDJSON(text → speak … → done, 다시 요청하면 reset, 실패는 error). lib/tutor.ts runTutorStream이 JSON을 받는 대로 readPartialJsonString으로 reply_ja·reading을 꺼내고, 서버는 문장이 끝날 때마다(。！？) 읽기를 speak로 보낸다. 화면은 speakJaQueued로 첫 문장부터 이어 읽고, 다 받기 전 상대 말을 말풍선에 먼저 보여 준다. 상대가 학습자 카드 문장을 말하면 보여 주기 전에 막고 다시 요청한다.
- 교정과 답을 함께: 일본어로 말하면 /api/talk/check와 /api/talk를 동시에 보낸다(TalkClient startTalk, 열기 전 소식은 모아 둠). 고칠 곳이 없으면 미리 받은 답을 열고, 고칠 곳이 있거나 선생님 카드면 abort(서버도 request.signal로 Claude 호출을 멈춘다). 교정은 원래도 가장 가벼운 claude-haiku-5-5 + effort low.
- 프롬프트 캐시: 시스템 프롬프트와 튜터 입력 앞부분(상황·목표·대본·챕터 문장, <recent_messages> 앞까지)에 cache_control ephemeral. 튜터 입력은 약 1만 토큰이고 둘째 말부터 거의 다 캐시 읽기($0.01/MTok)다.
- 응답 시간 (개발 서버, 카페·유월절 거절 대화 6번 평균, 화면에서 상대 말을 읽기 시작할 때까지): 고치기 전 7.5초(교정 1.5초 뒤 답 6초) → 동시 호출·스트리밍 5.8초 → 캐시까지 4.8초.
- 문맥: 튜터에게 보내는 대화를 10 → 40개(TALK_RECENT_MESSAGES). tutor.md 처리 단계 3에 "학습자의 마지막 말(user_text)에 먼저 자연스럽게 답한 뒤 장면 목표로 이끈다", 9에 "정해진 반응은 부탁·초대의 결과일 뿐, 같은 거절 말을 되풀이하지 않고 다른 날·나중·라인을 물으면 그 물음에 맞게 답한다". buildGoalText도 거절이면 같은 뜻을 붙인다. 시험: 「後でなら大丈夫ですか？」 → 「あとでなら、考えてみます」, 「来週の土曜日はどうですか？」 → 「来週の土曜日ですね。いいですよ」.

## 발표 녹음 따라 하기 (2026-12-18) 메모
- 관리자가 준 "영생의 길 유월절" 발표 녹음(5분 28초)을 선교 "더 배우기" 챕터 mission-speech-eternal(잠금, 낱말 8·문장 35, sort_order 22)로 넣었다. 문장은 받아쓰기 그대로(過越祭만 바로 적음), 뜻·한글 발음·낱말은 Claude 초안. 절 번호(12:10·26:17·22:7 등)가 보통 성경과 달라도 녹음 그대로 둔다, 목소리를 앱에 넣어도 된다 (2026-12-18 관리자). Supabase에는 docs/sql/009_eternal.sql.
- 녹음: public/audio/eternal-life-passover.mp3 (로그인해야 열림). 문장별 [시작, 끝] 초는 lib/recordings.ts. whisper-1 낱말 시간으로 경계를 잡고, mp3를 구간대로 잘라 gpt-transcribe로 다시 받아써 35개 모두 그 문장만 들어 있는지 확인했다. 새 녹음도 같은 방법(약 100원).
- 재생은 lib/human-audio.ts playClip(오디오 요소 하나, 끝 지점은 타이머로 봄: requestAnimationFrame은 화면이 가려지면 멈춰 끝에서 안 멈췄다). listenItem(item)은 녹음 구간이 있으면 사람 목소리, 없으면 브라우저 음성. 배우기·말하기 카드의 [듣기]가 이것을 쓴다(ListenControl human).
- 따라 하기 화면 /chapters/[id]/shadow (ShadowClient): 듣기(빠르기 0.75/0.9/1, 1번·3번 반복, 자막 모두/일본어만/가리기) → 원본 길이만큼 "지금 따라 말해 보세요" 틈 → 다음 문장으로 이어서(선택) → 내 목소리 녹음해 원본과 비교(메모리에만, 문장을 넘기면 안 보임). 배우기 화면 위 바로가기, 말하기를 마치면 [녹음 따라 하기], 발표 주제(SPEECH_TOPICS)에도 "영생의 길 유월절".
- 성경 말투 읽기를 판정(READING_FIXES)과 후리가나(FIXED_WORDS)에 더했다: 御言葉 みことば, 御心 みこころ, 主の祭り·主よ しゅ, 世々 よよ, の民 たみ, あなた方 あなたがた, られた方 かた, 一章 いっしょう, 過越(祭 없이) すぎこし. 카드 426개 모두 판정 100%.
- 천국 가족과 지상 가족 (2026-12-24): 관리자가 붙여 준 WATV 외국어 교육 [일본어 261224] 원고(「この時間は…」부터, 위 메뉴 글자는 뺌)를 mission-heaven-family(잠금, 낱말 8·문장 88, sort_order 23, 발표 주제에도)로 넣었다. 한 카드에 한 문장(두세 문장 성경 구절은 나눔), 책 이름은 줄이지 않음(ヘブ → ヘブライ人への手紙 등), 「（わたしたちの母）」 대답은 카드로, 「（聖霊）」는 뺌, 일본어와 뜻이 다른 한국어 두 개(…いるかどうか調べてみましょう)는 일본어에 맞춤. 霊の母 문장이 있다(관리자가 넣어 달라 함). 읽기 고침: 聖所 せいじょ, 相続人 そうぞくにん, 八章 はっしょう, 全能の主 しゅ. Supabase는 docs/sql/010_heaven_family.sql (바인더 나눔도 함께, 앱 배포와 같이 넣는다).
- 사용자 리뷰 2차와 26초(단어 암기 앱) 벤치마킹, 다음 개선 계획은 docs/REVIEW-2026-12-18.md 6~8.

## 오늘의 한 문장 (2026-12-25) 메모
- 관리자: "첫 홈 화면에 하루 한 문장 마스터할 수 있게 계속 보여주면 좋겠다", 사람마다 자기 순서로, 바인더 "재앙과 유월절" 문장도 넣는다.
- 순서: app/(tabs)/page.tsx dailyPool (전도 순서 챕터 lib/mission-path.ts의 문장, 챕터 순서·카드 순서, 낱말 제외, 샘플 기준 124개). 후리가나 사전을 읽어서 "use cache"(콘텐츠와 같은 cacheTag)로 감쌌다 (안 감싸면 HOME 미리 만들기가 빌드에서 막힌다). next.config.ts에 "/"·"/today" 사전 포함.
- 화면: app/(tabs)/HomeDaily.tsx ("오늘은 이것만" 아래, 주요 버튼은 위 하나라 이 카드 버튼은 보조 모양). 연습은 /today?id= (app/today/DailyPractice.tsx: SpeakPractice binder 모드, 그림 없음, 저절로 듣기, [② 건너뛰고]는 숨김 binder.skipSecond false). ①·②를 모두 통과해야 마스터 (SpeakPractice onFinished가 통과한 "id#0"·"id#1"을 넘긴다).
- 저장: lib/daily-sentence.ts (이 기기 localStorage nt_daily_sentence_v1: done·lastDay·lastId). 아직 마스터하지 않은 첫 문장이 오늘 문장, 마스터한 날은 그 문장을 ✓로 계속 보여 주고 다음 날 다음 문장. 쉬어도 건너뛰지 않고, 다 마치면 처음부터 다시. 처음 마스터한 문장만 +50 (heaven daily).

## PT 정리 (2026-12-25) 메모
- 관리자: "초단기 선교에 필요한 것과 본격적인 성경 공부 발표를 나누고, 비즈니스 일본어나 이전 부분은 일단 없애 줘". PT 첫 화면은 lib/pt-sections.ts의 두 묶음만: "선교 일본어"(0 왕초보 첫걸음 → 1 첫 만남·발표 부탁 → 2 바인더 발표 → 3 유월절 이야기(초대) → 4 교회 가는 길 → 5 라인 교환·약속 → 6 다시 연락 → 7 약속 날 만남 → 8 유월절과 침례, 목록 순서대로 위에서 아래로)와 "발표"(천국 가족과 지상 가족, 영생의 길 유월절). 왕초보 첫걸음을 0번으로 둔 것과 아래 탭 5개를 그대로 둔 것은 관리자가 골랐다.
- 숨긴 것: 생활(왕초보 첫걸음 빼고)·비즈니스 테마, 카페에서, 예배와 기도 설명, 5분 스피치 1·2·3편·마무리 멘트(발표 주제 SPEECH_TOPICS에서도 뺌), 우리 교회 성경진리. 화면에서만 숨겼고 Supabase 문장은 그대로다. 다시 꺼내려면 pt-sections.ts에 챕터 id를 넣는다. 관리자 화면에는 모두 그대로 보인다.
- 주소는 전과 같은 /themes/<묶음 id> (mission, speech). /themes/life·business는 /pt로 보낸다. 레슨 화면의 [← 뒤로]는 ptBackHref·ptBackLabel(그 챕터의 묶음). HOME "오늘은 이것만" 추천 순서와 내 기록의 챕터별 진도도 이 묶음 순서다. 묶음 순서는 chapters.sort_order가 아니라 이 목록이 정한다.

## 챕터 첫 화면: 단어·문장 공부와 시험 (2026-12-26) 메모
- 관리자 요청 순서: "단어·문장 나눠 공부·시험" → "따로 빼지 말고 챕터 안에서, 바인더는 페이지별로" → "발표 챕터도 쪽별로" → "챕터를 누르면 이 화면이 먼저 뜨게, 여기서 단어·문장, 공부·시험을 나눠 고르게". 처음 만든 선교 일본어 전체 화면(/pt/drill)은 없앴다.
- 주소 /chapters/[id]/drill (lib/pt-sections.ts chapterHomeHref)가 챕터 첫 화면이다. PT 챕터 목록·내 기록 챕터별 진도에서 챕터를 누르면 여기로 온다. HOME "오늘은 이것만"은 그대로 배우기·말하기·대화로 바로 간다. 배우기·말하기·녹음 따라 하기 화면 맨 위 [←]는 "챕터 처음으로"(이 화면), 끝났을 때 [챕터 목록]은 그대로 묶음 목록. AI 대화·발표 연습 화면 위 [←]는 그대로 묶음 목록.
- 바인더 챕터는 이 화면이 없다 (2026-12-26 관리자: "첫 화면 없애고, 쪽에 들어가면 그 위에서 단어·문장, 공부·시험"): chapterHomeHref가 바로 쪽 목록(/learn, BinderPages)으로 보내고, 옛 /drill 주소도 그리로 redirect. 쪽을 누르면 쪽 화면 맨 위 [단어 | 문장] × [공부 | 시험](BinderPages PageModes). 단어 공부는 BinderWords(낱말 하나씩 + 그 낱말이 든 이 쪽 예시 문장), 문장 공부는 그림 보며 ①② 읽기(SpeakPractice), 시험은 DrillClient의 Test(export, 그 쪽 카드). 쪽 전체 보기·공부 방법 고르기 화면(overview)은 없앴다. 고른 단어/문장은 nt_binder_mode, 저절로 듣기 스위치와 [발표 연습]은 쪽 목록 아래. 쪽 퀴즈(BinderQuiz)는 그대로. 바인더 배우기·말하기 화면 위 [←]는 묶음 목록.
- 화면(drill/page.tsx + DrillClient.tsx): 챕터 제목 → ① 단어/문장 (그 챕터에 없는 종류는 흐리게) → ② 바인더 챕터는 쪽(모든 쪽 또는 표지·1쪽…·마무리 인사. 낱말은 lib/binder.ts wordPages, 문장은 확대 그림의 쪽, 바인더 쪽별 연습과 같은 묶음), 발표 챕터는 부분(lib/speech-parts.ts: 영생의 길 4부, 천국 가족 8부, 발표 흐름으로 Claude가 나눔·관리자 확인 전. start 카드부터 다음 start 전까지, 낱말은 처음 나오는 문장의 부분) → "다른 방법으로 공부하기"(순서대로 배우기 → 말하기 또는 바인더 쪽별 연습, AI와 상황극 대화, 발표 녹음 따라 하기, 발표 연습 중 그 챕터에 있는 것) → 아래 띠 [공부하기][시험 보기]. 고른 것은 이 기기 nt_drill_part, 쪽·부분은 nt_drill_range_<챕터 id>.
- 공부하기: 카드 한 장씩(일본어·한글 발음·뜻, 듣기, ★단어장, 저절로 듣기는 배우기 카드와 같은 설정 nt_card_autoplay), 마지막 카드에서 [다 봤어요 · 시험 보기].
- 시험 보기: 고른 범위에서 10문제(적으면 모두)를 섞어 한국어 뜻을 보여 주고 일본어로 말하면 /api/speak/check(item_id)로 판정(80%). 점수는 처음 답한 것만: 맞힘 / 힌트(한글 발음) 보고 맞힘 / 틀림(틀리게 말함·모르겠어요). 답이 정해지면 정답 카드를 보여 주고(저절로 듣기 켜면 들려줌) 연습으로 다시 말할 수 있다. 음성 인식이 안 되는 브라우저는 [정답 보기] 뒤 [맞혔어요]/[틀렸어요]로 스스로 채점. 결과: 점수, 한 번 더 봐 둘 말, [틀린 것만 다시]·[새 문제로 다시], 끝내면 +50 (heaven drillTest). 점수는 저장하지 않는다.
