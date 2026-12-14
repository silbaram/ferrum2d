# Ferrum2D 게임 개발 기능 안내서

게임 요구사항을 엔진 기능으로 연결할 때 먼저 읽는 consumer 안내서다. API 전체 명세는 아니며,
필요한 기능을 고른 다음 설치된 공개 타입과 같은 버전의 상세 문서로 정확한 인자를 확인한다.
아래 기능 설명의 기준은 **엔진 `1.0.0-beta.1`**다. 이 안내서가 있다는 사실만으로 설치된
엔진이 모든 기능을 지원한다고 판단하지 않는다. guide/agents와 runtime은 각각 확인한다.
안내서는 **agents `0.1.0-beta.6`부터 제공**한다. beta.6은 AI 안내서/지침 배포이며 runtime API는 beta.5와 같다.

## 1. 개발 전 확인 순서

1. **요청 범위:** 설치만 요청했으면 의존성·도구·AI 지침 확인 후 종료한다. 이 안내서의 예제나
   게임 템플릿, `src/`, `public/`, viewer, 서버를 자동 생성하지 않는다. 기존 게임은 보존한다.
2. **실제 버전:** `npm ls @ferrum2d/ferrum-web --depth=0`과 설치된
   `node_modules/@ferrum2d/ferrum-web/package.json`을 확인한다. 프로젝트 `package.json`의
   dependency URL, `ferrumGithubRelease`, `FERRUM_INSTALL.md`는 배포 출처와 대조한다.
   서로 다르면 설치/lockfile 상태부터 확인하며, 임의로 재설치하거나 최신 API를 가정하지 않는다.
3. **공개 계약:** 설치 패키지 `package.json.exports`의 `types`가 가리키는 `.d.ts`를 읽어
   함수·옵션·주석을 확인한다. 선언 파일은 참조용으로 읽고, 게임 코드에서는 아래의 공개 하위 경로로 가져온다.
4. **기능 선택:** 아래 표에서 요구사항을 찾아 엔진이 이미 제공하는 기능을 먼저 조합한다.
   필요한 입력값·에셋·지원 범위와 선택한 API를 짧게 기록한다. 모든 문서를 한꺼번에 읽을
   필요는 없으며 해당 기능의 reference를 확인한다. 템플릿 없이 처음 만드는 게임은
   [첫 게임 레시피][recipe]의 입력 → 캐릭터 → 센서 → 씬 전환 → 플레이 검증 흐름에서 시작한다.
5. **버전별 상세 문서:** 아래 링크는 1.0.0-beta.1에 고정돼 있다. 다른 릴리즈라면 출처가 확인된
   저장소와 tag의 동일 문서 경로를 사용한다. 공식 tag 형식은 `ferrum-web-v<version>`이다.
   `main`이나 planning 문서를 설치 버전의 기능 증거로 삼지 않는다. 로컬 `1.0.0` 빌드는
   특정 릴리스로 환산하지 말고 설치 타입과 빌드 출처 commit을 확인한다.
6. **검증:** 프로젝트에 있는 검증 명령과 브라우저 조작으로 결과를 확인한다. 네트워크가 없으면
   로컬 타입·README·기존 예제를 근거로 삼고, 동작 의미를 확인하지 못한 부분은 미확인으로 남긴다.
   타입 검사는 실제 화면·성능·플레이 경험 검증을 대신하지 않는다.

`ferrum:report`는 프로젝트의 파일·의존성·입력/검증 상태를 요약하는 명령이다. 엔진의 모든 기능을
검색하는 명령이 아니며, 초기 설정 프로젝트에는 없을 수 있다.

## 2. 공개 import 경로 선택

| 경로 | 용도와 지원 수준 |
| --- | --- |
| `@ferrum2d/ferrum-web/core` | 런타임, 입력, 에셋·오디오, 물리, 카메라, 저장. stable: 1.0 계약이다. |
| `@ferrum2d/ferrum-web/authoring` | Data Scene, 오브젝트 구성, 행동·FSM, 콘텐츠·연출, atlas packing. stable: 1.0 계약이다. |
| `@ferrum2d/ferrum-web/starter-scenes` | Shooter 설정과 내장 게임/에셋 import helper. stable이며 범용 장르 구현과 구분한다. |
| `@ferrum2d/ferrum-web/labs` | 선택적 WebGPU, material/VFX, terrain helper. preview: 1.x 안에서도 바뀔 수 있어 생성된 게임의 기본 경로에는 쓰지 않는다. |
| `@ferrum2d/ferrum-web/quality` | 프로파일러, 진단, replay, 스크린샷. stable 검증 보조 도구다. |

