# nihongo-talk

한국인 일본어 입문자용 회화 앱. Claude는 작업을 시작할 때 이 파일을 먼저 읽는다.
이 문서에서 "나"는 사용자이자 관리자를 말한다.

## 나에 대해
- 나는 전문 개발자가 아니다. 설명은 한국어로 쉽게, 명령어는 그대로 복사할 수 있게 적는다.
- 큰 결정(라이브러리 선택, 구조 변경)은 이유를 한 줄로 말하고 내 확인을 받는다.

## 문서 위치
아래 문서는 필요할 때 직접 열어서 읽는다.
- 세부 계획(Step 0~9)과 진행 상황: docs/PLAN.md
- 튜터 프롬프트: docs/prompts/tutor.md
- Next.js 사용법: node_modules/next/dist/docs/ (설치된 버전의 공식 문서, AGENTS.md 참고)

## 앱 요약
- 한국인 일본어 입문자용 회화 앱. 주 사용자는 40대 여성과 입문자, 관리자는 나.
- 테마 3개: 생활 일본어, 비즈니스 일본어, 선교 일본어. 테마 아래 챕터, 챕터 아래 레슨.
- 선교 챕터: 전도와 첫 만남, 예배와 기도, 교회 생활과 봉사, 우리 교회 성경진리(ai_locked).
- 레슨 흐름: ① 배우기(문장과 단어 카드) ② 말하기(받아쓰기 일치로 발음 확인) ③ AI 대화(자막, 해석 보기, 힌트, 교정) ④ 마무리(오늘의 교정, 다시 말해 볼 문장).
- 힌트: 상대 질문에 대한 긍정 답 1개와 거절 답 1개. AI 답변과 함께 미리 받아 두고, 고르면 들려준 뒤 따라 말하게 한다.
- 콘텐츠: AI가 초안을 만들고 관리자가 고친다. ai_locked 챕터는 관리자가 넣은 문장만 쓰고 AI가 교리 문장을 만들지 않는다.
- 화면 원칙: 모바일 우선, 본문 18px 이상, 버튼 높이 48px 이상, 한 화면에 주요 버튼 하나, 안내 문구는 한국어, 아바타 없음.
- 스택: Next.js + Vercel, Supabase(Step 5부터), Claude API(대화 claude-haiku-5-5, 콘텐츠 초안 claude-sonnet-5-5), 브라우저 Web Speech API(인식 ja-JP, 읽어주기 speechSynthesis).
- 테이블: themes, chapters, items, scenarios, users, progress, sessions, messages, mistakes.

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
- .env.local.example에는 이름만 적는다: ANTHROPIC_API_KEY, ACCESS_CODE.
- 실제 값은 .env.local에만 둔다. 값은 내가 직접 넣는다.
- .gitignore의 `.env*` 규칙 때문에 .env.local은 git에 올라가지 않는다. 예시 파일만 `!.env.local.example` 규칙으로 올린다.

