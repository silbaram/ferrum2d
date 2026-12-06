# Ferrum2D의 Rapier3D 수정

원본은 crates.io `rapier3d 0.36.1`이다. `UPSTREAM.json`은 원본 archive SHA-256,
소스별 hash, 라이선스 출처를 기록한다. `LICENSE`는 Apache-2.0 원문이다.
이 디렉터리의 Rust 소스는 상류 코드이며 아래 수정만 Ferrum2D에서 적용한다.

- 두 3D 마찰 모델은 고정면을 정면으로 향하는 네 접촉점의 법선 충격량을 함께 풀 수 있다.
  네 점의 유효질량, 속도 편향, 연성 계수와 기존 충격량이 같고 회전 효과가 두 쌍에서 정확히
  상쇄될 때 적용한다. 이 경우 같은 크기의 법선 충격량이 네 점에 분배되며 기존 마찰 풀이와
  충격량 누적 및 기록에 그대로 전달된다. 구현은 아래 세 접촉 제약 파일에 있다.

- `src/dynamics/solver/contact_constraint/contact_constraint_element.rs`:
  두 3D 접선 마찰 solver가 공유하는 2×2 풀이를 추가한다. 평면 축 잠금으로 rank가 1이 된 경우
  Moore–Penrose pseudoinverse로 허용된 접선 방향만 풀고, rank 0은 impulse 0을 반환한다.
  행렬을 최대 대각 원소로 정규화하고 determinant를 상대 오차로 검사해 단위·질량 배율의 영향을 줄인다.
  full-rank 행렬은 기존과 같은 coupled inverse 풀이를 수학적으로 유지하지만, 정규화 후 역행렬을
  계산하므로 상류 결과와 비트 단위로 같지는 않다. 같은 빌드 안의 결정성은 유지된다.

- `src/geometry/contact_correction.rs`(추가), `src/geometry/mod.rs`,
  `src/geometry/contact_pair.rs`, `src/pipeline/physics_hooks.rs`,
  `src/geometry/narrow_phase/pair_update.rs`:
  manifold별 접촉 보정 응답을 hook에서 전달한다. contact anchor/거리나 SolverContact의 SIMD
  layout을 바꾸지 않는다. hook 제거 뒤 과거 응답을 재사용하지 않도록 full update에서 초기화한다.
- `src/dynamics/solver/contact_constraint/contact_with_coulomb_friction.rs`,
  `src/dynamics/solver/contact_constraint/contact_with_twist_friction.rs`,
  `src/dynamics/solver/contact_constraint/generic_contact_constraint.rs`:
  explicit response가 있는 경우 속도 편향과 위치 보정을 독립적으로 계산한다.
  위치 적분 전에는 둘을 적용하고 relaxation에서는 split 설정에 따라 속도 편향만 유지한다.
  지정하지 않은 contact는 상류 bias/softness를 유지한다. 실제 Ferrum2D runtime 검증은
  두 rigid-body 마찰 모델의 공간/평면 contact를 대상으로 하며 multibody API는 노출하지 않는다.

- `src/dynamics/integration_parameters.rs`,
  `src/dynamics/solver/staged_island_solver/init.rs`,
  `src/dynamics/solver/staged_island_solver/helpers.rs`,
  `src/dynamics/solver/staged_island_solver/worker.rs`와 위 contact constraint 세 파일:
  전역 restitution velocity threshold를 contact 생성 단계에 전달한다. restitution을 곱하기 전의
  접촉점 접근 속도(각속도 포함)가 threshold보다 클 때만 bounce seed를 만든다. 기본 threshold 0은
  기존 동작을 보존하며 hook이나 추가 충돌 query를 필요로 하지 않는다.

최초 마찰 수정 시점에는 상류 원본 324개 중 23개 파일을 수정하고 Rust 파일 1개를 추가했다.
현재(2026-12-06 확인) 상류 `src`의 Rust 파일 239개 중 37개를 수정했고 Rust 파일 25개를 추가했다.
수정한 파일은 모두 첫 줄에 Ferrum2D 수정 고지를 둔다. 추가한 파일은 Ferrum2D 원본이다. 이전 마찰 수정만 있을 때의
검증은 `artifacts/physics-3d/contact-policy-qa`에 보존하며, 접촉 보정 이후 검증은
`artifacts/physics-3d/contact-correction-qa`에서 구분한다. 전역 설정 이후 최신 검증은
`artifacts/physics-3d/solver-settings-qa`에 기록한다.

상류 업그레이드 시 `UPSTREAM.json` 대비 diff를 확인하고 Ferrum2D의 실제 평면/공간
마찰·컨베이어·축 잠금 회귀와 이 소스의 `tangent_mass_tests`를 실행한다.
수정된 라이브러리 배포에는 이 파일과 Apache-2.0 고지를 포함해야 한다.

- `src/geometry/contact_pair.rs`와 contact constraint 세 파일, `contact_constraint_element.rs`:
  solver 생성 시점의 접촉점·접근 속도(각속도 포함)를 transient report에 보존한다. writeback에서
  실제 적용한 normal/friction impulse 누계와 world-space 방향을 기록한다. `solved` observation은
  serde에서 제외하며 warm-start 입력과 solver 계산식은 변경하지 않는다. Simplified 모델의 공유
  마찰 row는 보고할 때만 solver point 수로 나눠 중복 합산을 막는다. 기존 per-point
  `tangent_impulse`도 누계로 채운다. twist friction의 별도 각충격량은 이 선형 충격 보고에 포함하지 않는다.
  보고 geometry 필드로 인해 ContactData와 normal constraint의 메모리가 증가하며 최종 밀집 장면
  성능·메모리 수용 검증이 필요하다. 검증은 `artifacts/physics-3d/contact-impulse-qa`에 기록한다.

- `src/dynamics/ccd/ccd_solver.rs`, `src/dynamics/ccd/sweeps.rs`,
  `src/dynamics/solver/staged_island_solver/worker.rs`, `src/pipeline/physics_pipeline/substep.rs`,
  `src/dynamics/ccd/mod.rs`, `src/dynamics/mod.rs`:
  평면 축 잠금과 실제 Z축 회전이 확인되는 단일 박스 동적 바디는 post-solve CCD 활성화 시
  COM 기준 XY 회전 반경으로 재판정한다. 일반 solver writeback과 CCD activation에서 이 판정을 사용한다.

- `src/dynamics/ccd/ccd_solver.rs`, `src/dynamics/ccd/sweeps.rs`,
  `src/dynamics/ccd/mod.rs`, `src/dynamics/mod.rs`:
  CCD가 실제 수행한 collider-pair cast와 실제 body pose clamp를 별도로 센다. time-slice 예측 검사와
  solve 후 검사를 구분하고, sweep가 이미 계산한 fraction·world-space point/normal과 collider identity를
  제한된 transient 버퍼로 제공한다. proxy/composite 경로와 nonlinear fallback의 기존 fraction 선택 및
  motion clamp 계산은 유지한다. 통계를 위해 별도 geometry query를 실행하지 않는다.
  `CCDSolver.reset_diagnostics`는 adapter가 각 backend step 전에 호출한다. 기본 detailed report limit는
  0이며 Ferrum2D는 WorldConfig.max_events를 설정한다. 진단은 serde state에 포함하지 않는다.
  수정 검증은 `artifacts/physics-3d/statistics-qa`에 기록한다. CCD 진단은 물리 충격량 대신 실제 position clamp를 나타낸다. retained witness와 per-body result 저장 비용은 최종 성능 검증 대상이다.