표의 `/core` 등은 위 package subpath를 줄인 표현이다. root `@ferrum2d/ferrum-web` import는
1.0.0-beta.1부터 없다(`ERR_PACKAGE_PATH_NOT_EXPORTED`). 목적별 subpath만 사용하고, beta.11 이하 코드의
root import는 [이전 안내][migration]의 "1.0에서 지운 API"를 따라 subpath로 옮긴다. 표의 `engine.*`, `runtime.*`,
`view.*`, `input.*`, `renderer.*`는 객체의 메서드이며 독립된 named export가 아니다.

## 3. 요구사항으로 기능 찾기

### 게임 구조와 캐릭터

| 하고 싶은 일 | 기능과 시작 API/설정 | 준비할 것·주의할 점 | 상세 문서 |
| --- | --- | --- | --- |
| 게임을 시작·종료하기 | `/core` `createFerrumRuntime`, `createEngine` | 일반 브라우저 게임은 canvas·입력·오디오·renderer를 묶는 runtime부터 검토. 직접 loop가 필요할 때 저수준 engine 사용. 전용 캔버스는 `releaseCanvasContext: true`로 종료 때 GPU 컨텍스트를 해제 | [Core][core] |
| 시작 에셋 로딩·진행률·취소 | `createFerrumRuntime({ assets, onAssetProgress, signal })`, `runtime.assets`, `runtime.rendererBackend` | 씬 적용 전에 텍스처를 읽는다. 취소하거나 실패하면 `AbortError`·첫 오류로 거절하고 런타임이 만든 자원을 정리한다. 실제 렌더러는 `rendererBackend`로 확인 | [런타임 옵션][startup], [Core][core] |
| 시작 시점·렌더러 선택 | `createFerrumRuntime({ autostart: false, rendererPreference: "webgpu" })`, `runtime.start()` | 입력과 씬을 연결한 뒤 시작한다. 기본 렌더러는 WebGL2다 | [런타임 옵션][startup], [Core][core] |
| 탐험 등 고유한 게임 씬 만들기 | `/authoring` `resolveSceneAuthoringDocument`, `applyDataSceneAuthoringDocument`; `createFerrumRuntime({ dataScene })` | ObjectDefinition/prefab과 instance, components, behavior를 구성. instance의 `props.components`는 프리팹 값을 통째로 바꾸므로 일부만 다르면 `props.componentOverrides`로 덮음. 행동 없는 벽·마커는 행동을 적지 않아도 됨. Shooter 설정을 범용 씬으로 가정하지 않음 | [Data Scene][scene] |
| 적용된 개체를 다시 적용하지 않고 바꾸기 | `runtime.dataScene.updateSprites`, `addInstances`, `removeInstances`; `engine.updateDataSceneSprites`, `setDataSceneCollisionTiles` | 위치·보이기·회전·크기·기준점·색·불투명도와 격자 칸을 바꾸는 저빈도 명령이다. 매 프레임 많은 개체를 움직이는 용도가 아님. 몸체가 있는 개체의 위치는 물리 API로 옮기고, 더하고 빼는 인스턴스는 그림만 있는 것이다(1.0.0-beta.1) | [Core][core] |
| 방/레벨 전환·일시정지 | `runtime.dataScene.transition`, `reapply`, `pause`, `resume`, `complete` | `dataScene` 옵션으로 시작한 runtime인지 확인. 전환/reapply reset 뒤 새 handle로 카메라·행동 연결. `onFrame` 안에서 부르면 오류이므로 `queueMicrotask`로 프레임 뒤에 실행 | [Core][core], [레시피][recipe] |
| 이미지·색·크기·피벗·가림 순서 | `/authoring` `resolveDataSceneComponentsSpec`, `components.visual` | `texture`, `width/height`, `originX/Y`, `tint`, `layer`, `depthSort`. 배경과 월드 band를 구분 | [Native actor][native] |
| 캐릭터 이미지와 충돌체를 같이 이동 | `components.visual`, `collider`, `body`; `/core` 물리 API | sprite와 body를 같은 entity에 조립. body 종류·충돌 layer·heightSpan 설정. TS에서 별도 좌표를 매 프레임 복제하지 않음 | [Native actor][native], [Physics][physics] |
| 대기·걷기·방향별 애니메이션 | `visual.animationSet`; `engine.configureDataSceneSpriteAnimation`, `updateDataSceneSpriteAnimations` | atlas UV frame, clip id/fps, flip, pause/seek를 사용. beta.7의 주인공은 `configureDataSceneMovementAnimation`으로 이동과 자동 연결; 여러 actor 수동 변경은 batch | [표현 확장][presentation] |
| Data Scene 조사·수집·이동·진행 저장 | `gameplay.primaryActor`, `navigation`; `engine.moveDataSceneActorTo`, `configureDataSceneMovementAnimation`; `captureGameStateSnapshot` | beta.7부터 제공. 평면 격자와 저장 범위를 확인 | [Data Scene][scene], [Core][core] |
| 입체 지형에서 목적지로 이동 | `engine.moveDataSceneSpatialActorTo`, `dataSceneSpatialMoveStatus` | 목표 x/y와 층, 속도를 지정하고 도착·막힘 상태를 확인한다. 이동 가능한 면과 층 연결을 작성한다 | [공간 이동][spatial], [좌표계][coords] |
| 추적·순찰·발사·상태 전환 | `/authoring` `resolveBehaviorRecipeDocument`, `resolveBehaviorStateMachineDocument`, `applyGameplayBehaviorCommands` | 지원 recipe/FSM 조건·action으로 구성. 복잡한 NPC 판단이 자동 제공된다고 가정하지 않음 | [Authoring][authoring], [Runtime 확장][runtime] |
| 무기·투사체·쿨다운 구성 | `/authoring` `ProjectileDefinition`, `WeaponDefinition`, `compileWeaponProfiles`, `behaviorRecipeCommandsForEntity` | 정의를 runtime command로 변환해 적용. TS frame loop에서 충돌·피해 판정을 중복 구현하지 않음 | [Authoring][authoring] |
| 내장 슈터·플랫포머·벽돌깨기에서 시작 | `/starter-scenes` `resolveShooterGameSpec`; `engine.usePlatformerGame`, `useBreakoutGame` | 해당 starter의 입력·상태·spec 계약을 따른다. `setGameSpec`은 진행 상태를 초기화할 수 있음 | [Starter scenes][starters] |

