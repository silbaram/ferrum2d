# @ferrum2d/create-game

Ferrum2D 게임 프로젝트 생성 CLI다. 기본 배포 경로는 GitHub Releases의 설치용 tarball이다. 공개된 릴리스가 있어야 원격 설치할 수 있다. 현재 생성기와 게임 템플릿은 Node.js 24 이상이 필요하며, Rust 빌드는 필요 없다.

```bash
ferrum_cli_url="<GitHub Release의 create-game .tgz 다운로드 URL>"
npx --yes --allow-remote=root "$ferrum_cli_url" my-game
cd my-game
npm install
npm run dev
```

생성된 프로젝트는 `@ferrum2d/ferrum-web`을 dependency로 사용한다. 엔진 소스 코드를 복사하지 않고, npm package entrypoint만 import한다.


GitHub Release 전용 패키지는 `package.json.ferrumGithubRelease`에 기록된 버전/저장소를 사용한다. 생성 프로젝트의 엔진과 Studio Kit dependency, 선택형 `ferrum:agents` 명령이 같은 릴리스 URL을 사용한다. `FERRUM_INSTALL.md`에 출처를 남기며 `.npmrc`에 `allow-remote=root`를 생성해 npm 12 설치를 지원한다. 기존 `.npmrc`는 `--force`에서도 보존한다. `npm install`은 agent 파일을 만들지 않는다.

저장소의 CLI를 직접 실행할 때도 릴리스를 선택할 수 있다.

```bash
node packages/create-game/bin/create-game.mjs ../my-game --github-release 0.1.0-beta.0
```

위 버전은 예시다. `--github-release`는 정확한 `x.y.z`(1.0.0부터의 정식 버전), `x.y.z-beta.N`이나 그 앞에 `ferrum-web-v`를 붙인 tag만 받는다. `--github-repository owner/repo`로 fork를 선택할 수 있다. 릴리스 모드와 `--ferrum-version`/`--studio-kit-version`의 혼용은 거부한다. `latest` 자동 선택은 하지 않는다.

기존 source/local CLI의 `--ferrum-version` 및 `--studio-kit-version`은 유지한다. 릴리스 metadata나 옵션이 없는 source CLI는 기존 npm 범위 기본값을 사용하므로 공개 npm 패키지가 없는 동안에는 로컬 tarball 두 개를 명시해야 한다.

생성 후 출력되는 폴더 이동 명령은 공백·따옴표 등 경로 문자를 보존한다. Windows에서는 PowerShell용 `Set-Location -LiteralPath`를 안내한다.

## 기존 게임의 엔진 업데이트

이 기능이 포함된 생성기 패키지는 `ferrum-update-game` bin도 제공한다. 패키지 이름과 같은 `create-game` alias는
기존 `npx <생성기 tgz URL>`의 프로젝트 생성 동작을 유지한다.
저장소에서는 아래 명령으로 확인 후 명시적으로 적용한다.

```bash
node packages/create-game/bin/update-game.mjs --project ../my-game
node packages/create-game/bin/update-game.mjs --project ../my-game --apply
# 특정 공개 릴리스로 고정하려면 --to x.y.z 또는 --to x.y.z-beta.N
```

갱신 CLI가 포함된 릴리스에서는 `npx --yes --allow-remote=root --package="$ferrum_cli_url" ferrum-update-game --project ./my-game --apply`를 사용할 수 있다.
이 기능 이전의 tgz에는 bin이 없다. npm/pnpm만 지원하고 기존 Ferrum 패키지·출처 metadata를 같은 버전으로 맞춘다.
변경 전 package/lock과 실패 상태를 `.ferrum-updates/`에 보관하며 checksum·설치 파일 검증 실패 시 복원을 시도한다.
복구 결과가 false이거나 `active.lock`이 남으면 백업의 `result.json`을 확인하고 수동 복구한다.
설치 hook은 생략하며 agent 파일·씬·게임 코드를 자동 변경/실행하지 않는다. 완료 후 게임의 검증 명령을 실행한다.

템플릿은 `--template`으로 고른다. 현재 기본 템플릿은 `minimal`이다.

```bash
npx --yes --allow-remote=root "$ferrum_cli_url" my-game --template minimal
```

사용 가능한 템플릿:

```bash
npx --yes --allow-remote=root "$ferrum_cli_url" --list-templates
npx --yes --allow-remote=root "$ferrum_cli_url" --list-templates --json
npx --yes --allow-remote=root "$ferrum_cli_url" my-shooter --template topdown
npx --yes --allow-remote=root "$ferrum_cli_url" my-platformer --template platformer
npx --yes --allow-remote=root "$ferrum_cli_url" my-breakout --template breakout
```

