# Ferrum2D 예제 사이트

GitHub Pages 첫 화면(`/`)에 발행하는 예제 사이트다. 2D 게임의 필수 기능을 예제 하나에 하나씩 담는다.
조작하면 실행 화면이 바로 바뀌고, 엔진이 실제로 한 일은 상태 막대의 수치로 확인한다.
이 문서는 지금 동작하는 틀과 예제를 만드는 방법을 적는다. 앞으로 넣을 예제와 순서는
[예제 사이트 계획](../../docs/planning/example-site-rebuild-plan.md)이 정한다.

## 구성

- 앱은 `examples/site`(`@ferrum2d/example-site`, 비공개 패키지)다. 사이트 틀과 예제 목록을 가지며, 예제는 이 앱 안의 모듈이다.
- 예제는 `?example=<id>`로 연다. WebGPU는 `&renderer=webgpu`로 고른다. 기본값인 WebGL2는 주소에 남기지 않는다.
- 없는 `id`를 열면 "예제를 찾을 수 없습니다" 안내와 첫 화면 링크를 보인다.
- 첫 화면·목록·예제 사이를 오갈 때는 주소만 바꾸고(`history`) 페이지를 다시 읽지 않는다. 틀은 그대로 두고 가운데 영역만 바꾼다.
- 옛 예제 주소(`/starter-runtime/`, `/physics-sandbox/`, `/breakout/`, `/platformer/`, `/topdown-shooter/`, `/pixel-art/`)는
  첫 화면(`../`)으로 보내는 안내 페이지다. 외부 링크가 404가 되지 않게 `pnpm build:pages`가 만든다.

| 파일 | 맡는 일 |
| --- | --- |
| `src/main.ts` | 상단 막대·예제 목록·첫 화면·상태 막대, 주소에 따른 화면 전환 |
| `src/frame.ts` | 예제 화면(재생 막대·실행 화면·아래 패널·인스펙터)과 예제의 시작·중단 |
| `src/example.ts` | 틀과 예제 모듈 사이의 계약(타입, `createOwner`, `onCanvasActivate`) |
| `src/catalog.ts` | 분류(`groups`), 예제 목록(`examples`), 도구 링크(`tools`) |
| `src/controls.ts` | 인스펙터 '해 보기'의 설정 행 |
| `src/layout.ts` | 패널 크기·접기와 그 저장 |
| `src/locale.ts`, `src/messages.ts` | 한국어·영어 문구와 언어 전환 |
| `src/listing.ts` | 목록·첫 화면의 분류 묶음과 검색 |
| `src/examples/<id>/` | 예제 하나의 모듈(`index.ts`)·씬 파일(`scene.json`)·문구(`messages.ts`) |
| `public/examples/<id>/`, `public/thumbs/` | 예제 에셋과 카드 썸네일 |

## 실행과 발행

- 개발: `pnpm --dir examples/site dev`. SDK를 빌드한 뒤 Vite 개발 서버를 연다. Wasm 패키지가 없으면 먼저 루트에서 `pnpm build`를 실행한다.
  Pages에서 사이트 옆에 놓이는 `/studio/`와 `/docs/`는 개발 서버가 마지막 빌드(`apps/studio/dist-demo`, `dist-pages/docs`)로 보여 준다.
  빌드가 없으면 만드는 명령을 안내한다(`vite.config.ts`).
- 빌드: 루트의 `pnpm build`가 이 앱도 `examples/site/dist`로 빌드한다(`vite build --base=./`). 상대 경로라 Pages 하위 경로에서도 에셋을 찾는다.
- Pages 산출물: `pnpm build:pages`가 `examples/site/dist`를 `dist-pages/` 루트에 복사한다. 웹 데모 Studio(`pnpm --filter @ferrum2d/studio build:demo`)는 `/studio/`,
  문서는 `/docs/`에 넣고 옛 주소 안내 페이지를 만든다. 로컬에서는 `pnpm preview:examples --host 0.0.0.0 --port 4173 --strictPort`로 본다.
- 원격 배포는 [Pages 배포](../../docs/development/operations/demo-deploy.md)를 따른다. 수동 실행 전용이며 사용자 승인 뒤에만 한다.

## 화면