### 입력·카메라·표현

| 하고 싶은 일 | 기능과 시작 API/설정 | 준비할 것·주의할 점 | 상세 문서 |
| --- | --- | --- | --- |
| E 조사·Shift 달리기·키 변경 | `/core` `InputManager`, `resolveInputActionProfile`; `input.actionSnapshot()` | `KeyboardEvent.code` 형식, held와 justPressed/released 구분. update당 한 번 읽어 공유(같은 프레임의 두 번째 호출에는 방금 누른 키가 없음) | [입력][input] |
| 실행 중 키·게임패드 설정 바꾸기 | `input.configure`, `VirtualControls.configureJoystick`; action의 `{ gamepadButton }`, 축의 `gamepadAxis` | manager를 다시 만들지 않고 바인딩·프로필·데드존을 바꾼다. 빈 버튼 목록은 그 역할의 버튼을 끈다(1.0.0-beta.1) | [입력][input] |
| 메뉴에서 게임 입력 차단·복구 | `input.setEnabled`, `clear` | gameplay/UI context는 앱이 전환하며 manager를 차단·복구. 입력 차단과 씬 pause는 별개이고 기존 이동 목표도 별도 취소 | [입력][input] |
| 터치·게임패드 조작 | `/core` `VirtualControls`, `InputManager`의 gamepad/touch 설정 | 지원할 입력을 명시하고 실제 기기/viewport에서 확인. PC 키보드 검증으로 대체하지 않음 | [사용자 설명서][user] |
| 월드 영역을 화면에 맞추기 | 평면 Data Scene `display.fit`, `createFerrumRuntime({ fit })`; `runtime.dataScene.view` | 사각형 중심에 카메라를 두고 캔버스에 맞는 배율을 쓴다. 전환·재적용 뒤에도 같은 view로 좌표를 변환. 공간 씬에는 쓰지 않음 | [Core][core], [Data Scene][scene] |
| 캐릭터 추적·zoom·클릭 월드 좌표 | `/core` `createDataSceneView`; `view.setCamera`, `setZoom`, `pointerToWorld`, `snapshot` | 표시된 frame의 카메라/좌표 snapshot을 공유. CSS 픽셀·DPR·물리 좌표 구분 | [Native actor][native] |
| HD-2D처럼 지면과 직립 캐릭터 표현 | `visual.projection: "ground" / "upright"`, `depthSort: "hd2d"`; `view.setGroundYScale` | 2.5D 지면 Y 압축이다. 물리 좌표 유지, 발 피벗 권장. 3D 원근·카메라 회전 아님 | [표현 확장][presentation] |
| 태양과 캐릭터/나무 지면 그림자 | `view.setSun`, `view.lighting`; `visual.shadow.shape`의 `ellipse`, `box`, `alpha` | 태양과 caster를 함께 설정. alpha는 현재 frame의 투명도 사용. 3D 높이·receiver 모델 아님 | [표현 확장][presentation] |
| HD-2D 지형·빌보드와 정적 모델 | `resolveDataSceneSpatialSpec`, `resolveSpatialCameraSpec`, `loadSpatialGlb` | 직교·원근 투영을 선택하고 모델의 충돌체와 보행면을 별도로 작성한다 | [공간 씬][spatial] |
| 입체 표면과 심도 표현 | `spatial.environment`, `loadSpatialGlb` | 노멀맵, 높이에 따른 조명 차폐·그림자, 거리 안개와 DOF를 설정한다. 모델 재질과 광원 범위를 확인한다 | [공간 씬][spatial] |
| 평면 스프라이트의 노멀맵 조명 | `engine.configureSpriteNormalMaterials` | 색 그림과 대응하는 노멀맵을 연결해 점광원의 방향에 따라 표면을 밝힌다 | [Core][core] |
| 횃불·점광원·차폐물 | `/labs` `normalizeLightingScene`; `renderer.setLighting`, `view.lighting` | light/occluder를 같은 좌표계로 변환. 태양의 sprite 그림자와 별도 경로 | [사용자 설명서][user], [Labs][labs] |
| 피격 flash·outline·파티클·화면 연출 | `/labs` `resolveSpriteMaterialPreset`, `ParticleVfxEmitter`; `/authoring` `resolvePostProcessPasses` | gameplay 결과와 presentation 분리. 전역 sprite material은 지면 그림자에도 영향. WebGPU의 post-process 지원 범위 확인 | [Labs][labs], [사용자 설명서][user] |
| 이름표·데미지 숫자·HUD | `engine.loadBitmapFont`, `setWorldText`; `/core` `UiOverlay` 또는 앱 HTML/CSS | 월드 글자와 화면 고정 HUD 구분. `ui: false`는 기본 overlay만 끄며 앱 HUD·입력·canvas를 제거하지 않음 | [Core][core], [사용자 설명서][user] |
| 별도 화면에 렌더링 | `/core` `WebGL2Renderer`의 RenderTexture API | WebGL2 범위, texture 수명/feedback 금지 확인. 프레임을 보관하면 command와 projection metadata 모두 복사 | [Core][core] |