- `minimal`: runtime/HUD/debug metric과 `ProjectileDefinition`/`WeaponDefinition` authoring 예제를 포함한 가장 작은 starter
- `topdown`: Game Spec 기반 Top-down Shooter starter
- `platformer`: built-in platformer scene starter
- `breakout`: built-in Breakout scene과 runtime metric을 사용하는 arcade block breaker starter

이 네 템플릿은 Ferrum2D public API와 검증 루프를 바로 실행하기 위한 시작점이다. `platformer`와 `breakout`은 built-in scene hook을 사용하는 starter이며, 범용 level editor나 장르 전용 제작 툴을 제공한다는 뜻은 아니다. 새 장르를 만들 때는 `minimal` 또는 가장 가까운 starter에서 시작해 Scene Composition, Behavior Recipe, Physics Spec, runtime adapter를 조합한다.

`--list-templates --json`은 agent가 template별 `sceneAuthoring`, `gameplayReplay`, `runtimeGameplayReplay` 지원 상태를 읽을 수 있는 machine-readable catalog를 출력한다.

`minimal` 템플릿은 public `compileWeaponProfiles(...)`와 `behaviorRecipeCommandsForEntity(...)` 경로로 `standard`, `piercing`, `bounce` projectile profile을 컴파일한 뒤 built-in player에 적용한다. 또한 기본 템플릿의 `public/scene-authoring.json`은 `SceneComposition` + `BehaviorRecipe` fixture를 제공하고, `ferrum:authoring-report`가 public `resolveSceneAuthoringDocument(...)`와 `applySceneBehaviorRecipes(...)` helper로 envelope, scene instance handle, behavior command 연결을 검증한다. 브라우저에서 `?profile=piercing` 또는 `?profile=bounce` query를 붙이면 같은 Rust core 수정 없이 다른 projectile behavior를 확인할 수 있다.

생성된 프로젝트에는 AI agent-first 개발용 하네스 명령이 포함된다.

```bash
npm run ferrum:check
npm run ferrum:asset-report
npm run ferrum:asset-validate
npm run ferrum:report
npm run ferrum:validate
npm run ferrum:studio
npm run ferrum:authoring-report
npm run ferrum:apply-placement-patch -- placement.patch.json --dry-run
npm run ferrum:replay-report
npm run ferrum:runtime-replay-report
npm run ferrum:runtime-replay-recipe
npm run pack:textures
npm run ferrum:smoke
npm run ferrum:deploy-report
npm run preview
```

`npm run ferrum:check`는 project/spec validation, asset validation, Scene Authoring report, gameplay/runtime replay와 production build를 순서대로 실행하는 기본 진입점이다. `ferrum2d.consumer.check.report` JSON의 `failedStep`, diagnostic code, `nextCommand`로 첫 실패를 요약하며, 상세 진단 명령은 그대로 유지한다. `npm run ferrum:report`는 `format: "ferrum2d.consumer.project.report"`, `version`, `ok`, `project`, `recommendedCommands`, `reports`, `errors`를 가진 JSON envelope를 출력한다. `project`에는 package name, `@ferrum2d/ferrum-web` dependency, `@ferrum2d/studio-kit` dependency, template file 존재 여부, internal import 검사, `project.deployment` 정적 웹 배포 계약과 template별 `runtimeInputs`가 들어간다. `runtimeInputs`는 gameplay 구성 source와 `starter-scenes` 구현, Scene Authoring source와 적용 여부, browser bootstrap source를 구분한다. `npm run ferrum:smoke`는 생성 프로젝트에서 `ferrum:validate`와 production build를 함께 실행하는 기본 gate다. `npm run ferrum:deploy-report`는 production build를 실행한 뒤 `dist/index.html`, HTML 및 정적으로 판별 가능한 `fetch`/module URL/CSS의 상대 asset 참조와 참조 파일을 가상 하위 HTTP 경로에서 검사한다. `<base>` 요소는 지원하지 않으며, 상대 literal `fetch(...)`가 있는 빌드는 HTML entry가 모두 같은 디렉터리에 있어야 한다. 이어서 생성 프로젝트의 실제 `preview` 명령을 임시 localhost 포트에서 실행해 index 응답과 Wasm `application/wasm` MIME을 확인한다. 생성된 `README.md`는 build/preview/정적 호스팅 절차와 `file://` 비지원 사유를 함께 안내한다.