실행 화면이 페이지 대부분을 차지한다. 조작은 오른쪽의 작은 설정 행에, 설명은 아래 패널 탭 뒤에 둔다.
배치는 Pixelforge 편집기 틀(상단 막대·왼쪽 목록·가운데 화면·오른쪽 인스펙터·아래 패널·상태 막대)을 따른다.

- 넓은 화면(901px 이상)은 창 높이에 고정하고 패널마다 따로 스크롤한다.
- 상단 막대(40px): 로고(첫 화면), 지금 위치 경로, 검색, 문서, GitHub, 언어 선택이 있다.
  검색은 두 언어의 예제 이름과 한 문장 설명을 찾는다. `/` 키로 검색 칸에 들어간다. 문서는 화면 언어의 문서 지도로 간다.
- 왼쪽 목록(처음 264px): `catalog.ts`의 분류 순서대로 묶는다. 예제가 없는 분류는 '준비 중'으로 남긴다.
  고른 예제는 Pixelforge 선택 표식(앰버 왼쪽 선과 옅은 채움)으로 보인다. 도구(Studio, 코드 레시피)는 새 창으로 연다.
- 첫 화면: 예제나 도구가 있는 분류만 카드 격자로 보인다. 예제를 차례로 추가 중이라는 안내 한 줄과 이전 예제 코드(GitHub) 링크를 둔다.
  예제가 하나도 없으면 준비 중 안내와 문서·Studio·이전 예제 코드 버튼을 보인다.
- 재생 막대(36px, 실행 화면 위): 리셋, 일시정지·계속(세션이 `setPaused`를 줄 때), 예제 이름 탭과 실행 상태 점(불러오는 중·실행·오류)이 왼쪽에 있다.
  오른쪽에는 '표시' 메뉴(예제가 줄 때), 렌더러 선택(WebGPU가 없으면 고를 수 없음), 이전·다음 예제, 전체 화면이 있다.
- 실행 화면: 32px 격자 배경(`--viewport-bg`) 가운데에 캔버스를 월드 비율대로 최대한 크게 둔다. 캔버스 위 표식은 `overlay` 층에 그린다.
  시작에 실패하면 오류 내용과 다시 시도 버튼을 보인다.
- 아래 패널: 처음에는 탭 줄(32px)만 보인다. 탭을 누르면 열리고(처음 240px), 같은 탭을 다시 누르면 닫힌다. 탭은 다음과 같다.
  - 설명: 쓰는 상황, 해 보는 순서, 화면 읽는 법.
  - 이벤트: 카탈로그에 `events: true`인 예제만 있다. 이번 실행의 최근 200줄과 받은 수를 보이고, 지울 수 있다.
  - 씬 파일: 예제가 `showScene`으로 넘긴 지금 문서의 JSON이다. `focus`로 고른 인스턴스를 표시하고 복사할 수 있다.
  - API·소스: 카탈로그의 `api` 목록, `sources`의 GitHub 링크와 주 소스 파일 원문.
  - 엔진: 실행 상태, 렌더러(요청과 다르게 대신 실행하면 표시), FPS, 오브젝트, 그리기 명령, 드로우 콜, 텍스처, 예제별 추가 수치, 월드·캔버스 크기. '현재 수치 고정해 비교'를 누르면 한 번 읽은 값 옆에서 현재값을 볼 수 있다. 예를 들어 레이어 예제에서 엽서를 바꾸면 고정한 맨 위 엽서와 지금의 맨 위 엽서가 나란히 나온다. 언어를 바꿔도 비교가 유지되며, 리셋하거나 예제를 다시 시작하면 비운다.
- 인스펙터(처음 312px, 예제 화면에만 있음): 분류 경로와 접기 버튼 줄, 예제 이름과 한 문장 아래 접을 수 있는 '해 보기'와 '볼 것' 구역이 있다.
  '해 보기'는 이름 76px과 조작 하나의 설정 행, 캔버스 조작 힌트 한 줄이다. '볼 것'은 짧은 문장 2~3개다.
