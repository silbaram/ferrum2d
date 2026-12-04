# npm 베타 패키징 절차

이 문서는 `@ferrum2d/ferrum-web`를 npm 베타 패키지로 공개하기 전 확인해야 하는 기준을 고정한다. 동시에 `@ferrum2d/studio-kit`, `@ferrum2d/create-game`, `@ferrum2d/agents`를 같은 base version 후보로 로컬 tarball install 검증하는 기준을 포함한다. 현재 저장소는 accidental publish를 막기 위해 네 package 모두 `private: true`를 유지한다. npm package 역할 분리는 [npm 패키지 구성 전략](npm-package-strategy.md)을 따른다.

현재 기본 배포 경로는 [GitHub Release 설치용 패키지](github-release.md)다. GitHub 경로는 `private: true`를 유지하고 로컬 staging 복사본만 beta 버전으로 포장한다. 아래 npm publish 절차는 npm 레지스트리 공개를 별도로 선택했을 때 적용한다.

## 목표

- 사용자가 `pnpm add @ferrum2d/ferrum-web@beta`로 browser runtime을 설치할 수 있는 패키지 형태를 만든다.
- Rust/Wasm generated package와 TypeScript dist가 같은 npm artifact 안에 들어가는지 검증한다.
- studio-kit, create-game, agents package가 같은 release 후보 세트로 pack/install/smoke를 통과하는지 검증한다.
- `beta` dist-tag와 prerelease semver를 사용해 안정 버전인 `latest`와 분리한다.
- GitHub Release 본문은 [릴리스 노트 템플릿](release-notes-template.md)을 기준으로 작성한다.
- 실제 `npm publish`는 별도 승인과 npm 권한 확인 이후에만 수행한다.

## 패키지 구성 기준

`@ferrum2d/ferrum-web`는 런타임 엔진 package다. `@ferrum2d/studio-kit`는 generated placement viewer와 Ferrum2D Studio host가 공유하는 Studio Kit helper package다. `@ferrum2d/create-game` 프로젝트 생성 CLI와 `@ferrum2d/agents` AI agent/skill 설치 CLI는 별도 package로 관리하며, `@ferrum2d/ferrum-web` artifact에 포함하지 않는다.

`@ferrum2d/ferrum-web` package artifact에는 다음 파일만 포함한다.

- `package.json`
- `README.md`
- `LICENSE`
- `THIRD_PARTY_NOTICES.txt` (Wasm 의존성의 원래 license 식·본문과 vendored 수정 기록)
- `dist/**`
- `pkg/ferrum_core.js`
- `pkg/ferrum_core.d.ts`
- `pkg/ferrum_core_factory.js`
- `pkg/ferrum_core_factory.d.ts`
- `pkg/ferrum_core_bg.wasm`
- `pkg/ferrum_core_bg.wasm.d.ts`
- `pkg/package.json`

다음 파일은 package artifact에 포함하지 않는다.

- `src/**`
- `test/**`
- `dist-test/**`
- `node_modules/**`
- `tsconfig*.json`
- `pkg/.gitignore`

`wasm-pack`이 생성하는 `pkg/.gitignore`는 `*`를 포함하므로, package allowlist는 `pkg` 디렉터리 전체가 아니라 필요한 generated artifact 파일을 명시한다.

Rust 의존성을 바꾼 뒤 `node scripts/package/wasm-license-notices.mjs`로 notice를 재생성한다.
`--check`와 package gate는 locked/offline Cargo metadata의 `wasm32-unknown-unknown` normal dependency closure를 대조한다.
이 목록은 root crate를 제외하고 정상 의존 경로로 도달하는 proc-macro/host package도 보수적으로 포함하며,
실제 Wasm 링크 목록이나 법적 호환성 판정을 뜻하지 않는다. 원본 crate에 빠진 license 파일은 정확한 upstream commit·SHA를
기록한 `scripts/package/wasm-license-sources/`의 자료만 사용한다. 원문 줄바꿈은 출력에서 LF로 통일하며 원래 파일의 SHA는 그대로 기록한다.
실제 tarball에도 현재 notice의 동일한 본문이 있어야 통과한다.
Basis의 별도 `dist/vendor/basis/` 고지와 font·asset 배포 고지는 이 Cargo 목록과 별도로 유지한다.

## 베타 버전 규칙

베타 배포를 승인하면 `packages/ferrum-web/package.json`의 version은 다음 형식을 사용한다.

```text
0.1.0-beta.0
0.1.0-beta.1
0.1.0-beta.2
```