## 지정된 kinematic 선형 운동 보존

`src/dynamics/solver/solver_body.rs`의 기존 flag byte에 kinematic 종류를 보존하고,
`src/dynamics/solver/staged_island_solver/worker.rs`의 선형 속도 상한에서 해당 종류를 제외한다.
상류는 velocity-kinematic의 지정 속도까지 매 substep 400 × length_unit으로 줄이고,
position-kinematic은 목표 위치를 유지하면서 보고 속도만 줄여 둘이 불일치했다.
Ferrum2D는 두 kinematic 종류의 지정 선형 운동을 보존한다. dynamic/soft-frame의 기존 선형 상한,
각속도 상한, 접촉/관절 풀이와 렌더 ABI는 변경하지 않는다. `integration_parameters.rs`의 설명도 이를 명시한다.

직접 native 두 모드·두 kinematic 종류의 두 tick 위치/속도와 dynamic 상한 보존,
실제 Data Scene 고속 투사체의 연속 tick·수동 tick·충돌 지점 정지를 회귀 검증한다.
`RigidBody::predict_kinematic_motion`은 같은 각속도 상한, COM 적분과 감쇠를 사용해 위치와
회전량을 예측한다. KCC의 밀기와 지정 경로 계산에서 이 예측을 사용한다.

## 캡슐 이동 종료 오차의 단위 정합

`control/character_controller.rs`의 이동 벡터 정규화 종료값을 고정 `1e-5` 월드 단위에서
설정된 capsule clearance의 `1e-5` 배로 변경했다. 기존 값은 60 Hz에서 속도 `0.0003`의
유효 입력을 매 틱 버려 경로 추종을 장애물 정지로 판정하게 했다. offset은 기존 설정을
사용하며 별도 API·serde 필드는 추가하지 않는다. 최대 20회 반복 상한은 유지한다.
Ferrum2D의 접지 이동용 swept clearance도 0이 아닌 작은 입력에 동일하게 적용한다.
작은 속도·벽 정지·경사/단차 및 기존 캐릭터 회귀를 함께 검증한다. f32 위치 정밀도보다
작은 이동까지 표현된다는 뜻은 아니다.

## Native backend 저장의 target 간 검증

`tests/snapshot_portability.rs`의 기준 snapshot도 Ferrum의 접촉 보정/settings 저장 layout에 맞춘다.
동일 dependency lock의 수정 없는 상류는 원래 기준값 488,334 bytes를 통과했으며, Ferrum 소스는
x86_64와 실제 wasm32-wasip1 실행에서 동일한 513,230 bytes/FNV-1a digest를 생성하는 것을 확인한 뒤
기준값을 갱신했다. 상류 기준을 삭제하거나 임의 불일치를 허용하지 않는다. 이 검사는 native backend
bincode layout의 target parity이며 Ferrum opaque Postcard checkpoint의 공개 파일 호환성 보장은 아니다.

## Native arena 복원 불변식

`src/data/arena.rs`의 `Arena<T>` 역직렬화는 원소 수와 free-list 전체 연결을 검사한다.
점유 슬롯 수 불일치, 누락·순환·범위 밖·점유 슬롯을 가리키는 free-list, 성장할 수 없는 0-slot 상태를
거부한다. 저장 slot 수에 비례하는 검사이며 별도 scratch 할당은 없다. 저장된 세대·빈 슬롯 순서와 기존
Serde 필드 순서를 유지하고, Serde 비활성 빌드와 매 step 삽입/삭제 경로는 바꾸지 않는다.
이는 entry 내부 payload, 세대 번호 소진, arena 간 참조, BVH/형상/동적 행렬의 검증을 대신하지 않는다.
`src/data/arena/serde_tests.rs`에서 bincode/JSON 손상 거절과 기존 wire 왕복·재삽입 순서를 검사하며,
Ferrum cold Postcard reader를 통과하는 회귀도 별도로 둔다. 외부 파일 importer는 아직 제공하지 않는다.

## Parry dependency의 고정 소스

`Cargo.toml`의 기존 Parry3D 0.31.1 의존성을 동일 버전의 `../parry3d`에 연결했다.
BVH와 geometry storage의 private 불변식을 Deserialize 경계에서 검증하기 위한 변경이다.
해당 원본·수정·라이선스 기록은 `../parry3d/UPSTREAM.json`과 `FERRUM-PATCHES.md`에 둔다.

## 저장 backend 간 참조의 cold 검증 기반

`src/geometry/stored_references.rs`와 broadphase·narrowphase·impulse-joint의 private validation
module에서 읽기 전용 `validate_stored_references(&PhysicsWorld, StoredReferenceLimits)`를 제공한다.
공개 게임 엔진 API와 Wasm ABI에는 연결하지 않는 `doc(hidden)` vendor 경계다. 입력 arena free-list와
Parry BVH·shape의 Deserialize 구조 검사를 선행 조건으로 하며, 저장된 데이터를 재생성하거나 수정하지 않는다.

`src/data/graph/validation.rs`는 양방향 adjacency의 범위, 소유 endpoint, prev/next 역참조,
전체 도달 여부를 반복 순회로 검사한다. self-loop와 parallel edge를 허용하며 adjacency 링크 순환·도달 불가 edge를
거부한다. `coarena.rs`와 `solver_contact_graph.rs`의 crate-private borrowed accessor는 저장 slot을
복사하거나 public 필드로 노출하지 않는다. broadphase pair↔양쪽 adjacency, collider slot↔BVH leaf,
narrowphase pair↔broadphase pair, graph node↔generation별 Coarena index,
ContactPair endpoint, body↔collider, impulse-joint arena↔graph를 상호 대조한다.
유효 solver graph의 ContactRef↔GraphPos, 동일 active-set epoch의 body index,
색상 mask와 force-event list의 역참조도 검사한다.

정상적인 지연 상태는 보존한다. 정확한 old generation이 removed_colliders에 있는 경우 제거 전
broadphase/narrowphase 참조를 허용하며, 같은 raw slot에 새 collider가 생긴 경우도 구분한다.
prev_updated_leaves 최적화 history, 수면 접촉의 사용되지 않는 solver ID, 명시적으로 무효화된
solver graph의 예전 위치, reparent/type 변경 직후 cache, 제거 뒤 남은 미사용 color mask bit와
joint wake/join queue의 예전 body generation은 소비 경로의 실제 조건에 따라 허용한다.
무효화된 force-event list도 pair 제거 때 사용하는 자체 list↔position 역참조는 검사한다.

방문 한도는 live 개수만이 아니라 raw arena·Coarena·graph slot, 저장 참조와 scratch 초기화를
선행 청구한다. 그래프 edge 상한을 body 수로 추측하지 않는다. scratch Vec의 실제 요청 길이를
검사한 뒤 try_reserve_exact를 사용하고 typed error를 반환한다. 비교 정렬은 허용된 scratch 길이에
제한되지만, max_work는 CPU 명령 수 또는 decoder heap/RSS 상한이라는 뜻은 아니다.

