# 니혼고 토크 (nihongo-talk)

한국인 일본어 입문자를 위한 회화 연습 앱입니다.

## 실행 방법

처음 한 번만 패키지를 설치합니다.

```bash
npm install
```

개발 서버를 켭니다.

```bash
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

## 문서

- CLAUDE.md: 앱 요약과 작업 규칙
- docs/PLAN.md: Step 0~9 세부 계획과 진행 상황
- docs/prompts/tutor.md: AI 튜터 프롬프트

## 환경변수

.env.local.example을 복사해 .env.local을 만들고 값을 넣습니다. .env.local은 git에 올라가지 않습니다.