모든 템플릿은 공통 asset scaffold를 포함한다. `public/assets/texture-atlas.input.json`은 raw sprite dimension metadata를 기록하는 시작점이고, `public/assets/audio.manifest.json`과 `public/assets/localization.manifest.json`은 sound manifest와 Game Spec localization 연결 상태를 agent가 읽는 시작점이다. `npm run pack:textures`는 public subpath entrypoint의 `packTextureAtlas(...)`, `textureAtlasDocumentToShooterAtlas(...)`, `resolveShooterGameSpec(...)` helper로 deterministic atlas JSON인 `public/assets/atlas.json`을 생성하며 `public/game.json`이 있으면 `atlas.frames`에 병합한다. 이 helper는 frame 위치와 UV metadata를 만드는 authoring 단계 도구이고, 실제 PNG 합성/trimming/rotation pipeline은 아직 템플릿에 포함하지 않는다. `npm run ferrum:asset-report`는 dependency import 없이 현재 asset scaffold, atlas metadata, Game Spec 존재 여부를 machine-readable JSON으로 출력한다. `npm run ferrum:asset-validate`는 `@ferrum2d/ferrum-web/core`, `@ferrum2d/ferrum-web/authoring`, `@ferrum2d/ferrum-web/starter-scenes`, `@ferrum2d/ferrum-web/labs`에서 필요한 helper를 import해 audio/localization/Game Spec asset metadata를 검증한다.

`ferrum:authoring-report`는 template별 `public/scene-authoring.json`을 public authoring API로 검증하고 placement instance, behavior binding, runtime handle evidence를 machine-readable report로 출력한다. generated Placement Viewer는 선택·이동·추가·rename/remove와 Visual/Collider/Layer, 기존 Behavior Recipe reference를 patch/handoff로 내보내며 recipe 본문은 agent/spec 소유로 남긴다. flat instance는 legacy transform patch를 유지하고 fragment include occurrence는 patch v2 `updateResolvedTransform`으로 world transform을 include-local `instanceTransforms`에 저장해 sibling occurrence를 보존한다. 생성 runtime의 `src/ferrum-built-in-scene-authoring.ts`는 첫 Playing frame과 명시적 reset 뒤에 `applyBuiltInSceneAuthoringDocument(...)`를 호출해 Scene Authoring 위치와 Behavior Recipe를 built-in entity handle에 적용한다. generic Data Scene visual/collider 적용은 별도 Data Scene runtime 계약이며, health/lifetime/pickup-despawn/collision-despawn처럼 scene-owned entity 수명을 깨뜨릴 수 있는 command는 preflight에서 거부한다. gameplay replay fixture와 update 명령은 template contract drift를 계속 검증한다. report는 prefab과 instance가 직접 가진 `props.components`도 검사해 오타를 적힌 위치(`sceneComposition.prefabs.<id>...`)로 알려주고, `placementAuthoring.objectDefinitions[]`에 prefab별 사용 수와 자기 components를 가진 instance(`ownComponentsInstances`)를 싣는다. `npm run ferrum:apply-placement-patch -- <patch.json> [--dry-run]`은 `ScenePlacementPatch`를 장면 파일에 병합하고 같은 검사를 통과할 때만 쓰며, 결과를 `ferrum2d.consumer.placement-patch.report`로 출력한다.

`pnpm package:check:create-game`은 shared generated placement viewer module set, deploy readiness script/README, 대표 export, public package import 경계, tarball 포함 여부와 generated Handoff action state 및 grouped Selected Inspector guard를 검증한다. `pnpm smoke:create-game-template-reports`는 실제 preview HTTP/MIME 정상 경로와 잘못된 Wasm MIME/절대 runtime asset 경로 음성 계약을 함께 검증한다. `pnpm package:consumer-smoke`는 생성 프로젝트를 가상 하위 경로에서 열어 Wasm MIME, Playing 상태, 엔티티·sprite·render command 수와 배경색 외 WebGL2 픽셀을 확인한다. draw call은 완료된 renderer frame 12개의 최대값을 template별 runtime budget profile과 비교해 physics debug와 post-process 비용까지 포함하며, validator도 정확히 12프레임과 등록된 profile만 허용한다. WebGL2 pixel은 production `preserveDrawingBuffer` 설정 없이 12번째 frame 뒤 같은 RAF에서 읽기 시작하고 빈 경우 최대 8회까지 같은 순서의 RAF에서 재시도한다. placement viewer production build와 Selected Inspector/Handoff/Project Assets/ObjectDefinition/Behavior Binding smoke도 실행한다.

