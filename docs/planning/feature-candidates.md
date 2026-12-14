# 엔진 후속 기능·검증 후보

기준일: 2026-12-14
상태: 기능 확장은 설계 후보·미착수, 실물 GPU·장시간 항목은 후속 검증 대기다. 승인된 예제의 남은 범위는 [예제 사이트 후속 계획](example-site-rebuild-plan.md)에서 관리한다.
기능 개발은 대상 장면과 완료 조건을, 환경 검증은 기기·실행 조건을 정한 뒤 시작한다.
[1.0.0 준비](v1-plan.md)가 가져간 후보는 그 문서가 결정과 진행을 맡는다. 여기에는 재현 조건과 지금 동작을 남기고, 단계가 끝나면 함께 지운다.

현재 지원 범위는 [공간 계약](../engine/data-scene-spatial.md), [물리 기능 맵](../development/architecture/physics-engine.md),
[Core API](../engine/public-api/core.md)가 기준이다. 완료된 개발 단계는 이 문서에서 관리하지 않는다.

## 실게임 품질 후속 검증

실제 마을·전투·조명·경사·오디오와 원본/LOD 비교는 [품질 회귀](../development/quality/smoke-check.md#실게임-품질과-복구맵-작성-회귀)를 기준으로 한다.
Blender tree/pine 후보는 삼각형 수를 줄였지만 FPS 개선이 확인되지 않아 기본 예제에는 활성화하지 않는다.

| 남은 검증·분석 | 실행 시 완료 조건 |
| --- | --- |
| 실물 GPU·장시간 실행 | 기기/브라우저·해상도/DPR별 동일 시나리오, 프레임 분포·Wasm/GPU·오디오 수명과 장시간 증가 여부 기록 |
| LOD 전환 외형 | 거리 경계 왕복·다양한 카메라에서 pivot/외곽선·cutout·그림자·전환 튐 캡처. 외형과 실제 성능이 모두 수용될 때 콘텐츠 기본 적용 판단 |
| 실제 마을 제출 비용 | 원본 draw 수는 재질 인접 병합으로 줄지 않았다. 효과 켬/끔의 GPU 시간·제출 비용을 대조한 후 별도 최적화 선택 |

### 평면 2D 픽셀 표현·아틀라스 실기기 검증

PNG extrusion의 현재 계약과 검증 명령은
[PNG 가장자리 보호](../engine/public-api/labs.md#png-아틀라스의-가장자리-보호)와
[Smoke Check](../development/quality/smoke-check.md#png-아틀라스-가장자리-보호-gate)를 따른다.
아래는 환경 검증 대기이며 기능 미구현 목록이 아니다.

- 실제 기기의 해상도/DPR·정수 배율·카메라 이동에서 sprite/tile/text/particle·shake의 픽셀 정합과 letterbox·pointer 좌표를 확인한다. 시뮬레이션/replay 불변과 GPU target 비용을 함께 기록한다.
- 실제 모바일 GPU 또는 fp16 mediump 환경에서 2048px 이상 atlas의 소수 크기·위치·회전·UV flip을 측정한다.
- 경계 오차와 내부 텍셀 선택 오차를 구분한다. extrusion이 내부 텍셀 오차도 해결한다고 가정하지 않는다.
- 기본 fragment 정밀도 변경이 필요하다면 같은 장면의 `webgl2.gpuTiming` draw 비용·color/normal 정합·기존 아트 변화를 비교한다.
- 기기·드라이버·PNG·옵션·픽셀 비교·GPU 시간 증거를 남긴다. 소프트웨어 offscreen smoke를 실물 GPU·native compositor·장시간 검증으로 대체하지 않는다.

## 실제 게임에서 찾은 후보

[1.0 계획의 V1-5](v1-plan.md#v1-5-기록-2026-12-14)에서 [Lantern Keep](https://github.com/silbaram/ferrum2d/blob/main/examples/lantern-keep/README.md)을 만들며
막힌 곳이다(2026-12-14). 템플릿 형 오류, validate 출력, Studio 배치 화면, 저장 중 조회 규칙 문서처럼 그 자리에서 고친 것은
기록에만 있다.

| 후보 | 지금 동작과 우회 | 착수 시 정할 것 |
| --- | --- | --- |
| Data Scene create-game 템플릿 | 템플릿 4종은 모두 내장 슈터나 한 화면 게임이라, Data Scene 게임은 minimal에서 shooter 부트스트랩·harness mock·runtime replay를 걷어 내고 다시 썼다. harness는 모든 instance에 행동을 요구했고(`missingSceneBehavior`로 풀었다) runtime replay는 게임과 무관하게 템플릿 슈터를 돌렸다. | Data Scene 템플릿을 더할지, minimal을 Data Scene으로 바꿀지. update-game의 관리 파일 목록과 함께 정한다 |
| 생성 프로젝트의 형 검사 | 템플릿에 `tsconfig.json`도 형 검사 명령도 없어, Studio 화면 코드의 형 오류 2건이 그대로 배포됐다. 게임은 직접 `tsconfig.json`과 `lint`를 더했다. | 템플릿에 `tsconfig.json`과 검사 명령을 넣을지(update-game 관리 파일이 늘어난다), package check에서만 템플릿 형 검사를 돌릴지 |
| 저장 중 조회가 바꾸는 출력 buffer | `getPhysicsEntity()` 같은 조회 결과 buffer가 Native checkpoint에 들어가, 저장·불러오기 준비 중의 조회가 `STALE`을 낸다(첫 조회가 21 bytes를 바꾼다). 문서에 규칙을 적었고 게임은 작업 중 조회를 막는다. | 조회 출력 buffer를 checkpoint와 경합 비교에서 뺄지. Native 파일은 같은 빌드 전용이라 형식 약속과 무관하다 |
| 저장의 무대 준비 코드 | Native 파일 불러오기는 두 번째 canvas·renderer·입력·에셋 host를 만들어 넘겨야 해서 게임에 약 100줄의 stage 코드가 생겼다. | 런타임이 같은 구성의 무대를 만들어 주는 helper를 둘지 |
| 런타임에서만 거절되는 행동 레시피 | `chase` 레시피는 범용 Data Scene 실행기가 없어 `gameplay.combat: true`가 필요하다. 작성 검사(`ferrum:validate`·authoring report)는 통과하고, 방을 적용할 때 거절된다. 게임은 추적을 게임 코드로 옮겼다. | 문서 검사에 레시피별 필요 기능을 알릴지, 범용 실행기를 둘지 |
| 상호작용 키 | 입력 action의 `control`은 w·a·s·d·space·enter·mouseLeft뿐이다(`InputDigitalControl`). 게임은 입력 profile에서 E를 `space`에 함께 묶었다. 그래서 E와 Space를 따로 쓸 수 없다. | 임의의 키 이름을 받을지, 고정 목록을 늘릴지 |
| 배포물에 들어가는 Studio와 검사 자료 | production build가 `studio.html`과 replay fixture·coverage JSON을 `dist/`에 넣는다(Vite 입력과 `public/`). | 배포 빌드에서 Studio와 검사 자료를 뺄지, 남겨 두고 deploy-report가 알릴지 |
| 웹 Studio의 여러 그림 파일 | 생성 Studio는 `texture-atlas.input.json`의 아틀라스 한 장과 game.json 프레임만 그림 목록에 넣는다. 게임은 그림 파일 목록(`TEXTURE_FILES`)을 직접 넘겼다. 그림 크기는 "size unknown"으로 나온다. 자산 검사(`ferrum:asset-validate`)가 `texture-atlas.input.json`을 요구해 아틀라스를 쓰지 않는 게임도 빈 입력을 남기고, Studio는 없는 `atlas`를 목록에 넣는다. | 장면이 쓰는 그림 파일을 Studio가 프로젝트 자산에서 찾게 할지 |
| 효과음 목록 | 템플릿의 `audio.manifest.json` 형식을 실행 중에 읽는 템플릿 코드가 없다. 게임은 목록을 직접 읽어 `AudioManager`에 넣는다. | 에셋 로더가 오디오 manifest를 읽게 할지 |
| 한글 글꼴 없는 검사 환경 | GPU 없는 WSL의 headless Chromium에는 한글 글꼴이 없어 스크린샷의 한글이 네모로 나오고, 시작 중 WebGL context를 잃는 일이 12번 중 3번 있었다. | 플레이테스트 환경에 글꼴을 넣을지. context 손실은 실물 GPU에서 다시 본다(V1-6) |

### 공개 전 플랫포머에서 찾은 후보

1.0.0-beta.1을 공개하기 전에 draft 설치 묶음으로 2스테이지 플랫포머 "새싹 점프"를 엔진 저장소 밖에서 만들었다(2026-12-14).
템플릿 없이 AI 설치 지침, 설치된 AI 지침, 공개 문서만 따랐다. Vite 개발 서버 설정, `onFrame` 안의 씬 전환 오류 안내,
Data Scene 최소 동작 계약 문구, "(개발 소스)" 표시는 PR #153에서 고쳤으므로 여기에 두지 않는다. 게임과 검수 기록은 저장소에 넣지 않았다.

| 후보 | 지금 동작과 우회 | 착수 시 정할 것 |
| --- | --- | --- |
| 물리 상태·이벤트를 객체로 읽기 | 캐릭터가 땅에 있는지는 `queryUnifiedPhysicsCharacterStates()`의 `words`에서 `UNIFIED_PHYSICS_CHARACTER_LAYOUT.flags` 칸을 꺼내 `groundedFlag` 비트로 본다. 위치·속도는 `UNIFIED_PHYSICS_STATE_LAYOUT`의 칸 번호로 읽고, 충돌 이벤트는 `drainUnifiedPhysicsCollisionEvents()`의 `stride`와 `UNIFIED_PHYSICS_COLLISION_LAYOUT`(phase·first·second·entity)으로 직접 푼다. 대상은 `[entityId, generation]` `Uint32Array`, 캐릭터 입력은 `[vx, vy, vz, jumpSpeed]` `Float32Array`다. 게임은 이 해석 코드를 직접 썼다. 일괄 buffer는 성능에 맞지만, 칸 번호를 틀려도 형 검사가 잡지 못해 AI가 실수하기 쉽다. | 한 개체를 객체로 돌려주는 helper(예: `readCharacterState(handle)` → `{ grounded, carried, position, velocity }`)와 이벤트 iterator를 buffer API 옆에 둘지. 호출마다 생기는 할당 비용과 이름을 정한다 |
| 평면 월드의 위치 지정 | `planar-xy` 월드에서도 `setUnifiedPhysicsKinematicTargets()`는 개체마다 `x, y, z, qx, qy, qz, qw` 7개 값을 받는다. 게임은 움직이는 발판과 딱정벌레마다 z=0과 단위 쿼터니언을 채웠다. | 평면 월드에 `(x, y, angle)` 형식이나 helper를 둘지 |
| 씬을 다시 적용하면 꺼지는 충돌 이벤트 | 충돌 이벤트 수집은 문서대로 기본값과 월드 재설정 직후 off다. `transition`·`reapply`마다 새 월드가 생기므로 게임은 적용할 때마다 `setUnifiedPhysicsCollisionEventsEnabled(true)`를 다시 부른다. 빠뜨리면 오류 없이 이벤트만 오지 않는다. | 씬 JSON의 `physics`에 수집 설정(예: `collisionEvents: true`)을 둬 적용할 때마다 켤지, 켜진 상태를 재설정 뒤에도 유지할지 |
| 처음 만드는 게임의 레시피 | 기능 안내서로 시작할 API는 찾지만, 입력 → 캐릭터 이동 → 센서 수집 → 씬 전환 → 검증을 잇는 한 장짜리 예가 없다. Data Scene 문서(약 2,500줄)와 Core 문서(약 2,700줄)를 오가며 조각을 맞췄다. 예제 사이트의 platformer는 수집을 센서 이벤트가 아닌 거리 계산으로 한다. | 짧은 레시피 문서나 기능 안내서의 절을 둘지, 위 Data Scene 템플릿 후보와 합칠지 |
| 직접 만든 게임의 플레이 검증 | 템플릿의 runtime replay는 템플릿 게임에만 맞는다. 게임은 개발 서버에서만 여는 상태 조회 hook과 Playwright 봇을 따로 만들어 끝까지 플레이시켰고, 엔진을 쓰는 코드보다 이 검증 코드가 길었다. 배포 빌드에는 hook이 없어 시작까지만 확인했다. | 게임 상태를 읽고 정한 입력으로 프레임을 진행하는 공식 검증 경로(브라우저 hook 규약이나 headless step)를 둘지, runtime replay를 템플릿 밖으로 넓힐지 |

## 엔진 확장 후보

| 후보 | 현재 경계와 착수 조건 |
| --- | --- |
| 전체 scene GPU transaction | 기존 모델 GPU 준비 rollback과 지형/billboard/environment/target까지의 일괄 활성화·복구를 구분한다. |
| 공통 URL 해석·요청 공유 | texture/sound/JSON의 cache key·인증·독립 취소·참조 수명을 정의한다. 기존 bounded manifest 로딩·모델 요청 공유·CPU/GPU cache·IndexedDB preload를 중복 구현하지 않는다. |
| 네트워크 geometry 스트리밍 | 사전 등록 CPU LOD·native visual chunk와 구분한다. 요청 취소·재진입·자원 상한·오래된 결과 차단부터 설계한다. |
| 추가 모델 형식·재질·압축 | 실제 자산에서 BLEND, UV1, 추가 재질, Draco/Meshopt 필요성을 측정한다. decoder 의존성·CPU/메모리 예산·실패/fallback을 먼저 정하며 skin/morph/전체 PBR로 자동 확대하지 않는다. |

### 예제 작성에서 찾은 SDK 후보

예제에서 관찰한 제약과 아직 결정할 일을 적는다. 아래 수치는 해당 장면에서 측정한 값이다. 공개 동작을 바꾸는 항목은 제품 결정을 거친다.

[주제별 묶음](#주제별-묶음) · [입력과 UI](#입력과-ui) · [캐릭터와 게임 동작](#캐릭터와-게임-동작) · [씬 작성과 에셋](#씬-작성과-에셋) · [카메라와 그리기](#카메라와-그리기) · [조명과 효과](#조명과-효과) · [물리와 관절](#물리와-관절)

#### 주제별 묶음

아래 분야별 표의 73건 가운데 한 번에 처리할 수 있는 것을 묶었다(2026-12-13). 묶음은 착수 단위의 제안이고 승인이 아니다.
분야별 표에서 후보를 지우면 이 표의 이름과 건수도 함께 고친다.

| 묶음 | 포함 후보 | 한 번에 하는 일 | 1.0 단계 |
| --- | --- | --- | --- |
| 문서 먼저 (21건) | 입력과 UI: HUD 기본 글꼴. 캐릭터와 게임 동작: 타일 명중 이벤트의 법선과 지점. 씬 작성과 에셋: reapply 뒤 런타임 설정. 카메라와 그리기: 평면 발 위치 정렬의 이름, 같은 레이어에서 정렬 방식 섞기, 기본 텍스처의 반투명 픽셀, 그림자 전용 부피와 같은 자리의 빌보드, 그리기 명령의 좌표. 조명과 효과: 불러오지 않은 소리 id. 물리와 관절: 충돌 쌍 수치의 의미, 동적 몸체 속도 상한, 몸체 상태 위치의 기준점, 통합 물리 접촉 충격 누적, 처음 닿아 있는 몸체의 첫 접촉, 충돌체 디버그 선 늦게 켜기, 탄성 관절의 적용 직후 반력, 강체 관절의 충돌 반력, 관절 사슬의 반복 횟수 기본값, 평면 지형의 선형 충돌체, 속도 모터의 목표 추종, 평면 물리의 얇은 Z 두께 | 지금 동작과 예제가 쓴 우회 방법을 공식 문서에 적는다. 동작을 바꾸는 쪽의 결정이 남는 후보는 그 부분만 표에 남긴다. 다른 묶음과 겹칠 수 있다. | V1-1 결정 완료([결정표](v1-plan.md#v1-1-결정-2026-12-13)) |
| 관절 파손 판정 (3건) | 물리와 관절: 관절 반력의 첫 틱 급등, 탄성 관절의 적용 직후 반력, 강체 관절의 충돌 반력 | `breakForce`가 씬 적용 직후와 충돌 틱의 순간 반력에 끊어지지 않게 판정 기준을 정한다. | V1-1 결정 완료([결정표](v1-plan.md#v1-1-결정-2026-12-13)) |
| 슈터 장면 이벤트 (3건) | 캐릭터와 게임 동작: 내장 슈터의 격추·발사 이벤트, 기본 슈터의 살아 있는 탄 수 조회, 타일 명중 이벤트의 법선과 지점 | 예제가 렌더 명령을 읽어 추정하던 격추·발사·명중 정보를 프레임 이벤트나 저빈도 조회로 준다. | 1.0 뒤 |
| 월드 텍스트 (3건) | 카메라와 그리기: 월드 텍스트의 단어 단위 줄 바꿈, 월드 텍스트 그림자·외곽선, 글마다 자간·줄 간격 | `setWorldText`의 글 단위 옵션과 너비 측정을 함께 정한다. | 1.0 뒤 |

#### 입력과 UI

| 후보 | 지금 동작 | 검토할 것 |
| --- | --- | --- |
| 프레임보다 짧은 키 입력 | `InputManager.snapshot()`과 `inputTransform`이 받는 입력은 프레임이 읽는 순간 눌려 있는 키만 담는다. 두 프레임 사이에 눌렀다 뗀 키는 엔진의 `"pressed"` 바인딩에 닿지 않는다(`actionSnapshot()`의 `justPressedActions`는 이 눌림을 기억한다). 사격 예제는 keydown을 직접 받아 보완한다. | 기본 스냅샷 경로에서도 프레임 사이 눌림을 한 프레임 동안 유지할지 |
| 공간 캐릭터의 키 방향 | `spatial.actor`의 WASD는 지면 축을 따라 S를 +y로 옮긴다. 렌더 축이 `(x, elevation, -y)`라서 +x가 화면 오른쪽인 카메라에서는 S가 화면 위로 움직인다. 카메라를 돌려도 입력 방향은 그대로다. 공간과 이동 예제는 `inputTransform`으로 W와 S를 바꾼다. | 카메라 기준 이동 입력을 엔진 옵션으로 둘지 |
| HUD 갱신의 live region | `UiOverlay.update`는 영역을 비우고 패널을 새로 만든다. `ariaLive` 패널도 갱신마다 새 live region이 되어 화면 읽기 프로그램이 바뀐 값을 읽지 않을 수 있다(HUD·다국어·접근성 예제). | 같은 패널은 DOM을 유지하고 글자만 바꿀지 |
| 대화 선택지 초점 유지 | 프레임마다 `uiState`를 넘기면 `UiOverlay.update`가 같은 선택지도 교체한다. 대화 예제는 노드·언어가 바뀔 때만 갱신한다. | 동등한 상태의 갱신 생략 또는 선택지 DOM 재사용 |
| HUD 기본 글꼴 | `HUD_THEME_PRESETS`의 글꼴은 시스템 글꼴 목록뿐이다. 한글 글꼴이 없는 기기(Linux 기본 설치, headless 캡처)에서 HUD 한글이 □로 보인다. 예제 사이트는 `ui.theme.font`로 사이트 글꼴을 넘긴다. | 기본 목록에 한글 fallback 이름을 더할지, 글꼴 지정을 문서로 안내할지 |

#### 캐릭터와 게임 동작

| 후보 | 지금 동작 | 검토할 것 |
| --- | --- | --- |
| 통합 공간 경로에서 이동 발판 기다리기 | 수평 발판이 동쪽 지면에서 떨어져 있을 때 목적지를 요청하면 `noPath`, 접안 직전에는 같은 요청을 수락한다. 탑승·하차와 현재 층·위치는 공개 API로 관측할 수 있다. [공간과 이동 실측](example-site-rebuild-plan.md#공간과-이동-검증) | 왕복 궤적을 이용해 기다리기·탑승·하차를 포함한 목적지 경로를 지원할지 |
| 캐릭터의 컨베이어와 밀기 | 캐릭터 컨트롤러는 충돌체의 `surfaceVelocity`를 받지 않아 컨베이어 위에 서 있어도 실려 가지 않는다. 캐릭터 이동 예제는 벨트 위에 있을 때 벨트 속도를 좌우 속도에 더한다. `pushMass`를 1이나 50으로 둬도 땅이나 갑판 위의 동적 상자(잠들지 않게 해도)를 밀지 못하고 막히기만 해서, 예제는 상자 밀기를 빼고 상자가 로봇과 부딪히지 않게 충돌 마스크에서 로봇의 분류를 뺐다. | 컨트롤러가 받침의 표면 속도를 더할지(빔처럼 실어 갈지), 2D 평면 캐릭터의 밀기 경로를 점검할지 |
| 벽을 누른 채 하는 캐릭터 점프 | 통합 물리 캐릭터가 벽 쪽으로 이동 입력을 유지한 채 점프하면 같은 점프 속력에서도 덜 뜬다(플랫포머 예제의 점프대에서 860으로 뛰어 열린 곳은 약 224, 왼쪽 벽을 누르면 약 128). 플랫포머 예제는 점프대가 로봇을 수평 속도 0으로 곧게 띄우고, 내려선 뒤 누르고 있던 방향을 다시 보낸다. | 벽에 닿은 쪽 이동만 막고 수직 속도는 그대로 둘지, 벽 마찰을 캐릭터 설정으로 둘지 |
| 이동 중인 경로 읽기 | `queryTilemapNavigationPath`는 별도 조회다. 실제 이동의 경로 점과 자동 재탐색 횟수는 `dataSceneMoveStatus`에서 읽을 수 없다. | 이동 요청이 채택한 경로와 재탐색 신호를 저빈도 진단으로 제공할지 |
| 이동 실패 이유 | `moveHd2dKinematicBodyWithTilemap`은 actor가 조건(단일 solid AABB kinematic, 높이 정보)에 맞지 않으면 이유 없이 `undefined`를 돌려준다. | 거절 이유를 돌려주거나 개발 모드 진단 |
| 전투 모드 없는 충돌 제거 | `collisionDespawn` 레시피는 씬의 HD-2D 전투 모드(`gameplay.combat`)가 있어야 쓸 수 있다. | 탐험 모드에서도 쓸 수 있게 할지 |
| 슈터 장면의 조준 회전과 Data Scene 탄의 벽 반응 | 내장 슈터 장면은 플레이어와 탄 스프라이트를 돌리지 않아, 사격 예제의 포탑은 돌지 않는 돔이고 탄은 둥근 모양이다. Data Scene 전투의 탄은 `rotateToVelocity`가 있지만 `tileImpact`는 `despawn`만 받아, 관통·반사 비교는 내장 슈터 장면으로만 보여 줄 수 있다. | 슈터 플레이어를 조준 방향으로 돌리는 옵션, 또는 Data Scene 탄의 passThrough·bounce 지원 |
| 내장 슈터의 격추·발사 이벤트 | 내장 슈터 씬은 점수와 웨이브 진행만 알려 주고, 어느 적이 어디서 격추됐는지나 탄이 발사됐는지는 알려 주지 않는다. 탑다운 슈터 예제는 매 프레임 렌더 명령에서 적·탄 위치를 읽어, 점수가 오른 프레임에 사라진 적을 격추로 보고 폭발을 띄운다. 그래서 화면 밖 격추는 보이지 않는다. | 프레임의 슈터 이벤트(격추 위치·종류, 발사 위치) 또는 Game Spec의 격추 효과 항목 |
| 발사체 스프라이트의 고정 색 | 발사체를 만들 때 엔진이 스프라이트 색에 늘 (1, 1, 0.2)를 곱한다(`PrefabSpriteTint::PROJECTILE`). 그래서 사격 예제의 하늘색 펄스는 연두색, 보라색 창은 주황색으로 보이고, 탄 그림의 색이 그대로 나오지 않는다. `projectile()` 빌더에는 색을 정하는 항목이 없다. | 발사체 프로필의 스프라이트 색 항목(기본 흰색), 내장 슈터는 지금 색을 기본값으로 유지 |
| FSM 상태별 레시피 적용 | `installBehaviorStateMachineRuntime`은 전환과 초기 상태를 설치한다. 각 상태의 레시피를 적용하려면 초기화와 전환 이벤트에서 별도 호출이 필요하다. 이전 상태를 지우는 `applyBehaviorStateMachineStateCommands(..., { mode: "replaceSupported" })`는 상태 기계 대상의 handle만 넘겨, 다른 인스턴스를 향하는 `seekTarget`(순찰 지점 등)을 적용하지 못한다. 그래서 행동 레시피와 상태 머신 예제는 일반 적용을 쓰고, 추적 상태에도 순찰 타이머가 남는다. | Data Scene 적용 시 상태별 바인딩과 실행을 한 번에 선언할지, `replaceSupported`가 씬 handle 맵을 받을지 |
| 기본 슈터의 살아 있는 탄 수 조회 | 기본 물리 백엔드에서는 `captureShooterStateSnapshot`을 쓸 수 없다(호환 백엔드 전용). native 경로의 진행 조회는 웨이브 번호·시간·출현 수만 준다. 사격 예제는 렌더 명령에서 탄 텍스처를 세므로 화면을 벗어난 탄은 세지 못한다. | native 기본 슈터에서 저빈도 발사체 수 진단 추가 |
| 타일 명중 이벤트의 법선과 지점 | 슈터 장면 `tileImpact` 이벤트의 법선은 탄이 타일로 들어간 방향이다. 모양 이동 조회(`TilemapShapeCastHit`)의 바깥 법선과 반대이고, 문서에 없다. 엔진은 명중 지점을 계산하지만 이벤트에 싣지 않고, 멈춘 탄은 이미 지워져 위치를 읽을 수 없다. 사격 예제는 직전 두 프레임의 탄 위치로 지점을 구한다. | 법선 방향을 문서에 적을지, 명중 지점을 이벤트에 실을지 |

#### 씬 작성과 에셋

| 후보 | 지금 동작 | 검토할 것 |
| --- | --- | --- |
| 그림 없는 충돌체 | Data Scene 물체는 `visual`(또는 `sprite`)이 꼭 있어야 해서, 배경에 그려 둔 벽에 충돌체만 놓을 수 없다. 충돌과 트리거 예제는 바깥 벽마다 배경 그림의 벽 부분을 `frame`으로 잘라 같은 자리에 다시 그린다. Lantern Keep은 벽·문에 숨긴 primitive visual을 둔다. 레거시 충돌 레이어(`layer`)도 이름만 있고 서로 무시하게 하는 마스크를 씬에서 정할 수 없다. | 충돌체 전용 물체(`visual` 없이)와 레거시 레이어 마스크를 둘지 |
| Data Scene 스프라이트의 그리기 순서 바꾸기 | `updateDataSceneSprites`에는 렌더 레이어·`sortOrder`·`depthSort`가 없다. 레이어 예제는 캐릭터 레이어 바꾸기, 발 위치 정렬 켜기, 엽서 순서 바꾸기에서 씬 문서를 다시 적용하고, 숨긴 스프라이트와 걷기를 다시 맞춘다. | 스프라이트 갱신에 그리기 순서 항목을 더할지(1.x에서 더하는 변경) |
| Data Scene 스프라이트의 시트 칸과 9-slice 바꾸기 | `updateDataSceneSprites`는 프레임(UV)을 바꾸거나 9-slice를 켜고 끄지 못한다. 스프라이트 그리기 예제는 시트 칸을 바꿀 때와 9-slice를 켜고 끌 때 씬 문서를 다시 적용한다. | 프레임 항목과 9-slice 켜기·끄기를 스프라이트 갱신에 더할지 |
| 몸체가 있는 인스턴스 더하기·빼기 | `runtime.dataScene.addInstances`·`removeInstances`는 몸체·충돌체가 없고 문서의 다른 곳이 이름으로 가리키지 않는 인스턴스만 받는다. 몸체·동작 레시피·상호작용이 있는 인스턴스는 씬을 다시 적용한다. 지금 예제에는 필요한 곳이 없다. | 실제 게임(V1-5)에서 필요가 확인되면 물리 월드와 동작 연결을 부분 갱신할지 |
| 충돌체 기본값이 트리거 | Data Scene 충돌체는 `isTrigger`를 생략하면 트리거다. body를 붙이고 `isTrigger: false`를 잊으면 막지도 않고 HD-2D 이동도 거절된다([native 실행 안내](../engine/data-scene-native-runtime.md)). | body가 있는 충돌체의 기본값을 solid로 바꿀지(기존 문서 동작이 바뀌므로 제품 결정), 또는 body+트리거 조합에 진단을 낼지 |
| 런타임 결과 타입 | `dataScene`을 넘겨도 `runtime.dataScene`은 선택 타입이고, 런타임이 만든 렌더러여도 `rendererBackend` 타입에 `"custom"`이 들어 있다. 예제마다 같은 확인 줄을 반복한다. | 옵션에 따라 반환 타입을 좁힐지(우선 낮음) |
| Aseprite 가져오기의 trim·태그·slice | `importAsepriteAtlas`는 프레임 이름, UV, 표시 크기를 반환한다. trim 복원, frameTags·duration, slice 피벗 처리는 Studio에 있다. [외부 에셋 가져오기 확인](example-site-rebuild-plan.md#외부-에셋-가져오기-확인)에 재현을 기록했다. | Studio와 예제 사이트에서 함께 쓸 수 있는 공개 가져오기 형태 |
| 충돌체 없는 운동 바디 | 통합 물리 바디는 충돌체가 꼭 있어야 한다. 많이 그리기 예제는 물고기를 속도로 움직이려고 마스크 0인 센서 구를 붙인다. | 위치·속도만 쓰는 바디에서 충돌체를 생략할 수 있게 할지 |
| 타일 규칙의 '다른 것' 조건 | `applyTileRules`의 이웃 조건에는 `"same"`은 있지만 '같지 않음'이 없다. 타일맵 예제는 붓 번호 목록에서 자기 번호를 뺀 배열을 만들어 쓴다. | 이웃 조건에 `"other"`(같지 않음)를 둘지 |
| reapply 뒤 런타임 설정 | `dataScene.reapply`가 충격 효과 프로필, 접촉 충격 설정, 고정 틱의 `maxStepsPerUpdate`를 지운다. 예제는 apply마다 다시 설정한다. | 설정을 유지할지, 문서에 적을지 |

#### 카메라와 그리기

| 후보 | 지금 동작 | 검토할 것 |
| --- | --- | --- |
| 씬 카메라의 데드존·흔들기·앞질러 보기 | Data Scene 카메라(`setCamera`)는 follow·smoothTimeSeconds·bounds만 있다. 데드존은 `CameraRigController`를 매 프레임 돌려 x·y를 넘겨야 하고, 흔들기와 앞질러 보기(look-ahead)는 씬 카메라에 없어 예제 코드가 위치에 더한다(카메라 예제). Shooter GameSpec에는 dead-zone·look-ahead·shake 프리셋이 있다. `collisionShake` 레시피는 흔들기 이벤트만 낸다. | 씬 카메라에 deadZone·shake·lookAhead를 둘지 |
| 회전 스프라이트의 픽셀 정렬 | `pixelPerfect.snap`은 축에 맞는 스프라이트의 모서리를 가상 픽셀에 맞추지만, 회전한 스프라이트는 기준점만 옮긴다. 도는 물레방아의 바퀴살은 가상 픽셀 사이에서 매끄럽게 기울어 1배 도트 그림과 섞이지 않는다(픽셀 퍼펙트 예제). 회전 각도를 단계로 끊거나 돌린 그림을 다시 샘플하는 방법이 없다. | 회전 각도 단계(예: 8·16방향) 또는 회전 도트 샘플링을 둘지 |
| 공간 부착 빌보드의 기울어짐 | 공간 빌보드는 바디의 회전을 화면 안의 기울기로 더해 그리고, `spatial.attachments`는 부모의 yaw를 자식 바디에 넘긴다. 그래서 수레에 매단 깃발·등불이 수레가 돌면 화면에서 기울거나 뒤집힌다. 수레의 짐은 상자 모델로 그리고, 깃발·등불에는 연결의 `yawDegrees`에 부모 회전의 반대를 넣어 세우지만, 부모를 매 프레임 돌리면 쓸 수 없다. | 빌보드가 yaw를 무시하고 카메라를 향해 서는 옵션(예: `billboards.<id>.upright`), 또는 연결의 `inheritYaw: false` |
| WebGPU 공간 패스의 안티에일리어싱 | WebGL2 렌더러는 캔버스 기본값(브라우저 MSAA)을 그대로 써서 모델 가장자리가 부드럽다. WebGPU 렌더러의 파이프라인에는 `multisample` 설정이 없어, 같은 장면의 모델 가장자리가 계단으로 보인다(2026-12-01 부모·자식 연결 실물 GPU 확인). | WebGPU에 MSAA(다중 샘플 target과 resolve)를 넣어 두 렌더러의 기본 화질을 맞출지. 후처리·그림자 target과 비용을 함께 본다 |
| 공간 부모의 초기 바디 회전 | 레거시 높이 구간 바디는 씬 인스턴스의 `rotationRadians`만 적용하면 바디 회전이 0이다. 인스턴스 회전은 스프라이트와 충돌체에만 들어가고, 충돌체는 회전한 박스로 굳어 바디 회전과 겹쳐진다. 부모·자식 연결 예제는 문서에 회전을 적지 않고 씬 적용 뒤 `setPhysicsBodyRotation`만 쓴다. 수레가 X=42일 때 문서에만 90°를 주면 짐은 (26, 0, 14)에 있고, 바디 setter에만 주면 (42, −16, 14)로 이동한다. | 인스턴스 회전을 높이 구간 바디의 초기 회전으로 쓸지. 쓰면 충돌체 굳히기도 함께 바꿔야 한다 |
| 공간 Bloom과 배경 픽셀 | 마지막 합성은 장면이 없는 배경 픽셀을 버린다. 그런데 Bloom 빛이 닿은 배경 픽셀은 검은색에 빛을 더해 불투명하게 쓴다(WebGL2 `webgl2SpatialShaders.ts`의 합성 셰이더, WebGPU `webgpuSpatialEnvironment.ts`). 그래서 밝은 가장자리 바깥이 캔버스 배경색 대신 검은 띠가 된다. 화면 효과 예제는 배경색을 검정으로 둔다(2026-12-01). | 배경 픽셀에는 빛만 더해(가산 혼합이나 알파) 배경색을 남길지 |
| 평면 발 위치 정렬의 이름 | 평면 씬에서 스프라이트를 발 위치(y)로 정렬하는 방법은 `visual.depthSort: "hd2d"`뿐이다. 값 이름이 HD-2D 전용처럼 읽힌다. 레이어와 그리기 순서 예제는 설명에서 "발 위치 정렬"이라 부르고 API 항목에만 실제 이름을 적는다. | 평면용 별칭(예: `"feet"`)을 둘지, 문서에 평면 사용을 적을지 |
| 같은 레이어에서 정렬 방식 섞기 | Data Scene은 레이어 다음에 층·높이·발 위치·정렬 순서를 비교한다. 발 위치로 정렬하지 않는 스프라이트는 발 위치를 0으로 보아, 같은 레이어에서 y가 양수인 발 위치 정렬 스프라이트보다 늘 먼저 그려진다. `sortOrder`를 키워도 뒤로 가지 않는다. 레이어 예제는 서 있는 것만 레이어 2에 두고, 캐릭터를 레이어 1·3으로 옮기면 이 규칙이 화면에 보인다. | 문서에 규칙을 적을지, 섞어 쓴 레이어에 개발 모드 진단을 낼지 |
| 같은 레이어의 텍스처 묶기 | 엔진은 연달아 나오는 같은 텍스처의 명령만 묶고 순서를 바꾸지 않는다. 같은 레이어에 텍스처가 섞이면 씬 순서를 종류별로 모아야 드로우 콜이 준다(많이 그리기 예제의 모아서·섞어서). | 겹침 순서가 상관없는 레이어에서 텍스처별 정렬을 고를 수 있게 할지 |
| 스프라이트마다 다른 재질 | renderer.setSpriteMaterial은 렌더러 전체에 하나만 걸리고 타입도 /labs에만 있다. 텍스처마다 다를 수 있는 것은 paletteSwap뿐이라, 스프라이트 재질 예제는 같은 로봇 그림을 로봇마다 다른 텍스처 이름으로 불러 팀 색과 피격 번쩍임을 나눈다. | 스프라이트(또는 레이어)마다 재질이나 팔레트 번호를 정할 수 있게 하고, 재질 타입을 공개 API로 옮길지 |
| 외곽선을 그리는 순서 | 외곽선 재질은 모든 스프라이트의 외곽선 패스를 먼저 그리고 원래 그림을 나중에 그린다. 화면을 덮는 바닥 스프라이트가 있으면 그 위의 외곽선이 모두 가려져, 스프라이트 재질 예제는 바닥 색을 clearColor로 칠한다. | 외곽선을 레이어나 스프라이트 순서에 맞춰 그릴지 |
| 색 섞기와 flash 프리셋 | `colorMix`는 그림 색이 아니라 스프라이트 색(tint)을 섞고 그 색이 텍스처에 곱해진다. 그래서 흰색을 섞어도 하얗게 되지 않아, 색을 입히지 않은 스프라이트에는 `flash` 프리셋(흰색 65%)이 아무 변화를 만들지 않는다. 스프라이트 재질 예제는 번쩍임을 팔레트를 흰색으로 바꿔 만든다. | 텍스처 색 쪽으로 섞는 방식을 더할지, flash 프리셋을 고칠지 |
| 월드 텍스트의 단어 단위 줄 바꿈 | `setWorldText`의 `maxWidth`는 글자 단위로 줄을 바꿔 단어가 두 줄로 갈린다. 글자 예제의 안내문에서 `지연`이 `지`와 `연`으로 나뉜다. 글 너비를 미리 재는 공개 API도 없어, 흐르는 안내와 안내판 칸은 글리프 표의 advance(와 자간)를 더해 잰다. | 공백에서 줄을 바꾸는 선택지와 글 너비 측정 API를 둘지 |
| 월드 텍스트 그림자·외곽선 | `setWorldText`에 그림자나 외곽선 값이 없다. 글자 예제는 같은 글을 글꼴 1픽셀만큼 옮겨 어두운 색으로 한 번 더 그리므로, 그림자를 켜면 글과 글리프 수가 두 배가 된다. | 글마다 그림자·외곽선 색과 거리를 둘지 |
| 글마다 자간·줄 간격 | 자간과 줄 간격은 글꼴 값(글리프 advance, `lineHeight`)이라 글마다 정할 수 없다. 글자 예제는 advance에 자간을 더하고 `lineHeight`를 바꾼 표로 `registerBitmapFont`를 같은 번호에 다시 불러, 그 글꼴의 글을 모두 함께 바꾼다. 글마다 다르게 하려면 글꼴 번호를 따로 등록해야 한다. | `setWorldText`에 자간·줄 간격 배율을 둘지 |
| 기본 텍스처의 반투명 픽셀 | WebGL2의 기본 색 관리(legacy)는 sRGB 텍스처를 올릴 때 알파를 미리 곱하고, 스프라이트 혼합은 알파를 한 번 더 곱한다. 반투명 픽셀은 색에 알파를 두 번 곱한 만큼 어두워진다. 도트 후처리 예제의 등대 빛줄기가 회색 띠로 보여 `alphaMode: "straight"`로 불러온다. | 기본 업로드와 혼합의 알파 처리를 맞출지, 문서에 반투명 텍스처는 `alphaMode: "straight"`를 쓰라고 적을지 |
| 팔레트 순환 | 팔레트 순환은 `setSpriteMaterial`의 `paletteSwap` 전체를 다시 넘겨야 한다. 도트 후처리 예제는 물마루 4색과 별을 돌리려고 0.25초마다 텍스처 7개, 최대 76색의 목록을 새로 만든다. | 색 몇 개만 바꾸는 갱신이나, 순환할 색과 간격을 선언하는 방법을 둘지 |
| 그리기 명령과 엔티티 | `frame.renderCommandBuffer`의 명령에는 텍스처 id는 있지만 엔티티가 없다. 레이어 예제는 스프라이트마다 다른 텍스처를 주어 명령이 어느 스프라이트인지 찾는다. 같은 텍스처를 쓰는 스프라이트는 구별하지 못한다. | 그리기 명령 순서와 엔티티를 잇는 저빈도 진단을 둘지 |
| 그림자 전용 부피와 같은 자리의 빌보드 | 문서의 대리 그림자 방식(빌보드 `castShadow: false`, 모델 `shadowOnly: true`)대로 둘을 같은 자리에 두면, 숨은 부피가 빌보드에도 그림자를 드리운다. 가는 기둥에는 줄무늬가 생긴다. 조명과 그림자 예제는 등불 빌보드에 `receiveShadow: false`를 준다. | 그림자 전용 모델이 대신하는 빌보드를 그림자 수신에서 뺄지, 아니면 문서 예시에 `receiveShadow: false`를 적을지 |
| 그리기 명령의 좌표 | `frame.renderCommandBuffer`의 x·y는 스프라이트 왼쪽 위 모서리의 화면 좌표(카메라 기준)다. `spawnParticleBurst`는 월드 좌표를 받으므로, 카메라가 따라가는 탑다운 슈터에서 이 값을 그대로 넘기자 총구 섬광과 폭발이 왼쪽 위로 밀렸다. 예제는 `frame.cameraX`·`cameraY`와 뷰포트 크기로 바꾼다. | 좌표계를 문서에 적을지, 월드 좌표를 함께 줄지 |

#### 조명과 효과

| 후보 | 지금 동작 | 검토할 것 |
| --- | --- | --- |
| 파티클 프리셋 타입 공개 | `engine.setParticlePreset`은 core에 있지만 그 인자 타입 `ParticlePresetConfig`는 어느 공개 진입점에서도 export되지 않는다. 파티클 예제는 labs의 `ParticleVfxPresetConfig["particle"]`로 대신 썼다. 입자는 항상 사방으로 흩어져 나오므로(방향·퍼짐 설정 없음) 분수·불꽃은 가속으로만 모양을 낸다. 입자는 정사각형으로만 그려지고 회전하지 않아, 후처리 예제의 빗줄기는 8 × 8 칸 가운데 한 줄을 그리고 화면 곳곳에서 짧게 태어나 강한 아래 가속으로 떨어진다. | core에서 프리셋 타입을 export할지, 방출 방향·퍼짐 각도와 입자 가로세로 비율(또는 속도 방향 정렬)을 프리셋에 더할지 |
| 조명 사전 검증의 재계산 | 적용 경로는 해석한 문서를 조명 사전 검증에 넘기지만, 사전 검증은 바인딩과 컴포넌트를 다시 계산한다. 큰 `lit` 문서에서 적용마다 수 ms가 든다. | 적용 경로의 바인딩 결과 재사용(우선 낮음, 큰 문서를 자주 `reapply`할 때) |
| 충격 효과 건너뜀 통계 | `physicsImpactFeedbackStats.dropped`는 프레임 예산과 넘침으로 버린 것만 센다. 문턱값·쿨다운으로 건너뛴 수가 없어서, 충돌 충격 예제는 엔진 규칙을 흉내 내 센다. | 문턱·쿨다운 건너뜀 수를 통계에 더할지 |
| 불러오지 않은 소리 id | 충격 효과 프로필에 아직 불러오지 않은 soundId를 넣으면 AudioManager가 예외를 낸다. 예제는 불러온 뒤에 넣는다. | 무시나 경고로 바꿀지, 문서에 적을지 |

#### 물리와 관절

| 후보 | 지금 동작 | 검토할 것 |
| --- | --- | --- |
| 충돌 쌍 수치의 의미 | `frame.physics.collisionSolidPairs`·`collisionTriggerPairs`는 한 출력 프레임 안의 물리 단계마다 더한 값이다. "지금 겹친 쌍 수"로 읽으면 틀린다. | 문서에 의미를 적고, 필요하면 "지금 쌍 수"를 따로 제공 |
| 고정 속도 body | 벽돌 깨기 공처럼 속도를 일정하게 유지하려면 매 프레임 코드로 맞춘다. | dynamic body의 최대·고정 속도 옵션 |
| 관절 반력의 첫 틱 급등 | 씬을 적용한 첫 틱에 줄 관절의 반력이 매달린 상태의 약 4배(간판 줄 3200 → 12700)로 보고된다. 줄을 팽팽하게 둬도 같아서 `breakForce`를 그 사이로 두면 씬을 적용하자마자 끊어진다. 관절 예제는 한계를 30000으로 올렸다. 잠든 몸체의 관절은 반력이 0으로 읽힌다. | 첫 틱의 warm start·위치 보정을 반력에서 뺄지, 파손 검사를 첫 틱 뒤부터 할지 |
| 동적 몸체 속도 상한 | 통합 물리는 Rapier의 `normalized_max_linear_velocity` 기본값 400을 그대로 써서 동적 몸체의 선속도를 400 × `lengthUnit`(16이면 6400)으로 자른다. 공개 문서에 없고 씬·월드 설정으로 바꿀 수 없어, 고속 충돌 예제의 9600·12000 발사가 실제로는 6400으로 달렸다. 예제 슬라이더는 6000까지로 줄였다. | 상한을 공개 문서에 적을지, 월드 설정(`maxLinearSpeed` 같은)으로 열지 |
| 픽셀 마스크 지형의 충돌 이벤트 | `createPixelMaskTerrainRuntime`은 마스크의 경계를 일반 정적 충돌체로 갱신한다. `TERRAIN_IMPACT_LAYOUT`의 지형 충격량은 엔진의 타일·공간 지형에 등록된 충돌체에서 읽는다. | 픽셀 마스크에 충돌 반응으로 파괴 효과를 붙일 때 지형 충격 이벤트를 연결할지 |
| 고정 스텝마다 부르는 콜백 | 지속 힘(`addUnifiedPhysicsForces`)은 프레임마다만 바꿀 수 있다. 위치에 따라 달라지는 힘이 한 프레임 늦고, 한 프레임에 스텝이 둘이면 같은 힘이 두 번 걸린다. 바람과 부력 예제는 물 저항을 더해 출렁임을 줄인다. | 스텝마다 부르는 훅이나 위치에 따른 힘 콜백을 둘지 |
| 지점에 거는 힘·충격 | 힘과 충격은 질량중심 기준의 힘·토크로만 받는다. 지점에 거는 힘은 예제가 r × F를 직접 계산하는데, 질량중심을 읽을 수 없어 충돌체 밀도가 0인 몸체에서만 맞다. | 지점 기준 힘·충격 API를 둘지 |
| 씬 문서의 질량 속성 | Data Scene body에 mass·centerOfMass·principalInertia를 적는 칸이 없다. apply·reapply마다 몸체가 충돌체 질량으로 다시 만들어져, 무게중심 예제는 `setUnifiedPhysicsMassProperties`를 다시 부른다. | `body.massProperties` 같은 필드를 스키마에 둘지 |
| 질량 속성 읽기 | 실효 질량·월드 질량중심·관성을 읽는 공개 API가 없다. 핀볼은 킥 속도를 충격량으로 바꾸려고 공 질량을 상수로 두고, 무게중심 예제는 자기가 넣은 값으로 중심 표시를 그린다. | 상태 조회에 질량·질량중심을 더할지, 따로 조회를 둘지 |
| 몸체 상태 위치의 기준점 | `queryUnifiedPhysicsBodyStates`의 position은 질량중심이 아니라 몸체 원점이다(무게중심 예제에서 확인). linearVelocity가 어느 점의 속도인지는 문서에 없다. | 상태 배치 문서에 기준점을 적을지 |
| 통합 물리 접촉 충격 누적 | 한 프레임에 물리 틱이 둘 이상이면 `queryPhysicsContactImpacts`에 마지막 틱의 접촉만 나왔다. 문서는 "지난 업데이트 이후"라고 적는다. 원인은 확인하지 못했다. 충돌 충격·핀볼 예제는 `maxStepsPerUpdate: 1`로 피한다. | 프레임 안의 모든 틱을 모을지, 문서를 고칠지 |
| 처음 닿아 있는 몸체의 첫 접촉 | 씬을 적용한 뒤 첫 스텝은 쉬고 있던 접촉을 모두 새 접촉으로 찾는다. 깨어 있는 몸체는 그 틱에 자리를 잡으며 접촉 충격(50~400)을 낸다. 첫 틱 전에 `setUnifiedPhysicsSleeping(true)`로 재운 몸체는 엔진이 잠을 지켜 깨지도 충격을 내지도 않는다. 충돌 충격 예제는 문턱 최솟값을 100으로 둔다. | 적용 때 접촉을 미리 찾을지, 문서에 적을지 |
| 충돌체 디버그 선 늦게 켜기 | `createFerrumRuntime`에 `physicsDebugLines`를 주지 않으면, 나중에 `setPhysicsDebugLinesEnabled({ colliders: true })`를 불러도 통합 물리에서는 아무것도 그리지 않는다. | 늦게 켜도 그릴지, 문서에 적을지 |
| 탄성 관절의 적용 직후 반력 | `linearSpring` 관절은 씬 적용 뒤 0.6초쯤 쉬는 반력의 약 2배가 나와, 낮은 breakForce가 저절로 끊긴다(흔들다리). '관절 반력의 첫 틱 급등'과 같은 뿌리로 보인다. 예제는 끊어지는 힘을 30000부터 둔다. | 적용 뒤 몇 틱 동안 끊어짐을 미루는 옵션을 둘지, 문서에 적을지 |
| 강체 관절의 충돌 반력 | 단단한 회전 관절 갑판에 상자를 떨어뜨리면 충돌 틱의 반력이 Δp/dt 크기(쉬는 힘의 3~5배)라, breakForce가 충격 감지기처럼 동작한다. 예제는 갑판 관절에 `linearSpring`을 준다. | 반력 거르기나 지속 틱 조건을 둘지, 탄성 관절을 권할지 |
| 관절 사슬의 반복 횟수 기본값 | Data Scene 기본 반복 1회로는 8마디 사슬이 떨리고 반력이 정지 값의 10~20배로 부푼다. 예제는 `velocityIterations` 8, `positionIterations` 4를 적는다. | 관절 문서에 권장값을 적을지, 관절 수에 따라 기본값을 바꿀지 |
| 평면 지형의 선형 충돌체 | planar-xy 지형은 볼록 조각 compound(최대 64개)로 쪼개야 한다. 차량 예제의 도로는 몸체 셋으로 나눈다. | 평면용 chain·polyline 모양을 둘지, heightfield를 평면에서 쓰는 법을 적을지 |
| 속도 모터의 목표 추종 | 힘 기반 회전 모터는 damping이 몸체 관성에 비해 작으면 힘이 남아도 목표 속도에 못 미친다(40 km/h 목표에 35). 차량 예제는 damping 200000을 쓴다. | 속도 모드(하드 제약 + maxForce)를 둘지, damping 고르는 법을 적을지 |
| 관절 좌표 읽기 | `queryUnifiedPhysicsJointStates`는 힘·토크만 주고, 프리즘 이동량·회전각과 그 속도는 주지 않는다. 차량 예제는 서스펜션 압축을 몸체 자세로 계산한다. | 상태 행에 관절 좌표와 속도를 더할지 |
| 모터만 바꾸기 | 목표 속도 하나를 바꿔도 `updateUnifiedPhysicsJoint`에 몸체·frame·제한·모터를 모두 다시 보낸다. | 모터만 바꾸는 일괄 명령을 둘지 |
| 평면 물리의 얇은 Z 두께 | 평면(planar-xy) 월드도 3D로 푼다. 판의 Z 반두께(8)가 X 침투보다 얕을 때 깊이 박힌 공이 막히지 않고 지나갔고, Z 반두께를 40으로 늘리자 사라졌다. Z로 밀어내려다 잠긴 Z 때문에 그대로 지나간 것으로 보인다. | 평면 월드에서 Z를 밀어내기 축에서 뺄지, 문서에 적을지 |
| 면에 정확히 걸친 구 | 구 중심이 상자 면 위에 정확히 놓인 스텝에서는 반지름만큼 겹쳐도 뒤로 밀지 않았고, 뒷면 위에서는 앞으로 밀어냈다. 고속 충돌 예제는 스텝 자리를 0.25 옮겨 피한다. | 퇴화 접촉에서 법선을 고르는 규칙을 확인할지 |

장치 손실 처리의 플랫폼 기준은 [GPUDevice.lost](https://developer.mozilla.org/en-US/docs/Web/API/GPUDevice/lost)다.
현재 명시적 복구와 terminal destroy를 구분한다. 자동 재시도 UI 정책·실물 GPU loss 검증은 앱 필요에 따라 별도 범위를 정한다.

## 추가 GPU 학습 예제

GPU 타이밍·장치 손실과 명시적 복구를 조작형 예제로 보여 줄지는 [예제 사이트 계획](example-site-rebuild-plan.md)에 추가할 때 정한다.
공개 예제를 위해 Rust render command ABI나 WebGL2 fallback을 바꾸지 않는다.

## 통합 물리 수용 검증

2D와 HD-2D에서 쓰는 통합 물리는 구현됐다. 현재 동작은 [물리 기능 맵](../development/architecture/physics-engine.md#통합-물리-백엔드)과 [Core API](../engine/public-api/core.md#physics-runtime)를 따른다. 아래는 기존 계획의 최종 수용 조건이다.

| 범주 | 남은 검증과 완료 기준 |
| --- | --- |
| 기본 실행·작성·저장·제품 통합 (1·2·3·8) | 같은 소스의 Wasm과 SDK tarball로 무옵션 planar 실행, 64명 군중, Studio 씬 편집·저장·재열기와 기본 마을 Play/Stop, Native 파일의 자원 복원, 설치 템플릿 4종을 확인한다. 같은 소스의 CI 네 job과 전체 consumer matrix 보고서를 대조한다. |
| 캐릭터 결합·회전 (4·5) | 기울어진 발판과 동적 지지체의 운반·적재 하중, 끼임 정지의 반복 한도, 큰 질량비의 마찰과 극단적 gear·pulley 비율, 빠른 회전·gyro·접촉 충격과 밀집 구속을 대표 장면에서 측정한다. 접지·위치·속도·겹침과 실제 화면의 debug geometry를 확인한다. 틱 안에서 왕복하는 표적은 틱 시작·끝 보간을 쓰는 투사체의 한계 사례로 남긴다. |
| 지형 (6) | 실제 게임 지도 규모에서 chunk 전환과 지형 조회, 외부 자원과 지형을 함께 저장·복원한 뒤의 재생을 확인한다. |
| 밀집 장면 비용 (7) | 접촉 데이터·CCD 진단 저장량, 투사체 후보 BVH·active pair snapshot, 관절 substep·접촉 보정을 함께 쓰는 장면의 시간과 메모리를 측정해 목표 기기 예산을 정한다. |
| 실게임·실기기 (9) | 대상 게임·기기·브라우저·실행 조건을 정한 뒤 위 대표 장면의 프레임·물리 시간, 메모리, 저장·복원 결과를 기록한다. |

통합 검증에는 Core test·Clippy, `pnpm test:rust-wasi`, `pnpm test:physics3d-storage`, `pnpm test:physics3d-portability`, `pnpm test:physics3d-queries`, `pnpm test:web`, `pnpm build`, `pnpm package:check`를 쓴다.
브라우저·설치 검사는 `pnpm smoke:unified-physics-web`, `pnpm smoke:physics-sdk-integration`, `pnpm smoke:scene-physics`와 Studio 편집·기본 마을 회귀, `pnpm package:consumer-smoke`, `pnpm validate:consumer-smoke-report`를 따른다. [물리 회귀 명령](../development/quality/smoke-check.md#runtimedata-scene물리)

## 물리·탐색 후속 후보

- 비율 관절의 위치 보정 검사(`correction_fits`)는 모든 콜라이더를 순회한다. 콜라이더가 많은 월드에서는
  BVH로 보정하려는 바디 주변의 후보만 조회하도록 개선한다. 기존 contact policy와 허용 오차는 유지한다.

지원하는 물리·보행 충돌의 범위는 [물리 기능 맵](../development/architecture/physics-engine.md)을 따른다.
아래 항목은 그 이후의 별도 후보이며 기존 기능의 재구현 목록이 아니다.

| 후보 | 착수 시 완료 조건 |
| --- | --- |
| 대형 경로·물리 진단 | 기존 bounded joint/CCD 진단·batch cast 이후의 대형 scene 비용을 측정하고, 추가 broadphase/query 가속이 필요한 경우 착수 |
| 기존 heightSpan 문서 변환 | `physics`를 생략하고 AABB·heightSpan actor를 쓰는 기존 HD-2D 문서는 장면 단위로 호환 물리를 쓴다. 통합 물리로 옮길 실제 문서를 확보한 뒤 자동 변환 도구의 필요성을 정한다. |
| 실행 중 native world에 물리 생략 HD-2D 문서 재적용 | 내장 장면에서 처음 전환하면 호환 물리로 실행하지만, 이미 native world로 실행 중인 Data Scene에 `physics`를 생략한 heightSpan 주인공 문서를 다시 적용하면(예: Studio 같은 Engine의 편집→게임 재적용) 거부한다. 실행한 world를 버리고 호환 물리로 바꿀지 제품 결정이 필요하다. |
| 충격 효과의 공간 입자 | Spatial 장면의 입자는 기존 평면 좌표로 spatial 뒤에 그리며, 접촉 충격 효과의 입자도 높이를 반영하지 않는다. 높이를 반영하는 입자 표현과 API를 정하고 렌더·자원 회수 검사를 갖추면 완료 |
| 투사체의 XYZ 조준 | Data Scene 발사 action은 수평 발사만 쓴다. 높이가 다른 표적을 위한 XYZ aim schema, native 검증, 저장 형식을 정하고 회귀를 갖추면 완료 |
| 큰 조회 batch의 준비 비용 | Engine의 통합 물리 조회는 조회마다 World·지형 준비를 다시 실행한다. 변경 추적으로 큰 batch의 비용을 줄이고 결과가 같음을 회귀로 확인하면 완료 |
| 통합 물리 장면의 JSON 진행 저장 | 기본 런타임의 통합 물리 Engine은 JSON 진행 저장을 거절하고 Native 파일은 같은 빌드 전용이라, 게임을 업데이트하면 세이브가 이어지지 않는다([버전 정책](../engine/public-api/format-versions.md)). native 몸체·접촉 상태를 담는 Data Scene 상태의 새 버전과 복원 검사를 갖추고, 이전 버전 fixture가 계속 읽히면 완료 |
| 저장·복원의 실제 메모리 상한 | 지금은 인코딩 상한과 decode 예산만 둔다. allocator·RSS 기준 상한이 필요한지 정하고 측정·거절 방법을 마련하면 완료 |
| 군중 묶음 정지 규칙 | 이동 범위가 겹친 캐릭터 묶음 전체에 가장 이른 정지 시점을 적용해, 줄지어 걷는 무리는 맨 앞이 막히면 함께 멈춘다. 실제로 부딪힌 쌍만 멈추게 바꿀지 정하고, 바뀌는 캐릭터 결과·리플레이 해시와 무리 이동 회귀를 갖추면 완료 |
| 비율 관절 건너뛴 보정 수 공개 | `skipped_corrections`는 세지만 테스트에서만 읽는다. 공개하려면 물리 통계 저장 형식에 필드를 더해야 한다. 필요해지면 저장 형식 변경과 함께 착수 |

## 조명 수용 검증

계획된 조명 고도화는 구현과 자동 회귀를 완료했다. 현재 기능과 한도는
[공간 조명](../engine/data-scene-spatial.md), [Flat 화면 표현](../engine/data-scene-presentation.md),
[Flat 합성](../development/architecture/flat-lighting-composition.md),
[Spatial 합성](../development/architecture/spatial-lighting-composition.md)을 따른다.

남은 것은 실제 문제가 발생한 게임 씬과 목표 GPU·브라우저에서의 수용 검증이다.
사용자 방침에 따라 개발 완료 후 수행하며, 대상 프로젝트·기기·실행 조건을 확보해야 한다.

- 같은 씬·카메라·광원으로 그림자 안정성, 여러 광원의 합성, 재질·노멀·Bloom/AO·색공간을 비교한다.
- 효과별 ON/OFF와 작업 preset의 프레임 분포·GPU 시간·draw/target/bytes를 같은 환경에서 기록한다.
- 저장/복원·카메라 이동·resize·장시간 실행의 외형과 자원 회수를 확인한다.
- 자동/offscreen 검증이나 기준 PC 결과를 목표 기기 전체의 수용 완료로 해석하지 않는다.

## 검사·배포 후속 후보

[PR CI 정리와 Studio 배포 분리](https://github.com/silbaram/ferrum2d/pull/124)(PR #113~#124)를 마친 뒤 남은 항목이다. 레거시 JSON 저장 검사, Aseprite HD-2D 이어하기 대기,
Windows 전용 코드의 PR 검사는 [1.0 계획의 V1-6](v1-plan.md#v1-6-결정과-기록-2026-12-14)에서 정리했다.
CI 정책과 로컬 브라우저 검사는 [Smoke Check](../development/quality/smoke-check.md), Studio 빌드 종류는
[Studio 안내](https://github.com/silbaram/ferrum2d/blob/main/apps/studio/README.md#빌드-종류와-예제)가 기준이다.

| 후보 | 착수 시 완료 조건 |
| --- | --- |
| 확장 브라우저 검사 5단계의 단위 테스트 전환 | `smoke:topdown`·`smoke:topdown-save-load`·`smoke:topdown-hd2d`(`examples/topdown-shooter`)와 `smoke:physics-sandbox`·`smoke:physics-demo-suite`(`examples/physics-sandbox`)의 로직은 예제 앱 화면 코드가 시나리오를 구동한다. 예제 앱을 나눌 때 입력→사격→효과, 저장→복원, 포털 경로, 장면 전환 로직을 SDK 시나리오 테스트로 옮기고 원래 smoke는 로컬에 남긴다 |
| 소비자 smoke `--skip-browser` 실측 | `consumer-smoke`를 수동 입력이나 `ferrum-web-v*` 태그로 처음 실행할 때 소요 시간과 보고서를 기록한다. 실행 전 사용자 승인을 받는다 |
| 설치판 Studio의 새 장면 저장 | 제품 빌드는 빈 새 2D 장면으로 시작하며 파일이 없어 내보내기만 할 수 있다. 파일 → 프로젝트 열기로 폴더를 연 뒤에는 그 프로젝트의 장면을 저장한다. 새 장면에서 만든 것을 "다른 이름으로 저장"으로 새 파일에 쓸지, 프로젝트 폴더를 먼저 열게 할지 제품 결정 후 데스크톱 저장 권한과 함께 구현한다 |
| Studio 화면 검사의 PR 편입 | PR CI는 Studio 브라우저 검사를 저장(`--mode=studio-save`)과 데스크톱 host 흉내(`--mode=studio-desktop-assets`) 두 가지로만 실행한다. 프리팹 편집·선택·핸들 조작을 다루는 `--mode=studio`는 로컬에서만 돌린다(GPU 없는 환경에서 8~12분). CI에서의 소요 시간을 재고 그대로 넣을지 나눌지 정한다 |
| 로컬 검사 실행 폴더 누적 | 여러 smoke가 실행마다 `artifacts/` 아래에 `run-XXXXXX`·`consumer-XXXXXX`나 `data-scene-consumer-XXXXXX` 같은 임시 폴더를 만들고 지우지 않는다. 2026-11-29부터 2주 동안 203개, 2.3 GB가 쌓였다(2026-12-13 수동 정리). 성공한 실행의 폴더를 지울지, 위치마다 최신 하나만 남길지 정하고 실패한 실행의 증거는 남긴다 |
| CI Rust 1.100 전환 | CI는 `CI_RUST_TOOLCHAIN` 1.97.1로 고정돼 있다. 1.100의 Core Clippy(`--all-targets -D warnings`)가 `chunks_exact_to_as_chunks`, bool을 반환하는 if guard, 폐기된 `fetch_update`, `needless_range_loop`를 보고한다. 이를 정리하고 새 버전으로 형식·Clippy·Wasm 검사를 통과한 뒤 버전을 올린다 |
| 소프트웨어 렌더링에서 기준 미달인 기본 smoke 2개 | 기본 `smoke:hd2d-combat`은 SwiftShader에서 프레임 수 기준(10프레임)에 못 미친다. 기본 캔버스의 `smoke:spatial-webgpu`는 SwiftShader가 WebGPU 캔버스 텍스처를 만들지 못해 멈춘다(`--offscreen-target`은 통과). 기준을 바꾸지 않고 실제 GPU에서 같은 화면 조합으로 다시 실행해 기록한다 |

### 설치판과 업데이트 검증

Windows는 0.1.0-beta.11 시험 설치 파일로 수동 확인을 시작했다(2026-12-08부터). 거기서 나온 프로젝트 이미지 불러오기, 콘솔 창,
경로 표시, 패널·배치 조작 문제는 PR #143·#144·#146으로 고쳤다. 설치 파일 해시·환경·화면 기록은 남기지 않았다.
프리팹 편집(PR #147)과 밖에서 바뀐 장면 파일 다시 읽기는 아직 설치판에서 확인하지 않았다. 다시 읽기는 창이 활성화될 때
실행되므로 실제 창에서만 확인할 수 있다.

- Windows·Linux·macOS에서 실제 설치 파일로 프로젝트·파일 선택, 저장과 재열기, asset protocol·reload, handoff와 캔버스 조작을 확인한다. 설치 파일 해시와 환경·화면을 남긴다. 이전 설치판과 서명된 새 버전으로 업데이트·재시작과 변조 자료 거절도 확인한다. [배포 절차](../development/operations/github-release.md#버전-확인과-업데이트)
- Windows/macOS 배포 서명·공증 정책과 키 관리는 updater 서명과 별도로 결정한다. 설치판 GUI 검사를 CI에 넣으려면 OS별 runner·권한·실패 기록·실행 비용을 먼저 정한다. [데스크톱 수동 검증](https://github.com/silbaram/ferrum2d/blob/main/apps/studio-desktop/README.md)
- 게임 데스크톱 래퍼, 추가 정적 호스팅, Store·Linux 저장소·PWA는 실제 게임이나 배포처 요구가 생길 때 각각 검토한다. 래퍼는 파일·입력·에셋 권한, 정적 호스팅은 base path·Wasm MIME·캐시와 fallback 조건을 확인한다.

## 추가 시각 효과와 제품 경계

아래는 별도 확장 후보이며 기존 조명 개발의 필수 잔여 작업이 아니다.

| 후보 | 검토할 조건 |
| --- | --- |
| 자동 라이트맵·간접광 프로브 베이크 | 현재 authored 간접광 프로브로 해결되지 않는 제작 비용이 확인될 때. 정적/동적 구분·베이크 입력과 재생성·저장 형식부터 설계 |
| IBL | 환경 이미지 기반 반사·간접광이 필요한 실제 재질/장면이 있을 때. 현재 제한 재질·반구광과의 차이, 메모리·fallback 비용 확인 |
| 캐스케이드 그림자 | 넓은 장면에서 현재 유한 태양 그림자 범위와 고정 중심으로 품질을 맞추기 어려울 때. 분할 경계·안정성·추가 shadow pass 예산 측정 |
| 그 밖의 표현 | 독립 평면 shadow receiver, 반투명 다중 depth, 물리적 bokeh, 점광원 그림자 3개 이상. 필요성과 비용·fallback·HUD/alpha 경계를 먼저 결정 |

태양·점광원 PCSS, 최대 2개 점광원 그림자, 높이 안개, 제한형 태양광 빛줄기,
최대 8개 authored 간접광 프로브는 현재 제공한다. 프로브 자동 베이킹·방향성 SH·벽 차폐는 포함하지 않는다.

작성 도구 후보는 [제작 편의성](game-development-convenience-review.md)에 둔다.
Rust simulation 소유권, bulk Wasm 경계, WebGL2 기본과 선택 WebGPU, agent-first JSON/patch 흐름을 유지한다.
