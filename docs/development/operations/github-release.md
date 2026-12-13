# GitHub Release 기반 게임 개발 환경 배포

Ferrum2D는 npm 레지스트리에 공개하지 않고 GitHub Releases의 설치용 `.tgz` 파일을 `npx`/`npm install`로 사용하는 배포 경로를 제공한다. **로컬 묶음 준비와 원격 Release 공개는 별개다.** 아래 명령의 버전은 설치할 공개 릴리스 또는 준비할 새 후보에 맞춰 지정한다.

## 버전 형식

릴리스 버전은 beta `x.y.z-beta.N`이거나, 1.0.0부터 정식 `x.y.z`다. tag는 `ferrum-web-v<버전>`이다. beta는 GitHub pre-release로,
정식 버전은 일반 release로 공개한다. 정식 버전은 같은 base의 beta보다 새 버전으로 비교한다(`1.0.0` > `1.0.0-beta.3`).
`rc` 같은 다른 접미사는 받지 않는다. npm 경로는 계속 beta만 다룬다(`publishConfig.tag: "beta"`, `latest` 공개는 별도 승인 범위).

정식 버전을 이해하는 생성기·업데이트·Studio는 `1.0.0-beta.1`부터 들어 있다. 그 이전 beta를 설치한 사용자는 먼저 그 이후의 beta로
업데이트한 뒤 정식 버전으로 업데이트한다. 이전 도구는 정식 버전 release를 목록에서 건너뛴다.

## 게임 개발자 설치 흐름

환경만 설치할 때는 [AI 에이전트용 초기 설치](../../engine/ai-agent-install.md),
예제 게임을 생성할 때는 [개발자 퀵스타트](../../engine/developer-quickstart.md)를 따른다.
릴리스 묶음의 `INSTALL.md`가 해당 버전의 명령·패키지 이름·URL 기준이다.
사용자는 엔진 source나 Rust/wasm-pack 없이 설치용 tarball을 사용할 수 있다.

현재 source 생성기는 engine/Studio Kit를 같은 정확한 릴리스에 고정하고
`ferrumGithubRelease`, `FERRUM_INSTALL.md`, 직접 URL 설치용 `.npmrc`를 생성한다.
`ferrum:agents`는 명시적으로 실행하는 선택형 설치이며 `postinstall`로 지침을 쓰지 않는다.
기존 `.npmrc`는 `--force`에서도 덮어쓰지 않는다. lockfile을 관리하고 재설치에는 해당 package manager의 고정 설치를 사용한다.

이미 공개한 beta.9 이하의 생성기는 당시 이름을 사용한다. 현재 source CLI로 과거 릴리스의
새 `studio-kit` 파일을 만들어 낼 수 없으므로, 과거 버전 설치에는 해당 릴리스의 생성기와 안내를 사용한다.

## CLI 호환 계약

GitHub Release용으로 준비한 생성기 tarball은 자신의 `ferrumGithubRelease` metadata를 읽어 자동으로 릴리스를 선택한다. 저장소의 source CLI에도 다음 옵션을 사용할 수 있다.

```bash
ferrum_release_version="<Studio Kit 패키지를 포함한 공개 릴리스의 정확한 beta 버전>"
node packages/create-game/bin/create-game.mjs ../my-game \
  --github-release "$ferrum_release_version" \
  --github-repository silbaram/ferrum2d
```

`--github-release`는 `x.y.z`, `x.y.z-beta.N`이나 그 앞에 `ferrum-web-v`를 붙인 tag만 받는다. `latest`, 버전 범위, URL은 받지 않는다. `--github-repository`는 `owner/repo` 형식이다. 생성기 package의 embedded metadata는 자신의 package version/tag와 일치해야 한다. 릴리스 모드와 개별 `--ferrum-version`/`--studio-kit-version` override를 섞으면 디렉터리를 생성하기 전에 실패한다.

릴리스 metadata/옵션이 없는 source CLI는 기존 registry 범위 기본값을 유지한다. npm 미공개 상태에서 source CLI를 사용하는 기존 로컬 tarball 경로는 두 dependency를 명시해야 한다.

## 배포자 로컬 준비