### 물리·에셋·콘텐츠·검증

| 하고 싶은 일 | 기능과 시작 API/설정 | 준비할 것·주의할 점 | 상세 문서 |
| --- | --- | --- | --- |
| 충돌·센서·강체·조인트·공간 질의 | `/core` `resolvePhysicsSpec`, `createPhysicsWorldFromSpec`; `engine` body/query API | 지원 collider, raycast/shape cast, timestep/CCD/layer 범위를 확인. 통합 월드의 형상·축은 [공간 씬][spatial] 참조 | [Physics][physics] |
| 통합 물리의 캐릭터와 관절 | `engine.configureUnifiedPhysics`, `configureUnifiedPhysicsCharacter`, `queryUnifiedPhysicsJointStates` | 평면·공간에 맞는 축을 선택한다. 캐릭터는 위치 키네마틱 바디의 캡슐을 사용한다 | [Core][core], [좌표계][coords] |
| 물리 상태·충돌을 객체로 읽기 | `/core` `readUnifiedPhysicsBodyStates`, `readUnifiedPhysicsCharacterStates`, `readUnifiedPhysicsCollisionEvents`, `unifiedPhysicsCollisionPartner`, `encodePhysicsEntityHandles` | 칸 번호(`UNIFIED_PHYSICS_*_LAYOUT`)를 직접 읽지 않는다. 땅에 있는지는 `grounded`, 위치는 body state의 `position`(캐릭터 `translation`은 이동량). 개체가 많아 매 프레임 할당이 부담될 때만 buffer를 직접 읽는다(1.0.0-beta.1) | [Core][core], [레시피][recipe] |
| 센서로 줍기·도착 처리 | 씬 `physics.collisionEvents: true`, collider `sensor: true`; `engine.drainUnifiedPhysicsCollisionEvents` | 새 물리 월드는 이벤트 수집이 꺼진 채 시작한다. 씬에 `collisionEvents`를 두면 전환·재적용 뒤에도 켜진다. 빠뜨리면 오류 없이 이벤트만 오지 않음(1.0.0-beta.1) | [Data Scene][scene], [레시피][recipe] |
| 평면 월드의 움직이는 발판·적 | `/core` `encodeUnifiedPhysicsPlanarPoses`; `engine.setUnifiedPhysicsKinematicTargets` | `planar-xy`의 `{ x, y, rotationRadians? }`를 7칸 자세로 바꾼다. `into`로 같은 배열을 재사용(1.0.0-beta.1) | [Core][core] |
| 캐릭터 지지면 조회·한도·속도 변경 | `engine.queryUnifiedPhysicsCharacterSupport`, `updateUnifiedPhysicsCharacterLimits`, `setUnifiedPhysicsCharacterVelocities`; `/core` `encodeUnifiedPhysicsCharacter` | 지지면 조회는 통합 공간 world에서 쓴다. 한도 변경은 접지·입력·외력을, 속도 변경은 대기 중인 점프를 유지한다 | [Core][core] |
| 물체를 잠든 채 시작하기 | `engine.setUnifiedPhysicsSleeping` | 씬 적용 직후 재워도 첫 틱의 새 접촉과 그 전에 만든 관절은 깨우지 않는다(beta.11). 깨어 있는 몸체가 닿으면 깨어난다 | [Core][core] |
| 타일 규칙·애니메이션 타일 | `/authoring` `applyTileRules`, `bakeAnimatedTileLayer`, `resolveAnimatedTileFrame` | 이웃 칸 규칙으로 타일을 고르고 애니메이션 타일 프레임을 정한다. beta.10 이하에는 root 경로에만 있다 | [Authoring][authoring] |
| PNG/atlas·Tiled·LDtk·Aseprite 가져오기 | `/core` `AssetLoader`; `/labs` `packTextureAtlas`; `/starter-scenes` `importAsepriteAtlas`, `importTiledGameSpec`, `importLDtkGameSpec` | 원본 → 지원 manifest/spec 변환 → 검증 → 로딩. 각 도구의 모든 포맷 기능을 지원하는 것은 아님 | [Starter scenes][starters], [Labs][labs] |
| 로딩 화면·압축 텍스처·캐시 | `/core` `preloadAssetManifest`, `LoadingOverlay`, `createKtx2Transcoder`; `/labs` `IndexedDbAssetCache` | URL·배포 base·압축 형식/renderer 지원·cache 무효화 정책 확인 | [Core][core], [Labs][labs] |
| 효과음·배경음·음량 | `/core` `AudioAssetLoader`, `AudioManager`, `SoundRegistry` | sound manifest/ID, audio bus 설정. 사용자 조작에서 `audio.unlock()`을 부르고 결과로 재생 여부를 정한다. 오디오를 시작하지 못하는 브라우저에서는 최대 2초 뒤 false이므로 게임 시작을 그 결과에 묶지 않는다 | [사용자 설명서][user] |
| 소리의 방향과 거리 | `AudioManager.playSpatial`, `createSpatialAudioScene` | 청취자와 음원의 위치를 연결하고 재생 전 사용자 입력을 받는다 | [Core][core] |
| 다국어·대화 선택·퀘스트·컷신 | `/authoring` `LocalizationBundle`, `DialogueSession`, `resolveDialogueGraph`, `resolveQuestDocument`, `resolveCutsceneSequenceSpec` | 콘텐츠 데이터와 presentation 구성. Shooter의 `content`는 `/starter-scenes` `createShooterContentRuntimeOptions`로 연결 | [Authoring][authoring], [사용자 설명서][user] |
| 씬 변수·세이브/로드 | Scene Authoring `variables`; `/core` `captureGameStateSnapshot`, `restoreGameStateSnapshot`, `saveGameStateSnapshotToStorage` | snapshot 지원 상태와 앱 소유 UI/외부 상태 구분. arbitrary JS object나 네트워크 저장이 자동 포함되지 않음. 엔진을 올린 뒤에도 읽히는 세이브는 이 JSON 형식이며, Data Scene 진행은 `physics`를 생략한 문서를 호환 물리 Engine에서 실행할 때만 담는다 | [Authoring][authoring], [Core][core] |
| 물리·시간·자원을 파일로 복원 | `createNativeGameFileSession`의 `capture`, `prepare`, `commit` | 같은 Rust·SDK 빌드에서만 복원한다. 다른 빌드가 쓴 파일은 `prepare`가 `VERSION` code로 거절하므로 "이전 버전의 세이브"로 안내한다(1.0부터, 이전에는 `DATA`). 준비가 성공한 뒤 현재 엔진을 교체한다 | [Native 게임 파일][files] |
| 빌드와 무관하게 게임 상태 비교 | `createNativeGameFileSession`의 `captureForComparison` | 빌드 식별값을 뺀 비교용 바이트다. 저장 파일이 아니며 `prepare`가 거부한다. native 상태 형식이 바뀌는 릴리스에서는 해시도 바뀐다 | [Native 게임 파일][files] |
| 여러 장면이 같은 프리팹 쓰기 | 장면의 `sceneComposition.prefabLibraries`, 공유 파일 `ferrum2d.consumer.prefab-library` v1; `/authoring` `loadSceneAuthoringDocument`; 프리팹 `children` | 공유 프리팹의 자식은 같은 파일의 프리팹만 가리킨다. 놓인 자식은 `<instance id>/<child id>` instance다(1.0.0-beta.1) | [Data Scene][scene] |
| 넓은 맵의 구역별 로딩 | `/authoring` `LevelChunkStreamer`, `createRuntimeLevelStreaming` | opt-in manifest/chunk와 load/unload 수명 정책 구성. 무제한 오픈월드 성능을 보장하지 않음 | [Authoring][authoring], [사용자 설명서][user] |
| 픽셀 지형 일부 지우기 | `/labs` `createPixelMaskTerrain`, `createPixelMaskTerrainRuntime` | alpha patch와 collider 갱신 보조 기능. 대규모 파괴 지형은 별도 범위/성능 검증 필요 | [Labs][labs] |
| GPU 시간과 Wasm 확보 용량 | `gpuTiming`, `renderer.gpuTimingStats`, `engine.memoryStats().wasmLinearMemoryBytes` | 타이머를 켜고 지원 여부와 유효한 표본을 확인한다. 확보 용량은 실제 사용량과 다르다 | [Core][core], [Quality][quality] |
| 직접 만든 게임을 프레임 단위로 플레이 검증 | `/quality` `createPlayCheck`; `runtime.stepFrame`, `engine.stepFrame` | 개발 빌드에서만 hook을 열고 Playwright `page.evaluate`로 `hold` → `press` → `step` → 상태 확인. action은 `control`·`virtualButton`에 묶어야 누를 수 있고, 게임 타이머는 `performance.now()` 대신 프레임 시간으로 잰다(1.0.0-beta.1) | [Quality][quality], [레시피][recipe] |
| 오류·성능·replay 확인 | `/quality` `RuntimeProfiler`, `diagnosticReport`, `createGameplayReplayRun`, `compareGameplayReplayRuns` | 실제 metric·시드·입력·snapshot을 기록. report 생성과 플레이 경험 검수 구분 | [Quality][quality] |