- 상태 막대(24px): 예제 화면에서는 렌더러·FPS·오브젝트·그리기 명령·드로우 콜·텍스처와 예제별 추가 수치를 보인다. 첫 화면에서는 예제·분류·도구 수를 보인다.
- 900px 이하: 한 줄로 쌓고 예제 목록은 ☰ 서랍으로 연다(Esc·바깥 누르기로 닫힘). 예제 화면은 재생 막대 → 실행 화면 → 인스펙터 → 아래 패널 순서다.
  이때 상태 막대는 숨기고, 패널 크기 조절과 접기는 쓰지 않는다.
- 스타일은 Pixelforge 토큰(`src/tokens.css`), Lucide 아이콘 일부(ISC, `public/LICENSE-lucide.txt`), Studio의 Noto Sans KR 부분집합 글꼴을 쓴다. 외부 글꼴·CDN은 쓰지 않는다.

### 패널 크기와 접기

넓은 화면에서만 쓴다. 목록·인스펙터·아래 패널은 경계선을 끌어 8px 단위로 크기를 바꾼다.

| 패널 | 처음 | 범위 |
| --- | --- | --- |
| 예제 목록 | 264px | 200~480px, 창 너비의 40%까지 |
| 인스펙터 | 312px | 264~560px |
| 아래 패널 | 240px | 120~720px |

- 어느 패널을 키워도 실행 화면은 가로 320px, 세로 160px을 남긴다.
- 경계선에 초점을 두면 화살표(Shift는 32px), Home(가장 작게), End(가장 크게)로 조절한다. 두 번 누르면 처음 크기로 돌아간다. 입력 예제에서는 경계선을 조절하는 동안 로봇 좌표가 유지되고, 캔버스에 초점을 옮겨 방향키를 다시 누르면 로봇이 움직인다.
- 목록과 인스펙터는 바깥 모서리 버튼으로 36px 아이콘 줄로 접는다. 아이콘(목록은 분류, 인스펙터는 해 보기·볼 것)을 누르면 펼쳐 그 자리로 간다.
- 크기와 접힘은 이 브라우저에 저장한다(`ferrum.examples.layout.v1`). 아래 패널이 열렸는지는 저장하지 않는다. 저장소를 쓸 수 없어도 조절과 접기는 동작한다.

### 언어

- 상단에서 **한국어** 또는 **English**를 고른다. 처음 방문하면 브라우저 언어가 한국어일 때 한국어, 그 밖에는 영어를 보인다.
- 고른 언어는 저장해(`ferrum.examples.locale.v1`) 새로고침 뒤에도 쓴다.
- 실행 중에 바꿔도 화면의 글자만 바꾼다. 실행 중인 예제·캔버스·조작값·열린 탭과 씬 파일은 그대로다.
- 예제 문구는 모두 `{ ko, en }` 두 언어로 쓴다(`LocalizedText`). 씬 id처럼 두 언어에서 같은 글은 문자열 하나로 둔다.

## 예제 모듈 계약

계약의 원본은 `src/example.ts`와 `src/catalog.ts`의 타입이다. 틀은 재생 막대·실행 화면·인스펙터 틀·아래 패널·상태 막대를 소유한다.
예제는 새 캔버스를 받아 자기 몫만 채운다. '해 보기' 설정 행, 실행하는 씬 문서, 엔진에서 읽은 수치다.

게임 파일을 여는 예제는 새 Engine의 자원을 교체 전에 검사해야 한다. `save-load`는 준비하는 동안 별도 캔버스와 렌더러를 소유하고, 교체 성공 뒤 그 캔버스를 표시한다. 준비 실패와 예제 종료 때는 해당 렌더러의 컨텍스트를 해제한다.

### 카탈로그 항목(`SiteExample`)

`catalog.ts`의 `examples` 배열에 넣는다. 배열 순서가 목록 순서이자 이전·다음 순서다.

