# Ferrum2D Agent Instructions

이 문서는 Ferrum2D 저장소에서 Codex, Claude, Gemini 등 AI 에이전트가 따라야 할 작업 기준이다.
목표는 반복 실수를 줄이고, MVP 개발 완료 이후 상용제품 기능 개발 단계에서 일관된 산출물을 만드는 것이다.

## Project Summary

Ferrum2D는 Rust + WebAssembly 기반의 2D 웹 게임 엔진이다.

제품 목표:

- Ferrum2D는 비주얼 에디터 중심 엔진이 아니라 AI agent-first 2D game engine을 목표로 한다.
- 게임 개발 흐름은 사람이 에디터 UI에서 모든 것을 조작하는 방식보다, AI agent가 Game Spec, Physics Spec, 프로젝트 템플릿, agent/skill, 검증 스크립트를 사용해 코드를 생성/수정/검증하는 방식을 우선한다.
- Visual editor는 기본 제품 목표가 아니며, 필요하더라도 별도 승인된 보조 도구로만 검토한다.
- Scene Placement/Object Authoring viewer는 허용된 authoring 보조 도구다. 범위는 위치, visual/collider/layer, ObjectDefinition catalog, asset reference, handoff/report evidence, 기존 Behavior Recipe id reference attach/detach까지이며 recipe 본문/FSM/action graph를 UI에서 편집하는 제품은 아니다.

씬·에셋 작성 앱의 제품 명칭은 **Ferrum2D Studio**이며, 설명은 **2D 게임 씬·에셋 편집 도구**다.
현재 출시 전이며 이 엔진으로 진행 중인 사용자 게임 프로젝트는 없다. 이전 제품명과의 호환성을 이유로
새 패키지·명령·배포 이름에 `viewer`를 남기지 않는다. 앱은 `apps/studio`, 데스크톱은
`apps/studio-desktop`, 공유 보조 라이브러리는 `packages/ferrum-studio-kit` / `@ferrum2d/studio-kit`을 사용한다.
`ScenePlacementViewer`처럼 씬 배치 기능을 가리키는 엔진 API와 읽기 전용 viewer는 기능명이다.
create-game의 경량 Studio 페이지와 독립 Studio 앱의 기능 범위를 구분하며, 명칭 변경이 편집 범위를 확장하지 않는다.
이미 공개한 과거 릴리스의 파일명과 URL은 그 릴리스의 실제 기록을 따른다.

아키텍처 원칙:

- Rust core: 게임 상태, 엔티티 저장, 수학/충돌, 씬 로직, 렌더 커맨드 생성 담당
- TypeScript platform layer: 브라우저 API, canvas, WebGL2/WebGPU, 입력 이벤트, 오디오, 에셋 로딩, Wasm 로딩 담당
- 기본 렌더러는 WebGL2이며 WebGPU는 지원 환경에서 선택 renderer로 제공한다.
- WebGPU는 Rust render command ABI를 바꾸지 않고 WebGL2 fallback을 유지한다.

## Repository Layout

현재 저장소의 기준 디렉터리 구조는 다음을 따른다.

- `crates/ferrum-core`
- `packages/ferrum-web`
- `packages/ferrum-studio-kit`
- `packages/create-game`
- `packages/agents`
- `apps/studio`
- `apps/studio-desktop`
- `examples/site` (예제 사이트, GitHub Pages 첫 화면)
- `examples/*` (그 밖의 예제 앱. Pages에 앱으로 공개하지 않고 엔진 검사 데이터로 쓴다. 예제 사이트가 일부 데이터를 불러 쓴다. 예: `examples/topdown-shooter/public/game.json`)
- `schemas`
- `docs`
- `scripts`
- `tests`

위 경로를 기준으로 문서/코드/예제를 배치하며, 구조 변경이 필요할 경우 먼저 문서 합의를 수행한다.

## Agent And Skill Layout

AI 에이전트/스킬 설정은 다음 경로를 기준으로 분리한다.

- 공유 canonical skill: `.agents/skills/*/SKILL.md`
- Codex custom agents: `.codex/agents/*.toml`
- Claude project agents: `.claude/agents/*.md`
- Claude skill wrappers: `.claude/skills/*/SKILL.md`
- Gemini CLI official context: `GEMINI.md`
- Gemini CLI official custom commands: `.gemini/commands/ferrum/*.toml`
- Claude 진입 지침: `CLAUDE.md`
- Gemini 진입 지침: `GEMINI.md`
- 배포용 consumer agent/skill 템플릿: `packages/agents/templates/**`