소비자 기능 안내서, agents README와 AI 기능 찾기 문서의 기준 버전과 고정 링크를 후보 버전으로 갱신한다. 후보 검사에서 세 문서와 태그가 일치해야 한다.

엔진을 빌드할 수 있는 Rust stable, Wasm target, wasm-pack, Node.js 24 이상과 pnpm 환경에서 실행한다.

```bash
ferrum_candidate_version="<준비할 새 x.y.z-beta.N 또는 x.y.z 버전>"
pnpm install
pnpm release:candidate-check --version "$ferrum_candidate_version"
pnpm test:github-release
pnpm release:github:prepare -- --version "$ferrum_candidate_version"
```

기본 출력은 `artifacts/github-release/ferrum-web-v<버전>/`다. `--output <새 디렉터리>`와 fork용 `--repository owner/repo`를 지원한다. 이미 존재하는 출력 디렉터리는 덮어쓰지 않는다.

준비 명령은 Wasm/runtime/Studio Kit build와 네 package 검사를 실행한다. 이미 같은 소스에서 검증한 경우에만 `--skip-build --skip-package-check`를 사용할 수 있으며 생략 사실은 manifest에 기록된다. source package는 모두 `private: true`이고 같은 base version이어야 한다. 임시 staging 복사본의 버전만 요청한 beta로 바꾸므로 tracked package version, lockfile, Git tag, npm 레지스트리는 수정하지 않는다.

| 산출물 | 내용 |
| --- | --- |
| `ferrum2d-ferrum-web-<버전>.tgz` | JS/타입 선언/빌드된 Wasm과 runtime 에셋 |
| `ferrum2d-studio-kit-<버전>.tgz` | Studio Kit 공통 작성 UI/helper |
| `ferrum2d-create-game-<버전>.tgz` | 릴리스 출처 metadata를 포함한 생성기·템플릿 |
| `ferrum2d-agents-<버전>.tgz` | consumer AI 지침 설치 CLI·템플릿 |
| `release-manifest.json` | package/version/URL/크기/SHA-256, source commit/dirty 여부, 실행한 준비 검사 |
| `SHA256SUMS` | 네 설치 패키지의 SHA-256 |
| `INSTALL.md` | 이 버전에 맞춘 설치 명령 |

자동 제공되는 GitHub Source code.zip/tar.gz는 설치용 패키지가 아니다. 위 네 `.tgz`를 릴리스 Assets로 제공해야 한다.

## 엔진과 Studio 앱 분리 준비

`@ferrum2d/studio-kit` tarball은 공통 helper다. 독립 실행하는 전체 UI는 `apps/studio-desktop`의 Tauri 설치 파일로 제공한다. 엔진 SDK는 게임 프로젝트에 설치하고, Studio 앱은 OS에 설치한다. Studio는 같은 릴리스의 미리보기 엔진을 내장한다.

제품명은 **Ferrum2D Studio**이며 보조 라이브러리는 **Studio Kit**다. 출시 전 명칭을 정리해
`--component studio`, `--studio`, `ferrum2d-studio-*`, `studio-updater-*`를 사용한다.
설치 식별자는 `com.ferrum2d.studio`이며 MSI는 Studio 제품명에서 생성하는 upgrade family를 사용한다.
기존 제품명 설치본과의 호환 경로·별칭은 제공하지 않는다. 현재 사용 중인 게임 프로젝트와 배포된 데스크톱 설치본이 없다.

이미 공개한 beta.9 이하의 SDK Assets는 당시의 `authoring-viewer` 이름을 유지한다. 새 `studio-kit` 패키지와
Studio 경로는 이번 소스로 준비하는 다음 릴리스부터 적용된다. 이전 릴리스의 URL을 새 이름으로 치환하지 않는다.
SDK의 `release-manifest.json`은 package 목록으로 이름을 식별한다. 통합 distribution manifest는
`studioManifests` 필드로 바뀌어 version 2를 사용하며, Studio native manifest는 별도 `ferrum2d.studio-release.bundle` v1이다.

위에서 지정한 `ferrum_candidate_version`으로 로컬 후보를 준비한다. 아직 공개하지 않은 새 beta 버전을 사용한다.