| 필드 | 뜻 |
| --- | --- |
| `id` | 주소의 `<id>`. 소문자로 시작하고 소문자·숫자·`-`만 쓴다. 겹치면 안 된다. |
| `group` | 분류 id. 도구(`tools`)는 고를 수 없다. |
| `title`, `summary` | 이름과 한 문장 설명 |
| `thumbnail` | 선택. 카드 그림. `public/` 기준 경로(`thumbs/example-<id>.jpg`) |
| `world` | 평면 예제의 월드 크기. 틀이 이 비율을 지키고 엔진 탭에 보인다. |
| `viewport` | 공간 예제의 실행 화면 비율(가로·세로). 공간 카메라에는 평면 월드 크기가 없어 `world` 대신 쓴다. 엔진 탭에 '화면 비율'로 보인다. |
| `observe` | '볼 것' 문장 2~3개 |
| `about` | 설명 탭의 `useCase`(쓰는 상황), `steps`(해 보는 순서), `reading`(화면 읽는 법) |
| `api` | API 탭에 보일 호출 이름(`name`)과 설명(`text`) |
| `events` | 선택. `true`면 이벤트 탭이 생긴다. |
| `gameSpec` | 선택. `true`면 읽기 전용 Game Spec 탭이 생긴다. |
| `sources` | 이 예제 파일의 저장소 경로. 소스 탭이 GitHub 링크로 보인다. |
| `load()` | 예제 모듈을 불러온다(`import("./examples/<id>/index")`). 예제마다 코드를 나눠 받는다. |
| `code()` | 소스 탭에 보일 주 소스 파일 원문(`index.ts?raw`) |

`title`·`summary`·`observe`·`about`·`api`는 예제 폴더의 `messages.ts`가 `<id>Copy`로 내보내고, 카탈로그 항목에서 펼친다(`...spriteCopy`).
도구 항목(`SiteLink`)은 `id`·`title`·`summary`·`href`·`thumbnail`만 가지며 새 창으로 연다.

### 예제가 받는 것(`ExampleHost`)

예제 모듈은 `ExampleStart`(`(host) => Promise<ExampleSession>`)를 기본으로 내보낸다.

| 필드 | 뜻 |
| --- | --- |
| `canvas` | 시작마다 새로 만든 캔버스. 런타임이 렌더러를 소유하고 `releaseCanvasContext`를 켜고 쓴다. |
| `overlay` | 캔버스와 같은 크기의 층. 그림 위 표식용이며 포인터 입력을 받지 않는다. |
| `renderer` | 고른 렌더러(`"webgl2"` 또는 `"webgpu"`) |
| `signal` | 수명 신호(`AbortSignal`). 예제를 떠나거나 렌더러를 바꾸면 중단된다. |
| `controls` | '해 보기' 설정 행을 만든다. `slider`·`choice`·`toggle`·`text`(한 줄 글 입력)는 값을 다시 맞추는 `set`을 돌려주고, `hint`는 캔버스 조작 힌트 한 줄을 단다. |
| `showScene(document, focus?)` | 씬 파일 탭에 지금 문서를 보인다. `focus`는 표시할 인스턴스 id다. 숫자만 든 배열은 한 줄로, 옆에 정수 `columns`가 있는 배열(타일 격자)은 한 행씩 줄을 바꿔 보인다(`src/sceneText.ts`). 표시한 글은 그대로 올바른 JSON이다. |
| `showGameSpec(document)` | `gameSpec: true`인 예제가 실제로 적용한 Game Spec을 읽기 전용 탭에 보인다. 틀에서는 JSON을 복사할 수 있다. |
| `report(numbers)` | 엔진 수치를 넘긴다. 상태 막대와 엔진 탭이 같은 값을 쓴다. 매 프레임이 아니라 1초에 몇 번만 부른다. |
| `display(options)` | 재생 막대 '표시' 메뉴의 체크 항목(이름·처음 값·바뀔 때 함수). 시작할 때 한 번 부른다. 넘기지 않으면 메뉴가 없고, 다시 시작하면 비운다. |
| `event(entry)` | 이벤트 탭에 한 줄을 더한다. 카탈로그에 `events: true`가 있어야 한다. 매 프레임 상태가 아니라 바뀐 순간만 넘긴다. |

- `report`의 수치(`EngineNumbers`)는 `renderer`(실제로 도는 백엔드), `fps`, `entities`, `commands`, `drawCalls`와 선택 값 `textures`, `textureBytes`, `extra`다.
  `extra`는 예제별 추가 수치(이름·값) 목록이며 상태 막대 끝과 엔진 탭에 같은 값으로 붙는다.
  상태 이름 같은 말은 값에 `LocalizedText`를 넘겨 언어 전환을 따르게 한다.