집중 회귀는 실제 backend의 각 참조를 손상시킨 거절과 정상 삭제·재사용·수면·기상·접촉 전환을
함께 둔다. validator 호출 전후 bincode bytes, pair 순서, sensor 필터 ray 결과와 다음 step replay가
보존됨을 확인한다. Serde 저장 필드와 순서는 변경하지 않는다. core의 build fingerprint는 vendor
소스 변경을 포함하므로 서로 다른 build의 checkpoint envelope가 같다는 주장은 하지 않는다.

이 기반은 전체 numerical payload, multibody/soft topology, persistent-island/event 구조,
모든 allocator 실패·RSS, Engine/Data Scene 파일 API, SDK binding 또는 전역 native default의
완료를 뜻하지 않는다. core의 snapshot validator 연결도 별도 통합 작업이다. 개발·검증 근거와
정확한 patch/SHA manifest는 `artifacts/physics-3d/goal-closure/native-cross-arena`에 둔다.

### 통합 전 저장 참조 리뷰 보완

`narrow_phase/validation.rs`는 ContactPair의 color/mask와 실제 solver bucket의 소유권을 별도로
검사한다. 유효한 0..127 bucket의 manifold는 pair의 color와도 일치해야 하며, 실제 manifold가
가리키는 동적 body는 같은 bucket에서 한 번만 소유할 수 있다. 기존 pair-mask scratch를 읽기
대조한 뒤 방문 예산을 선청구하여 0으로 재사용한다. 저장된 mask/history는 수정하지 않으며
추가 scratch 할당이나 정렬은 도입하지 않는다. overflow(128)와 generic(129)은 solver의 별도
regroup 경로가 있으므로 이 중복 금지를 적용하지 않는다. 정상 2개 이상 manifold와 shared
multibody generic 사례를 회귀로 유지한다. 비동적 쪽의 공유와 TYPE 변경 직후 history도 구별한다.
TYPE 예외는 정확한 body handle이 modified_bodies에 있어 실제 user-change 처리에서 pair를
recolor하는 경우만 허용하며, queue 검색 비용도 선행 청구한다.

NarrowPhase graph_indices의 비활성 MAX-generation slot은 producer의 초기화/삭제 값인
end/end여야 한다. unknown-generation query가 generation 검사 없이 payload를 읽기 때문에 다른
정상 node를 가리키는 alias도 거절한다. 정확한 MAX-generation handle이 현재 collider 또는
removed_colliders에 있으면 활성 참조 검사를 수행하며 일률적으로 end/end를 요구하지 않는다.
이는 ImpulseJoint Coarena의 비활성 default 값에 적용하는 규칙이 아니다.

수정 전 실제 bucket 이동과 inactive node alias가 기존 검증을 통과하는 negative control을 먼저
재현했다. bucket 이동은 nonzero hint의 실제 process_pair에서 OUTCOME_RECYCLED를 반환해 위치를
유지했고, inactive alias는 contact/intersection unknown-generation 조회를 오염시켰다. 수정 후
동일 손상을 typed error로 거절하는 회귀와 정상 상태의 byte/replay 보존을 함께 검사한다.
세대 MAX의 live/pending 참조 fixture는 세대 소진·Arena::remove overflow의 numerical 보장을
뜻하지 않는다. 통합 전 리뷰 결과는 `artifacts/physics-3d/goal-closure/native-cross-arena/review`에 둔다.

## 저장 rigid body/collider 수치의 별도 cold 검증 후보

`src/dynamics/stored_body_numerics.rs`와 테스트를 추가하고 `dynamics/mod.rs`에서 숨김 vendor API
`validate_stored_body_numerics(&RigidBodySet, &ColliderSet, StoredBodyNumericLimits)`로 내보낸다.
기존 cross-arena 검증에 암묵적으로 추가하지 않으며 core snapshot/외부 파일 API/Wasm ABI에는
연결하지 않는다. 지원은 현재 Ferrum의 3D/f32 일반 rigid-body/collider이며 soft-frame/deformable
identity는 지원 범위 밖으로 거절한다. 새 production dependency는 없다.

Core가 형상 revision을 확인한 collider는 `stored_body_numerics.rs`의 `stored_ccd_thickness_fits`로 대조한다. 부착 시와 같은 sweep 제외 규칙을 적용한다. 원래 형상이 모두 교체되거나 사라져도 저장된 두께는 초기 표식이거나 Core의 형상 크기 상한 이내인 양수여야 한다.

현재/다음/이전/local pose의 finite translation과 unit quaternion, 실제 velocity/CCD velocity,
force/torque/gravity, damping, local/additional/effective mass·inertia, CCD·activation scalar,
collider local/world pose와 mass/material/event threshold를 의미별로 검사한다. 원본 quaternion
입력은 Ferrum valid_pose의 squared-norm 1e-5 오차를 따르고, 두 유효 입력이 합성된 world pose와
body local mass frame은 rounding history를 보존하도록 3e-5를 허용한다. quaternion을 정규화하거나
현재/예약 pose, local/effective mass, lock/type/cache를 같은 값으로 고치지 않는다.

0 mass/inertia, rank-deficient 잠금 tensor와 signed off-diagonal을 허용한다. symmetric effective
inertia는 f64로 scale 정규화한 principal minor를 64*f32::EPSILON 오차 안에서 검사하며 고유값 계산이나
shape.mass_properties를 호출하지 않는다. 추가 per-body solver/PGS 횟수는 trusted caller가 주는
독립 상한으로 검사한다. signed force/COM/gravity와 negative never-sleep threshold는 허용하고,
friction/restitution은 finite 비음수로 구분한다. restitution>1은 상류의 superelastic 계약을 보존한다.
순수 event 비교 threshold에는 양의 무한대를 허용한다. Ferrum 작성 API의 더 좁은 크기 상한은
core 정책으로 남기며 이 vendor 경계가 그 검사를 대신한다고 주장하지 않는다.

validator는 할당하지 않는다. raw arena의 빈 슬롯과 고정 크기 record의 작업 단위를 모두 시작 전에
checked arithmetic으로 청구한다. shape·attached-list·graph·동적 행렬을 순회하거나 숫자 크기에 비례하는
반복을 실행하지 않는다. max_work는 명시한 slot/record 작업 단위로 CPU 입력 크기를 제한하며,
실제 CPU instruction·벽시계·decoder heap/RSS 상한을 뜻하지 않는다.

회귀는 실제 저장 payload의 body/collider 원소별 NaN·무한대·부호·비단위 회전·indefinite tensor 손상을
거절하고, 정상 pending·sleep/disable·0 inertia/axis lock·kinematic·재질 threshold와 저장 bytes/pair 순서 및
다음 step replay를 보존함을 함께 확인한다. 유한한 MAX force로 실제 step에서 overflow가 발생한 뒤
quarantine report에 포함되어 disabled/유한 pose·velocity가 된 본체도 검증·저장·재실행한다. 이는 모든
비활성 overflow cache 이력의 완료 증명이 아니다. helper는 비정상 primary payload를 disabled라는 이유만으로
면제하지 않으며 비정상 derived cache의 모든 안전한 수용 정책은 후속 감사가 필요하다.

모든 수치/shape/global solver/joint/manifold/island/soft topology, 이후 산술 overflow·solver 안정성,
generation 소진·실제 allocator/RSS·전체 파일/SDK/epoch는 완료 범위 밖이다. 전필드 정책표, baseline SHA,
회귀와 정확한 patch는 `artifacts/physics-3d/goal-closure/native-body-numeric`에 둔다.