배포 tag는 `beta`만 사용한다. `latest`는 안정화 기준을 별도로 충족하기 전까지 사용하지 않는다.

첫 public beta 후보는 root package와 네 package가 같은 base version을 공유하는 lockstep 후보로 검증한다. 예를 들어 root, `@ferrum2d/ferrum-web`, `@ferrum2d/studio-kit`, `@ferrum2d/create-game`, `@ferrum2d/agents`가 모두 `0.1.0` base이면 release 후보는 `0.1.0-beta.N` 계열이다. package별 독립 versioning은 별도 release policy가 생기기 전까지 사용하지 않는다.

```bash
npm publish --access public --tag beta
```

현재 package에는 `publishConfig.access: "public"`과 `publishConfig.tag: "beta"`를 둔다. 그래도 publish 명령에는 `--tag beta`를 명시한다.

## 배포 전 필수 검증

publish 승인 전에는 `packages/ferrum-web/package.json`의 `private: true`를 유지한 상태로 저장소 루트에서 다음을 실행한다.

```bash
pnpm test
pnpm validate:game-spec
pnpm smoke:headless
pnpm package:check
pnpm package:consumer-smoke
pnpm release:local-check
pnpm build:web
pnpm lint
pnpm release:check
```

`pnpm lint`는 예제와 Studio가 빌드된 SDK·Studio Kit 선언을 읽으므로 `pnpm build:web` 뒤에 실행한다.

`pnpm smoke:check`는 위 항목 중 다수의 자동 smoke와 `pnpm package:check`를 한 번에 실행하지만, 임시 consumer project에 로컬 tarball을 설치하는 `pnpm package:consumer-smoke`는 별도로 실행한다. release 후보 세트를 한 번에 리허설할 때는 `pnpm release:local-check`를 우선 사용한다. 이 명령은 `private: true` 상태에서 candidate metadata, package allowlist, local tarball consumer smoke, smoke report validation을 순서대로 실행하며 npm publish, Git tag, GitHub Release 같은 외부 상태를 바꾸지 않는다.

동일 checkout에서 Wasm·Web·Studio Kit 공통 빌드를 마친 CI는
`node scripts/package/check-create-game-package.mjs --verify-pack --skip-build`로 내부 재빌드를 생략한다.
필수 산출물·generated factory·SDK source/dist identity와 모든 package/replay 검사는 유지한다.
실제 Wasm이 만든 Native 파일 header의 Core/target fingerprint도 현재 `build.rs` 입력으로 계산한 값과
비교한다. Runtime package 검사는 packed Wasm/glue/factory/선언·metadata7개의 bytes가 검증한 workspace와
같은지 확인한다. 이 fingerprint는 compiler/flags·재현 가능한 binary나 인증을 뜻하지 않으므로 선행 공통
빌드는 유지한다. `node scripts/package/native-wasm-source-identity.mjs`는 재빌드 없이 일치 여부를 검사한다.

브라우저가 설치된 로컬 환경에서는 WebGL2 black-frame 회귀 방지를 위해 다음도 실행한다.

```bash
pnpm smoke:browser
```

Rust/Wasm 경계를 바꾼 릴리스 후보는 추가로 Rust formatting과 clippy를 확인한다.

```bash
cargo fmt --manifest-path crates/ferrum-core/Cargo.toml --all -- --check
cargo clippy --manifest-path crates/ferrum-core/Cargo.toml --all-targets -- -D warnings
```

## 릴리스 메타데이터 자동 검증

릴리스 후보는 changelog, package version, Git tag 이름이 서로 맞아야 한다. 기본 확인은 현재 저장소의 release metadata와 `CHANGELOG.md` 구조를 검증한다.

```bash
pnpm release:check
```

publish 승인 전 staged beta 후보를 검증할 때는 `private: true`를 유지한 채 다음을 실행한다.

```bash
pnpm release:candidate-check
node scripts/package/check-release-candidate.mjs --version x.y.z-beta.N --tag ferrum-web-vx.y.z-beta.N
pnpm release:local-check
```

`pnpm release:candidate-check`는 현재 root package와 네 release package의 base version, candidate beta semver, expected tag, `private: true`, `publishConfig.access: "public"`, `publishConfig.tag: "beta"`, `CHANGELOG.md`의 `Unreleased` staging section, release note template, `release:local-check`/`release:publish-check` gate 존재 여부를 확인한다. 소비자 기능 안내서, agents README, AI 기능 찾기 문서의 기준 버전과 고정 태그가 후보와 같은지도 확인한다. `--version`을 주지 않으면 `CHANGELOG.md`의 가장 최근 beta 절을 후보로 쓴다. 이 명령은 네 package의 `private: true`를 유지해야 통과한다.

