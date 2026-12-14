# Lantern Keep

꺼진 등불을 다시 밝히는 짧은 탑다운 탐험 게임이다. 1.0 준비(V1-5)에서 "엔진 사용자가 처음부터 끝까지
게임을 만들 수 있는가"를 확인하려고 `create-game`의 minimal 템플릿에서 시작해 공개 API만으로 만들었다.
만들면서 막힌 곳과 우회한 방법은 [1.0 계획의 V1-5 기록](../../docs/planning/v1-plan.md)에 있다.

## 게임

- 방 세 개(문지기 방, 등불 전당, 깊은 보관실)를 문으로 오간다.
- 문지기와 대화하고(선택지가 있는 대화), 레버를 당겨 동쪽 문의 쇠창살을 연다.
- 빛의 조각 세 개를 모은다. 전당의 조각은 도깨비불이 오가는 길 아래에 있고, 보관실의 도깨비불은
  조각을 집으면 깨어나 출구까지 쫓아온다.
- 도깨비불에 닿으면 하트를 하나 잃고 방 입구로 돌아간다. 하트를 모두 잃으면 마지막 저장으로 돌아간다.
- 조각 세 개를 전당의 등불에 가져가면 끝난다.
- Esc 메뉴에서 저장·불러오기·처음부터를 고른다. 저장은 도깨비불의 위치와 속도까지 그대로 남는다.

조작: 이동 WASD·방향키, 상호작용 Space·E, 메뉴 Esc, 대화 선택지 숫자 키.

## 실행

저장소 루트에서 SDK를 빌드한 뒤(`pnpm build`) 이 폴더에서 실행한다. pnpm workspace의
`@ferrum2d/ferrum-web`을 그대로 쓴다.

```bash
npm run dev          # 개발 서버
npm run build        # dist/ 정적 배포물
npm run ferrum:check # 프로젝트 검사 6단계
```

AI 개발 지침은 `npx ferrum2d-agents init --tools claude`로 설치한다. 저장소 안에서는 모든 세션의 skill 목록에
섞이므로 설치한 파일은 `.gitignore`로 커밋하지 않는다.

## 구성

| 위치 | 내용 |
| --- | --- |
| `src/main.ts` | 부트스트랩만 한다. |
| `src/game/stage.ts` | canvas·renderer·입력·에셋 host 한 벌. 저장을 열 때 두 번째 stage를 옆에 만든다. |
| `src/game/game.ts` | 게임 규칙: 이동, 문, 도깨비불, 하트, 대화·레버·등불 반응, 메뉴, 저장·불러오기 |
| `src/game/rooms.ts` | 방 문서 읽기, 문 연결, 도깨비불 경로 |
| `src/game/save.ts` | Native 게임 파일 세션. 저장을 `localStorage`에 둔다. |
| `src/game/keeper.ts` | 문지기 대화 그래프 |
| `src/game/sound.ts` | 효과음. 파일 목록은 `public/assets/audio.manifest.json` |
| `src/ui/hud.ts` | 상태 줄, 안내, 알림, 대화 상자, 메뉴 패널(DOM) |
| `public/scene-authoring.json`, `room-hall.json`, `room-vault.json` | 방 세 개의 Data Scene 문서 |
| `public/lantern-prefabs.json` | 세 방이 함께 쓰는 프리팹 라이브러리 |
| `scripts/lantern-rooms.mjs` | 방 문서와 프리팹 라이브러리를 만든다(`npm run rooms`). |
| `scripts/lantern-art.mjs` | 도트 그림과 효과음을 만든다(`npm run art`). |
| `tests/playtest/playtest.mjs` | 브라우저 플레이테스트 |

엔진이 맡는 것: 충돌, 줍기(`collisionPickup`), 상호작용 반경과 조건(`interaction`, `guard`), 변수 증가·설정,
걷기 애니메이션, 고정 step 물리, 전체 상태 저장. 게임 코드가 맡는 것: 입력을 속도로 바꾸기, 문 이동,
도깨비불 경로와 추적, 하트, 화면 표시. 방 문서의 벽·문·배경은 문서 안 프리팹이고, 인스턴스는 다른 크기만
`props.componentOverrides`로 덮는다.

방 문서는 `scripts/lantern-rooms.mjs`가 원본이다. `npm run ferrum:apply-placement-patch`나 Studio로 고친
내용은 다음 `npm run rooms` 때 덮이므로, 오래 남길 변경은 스크립트에 옮긴다.

