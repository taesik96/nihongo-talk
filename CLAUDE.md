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
- `npm run dev`: 개발 서버 실행 (http://localhost:3000)
- `npm run build`: 배포 전에 빌드가 되는지 확인
- `npm run lint`: 코드 검사

## 기술 메모
- Next.js 16.4.6 (App Router, Turbopack), React 19.3, TypeScript, Tailwind CSS 4.3, ESLint 9.
- next.config.ts에 cacheComponents와 partialPrefetching이 켜져 있다 (create-next-app 기본값). 데이터를 읽는 코드는 node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md를 보고 쓴다.
- 글씨 크기: html 기본 글씨를 18px(112.5%)로 두고 크기는 rem 단위로 정한다. 본문은 text-base(18px) 이상, 버튼은 min-h-12(약 54px) 이상으로 만든다.
- AGENTS.md는 `next dev`가 다시 써 넣는 파일이다. 지우지 않고 함께 커밋한다.
- docs/PLAN.md 맨 위의 진행 상황 표는 Step이 끝날 때마다 고친다.