오브젝트 배치를 눈으로 확인할 때는 프로젝트에 준비된 `ferrum:studio`와 authoring report를
사용한다. 위치·visual/collider/layer·ObjectDefinition·기존 recipe 참조를 다루는 보조 도구이며,
행동/FSM 본문을 편집하는 전체 visual editor는 아니다. 설치만 요청받았을 때 추가하지 않는다.

평면 탐험 씬은 주인공과 조사 입력을 연결하고 캐릭터 폭을 반영한 XY 격자를 작성한다.
`moveDataSceneActorTo`는 격자 위의 평면 이동에 쓴다. Native 물리가 있는 씬의 저장에는 Native 게임 파일을 쓴다.
JSON 진행 저장 범위와 문서 재적용 뒤 필요한 입력·애니메이션 연결은 [Data Scene][scene]에서 확인한다.

## 4. 최근 기능의 최소 버전

| 기능 | 제공 시작 | 이전 버전에서의 처리 |
| --- | --- | --- |
| native sprite/body 연결, Data Scene camera/view | `0.1.0-beta.2` | 해당 타입·메서드가 없으면 적용 전에 업그레이드 범위를 설명 |
| actor별 animationSet, ground/upright 투영, 태양·도형 그림자 | `0.1.0-beta.3` | 최신 설정을 구버전 spec에 넣지 않음 |
| 임의 키 code, action edge, input context/차단 | `0.1.0-beta.4` | legacy 입력을 새 계약으로 오인하지 않음 |
| sprite alpha 윤곽 지면 그림자 | `0.1.0-beta.5` | ellipse/box 사용 또는 사용자 요청 범위 안에서 업그레이드 |
| Data Scene 조사·수집·격자 길찾기·자동 이동·이동 애니메이션·진행 저장 | `0.1.0-beta.7` | 해당 API/authoring 필드와 Data Scene v3 저장을 쓰기 전에 업그레이드 |
| GPU 시간과 Wasm 확보 용량 | `0.1.0-beta.8` | 타이머 지원과 유효한 표본을 확인 |
| HD-2D 공간 씬과 정적 모델 | `0.1.0-beta.9` | 평면 투영과 공간 카메라 설정을 구분 |
| 통합 Native 물리와 게임 파일 | `0.1.0-beta.10` | 설치 빌드에 맞는 저장본을 사용 |
| 시작 에셋·취소, `display.fit`, 캐릭터 지지면·한도·속도, 비교용 캡처, 잠든 채 시작, `/authoring` 타일 helper | `0.1.0-beta.11` | 옵션·메서드가 없으면 업그레이드 범위를 설명. 타일 helper는 root 경로에서 가져오고, 재우기는 첫 틱 뒤에 요청 |
| root import 삭제와 stable/preview subpath, body가 있는 collider의 기본 막힘, WebGL2 straight alpha, 적용된 개체 갱신·격자 칸 변경, 실행 중 입력 설정, Native 파일 `VERSION` code와 `reconnectDataScene`, 공유 프리팹 파일·자식·`componentOverrides`, 물리 읽기 helper·평면 자세, 씬 `physics.collisionEvents`, `stepFrame`·`createPlayCheck` | `1.0.0-beta.1` | 이전 버전으로 만든 게임은 root import를 subpath로 옮기고, 감지 영역으로 쓰던 body의 collider에 `isTrigger: true`를 적는다. 메서드가 없으면 업그레이드 범위를 설명 |

