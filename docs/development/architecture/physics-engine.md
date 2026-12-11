# 2D 물리엔진 기능 맵

이 문서는 Ferrum2D의 현재 physics 기능 범위를 코드 기준으로 요약한다. 세부 구현의 기준은 Rust core와 Web public API 코드이며, milestone 번호별 과거 계획은 기준 문서로 유지하지 않는다.

기본 물리 실행은 Rapier3D 기반의 [통합 물리 백엔드](#통합-물리-백엔드)다. 아래 "현재 지원 범위"부터의 표와 목록은
기존 2D 물리 계층(`World`, `PhysicsSystem`)이 제공하는 기능이다. 통합 백엔드는 이 2D component를 planar world로 가져와 실행한다.

## 기준 소스

| 영역 | 코드 기준 |
| --- | --- |
| Component/body/collider/joint model | `crates/ferrum-core/src/components.rs` |
| World storage/API | `crates/ferrum-core/src/world.rs` |
| Collision/query/manifold | `crates/ferrum-core/src/collision.rs` |
| Movement/rigid body solver/platformer | `crates/ferrum-core/src/physics.rs` |
| Tilemap obstacle/slope/one-way | `crates/ferrum-core/src/tilemap.rs` |
| Wasm bridge methods | `crates/ferrum-core/src/engine.rs` |
| Web physics API | `packages/ferrum-web/src/createEngine.ts` |
| Physics Spec resolver | `packages/ferrum-web/src/physicsSpec.ts` |
| Physics authoring/apply helper | `packages/ferrum-web/src/physicsAuthoring.ts` |
| Physics snapshot/replay helper | `packages/ferrum-web/src/physicsSnapshot.ts` |
| Physics replay Worker client | `packages/ferrum-web/src/physicsReplayWorker.ts`, `packages/ferrum-web/src/physicsReplayWorkerEntry.ts` |
| Physics editor/AI authoring schema | `packages/ferrum-web/src/physicsAuthoringSchema.ts`, `schemas/physics-authoring.schema.json` |
| Tilemap boundary extraction | `packages/ferrum-web/src/tilemapPhysics.ts` |
| Pixel mask terrain helper/runtime | `packages/ferrum-web/src/pixelMaskTerrain.ts`, `packages/ferrum-web/src/pixelMaskTerrainRuntime.ts` |
| Query decoders | `packages/ferrum-web/src/physicsQueryDecoder.ts`, `wasmBridge.ts` |
| Browser sandbox | `examples/physics-sandbox` |

## 설계 원칙

- Rust core가 simulation state, collision query, solver state를 소유한다.
- TypeScript는 낮은 빈도의 authoring/control/query wrapper와 buffer decoding만 담당한다.
- 프레임 hot path에서 entity별 JS/Wasm callback을 만들지 않는다.
- Web API 결과는 bulk buffer를 읽어 필요한 경우에만 object 배열로 decode한다.
- 내장 Shooter/Breakout/Platformer는 각 씬의 이동 단계를 유지하며 planar native world에서 실행한다. 기존 2D generic rigid body solver를 scene loop에 자동 연결하지 않는다.

## 통합 물리 백엔드

Rust `physics3d` 모듈은 Rapier3D 0.36.1로 하나의 물리 world를 실행한다. 모드는 평면 2D인 `PlanarXy`와
공간 3D인 `Spatial`(Y-up) 두 가지다. 옵션 없이 만든 Engine, 내장 씬 전환, Physics Spec의 `rigid`·`arcade`는
이 백엔드의 planar world를 사용한다. 기존 2D 물리는 `physicsBackend: "legacy"`를 명시한 Engine과
legacy JSON snapshot helper가 사용한다. `physics`를 생략한 HD-2D heightSpan/AABB actor 문서도 장면 단위로
legacy 경로를 쓴다([통합 캐릭터 이동](../../engine/data-scene-spatial.md#통합-3d-물리의-캐릭터-이동)).

이 절은 코드가 지키는 설계·안전 규칙을 정리한다. 공개 API의 사용법과 한도는
[Core API의 Physics Runtime](../../engine/public-api/core.md#physics-runtime), 저장 파일은
[Native 게임 파일](../../engine/public-api/native-game-files.md), Engine 단계별 연결은
[아키텍처의 Data Scene과 게임 실행](architecture.md#data-scene과-게임-실행)을 따른다.

### 소스 위치

| 영역 | 코드 기준 |
| --- | --- |
| Native world·충돌체·조회·이벤트 | `crates/ferrum-core/src/physics3d/` (`world.rs`, `colliders.rs`, `queries.rs`, `events.rs`) |
| 틱 실행 순서 | `crates/ferrum-core/src/physics3d/tick_pipeline.rs` |
| 캐릭터 KCC | `crates/ferrum-core/src/physics3d/character/kcc.rs` |
| 지정 경로·발판 막힘 | `crates/ferrum-core/src/physics3d/kinematic_paths.rs`, `kinematic_paths/obstruction.rs` |
| 접촉 조회 규칙 | `crates/ferrum-core/src/physics3d/query_policy.rs` (쌍 정책·한쪽 통과 자체는 `contact_policy.rs`, `one_way.rs`) |
| 관절·비율 관절 | `crates/ferrum-core/src/physics3d/joints.rs`, `ratio_joints.rs` |
| Native 물리 checkpoint | `crates/ferrum-core/src/physics3d/snapshot.rs` |
| Engine 연결 | `crates/ferrum-core/src/engine/unified_physics/` |
| Engine checkpoint·저장 파일 | `crates/ferrum-core/src/checkpoint_codec.rs`, `checkpoint_decode.rs`, `engine/file_envelope.rs` |
| Web API | `packages/ferrum-web/src/unifiedPhysics*.ts` |
| Vendor 소스 | `crates/ferrum-core/vendor/{rapier3d,parry3d,libm}` |

틱 하나는 `tick_pipeline.rs`의 한 함수가 순서대로 실행한다. 승인 검사 → 틱 시작 → 구간마다
"발판 막힘 판정 → 캐릭터 이동 → Rapier 실행 → 캐릭터 접지" → 마무리다. 경로가 없는 틱은 구간이 하나이고,
캐릭터도 없으면 Rapier만 실행한다. 캐릭터 KCC는 한 구간의 캐릭터 이동만 맡고 지정 경로를 알지 못한다.

캐릭터·발판·관절의 접촉 조회는 `query_policy.rs`의 이름 붙은 규칙을 조합한다. `solid_target`(켜짐·센서 아님·충돌 그룹),
`allows`(쌍 정책·한쪽 통과), `body_enabled`(부모 body 켜짐, 고정 body만 옵션), `query_filter`(Rapier 조회 필터)다.
조회마다 필요한 규칙이 다르므로 하나로 합치지 않고, 각 조회가 쓰는 조합을 그대로 고른다.

### 책임 분담

- Rust가 world, clock, solver, 캐릭터 controller, 지정 경로, 투사체, 관절, 충돌 이벤트를 소유한다.
- TypeScript는 설정과 명령을 batch로 보내고 결과 buffer를 읽는다. 물리 적분기나 시뮬레이션 상태를 갖지 않는다.
- 프레임마다 entity별 Wasm 호출을 하지 않는다. 명령과 조회는 `Uint32Array`·`Float32Array` batch 한 번으로 보낸다.
- Rapier의 handle과 오류 타입은 밖으로 내보내지 않는다. 공개 호출은 entity handle과
  `PhysicsError`·`UnifiedPhysicsError`를 사용한다.
- 한 entity를 두 solver가 함께 움직이지 않는다. Native에 연결한 entity는 기존 2D 적분을 건너뛴다.
  Native가 소유한 body에 기존 rigid component가 함께 있으면 `BodyOwnershipConflict`로 거절한다.
- Native 요청이 실패하면 오류로 알린다. 기존 2D 물리로 조용히 바꾸지 않는다.
  지원하지 않는 입력도 무시하지 않고 진단과 함께 거절한다.
- Engine의 native 오류 진단은 `take_unified_physics_error`가 읽을 때까지 남는다.

### Engine 연결 범위

- 기존 2D component의 body·fixture·관절·surface velocity·층 정보는 planar adapter로 가져온다.
  기존 질량·관성·힘·충격과 실행 중 component 변경도 반영한다.
- 기존 ray·segment·point·영역·nearest·shape cast 조회와 접촉·manifold 조회는 native geometry를 쓴다.
- 충돌 lifecycle, Data Scene의 pickup·전투·상호작용, 생성 투사체, 대시, 전투 이동과 경로 탐색은 native 상태를 쓴다.
- 주 tile·SpatialScene 지형과 authored 이동 발판도 같은 world에 등록한다.
- Solver 충격량, CCD 관측, native 통계, debug geometry는 기존 이벤트·효과·overlay에 연결한다.
- 단계별 연결과 실행 순서는 [아키텍처의 Data Scene과 게임 실행](architecture.md#data-scene과-게임-실행)을 따른다.

### 평면 모드와 공간 모드

- `PlanarXy`도 3D solver로 푼다. Z 이동과 X·Y축 회전을 잠근다. 생성, 속도 설정, kinematic target,
  설정 변경마다 이 규칙을 검사하며 어기면 `OutOfPlane`으로 거절한다.
- `Spatial`은 Y-up이다. 물리 좌표는 화면 투영과 따로 둔다. 기존 월드에는 `(x, y, elevation) = (X, -Z, Y)`로 표시한다.
- 밀도는 두 모드 모두 3D 부피 밀도다. 기존 2D fixture는 밀도 0으로 넣고 작성한 질량·관성을 그대로 쓴다.
  그래서 Z 두께가 질량을 바꾸지 않는다.
- 기존 2D box·OBB·convex fixture는 Z 반두께를 `hypot(x, y) + 1`로 준다. 깊이 겹쳐도 Z축 접촉이 생기지 않게 하기 위해서다.
  Planar box·hull의 Z 크기만 30,000까지 허용하고, 다른 크기는 10,000까지다. Edge는 반지름 0.0001의 capsule로 바꾼다.
  Fixture의 offset과 각도는 body 기준이므로 AABB도 body와 함께 돈다.
- 기존 2D 볼록 다각형은 모든 꼭짓점에서 같은 방향으로 꺾이고, 모든 꼭짓점이 각 변의 안쪽에 있어야 한다.
  조회와 planar fixture에 같은 검사를 쓴다. Native `convexHull`은 순서 없는 점 집합으로 받는다.
- 층 필터는 같은 floor이면서 닫힌 높이 구간이 겹칠 때만 충돌을 허용한다. Span이 없는 쪽은 계속 충돌한다.
  접촉, CCD, 센서, 캐릭터 cast에 같은 규칙을 쓴다. `Spatial`은 논리 높이 구간 대신 실제 3D 형상을 쓴다.

### 재질과 접촉

- 마찰은 두 값의 기하평균, 반발은 큰 값을 쓴다. Rapier에는 `sqrt(friction)`과 Multiply 규칙으로 넣는다.
- Surface velocity는 world 기준이며 접선 성분만 쓴다.
- `contactCorrection`의 각 값은 0..1,000,000의 유한수다. 두 collider의 값은 항목마다 작은 값을 쓰고,
  `splitImpulse`는 한쪽이라도 켜면 켠다. 지정하지 않으면 native 접촉 softness를 쓴다.
- 고정 접촉의 natural frequency는 240이다.
- 반발 임계값은 회전을 포함한 접근 속도에 적용한다. 접근 속도가 임계값보다 클 때만 튄다.

### 틱 승인

- 한 틱에 필요한 검사를 모두 먼저 한다. 시간 범위, 지정 경로·대시 수, 관절, 용량 검사가 끝나기 전에는
  입력, 예약 힘·충격, 이벤트를 소비하지 않는다.
- 제품 틱은 시작 전에만 거절한다. 시작한 틱은 끝까지 진행한다. `UnresolvedMotion`은 기존 오류 번호를 지키는
  예약 값이며 제품 경로에서 나오지 않는다.
- 값이 올바른 요청을 이번 틱에 받아들일 수 없으면 그 요청만 실패하고 틱은 진행한다. 경로 자리가 없는 대시,
  sweep 끝이 좌표 범위(±1,000,000)를 벗어나는 평면 자동 이동자가 여기에 해당한다. 거절한 틱은 대시 대기열과
  이동 의도(속도)를 그대로 두므로, 틱 전체를 거절하면 다음 프레임도 같은 이유로 거절되어 게임이 멈추기 때문이다.
  실패한 자동 이동자는 그 틱 동안 시작 위치에 머물고, 첫 오류는 틱이 진행된 뒤 진단으로 남는다.
- 컴포넌트 값 자체가 잘못되면(범위를 넘은 힘·충격·속도·질량 등) 틱 전체를 거절하고 오류를 남긴다.
  게임이 값을 고치기 전까지 같은 오류로 거절된다.
- 틱이 끝난 뒤의 오류(entity 쓰기, 이동 복원, 발판 기록)는 저장된 진단으로만 남긴다. 프레임 루프는 이 오류로
  틱을 다시 실행하거나 되돌리지 않고, 나머지 출력 동기화도 계속한다.
- 거절한 틱은 world를 바꾸지 않는다. 직전 완료 틱의 진단과 관측을 다시 읽을 수 있다.
- Batch 명령은 모든 행을 검사한 뒤 적용한다. 한 행이라도 틀리면 아무것도 바꾸지 않는다.
- 조회는 시간을 진행하지 않는다. 조회 준비는 collider 자세와 BVH 경계만 갱신한다.
  힘·충격·sleep·관절·clock·이벤트는 건드리지 않고, 물리 step이 쓸 변경 기록도 소비하지 않는다.
- 가변 시간 구간, 수동 step, 0초 frame의 규칙은 [Core 시간 실행](../../engine/public-api/core.md#고정가변-시간-실행)을 따른다.

### 허용 오차와 CCD

2026-11-27 결정에 따라 매 틱 운동 증명을 하지 않고 다른 엔진과 같은 허용 오차 방식을 쓴다.

- 작은 겹침은 Rapier 접촉 허용 오차로 흡수한다. 빠른 물체만 CCD로 막는다.
- World의 `continuous`가 켜지면 빠른 동적 물체가 고정 collider를 검사한다. Body의 `ccd: true`는 kinematic과
  CCD를 켜지 않은 동적 물체도 검사한다. `continuous: false`는 CCD를 끄고 틱 단위 접촉만 처리한다.
- CCD는 통과를 막지만 부딪힌 직후 잠시 겹칠 수 있다. 이후 접촉 풀이가 몇 틱에 걸쳐 떼어 낸다.
- CCD 진단은 실제 pair cast 수와 위치 제한(clamp) 수를 센다. 위치 제한은 충격량이 아니다.
- 기존 2D solver의 row·warm start·block solve 지표는 native에서 재지 않고 0으로 둔다. 0은 "작업 없음"이 아니다.
- 품질은 장면 테스트로 확인한다. 테스트는 위치·접지·겹침·속도·시간을 직접 비교한다. 유한값이나 개수만 보지 않는다.

### 캐릭터

- 속도 전용 batch는 대기 점프를 보존하고, 한도 변경 batch는 기존 controller의 설정 필드만 바꾼다. 두 명령 모두 모든 행을 먼저 검사한다. 공간 지지면 조회는 원래 캡슐의 지지점과 접지 collider → 공간 지형 ID → 층을 읽는다. 세 기능은 별도 v1 capability이며 기존 입력·상태 배열과 저장 형식을 유지한다.

- 캐릭터는 Rapier KCC로 움직인다. Body는 position-kinematic이고 solid capsule 하나를 가진다. 센서는 더 붙일 수 있다.
  Capsule 장축은 `up`과 나란해야 한다.
- Controller가 있는 동안 속도·kinematic target을 직접 바꾸면 `CharacterControlled`로 거절한다.
  소유 collider나 운동 방식을 바꾸려면 controller를 먼저 해제한다.
- 걷는 경사 판정은 모든 지면 검사(지면 탐지, KCC 보조 탐지, 좁은 지면 인증, 평지 보정)가 같은 함수
  (`walkable_slope`)를 쓴다. 법선의 `up` 성분이 `cos(maxSlopeAngle) - 1e-5` 이상이면 걷는다.
- 입력 속도는 `up`에 수직이어야 한다. 점프는 접지 상태에서 다음 틱에 한 번만 쓴다. 중력은 `gravity·up`과
  body gravity scale로 정한다. 공중, 점프, 상승 중이거나 움직이는 지지체 위에서는 바닥 붙이기(snap)를 끈다.
- 캐릭터끼리는 서로 막고 표면을 따라 미끄러진다. 운동량은 주고받지 않는다. 두 이동 범위가 겹치면 상대 이동으로
  검사하므로 상대의 이전 위치를 벽으로 보지 않는다.
- 군중 분리(`character/kcc/crowd.rs`)는 이동 범위가 겹친 캐릭터를 한 묶음으로 보고, 묶음 전체에 가장 이른 정지
  시점을 적용한 뒤 끝 위치의 겹침을 최대 4번 밀어낸다. 겹칠 수 있는 쌍은 한 축 정렬(sort-and-sweep)로 고르고,
  모든 쌍을 도는 것과 같은 (i, j) 순서로 처리해 결과가 비트 단위로 같다. 버퍼는 world의 작업 공간을 재사용한다.
- `pushMass` 0은 지정 이동이다. 양수는 동적 물체를 밀 때의 가상 질량이며, 반작용과 외력도 이 질량으로 적분한다.
  들어오는 동적 물체에는 kinematic처럼 작동한다. 피격 넉백은 게임이 충돌 이벤트를 읽고 충격으로 적용한다.
- 지지체 운반은 지지체의 현재 자세에서 다음 자세까지의 이동으로 계산하며 동적 지지체도 포함한다.
  지지체를 지우거나 순간이동·변경하면 접지 기록을 지운다.
- 외부 kinematic이 캡슐을 벽에 끼우면 그 kinematic을 멈춘다. 다음 자세를 현재 자세로 두고 속도를 0으로 한다.
  명령을 소비한 것이므로 새 target이나 속도를 줘야 다시 움직인다. 이 정지는 반복 한도에 따른 보수적 판정이다.
- 28-word v1 상태의 폐기된 값(`couplingVisits` 등)은 자리를 유지하고 0을 쓴다.

### 지정 경로와 대시

- 한 틱에 지정 경로와 캐릭터가 아닌 대시를 합쳐 16개까지 실행한다(`MAX_TICK_PATHS`). 이동 발판이 먼저 자리를 잡고,
  대시는 대기열 순서대로 남은 자리를 쓴다. 자리가 없는 대시는 `CapacityExceeded`로 그 대시만 실패한다.
  캐릭터 대시는 controller 이동에 더해지므로 자리를 쓰지 않는다. 요청 시점에도 같은 한도로 미리 거절한다.
- 경로는 position-kinematic body만 쓴다. 캐릭터 body와 같은 body의 중복은 거절한다.
  매듭은 1~4개이고 시간은 증가하며 마지막 시간은 정확히 1이다. 회전이 잠긴 body의 회전은 바꿀 수 없다.
- 매듭 시간에서 틱을 나눠 구간마다 Rapier를 실행한다. 각 구간의 길이 검사도 틱 시작 전에 끝낸다.
  검사와 실행은 같은 구간 계산(`tick_slice_cuts`)을 쓰므로 검사한 구간이 그대로 실행된다.
- 캐릭터 밀림이 막히면 그 발판은 막힌 구간의 시작 자세에서 멈춘다. 앞 구간의 결과는 유지한다.
  다음 틱에 그 매듭부터 이어 간다. 멈춘 수는 `kinematicPathStops`에 센다.

### 관절

- 관절은 서로 다른 살아 있는 body 둘을 잇고, 적어도 하나는 dynamic이다. 끝점은 바꿀 수 없으므로 지우고 다시 만든다.
  수정하면 warm start 충격량을 비운다.
- 관절이 있는 world는 substep 수만큼 단일 substep 실행을 반복한다. Rapier는 마지막 substep의 충격량만 알려 주므로,
  앞 substep의 충격으로도 관절이 바로 끊어지게 하기 위해서다. 하중은 시간 간격에 따른 추정값이다.
- 탄성 frame 관절이 있으면 PGS와 안정화 반복을 최소 4회로 올린다.
- 상류 거리 제한에는 최솟값이 없으므로 거리 관절은 반지름 방향 행을 substep마다 다시 만든다. 길이 0은 spherical로 바꾼다.
  Rope는 최대 길이만 제한한다.
- Gear·pulley 같은 비율 관절은 같은 Rapier body와 substep 위에서 푼다. 별도 world나 기존 2D solver를 실행하지 않는다.
  위치 보정이 선형 허용 오차를 넘는 겹침을 만들면 그 보정만 건너뛰고 건너뛴 수를 센다. 조회 오류가 나도 보정을 미룬다.
- 정규화 탄성의 k·d는 0..1의 유한수다. Spring이 아닌 관절은 k=1이면 rigid, k<1이면 K=3600k, D=60d다.
  Frequency 없는 Spring은 K=3600k, D=60·k·d(k=0이면 60d)다. Frequency가 있으면 frequency와 감쇠비를 그대로 쓴다.
  60 Hz 기준 환산이므로 기존 2D solver와 궤적이 같지는 않다.
- `joint_reactions.rs`는 Rapier 0.36.1의 내부 행 순서에 의존한다. Rapier를 올리면 다시 확인한다.

### 투사체

- 생성 투사체는 중력 0, sleep 없는 velocity-kinematic 센서 상자다. 등록에 실패하면 entity·cooldown·body를 남기지 않는다.
- 완료한 틱에서 대상의 시작·끝 자세를 보간해 조회한다. 한 틱 안에 방향을 바꿔 돌아온 대상은 놓칠 수 있다.
- 첫 hit에서 접촉 위치로 옮기고 속도를 0으로 한다. 같은 시점이면 지형이 entity보다 먼저다.
  Hit는 gameplay 단계까지 보관하며 수동 step이나 조회가 소비하지 않는다.
- 보간 기록이 작업 예산을 넘거나 준비에 실패하면 그 틱의 보간 조회는 오류를 낸다. 조용히 놓치지 않으며 다음 틱에 다시 준비한다.

### 지형

- 주 tile과 SpatialScene의 정적 형상은 fixed native body로 등록한다. 고정 chunk 하나가 8×8 collider를 묶고,
  collider마다 셀 identity를 유지한다. 한 셀을 바꿔도 이웃 셀의 collider identity는 그대로다.
- 용량과 형상을 검사한 뒤에 이전 지형을 교체한다. 실패해도 기존 solver로 돌아가지 않는다.
- 높이 구간이 없는 Spatial tile은 높이 0부터 tile 높이까지의 벽이다. One-way는 collider 기준 평면을 쓴다.
  검사용 ray와 투사체 센서는 양면을 본다.
- Mesh는 `FIX_INTERNAL_EDGES_TWO_SIDED`, heightfield는 `FIX_INTERNAL_EDGES`로 내부 모서리 접촉을 막는다.

### 조회와 이벤트

- Ray 결과는 거리, 다음 collider identity 순이다. Overlap은 collider identity, nearest는 거리와 identity 순이다.
  Engine은 entity, collider 순으로 동률을 정한다.
- 이동량 0의 sweep은 시작 위치의 접촉을 fraction 0으로 돌려준다.
- 공간 world의 XY 전용 조회는 추정하지 않고 `SpatialQueryRequires3d`로 거절한다.
- 접촉·센서 이벤트는 step에서만 만든다. 읽기와 조회는 시간을 진행하지 않는다.
  명시 삭제와 clear는 이전 generation을 담은 종료 이벤트를 바로 넣는다.
- Collider 쌍은 참조 수를 세어 entity 쌍으로 합친다. Solid와 sensor 채널은 따로 센다. 고정-고정 solid는 이벤트를 만들지 않는다.
- 큐가 넘치면 버린 수를 알리고 전체 active pair snapshot으로 복구한다. 그 사이에 짧게 끝난 접촉은 복구되지 않는다.

### Wasm buffer와 view 수명

| Buffer | 행 크기 |
| --- | --- |
| Body 상태 | 16 words (64 B) |
| 속도 입력 / 캐릭터 입력 | 6 f32 / 4 f32 |
| 캐릭터 상태 | 28 words (112 B) |
| 접촉 manifold / 접촉점 | 27 / 7 words |
| 충격량 / CCD 관측 | 32 / 28 words |
| 진단 | 71 words |
| Native 통계 | 32 words |
| Collider 이벤트 | 22 words (88 B) |
| 관절 상태·이벤트 | 14 words |

- Handle batch는 최대 65,536개다. Entity id와 generation은 u32 그대로 보내며 float로 바꾸지 않는다. Pose와 속도는 f32다.
- 반환 view는 같은 종류의 다음 조회, Wasm memory 확장, engine 해제 전까지만 유효하다. 오래 쓰려면 복사한다.
- 입력 배열이 Wasm memory 안에 있으면 호출 전에 복사한다. Native 할당이 memory를 키울 수 있기 때문이다.
  반환 뒤에는 memory buffer를 다시 얻어 view를 만든다.
- 같은 handle이 반복되면 pose·target은 마지막 값, force·impulse는 합산한다.
- v1 layout에서 폐기한 값은 자리를 지키고 0을 쓴다. 새 동작은 별도 capability 버전으로 확인하며,
  구형 코어에서 다른 동작으로 조용히 실행하지 않는다.
- 기존 2D ABI(24-byte collision event, 40-byte 충격 행 등)는 바꾸지 않는다.

### 저장 형식과 버전

| 층 | Magic | 버전 | 머리 | 인코딩 상한 |
| --- | --- | ---: | --- | --- |
| Native 물리 checkpoint | `F2DPHYS\0` | 8 | 32 B | 64 MiB |
| Engine 실행 checkpoint | `F2DENGN\0` | 2 | 32 B | 64 MiB |
| Native 게임 파일 | `F2DFILE\0` | 1 | 64 B와 구역 7개 × 32 B | 기본 64 MiB, 최대 256 MiB |

- 게임 파일의 구역 순서는 Engine, Variables, Authoring, ResourceManifest, ResourceData, DialogueQuest, HostBindings다.
  빈 구역도 개수와 schema를 담아야 하며 길이 0인 구역은 거절한다.
- 같은 빌드에서 만든 저장만 연다. 빌드 지문은 core와 vendor 소스, Cargo 파일, `FERRUM-PATCHES.md`·`UPSTREAM.json`,
  target triple·pointer 폭·endian을 포함하고 테스트 전용 파일은 뺀다. 버전 간 이전은 하지 않는다.
- 저장하는 필드를 바꾸면 버전을 올린다. 다른 버전은 거절한다.
- 복원은 후보를 모두 검사한 뒤 한 번에 교체한다. 실패하면 실행 중인 world와 게임을 바꾸지 않는다.
- 형식·지문·길이·CRC 검사는 무결성 확인이며 인증이 아니다. 인코딩 상한도 복원 메모리 상한이 아니다.
- Decode는 입력 64 MiB, 할당 작업 1 GiB, 값 64M개, 깊이 96, collection 64M개, 크기 0 원소 4,096개의 공용 예산을 쓴다.
  예산을 넘으면 후보를 버린다. 실제 할당 실패는 별도 `Allocation` 오류로 구분한다.
- 직접 `Deserialize`를 구현하지 않고 private remote schema를 거친다. 경로 작업 buffer, 캐릭터 순서, 관절 kinematic,
  비율 관절 tick, 예약 tick 입력 같은 일시 작업 공간은 저장하지 않고 다음 step 전에 다시 만든다.
- 복원은 저장된 collider 형상과 local pose에 공개 생성 범위를 다시 적용한다. 저장된 solver hint도 contact graph와 대조한다.
- Native 시계의 공칭 step은 world와 일치한다(0.0001~0.1초). 공간 또는 가변 틱은 프레임 0.0001~102.4초, 최대 구간 수 1~1,024를 적용한다. 다음 씬에 가변 틱을 쓰도록 저장했으면 현재 평면 씬이 고정 틱이어도 같은 한도를 적용한다. 다음 씬의 기본 정책이 없거나 고정 틱이면 평면 고정 틱은 설치할 때 물려받은 유한한 양수 프레임 길이와 1 이상의 구간 수도 복원한다. 이 값은 decode 예산이나 엔티티·관절 슬롯 수를 정하지 않는다.
- 저장된 CCD 두께는 10,000 이하의 양수 또는 초기 표식 `f32::MAX`이며, 붙인 뒤 형상을 바꾸지 않은 sweep 대상 collider 각각의 두께 이하다. 제거 뒤에는 더 작은 값이 남을 수 있다. 형상 교체는 캐시를 다시 계산하지 않으며 메시만 붙였으면 초깃값 `f32::MAX`도 유효하다.
- Collider마다 형상 revision(u64)을 저장한다. 같은 값으로 바꿔도 올라가며, 넘치면 변경 전에 `CapacityExceeded`로 거절한다.
- Multibody와 soft-body 저장소는 빈 상태만 허용한다.
- 같은 Engine의 메모리 롤백은 [`RuntimeCheckpoint`](../../engine/public-api/core.md#같은-engine의-메모리-롤백),
  파일은 [Native 게임 파일 세션](../../engine/public-api/native-game-files.md)이 맡는다.
  `physics` 문서의 JSON 진행 저장은 거부한다. 기존 JSON helper는 legacy world 전용이다.

### 결정성

- Rapier는 `enhanced-determinism`과 `serde-serialize`로 빌드한다. `parallel`, `simd`, thread pool은 쓰지 않는다.
- 같은 빌드와 같은 입력은 같은 결과를 낸다. 다른 빌드나 target 사이의 비트 일치는 보장하지 않는다.
  결정성은 실제 결과를 비교한 범위에서만 주장한다.
- 평면 마찰 수정은 상류와 비트 단위로 같지 않다. 같은 빌드 안의 결정성은 유지한다.
- libm의 wasm32 제곱근 수정은 결과 비트를 바꾸지 않는다.
- 배포 Wasm은 호출 지점이 하나인 큰 함수를 합치지 않는다(`--one-caller-inline-max-function-size=50`).
  첫 업데이트의 지연을 줄이는 설정이며 계산 결과는 같다.

### Vendor 수정 정책

- `crates/ferrum-core/vendor/`에 Rapier3D 0.36.1, Parry3D 0.31.1, libm 0.2.16을 둔다. Rapier는 버전과 path를 함께 지정하고,
  Parry는 vendor Rapier의 path 의존성으로, libm은 `[patch.crates-io]`로 연결한다.
- `UPSTREAM.json`은 원본 archive SHA-256, 파일별 hash, 라이선스 출처를 기록한다.
  `FERRUM-PATCHES.md`는 수정마다 파일과 이유를 기록한다.
- 수정한 파일은 첫 줄에 Ferrum2D 수정 고지를 둔다. 추가한 파일은 Ferrum2D 원본이다.
- 배포물에는 `FERRUM-PATCHES.md`와 원본 라이선스 고지(Rapier·Parry Apache-2.0, libm MIT)를 포함한다.
- 상류를 올릴 때는 `UPSTREAM.json` 대비 diff를 확인한다. 평면·공간 마찰, 컨베이어, 축 잠금 회귀와 vendor의
  `tangent_mass_tests`를 실행하고, `pnpm test:physics3d-storage`, `pnpm test:physics3d-portability`,
  `pnpm test:physics3d-queries`를 통과해야 한다. `joint_reactions.rs`의 행 순서 의존도 다시 확인한다.
- 저장 복원 때 BVH, height grid, sparse map, arena, mesh·convex·compound의 내부 구조는 vendor 코드의 `Deserialize` 경계에서
  검사한다. 세부는 각 vendor의 `FERRUM-PATCHES.md`를 따른다.
- `tests/snapshot_portability.rs`의 기준값은 x86_64와 wasm32-wasip1에서 같은 bytes여야 한다. 상류 기준을 지우거나
  불일치를 허용하지 않는다. 저장 layout을 바꾸면 wasm32-wasip1에서도 다시 확인한다. 이 검사는 backend layout의
  target 간 일치이며 공개 파일 호환성을 보장하지 않는다.

### 지원 수준과 한계

- 공개 API는 [Core API](../../engine/public-api/core.md#통합-3d-물리-연결-개발-중인-명시적-선택-경로)에 적힌 범위만 지원한다.
- 내장 Shooter·Breakout·Platformer는 planar만 지원한다. 공간 내장 씬은 거절한다.
- Physics Spec 문서는 planar world를 작성한다. 공간 world는 Scene Authoring의 root `physics`로 작성한다.
- 임의 bytes importer는 없다. 외부 파일은 Native 게임 파일 세션만 연다.
- 버전 간 저장 이전, 옛 고정 시간 arcade JSON의 자동 변환, 기존 AABB·heightSpan actor 데이터의 자동 변환은 하지 않는다.
- 실제 allocator·RSS 메모리 상한은 없다. 인코딩 상한과 decode 예산만 둔다.
- 밀집 장면 성능과 실게임·실기기 수용은 [통합 물리 수용 검증](../../planning/feature-candidates.md#통합-물리-수용-검증)에서 관리한다.

## 현재 지원 범위

| 영역 | 지원 내용 |
| --- | --- |
| Transform/velocity | `Transform2D`, `Velocity`, `Rotation2D`, `AngularVelocity` |
| Collider | AABB, circle, capsule, oriented box, convex polygon, edge, chain |
| Collider 옵션 | local offset, enable/disable, material override, collision filter |
| Collision filter | layer pair, category/mask bitset, optional HD-2D floor/height span filter |
| Broadphase | AABB proxy 기반 sweep-and-prune |
| Narrowphase | overlap, contact normal/penetration, 대표 contact point, 일부 2점 manifold |
| CCD/query | swept AABB, raycast/segment-cast, point/AABB/circle/oriented-box/capsule/convex-polygon query, edge raycast/segment-cast, shape cast |
| Kinematic movement | move-and-slide, tilemap obstacle, one-way platform, moving platform linear carry, opt-in moving platform rotation carry, HD-2D step/ramp/ledge/bridge-under movement |
| Platformer support | ground probe, controller config/state, coyote time, jump buffering, step offset, slope snap |
| Rigid body | static/kinematic/dynamic, finite-reciprocal mass/inertia gate, force/impulse/torque, gravity scale, damping, sleep/wake |
| Solver | substep, contact impulse, friction/restitution, Baumgarte tuning, split impulse, island metrics/scheduling |
| Joints | distance, rope, spring, pulley, revolute, prismatic, weld, gear. Distance/Rope/Spring은 optional local anchor와 회전 관성 effective mass를 지원하고, Spring partial stiffness는 soft denominator로 velocity solve에 적용한다. Pulley는 기본 equality constraint와 opt-in slack inequality를 지원한다. Revolute limit은 기본 normalized 상대각과 opt-in continuous multi-turn 상대각을 지원한다. Weld는 off-center anchor position correction을 relative angle correction과 coupled solve로 처리 |
| Tilemap physics | merged AABB obstacle cache, dirty chunk 기반 runtime cell/rect refresh, one-way tile, slope definition, tile floor/elevation/height span metadata, HD-2D tile kind/ramp/blocking metadata, collision layer -> chain boundary extraction |
| Pixel mask terrain | alpha mask edit, dirty patch extraction, WebGL2 texture create/update, chunk 단위 Physics Spec chain collider rebuild |
| Events/stats | collision enter/stay/exit/hit, trigger lifecycle, physics frame stats, rigid body step stats |
| Debug | category별 broadphase/contact/collider/joint/CCD debug line buffer, sleeping color, DebugOverlay physics metrics, WebGL2 debug line rendering |
| HD-2D foundation | `PhysicsFloorId`/`HeightSpan` storage, Physics Spec `physics.hd2d`, body/tile `floor`/`elevation`/`height`, tile `kind`/`ramp`/bridge/blocking metadata, runtime body/tile height span API, runtime tile HD-2D metadata API, body/tile query height filter, bridge portal multi-floor navigation, projectile arc height span, built-in combat/projectile tile height filter, render sort key, lighting occluder height helper, filter/player telemetry, snapshot sidecar restore |

선형 rigid-body CCD는 moving/target의 유효한 non-trigger compound collider와 chain segment를
각각 sweep하고 가장 이른 접촉을 선택한다. 내부 후보와 hit가 entity·collider·segment identity를
유지하므로 실제 접촉한 collider의 filter와 material override가 적용된다. Primary collider가
sensor이거나 비활성화되어도 별도 solid collider의 접촉을 막지 않는다. 같은 시각의 hit는
target entity, moving collider/segment, target collider/segment 순으로 안정적으로 선택한다.
회전하는 OBB/convex polygon은 convex 분리 간격과 상대 surface-speed 상한으로
conservative advancement를 수행한다. offset과 local vertex 회전 반경을 포함한 broadphase
영역을 사용하며, 한 query 64회·body sweep/재시도 4회·동적 연쇄 깊이 8회로 작업량을 제한한다.
상한에 도달하면 마지막 안전 pose에 머물고 무검사 잔여 이동을 하지 않는다.
계산 한도 도달은 실제 접촉과 구분하며 충격 이벤트를 만들지 않고 CCD 상한 진단에 기록한다.
동적 충돌 target은 TOI까지의 선행 구간과 충돌 후 남은 구간을 모두 검사한다. 선행 구간의
방해물이 있으면 target을 먼저 처리하고 source의 sweep를 재시도한다. 이미 진행한 body/연쇄
ancestor는 잔여 구간에서 정지 장벽으로 취급한다.
이는 보수적인 clipping 정책으로, 모든 body를 공통 TOI 순서로 푸는 전역 연속 solver는 아니다.
기존 penetration은 discrete solver가 처리하며 AABB/circle/capsule/edge의 shape 회전 의미는 변경하지 않는다.

HD-2D 보행의 AABB actor도 같은 native shape sweep으로 원·캡슐·회전 박스·convex polygon·edge·chain과
compound 장애물을 판정한다. 일반 이동, cached navigation probe, 층 연결의 source/destination pose가
각 collider/segment key와 filter를 유지한다. Spatial actor는 기존의 단일 AABB 제한을 유지하며
지지면·계단/경사로·다리의 층/높이 결정은 기존 Rust 지형 controller가 담당한다.

## Runtime별 사용 경계

### Built-in scenes

`ShooterScene`, `BreakoutScene`, `PlatformerScene`은 Rust core 안에서 동작한다.

- Shooter: bullet/enemy swept collision, player/enemy collision, score/game over, Game Spec 기반 prefab/tilemap/audio/camera 설정
- Breakout: paddle/ball/brick/wall collision과 event buffer 회귀
- Platformer: kinematic controller, one-way/moving platform, slope/tilemap 경로 검증

### Platformer/KCC 기본 정책

Platformer KCC는 물리적 보편 해답보다 예제 게임감과 기존 fixture 호환성을 우선한다. 기본 controller에는 별도 skin/shell margin을 추가하지 않고, `ground_probe_distance`와 기존 sweep epsilon 계약을 유지한다.

- One-way platform은 frame history 없이 per-sweep stateless 판정이 기본이다. apex 전환 stuck 같은 재현 fixture가 생길 때만 Rust controller 내부 state나 pass-through grace를 검토하고, public runtime state로 노출하지 않는다.
- Jump가 발생한 frame에는 step offset을 적용하지 않는다. 상승 중 step-up 허용은 ceiling/corner snap fixture가 있는 opt-in config로만 검토한다.
- Slope snap은 수평 속도를 보존하면서 vertical snap을 더하는 arcade platformer 정책을 기본으로 둔다. tangent projection은 기본값 변경이 아니라 별도 config 후보로 남긴다.
- Moving platform carry는 기본적으로 platform displacement만 rider에 상속한다. 회전 플랫폼의 각운동 이동량은 `PhysicsSystem::carry_moving_platform_with_rotation_carry(...)`에 `MovingPlatformRotationCarryConfig`를 넘긴 경우에만 platform rotation origin/delta 기준으로 추가한다.
- HD-2D bridge under-pass는 swept segment/tile traversal로 bridge tile 후보를 찾는다. 고속 이동에서도 작은 bridge tile을 건너뛰지 않는 fixture를 유지하고, Top-down HD-2D browser smoke로 예제 계약을 확인한다.

### Generic physics API

`FerrumEngine`은 낮은 빈도의 physics authoring/control/query API를 제공한다.

- runtime: `configureFixedTimestep(...)`, `setPhysicsDebugLinesEnabled(...)`, `stepRigidBodies(...)`
- spec apply/helper: `createPhysicsWorldFromSpec(...)`, `createRigidBody(...)`, `createCollider(...)`, `createJoint(...)`, `createVehicleRig(...)`
- body: `spawnRigidBody(...)`, `getPhysicsEntity(...)`, `despawnPhysicsEntity(...)`, `setPhysicsBodyPosition(...)`
- body control: velocity, rotation, angular velocity, enabled, force/impulse, torque/angular impulse, optional `setPhysicsBodyHeightSpan(...)` / `clearPhysicsBodyHeightSpan(...)`, `moveHd2dKinematicBodyWithTilemap(...)`
- material/tuning: body material, collider material, mass properties, solver tuning
- joint: `spawnPhysicsJoint(...)`, `getPhysicsJoint(...)`, `clearPhysicsJoint(...)`, `setPhysicsJointEnabled(...)`
- query: nearest body/tile, body overlap, body raycast/segment-cast, body shape-cast, optional body/tile query `heightSpan` filter, tile raycast/segment-cast, tile shape-cast/contact/manifold, current body contact/manifold, rigid contact impulse snapshot
- snapshot/replay: `capturePhysicsWorldSnapshot(...)`, `restorePhysicsWorldSnapshot(...)`, `capturePhysicsBodyStateBuffer(...)`, `restorePhysicsBodyStateBuffer(...)`, `createPhysicsReplayInputStream(...)`, `runPhysicsReplayInputStream(...)`, `verifyPhysicsReplayRollback(...)`, `verifyPhysicsReplayInputStreamRollback(...)`, `createPhysicsReplayWorkerClient(...)`
- editor/AI authoring: `compilePhysicsAuthoringDocument(...)`, `validatePhysicsAuthoringDocument(...)`, `physicsEditor` metadata schema
- terrain authoring/runtime: `extractTilemapBoundaryChains(...)`, `PixelMaskTerrain`, `extractPixelMaskBoundaryChains(...)`, `createPixelMaskTerrainRuntime(...)`

`despawnPhysicsEntity(...)`로 유효한 body를 제거하면 그 body를 어느 endpoint로든 참조하는 distance, rope, spring, pulley, revolute, prismatic, weld, gear joint도 같은 호출에서 제거된다. 제거된 joint handle은 generation이 증가해 즉시 무효화되므로 별도 `clearPhysicsJoint(...)` 호출이 필요하지 않다. World는 generation-aware per-entity incident joint count를 유지하므로 연결 joint가 없는 body의 despawn은 O(1) gate에서 8종 storage 순회를 건너뛴다. 연결 body의 cascade는 미리 capacity를 확보한 free-list에 제거 slot을 반환해 해당 경로에서 재할당하지 않는다.

고차수 graph 회귀는 하나의 hub에 4,096개 spoke와 8종 joint를 연결한 총 32,768개 joint를 구성한다. hub despawn은 연결 joint를 모두 제거하고 관계없는 8종 joint를 보존해야 하며, cleanup 구간은 debug test profile에서 250ms budget을 적용한다. 이 budget은 `pnpm smoke:physics`의 `physics:joint-despawn-budget` scenario가 실제 Rust 측정 marker를 파싱해 CI에서 검증한다. 현재 구조가 budget 안에 있는 동안에는 per-kind incident index나 joint storage 변경을 도입하지 않는다.

이 API는 editor나 runtime tooling처럼 호출 빈도가 낮은 흐름을 대상으로 한다. entity별 매 프레임 authoring stream 용도가 아니다.

### Rust-only helpers

일부 helper는 Rust crate API로만 제공된다.

- `PhysicsSystem`의 low-level movement/query/solver helper
- `World`의 collider/joint storage 접근자. joint add의 recoverable endpoint 검증은 `try_add_*_joint(...) -> Option<JointId>`, joint handle/새 endpoint 검증을 포함한 update는 `try_set_*_joint(...) -> bool`을 사용한다. 기존 `add_*_joint(...)`는 current entity endpoint를 전제로 하는 convenience API이며 위반 시 저장 전에 panic하고, 기존 `set_*_joint(...)`는 invalid 입력을 무변경으로 처리한다.
- collider shape별 mass/inertia helper
- `Tilemap` obstacle/slope/one-way 설정 helper

Web package가 이 Rust helper를 직접 re-export하지는 않는다.

## Web query 형태

| Query 그룹 | Web API |
| --- | --- |
| nearest | `queryNearestBody`, `queryNearestTileObstacle` |
| body overlap | `queryPointBodies`, `queryAabbBodies`, `queryCircleBodies`, `queryOrientedBoxBodies`, `queryCapsuleBodies`, `queryConvexPolygonBodies` |
| body cast | `raycastBodies`, `segmentCastBodies`, shape별 `shapeCast...Bodies` |
| tile obstacle | `raycastTileObstacles`, `segmentCastTileObstacles`, `shapeCastAabbTileObstacles` |
| contact/manifold | `queryBodyContacts`, `queryBodyManifolds`, `queryAabbTileObstacleContacts`, `queryAabbTileObstacleManifolds` |
| solver snapshot | `World::snapshot()`/`restore_snapshot(...)`, Wasm bulk body state buffer, `queryRigidContactImpulses`, `stepRigidBodies` stats, Physics Spec world snapshot/replay helper, replay input stream interval snapshot |

Body nearest/overlap/cast query와 tile nearest/raycast/segment-cast/shape-cast/contact/manifold query는 optional `heightSpan`을 받을 수 있다. 지정하지 않으면 기존 XY/mask query와 같고, 지정하면 같은 floor이면서 height span이 겹치는 대상만 결과에 포함한다. explicit filter가 지정되면 height span이 없는 legacy body/tile은 결과에서 제외된다. 정확한 타입 이름과 필드는 `packages/ferrum-web/src/createEngine.ts`와 [Public API](../../engine/public-api.md)를 기준으로 한다.

## Physics Spec과 Game Spec 연결

Shooter Game Spec은 전용 prefab/tilemap metadata와 범용 `physics` namespace를 함께 지원한다.

범용 [Physics Spec](../../engine/physics-spec.md)은 다음 계약을 제공한다.

- `none` / `arcade` / `rigid` physics mode
- gravity, fixed timestep, continuous, solver iteration 기본값
- material, layer, body, collider, joint metadata validation
- material/layer/body/joint 참조 diagnostic
- `CreateEngineOptions.physicsMode`, `FerrumRuntimeOptions.physicsMode` runtime override
- `createPhysicsWorldFromSpec(...)` runtime apply와 body/joint handle mapping
- HD-2D `physics.hd2d`와 body `floor`/`elevation`/`height` validation 및 runtime height span 적용
- material preset, layer/mask helper, browser physics sandbox fixture

Shooter 전용 Game Spec은 다음 physics metadata를 지원한다.

- prefab collider: AABB, circle, capsule, oriented box, convex polygon
- prefab collider material
- tile collision layer
- tile one-way platform metadata
- tile slope metadata
- tile floor/elevation/height/kind/ramp/bridge/blocking metadata와 Tiled/LDtk custom metadata import
- bridge portal `toHeightSpan` navigation path query
- Top-down projectile arc와 bullet/tile `blocksProjectile` height filter
- Tiled/LDtk import helper를 통한 atlas/tilemap metadata 변환

Generic rigid body/joint authoring metadata는 `physics` namespace에서 검증되고, `createPhysicsWorldFromSpec(...)`를 통해 runtime world에 opt-in 적용할 수 있다. 현재 apply 경로는 body당 1개 이상의 collider, AABB/box/circle/capsule/oriented-box/convex-polygon/edge/chain collider, distance/rope/spring/pulley/revolute/prismatic/weld/gear joint를 지원한다. distance/rope/spring/pulley/revolute/prismatic/weld의 `localAnchorA`/`localAnchorB`는 생략 시 body center로 resolve된다. 첫 collider는 primary collider(index `0`)로 기존 단일 collider API와 호환되고, secondary collider는 `addPhysicsBodyCollider(...)` 경로로 같은 body에 추가된다. `"world"` joint endpoint는 helper가 collision-disabled static anchor body로 변환한다. `chain`은 Rust core에서 dedicated storage로 보존되고, 내부 collision/query/debug 경로에서 segment를 순회한다.

## 현재 제외 또는 제한

- 통합 물리 백엔드의 미지원 범위는 [지원 수준과 한계](#지원-수준과-한계)를 따른다.
- per-entity Web callback 기반 collision handling
- built-in scene loop에 generic Physics Spec body/joint를 자동 적용하는 것
- built-in scene loop에 기존 2D generic rigid body solver를 자동 적용하는 것
- 전체 built-in scene loop의 Web Worker 이전 또는 Wasm threads 기반 physics execution
- 별도 multi-hitbox/hurtbox authoring DSL
- 고급 roof/wall visibility rule, entity shadow scale/offset, material 기반 lighting response
- Physics Spec 문서의 공간(Spatial) world 작성. 공간 world는 Scene Authoring의 root `physics`로 작성한다.

## 문서 동기화 규칙

physics 코드가 바뀌면 이 문서는 상세 구현 이력을 늘리는 대신 다음만 갱신한다.

- 지원/제외 범위 표
- Web API 그룹
- Game Spec 연결 여부
- 기준 소스 또는 검증 경계
- 통합 물리 백엔드의 설계·안전 규칙(규칙이 바뀐 경우)

개별 milestone의 세부 계획은 이 문서에 누적하지 않는다.

## 표시 보간·충격 정보·정적 geometry 재사용

`configureFixedTimestep({ interpolate: true })`는 Rust의 직전/현재 rigid-body pose를
위치·최단 각도·같은 층 elevation으로 보간한다. 기본값은 false이고 표시가 물리 한 step만큼 늦어진다.
simulation/query/replay 좌표는 현재 물리 pose다. 2D sprite, spatial billboard/model, entity bitmap label 및 연결 광원이
동일한 render pose를 읽고 두 renderer는 기존 command ABI를 그대로 소비한다.
순간이동, generation 변경, restore, pause에서는 이전 pose를 사용하지 않는다.
Data Scene follow 카메라와 HD-2D actor focus도 같은 표시 pose를 읽는다.
부착 오브젝트는 보간된 parent에서 local 위치·회전·높이를 다시 계산하고 native collider는 유지한다.
spatial model picking은 표시용 draw matrix를 사용한다.
physics query는 표시 picking API가 아니므로 물리 현재 좌표를 반환한다.
물리 높이 debug marker 역시 native 위치·높이를 함께 사용한다.

body bulk 복원은 collider 종류를 포함한 모든 항목을 먼저 검증한다. 실패한 world transaction은
미소비 관절 파손 이벤트, 접촉 충격/효과 큐와 진단 상태를 보존한다. 성공한 일반 복원은
이전 simulation의 이벤트를 비우며, 런타임 설정·플랫폼 side effect는 transaction 계약 밖이다.

`configurePhysicsContactImpacts`는 접근 속도 기준으로 opt-in 충격 수집을 켠다.
CCD와 discrete solver에서 normal/tangent impulse를 수집하며 warm-start cache 조회와 수명을 분리한다.
`queryPhysicsContactImpacts`는 기존 40-byte bulk contact decoder를 재사용하고 기존 24-byte collision
Event ABI는 바꾸지 않는다. frame당 4096개 상한과 dropped 수를 제공하며 query는 소비하지 않는다.
수집은 다음 update에서 비우고, frame 안의 fixed/substep 결과는 순서대로 합친다.
접근 속도 임계값은 프로젝트 단위와 중력·step 크기에 맞춰 지정한다. 작은 임계값에서는
중력으로 다시 접근하는 정지 접촉도 수집될 수 있다.
원/원·원/캡슐 접촉점은 두 접촉 표면의 중점으로 계산해 pair A/B 순서에 영향을 받지 않는다.
한 manifold의 여러 접점은 solver에서 좌표 순으로 처리해 pair 방향에 따른 순서 반전을 방지한다.

persistent CollisionScratch는 static geometry signature(entity/generation, transform, shape)를 매번
확인하고 변경이 없으면 계산한 AABB와 정렬 순서를 재사용한다. dynamic proxy만 정렬한 뒤 병합하며
filter/material은 계속 현재 world에서 읽는다. 변경된 static geometry는 다시 계산한다.
이 캐시는 world snapshot에 직렬화하지 않는 파생 데이터다.

## 물리 제작 기능: 진단·반작용·support 이동

- `fixed_rotation`은 body의 authored inertia를 보존하며 solver 역관성과 적분의
  각속도를 0으로 만든다. 배치 회전 setter와 물리 회전 제어를 구분한다.
- `world/physics_diagnostics.rs`는 opt-in CCD 상한 표본 및 관절별 반작용을
  수집한다. 관절 velocity solve 전후 endpoint 운동량 차이만 누적하므로
  다른 관절·접촉의 충격이 해당 관절 하중으로 섞이지 않는다. substep dt로
  환산하고 위치 보정은 제외한다. geometry/force/torque 파손 queue는 bounded다.
- `engine/physics_impact_feedback.rs`는 contact report와 독립적인 충격 수집을
  사용한다. report를 끄거나 임계값을 바꿔도 효과의 조건은 변하지 않는다.
  category profile·pair cooldown·발생 상한은 Rust, 음원 재생은 플랫폼에 있다.
- `batch_cast_bodies`는 고정 48-word f64 요청 packet을 받아 기존 단건 cast를
  사용한다. 응답은 bounded 소유 배열이며 u32 handle을 f64로 정확히 운반한다.
  기존 render/body/query ABI를 재해석하지 않는다.
- `spatial_scene/moving_platforms.rs`는 안정된 support index 위에서 이동·승강과
  탑승자 carry를 수행한다. 외부 장애물은 swept volume으로 검사하고 동승자는
  공통 변위로 일괄 이동한다. 실패하면 phase·support·rider를 함께 되돌린다.
  외부 compound collider는 자식별 filter·trigger·실제 shape 교차를 확인한다.
  저장 복원 사전검증도 runtime과 같은 half-open 지형 경계 소유권을 사용한다.
  같은 층 surface overlap은 허용하지 않는다. 변경된 physics layer만 갱신하고
  terrain render mesh는 step당 한 번 갱신한다. frame별 물리 본체를 TS에서
  움직이는 방식은 사용하지 않는다.

계약·한도는 [Physics Spec](../../engine/physics-spec.md),
[Core API](../../engine/public-api/core.md),
[HD-2D support](../../engine/data-scene-spatial.md#이동-보행면승강-발판)를 따른다.