`CI`의 `validate`는 `main` 대상 PR과 수동 `workflow_dispatch`에서 실행한다.
`ferrum-web-v*` 태그를 선택해 수동 실행하면 candidate metadata와 패키지 산출물, 소비자 설치·빌드(브라우저 제외)를 검증한다.
CI는 긴 브라우저 검사를 실행하지 않으므로 릴리스 전에 로컬에서 `pnpm smoke:browser-local`을 실행한다([Smoke Check](../quality/smoke-check.md#ci와-로컬-검증-차이)).
GitHub Release 배포가 기본이며, npm publish 후보에는 아래 별도 절차를 적용한다.

- publish package version은 `x.y.z-beta.N`으로 맞춘다.
- Git tag는 `ferrum-web-vx.y.z-beta.N`이며 package version과 일치해야 한다.
- `CHANGELOG.md`에 해당 release section을 기록한다.
- 명시적 npm 공개 승인 뒤 `private: false` 전환과 package별 `package:publish-check:*`를 실행한다.

실제 publish 직전에는 release metadata check와 package publish guard를 함께 실행한다.

```bash
pnpm release:publish-check
```

이 publish 직전 명령은 승인된 release branch에서 `packages/ferrum-web/package.json`이 `x.y.z-beta.N`, `private: false`, `publishConfig.tag: "beta"` 상태이고 `CHANGELOG.md`에 `## x.y.z-beta.N - YYYY-MM-DD` 섹션이 있을 때만 통과한다. `private: false` 전환, npm publish, Git tag 생성/푸시는 모두 별도 명시 승인 후에만 수행한다.

## 로컬 pack 확인

`pnpm package:check:ferrum-web`는 내부적으로 `pnpm pack`을 실행해 tarball contents를 검증한다. 전체 package 역할 분리까지 함께 확인하려면 `pnpm package:check`를 실행한다. 사람이 직접 tarball을 남겨 확인해야 할 때만 다음을 실행한다.

```bash
pnpm build:wasm
pnpm --filter @ferrum2d/ferrum-web build
mkdir -p artifacts/npm
(cd packages/ferrum-web && pnpm pack --pack-destination ../../artifacts/npm)
```

생성된 `.tgz`는 임시 소비자 프로젝트에서 설치해 import smoke를 확인한다.

```bash
pnpm add /path/to/ferrum2d-ferrum-web-0.1.0-beta.0.tgz
```

신규 소비자 코드는 목적별 public subpath를 import한다.

```ts
import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";
```

`@ferrum2d/ferrum-web` root aggregate는 기존 코드 호환 shim이며 신규 예시는 목적별 subpath를 우선한다. `@ferrum2d/ferrum-web/dist/*`, `@ferrum2d/ferrum-web/pkg/*`, `@ferrum2d/ferrum-web/src/*`, generated wasm-bindgen API는 public import 경로가 아니다.

네 package를 함께 검증할 때는 사람이 직접 임시 프로젝트를 만들기보다 다음 명령을 우선 사용한다.

```bash
pnpm package:consumer-smoke
```

이 명령은 `@ferrum2d/ferrum-web`, `@ferrum2d/studio-kit`, `@ferrum2d/create-game`, `@ferrum2d/agents`를 로컬 tarball로 pack하고, 임시 consumer project에서 tool package 설치, `create-game` template matrix 생성, agents dry-run, runtime/studio-kit tarball install, 목적별 public subpath import smoke, production build와 deploy-readiness report, generated game/placement viewer browser smoke를 한 번에 확인한다. deploy-readiness report는 생성 프로젝트의 실제 `preview` 명령을 실행해 Wasm `application/wasm` 응답을 확인한다. generated game은 가상 하위 경로에서 Wasm MIME과 Playing 상태를 확인한 뒤 완료된 renderer frame을 정확히 12개 연속 샘플링한다. draw call은 `runtime-budget-profiles.mjs`에 등록된 template별 상한과 비교하며 sprite command 뒤의 physics debug와 post-process까지 포함한 최종 renderer stats를 사용한다. WebGL2 pixel evidence는 production `preserveDrawingBuffer` 설정 없이 12번째 frame 렌더 후 같은 RAF에서 수집을 시작하고, 비어 있으면 같은 순서의 RAF에서 최대 8회까지만 재시도한다. 기본값은 `packages/create-game/templates/*` 전체이며, 좁은 확인이 필요하면 `pnpm package:consumer-smoke -- --templates minimal`처럼 실행한다.

CI에서 consumer smoke를 실행하면 성공/실패 모두 `artifacts/consumer-smoke`에 report, tarball, node_modules/dist를 제외한 tool/generated project snapshot을 남기고 `actions/upload-artifact`로 업로드한다. CI는 smoke 결과에 맞춰 `pnpm validate:consumer-smoke-report`도 실행해 `consumer-smoke-report.json` format/version/status, tarball-installed `createGameCatalog`, `requestedTemplates`와 generated template matrix, 템플릿별 checks/reports, deployment preview/subpath/runtime sampling/budget/readback evidence, tarball 존재, snapshot 정리 상태를 검증한다. passed deployment evidence는 정확히 12개 frame, 등록된 template budget profile, 1~8 범위의 `readbackAttempts`를 반드시 제공해야 한다. `pnpm smoke:consumer-smoke-report`는 초기 실패/중간 실패/오염 snapshot과 passed report의 catalog 누락/불일치, 8프레임처럼 부족한 sampling, 등록되지 않은 budget profile, 범위를 벗어난 readback evidence를 synthetic artifact로 거부하는지 별도 검증한다. 로컬에서도 같은 보존 정책을 쓰려면 다음을 실행한다.

```bash
pnpm package:consumer-smoke -- --artifact-dir artifacts/consumer-smoke
```

release 리허설 artifact 경로를 고정하려면 다음 명령을 사용한다.

```bash
pnpm release:local-check
```

이 명령은 `artifacts/consumer-smoke-release-local/consumer-smoke-report.json`을 만들고 `pnpm validate:consumer-smoke-report -- --expect-status passed`로 검증한다. 실패하면 report와 snapshot을 보존해 어느 tarball/install/build/smoke 단계가 깨졌는지 확인한다.

## 실제 publish 절차

1. `CHANGELOG.md`의 `Unreleased` 내용을 베타 버전 섹션으로 정리한다.
2. `packages/ferrum-web/package.json` version을 `0.1.0-beta.N`으로 올린다.
3. `MIT OR Apache-2.0` license metadata와 package `LICENSE` 포함 상태를 확인한다.
4. `private: true` 상태에서 배포 전 필수 검증을 모두 통과시킨다.
5. publish 후보 승인 후에만 `private: false`로 바꾼다.
6. release metadata와 publishable package guard를 함께 실행한다.

```bash
pnpm release:publish-check
```

이 명령은 `@ferrum2d/ferrum-web` 기준 changelog release section, Git tag 규칙, `private: false`, `0.1.0-beta.N` 형식 version, `beta` dist-tag 설정, 실제 pack artifact를 함께 확인한다. `@ferrum2d/studio-kit`, `@ferrum2d/create-game`, `@ferrum2d/agents` publish 후보는 각각 `pnpm package:publish-check:studio-kit`, `pnpm package:publish-check:create-game`, `pnpm package:publish-check:agents`로 별도 확인한다. companion package의 `private: false` 전환과 npm publish도 package별 명시 승인이 있어야만 진행한다.

이후 절차:

7. npm 로그인과 organization 권한을 확인한다.
8. `npm publish --access public --tag beta`를 `packages/ferrum-web`에서 실행한다.
9. Git tag는 `ferrum-web-v0.1.0-beta.N` 형식으로 만든다.
10. npm 후보는 `pnpm release:check`와 package별 publish-check 통과를 확인한다. GitHub 전용 CI는 private candidate를 검사하므로 npm 공개 검증을 대신하지 않는다.
11. [릴리스 노트 템플릿](release-notes-template.md)에 맞춰 GitHub Release 본문을 작성한다.

## GitHub generated release notes

`.github/release.yml`은 GitHub가 자동 생성하는 PR 목록을 Breaking Changes, Features, Fixes, Documentation, Maintenance, Other Changes로 분류한다. 이 분류는 초안 생성을 돕는 보조 기준이며, 최종 본문은 [릴리스 노트 템플릿](release-notes-template.md)의 Summary, Install, Highlights, Breaking Changes, Upgrade Notes, Verification, Known Limitations, Links 구조로 편집한다.

## 실패와 롤백 기준

이미 publish된 npm version은 같은 version으로 덮어쓸 수 없다. 배포 후 치명적 문제가 발견되면 기존 version 수정에 의존하지 말고 다음 순서로 처리한다.

- 문제가 있는 version을 deprecated 처리한다.
- 수정 커밋을 만든다.
- `0.1.0-beta.N+1` 새 version으로 다시 배포한다.
- 실패 원인과 사용자 영향 범위를 `CHANGELOG.md` 또는 릴리스 노트에 남긴다.