별도 runtime replay regression gate가 필요한 consumer project는 `scripts/ferrum-runtime-replay.mjs`를 사용한다. 네 템플릿은 public `createEngine(...)`의 기본 Native backend와 deterministic `requestAnimationFrame` shim으로 게임을 실행한다. 지정 frame에서 pause한 뒤 `createNativeGameFileSession(...).capture()`의 전체 파일 SHA256·byteLength를 `custom.nativeRuntime`에 보존하고, scene과 프로젝트별 JSON 상태를 함께 비교한다. Capture와 resume 초기화가 simulation clock을 더 진행시키면 실패한다.

`topdown`은 `public/game.json`과 `resolveShooterGameSpec(...)` 결과도 포함한다. `platformer`와 `breakout`은 각각 public `usePlatformerGame()`·`useBreakoutGame()`으로 boot하고 장르별 설정을 `custom.platformer`·`custom.breakout`에 보존한다. Native 실행 상태를 legacy Shooter JSON snapshot으로 대체하지 않는다.

`npm run ferrum:runtime-replay-recipe`는 시간 간격, seed/input sequence, capture frame과 canonical/excluded state를 출력한다. 의도한 runtime behavior나 설치 SDK 변경을 확인한 뒤 `npm run ferrum:update-runtime-replay-fixture`로 기준을 갱신한다. Native hash는 빌드 식별값을 0으로 쓴 비교용 저장(`captureForComparison()`)으로 계산하므로, 게임 상태가 같으면 SDK·엔진 빌드가 바뀌어도 기준이 그대로다. 이 harness는 공개 `/core`·`/quality`·필요한 `/starter-scenes`만 사용하며 generated Wasm binding이나 `dist/*`·`pkg/*`·`src/*` 내부 import를 사용하지 않는다.

AI agent/skill/command 템플릿은 별도 패키지로 명시적으로 설치한다.

```bash
npm run ferrum:agents
```

## 도트 제작 검증

도트 작업은 `.agents/skills/ferrum-consumer-pixel-art/SKILL.md`를 참고한다. `public/assets/pixel-art.profile.json`을 두면 기존 `ferrum:asset-validate`와 `ferrum:check`가 도트 PNG도 검사한다.
명시적으로 요구하려면 `npm run ferrum:asset-validate -- --profile pixel-art`를 사용한다. 파일이 없으면 실패한다.

```json
{
  "format": "ferrum2d.consumer.pixel-art-profile",
  "version": 1,
  "scale": 3,
  "filter": "nearest",
  "palette": ["#00000000", "#ffffffff"],
  "assets": [{"source": "public/assets/hero.png", "tileWidth": 16, "tileHeight": 16}]
}
```

실제 파일·색상·배율을 적는다. 최대64자산, 프로필64 KiB, PNG 한 변2048px·16 MiB·비인터레이스 RGBA8를 지원한다.
일반 파일과 프로젝트 안의 심볼릭 링크를 읽으며 FIFO 같은 특수 파일·검사 중 교체된 파일은 진단한다.
경로와 열린 파일의 동일성을 검사하지만, 검증 중 프로젝트 루트·상위 폴더를 악의적으로 계속 교체하는 환경의 보안 sandbox는 아니다.
팔레트는1~256개 `#RRGGBBAA`이며 자산별 `palette`로 대체할 수 있다. 투명 RGB까지 실제 픽셀과 대조한다.
기본은 PNG 치수가 tile 치수의 배수인지 검사한다. 여백 atlas는 자산별 `atlas:{padding:1,extrude:1,frames:[{x:1,y:1,width:16,height:16}]}`로 content rect를 지정한다.
정수 rect·범위·중첩·타일 치수·실제 가장자리 복제 픽셀을 확인한다. padding은 각 rect 사방의 예약 여백이며 PNG 밖으로 나가거나 다른 rect의 예약 여백과 겹치면 실패한다. 팔레트 검사는 content rect 안만 대상으로 한다.
프로필의 정수 scale(1~16)·nearest 선언은 제작 의도다. 실행 중 renderer 설정을 읽지 않으므로 report의 `runtimeVerified`는 false이며 실제 게임은 별도 `ferrum:smoke`와 화면 비교로 확인한다.
오류는 JSON report의 `assetPipeline.reports[]`에 `FERRUM_PIXEL_*` 코드와 경로로 기록되고 종료코드는1이다. 원본·PNG·manifest를 수정하지 않는다.