## Persistent island 저장 참조와 pending joint edit 보존

`island_manager/persistent/validation.rs`와 테스트에 별도 read-only `validate_stored_islands` 경계를
추가한다. 모든 active/sleep chunk 및 persistent body/index의 역참조, free id의 범위·중복·occupied 충돌,
contact/joint link의 location 상호 참조와 현재/지연 joint edit generation을 검사한다. current/sleep/fixed/
disabled/pending body 상태를 producer 조건으로 구분하고 정상 연결 cycle과 scheduling history를 보존한다.
raw slot/list/hash iteration, local scratch 초기화·정렬/검색을 먼저 청구하고 fallible reserve를 사용한다.
원본 데이터를 정렬하거나 bootstrap/rebuild로 고치지 않는다. helper는 Ferrum public API/Wasm ABI에
연결하지 않는 숨김 vendor 경계이며 Core 호출·지원 범위 정책은 별도다.

`impulse_joint_set.rs`의 island_events/modified_joints/all_joints_modified는 기존 Serde skip에서 실제 저장
필드로 변경했다. 첫 step 후 joint를 생성하고 저장할 때 bootstrapped=true인 이전 island cache는 남고
pending Link만 사라져 다음 step의 persistent island가 달라지는 결함을 재현했기 때문이다. modified queue와
flag도 다음 flush에서 event를 만들기 때문에 함께 순서/중복/값을 보존한다. assembly/selection epoch은
직렬화되지 않는 solver workspace 재사용용으로 유지한다. crate-private borrowed accessor는 modified
상태와 raw joint slot 수만 읽으며 필드를 consumer public API로 노출하지 않는다. bootstrapped를 false로
강제하거나 queue/history를 지워 복원 결과를 맞추지 않는다.

이 변경은 실제 persistent wire format 변경이다. 기존 bincode golden 513,230 bytes /
0x6ac634d1d5d42c9a는 before artifact에 보존하고, 세 개의 empty edit 필드가 추가된 새 golden
513,247 bytes / 0xe7e849ba178f3a1a를 native와 실제 wasm32-wasip1에서 대조했다. private Ferrum
checkpoint의 format version과 이전 버전 거절은 Core 통합에서 함께 변경해야 한다. 다른 codec의
전체 envelope에 일률적으로 +17 bytes가 늘어난다고 주장하지 않는다.

수정 전 sleeping index 손상이 기존 검사를 통과하고 remove의 swap_remove panic에 이르는 것과,
pending joint event 누락의 실제 wire/continuation 차이를 먼저 재현했다. 수정 후 정상 create/rewire/
remove/reuse·modified flag·sleep/wake/type 상태에서 즉시 bytes 및 live 원본 대비 여러 step을 비교한다.
이 기반은 complete component/contact eligibility, scheduling counter의 u32 합/랩 arithmetic,
multibody/soft link topology, actual allocator/RSS 또는 전체 외부 파일/SDK/epoch 검증의 완료가 아니다.
계약 ledger·소스 SHA·명령과 patch는 `artifacts/physics-3d/goal-closure/native-island-admission`에 둔다.


## 저장 rigid contact 수치·인덱스 admission 기반

`geometry/narrow_phase/stored_numerics.rs`와 집중 테스트를 추가하고 geometry의 숨김 vendor API
`validate_stored_contact_numerics(&PhysicsWorld, StoredContactNumericLimits)`로 내보낸다.
검사는 readonly/무할당이며 plain manifolds와 solver clusters를 모두 방문한다. 각 저장
pair/manifold/point/solver record와 ready-graph slot은 순회 전에 별도 작업 한도로 charge한다.
작업 단위는 CPU 명령 수·allocator/RSS 추정이 아니다.

접촉 local point/dist, signed warm-start/impulse/tangent와 frozen solver arms, local/world normal,
유한 비음수 friction/restitution, correction의 0/1 flags와 유한 비음수 rate/speed/slop,
subshape pose와 recycling reference pose/rotation/extent/drift를 의미별 검사한다. Superelastic
restitution>1, signed impulse·distance·tangent, inactive empty manifold와 pending/sleep 이력은 보존한다.
정상 NEW bit31은 그대로 두고 masked CID만 `points.len()` 및255 미만인지 검사한다. CID255는
SIMD writeback padding sentinel이며 정상 cluster producer는 최대255 points/CID254를 유지한다.
Ferrum producer의 solver contacts는 최대4개다. Soft pair는 이 rigid-only guard에서 거절한다.

Normal의 squared-norm error1e-3은 compound/relative/world 변환을 고려한 cold admission 정책이다.
Subshape input quaternion은1e-5, cached world rotation은3e-5, 두 world rotation의 product인
recycling relative pose는1e-4 squared-norm error를 허용한다. 값을 normalize/재생성하지 않는다.
실제 producer에 input error 약9e-6인 body/collider/compound rotation을 함께 적용해 clustering
on/off·sleep/recycling·codec 후 원본6step continuation을 검사한다. 별도7종 shape producer도 검사한다.

Ready-graph empty-list 검사는 graph valid와 실제 active-set/multibody epoch가 모두 맞는 경우에만
적용한다. 범용 workspace의 shape/feature 의미, 전체 reference/topology, arbitrary 훅 producer,
세대/epoch 소진과 유한 입력의 후속 arithmetic overflow·실제 할당량 상한은 이 기반의 완료 주장이 아니다.
Serde-skipped solver observations와 저장된 unused SIMD padding도 physical payload와 구분한다.
Wire 필드와 solver/hot path는 바꾸지 않는다. Field policy와 검증 기록은
`artifacts/physics-3d/goal-closure/native-contact-admission`에 둔다.

## Persistent island scheduler arithmetic

- Treat `constraint_remove_count` as its consumed zero/non-zero dirty state. Body/local removals
  and merges saturate at `u32::MAX`; ordinary counts and serialized fields are unchanged.
- Reserve 16 scans of clock headroom before both split-deadline arming and scan advancement.
  At the runtime boundary only, rebase the clock to 1, translate future deadlines by their exact
  remaining scans, retain expired status/default zero, and clear transient scan stamp buffers.
  This rare O(raw island slots + scan id space) transition allocates no new workspace beyond the
  scan's existing resize policy. Capture/admission never canonicalizes saved history.
- All u32 scheduler payloads remain readable; no schema/field/type changes or producer-history
  range guesses reject expired/far-history values. Direct MAX-boundary, all split producers,
  zero-stamp/old-scratch alias, exact 16-scan cooldown, sleeping/hot/over-budget removals and
  immediate-wire/continuation regressions are covered by `stored_scheduler_*`.

여러 독립 component가 같은 tick에 모두 잠들 때 `commit_sleeping_chunks`는 각각을 sleeping chunk로
옮긴 뒤 지정된 awake container를 비워 둔다. 저장 guard는 이 지정 container의 empty 상태를 허용한다.
다른 empty chunk는 계속 거절하며 원본 container id/free-list를 삭제하거나 재빌드하지 않는다.
즉시 wire·원본 대비 재실행과 wake/remove/reuse를 검사하고, Core의 일반/최대 clock·양 공간 checkpoint
회귀에서도 동일한 history를 보존한다. Scheduler wire digest fixture는 실제 dim3/f32 대상에서만 실행한다.