## 검사

`npm run ferrum:check`는 validate, assets, authoring, gameplayReplay, runtimeReplay, build를 차례로 돈다.

- `scripts/ferrum-harness.mjs`는 템플릿의 built-in shooter 대신 Data Scene 게임을 읽는다. 벽·문처럼 행동이
  없는 인스턴스를 허용하고(`missingSceneBehavior: "ignore"`), 행동 명령은 native setter만 기록하는 mock으로 적용해 본다.
- `scripts/ferrum-runtime-replay.mjs`는 첫 방을 headless로 실제 적용한다. 영웅을 문지기 옆에 두고 Space를
  누르면 대화 recipe가 `talks`를 0에서 1로 올리며, 매 frame의 전체 Native 상태 SHA256을 fixture와 비교한다.
- `npm run ferrum:deploy-report`는 `dist/`를 정적 웹 배포물로 확인한다(상대 base 경로).

## 플레이테스트

```bash
npm run build
node tests/playtest/playtest.mjs <스크린샷 폴더>
PLAYTEST_BROWSER=firefox node tests/playtest/playtest.mjs <스크린샷 폴더>
```

Chromium으로 `dist/`를 열어 타이틀부터 엔딩까지 한 번 플레이한다(18단계, 시작을 다시 시도하면 그 기록이 하나 더 붙는다).
`PLAYTEST_BROWSER`로 `firefox`나 `webkit`을 고를 수 있다. Playwright가 그 브라우저를 설치할 수 있는 OS여야 한다.

1. 문지기와 대화(선택지 두 번), 레버로 쇠창살 열기, 첫 조각
2. 전당으로 이동, 도깨비불에 닿아 하트 감소와 입구 복귀
3. 저장 → 이동 → 불러오기로 같은 방·조각·위치 확인, 손상된 저장은 "저장이 손상되어 열 수 없다"로 거절
4. 전당 조각(도깨비불 길 건너기), 보관실 조각(깨어난 도깨비불을 피해 출구로), 등불 밝히기와 엔딩
5. 새 게임에서 하트를 모두 잃고 게임 오버 패널에서 마지막 저장 열기

`?playtest` 주소에서만 `window.lanternKeep.state()`가 읽기 전용 상태를 준다. 저장을 쓰거나 여는 동안에는
mode만 알려 준다. `getPhysicsEntity()` 같은 조회도 Engine의 출력 buffer를 바꾸고 그 buffer가 저장에 들어가므로,
진행 중에 읽으면 열기가 `STALE`로 거절되기 때문이다.

### 2026-12-14 기록

- 18단계 모두 통과했다. 같은 빌드로 연속 세 번 통과했고, 마지막 변경(효과음 목록, Studio 그림) 뒤에 다시 통과했다.
- 이 환경은 GPU가 없는 WSL의 software WebGL이라 시작할 때 셰이더 준비 중 WebGL context를 잃는 일이 가끔
  있었다(12번 중 3번). 게임은 "다시 시도" 버튼으로 다시 읽고, 플레이테스트도 한 번 다시 시도한다.
- 이 환경에는 한글 글꼴이 없어 스크린샷의 한글이 네모로 보인다. 게임은 시스템 글꼴을 쓰므로 한글 글꼴이
  있는 브라우저에서는 정상으로 보인다. 배치·겹침만 스크린샷으로 확인했다.
- 좁은 화면(560×420)에서 상태 줄의 조작 안내를 숨기고 나머지가 겹치지 않는 것을 확인했다.
- Firefox 150(Playwright, software WebGL)에서도 18단계 모두 통과했다. 처음에는 두 군데서 멈췄고 둘 다 SDK 문제였다(고침).
  "새로 시작" 뒤 멈춤: 오디오를 시작하지 못하는 브라우저에서 `AudioManager.unlock()`이 끝나지 않았다.
  저장 실패(`CAPABILITY`): Firefox의 `document.fonts.values()`가 돌려주는 반복자를 펼칠 수 없었다.
- WebKit은 이 OS(Ubuntu 26.04)용 Playwright 빌드가 없고, 24.04용 빌드에 필요한 시스템 라이브러리(GTK 4,
  GStreamer)를 설치할 권한이 없어 돌리지 못했다.
