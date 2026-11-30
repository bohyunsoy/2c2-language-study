# 2C2

**공부는 제대로, 시작은 가볍게.**

2C2는 시간이 생겼을 때 바로 시작할 수 있는 짧은 언어 학습을 제공해요. 어휘, 문법, 독해, 듣기, 말하기, 작문을 같은 자료에 연결하고, 중단한 위치를 저장합니다. 비로그인 상태에서는 랜딩페이지에서 로그인 또는 회원가입을 시작할 수 있습니다. 로그인하면 MY에서 언어별 목표 수준과 학습 시간을 설정할 수 있습니다.

## 기술 스택과 구조

| 위치 | 역할 |
| --- | --- |
| `app/page.tsx` | Next.js App Router, React, TypeScript 기반의 한국어 UI와 로컬 저장 |
| `app/globals.css` | Tailwind CSS와 반응형 컴포넌트 스타일 |
| `lib/learning.ts` | 데모 카탈로그, 추천, 청크 분해, 완료와 복습 일정 |
| `supabase/schema.sql` | 사용자 상태 저장과 관계형 확장 테이블, Row Level Security |
| `app/manifest.ts`, `public/sw.js` | PWA 메타데이터와 최근 방문 페이지 캐시 |
| `tests/` | 프랑스어 데모 구성, 추천, 선행 조건, 완료, 자료 분해, 재개, 복습을 검증하는 로직 및 DOM 테스트 |

Lucide 아이콘, Recharts 차트, Framer Motion 완료 애니메이션, PDF.js 텍스트 추출을 사용합니다. 공용 Button은 shadcn/ui 방식의 로컬 컴포넌트와 스타일 변형을 사용합니다.

## 로컬 실행

Node.js 22.18 이상이 필요합니다. 의존성 잠금 파일을 사용해 설치합니다.

```sh
npm ci
npm run dev
```

`http://localhost:3000`을 여세요. 배포 빌드와 서비스 워커를 확인할 때에는 다음 명령을 실행합니다.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

## 학습 자료

나의 자료에 프랑스어 본문을 붙여 넣으면 실제 입력을 사용해 규칙 기반 활동을 만듭니다. 어휘 후보는 단어 빈도와 관계없이 본문에서 추출한 표기입니다. 답변은 등록된 정답이나 활동 안내를 통해 확인합니다. PDF 텍스트 추출은 처음 30쪽에 적용됩니다. 합성 음성 및 마이크 입력은 브라우저와 설치된 음성에 따라 달라집니다. 자체 제작한 예시와 퍼블릭 도메인 발췌를 카드의 출처로 표시합니다.

## Supabase 설정

1. Supabase 프로젝트를 만들고 SQL Editor에서 `supabase/schema.sql` 전체를 실행합니다.
2. Authentication에서 Email 제공자를 활성화합니다. 운영 Supabase 프로젝트의 Authentication → URL Configuration에서 Site URL과 Redirect URLs에 `https://2c2-language-study.vercel.app/`을 등록합니다. 로컬에서 같은 프로젝트로 테스트할 때는 Redirect URLs에 `http://localhost:3000/`도 추가합니다. 이메일 확인이 켜져 있다면 확인 링크를 클릭한 뒤 로그인합니다.
3. `.env.example`을 `.env.local`에 복사하고 프로젝트 URL과 anon 또는 publishable key를 입력합니다. 이 키는 브라우저에서 사용되며 사용자별 접근은 RLS가 제한합니다.
4. 로그인한 사용자의 앱 상태는 `learning_state`의 사용자별 JSON 스냅샷에 저장됩니다. 관계형 테이블은 후속 데이터 이전을 위한 구조입니다. 서로 다른 기기에서 동시에 편집할 경우 마지막 저장이 적용됩니다.

## Vercel 배포

1. 이 프로젝트를 저장소에 올린 뒤 Vercel에서 **Add New → Project**를 열고 저장소를 가져옵니다.
2. Framework Preset은 **Next.js**, Root Directory는 `package.json`이 있는 경로를 선택합니다.
3. **Environment Variables**에 Supabase URL과 anon 키를 설정합니다.
4. 배포 이후 운영 URL을 Supabase Auth Site URL에 입력하고 회원가입 확인 메일과 로그인, 기록 저장, 학습 자료 분석을 확인합니다.
5. CLI를 사용하는 경우 프로젝트 루트에서 `npx vercel`로 프로젝트를 연결하고 `npx vercel --prod`로 운영 배포합니다.

## 구현 범위와 제약

- 소개, 로그인, 온보딩, 홈, 추천, 학습, 완료, 커리큘럼, 프로젝트, 라이브러리, 자료 등록, 분석 결과, 성장 기록, 단어장, 설정을 열 수 있습니다.
- 추천은 시간, 환경, 수준 차이, 선행 조건, 목표, 관심사, 학습 분포, 저장 위치와 복습 예정 표현을 반영합니다.
- 로그인한 사용자의 학습 상태를 저장합니다. 일부 세션 뒤 부담감 설문을 선택적으로 표시하며, 이벤트 JSON은 MY에서 내보낼 수 있습니다.
- 기사 URL과 유튜브 URL은 링크로 보관합니다. 분석하려면 사용 권한이 있는 본문이나 자막을 입력해야 합니다. 실제 방송 영상 임베드, 외부 음원 가져오기, URL 자동 수집은 구현 범위에 포함되지 않았습니다.
- 커리큘럼은 기본 16주 로드맵과 카탈로그를 사용합니다. 개인 자료는 입력한 본문과 자막을 기준으로 학습 단위를 나눕니다.
- PWA는 설치 메타데이터와 기본 캐시를 제공합니다. 푸시 알림, Google Calendar OAuth, 복수 언어별 개별 온보딩, 실험 자동 배정을 위한 운영 기능은 추가 개발 범위입니다.
- 실제 Chrome·모바일 화면, 서비스 워커와 실제 음성 재생은 별도로 확인해야 합니다. 실서비스 배포와 실제 API 연동 시험은 해당 Vercel·Supabase 프로젝트 설정이 있어야 가능합니다.

## 자료 분류와 학습 순서

Vercel에서 서버 전용 `OPENAI_API_KEY`를 설정하면, 로그인한 사용자의 자료 제목과 공개 링크 메타데이터로 카테고리 및 학습 순서와 시간을 정합니다. 업로드한 본문과 자막은 모델에 전송하지 않습니다. AI 연결이 없을 때는 카테고리별 기본 순서를 사용합니다. 로컬에서 계획 API까지 실행하려면 `MATERIAL_PLANNER_SERVER=1 npm run dev`를 사용하세요.