Claude skill wrapper는 workflow를 중복 작성하지 않고 `.agents/skills/*/SKILL.md`를 source of truth로 참조한다. Gemini CLI는 공식 subagent/skill discovery가 아니라 `GEMINI.md`와 `.gemini/commands/ferrum/*.toml` custom command를 기준으로 한다. 배포, publish, Git tag, GitHub Release, npm deprecation, 원격 Pages 배포처럼 외부 상태를 바꾸는 작업은 도구와 무관하게 명시적 사용자 승인 전 실행하지 않는다.

`packages/agents/templates/**` 하위의 `consumer-*` Codex/Claude agent, `ferrum-consumer-*` skill, Gemini `/ferrum:*` command는 Ferrum2D 엔진을 사용하는 게임 프로젝트에 설치하기 위한 배포 템플릿이다. Ferrum2D 엔진 자체 개발, release, package QA, Pages 배포 작업에는 이 consumer harness를 사용하지 않는다.

현재 agent 역할은 다음 책임으로 구분한다.

- `engine_reviewer` / `engine-reviewer`: 엔진 코드/아키텍처 리뷰, SOLID-style 설계 위험, Rust/TypeScript 경계, Wasm ABI, public API 누수, 테스트 공백 검토
- `qa_agent` / `qa-agent`: lint, test, build, smoke, package check 같은 명령 실행과 결과 보고
- `release_agent` / `release-agent`: GitHub Release 설치 묶음 기반 beta release, changelog/version/tag, 선택 npm publish, 승인 gate 조정
- `package_agent` / `package-agent`: npm tarball, package files, Wasm artifact, consumer import 검증
- `pages_deploy_agent` / `pages-deploy-agent`: GitHub Pages demo/docs artifact와 배포 상태 검증
- `docs_agent` / `docs-agent`: README, engine docs, development docs, release copy 동기화
- `schema_agent` / `schema-agent`: Top-down Shooter 예제 Game Spec schema와 데이터(밸런스·variant), Physics authoring schema, Data Scene authoring contract, validation behavior, spec 문서 계약 관리. 범용 엔진 schema/API/ABI 설계는 `engine_reviewer`와 조정한다.
- `authoring_agent` / `authoring-agent`: Scene Placement/Object Authoring workflow, placement viewer, patch generation, asset provider, handoff summary, create-game placement viewer scaffold와 generated smoke 검증 관리. visual editor 제품화는 별도 승인 없이는 다루지 않는다.

## Wasm Boundary Rules

Rust/Wasm ↔ TypeScript 경계에서 다음 규칙을 반드시 지킨다.

- 프레임 루프 hot path에서 entity별 JS/Wasm 왕복 호출을 금지한다.
- 데이터 교환은 개별 호출보다 bulk buffer(배열/버퍼) 기반 방식을 우선한다.
- Rust/TypeScript가 공유하는 struct는 ABI 안정성을 위해 `#[repr(C)]`를 사용한다.
- hot path에서 string/object 전달은 지양하고, 숫자형/버퍼 중심 포맷을 사용한다.
- Rust는 렌더러 API를 직접 호출하지 않고 render command 생성까지만 담당한다.
- TypeScript는 typed array view를 통해 command buffer를 소비하고 플랫폼 API를 호출한다.

## Current Milestone

현재 개발 단계는 **MVP 개발 완료, 상용제품 기능 개발** 이다.

코드베이스는 MVP를 넘어 다음까지 확장돼 있다.
- 통합 물리(Rapier3D 기반)와 캐릭터, HD-2D 공간 씬, 선택 WebGPU 렌더러
- 범용 gameplay/FSM, 콘텐츠 런타임 라이브러리
- create-game 템플릿, Ferrum2D Studio, 예제 사이트
- agent workflow, browser smoke/runtime budget 검증

신규 작업은 문서화된 roadmap과 `docs/planning` 후보의 현재 상태를 기준으로 판단한다. 기능 구조는 `docs/development/architecture/architecture.md`를 따른다.

현재 허용 범위:

- 기존 기능 회귀 수정
- 상용제품 기능 개발
- Top-down Shooter 안정화
- Game Spec 기반 밸런스/variant 조정
- AI agent-first 게임 개발 흐름 고도화
- consumer game development용 agent/skill/template 고도화
- Scene Placement/Object Authoring viewer, Behavior Binding Inspector, authoring handoff/report evidence 고도화
- debug overlay와 smoke 검증 보강
- Product runtime/API/package 품질 개선
- 문서 동기화
- roadmap에 명시된 제품 기능

