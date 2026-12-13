# Ferrum2D 예제 안내

Pages 첫 화면은 새 예제 사이트(`site/`)다. Pixelforge 편집기형 틀(상단 막대·예제 목록·가운데 화면·상태 막대)에
2D 게임의 필수 기능을 하나씩 눈으로 확인하는 예제를 차례로 추가한다.
예제 사이트에서 다음 장면을 열 수 있다.

- 그리기 · 스프라이트 그리기 (`?example=sprite`), 레이어와 그리기 순서 (`?example=layers`), 타일맵 (`?example=tilemap`), 스프라이트 애니메이션 (`?example=animation`), 글자 (`?example=text`), 많이 그리기 (`?example=mass-draw`), 스프라이트 재질 (`?example=sprite-materials`), 도트 후처리 (`?example=pixel-postprocess`)
- 움직임과 화면 · 입력 (`?example=input`), 카메라 (`?example=camera`), 픽셀 퍼펙트 (`?example=pixel-perfect`)
- 충돌과 물리 · 충돌과 트리거 (`?example=collision`), 캐릭터 이동 (`?example=movement`), 강체 물리 (`?example=rigid-bodies`), 쌓기와 접촉 (`?example=stacking`), 충돌 분류와 마스크 (`?example=collision-filters`), 충돌 충격과 효과 (`?example=impacts`), 광선과 영역 찾기 (`?example=physics-queries`), 고속 충돌 (`?example=fast-collisions`), 물리 틱과 보간 (`?example=physics-ticks`)
- 물리 장치 · 관절 (`?example=joints`), 흔들다리와 사슬 (`?example=rope-bridge`), 차량 (`?example=vehicle`), 바람과 부력 (`?example=buoyancy`), 무게중심 (`?example=center-of-mass`), 지형 파괴 (`?example=destructible-terrain`), 되감기 (`?example=rewind`)
- 효과와 소리 · 파티클 (`?example=particles`), 조명 (`?example=lighting`), 화면 후처리 (`?example=postprocess`), 소리 (`?example=audio`)
- 게임플레이 · 상호작용과 트리거 (`?example=interaction`), 길 찾기 (`?example=navigation`), 대화와 퀘스트 (`?example=dialogue`), 컷신 (`?example=cutscene`), 사격과 발사체 (`?example=projectiles`), 행동 레시피와 상태 머신 (`?example=behavior-fsm`)
- 게임 구성 · 게임 UI (`?example=game-ui`), 씬 전환과 로딩 (`?example=scene-transition`), 저장과 불러오기 (`?example=save-load`), HUD·다국어·접근성 (`?example=hud`), 에셋 로딩: 취소와 재시도 (`?example=asset-loading`), 레벨 스트리밍 (`?example=level-streaming`)
- HD-2D · 공간과 이동 (`?example=hd2d-movement`), 부모·자식 연결 (`?example=attachments`), 조명과 그림자 (`?example=hd2d-shadows`), 화면 효과 (`?example=hd2d-effects`)
- 게임 데모 · 벽돌 깨기 (`?example=breakout`), 핀볼 (`?example=pinball`), 투석기와 탑 (`?example=catapult`), 플랫포머 (`?example=platformer`), 탑다운 슈터 (`?example=topdown-shooter`)
예제 화면은 재생 막대·실행 화면·아래 패널(설명·씬 파일·API·소스·엔진, 이벤트를 보내는 예제는 이벤트 탭도)·오른쪽 인스펙터(해 보기·볼 것)와 상태 막대의 엔진 수치로 이뤄진다.
상단에서 **한국어** 또는 **English**를 고르며, 실행 중에 바꿔도 예제의 조작값과 열린 탭을 유지한다.

- 화면 규칙, 패널 크기·언어 저장, 예제 모듈 계약, 예제 작성 규칙과 새 예제를 넣는 순서: [예제 사이트 안내](site/README.md)
- 앞으로 넣을 예제와 순서: [예제 사이트 계획](../docs/planning/example-site-rebuild-plan.md)

아래의 이전 예제(기능 실험실·물리 심화 실험실·게임 데모 4개)는 공개 사이트에서 빠졌다. 폴더는 그대로 두고 단독 실행할 수 있으며,
엔진 검사 데이터로 쓰인다(`topdown-shooter`의 Game Spec·골든 데이터, `minimal-game` 렌더 smoke, `physics-sandbox`의 Physics Spec 등).
옛 주소(`/starter-runtime/` 등)는 새 첫 화면으로 보내는 안내 페이지다.

## 예제 실행

저장소 루트에서 실행한다. Wasm·SDK·예제 dist를 처음 준비하거나 엔진 코드를 바꾼 경우 전체 빌드한다.

```bash
pnpm build
pnpm build:pages
pnpm preview:examples --host 0.0.0.0 --port 4173 --strictPort
```

`http://localhost:4173/`는 새 예제 사이트다. 사이트 틀만 고칠 때는 `pnpm --dir examples/site dev`로 연다.
이전 예제는 각 폴더의 단독 개발 명령(아래 표)으로 연다. 이전 예제 목록의 썸네일(`examples/shared/thumbnails/`)은 검사 데이터로 남긴다.

## 로컬 실험 앱과 Studio

