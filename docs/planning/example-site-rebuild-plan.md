# 예제 사이트 다시 만들기

상태: 승인 목록 22개 중 예제 21개를 마쳤다(PR #127, 2026-11-29 Pages 배포). 저장과 불러오기는 SDK 연결 API가 준비될 때까지 보류한다(2026-11-29 사용자 결정).
[2차 예제 목록](#2차-예제-목록-2026-11-30-승인) 21개를 승인했다(2026-11-30). 2차 예제 19개를 마쳤다(전체 40개). 묶음이나 예제 하나 단위로 진행하고, 결과를 보며 목록을 고친다.
[3차 예제 목록: 물리](#3차-예제-목록-물리-2026-12-06-승인)를 승인했다(2026-12-06). 1차 6개를 만들었다(2026-12-06, 전체 46개). 2차 5개(쌓기와 접촉, 충돌 분류와 마스크, 물리 틱과 보간, 되감기, 투석기와 탑)도 만들었다(2026-12-06, 전체 51개). 남은 것은 조사 항목인 3D 물리다.
지금 동작하는 틀·화면·예제 모듈 계약과 새 예제를 넣는 방법은 [예제 사이트 안내](https://github.com/silbaram/ferrum2d/blob/main/examples/site/README.md)가 기준이다.
이 문서에는 남은 일과 그 일을 제약하는 결정만 둔다.

## 결정 (2026-11-23 사용자 승인)

- 예제 사이트는 처음부터 다시 만든 편집기형 사이트이며, 예제는 하나씩 추가한다.
- 기존 예제(엔진 기능 실험실, 물리 심화 실험실, 게임 데모 4개)와 예제 갤러리는 공개 사이트에 다시 올리지 않는다.
  예제 폴더는 엔진 검사 데이터로 남긴다. `topdown-shooter`는 Game Spec·골든 데이터로 테스트·스크립트·CI에서,
  `minimal-game`은 렌더 smoke에서, `physics-sandbox`의 Physics Spec은 Rust 물리 테스트에서 읽는다.
- 예제를 넣을 때 필요한 코드·에셋만 옛 폴더에서 참고하거나 복사한다. 쓰지 않게 된 폴더는 검사 의존을 옮긴 뒤 따로 정리한다.
- 예제는 옛 목록을 옮기지 않고, 필수 기능을 눈으로 확인하는 기준으로 새로 정한 아래 목록으로 채운다(2026-11-24 승인).
- Studio(제작 도구)와 문서 사이트는 예제 사이트와 함께 지금처럼 발행한다.

## 예제 목록 (2026-11-24 승인)

기준: 한 예제에 기능 하나, 조작하면 화면이 바로 바뀌고, 엔진이 실제로 한 일은 상태 막대 수치로 확인한다.
씬 JSON은 모든 예제의 '씬 파일' 탭에서 보여 주므로 따로 예제로 만들지 않는다. 목록 분류도 이 묶음을 그대로 쓴다.

| 분류 | 완료 | 남은 예제 |
| --- | --- | --- |
| 그리기 | 스프라이트 그리기, 타일맵, 스프라이트 애니메이션, 레이어와 그리기 순서, 글자, 많이 그리기 | — |
| 움직임과 화면 | 입력, 카메라, 픽셀 퍼펙트 | — |
| 충돌과 물리 | 충돌과 트리거, 캐릭터 이동, 강체 물리, 광선과 영역 찾기 | — |
| 효과와 소리 | 파티클, 조명, 화면 후처리, 소리 | — |
| 게임 구성 | 게임 UI(HUD·9-slice), 씬 전환과 로딩 | 저장과 불러오기 |
| 게임 데모 | 벽돌 깨기(충돌·입력·파티클·점수), 플랫포머(캐릭터 이동·9-slice 지형·이동 발판·카메라) | — |
| 도구 | Ferrum2D Studio, 코드 레시피(목록에서 새 창으로 여는 링크) | — |

- 넣은 순서: 스프라이트 그리기 → 충돌과 트리거 → 벽돌 깨기 → 타일맵 → 입력 → 카메라 → 캐릭터 이동 → 플랫포머 → 스프라이트 애니메이션 → 레이어와 그리기 순서 → 글자 → 많이 그리기 → 픽셀 퍼펙트 → 강체 물리 → 광선과 영역 찾기 → 파티클 → 조명 → 화면 후처리 → 소리 → 게임 UI(HUD·9-slice) → 씬 전환과 로딩.
- 픽셀 퍼펙트는 적용 계약상 가상 해상도와 `display.fit`을 함께 켤 수 없다. 가상 모드에서는 `fit: false`로 두고, '화면 맞춤'을 고르면 640×384의 `fit`을 사용한다.
- 벽돌 깨기에서 벽돌이 깨지면 그 자리에 짧은 파티클을 한 번 방출한다(2026-11-29 사용자 승인).
- 캐릭터 이동 예제를 만들며 찾은 캡슐 컨트롤러 문제 세 가지를 엔진에서 고쳤다(2026-11-29): 천천히 걸으면 반지름보다 높은 계단을
  오르지 못함, 걸을 수 있는 가파른 경사 밑에서 땅을 잃고 공중에 낌, 계단 앞에 멈춘 뒤 한도를 올리면 가끔 오르지 못함.
  계단 한도는 이제 계단 높이로 정확히 적용한다. Rapier 수정은 `crates/ferrum-core/vendor/rapier3d/FERRUM-PATCHES.md`의
  '고정 계단의 착지 위치와 높이 한도'에 있다.
- 캐릭터 이동과 플랫포머 예제는 점프를 한 번 보내고 좌우 속도만 따로 갱신한다. 캐릭터 이동 예제의 계단·경사 한도는 실행 중인 캐릭터의 접지와 수직 속도를 유지하며 바꾼다.
- 다음 예제는 아래 '2차 예제 목록'으로 정했다. 이동 발판은 캐릭터 이동과 플랫포머에 들어갔다.
- 네이티브 게임 파일로 저장하는 예제는 복원한 Engine에 Data Scene 도구를 다시 연결하는 SDK API가 먼저 필요하다
  ([엔진 확장 후보](feature-candidates.md#엔진-확장-후보)).

## 2차 예제 목록 (2026-11-30 승인)

2026-11-29 초안, 2026-11-30 사용자 승인. 기준은 1차와 같다. 한 예제에 기능 하나, 조작하면 화면이 바로 바뀌고, 엔진이 한 일은 상태 막대 수치로 확인한다.
고른 순서는 둘이다.

1. 옛 기능 실험실과 게임 데모에 있었지만 새 사이트에 없는 기능. 이 기능들의 공개 링크는 지금 새 사이트 첫 화면으로 넘어간다.
2. 엔진의 핵심인데 공개 체험이 없던 기능: 관절, 고속 충돌, 도트 후처리, 외부 에셋 가져오기, 행동 레시피.

더 깊은 변형은 3차 후보로 둔다. 상태 막대 수치는 제안이며, 예제를 만들 때 엔진이 실제로 내는 값으로 정한다.
목록은 고정이 아니다. 묶음이나 예제를 마칠 때마다 결과를 보고 예제를 더하거나 빼거나 고치며, 바꾼 내용은 날짜와 함께 이 절에 적는다.

| 분류 | 예제 | 보여 줄 것과 조작 | 상태 막대 | 가져올 곳 |
| --- | --- | --- | --- | --- |
| 게임플레이(새 분류) | 상호작용과 트리거 (완료) | 다가가면 뜨는 안내, 스위치로 문 열기, 구역 출입 | 가까운 대상과 거리, 문 상태, 구역 안 개수 | 실험실 `interaction`(`featureGameplay.ts`) |
| 게임플레이 | 길 찾기 (완료) | 벽 반대편을 누르면 장애물을 돌아가는 경로. 벽 칸을 칠하면 경로를 다시 찾음 | 경로 점 수, 경로 길이, 다시 찾은 횟수 | 실험실 `navigation`(`featureNavigation.ts`) |
| 게임플레이 | 대화와 퀘스트 (완료) | 수락·거절 선택지, 플래그 조건, 퀘스트 목표 완료 | 대화 노드, 퀘스트 단계와 목표 | 실험실 `dialogue`(`featureContent.ts`) |
| 게임플레이 | 컷신 (완료) | 재생·건너뛰기·자막·효과음, 동작 감소 | 진행 시간, 현재 단계 | 실험실 `cutscene`(`featureCutscene.ts`) |
| 게임플레이 | 사격과 발사체 (완료) | 같은 속도로 일반·벽 관통·반사 탄 비교 | 화면 내 탄 수, 반사 횟수, 명중 수 | 실험실 `projectiles`(`featureProjectiles.ts`, `featureExtras.ts`) |
| 게임플레이 | 적 AI와 전투 (보류) | 장애물을 돌아 쫓아오는 적, 근접 피해와 원거리 발사 | 적 상태(순찰·추적·공격), 체력 | 실험실 `ai-combat`(`featureSpatialLab.ts`, HD-2D 장면이었음, 평면으로 옮김) |
| 게임플레이 | 행동 레시피와 상태 머신 (완료) | 씬 문서의 Behavior Recipe·FSM으로 순찰과 추적이 바뀜. 조건값 조절 | 현재 상태, 전환 횟수 | 새로 작성([Authoring API](../engine/public-api/authoring.md)) |
| 충돌과 물리 | 관절 (완료) | distance·rope·spring·revolute·prismatic·weld 중 고르고 끌어서 흔들기 | 관절 종류와 수, 연결 거리나 각도 | `physics-sandbox` 관절 시나리오, 씬 문서 `physics.joints` |
| 충돌과 물리 | 고속 충돌 (완료) | 빠른 공과 얇은 벽. 연속 충돌을 끄면 통과하고 켜면 막힘. 속도 조절 | 통과 수, 막힌 수 | 새로 작성(`configureAutoRigidBodyStep({ continuous })`) |
| 충돌과 물리 | 지형 파괴 (완료) | 눌러서 지형 깎기, 공이 떨어져 바뀐 충돌 확인, 초기화 | 깎은 픽셀, 다시 만든 충돌 청크 수 | 실험실 `destructible-terrain`(`featureTerrain.ts`). 픽셀 마스크의 청크 갱신 결과와 공 위치를 읽음 |
| 그리기 | 스프라이트 재질 (완료) | 원본·팔레트 교체·피격 색·외곽선 | 쓰는 재질, 드로우 콜 | 실험실 `sprite-materials`(`featureDisplay.ts`) |
| 그리기 | 도트 후처리 (완료) | 팔레트 스왑·색 양자화·디더·스캔라인 | 후처리 패스, 팔레트 색 수 | `pixel-art`의 비교 화면, [도트 후처리](../engine/public-api/core.md#도트-후처리) |
| 게임 구성 | HUD·다국어·접근성 (완료) | 한국어·영어, 글자 크기, 고대비, 동작 감소 | 언어, 글자 배율, 대비 | 실험실 `hud`(`featureContent.ts`) |
| 게임 구성 | 에셋 로딩: 취소와 재시도 (완료) | 느린 응답 중 취소, 실패 뒤 재시도. 첫 로딩과 재사용은 씬 전환 예제에 있으므로 뺌 | 진행 n / m, 실패 수, 다시 시도 수 | 실험실 `asset-loading`(`featureLoading.ts`) |
| 게임 구성 | 레벨 스트리밍 (완료) | 구역을 옮기면 그 구역만의 텍스처를 해제하고 공통 바닥은 유지 | 불러온 구역, 텍스처 수와 바이트 | 실험실 `streaming`(`featureStreaming.ts`) |
| 게임 구성 | 외부 에셋 가져오기 (보류) | Aseprite 애니메이션(trim·slice)과 Tiled·LDtk 맵을 같은 화면에 | 가져온 프레임·타일·엔티티 수 | 새로 작성. 원본 파일도 에셋 스크립트가 코드로 만든다 |
| HD-2D(새 분류) | 공간과 이동 (완료) | 경사로, 층 전환, 승강·수평 발판 | 층, 높이, 발판 탑승 | 실험실 `hd2d-movement`(`featureSpatialLab.ts`, `featureSpatialScenes.ts`) |
| HD-2D | 부모·자식 연결 (완료) | 수레를 옮기고 돌리면 짐이 따라감. 연결 해제와 복귀 | 연결 수, 자식의 월드 위치 | 실험실 `attachments`(`featureSpatialLab.ts`), 공간 씬의 `spatial.attachments`. 1묶음에서 옮김(2026-11-30) |
| HD-2D | 조명과 그림자 (완료) | 점광원·태양·혼합, 태양 방위와 고도, hard·PCF, 그림자 비교 | 광원 수, 그림자 패스 | 실험실 `hd2d-environment`, `hd2d-shadow-proxy`(`featureSpatialEnvironment.ts`, `featureSpatialShadows.ts`) |
| HD-2D | 화면 효과 (완료) | 안개·Bloom·AO·DOF·톤매핑을 켜고 끄기 | 켠 효과, 패스 수 | 실험실 `hd2d-environment` |
| 게임 데모 | 탑다운 슈터 (완료) | 이동·조준·발사, 적 웨이브 | 점수, 웨이브, 적 수 | `topdown-shooter` Game Spec |

- 넣은 순서(2차): 상호작용과 트리거 → 길 찾기 → 대화와 퀘스트 → 컷신 → HUD·다국어·접근성 → 사격과 발사체 → 행동 레시피와 상태 머신 → 탑다운 슈터 → 관절 → 고속 충돌 → 지형 파괴 → 스프라이트 재질 → 도트 후처리 → 에셋 로딩: 취소와 재시도 → 레벨 스트리밍 → 공간과 이동 → 부모·자식 연결 → 조명과 그림자 → 화면 효과.
- 합계 21개다. 다 넣으면 사이트 예제는 42개가 되고, 저장과 불러오기는 그대로 보류한다.
- 진행 묶음은 다섯이다. 공개 링크가 끊긴 게임플레이를 먼저 하고, 새 틀 작업이 큰 HD-2D를 마지막에 둔다.
  1. 게임플레이 기초: 상호작용과 트리거 → 길 찾기 → 대화와 퀘스트 → 컷신 → HUD·다국어·접근성
  2. 전투: 사격과 발사체 → 적 AI와 전투 → 행동 레시피와 상태 머신 → 탑다운 슈터
  3. 물리와 표현: 관절 → 고속 충돌 → 지형 파괴 → 스프라이트 재질 → 도트 후처리
  4. 자원: 에셋 로딩 → 레벨 스트리밍 → 외부 에셋 가져오기
  5. HD-2D: 공간과 이동 → 부모·자식 연결 → 조명과 그림자 → 화면 효과
- 3차 후보(2차 승인에 들지 않음):
  - 군중 회피
  - 2D 고급 조명: 표면 조명(lit), 2D HDR, 빛 패턴(cookie), 다각형 차폐, 건물 지면 그림자
  - HD-2D 심화: 다중 점광원 그림자, PCSS, 빛줄기, Light Probe, 높이 안개, GLB 모델과 LOD
  - 렌더 텍스처
  - 진단: 프로파일러, 프레임 기록
  - '작은 빛의 정원' 데모
  - 저장과 불러오기(SDK API 이후)

### 조명과 그림자·화면 효과 검증

- 조명 예제는 같은 위치의 등불 빌보드와 그림자 전용 모델을 번갈아 그림자 원본으로 쓴다. 실험실의 가로등 부피를 빌보드 높이 54에 맞춰 0.59배로 줄였다. 지면에서 그림자 방향과 길이를 비교할 수 있게 카메라와 단차를 배치했다.
- 숨은 부피는 같은 자리의 등불 빌보드에도 그림자를 드리워 기둥에 줄무늬를 만든다. 그래서 등불 빌보드는 그림자를 받지 않는다(`receiveShadow: false`, SDK 후보 '그림자 전용 부피와 같은 자리의 빌보드'). 등불 그림은 늘어나지 않게 표시 크기 24×54로 그린다.
- 렌더러는 그림자 맵이 바뀔 때만 다시 그리므로, 상태 막대는 설정을 바꾼 뒤 가장 많이 다시 그린 프레임의 패스와 삼각형을 보인다. WebGL2와 오프스크린 WebGPU에서 태양·점광원·혼합의 최대 그림자 패스는 1·6·7, 그림자 삼각형은 84·204·288이다. 지형 상자 셋이 36, 등불 부피가 48, 표시 평면이 2이고, 혼합에서 표시 평면으로 바꾸면 104, 그림자를 끄면 0이다.
- 화면 효과 예제는 발광 창을 초점 거리 근처에 두고 나무를 앞뒤에 배치했다. 카메라는 창 정면에서 시작해 양쪽으로 60° 돌려도 창이 보인다. 뒤쪽 나무는 단차 옆에 두었다. 나무 그림은 31×51을 1.2배로 같은 비율로 키워 보인다.
- 고정된 화면에서 안개·Bloom·AO·DOF·ACES를 각각 켜서 픽셀 변화를 확인했다. 효과 목록은 적용된 문서에서, Bloom·AO·DOF 샘플 예산(32·16·13, 끄면 0)은 렌더러에서 읽는다. 효과 드로우 콜은 이 장면의 모든 조합에서 1(효과가 한 합성 패스를 공유)이라 상태 막대에 두지 않는다.
- Bloom 빛이 닿은 배경 픽셀은 검은색 위에 빛을 더해 그려져, 밝은 단차와 안개 낀 지면의 가장자리에 검은 띠가 생긴다(WebGL2·WebGPU 같은 구조, SDK 후보 '공간 Bloom과 배경 픽셀'). 화면 효과 예제는 배경색을 검정으로 둬 띠를 감춘다.
- smoke는 두 예제를 한국어 1440px WebGL2와 오프스크린 WebGPU로 검사한다. 영어·좁은 화면·렌더러 전환은 다른 예제에서 사이트 틀로 검사한다.
  2026-12-01 사용자가 GPU가 있는 브라우저에서 두 예제의 WebGPU 화면과 조작(태양 방향, 그림자 원본, 효과 켜고 끄기)을 확인했다.

### 공간과 이동 검증

- 공간 씬은 기존 렌더러를 소유하는 `createFerrumRuntime`에 넘긴다. `spatial.actor`가 있는 문서는 SDK가 실험실과 같은 레거시 높이 구간 경로를 고른다.
  예제는 `physicsBackend: "legacy"`로 그 경로를 명시해 고정한다.
  이동·층 전환·발판 운반은 엔진이 처리하며, 층과 발 높이는 `getPhysicsEntity(...).heightSpan`에서 읽는다.
- 카탈로그의 `viewport`로 16:9 화면을 정하고, 공간 카메라만 바꿀 때는 이동 상태를 유지한다.
  평면용 `display.fit`과 공간 카메라를 함께 쓰면 런타임 초기 검증에서 거절된다.
- 승강 코스의 동쪽 지면은 발판과 같은 0층이다. 층을 바꾸려면 연결을 작성해야 하며, 이 코스는 발판 운반과 내리기를 보인다(실험실과 같음).
- 엔진의 공간 캐릭터는 S를 +y로 옮기고, 이 카메라에서 +y는 화면 안쪽이다. 예제는 `inputTransform`으로 W와 S를 바꾼다.
  카메라를 돌려도 입력은 지면 축 기준이다. [예제 작성에서 찾은 SDK 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보)에 기록했다.
- 기본 Chromium에서 WebGL2 화면과 WebGPU 요청의 WebGL2 전환을 확인했다. Chromium 148.0.7778.96에
  `--enable-unsafe-webgpu --use-vulkan=swiftshader`를 주면 소프트웨어 어댑터는 열리지만 장치가 `destroyed: Device was destroyed.`로 종료되고
  예제의 드로우 콜은 0이다. 같은 실행 옵션에서 SDK 없이 64×64 WebGPU 캔버스를 빨간색으로 clear 해도 장치가 종료됐고 픽셀은 `[0, 0, 0, 0]`이었다.
  2026-11-30 사용자가 GPU가 있는 브라우저에서 WebGPU 화면과 경사로·발판·카메라 회전 조작을 확인했다.

**통합 물리 이관 조사(2026-12-02).** 세 코스의 실제 씬 파일에서 주인공을 반지름 4·반높이 8인 캡슐로 바꿔 공개 SDK와 Wasm에서 60Hz로 실행했다. 빌보드 발 기준점은 `renderOffset: [0,-12,0]`, 중력은 Y −980, `lengthUnit`은 100, `skinWidth`는 0.1로 뒀다. 예제는 현재 코스의 조작과 하차 위치를 유지하도록 레거시로 둔다.

| 코스 | 통합 물리에서 확인한 동작 | 이관할 때 바꿀 씬·검사 |
| --- | --- | --- |
| 경사로 | 기존 W/S 교환으로 위·아래층을 걸어서 오가고 A/D는 X축을 따라 움직였다. Core에서 경사로 끝의 접지 검사를 고친 뒤 기본 격자 8로 위층 (0, 68)까지 직행 경로를 찾았다. 생성 직후에는 probe 199회, 아래층 (0, −64)으로 복귀한 뒤에는 198회를 썼고 두 경우 모두 1층에 도착했다. `cellSize: 1`에서는 이동 중 카메라를 −27° 돌려도 1층 (0, 68)에 도착하고 0층 (0, −64)으로 돌아왔다. 같은 위층 좌표에 층 0을 주면 거절했다. `connections`를 비워도 두 경로가 성립했다. | 기본 격자 8에서 위층 목표의 도착 상태와 지지 층을 확인한다. 위층 표면 Y는 44, 캡슐 발은 약 44.10이므로 발 높이에는 접촉 여유를 허용한다. |
| 경사로 수동 등반 후 복귀 | 통합 경로의 접지 높이 판정을 고쳤다. Core 회귀 `native_navigation_returns_to_lower_floor_after_manual_ramp_climb`에서 수동으로 1층에 오른 뒤 0층 (0, −64)으로 복귀한다. 생성 직후에는 격자 간격 1·8 모두 1층 (0, 52.77)에 도착한다. | 예제를 통합 물리로 이관할 때 브라우저에서 W로 위층에 오른 뒤 ‘아래층으로 이동’을 눌러 실제 도착과 지지 층을 다시 확인한다. |
| 승강 발판 | 탑승 수 1로 상승하지만 원래처럼 발판 끝과 동쪽 지형을 X=26에서 맞붙이면 표면 Y=22.8에서 `blockedPlatforms=1`로 멈췄다. 동쪽 지형을 X=26.1로 옮긴 실험에서는 오른쪽 키로 높이 36의 지형에 내려 탑승 수가 0이 됐다. | 지형 사이의 간격을 정하고, 탑승 중 상승과 동쪽 지형에 내린 뒤의 높이·탑승 수를 모두 확인한다. |
| 수평 발판 | 탑승 수 1로 X=62.09까지 운반된 뒤 오른쪽으로 걸어 동쪽 지면에 내렸다(X=115.36, 지지면 Y=0, 탑승 수 0). 너무 일찍 내리면 틈으로 떨어졌다. 동쪽 목표는 발판이 떨어져 있을 때 `noPath`, 접안 직전에는 요청을 수락했다. | 하차 시점을 발판 위치에 맞추고 접지와 탑승 해제를 검사한다. 미래의 접안까지 기다리는 목적지 이동은 SDK 후보로 기록했다. |

층·발/표면 높이는 `queryUnifiedPhysicsCharacterSupport`, 지면 위치는 `queryUnifiedPhysicsBodyStates`의 (X, −Z), 그 틱의 탑승 수는 `dataSceneMovingPlatformStats().carriedBodies`로 모두 읽을 수 있다. 아래 제약 샘플에서도 캡슐 중심 Y는 2, 발 높이는 1.25이며 착지 후 층은 0이다. [Core API](../engine/public-api/core.md#공간-바디형상캐릭터)

```sh
node --input-type=module <<'JS'
import { readFile } from 'node:fs/promises';
import { createEngine, initializeFerrumWasm, UNIFIED_PHYSICS_STATE_LAYOUT as body }
  from './packages/ferrum-web/dist/core.js';
import { applyDataSceneAuthoringDocument } from './packages/ferrum-web/dist/authoring.js';
await initializeFerrumWasm(await readFile('packages/ferrum-web/pkg/ferrum_core_bg.wasm'));
const engine = await createEngine();
try {
  const scene = JSON.parse(await readFile('docs/engine/samples/data-scene-constraints.scene-authoring.json', 'utf8'));
  const { actor } = applyDataSceneAuthoringDocument(engine, scene, { textureId: () => 11 }).entityHandles;
  const row = engine.queryUnifiedPhysicsBodyStates(new Uint32Array([actor.entityId, actor.entityGeneration]));
  console.log(Array.from(row.floats.slice(body.position, body.position + 3)));
  const handles = new Uint32Array([actor.entityId, actor.entityGeneration]);
  console.log(engine.queryUnifiedPhysicsCharacterSupport(handles));
  for (let i = 0; i < 120; i++) engine.stepRigidBodies(Math.fround(.01));
  console.log(engine.queryUnifiedPhysicsCharacterSupport(handles));
} finally {
  engine.destroy();
}
JS
```

### 부모·자식 연결 검증

- 수레와 짐 상자는 예제 스크립트가 만든 GLB 공간 모델이다. 짐 상자에는 정적 높이 구간 바디가 있다. `spatial.attachments`는 짐을 수레 기준 X −16, 높이 14에 놓는다.
- 처음 구현은 짐을 빌보드로 두었다. 연결은 부모의 yaw를 빌보드의 화면 안 회전으로 넘기고, 그림의 기준점(아래 가운데)을 축으로 돌린다.
  그래서 수레를 돌리면 짐 그림이 기울고 아래쪽이 수레 바닥에 묻혔다(2026-12-01 사용자 WebGPU 확인에서 발견). 짐을 수레 난간 안에 들어가는 상자 모델로 바꿨다.
- 같은 확인에서 WebGPU의 모델 가장자리가 WebGL2보다 계단처럼 보였다. WebGPU 렌더러에 MSAA 설정이 없기 때문이며 [예제 작성에서 찾은 SDK 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보)에 기록했다.
- 수레 X를 42로 옮기면 짐 위치는 `(26, 0, 14)`다. 수레를 90° 돌리면 `(42, −16, 14)`다. 연결을 끄고 수레 X를 −46으로 옮겨도 짐이 그 자리와 방향을 유지하며, 다시 연결하면 `(−46, −16, 14)`로 돌아간다. 평면 그리기 명령은 0이다.
- 씬 적용 후 레거시 높이 구간 바디의 회전은 공개 `setPhysicsBodyRotation`으로 설정한다. 수레 X가 42인 문서에서 `rotationRadians: 1.5707963267948966`만 넣어 적용하면, `getPhysicsEntity(cart)`의 회전은 0이고 짐은 `(26, 0, 14)`에 있다. 같은 수치를 회전 setter에 주면 짐은 `(42, −16, 14)`로 이동한다.
- 인스턴스 `rotationRadians`는 스프라이트와 충돌체만 돌린다. 충돌체는 회전한 박스로 굳고, 충돌 검사에서 바디 회전이 한 번 더 더해진다.
  그래서 문서 회전과 setter를 함께 쓰면 충돌체가 두 번 돈다(문서 90°와 setter 90°이면 충돌체는 180°). 예제는 문서에 회전을 적지 않고 setter만 쓰므로, 씬 파일에는 수레 회전이 없다.
- WebGPU는 미리 올린 모델만 그린다. 첫 구현은 `preloadSpatialModels`를 부르지 않아 WebGPU에서 첫 공간 프레임이 `WebGPU spatial models must be preloaded before scene activation`으로 멈췄다.
  리뷰에서 SwiftShader WebGPU로 재현했고, 예제는 등록 뒤 미리 올리기를 기다린다. 다시 적용할 때는 `bindSpatialExample`이 렌더러를 `spatialModelPreparer`로 넘긴다.
- 런타임은 공간 카메라와 지형을 먼저 적용한 뒤 수레 모델을 등록하고, 전체 씬을 적용한 뒤 첫 화면을 그린다. 바디 회전과 시작 전 모델 등록은 [예제 작성에서 찾은 SDK 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보)에 기록했다.
- 한국어·영어와 1440·390·320px 화면을 확인했다. 예제 사이트 smoke는 이제 공간 예제를 SwiftShader WebGPU의 화면 밖 대상으로도 열어 렌더러, 드로우 콜, 모델 수와 페이지 오류를 확인한다. 미리 올리기를 뺀 코드는 이 단계에서 실패한다.
  캔버스 표시는 SwiftShader로 확인할 수 없다. 2026-12-01 사용자가 GPU가 있는 브라우저에서 상자 모델 버전의 WebGPU 화면과 조작을 확인했다(가장자리 계단은 위 SDK 후보).

### 외부 에셋 가져오기 확인

2026-11-30 사용자 결정: 공개 API가 마련될 때까지 보류한다. Tiled·LDtk와 trim 없는 Aseprite만 담는 축소 예제는 만들지 않는다.

4묶음의 에셋 로딩과 레벨 스트리밍을 완료했다. 외부 에셋 가져오기는 Aseprite의 잘린 프레임 복원·태그 애니메이션·slice를
예제에서 함께 쓸 수 있는 공개 API가 마련될 때까지 보류한다. Tiled와 LDtk의 가져오기 함수는 `@ferrum2d/ferrum-web/starter-scenes`에 있다.

SDK를 빌드한 저장소 루트에서 Aseprite JSON 두 프레임을 넣어 재현한다.

```sh
node --input-type=module <<'JS'
import { importAsepriteAtlas } from './packages/ferrum-web/dist/authoring.js';
const frame = (filename, x, offsetX, offsetY, duration) => ({
  filename, frame: { x, y: 0, w: 8, h: 10 }, trimmed: true,
  spriteSourceSize: { x: offsetX, y: offsetY, w: 8, h: 10 },
  sourceSize: { w: 16, h: 16 }, duration,
});
const raw = {
  frames: [frame('idle.png', 0, 3, 4, 150), frame('signal.png', 8, 1, 2, 225)],
  meta: {
    size: { w: 16, h: 10 },
    frameTags: [{ name: 'pulse', from: 0, to: 1, direction: 'forward' }],
    slices: [{ name: 'anchor', keys: [
      { frame: 0, bounds: { x: 3, y: 4, w: 8, h: 10 }, pivot: { x: 2, y: 5 } },
    ] }],
  },
};
console.log(JSON.stringify(importAsepriteAtlas(raw, { texture: 'beacon', sizeSource: 'source' }), null, 2));
JS
```

기대 결과는 원래 16×16 프레임 안의 오프셋 (3, 4)·(1, 2), `pulse`의 프레임 시간 150·225ms, `anchor`의 피벗 정보다.
실제로는 두 atlas 프레임의 UV, 16×16 표시 크기와 프레임 이름만 반환한다. 원본 크기 옵션은 표시 크기를 지정하며 trim 복원, 태그 및 slice 정보는
[공개 atlas 가져오기 API](../engine/public-api/authoring.md#aseprite-atlas-import)의 반환값에 없다.
이 처리는 현재 Studio의 `placementAsepriteTrim.ts`, `placementAsepriteAnimation.ts`, `placementAsepriteSlices.ts`에 있다.
공개로 재사용할 수 있는 형태는 [SDK 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보)에 기록했다.

### 평면 적 AI와 전투 확인

적이 장애물을 돌아 추적하는 전투 예제는 보류한다. 평면 Data Scene의 `navigation`은 주 조작 캐릭터의 길 찾기에 쓴다.
전투에서 일반 Chase는 표적을 직접 향한다. 엔진이 적의 장애물 우회를 맡는 길은 공간 씬의 `gameplay.combatNavigation`뿐이고, 지형·카메라가 필요하다.
평면에서도 `queryTilemapNavigationPath`로 경로를 구한 뒤 예제 코드가 적의 목표 지점을 몇 번씩 옮겨 줄 수는 있다. 다만 경로 따라가기를 TypeScript가 맡게 된다.

재현은 SDK 빌드가 있는 저장소 루트에서 실행한다. 기존 평면 씬의 장애물 격자와 주 조작 캐릭터를 유지한 채 전투 길 찾기를 켜면,
씬을 실행하기 전에 `sceneAuthoring.gameplay.combatNavigation`에서 `requires spatial terrain and camera`로 거절한다.

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs';
import {resolveSceneAuthoringDocument} from './packages/ferrum-web/dist/authoring.js';
const scene = JSON.parse(readFileSync('examples/site/src/examples/navigation/scene.json', 'utf8'));
scene.gameplay = {...scene.gameplay, combat: true, combatNavigation: {}};
resolveSceneAuthoringDocument(scene);
JS
```

평면의 적 길 찾기를 지원할지, 공간 씬 범위에서 다룰지 결정이 남아 있다.

### 평면 부모·자식 연결 확인

2026-11-30 사용자 결정: 아래 1번. 부모·자식 연결은 5묶음(HD-2D)의 공간 예제로 만든다.

[공간 씬의 attachment](../engine/data-scene-spatial.md#모델-고도화-재질-batch움직이는-묶음청크lod)는
`spatial.attachments`에 기록하며 루트 부모가 공간 모델이나 빌보드여야 한다.

재현은 길 찾기 씬의 `scout`과 `floor`를 보통 2D 스프라이트로 두고, `floor`에 부모
`scout`을 지정한다. 기대 결과는 부모 이동·회전에 따라 자식 위치가 바뀌는 것이다.
`resolveSceneAuthoringDocument`에 최상위 `attachments: { floor: { parent: "scout" } }`을
전달하면 해석 결과에 연결이 생기지 않는다. 기존 실험의 `spatial.camera`·`spatial.terrain`을
가져오고 모델과 빌보드를 비운 뒤 동일한 연결을 `spatial.attachments`에 두면
`root parent must reference an authored model or billboard`로 거절한다.
검토한 선택지는 세 가지였다.

1. **5묶음(HD-2D)의 공간 예제로 옮긴다.** `spatial.attachments`를 계약대로 쓴다. 공간 씬 틀이 생긴 뒤에 만든다.
2. **평면에서 고정 관절로 보인다.** 씬 문서 `physics.joints`의 `kind: { type: "fixed" }`는 planar에서도 돈다
   (`crates/ferrum-core/src/physics3d/joint_tests.rs`). 수레를 `kinematic-position`, 짐을 고정 관절로 묶은 동적 body로 두면
   짐이 이동·회전을 따라온다. 해제와 복귀는 `removeUnifiedPhysicsJoint`·`createUnifiedPhysicsJoint`, 연결 수는
   `queryUnifiedPhysicsJointStates`로 읽는다. 다만 정확한 변환 계층이 아니라 물리 구속이고, 양쪽 모두 물리 body여야 한다.
   3묶음의 '관절' 예제와 겹친다.
3. **평면 변환 계층 API를 새로 설계한다.** 엔진 작업이며 예제 목록 밖의 결정이다.

### 2차 목록 진행 결정 (2026-11-30 승인)

- **목록 분류:** '게임플레이'와 'HD-2D' 두 분류를 새로 둔다. 분류 수가 바뀌므로 목록 테스트와 smoke의 수치를 함께 고친다.
- **옛 HD-2D 장면:** 실험실의 AI 전투와 부모·자식 연결은 HD-2D 장면이었다. 새 사이트에서는 평면 장면으로 옮겨 기능 하나만 보인다. 평면에서 안 되는 기능이 있으면 그 예제를 멈추고 다시 정한다.
  부모·자식 연결은 평면에서 쓸 수 없어 5묶음으로 옮겼다(2026-11-30, 위 '평면 부모·자식 연결 확인').
- **HD-2D 묶음:** 첫 예제에서 공간 씬 적용, 카메라 회전, 실행 화면 비율을 틀에 추가했다.
  이 묶음은 GPU가 있는 브라우저에서 WebGPU 화면을 확인하는 것을 완료 조건에 넣는다. 로컬 Chromium에는 WebGPU 어댑터가 없다.
- **탑다운 슈터:** 테스트의 골든 데이터인 원본 Game Spec을 읽기 전용 탭에서 확인할 수 있다.
- **관절과 고속 충돌:** Physics Spec 탭이나 '선택한 물체' 구역을 쓸 수 있다. 쓰게 되면 그 화면 요소도 함께 만든다.
- **에셋 로딩과 레벨 스트리밍의 smoke:** 씬 전환처럼 파일 응답을 붙잡아 진행 중 상태와 취소를 확인한다.
- **링크와 옛 폴더:** 예제가 들어올 때마다 기능 안내 문서의 옛 실험 링크를 새 예제로 바꾼다.
  옛 폴더는 검사가 더 쓰지 않게 되면 정리한다.

## 3차 예제 목록: 물리 (2026-12-06 승인)

2026-12-06 검토, 같은 날 사용자 승인. 물리 예제 7개가 기초를 다루지만, 엔진에 있는 다음 기능을 쓰는 예제는 없었다(사이트 예제 코드 검색).
충돌 충격과 효과(`configurePhysicsContactImpacts`, `configurePhysicsImpactFeedback`), 접촉면·충격량 관측(`queryUnifiedPhysicsContactManifolds`,
`queryUnifiedPhysicsObservations`), 지속 힘(`addUnifiedPhysicsForces`), 질량과 무게중심(`setUnifiedPhysicsMassProperties`),
실행 중 충돌체 바꾸기, 충돌체 단위 충돌 이벤트(`drainUnifiedPhysicsCollisionEvents`), 물리 틱과 표시 보간, 되감기,
3D 월드의 동적 물체, 여러 관절을 엮은 장치(사슬·다리·인형·차량).

| 묶음 | 분류 | 예제 | 보여 줄 것과 조작 |
| --- | --- | --- | --- |
| 1차 | 충돌과 물리 | 충돌 충격과 효과 (완료) | 나무·쇠·유리 상자를 떨어뜨리거나 던지면 세게 부딪힐 때만 재질별 소리와 불꽃. 같은 두 물체가 연달아 부딪혀도 효과가 반복되지 않음 |
| 1차 | 물리 장치 | 흔들다리와 사슬 (완료) | 널빤지를 이은 다리, 쇠사슬, 관절 인형. 관절에 걸린 힘을 색으로 보이고, 한계를 넘으면 끊어짐 |
| 1차 | 물리 장치 | 차량 (완료) | 모터 바퀴와 스프링 서스펜션의 짐차가 울퉁불퉁한 언덕을 넘으며 짐을 나름 |
| 1차 | 물리 장치 | 바람과 부력 (완료) | 통과 상자가 밀도에 따라 물에 뜨거나 가라앉고, 선풍기 앞에서 밀림. 부력은 예제가 힘을 계산해 넣음 |
| 1차 | 물리 장치 | 무게중심 (완료) | 다시 일어서는 오뚝이, 짐을 한쪽에 실어 비탈에서 넘어지는 수레. 무게중심을 옮기는 조작 |
| 1차 | 게임 데모 | 핀볼 (완료) | 플리퍼, 튕겨 내는 범퍼, 빠른 공, 레인 센서, 충돌 효과음 |
| 2차 | 충돌과 물리 | 쌓기와 접촉 (완료) | 상자 탑 위에 접촉점과 힘 화살표, 위에 실린 무게를 읽는 저울판 |
| 2차 | 충돌과 물리 | 충돌 분류와 마스크 (완료) | 같은 색 문만 통과하는 구슬, 아무것도 막지 않는 유령 모드 |
| 2차 | 충돌과 물리 | 물리 틱과 보간 (완료) | 물리를 10·30·60Hz로 바꾸고 표시 보간을 켜고 끔 |
| 2차 | 물리 장치 | 되감기 (완료) | 도미노 장치를 되감았다 다시 돌리면 결과가 같음(결정성) |
| 2차 | 게임 데모 | 투석기와 탑 (완료) | 끌어서 쏘는 투석기로 나무 탑 무너뜨리기. 쌓기·잠들기·충격·끊어짐 |
| 조사 | — | 3D 물리 | 높이 지형 위로 구와 주사위가 굴러가는 공간 장면. 평면 그림(빌보드)은 3D로 돌지 않으므로 구르는 물체를 보일 방법을 먼저 정한다 |

- **분류:** '물리 장치'(`machines`) 분류를 새로 두고 관절과 지형 파괴를 옮긴다. '충돌과 물리'는 충돌과 트리거 → 캐릭터 이동 → 강체 물리 → 쌓기와 접촉 →
  충돌 분류와 마스크 → 충돌 충격과 효과 → 광선과 영역 찾기 → 고속 충돌 → 물리 틱과 보간, '물리 장치'는 관절 → 흔들다리와 사슬 → 차량 → 바람과 부력 → 무게중심 → 지형 파괴 → 되감기 순서다.
  핀볼은 게임 데모의 벽돌 깨기 다음, 투석기와 탑은 핀볼 다음에 둔다.
- **피할 것(엔진 제약, [SDK 후보](feature-candidates.md#예제-작성에서-찾은-sdk-후보)):** 캐릭터가 동적 상자를 밀지 못하므로 상자 밀기는 넣지 않는다.
  동적 몸체 속도가 6400에서 잘리므로 핀볼·투석기 속도는 그 아래로 둔다. 관절 반력이 첫 틱에 크게 튀므로 끊어짐 한계는 그 값을 피해 정한다.
  픽셀 마스크 지형은 충격 이벤트를 주지 않으므로 지형 파괴와 충격 효과를 엮지 않는다.

## 아직 쓰는 예제가 없는 화면 요소

승인한 시안(편집기형 `mock3`)에 있지만 쓰는 예제가 없어 아직 만들지 않았다.
그 요소를 쓰는 예제를 넣을 때 틀과 예제 모듈 계약에 함께 더한다.

- 재생 막대의 '한 프레임' 버튼(실행·일시정지·한 프레임·리셋 중 예제에 맞는 것을 둔다).
- 알려진 문제 표시: 인스펙터 머리의 빨간 표시와 상태 막대의 노란 경고 한 줄.
- 인스펙터 '해 보기'의 동작 버튼과 접힌 보조 설정 구역(화면과 소리, 재질 값). 물리 예제의 '선택한 물체' 구역(이름·값 행).
- 아래 패널의 Physics Spec 탭과 설명 탭의 비교 카드.
- 게임 데모의 '체험할 기능'은 예제 목록에서 게임 아래 하위 행으로 고른다.

## 다음 진행

- 새 예제는 `main`에서 새 브랜치로 진행한다. PR·머지와 Pages 배포 시점은 사용자가 정한다.
- 파일 위치, 에셋·그림 스크립트, 카탈로그 항목과 고칠 테스트는
  [예제 사이트 안내의 '새 예제 추가'](https://github.com/silbaram/ferrum2d/blob/main/examples/site/README.md#새-예제-추가)를 따른다.
- 옛 공개 실험 링크는 새 사이트 첫 화면으로 넘어간다. 기능 지도(한·영)는 새 예제가 있는 기능을 새 링크로 바꿨다.
  남은 옛 링크는 69개다(2026-11-29). 이 중 README(한·영)의 6개(렌더링·씬·파티클·후처리·광선 조회·오디오)는 새 예제가 있는데도 옛 링크다.
  나머지는 2차 목록의 기능과 옛 게임 데모를 가리키며, 그 예제가 들어올 때 바꾼다.

## 검증

- 예제마다: `pnpm lint`, `pnpm test:example-site`, 새 사이트 빌드, `pnpm build:pages`, `pnpm validate:pages-artifact`,
  `pnpm smoke:example-site`(그 예제의 화면·조작·리셋·자원 해제 검사 포함). 검사 항목은 [Smoke Check](../development/quality/smoke-check.md)에 적는다.
- 남겨 둔 옛 예제 폴더는 엔진 검사 데이터로서 `smoke:feature-examples` 등이 계속 쓴다.
- GitHub Pages 재배포는 원격 상태 변경이므로 사용자가 진행하거나 별도 승인 후 진행한다.