다음은 별도 설계/승인 없이 구현하지 않는다:

- 전체 게임 루프 Worker 이전, Wasm threads
- visual editor
- Behavior Recipe Body Editor, FSM/action graph/timeline visual editor
- multiplayer
- 승인된 통합 물리(`docs/development/architecture/physics-engine.md`) 범위를 넘는 물리 기능
- HD-2D 공간 씬(`docs/engine/data-scene-spatial.md`) 범위를 넘는 범용 3D 렌더링
- 스켈레탈 애니메이션

## Working Rules

- 한 작업(한 요청)에는 한 가지 논리적 변경만 포함한다.
- 현재 마일스톤에 필요하지 않은 대규모 추상화는 도입하지 않는다.
- 새 프로덕션 의존성은 필요성과 대안을 설명하기 전에는 추가하지 않는다.
- Rust와 TypeScript 책임 경계를 엄격히 유지한다.
- Rust가 WebGL/WebGPU API를 직접 호출하면 안 된다.
- TypeScript는 브라우저/플랫폼 상태를 제외한 게임 시뮬레이션 상태를 소유하지 않는다.
- 사람이 클릭해서 모든 것을 만드는 visual editor보다 AI agent가 수정하기 쉬운 spec, schema, template, validation, smoke check를 우선한다.
- "영리한 설계"보다 단순하고 테스트 가능한 구현을 우선한다.

## Required Checks

로컬 기본 검증(권장):

- `cargo fmt --manifest-path crates/ferrum-core/Cargo.toml --all -- --check`
- `cargo clippy --manifest-path crates/ferrum-core/Cargo.toml --all-targets -- -D warnings`
- `cargo test --manifest-path crates/ferrum-core/Cargo.toml`
- 저장소 루트에는 `Cargo.toml`이 없으므로 `cargo` 명령에는 manifest 경로를 준다. Studio desktop을 바꿨으면 CI `validate-studio-desktop` job의 명령(`apps/studio-desktop/src-tauri/Cargo.toml`)을 실행한다. Linux에서는 그 job이 설치하는 WebKitGTK 패키지가 필요하다. Windows target Clippy는 `rustup target add x86_64-pc-windows-msvc`만 있으면 된다.
- `pnpm format` (사용 가능한 경우)
- `pnpm lint` (사용 가능한 경우)
- `pnpm test` (사용 가능한 경우)
- `pnpm build`
- package 변경 시 `pnpm package:check:<package>` 또는 `pnpm package:check`
- create-game/agents template 변경 시 필요한 범위의 `pnpm package:consumer-smoke`와 `pnpm validate:consumer-smoke-report`

GitHub Actions `ci.yml`의 기본 검증은 `main` 대상 PR과 수동 실행에서 네 job으로 나눠 동시에 돈다. 같은 PR의 새 실행은 이전 실행을 취소한다.
`validate-rust`는 Core Rust, `validate-wasi`는 Rust-only WASI, `validate-studio-desktop`은 Studio desktop Rust, `validate`는 Wasm·SDK·TypeScript·패키지·짧은 브라우저 검사를 맡는다.
CI는 단위 테스트로 검증한다. 실제 브라우저·GPU가 필요한 긴 smoke는 CI에서 실행하지 않고 `pnpm smoke:browser-local`로 로컬에서 실행한다.
`consumer-smoke`는 `consumer_smoke` 수동 입력 또는 `ferrum-web-v*` 태그 ref 수동 실행에서 브라우저 검사 없이(`--skip-browser`) 검증한다.

CI 정합 검증 순서

- `pnpm install`
- `cargo test --manifest-path crates/ferrum-core/Cargo.toml`
- `wasm-pack build crates/ferrum-core --target web --out-dir ../../packages/ferrum-web/pkg`
- `pnpm test:web`으로 SDK 빌드 및 테스트
- 나머지 TypeScript 패키지와 예제 빌드
- `pnpm lint`