모든 API의 도입 버전 목록은 아니다. 나머지 기능도 설치된 타입과 같은 버전의 문서를 확인한다.
업그레이드할 때 JS/Wasm을 같은 runtime 패키지로 교체하고, agents 설치기의 `--dry-run`으로 지침 변경을 확인한 뒤 사용자 수정과 비교·병합한다.

SDK를 올리기 전에 저장본과 프로젝트 메타데이터를 백업하고 [이전 안내][migration]를 확인한다.
생성기 tarball을 지정해 먼저 변경 계획을 확인한다. 적용을 결정하면 같은 명령 끝에 `--apply`를 붙인다.

```sh
ferrum_cli_url="https://github.com/silbaram/ferrum2d/releases/download/ferrum-web-v1.0.0-beta.1/ferrum2d-create-game-1.0.0-beta.1.tgz"
npx --yes --allow-remote=root --package="$ferrum_cli_url" ferrum-update-game --project . --to 1.0.0-beta.1
```

## 5. 짧은 설정 예시

아래 코드는 **요청한 게임 기능에 넣을 설정 조각**이다. 실행 가능한 완성 게임이나 설치 시 생성할
템플릿이 아니다. 숫자 texture ID는 실제 로드 결과로 연결해야 한다.

### 캐릭터 그림자 설정