## 저장 eligible impulse/contact link correspondence

- `persistent/validation/eligibility.rs`는 bootstrapped 상태의 settled enabled impulse joint와
  active rigid contact에 stable member측이 있으면 필수 cached link를 역으로 요구한다.
  모든 stable endpoint의 현재 island id는 cached link의 owner와 일치해야 한다.
- 기존 sorted joint location/modified/event scratch를 재사용한다. Current dense joint/contact
  graph와 선택 solver manifolds를 선청구하고, modified collider keys는 실제 길이로 선청구한
  fallible sorted scratch에 넣는다. Original hashmap 반복 lookup/repair/rebuild는 추가하지 않는다.
- pending exact handle+generation Link/Unlink/modified 상태, body TYPE/ENABLED, collider parent/
  type/enable 변화, removed generation, sleep/wake 및 지연 split/journal 이력은 보존한다.
  한 side가 pending이어도 다른 stable side의 owner 의무를 blanket 면제하지 않는다.
- current graph의 connected components를 재계산해서 island와 같다고 강제하지 않는다.
  cycle와 deferred disconnected island는 합법이다. Extra inactive links/forged pending provenance,
  multibody/soft topology 및 완전한 file semantic admission의 완료는 이 후속의 주장이 아니다.
- wire/counter/clock/serde 정책과 공개 Ferrum API는 바꾸지 않는다. 안전한 before 수용 proof,
  typed read-only 거절 및 정상 immediate bytes/6step continuation은
  `artifacts/physics-3d/goal-closure/native-island-eligibility`에 기록한다.


## 저장 contact workspace의 cold admission 연결

`geometry/narrow_phase/stored_workspaces.rs`의 숨김 `validate_stored_contact_workspaces`는 실제 collider의
SHAPE pending 여부와 raw geometric manifolds를 Parry의 supported5 workspace guard에 전달한다.
Solver clusters는 workspace index의 대상이 아니다. 기존 reference/shape admission이 먼저 필요하다.
None은 그대로 허용하고 Voxels3종/Custom은 cold capture측도 거절하여 Ferrum의 decode tag 경계와 맞춘다.
Generic vendor Serde와 solver/query hot path는 변경하지 않는다.

각 pair visit 및 workspace의 map capacity/entry, vector/triangle/scratch 사용량을 cumulative 정책으로
먼저 charge하고 try_reserve_exact로 scratch를 만든다. Core checkpoint는 별도128Mi visit/64Mi requested
scratch 정책을 사용하며 resource 실패는 Capacity, semantic 실패는 InvalidState다. 이는 actual allocator/RSS,
모든 feature/공유 geometry topology·generation/epoch 소진이나 후속 finite arithmetic overflow 증명이 아니다.
새 guard/구조 필드는 serialize하지 않으므로 native 형식5와 기존 backend wire layout을 유지한다.
## SHAPE 교체의 geometry cache reset과 primitive None context

같은 collider identity에서 SHAPE를 소비하면 query 전에 `ContactPair::clear`로 이전 raw manifold, solver cluster와
previous cluster, workspace/recycle을 비운다. Pre-update was-active, pair event status, solver color/bodymask
ownership을 유지하고 기존 `OUTCOME_FULL_COMPOSITE`의 full graph rebuild 경로로 이전 ordinal/graph_pos를 제거한다.
Cold capture는 pending history를 수정하지 않으며 정상 step에서만 소비한다. Vector capacity는 유지하지만
geometry 교체 시 전역 solver graph를 다시 구성하므로 밀집 시간 수용을 주장하지 않는다. SHAPE는 첫 detect 후
clear돼 CCD substep마다 reset하지 않는다. 저장 field와 Serde 형식은 유지한다.

Workspace None도 primitive current context에서는 raw 0/1개와 root ID 0/pose None을 검사한다. Empty/filtered
pair와 known pending SHAPE history는 유지한다. 정상 `set_shape`의 compound→small sphere에서 floor gap 0.4인데도
발생한 ghost impulse/두 번째 tick의 debug graph panic, 7종 shape의148개 교체와 동일 handle/replay,
공개 lifecycle/impulse/cold 거절 회귀는 다음 경로에서 추적한다.
`artifacts/physics-3d/goal-closure/native-contact-workspaces/none-transition/fix-workspace/reports`


## 제거 대기 collider의 contact workspace history 보존

Cold workspace admission은 실제 제거 큐의 정확한 collider handle/generation만 현재 geometry가 없는
pending history로 인정한다. 같은 slot의 새 generation은 이전 pair의 geometry로 사용하지 않는다.
제거 큐의 scan/init 및 n·ceil(log2 n) sort 논리 work를 선청구하고, missing handle의 binary-search
level도 검색 전에 청구한다. 이는 std 비교 횟수나 CPU 상한이 아니다. Fallible sorted scratch를 써 pair마다 큐를
반복 선형 검색하거나 persistent 순서/bytes를 수정하지 않는다. 큐에 없는 missing handle은 거절한다.

현재 geometry 비교만 생략하며 지원5 workspace의 내부 timestamp/index/bijection/vector 검증은
계속 수행한다. Workspace None과 pending SHAPE도 기존 정책을 유지한다. 참조 및 수치 admission이
먼저 필요하며 solver/query의 제거 처리·hot path·직렬화 field·형식5·공개 Ferrum/Wasm API는 바꾸지 않는다.
Actual allocator/RSS나 전체 native-file/shared-topology 완료를 주장하지 않는다.
정상 제거 직후 capture의 수정 전 Context/InvalidState, 양공간·양순서 public32case와
지원5 cache60case/slot reuse/6step continuation, 손상 guard-only 및 exact budget 회귀는
`artifacts/physics-3d/goal-closure/native-contact-workspaces/pending-removal-fix/reports`에서 추적한다.

## File-only persistent shape alias census and restoration

Hidden `geometry::file_shape_aliases`는 collider raw slot/generation 순서와 compound child index를 전수
방문해 first-Arc ordinal sidecar를 capture한다. 포인터 주소는 scratch 정렬에만 쓰고 파일에 쓰지 않는다.
Restore는 위치/누락/중복/forward·noncanonical group, incompatible existing sharing, shared parent의
child group 모순과 모든 same-value bytes/자원을 먼저 검사한 뒤 child→parent 순서로 Arc backing만
연결한다. Parry sealed same-value token/current identity 및 unique parent를 강제하며 arbitrary different
shape를 dirty 없이 바꾸는 safe API는 추가하지 않는다. set_shape/modified tracking/rebuild/query/step을
호출하지 않으며 native shape revision/contact/BVH/dirty history와 ordinary memory schema는 유지한다.
재할당으로 기존 group을 split하거나 shared parent를 COW 수리하지 않으므로 fresh unpublished ordinary
memory candidate가 기본 계약이다. Idempotent/compatible current aliases는 허용한다.
Fallible scratch와 raw arena·sort logical model·encoding·byte comparison을 사전청구하며 compare byte work는
total work에 포함된다. Scratch는 누적 requested payload이며 CPU/RSS/전체 Engine admission 증명이 아니다.
기존 UPSTREAM.json 원본 hash/license는 그대로이고 변경 source/patch/notice 근거와 회귀는
`artifacts/physics-3d/goal-closure/native-file-shape-aliases/reports`에 있다.

## Ferrum2D: collider slot reuse adjacency recovery