- 이벤트 한 줄(`ExampleEvent`)은 `kind`(무엇이 일어났나), `detail`(무엇 사이인가), `tone`이다.
  `detail`은 씬 id 같은 문자열 또는 두 언어 문구다. `tone`은 `"enter"`·`"exit"`(들어감·나감)과 `"info"`(그 밖, 기본값)다.

### 예제가 돌려주는 것(`ExampleSession`)

| 필드 | 뜻 |
| --- | --- |
| `reset()` | 재생 막대의 리셋. 처음 값으로 돌린다. |
| `setPaused(paused)` | 선택. 게임처럼 멈출 수 있는 예제가 준다. 있으면 재생 막대에 일시정지·계속 버튼이 생긴다. 탑다운 슈터는 루프를 멈추고 마지막 게임 화면을 유지한다. 정지 중에 창 크기를 바꾸면 그 화면이 비율에 맞게 표시되고, 계속을 누르면 새 크기로 그린다. |
| `destroy()` | 예제가 만든 것을 모두 정리한다. 여러 번 불러도 안전해야 한다. |

리셋을 누르면 틀이 멈춘 게임을 먼저 다시 진행시킨 뒤 `reset()`을 부른다.

### 시작과 정리

- `createOwner(signal)`로 정리 함수를 모은다. 신호가 중단되면 모은 것을 거꾸로 정리하고, 중단 뒤에 생긴 자원은 받는 즉시 정리한다.
- 시작이 끝나기 전에 신호가 중단되면 예제는 늦게 생긴 자원을 바로 정리한다. 틀도 늦게 돌아온 세션의 `destroy()`를 부른다.
- 시작이 실패하면 예제가 만든 것을 정리한 뒤 오류를 던진다. 틀이 오류와 다시 시도 버튼을 보인다. 중단(`AbortError`)은 오류로 보이지 않는다.

### 틀이 맡는 것

재생 막대, 실행 상태 점, 캔버스 비율 맞춤, 전체 화면, 이전·다음, 아래 패널 탭, 상태 막대를 틀이 맡는다.
렌더러를 바꾸면 틀이 이전 실행을 중단하고 새 캔버스와 새 신호로 예제를 다시 시작한다. 이벤트 기록, '표시' 메뉴, 엔진 탭의 고정 수치도 이때 비운다.

## 예제 작성 규칙

- 한 예제에 기능 하나를 담는다. 조작하면 화면이 바로 바뀌고, 엔진이 한 일은 상태 막대 수치로 확인할 수 있어야 한다.
- 런타임은 `createFerrumRuntime`에 `signal`, `rendererPreference: host.renderer`, `releaseCanvasContext: true`와 시작 에셋(`assets`)을 넘겨 만든다.
  렌더러·에셋 준비와 시작 취소는 런타임이 맡는다. 평면 화면 맞춤은 씬 문서의 `display.fit`에 월드 크기를 적어 맡긴다.
- 설정을 바꾸면 씬 문서를 고쳐 `runtime.dataScene.reapply`로 다시 적용한다. 한 프레임에 한 번만 적용하고, 바꾼 문서를 `showScene`으로 보인다.
  조명처럼 매 프레임 `lighting` 콜백이 문서에서 읽는 값만 바꾸는 예제는 다시 적용하지 않는다. 포인터를 따라 광원을 옮길 때마다 씬을 다시 만들지 않기 위해서다.
  이때 씬 파일 탭은 상태 막대와 같은 200ms 주기로 갱신한다.
- 누른 위치와 상관없이 동작 하나를 실행하는 화면 누르기는 `onCanvasActivate(canvas, signal, activate)`로 키보드에도 단다.
  스프라이트 애니메이션의 다시 재생, 강체의 출발, 파티클의 한 묶음 방출이 이 방식이다.
  누른 위치에 따라 동작이 갈리면 예제가 직접 단다. 레이어와 그리기 순서는 게시판을 누르면 엽서를 바꾸고 바닥을 누르면 캐릭터를 걷게 하며,
  Enter·Space는 엽서 바꾸기에 단다.
  캔버스를 탭 순서에 넣고, 주 포인터의 왼쪽 버튼이나 초점을 둔 캔버스의 Enter·Space에 `activate`를 부른다. 누르고 있을 때 반복되는 키 입력은 무시한다.