```ts
import { resolveDataSceneComponentsSpec } from "@ferrum2d/ferrum-web/authoring";

const components = resolveDataSceneComponentsSpec({
  visual: {
    kind: "sprite", texture: 1, width: 32, height: 48,
    originX: 0.5, originY: 1, depthSort: "hd2d",
    projection: "upright", shadow: { shape: "alpha", opacity: 0.8 },
  },
  collider: "none", layer: "wall",
});
```

이 예시는 visual만 검증한다. 이동 가능한 캐릭터는 collider/body를 별도로 구성한다.
검증 결과를 scene에 적용하고 태양을 `view.setSun(...)`, lighting을 `view.lighting(...)`으로
연결해야 실제 그림자가 보인다. collider의 `layer: "wall"` 분류와 visual의 숫자 `layer`
렌더 순서는 별개다. 배경은 그림자보다 낮은 render layer에 둔다.

### 조사·달리기 액션 설정

```ts
import { resolveInputActionProfile } from "@ferrum2d/ferrum-web/core";

const actionProfile = resolveInputActionProfile({
  actions: {
    interact: [{ code: "KeyE" }],
    sprint: [{ code: "ShiftLeft" }, { code: "ShiftRight" }],
  },
});
```

기존 `InputManager` 설정에 병합하고 입력 update에서 `actionSnapshot()` 결과를 한 번 공유한다.
`justPressedActions`의 `interact`는 한 번 누른 조사, `actions.sprint`는 유지 중 달리기에 사용한다.
액션 이름만 추가해도 조사/이동 속도 게임 규칙이 생기는 것은 아니다. 엔진이 지원하는 행동
설정/command에 연결한다. runtime이 소유한 입력과 중복된 DOM listener/manager를 만들지 않는다.

### 애니메이션 클립 설정