- `src/geometry/broad_phase_bvh/update.rs`: before a new collider generation can replace a removed generation's Coarena adjacency row, recover that old row into the existing canonical stale-pair pass. Pair/reverse-link deletion still runs in that pass, with no extra removal events for explicitly removed colliders. The extra recovery only runs when the raw collider slot has a different live generation.
- Fixes normal public remove/add-before-next-step leaving an old-generation pair and one reverse link behind (3 stored pairs versus 5 directed adjacency entries in the minimal source fixture). Stored-reference/cardinality validation remains strict.
- The `pending_set_aabb` drain now runs after the removal and filter-change loops instead of before them, and it records an updated leaf only while `tree.leaf_node(index)` still exists. A removal or filter change in the same update detaches that leaf; the later insertion then owns the slot's change history. Collider handles still enter `updated_colliders` for stale-pair detection.
- No persistent field, wire, public API, dependency, shape or BVH geometry change. Apart from the `pending_set_aabb` ordering above, non-reuse paths retain existing pair/event ordering and stored bytes. Reuse boundary behavior is corrected by removing obsolete generations; the previous inconsistent pair history is not a replay-compatibility target.

## Ferrum2D: 저장된 solver hint 교차 검증

- `src/geometry/narrow_phase/validation.rs`(추가 파일): 저장된 `pair_solver_hints`는 비어 있거나
  contact edge 수와 같아야 한다. 각 hint의 manifold 수는 0(sleep/역직렬화로 비운 상태)이거나
  실제 qualified manifold 수와 같아야 한다. solver graph를 재사용할 수 있는 상태(`solver_graph_valid`와
  epoch 일치)에서 graph에 들어 있는 manifold는 선택 가능한 hint(dynamic bit와 0이 아닌 수)를 가져야 한다.
- 손상된 hint가 debug에서는 `debug_validate_*` panic을, release에서는 접촉 누락을 일으키던 문제를
  복원 단계의 `StoredReferenceError::SolverGraph`로 거부한다. 정상 상태의 stale 허용 범위(전체 rebuild
  대기 중인 graph 위치, sleep으로 비운 수)는 그대로 둔다. 저장 형식·공개 API는 바뀌지 않는다.
- 회귀: `stored_references_reject_solver_hints_that_disagree_with_ready_graph`.

## Ferrum2D: 회전하는 CCD body의 후보 조회 범위

상류 CCD는 빠른 body의 각 collider를 시작·끝 자세 AABB의 합집합으로 조회해 cast할 대상을 고른다.
회전하는 막대나 캡슐의 끝은 틱 중간에 두 끝 자세 AABB를 모두 벗어날 수 있어, 그 사이의 장애물을 cast
대상에서 놓치고 통과했다. 아래 수정은 cast 대상을 고르는 조회 범위만 넓히며 TOI 계산, 확정 자세, BVH leaf,
결과 순서는 바꾸지 않는다.

- `src/dynamics/ccd/sweeps.rs`의 `rotational_swept_aabb`: 회전이 없으면 상류의 선형 AABB를 비트 단위로 그대로 쓴다.
  회전이 있으면 COM을 축으로 한 회전 범위 상자(COM 경로 ± local bounding sphere 반경)와, 끝 자세 AABB 합집합에
  nlerp 곡률 한계(`u = tan(θ/4)`일 때 `2R·u²·(1+u)`)를 더한 상자의 교집합을 쓴다. 회전축 방향 성분은 늘리지 않는다
  (Z축 회전은 Z로 넓히지 않는다). 회전각이 π 이상이거나 반경이 유한하지 않으면 회전 범위 상자 전체를 쓴다.
  각 좌표는 바깥쪽으로 반올림하고 반경에 `8·EPSILON`의 반올림 여유만 더한다. 접촉 허용 오차나 장면 여백을
  추가하지 않는다.
- `MotionSource`와 `sweep_fast_body`의 회전 거리: 예측 단계(`Predicted`)는 힘을 적분한 속도, 확정 단계(`Solved`)는
  solver가 실제로 쓴 `ccd_vels`로 회전 거리를 잰다. 이전 단계의 캐시 속도를 쓰지 않는다. `allow_fast_rotation`
  body는 한 틱 회전 상한이 없어 끝 속도로 감긴 회전량을 알 수 없으므로, 확정 단계에서 회전 근거가 있으면
  회전 범위 상자 전체를 쓴다. `src/dynamics/ccd/ccd_solver.rs`가 두 단계에 각각 `MotionSource`를 넘긴다.
- `ccd_pair_kind`: 상류의 tier·충돌 그룹·hook·pseudo 판정을 한 함수로 모았다. 움직이는 body가 dynamic이고,
  그 body·두 collider·대상 body가 모두 켜져 있으며, collider가 실제로 그 body에 속할 때만 cast한다.
  `tier_allows`도 dynamic body만 허용한다. 센서나 solver 그룹 불일치는 기존처럼 pseudo pair다.
- 회귀: vendor `src/dynamics/ccd/sweeps_tests.rs`(추가 파일)의 `angular_bounds_*` 7개는 회전 0의 선형 AABB 비트 보존,
  실제 nlerp·등각속도 경로 포함(offset·감긴 회전), 큰 COM 이동, 단계별 속도 선택, 중간 끝점 clamp,
  작은 각도에서 전체 회전 상자를 쓰지 않는 경우, 빠른 회전의 회전 범위 상자를 검사한다. Ferrum2D의
  `crates/ferrum-core/src/physics3d/angular_ccd_bounds_tests.rs`는 공개 물리 API로 회전 막대·캡슐·hull·compound의
  중간 장애물 정지와 연속 32틱을 검사한다.
- 저장 형식·공개 API·의존성은 바뀌지 않는다. 회전하지 않는 body의 조회 범위와 결과는 상류와 같다.

## Ferrum2D: 고정 계단의 착지 위치와 높이 한도

상류 KCC의 autostep은 계단 위 `min_width` 앞에서 착지를 검사한 뒤, 이번 이동에 남은 수평 거리만큼만 전진한다.
한 틱 이동이 짧으면 캡슐·구 같은 둥근 캐릭터는 계단 모서리에 걸친 채 끝난다. 그 접촉 법선은 경사 한도보다
가팔라 땅이 아니므로, 중력을 받아 다시 미끄러져 내려온다. 그래서 천천히 걸으면 반지름보다 높은 계단을 한도와
상관없이 오르지 못했다. 반대로 한도는 계단 높이가 아니라 캐릭터를 들어 올린 높이로 쟀기 때문에, 모서리에
걸쳐 덜 올라가는 둥근 캐릭터는 한도보다 조금 높은 계단도 통과할 수 있었다.

또 계단 앞에 멈춘 캐릭터는 계단 면에서 `offset` 안쪽에 머무는데, 위로 올라갈 공간을 `offset`을 유지하며
cast하면 나란히 미끄러질 그 면을 막힘으로 보고했다. 멈춘 위치의 마지막 비트에 따라 이후 그 계단을 영영 오르지 못했다.

`src/control/character_controller.rs`의 `handle_stairs`에서 계단 collider가 고정 body(또는 body 없는 collider)일 때만:

- 위 공간 검사: 위로 cast할 때 `target_distance`를 0으로 해, 실제로 닿는 천장만 막는다.
- 착지 거리: 캡슐·구는 계단 모서리가 걸을 수 있는 원뿔 안에 들어올 만큼만 전진한다. 축에서 벽 접촉점까지 거리에서
  `radius * sin(0.9 * max_slope_climb_angle)`를 뺀 값을, 이번 이동에 남은 수평 거리와 `min_width` 사이로 자른다
  (`stair_landing`). 다른 모양은 검사한 `min_width`를 쓴다. 계단 높이도 그 착지 거리에서 아래로 cast해 잰다.
  그 자리의 지지면이 걸을 수 없거나 cast가 비면 검사한 `min_width`에서 다시 잰다. 앞 경로는 기존 검사 그대로이므로
  착지까지의 경로는 겹치지 않는다.
- 높이 한도: 착지 접촉점이 캐릭터의 가장 낮은 점(support point)보다 `autostep.max_height + offset`보다 높으면
  오르지 않는다.

움직이는 계단(다른 캐릭터, kinematic·dynamic body)은 상류와 같은 전진 거리와 높이 계산을 비트 단위로 그대로 쓴다.
다른 캐릭터의 둥근 머리 위로 올라서지 않게 하기 위해서다. 공개 API·저장 형식·의존성은 바뀌지 않는다.

회귀: `crates/ferrum-core/src/physics3d/character_tests.rs`의 `slow_walks_climb_steps_taller_than_the_capsule_radius`
(느린 걸음·반지름보다 높은 계단·경사 한도 35°/45°와 한도 초과 계단 정지), `planar_pixel_scale_steps_follow_the_step_limit`
(up −Y planar 픽셀 단위의 한도 이하 통과·초과 정지), `a_character_stopped_at_a_step_climbs_it_after_a_higher_limit`
(계단 앞에 멈춘 뒤 한도를 올려 다시 설정), 기존 `stairs_obey_height_and_headroom_limits`와 캐릭터끼리 막는 테스트. `landing_trajectory_tests.rs`의 낮은 계단 한 구간 결과는 모서리 위로 올라서는 새 위치로 바뀌었다.

## Ferrum2D: 자이로 보정의 회전 잠금

상류의 substep 자이로 보정(`gyroscopic_corrected_angvel`)은 몸체의 전체 주관성으로 각속도를 다시 계산하고, 잠근 회전축을
보지 않는다. solver는 잠근 축의 유효 역관성을 0으로 두어 다른 힘이 그 성분을 바꾸지 못하게 하지만, 이미 생긴 성분을 지우지도
않는다. 그래서 Z 회전만 허용한 평면 몸체라도 주축이 Z에서 조금 어긋나 있으면(수치로 계산한 볼록 다면체가 그렇다) 빠르게 돌 때
X·Y 각속도가 새어 들어와 쌓였다. Z가 중간 관성축이면 이 성분이 지수적으로 커져 몸체가 판 밖으로 넘어졌고, 회전 관절에 매인
몸체는 축에서 벗어나 튀었다.

- `src/dynamics/rigid_body.rs`의 `gyroscopic_corrected_angvel`: 몸체의 `LockedAxes`를 받아, 잠근 world 회전축의 성분은 들어온
  값을 그대로 둔다. 잠그지 않은 성분은 상류 계산(`gyroscopic_corrected_angvel_unlocked`) 그대로다.
  `RigidBody::angvel_with_gyroscopic_forces`도 몸체의 잠금을 넘긴다.
- `src/dynamics/solver/velocity_solver.rs`의 `GyroParams`에 `locked`를 더하고, `src/dynamics/solver/staged_island_solver/worker.rs`가
  body 복사 단계에서 기록해 substep 보정에 넘긴다. `GyroParams`는 저장하지 않는 solver 작업 공간이다.
- 회전을 잠그지 않은 몸체와, 주축 하나가 정확히 world Z에 놓인 평면 몸체(상자·구 등)는 결과가 비트 단위로 같다. 이런 평면 몸체는
  상류 보정도 X·Y를 정확히 0으로 냈다. 주축이 Z에서 어긋난 평면 몸체만 결과가 바뀐다. 저장 형식·공개 API·의존성은 바뀌지 않는다.
- 잠그지 않은 Z 성분은 상류 보정 그대로라 평면 몸체의 자유 회전 속도가 상류처럼 조금 변한다(1/60초 틱, 18 rad/s로 3600틱:
  위 볼록 다면체 18.07, 상자 18.002). 회전축이 하나뿐인 몸체는 보정을 통째로 건너뛰면 18.0을 유지하지만, 그러면 평면 상자
  8단 더미가 900틱 안에 가라앉지 않아(`spatial_and_planar_stacks_settle_without_lateral_drift`) 상류 Z 보정을 유지한다.
- 회귀: vendor `src/dynamics/rigid_body_gyroscopic_tests.rs`(추가 파일)의 `locked_rotation_axes_keep_their_component`, Ferrum2D
  `crates/ferrum-core/src/physics3d/joint_tests.rs`의 `planar_hull_spinning_about_its_middle_inertia_axis_stays_in_plane`
  (Z로 두꺼운 볼록 다면체의 자유 회전과, 회전 관절 속도 모터를 1~20틱마다 64번 뒤집는 경우에 기울기가 정확히 0).

## Ferrum2D: 평면 접촉면의 두 점 블록 풀이와 마찰 결합

잠들지 않는 평면 상자 탑이 옆으로 밀려 무너졌다(픽셀 단위 32px 상자, 중력 800, `length_unit` 16: 5단 곧은 탑이 15초 안에
120px 밀려 쓰러지고, 칸마다 5px 엇갈린 탑은 5초 안에 쓰러졌다). 공간 물리의 같은 탑은 서 있었다. 원인은 둘이 vendor에 있고
하나는 Ferrum2D의 평면 접점 합치기(`crates/ferrum-core/src/physics3d/contact_policy.rs`)에 있었다.

- `src/dynamics/solver/contact_constraint/contact_with_twist_friction.rs`와 `contact_with_coulomb_friction.rs`: 두 마찰 tangent
  사이의 유효 질량 결합 `r[2]`에 직선 이동 항 `t0·(M⁻¹ t1)`을 더한다(`contact_constraint_element.rs`의
  `linear_tangent_coupling`). 상류는 회전 항만 계산한다. 직교한 tangent에서 이 항은 역질량이 모든 축에서 같으면 0이지만,
  평면 몸체는 Z 이동을 잠가 역질량이 `(m, m, 0)`이다. tangent 기저가 법선 둘레로 돌아 XZ에 놓이면 실제 K는 rank 1인데
  상류 식은 정칙으로 보아, 2×2 풀이가 움직이지 않는 Z 방향에 마찰을 쓰고 마찰 원뿔이 Z로 포화돼 X 마찰이 거의 남지 않았다.
  이제 K가 rank 1이 되어 기존 Ferrum2D 패치(`solve_tangent_mass`의 지지 부분공간 풀이)가 X 방향만 푼다. 항은 X 역질량을 뺀
  값으로 계산해 직교 tangent에서 같고, 이동을 잠그지 않은 몸체에서는 정확히 0이라 결과가 비트 단위로 같다.