- 엔진 HUD(`hud`, `uiParent: host.overlay`)로 글자를 보이는 예제는 `ui: siteUi`도 넘긴다. 엔진 HUD 기본 글꼴은 시스템 글꼴이라
  한글 글꼴이 없는 기기에서 □로 보이므로, 사이트가 싣는 UI 글꼴(`--ff-ui`)을 쓰게 한다.
- 평면 씬은 다시 적용한 뒤에도 같은 `runtime.dataScene.view`로 월드와 화면 좌표를 바꾼다(`worldToScreen`, `pointerToWorld`).
- 공간 씬은 `spatial.camera`를 갖춘 문서를 `createFerrumRuntime({ dataScene })`에 넘기고, 카탈로그의 `viewport`로 실행 화면 비율을 정한다.
  `bindSpatialExample`(`src/spatialExample.ts`)은 카메라 회전 조작을 달고 `engine.setDataSceneSpatialCamera`로 현재 위치에서 화면만 돌린다.
  코스 교체에는 같은 도구의 `reapply`를 사용해 지금 회전 각도로 카메라와 씬 파일을 함께 갱신한다.
  리셋은 대기 중인 적용이 아니라 `reset()` 안에서 바로 `resetOrbit`을 불러, 리셋 직후 돌린 카메라 회전이 지워지지 않게 한다.
  조명·효과처럼 모델 하나와 환경 설정만 바꾸는 예제는 `startSpatialEnvironment`(`src/spatialEnvironmentExample.ts`)를 쓴다.
- 공간 캐릭터의 WASD는 지면 축을 따른다. S가 +y로 옮기는데, 렌더 축이 `(x, elevation, -y)`라서 +x가 화면 오른쪽인 카메라에서 +y는 화면 안쪽이다.
  공간과 이동은 `inputTransform`으로 W와 S를 바꿔 화면 위 방향이 경사로 쪽이 되게 한다(키보드와 조이스틱 모두).
- GLB 공간 모델은 `loadSpatialGlb`로 읽고 `engine.registerDataSceneSpatialModel`로 등록한 뒤, 렌더러에 `preloadSpatialModels`가 있으면 기다린다.
  WebGPU는 미리 올린 모델만 그리고, 빠뜨리면 첫 공간 프레임에서 루프가 멈춘다(WebGL2는 첫 그리기에서 올리므로 드러나지 않는다).
  런타임의 첫 씬 적용은 등록보다 먼저라서, 시작 문서에서는 모델과 그 모델을 부모로 둔 연결을 빼고 등록 뒤 전체 씬을 적용한다(부모·자식 연결 참고).
  `bindSpatialExample`의 `reapply`는 렌더러를 `spatialModelPreparer`로 넘겨 다시 적용하는 동안 모델 자원을 유지한다.
- 다시 적용하면 엔티티 핸들이 새로 생긴다. 이벤트의 이름은 적용할 때마다 `dataScene.result.entityHandles`로 다시 찾는다.
  새 엔티티는 시작 이벤트를 다시 보내고, 옛 쌍은 옛 엔티티와 함께 끝난다.
- 지금 닿거나 겹친 쌍의 수는 충돌 이벤트(`frame.collisionEvents`)의 시작·끝으로 센다. `frame.physics.collisionSolidPairs`·`collisionTriggerPairs`는
  한 출력 프레임 안 물리 단계마다 더한 값이라 지금 쌍 수로 쓰지 않는다.
- 게임 데모의 규칙(점수·목숨·승패 같은 것)은 예제 코드가 충돌 이벤트를 받아 처리한다. 엔진은 이동·반사·충돌 보고를 맡는다.
  '벽돌 깨기'는 설정을 받지 않는 내장 `useBreakoutGame()` 대신 씬 문서와 물리로 만든다.
- 같은 조작이 같은 결과를 내야 검사가 쉽다. '벽돌 깨기'는 고정 시간 단계(`fixedTimestep`)를 켜서 같은 발사가 같은 길로 가며, smoke가 이 성질을 쓴다.
  빠른 공이 벽돌 틈을 지나가지 않도록 연속 충돌도 켠다(`configureAutoRigidBodyStep({ continuous: true })`).