```ts
import { resolveDataSceneSpriteAnimationSet } from "@ferrum2d/ferrum-web/core";

const animationSet = resolveDataSceneSpriteAnimationSet({
  initialClip: 0,
  clips: [
    { id: 0, fps: 1, frames: [{ u0: 0, v0: 0, u1: 0.25, v1: 1 }] },
    { id: 1, fps: 8, loop: true, frames: [
      { u0: 0.25, v0: 0, u1: 0.5, v1: 1 },
      { u0: 0.5, v0: 0, u1: 0.75, v1: 1 },
    ] },
  ],
});
```

실제 atlas UV로 바꿔 `visual.animationSet` 또는 `engine.configureDataSceneSpriteAnimation`에
전달한다. 이동/방향이 바뀔 때 `engine.updateDataSceneSpriteAnimations` batch를 사용한다.
방향별 이미지가 다르면 해당 clip을 정의하고, 대칭 이미지라면 `flipX`를 사용한다.
이미지 생성이나 이동 상태에 따른 clip 선택 규칙까지 자동으로 만들어주는 API는 아니다.

## 6. 지원하지 않거나 별도 설계가 필요한 것

- 범용 3D 엔진과 스켈레탈 애니메이션. HD-2D 공간 씬의 정적 모델·직교 및 원근 카메라 지원 범위는 [공간 씬][spatial]에서 확인한다.
- multiplayer/netcode, 전체 게임 루프 Worker 이전, Wasm threads. `PhysicsReplayWorkerClient`는
  별도 replay 도구이며 전체 게임 Worker 지원을 뜻하지 않는다.
- 완성된 범용 RPG·인벤토리·제작·퀘스트 게임. 제공 primitive/content를 조합해 게임 규칙과 UI를
  설계해야 한다. 목록에 없는 기능은 바로 미지원으로 단정하지 말고 타입/reference를 검색한다.

필요한 동작을 공개 API로 표현할 수 없다면 요구사항, 설치 버전, 확인한 API, 부족한 동작,
소비자 측에서 가능한 범위를 기록한다. 존재하지 않는 옵션/함수를 만들어 쓰거나 설치된 엔진을
패치하지 않는다. 게임 소유 설정·UI·저빈도 조합과 엔진 소유 시뮬레이션의 경계를 유지한다.

## 7. 검증과 완료 보고

- **초기 설정:** 프로젝트에 정의된 `ferrum:setup-check` 등 설치 확인만 실행한다.
- **게임 변경:** `package.json.scripts`를 확인해 실제 존재하는 `ferrum:check` 또는
  `ferrum:validate`/`ferrum:smoke`/`build`를 선택한다. 데이터·행동은 authoring/replay report도 확인한다.
- **화면·입력:** 브라우저에서 조작, resize/zoom, 캐릭터·배경 가림, HUD 입력 차단, 에셋 실패를 확인한다.
- **플레이:** 템플릿 replay가 없는 게임은 `/quality`의 `createPlayCheck`로 정한 입력을 프레임 단위로 넣고
  게임 상태(점수·스테이지·위치)를 확인한다. 키를 실시간으로 누르는 봇보다 결과가 일정하다.
- **보고:** 설치 버전, 선택한 기능/API, 변경한 게임 파일, 실행 명령/결과, 미검수 항목을 남긴다.

엔진 저장소 전용 `pnpm smoke:*`, Rust 빌드나 엔진 소스를 일반 게임 프로젝트에 요구하지 않는다.
상세 개발 절차는 `.agents/harness/ferrum-game-development.md`, 화면 검수는
`.agents/harness/ferrum-game-presentation.md`, replay는 `.agents/harness/ferrum-runtime-replay.md`를 따른다.

[core]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/public-api/core.md
[authoring]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/public-api/authoring.md
[starters]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/public-api/starter-scenes.md
[labs]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/public-api/labs.md
[quality]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/public-api/quality.md
[scene]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/data-scene-authoring.md
[native]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/data-scene-native-runtime.md
[presentation]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/data-scene-presentation.md
[input]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/input-actions.md
[physics]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/physics-spec.md
[runtime]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/runtime-extensibility.md
[user]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/user-guide.md
[spatial]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/data-scene-spatial.md
[coords]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/coordinate-system.md
[files]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/public-api/native-game-files.md
[startup]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/packages/ferrum-web/src/createFerrumRuntime.ts
[migration]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/public-api/migration-guide.md
[recipe]: https://github.com/silbaram/ferrum2d/blob/ferrum-web-v1.0.0-beta.1/docs/engine/first-game-recipe.md