- Ferrum2D는 상류의 선택 기능 `block-solver`를 켠다(`crates/ferrum-core/Cargo.toml`). 상류는 3D 도미노 장면의 떨림 때문에
  3D 기본값에서 이 기능을 뺐다. 그래서 위 두 builder는 두 몸체 모두 Z로 움직일 수 없는 접촉(역질량 합의 Z 성분이 정확히 0,
  평면 world의 모든 접촉)만 2×2 블록으로 묶는다. 평면 world에서 상자 한 면은 앞뒤 접점을 합친 두 점이고, 이를 차례로 풀면
  먼저 푼 쪽으로 치우쳐(풀이 순서를 뒤집으면 기울어지는 방향도 뒤집혔다) 탑이 기울었다. 2D 물리에서 흔히 쓰는 두 점
  동시 풀이가 이를 없앤다.
- `contact_constraint_element.rs`의 두 `solve_pair`: 블록 표시가 없는 쌍(어느 lane도 블록이 아닌 쌍)은 스칼라 `solve`를 두 번
  부른다. 상류의 degraded 경로는 수학적으로 같지만 두 번째 점의 속도를 `k12`로 갱신해 반올림이 달랐다. 이로써 공간
  접촉은 기능을 끈 빌드와 비트 단위로 같다. SIMD lane이 섞인 경우에만 상류 degraded 경로를 쓴다(Ferrum2D 빌드는 SIMD를
  쓰지 않는다).
- 검증: 공간 기둥 8단·피라미드 10개·회전하며 떨어지는 상자 8개를 30초 돌린 상태 해시가 커밋된 vendor, 기능을 끈 빌드,
  이 패치에서 모두 같았다. 평면 world의 결과와 리플레이 해시는 바뀐다. 저장 형식·공개 API·의존성은 바뀌지 않고, normal
  constraint마다 `r_mat_elts` 두 칸이 늘어난다.
- 회귀: vendor `src/dynamics/solver/contact_constraint/planar_contact_tests.rs`(추가 파일; 결합 항이 등방 역질량에서 정확히
  0, 평면 역질량에서 rank 1 K가 X만 푸는지, 블록 표시가 없는 쌍이 스칼라 풀이와 비트 단위로 같은지 — 마지막은
  `--features block-solver`로 실행), Ferrum2D `crates/ferrum-core/src/physics3d/tests.rs`의
  `awake_planar_pixel_stacks_stand_for_thirty_seconds`(곧은 탑 8단, 5px 엇갈린 탑 5단, 피라미드 10개가 30초 동안 선다).
  세 원인 중 하나만 되돌려도 이 테스트의 한 장면이 무너진다. vendor 단위 테스트는 기본 기능과 `--features block-solver`
  둘 다 실행한다.

## Ferrum2D: 잠들기 요청을 지키는 접촉 시작

씬을 적용한 직후 `set_sleeping(true)`로 재운 몸체가 첫 step에서 모두 깨어났다. 원인은 둘이다. 그 step의 narrow phase는 쉬고
있던 접촉을 모두 새 접촉으로 찾고, 상류 규칙은 접촉이 시작되면 양쪽 몸체를 무조건 깨운다(`apply_pair_transitions`의 "starts
wake unconditionally"). 바닥 위 상자처럼 고정 몸체에만 닿은 몸체도 깨어났다. 또 관절을 만들면 상류는 두 몸체를 다음 step
시작에 깨울 목록(`to_wake_up`)에 넣으므로, 그 뒤에 재워도 step 시작에서 깨어나고 접촉을 따라 무더기 전체가 깨어났다(투석기
예제의 등 관절). 깨어난 탑은 한 틱 동안 자리를 잡으며 접촉 충격을 냈다.

- `src/dynamics/joint/impulse_joint/impulse_joint_set.rs`: `ImpulseJointSet::cancel_queued_wake_up(body)`를 더한다. 관절을
  만들거나 고칠 때 넣은 그 몸체의 깨우기를 목록에서 뺀다. `enhanced-determinism`에서는 순서를 지키는 `shift_remove`를 쓴다.
  Ferrum2D는 multibody 관절을 만들지 않아 `MultibodyJointSet`의 목록은 늘 비어 있으므로 고치지 않는다.
- `src/pipeline/physics_hooks.rs`: `PhysicsHooks::holds_sleep(body)`를 더한다. 기본값은 `false`라 hook을 쓰는 다른 코드는
  그대로다.
- `src/geometry/narrow_phase/mod.rs`의 `begin_touch_keeps_sleep`, `src/geometry/narrow_phase/contacts.rs`의
  `apply_pair_transitions`: 접촉이 시작될 때 두 끝 중 깨어 있는 비고정 몸체가 없고, 잠든 끝 하나 이상을 `holds_sleep`이
  지키면 어느 쪽도 깨우지 않는다(`strong_wake_sleeping_side`를 건너뛰고 `interaction_changed`에 wake false). 뒤따르는
  `link_contact`가 두 잠든 island를 잠든 채 합친다. 잠든 island 둘을 관절로 이을 때 깨우지 않는 상류 규칙과 같다. 고정·비활성·
  없는 끝은 깨우지도 지키지도 않는다. 깨어 있는 몸체가 닿으면 지금처럼 깨우고, 합쳐진 island 전체가 함께 깨어난다.
- Ferrum2D(`crates/ferrum-core/src/physics3d`): `set_sleeping(true)`가 먼저 쌓인 관절 깨우기를 취소한다. 재운 뒤에 만든
  관절은 지금처럼 깨운다(요청 순서를 따른다). 또 몸체를 `ContactPolicies::held_sleep`에 넣고, 깨우기와
  몸체 제거가 뺀다. backend step 한 번이 끝나면 비운다. 그 step이 요청 때 몰랐던 접촉을 모두 찾았으므로 이후의 접촉
  시작은 상류처럼 깨운다. 목록은 native checkpoint에 저장하고(형식 9) 복원할 때 살아 있는 동적 몸체만 허용한다.
- 잠들기 요청이 없는 step은 결과가 비트 단위로 같다. 요청한 몸체도 접촉이 이미 있으면(접촉 시작이 없으면) 같다. 바뀌는 것은
  요청 직후 step에서 깨어 있는 몸체가 닿지 않는 새 접촉과, 요청보다 먼저 쌓인 관절 깨우기뿐이다. 관절이 있는 world는 한
  step을 여러 backend pass로 나누지만, 쉬고 있던 접촉은 첫 pass에서 모두 찾으므로 목록은 pass마다가 아니라 pass 하나 뒤에
  비워도 된다(회귀 테스트로 확인). 그 step에 같이 고정 몸체를 옮겨 요청한 몸체에 겹치게 해도
  깨우지 않는다.
- 회귀: Ferrum2D `crates/ferrum-core/src/physics3d/sleep_request_tests.rs`(만든 직후 재운 상자 기둥과 바닥 위 상자가 30 step
  동안 잠든 채 자세가 그대로인지, 깨어 있는 상자가 올라간 기둥은 깨어나는지, 지킴이 한 step 뒤 끝나 나중에 넣은 고정 벽이
  상자를 깨우는지, 요청과 step 사이의 checkpoint가 지킴을 저장해 복원한 world가 같은 결과를 내는지, 관절로 pass가 나뉘어도
  지킴이 이어지는지, 관절을 만든 뒤 재운 몸체는 잠든 채이고 재운 뒤 만든 관절은 깨우는지, 요청 뒤 종류를 바꾸거나 지운
  몸체가 있어도 checkpoint가 복원되는지).