- 그림은 코드로 그린다. `scripts/assets/build-example-<id>.mjs`가 `site-art-kit.mjs`로 `public/examples/<id>/`에 PNG를 쓴다.
  내려받은 에셋은 쓰지 않으며, 같은 스크립트는 늘 같은 파일을 만든다. 엔진 데모 그림을 그대로 복사해 쓸 수도 있다(캐릭터 이동 예제의 로봇).
  여러 예제가 같이 쓰는 캐릭터는 공유 모듈로 그린다. 4방향 로봇은 `site-walker.mjs`의 `drawWalker`다. 입력·카메라·씬 전환·레벨 스트리밍
  예제는 기본 로봇을, 충돌·상호작용 예제는 일꾼, 길 찾기·소리 예제는 탐사, 행동 레시피 예제는 경비와 도둑 변형을 쓴다.
  변형은 몸 색과 작은 표식(가방, 렌즈, 배지, 가면)만 다르고 칸 배치와 기준점은 같다.
- 새 화면 요소는 그것을 쓰는 예제와 함께 계약에 더한다. 쓰는 예제가 없는 계약은 미리 만들지 않는다.
- 예제를 만들며 찾은 SDK 제약(충돌체 기본값이 트리거인 점, 실행 중 키 재지정 등)은
  [예제 작성에서 찾은 SDK 후보](../../docs/planning/feature-candidates.md#예제-작성에서-찾은-sdk-후보)에 있다.

## 새 예제 추가

1. `src/examples/<id>/`에 모듈(`index.ts`, `ExampleStart`를 기본으로 내보냄), 씬 파일(`scene.json`), 두 언어 문구(`messages.ts`)를 만든다.
2. 에셋은 `public/examples/<id>/`에 둔다. 그림을 새로 그리면 `scripts/assets/build-example-<id>.mjs`를 만들고 `node scripts/assets/build-example-<id>.mjs`로 쓴다.
3. `catalog.ts`의 `examples`에 항목을 더한다. 썸네일은 실행 화면을 402 × 241로 찍어 `public/thumbs/example-<id>.jpg`에 둔다.
4. `tests/smoke/example-site-listing.test.mjs`에 새 `messages.ts`를 불러오는 줄을 더하고, 분류별 개수와 예제 수 기대값을 고친다.
5. `tests/smoke/example-site-smoke.mjs`에 그 예제의 화면·조작·씬 파일·리셋·떠날 때 자원 해제 검사를 더한다.
6. [예제 안내](../README.md)의 예제 목록과 [Smoke Check](../../docs/development/quality/smoke-check.md)의 예제 사이트 검사 설명을 고친다.

## 검사

| 명령 | 확인하는 것 | 실행 |
| --- | --- | --- |
| `pnpm --filter @ferrum2d/example-site lint` | 사이트 TypeScript 타입 검사(`pnpm lint`에 포함) | 로컬·PR CI |
| `pnpm test:example-site` | 브라우저 없이 목록의 분류 순서·개수, 두 언어 검색, 카탈로그 데이터(id·문구·`observe` 수·월드·소스·썸네일 경로), 씬 파일 탭의 표시 형식 | 로컬·PR CI |
| `pnpm test:pages-build` | 사이트·Studio 빌드가 없거나 HTML이 잘못되면 기존 Pages를 지우기 전에 거절하는지, 첫 화면과 옛 주소 안내 | 로컬·PR CI |
| `pnpm smoke:example-site` | 빌드한 Pages를 중첩 경로로 띄워 틀·목록·검색·언어·서랍과 예제마다 화면·조작·리셋·렌더러 전환·자원 해제 | 로컬(브라우저 필요) |

`pnpm smoke:example-site`는 `pnpm test:pages-build`, 웹 데모 Studio 빌드, `pnpm build:pages`를 먼저 실행한다.
사이트 자체는 다시 빌드하지 않고 `examples/site/dist`를 복사한다. 예제를 고친 뒤에는 `pnpm --filter @ferrum2d/example-site build`(또는 `pnpm build`)를 먼저 실행한다.
`pnpm smoke:browser-local --only "example site"`로도 실행할 수 있다. 검사 항목의 자세한 목록은 [Smoke Check](../../docs/development/quality/smoke-check.md#예제package-consumer배포)에 있다.