```bash
# 빌드 없이 버전·출력·현재 OS·필요 도구 확인
pnpm release:distribution:prepare -- --version "$ferrum_candidate_version" --plan

# SDK와 동반 도구 네 tgz: 기존 release:github:prepare 계약 유지
pnpm release:distribution:prepare -- --version "$ferrum_candidate_version" --component engine

# 현재 OS의 Studio 설치 파일
pnpm release:distribution:prepare -- --version "$ferrum_candidate_version" --component studio --no-sign

# SDK + 현재 OS 설치 파일 + 통합 manifest/체크섬/안내
pnpm release:distribution:prepare -- --version "$ferrum_candidate_version" --component all --no-sign
```

기본 component는 `all`이다. 기본 출력은 `artifacts/distribution/ferrum-web-v<버전>/engine`, `studio-<OS>-<arch>`, `all`이다. `--output <새 디렉터리>`, `--repository owner/repo`를 지원하며 기존 파일·디렉터리·심볼릭 링크는 덮어쓰지 않는다. tag/Release/npm publish와 업로드는 실행하지 않는다. 각 component를 별도로 준비한 뒤 합쳐도 된다.

Actions의 Studio 빌드는 `--component studio --engine-bundle <검증한 SDK 묶음 디렉터리>`를
사용한다. 같은 커밋의 새 체크아웃에서 이 옵션을 쓰면 SDK tarball의 JavaScript와 Wasm을
그대로 내장하며, 설치 파일에 사용한 tarball과 Wasm의 SHA-256을 Studio manifest에 기록한다.
SDK를 직접 빌드하는 경우에만 Wasm target과 wasm-pack이 필요하다.

```bash
ferrum_bundle_dir="artifacts/distribution/ferrum-web-v${ferrum_candidate_version}"
pnpm release:distribution:assemble -- \
  --engine "$ferrum_bundle_dir/engine" \
  --studio "$ferrum_bundle_dir/studio-linux-x64" \
  --output "$ferrum_bundle_dir/combined"
pnpm release:distribution:verify -- --bundle "$ferrum_bundle_dir/combined"
```

다른 OS에서 만든 결과도 `--studio <디렉터리>`를 반복해 합친다. release 저장소·버전·tag·source commit이 같아야 하며 중복 OS/arch, 누락 파일, checksum 불일치, 경로 이탈은 거부한다. 기존 엔진의 `release-manifest.json`과 `SHA256SUMS`는 네 tgz 전용으로 보존한다.

| 추가 산출물 | 내용 |
| --- | --- |
| `ferrum2d-studio-<버전>-windows-<arch>.exe` | Windows NSIS 설치 파일 |
| `ferrum2d-studio-<버전>-linux-<arch>.deb` | Linux Debian 계열 설치 패키지(패키지 이름 `ferrum2d-studio`) |
| `ferrum2d-studio-<버전>-macos-<arch>.dmg` | macOS 설치 이미지 |
| `studio-manifest-<OS>-<arch>.json` | native target, installer SHA-256, 내장 frontend의 SDK Wasm 일치 검사, 수동 검증 대기 상태 |
| `STUDIO_SHA256SUMS-<OS>-<arch>`, `STUDIO_INSTALL-<OS>-<arch>.md` | 개별 뷰어 체크섬·설치 안내 |
| `distribution-manifest.json` | SDK·OS별 뷰어 manifest와 안내 파일 전체의 크기·SHA-256 목록 |
| `DISTRIBUTION_SHA256SUMS`, `DISTRIBUTION_INSTALL.md` | 통합 manifest 자신까지 포함한 체크섬과 분리 설치 안내 |

### Native 빌드 조건

