# 2D·HD-2D 통합 물리 고도화

상태: 개발 진행 중. 구현과 범위 검증은 대부분 끝났다. 남은 일은 범주별 최종 수용 검증과 코드 리뷰 후속 2건이다.

이 문서는 남은 일과 결정만 관리한다. 현재 동작과 규칙은 아래 문서가 기준이다.

- 설계·안전 규칙: [물리 기능 맵의 통합 물리 백엔드](../development/architecture/physics-engine.md#통합-물리-백엔드)
- Engine 단계별 연결과 상태 소유: [아키텍처의 Data Scene과 게임 실행](../development/architecture/architecture.md#data-scene과-게임-실행)
- 공개 API와 한도: [Core API의 Physics Runtime](../engine/public-api/core.md#physics-runtime), [Native 게임 파일](../engine/public-api/native-game-files.md)
- 작성 계약: [Physics Spec](../engine/physics-spec.md), [통합 캐릭터 이동](../engine/data-scene-spatial.md#통합-3d-물리의-캐릭터-이동),
  [단일 3D 물리 월드 작성](../engine/data-scene-authoring.md#단일-3d-물리-월드-작성)
- 재현 명령: [Smoke Check의 Runtime·Data Scene·물리](../development/quality/smoke-check.md#runtimedata-scene물리)

## 범위

사용자는 3D 물리를 도입해 2D와 HD-2D에 함께 쓰고, 부족하거나 잘못된 구현을 고치도록 승인했다.
전체 게임 루프 Worker 이전, Wasm threads, 멀티플레이어, 별도 visual editor는 이 승인에 들지 않는다.

완료는 라이브러리 추가나 테스트 데모가 아니라 실제 게임의 작성·실행·진단에서 쓸 수 있는 상태다.
범위는 게임용 강체, 캐릭터, 지형, 관절, 조회와 그 작성·실행·검증 경로다. 유체·천·연체 같은 분야는 포함하지 않는다.

백엔드는 Rust/Wasm 안에서 바로 실행할 수 있는 Rapier3D 0.36.1(Apache-2.0)이다. 같은 조건의 측정 없이
다른 백엔드보다 빠르다고 주장하지 않는다. 비교한 상류 소스(Rapier, Jolt, ReactPhysics3D, Box2D, Chipmunk2D)는
로컬 `artifacts/physics-3d/upstream/`에 두며 저장소에는 넣지 않는다.

## 현재 수용 현황

실행 보고서는 각 명령이 로컬 `artifacts/physics-3d/` 아래에 새로 만든다. 저장소에는 남기지 않는다.
아래 9개 범주는 아직 최종 완료가 아니다.

| 범주 | 구현·범위 검증 | 남은 수용 |
| --- | --- | --- |
| 1. 통합 물리 기본 실행 | 무옵션 Rust/Web의 planar native·가변 시간·자동 실행, 내장 씬·이동·경로 탐색, Rust와 Chromium의 64명 군중 회귀 | 최신 SDK·브라우저로 전체 실행 경로를 한 번에 통합 검증 |
| 2. 작성 경로 | 그래픽 타일맵, native component template·prefab 상속, Studio의 GLB 불러오기와 물리 씬 저장·재열기, 기본 마을의 공간 물리와 Play/Stop, 설치 템플릿 4종 | 최종 수용 빌드에서 Studio 편집·기본 마을 브라우저 회귀 재확인 |
| 3. 외부 파일 저장·복원 | 바이너리 파일과 세션 교체, 실제 자원 복원, 템플릿 4종 재실행, native 한도 26개·Wasm memory page·SDK 자원 한도 6개·callback 역할 15개 검사 | 최종 수용 빌드에서 재확인 |
| 4. 동적 물체·캐릭터 결합 | 유한 질량·관성, 접촉 응답·운반·외력, 실제 지지점, 동시에 미는 물체와 끼임, 회전 발판과 고정 벽 | 실제 게임 장면의 결합 수용과 아래 남은 사례 |
| 5. 실제 경로·회전 CCD | 지정 경로의 매듭 분할, 형상 이동 조회 28개 조합, 회전 단일 틱 48개, 회전 상자·고정 구의 연속 32틱과 checkpoint 재생 | 사용자 게임·대상 기기에서의 수용 |
| 6. 지형 통합 | 보간·조회·시야·충격·chunk 묶음, Chromium의 64·1,024·4,096셀 지형과 PNG·WAV·JSON·WebGL2 렌더 타깃의 동시 복원·재생 | 실제 게임 지도 규모의 수용 |
| 7. 자원·물리 품질 | 64명 군중의 일반 프레임과 50ms 고정 입력, 32명 마을 전투, 지형 3종의 스텝·저장·복원 시간과 Wasm 선형 memory 측정. 64명 장면의 125ms 상한 통과 | 밀집 장면 비용과 목표 기기 예산 |
| 8. 전체 제품 | Native·WASI·Clippy, 배포 Wasm·SDK, 패키지 4종과 설치 템플릿 4종, 64명 통합 브라우저, Studio 기본 마을 플레이와 적 32명 전투 | 최종 수용 소스의 원격 CI와 전체 consumer matrix |
| 9. 실게임·실기기 | Top-down Shooter 예제로 Windows 11·Chrome·Radeon 8060S 예행 검증 | 개발 완료 뒤 실제 게임 프로젝트와 목표 기기에서 최종 검증 |

## 남은 작업과 완료 기준

### 최신 빌드 통합 검증 (범주 1·2·3·8)

같은 소스로 만든 배포 Wasm과 SDK tarball 하나로 다음을 모두 통과하면 완료다. 지난 단계의 개별 통과 결과는 재사용하지 않는다.

- `cargo test --manifest-path crates/ferrum-core/Cargo.toml`, `pnpm test:rust-wasi`, `cargo clippy`
- `pnpm test:physics3d-storage`, `pnpm test:physics3d-portability`, `pnpm test:physics3d-queries`
- `pnpm test:web`, `pnpm build`, `pnpm package:check`
- `pnpm smoke:unified-physics-web`, `pnpm smoke:physics-sdk-integration`, `pnpm smoke:scene-physics`
- `pnpm package:consumer-smoke` 전체 template matrix와 `pnpm validate:consumer-smoke-report`
- 같은 소스의 GitHub Actions `ci.yml` 네 job 통과 기록 확인

### 밀집 장면 비용 (범주 7)

다음 비용을 큰 장면에서 측정하고, 목표 기기 기준의 시간·memory 예산을 정해 기록하면 완료다.

- vendor 수정이 늘린 접촉 데이터와 CCD 진단 저장량
- 투사체 보간 조회의 후보 BVH와 접촉 수에 비례하는 active pair snapshot
- 관절·비율 관절·접촉·캐릭터가 함께 많은 장면. 관절 world의 단일 substep 반복과 접촉 보정 hook 비용 포함

### 결합·회전 수용 (범주 4·5)

자동 회귀는 있지만 실제 게임 장면에서 확인하지 않은 사례다. 사용자 게임 또는 대표 장면에서 위치·접지·겹침·속도가
기대값에 맞으면 완료다.

- 기울어지는 회전 발판, 동적 지지체 위의 운반과 캐릭터 적재 하중
- 강한 충돌 중 매우 빠른 각속도, 큰 질량비의 마찰, 극단적인 gear·pulley 비율
- 공간 world의 비선형 gyro와 접촉 충격의 결합, 밀집 구속
- 한 틱 안에 방향을 바꿔 돌아오는 대상과 투사체(틱 시작·끝 보간의 한계)
- 캡슐 끼임 정지의 반복 한도. 보수적 정지가 실제 게임에서 문제가 되는지 확인한다.
- 실제 화면에서 전체 debug geometry 표시 확인

### 실게임·실기기 (범주 9)

사용자 방침에 따라 개발 완료 뒤 진행한다. 대상 게임 프로젝트, 목표 기기·브라우저 목록, 실행 조건을 먼저 정한다.
그 환경에서 1~8 범주의 대표 장면을 실행하고 프레임·물리 시간·memory·저장/복원 결과를 기록하면 완료다.
자동·offscreen 검증이나 기준 PC 결과를 목표 기기 전체의 수용으로 해석하지 않는다.

### 코드 리뷰 후속 (2026-11-22 리뷰)

- 저장된 body의 `ccd_thickness`를 collider 형상과 교차 검증한다. 지금은 음수만 거절한다. 손상 값은 CCD를 끄지만
  crash를 만들지는 않는다. 손상 fixture의 거절 회귀를 추가하면 완료다.
- 파일의 clock 설정 하한과 decode 예산·namespace 크기의 차이를 맞춘다. 경계 값의 수용·거절 회귀를 추가하면 완료다.

## 열린 결정

- 기존 AABB·heightSpan actor 문서의 자동 변환: 지금은 변환하지 않고, `physics`를 생략한 HD-2D 문서는 장면 단위로
  legacy 경로를 쓴다. 변환 도구를 제공할지 정해야 한다.
- 실행 중인 native world에 `physics`를 생략한 HD-2D 문서를 다시 적용하는 경우:
  [물리·탐색 후속 후보](feature-candidates.md#물리탐색-후속-후보)에서 관리한다.
- 범주 7의 목표 기기 예산 값과 범주 9의 대상 게임·기기 선정.

## 해결: 회전 상자 접촉의 물리 정지

2026-11-22에 발견해 2026-11-28에 정리를 마쳤다. 회전하는 상자가 다른 물체와 맞닿으면 이전의 매 틱 운동 증명이
수렴하지 않아 world가 멈췄다. 물리 실험실의 여러 시나리오와 예제 '벽돌 깨기'가 이 오류로 멈췄다.

2026-11-27 사용자 결정(B): 증명을 넓히지 않고 다른 엔진과 같은 허용 오차 방식으로 바꾼다. 작은 겹침은
Rapier 접촉 허용 오차로 흡수하고 빠른 물체만 CCD로 막으며, 품질은 장면 테스트로 확인한다. 같은 빌드·같은 입력의
결정성은 유지한다. PR #114~#120과 P3-5에서 다음을 마쳤다.

- 캐릭터·지정 경로가 없는 world를 Rapier 일반 step과 CCD로 바꿨다. 실험실 전 시나리오와 벽돌 깨기가 300프레임 무오류다.
- 캐릭터 KCC, 지정 경로의 매듭 분할, 투사체의 틱 시작·끝 자세 보간을 제품 경로로 정했다.
- 막힌 지정 경로는 막힌 구간의 시작 자세에서 멈추고 다음 틱에 그 매듭부터 이어 간다.
- 제품 틱은 시작 전에만 거절한다. 비율 관절의 위치 보정이 겹침을 만들면 그 보정만 건너뛴다.
- Core 증명 코드와 저장 증명 레코드, vendor 증명 훅을 지웠다. 물리 snapshot은 v8이 됐다.

같은 기간의 사용자 결정은 다음과 같다. 남는 규칙은 [통합 물리 백엔드](../development/architecture/physics-engine.md#통합-물리-백엔드)에 옮겼다.

- 양수 `pushMass` 캐릭터는 들어오는 동적 물체에 kinematic으로 작동한다. 피격 넉백은 게임이 충돌 이벤트를 읽어 적용한다.
- 빠른 동적 물체의 겹침 회복은 일반 Rapier 캡슐과 같게 두며 Rapier 접촉 설정을 바꾸지 않는다.
- 공개 v1 buffer(캐릭터 28 words, observations 71 words)의 폐기 값은 자리를 유지하고 0을 쓴다.
  저장 파일은 같은 빌드에서 만든 파일만 여는 계약을 유지한다.

## 이 계획에서 나온 후속 후보

착수하지 않은 기능 후보는 [물리·탐색 후속 후보](feature-candidates.md#물리탐색-후속-후보)로 옮겼다.
이 계획의 완료 조건에는 들지 않는다.