| 단계 | 디렉터리 | 이 예제로 배우는 것 | 단독 개발 실행 |
| --- | --- | --- | --- |
| 기능 학습 | [starter-runtime](starter-runtime/README.md) | 한 번에 한 기능을 바꾸는 독립 실험 31종 | `pnpm dev:starter-runtime` |
| 물리 심화 | [physics-sandbox](physics-sandbox/README.md) | 충돌체·접촉/센서·관절·CCD·공간 질의 등 7개 시나리오. 실험실 물리 주제의 확장이며 헤더에 "엔진 기능 실험실 › 물리"를 표시한다. | `pnpm dev:physics-sandbox` |
| 게임 응용 | [breakout](breakout/README.md) | 충돌 → 반사·벽돌 제거·점수·파티클 | `pnpm dev:breakout` |
| 게임 응용 | [platformer](platformer/README.md) | 이동 컨트롤러 → 점프·착지·단방향/이동 발판 | `pnpm dev:platformer` |
| 게임 응용 | [topdown-shooter](topdown-shooter/README.md) | Game Spec → 이동·사격·적 웨이브·HUD·조명·오디오 | `pnpm dev:topdown` |
| 게임 응용 | [pixel-art](pixel-art/README.md) | 도트 원본 → 애니메이션·팔레트・노멀 조명·후처리 | `pnpm dev:pixel-art` |
| 소비자 게임 | [lantern-keep](lantern-keep/README.md) | create-game에서 시작해 공개 패키지 API만 쓴 Data Scene 게임. 방 전환·대화·저장·플레이테스트, 1.0 준비의 실제 게임 검증(V1-5) | `pnpm --dir examples/lantern-keep dev` |
| 제작 도구 | [Ferrum2D Studio](../apps/studio/README.md) | 씬·에셋 작성, 오브젝트 배치·카메라·도트 편집 | `pnpm dev:studio` |

각 명령은 독립된 Vite 서버를 실행한다. 기능별 31개 실험은 [starter-runtime 사용법](starter-runtime/README.md), 물리 7개 장면은 [시나리오 목록](physics-sandbox/README.md#scenario-catalog)에서 설정·조작을 확인한다.

## 코드 레시피

실행 앱이 아니라 게임에 복사해 쓰는 공개 API 코드 예시다. 엔진 문서가 링크하고 브라우저 검사가 같은 코드를 실행한다.

| 경로 | 내용 |
| --- | --- |
| [data-scene-native](data-scene-native/README.md) | Data Scene 기본 구성·화면 표현·HD-2D 공간 지형·이동 발판·공간 오디오 레시피와 검증용 glTF 모델 |

## 참고·자동 검증용으로 유지하는 경로

아래는 기본 예제 목록에 표시하지 않는다. 기존 URL과 검증은 유지한다.

| 경로 | 유지 이유 | 공개 학습 경로 |
| --- | --- | --- |
| [minimal-game](minimal-game/README.md) | 최소 bootstrap 및 preload/input/content/UI fixture | 기능 실험실, 새 프로젝트는 create-game 템플릿 |
| `starter-runtime/?mode=starter` | 사격 프로필·리플레이·reset 회귀(호환 물리로 실행) | 사격 실험 → Neon Outpost |
| `starter-runtime/?mode=playground` | 이전 이동·수집·물리 통합 회귀 | 해당 기능 실험 → 도트 정원 |

## 목록과 검증 관리

- [예제 사이트 카탈로그](site/src/catalog.ts)는 사이트에 표시할 예제와 순서를 정한다.
- `shared/exampleCatalog.json`: 로컬 앱의 분류, 경로, 목적, 조작·관찰, 실행 명령, 관련 기능, 상위 실험실 주제(`parent`). 게임 이름은 `<게임 이름> · <배우는 기능>` 형식이다.
- `shared/featureCatalog.json`: 독립 실험의 이름, 주제·2D/HD-2D 태그, 조작·관찰·API.
- `shared/featureTopics.json`, `physicsExamples.json`: 공통 주제 순서·설명과 물리 시나리오의 직접 진입점. `physicsExamples.json`은 물리 시나리오 이름의 단일 원본이며 물리 실험실도 이 이름을 쓴다.
- `shared/exampleHeader.ts`, `exampleTheme.css`: 로컬 실험 앱의 공통 탐색과 화면 토큰.
- `pnpm validate:example-catalog`: 중복 ID/경로·없는 명령·관련 기능·씬 파일 검사.
- `pnpm test:pages-build`: 사이트·Studio 빌드가 없거나 HTML이 잘못되면 기존 Pages를 지우기 전에 거절하는지, 사이트가 첫 화면이고 옛 예제 주소가 안내 페이지인지 검사한다.
- `pnpm test:example-site`: 예제 사이트 목록의 분류 순서·개수, 두 언어 검색, 카탈로그 데이터를 브라우저 없이 검사한다. PR CI에서 돈다.
- `pnpm smoke:example-site`: 빌드된 Pages에서 새 사이트 틀·예제 목록·검색·언어 전환·없는 예제 안내·옛 주소 이동·좁은 화면 서랍·넘침과,
  예제마다 화면·조작·씬 파일·리셋·렌더러 전환·떠날 때 자원 해제(시작 중 이동 포함)를 검사한다.
- `pnpm smoke:feature-examples`: 기능별 native 상태·픽셀·상호작용·자원 회귀.

게임 규칙은 Rust, 입력·렌더링·메뉴는 TypeScript 플랫폼 계층이 담당한다. 공통 UI가 시뮬레이션 상태를 소유하지 않는다.
통합 탐색은 Pages 빌드가 발행 HTML에 넣는 표식으로 활성화한다. 개별 dist를 같은 이름의 폴더에 단독 호스팅해도 다른 앱으로 잘못 연결하지 않는다.