로컬에서 `pnpm build:wasm`과 `pnpm test:rust-wasi`는 하루에 한 번 Cargo의 네 빌드 폴더를 정리한다.
Linux의 `flock`으로 잠금을 잡은 폴더만 대상으로 하며, 기본값은 14일과 합계 20GiB다.
`FERRUM_RUST_TARGET_MAX_AGE_DAYS`와 `FERRUM_RUST_TARGET_MAX_GIB`로 기준을 바꾸고,
`FERRUM_RUST_TARGET_GC=0`으로 자동·오래된 결과물 정리를 끈다. CI에서는 정리를 건너뛴다.
`pnpm clean:rust:stale`은 하루 제한 없이 실행하고, `pnpm clean:rust:stale --dry-run`은 삭제 후보를 보여 준다.
직접 `cargo test`를 실행할 때는 필요하면 이 명령을 실행한다. `pnpm clean:rust`는 네 매니페스트에 `cargo clean`을 실행한다.

Wasm 브리지 변경 후 추가:

- `wasm-pack build crates/ferrum-core --target web --out-dir ../../packages/ferrum-web/pkg`
- `pnpm build`
- 가능하면 예제 실행 검증

Authoring/create-game/agents 변경 후 추가:

- `pnpm smoke:studio` (공식 placement viewer behavior가 바뀐 경우)
- `pnpm smoke:create-game-template-reports` (generated harness/report가 바뀐 경우)
- `pnpm package:check:create-game` (create-game CLI/template/package surface가 바뀐 경우)
- `pnpm package:check:agents` (consumer agent/skill/template가 바뀐 경우)
- `pnpm package:consumer-smoke -- --skip-build --skip-package-check --templates minimal` 또는 full matrix (generated consumer project surface가 바뀐 경우)
- `pnpm validate:consumer-smoke-report -- --report <report-path> --artifact-dir <artifact-dir>` (consumer smoke artifact를 남긴 경우)

검증 명령 실행 원칙:

- 개발 중에는 수정한 코드와 직접 영향받는 동작의 검사만 실행한다. 원래 실패의 복구는 해당 원본 사례로 확인하고, 매 수정 단위마다 전체 테스트 묶음을 반복하지 않는다.
- 개발 중에는 바꾼 기능의 단위 테스트와 관련 smoke를 선별한다. 브라우저가 필요한 변경은 관련 로컬 smoke 또는 `pnpm smoke:browser-local --only <이름>`으로 확인하고, 릴리스 전에는 `pnpm smoke:browser-local`을 실행한다.
- 구현 중에는 필요한 컴파일·수정 파일 포맷 확인과 선별 테스트를 우선한다. 전체 lint/test/build/package/browser matrix는 요청된 전체 개발과 통합이 완료된 뒤 한 번 모아 실행한다.
- 선별 검증 전에는 실행할 테스트 이름과 변경과의 관련성을 정한다. 전체 검증을 아직 실행하지 않았다는 사실과 최종 검증에 남은 범위를 구분해 기록한다.
- 서브에이전트는 각자 전체 검증을 반복하지 않는다. 작업별 소스와 필요한 회귀를 준비하고, 통합 담당자가 공통 검증을 모아 실행한다.
- 검증 실패를 수정한 뒤에는 영향받은 검사부터 재실행한다. 다른 필수 검사는 그 변경으로 기존 결과가 무효화됐을 때만 반복한다.
- 변경되지 않은 Rust/Wasm 등의 검증은 소스·도구 설정·산출물 해시가 일치하는 기존 결과를 재사용한다. 재사용한 결과와 이번에 직접 실행한 결과는 구분해 기록한다.
- 이 원칙은 필수 검증 범위를 줄이는 것이 아니라 실행 시점과 중복 실행을 최적화하기 위한 것이다.
- 실행 불가능한 명령은 생략하지 말고 "왜 실행 불가능한지"를 명시한다.
- 실패한 검증이 있으면 원인/영향/후속 조치를 함께 기록한다.

## Documentation Rule

아키텍처 또는 public API가 바뀌면 반드시 동기화한다:

- `docs/development/architecture/architecture.md`
- `docs/development/quality/smoke-check.md` (회귀 검증 기준 변경 시)
- `README.md` (설치/사용/구조 변경 시)

문서 작성 원칙:

- 기본 언어는 한국어를 사용한다.
- 코드 요청이 없는 단계에서는 코드보다 문서와 구조를 우선한다.

## Review Rule

작업 종료 전 반드시 포함할 내용:

- 변경 파일 요약
- 각 변경의 이유
- 실행한 명령 목록
- 실행하지 못한 명령과 사유
- 리스크 또는 후속 작업

## Commit Rule

- 커밋 메시지는 변경 의도를 분명히 드러낸다.
- 서로 무관한 변경을 한 커밋에 섞지 않는다.
- 문서 전용 변경은 문서 커밋으로 분리하는 것을 우선 고려한다.