현재 OS의 x64/arm64 Rust host를 사용하며 CI도 각 OS에서 직접 빌드한다. Node.js 24 이상, pnpm 10.8, Rust stable과 [Tauri OS별 필수 도구](https://v2.tauri.app/start/prerequisites/)가 필요하다. Windows는 MSVC C++ build tools와 WebView2 환경, macOS는 Xcode command line tools가 필요하다. Linux Debian/Ubuntu 예시는 다음과 같다.

```bash
sudo apt-get install pkg-config libwebkit2gtk-4.1-dev libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

스크립트는 Linux GTK/WebKitGTK와 native Rust host를 먼저 확인한다. 누락 시 Wasm 빌드나 출력 생성 전에 실패하며 OS 패키지를 자동 설치하지 않는다. Wasm/SDK 빌드 → 기존 Pixelforge 로고의 native icon 생성 → 임시 config의 beta 버전으로 Tauri release build → 새 installer와 frontend Wasm 확인 순서로 진행한다. source package/Cargo/Tauri 버전은 바꾸지 않는다. 기존 installer를 이번 빌드의 결과로 재사용하지 않는다.

`--no-sign`은 검토용 unsigned 빌드다. 생략하면 기존 플랫폼 signing 설정을 사용하지만 스크립트가 서명·notarization을 검증하지는 않는다. 빌드 성공은 native GUI 성공을 의미하지 않으므로 manifest에 `nativeGui: "not-run"`, `signing: "not-verified"`와 [desktop 수동 release gate](https://github.com/silbaram/ferrum2d/blob/main/apps/studio-desktop/README.md)를 남긴다. 실제 설치·project/file picker·저장/재열기·asset protocol·handoff·interactive canvas와 OS별 서명 상태를 공개 전에 별도로 확인한다.

`--skip-engine-build`, `--skip-engine-package-check`는 이미 같은 소스에서 수행한 엔진 검사를 재사용할 때만 사용한다. 생략 사실은 기존 엔진 manifest에 기록되며 Studio native build는 생략하지 않는다. dirty source도 준비는 가능하지만 통합 manifest에 보존한다. 공개 후보는 커밋한 깨끗한 소스에서 다시 준비한다.

설치한 Studio에서 **파일 → 프로젝트 열기…**(Open Project…)로 게임 폴더를 선택하면 `public/scene-authoring.json`과 `public/assets`를 사용한다. SDK/Node/Rust는 Studio 실행을 위해 따로 설치하지 않아도 된다. 게임의 임의 `main.ts`/HUD를 자동 실행하는 기능은 아니며, 실제 게임 실행은 해당 게임 프로젝트의 실행 명령을 사용한다.

## 버전 확인과 업데이트

Studio의 **도움말 → 버전 및 업데이트**는 앱/내장 엔진과 게임 프로젝트 SDK를 따로 표시한다.
GitHub `/releases/latest`는 beta를 제외하므로 공개 release 목록을 최대 5페이지 조회하고 exact 버전(정식과 beta)을 숫자로 비교한다.
draft·source archive·단순 Git push는 새 버전으로 선택하지 않는다. API 제한/오프라인은 오류를 표시하며 설치를 시작하지 않는다.

프로젝트 갱신은 [create-game의 CLI](https://github.com/silbaram/ferrum2d/blob/main/packages/create-game/README.md)로도 실행할 수 있다.
기존 Ferrum runtime/studio-kit/generator/agents dependency만 같은 릴리스 URL로 고정하고,
생성기 metadata 없이 공식 SDK tgz URL을 직접 설치한 게임도 정확한 URL에서 출처를 복원한다.
`release-manifest.json`과 tgz의 크기/SHA-256 및 설치된 package 파일을 대조한다.
기존 표준 `ferrum:agents` 명령은 URL만 맞추며 사용자 agent 템플릿은 덮어쓰지 않는다.
custom command·혼합 lock·workspace/file/git 의존성은 수동 처리를 요구한다.
`package.json`과 lock은 `.ferrum-updates/<시각-id>/`에 보관하고 `result.json`에 복원 성공 여부를 남긴다.
실패 중의 metadata도 `failed-*`에 남기며 외부 package 변경은 덮어쓰지 않는다.
package manager 설치 hook을 생략하므로 실제 게임 검증과 migration은 갱신 후 별도로 수행한다.
같은 프로젝트에서 npm/pnpm을 동시에 실행하지 않는다. 비정상 종료로 `active.lock`이 남으면 백업과 설치 상태를 먼저 확인한다.

Studio 자동 업데이트는 `studio-updater-<OS>-<arch>.json` 채널을 사용한다.
**운영자가 별도로 관리하는** Tauri updater 키가 필요하다. 키 생성·원격 secret 등록·릴리스 공개는 준비 스크립트가 수행하지 않는다.

```bash
# FERRUM_UPDATER_PUBLIC_KEY: base64 minisign public-key document
# TAURI_SIGNING_PRIVATE_KEY / TAURI_SIGNING_PRIVATE_KEY_PASSWORD: Tauri signing environment
pnpm release:distribution:prepare -- --version "$ferrum_candidate_version" --component studio --with-updater
```

준비할 새 버전을 사용한다. `--with-updater`는 Studio 제품명·설치 식별자를 검사하고, 필수 키가 없으면 빌드 전에 실패한다.
앱 updater는 공식 `silbaram/ferrum2d` 저장소를 사용한다. fork의 signed updater 준비는 거절하며 별도의 앱 배포 설정이 필요하다.
Tauri의 `--no-sign`은 updater 서명도 생략하므로 두 옵션의 조합은 거부한다.
현재 OS의 installer에 더해 Linux `.AppImage`, macOS `.app.tar.gz`, Windows installer `.exe`와 `.sig`,
`studio-updater-<linux|macos|windows>-<x64|arm64>.json`을 같은 release에 첨부할 수 있게 준비한다.
metadata는 정확한 version·Tauri platform key·고정 GitHub release artifact URL·signature를 포함한다.
통합 assembler는 updater 파일/체크섬/metadata 일치를 검증한다. SDK manifest의 네 tgz 계약은 유지한다.
앱 버전·공개키와 frontend release version은 임시 config/env로 주입하며 source 버전/키를 바꾸지 않는다.
키와 맞지 않거나 변조된 파일은 설치 시 공식 updater에서 거절한다.
업데이트 서명은 Windows/macOS code-signing/notarization을 대신하지 않으며 기존 native release gate도 유지한다.

수동 workflow에서 `include_studio`와 `signed_updates`를 함께 켜면 위 환경변수와 같은 이름의
repository secrets를 읽어 OS별 자료를 준비한다. 서명된 업데이트 자료가 필요한 후보만 `signed_updates=true`를 사용한다.
서명 자료도 통합 묶음에 포함된다. 같은 실행에서 `attach_to_draft`를 선택하면 이 묶음을 초안에 첨부한다.

최초에는 이 기능과 올바른 공개키가 들어간 앱을 직접 설치해야 한다. 그 이후 더 높은 버전의 signed artifact로
갱신할 수 있다. Linux `.deb`는 AppImage 자동 교체 경로를 사용하지 않으므로 수동 재설치한다.
Tauri는 Debian 패키지 이름을 제품명에서 만들어 `ferrum2-d-studio`가 되므로, 준비 스크립트가 `dpkg-deb`로
`Package: ferrum2d-studio`로 바꾸고 beta.10의 이전 이름을 `Replaces`/`Conflicts`로 대체한다. 파일 내용은 바꾸지 않는다.
키 없는 개발 앱/브라우저/미지원 OS에는 설치 버튼을 활성화하지 않는다.
공개할 릴리스에 대상 OS의 signed updater 자료가 실제로 포함됐는지 확인한다. SDK tarball만으로 앱 업데이트 자료를 대신하지 않는다.
[Tauri updater](https://v2.tauri.app/plugin/updater/)와 [GitHub release API](https://docs.github.com/en/rest/releases/releases)의 계약을 따른다.

## 검증과 CI

```bash
pnpm smoke:github-release-install -- --bundle-dir "artifacts/github-release/ferrum-web-v${ferrum_candidate_version}"
pnpm package:consumer-smoke -- --skip-build --skip-package-check --artifact-dir artifacts/consumer-smoke-github-release
pnpm validate:consumer-smoke-report -- --report artifacts/consumer-smoke-github-release/consumer-smoke-report.json --artifact-dir artifacts/consumer-smoke-github-release --expect-status passed
```

HTTP 설치 smoke는 SHA-256을 확인하고 localhost에서 네 패키지의 다운로드/302 redirect를 제공한다. 실제 tarball의 생성기를 `npx <tarball-url>`로 실행해 원래 GitHub dependency URL을 먼저 검증한 후 테스트용 origin으로만 치환한다. `npm install`, lock integrity, `npm ci`, 명시적 agent 설치, `ferrum:check`, production build와 preview/Wasm MIME을 검증한다. 보고서는 묶음 디렉터리의 `github-install-smoke-report.json`이며 `liveGithubDownloadVerified: false`를 명시한다. 검증 시작 시 이전 성공 보고서를 무효화하고, manifest 파싱·파일 누락·checksum 실패도 `status: "failed"`와 오류로 기록한다. 릴리스 정보를 해석하지 못하면 `release: null`이며, 네 파일의 무결성 검증을 모두 통과했을 때만 `checks.bundleIntegrity: true`를 기록한다. 개별 설치 명령은 5분으로 제한하고 시간 초과 시 하위 프로세스까지 종료한다. 실제 GitHub 접근 권한/공개 여부를 검증한 결과로 해석하면 안 된다.

전체 consumer smoke는 기존 source 패키지를 사용해 네 템플릿의 게임 실행과 경량 Studio까지 검사한다. 릴리스 metadata에 의한 네 템플릿 URL 생성은 `test:github-release`에서 별도로 검증한다.

**Actions → Prepare GitHub Release assets → Run workflow**에서 배포할 소스와 정확한 베타 버전을 지정한다.

| 실행 옵션 | 결과 |
| --- | --- |
| 기본값 | SDK를 빌드하고 HTTP 설치와 게임 템플릿 4종을 검사한다. Actions 실행 화면에서 검토용 파일을 받을 수 있다. |
| `include_studio` | 검증된 SDK를 각 OS의 Studio에 내장하고 Windows·Linux·macOS 설치 파일을 만든다. 통합 묶음은 Actions의 `distribution-candidate`에 있다. |
| `attach_to_draft` | Studio 빌드를 포함한다. 모든 검사 성공 후 같은 버전의 GitHub Release 초안을 만들거나 이어서 첨부한다. 실행 요약에서 초안 링크를 연다. |
| `signed_updates` | Studio를 포함하는 실행에서 서명된 업데이트 데이터도 준비한다. |

초안 첨부 작업만 `contents: write` 권한을 사용한다. 첨부 전 배포 묶음의 저장소·버전·커밋과
깨끗한 소스 상태, SDK 및 세 OS 설치 파일의 체크섬을 검사한다. 각 Studio는 같은 SDK tarball과
Wasm을 사용한다. macOS 설치 파일의 아키텍처는 해당 runner의 native Rust host를 따른다.
Actions가 만든 검토용 설치 파일의 실제 GUI와 OS 서명 상태는 공개 전 OS별로 확인한다.

업로드가 중단되면 같은 Actions 실행에서 **Re-run failed jobs**를 선택해 검증된 묶음을 다시 사용한다.
크기와 SHA-256이 일치하는 기존 첨부 파일은 재사용하고 누락분만 보낸다. GitHub가 기록한 전체
파일 목록·크기·해시가 일치해야 작업이 성공한다. 이름이나 내용이 충돌하면 해당 초안에서 파일을
확인한다. 예를 들어 GitHub가 미완료 업로드를 빈 파일로 남겼다면 초안에서 해당 파일을 제거한 뒤
같은 작업을 재시도한다. 이미 공개한 버전을 갱신할 때는 새 베타 버전을 사용한다.

## 실제 공개와 업데이트

초안에서 SDK 네 tarball, Windows `.exe`·macOS `.dmg`·Linux `.deb`, 설치 안내와 체크섬을 확인한다.
기존 `ferrum-web-v<버전>` 태그가 있으면 배포 소스와 같은 커밋이어야 한다. 새 초안은 빌드한 커밋 SHA를
대상으로 한다. [릴리스 노트](release-notes-template.md)를 작성하고 승인 후 **Publish release**를 누르면
사용자가 **Releases → 해당 버전 → Assets**에서 내려받을 수 있다. SDK만 제공하는 경우에는 기존
준비 묶음의 네 tarball과 manifest·체크섬·설치 안내를 같은 커밋의 prerelease에 첨부한다.

공개 후에는 `INSTALL.md`의 실제 URL을 빈 디렉터리에서 실행해 프로젝트 생성·설치·게임 검증을 다시 확인한다. 공개한 버전의 파일을 교체하는 대신 새 beta 버전을 만든다. 업데이트 시 게임 `package.json`의 engine/viewer URL, `ferrum:agents` URL, 출처 metadata를 같은 릴리스로 함께 변경한 뒤 `npm install`과 `ferrum:check`를 실행한다.