## 자주 쓰는 명령어
- `npm run dev`: 개발 서버 실행 (http://localhost:3000, 튜터 시험은 /lab)
- `npm run build`: 배포 전에 빌드가 되는지 확인
- `npm run start`: 빌드 결과를 실제 서비스 모드로 실행 (접속 코드 잠금 시험용)
- `npm run lint`: 코드 검사

## 기술 메모
- Next.js 16.4.6 (App Router, Turbopack), React 19.3, TypeScript, Tailwind CSS 4.3, ESLint 9, @anthropic-ai/sdk 1.10(공식 SDK), zod 4(형식 검사).
- 튜터 호출은 lib/tutor.ts(서버 전용)에서만 한다. tutor.md의 "=== 시작 ===" ~ "=== 끝 ===" 사이를 시스템 프롬프트로 쓰고 [테스트] 부분은 보내지 않는다. 입력 변수 6개는 태그로 묶어 사용자 메시지로 보낸다. 개발 모드에서는 요청마다 tutor.md를 다시 읽는다.
- 튜터 답 형식은 structured outputs(output_config.format + zodOutputFormat)로 보장한다. 거절(refusal)을 먼저 확인하고, 형식이 깨지면(길이 초과 등) 한 번만 다시 요청한다. effort는 medium이다(2026-11-19 /lab에서 low와 비교: 규칙을 더 잘 지키고, 응답은 평균 약 4.7초).
- Anthropic 클라이언트는 공식 주소(baseURL)와 authToken: null을 고정한다. Claude 데스크톱 앱 안에서 켠 개발 서버에는 앱의 ANTHROPIC_* 환경변수가 섞여, 키가 맞아도 401이 났었다.
- 접속 코드 잠금: proxy.ts + lib/access.ts. NODE_ENV=production(배포, npm run start)에서만 잠근다. 쿠키 nt_access에는 코드 자체가 아니라 코드로 만든 HMAC 확인값을 180일 저장한다. ACCESS_CODE가 비면 전부 막는다. API 라우트 안에서도 다시 확인한다.
- 배포 결과에 docs/prompts/가 들어가도록 next.config.ts의 outputFileTracingIncludes에 넣어 두었다.
- /lab 테스트 3번(교리 잠금)의 문장은 교리 내용이 없는 임시 문장이다(app/lab/test-cases.ts). 관리자가 실제 문장을 주면 바꾼다.
- next.config.ts에 cacheComponents와 partialPrefetching이 켜져 있다 (create-next-app 기본값). 데이터를 읽는 코드는 node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md를 보고 쓴다.
- 주소 값(params)을 읽는 화면은 그 부분을 Suspense 안에서 읽고, 그 화면으로 가는 Link에는 prefetch를 켠다 (화면 전환이 바로 되게. instant-navigation.md 참고).
- 화면은 테마·챕터·카드를 lib/content.ts의 함수로만 읽는다. 지금은 lib/sample-data.ts(themes, chapters, items 표 모양)를 읽고, Step 5에서 이 파일만 Supabase로 바꾼다.
- 듣기는 lib/speech.ts(0.9배 속도). 일본어 음성이 없으면 한국어 음성이 엉터리로 읽지 않게 소리를 내지 않고 안내만 한다 (jlpt-n2-game speech.js에서 배운 점).
- 배우기 카드의 [이전]/[다음]은 화면 아래에 붙어 있다. 문장은 27px로 써서 375×812 휴대폰에서 카드 전체가 한 화면에 들어온다.

## 선교 콘텐츠 메모
- 이 교회는 토요일(안식일)에 예배한다. 일요일 예배 표현은 쓰지 않는다 (tutor.md 예시와 /lab 테스트도 토요일).
- tutor.md [규칙]에 "선교 상황극에서 예배는 토요일이다. 일요일 예배를 권하지 않는다."를 넣었다 (2026-11-20). "토요일은 일이 있어요" 시험에서 넣기 전 5번 중 3번 일요일을 권했고, 넣은 뒤 10번 중 0번이었다.
- 교리 문장은 "우리 교회 성경진리"(ai_locked) 챕터에만 넣고, 그 챕터는 관리자가 채운다. 다른 챕터에는 교리 문장을 넣지 않는다.
- 선교 문장·뜻·한글 발음은 ~/Desktop/jlpt-n2-game의 교회 선교 자료(공주 이미지들/300문장.txt, 5분스피치.txt, src/data/mission.js, mission-vocab.js)를 그대로 쓴다. 2026-11-19 관리자가 사용을 허락했다.
- 단어 한글 발음은 jlpt-n2-game의 src/engine/romaji.js(kanaToKorean) 규칙으로 만든다. 문장은 조사(は→와 등)를 틀리게 읽어서 이 규칙을 쓰지 않고, 사람이 적은 발음을 쓴다.
- 글씨 크기: html 기본 글씨를 18px(112.5%)로 두고 크기는 rem 단위로 정한다. 본문은 text-base(18px) 이상, 버튼은 min-h-12(약 54px) 이상으로 만든다.
- AGENTS.md는 `next dev`가 다시 써 넣는 파일이다. 지우지 않고 함께 커밋한다.
- docs/PLAN.md 맨 위의 진행 상황 표는 Step이 끝날 때마다 고친다.

## 말하기 (Step 3) 메모
- 판정은 서버(app/api/speak/check, lib/reading.ts)에서 한다. 인식된 말과 목표 문장을 kuroshiro + kuromoji로 히라가나로 바꾸고, 문장부호·띄어쓰기를 빼고, 숫자는 한자로 바꾼 뒤 글자 차이(편집 거리)로 일치율을 낸다.
- 통과 기준 80%와 넘어가기까지 실패 3번은 lib/settings.ts에서 바꾼다.
- kuromoji 사전(약 17MB)은 next.config.ts의 serverExternalPackages와 outputFileTracingIncludes("/api/speak/check")로 배포 결과에 넣는다.
- 음성 인식은 lib/speech-recognition.ts(ja-JP, 후보 3개). 카카오톡·네이버·인스타그램 같은 앱 안 브라우저나 인식이 안 되는 브라우저는 "크롬이나 사파리로 열어 주세요" 안내와 글자 입력칸을 보여 준다.
- 말한 소리는 저장하지 않는다. 인식은 브라우저(구글·애플) 서버가 처리한다고 화면에 알린다.
