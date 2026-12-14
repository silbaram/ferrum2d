# @ferrum2d/ferrum-web

Ferrum2D browser runtime과 WebGL2 platform layer 패키지다.

이 패키지는 Rust/Wasm core가 게임 상태, 충돌, scene update, render command 생성을 담당하고 TypeScript가 browser input, asset/audio loading, WebGL2 draw, debug overlay를 담당하는 구조를 유지한다.

## 설치

기본 배포는 GitHub Releases의 버전별 `.tgz`다. npm은 설치 도구로 사용하며 npm 레지스트리 공개는 필수가 아니다.
[AI 초기 설치 지침](https://github.com/silbaram/ferrum2d/blob/main/docs/engine/ai-agent-install.md)을 따라
선택한 릴리즈의 runtime URL을 dependency에 고정한다. 엔진 소스/Rust 빌드 도구는 게임 프로젝트에 필요하지 않다.

AI가 기능을 선택할 때는 설치된 `.agents/harness/ferrum-feature-guide.md` 또는
[AI 게임 개발 기능 안내](https://github.com/silbaram/ferrum2d/blob/main/docs/engine/ai-feature-guide.md)를 읽는다.
기능 존재 여부는 이 패키지의 버전과 공개 `.d.ts`로 확인하고, 상세 문서는 같은 release tag의 것을 사용한다.
기능 안내서는 agents 패키지가 별도로 설치하며 runtime 의존성 설치만으로 AI 지침을 생성하지 않는다.

### Vite에서 쓰기

`vite.config.ts`의 `defineConfig({ ... })`에 다음 설정을 넣는다. 이 설정이 없으면 개발 서버가 엔진을 미리 묶으면서
엔진 Wasm 주소가 HTML을 돌려주고, 게임이 `expected magic word` 오류로 시작하지 못한다. create-game 템플릿에는 이미
들어 있고 배포 빌드에는 영향이 없다.

```ts
optimizeDeps: {
  exclude: ["@ferrum2d/ferrum-web"],
},
```

배포 빌드에서 주로 내려받는 파일은 엔진 Wasm(`ferrum_core_bg*.wasm`, 수 MB)이므로 압축해서 제공한다. `dist`에는
KTX2 변환기(`basis_transcoder*`)와 worker 파일도 생기지만, 브라우저는 그 기능을 쓸 때만 내려받는다. 지우면 해당 기능이
동작하지 않는다.

## 기본 사용

```ts
import { createFerrumRuntime } from "@ferrum2d/ferrum-web/core";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
if (!canvas) {
  throw new Error("Missing #game canvas.");
}

const runtime = await createFerrumRuntime({
  canvas,
  autostart: true,
  environment: "production",
});

runtime.engine.setTextureIds({ player: 0, enemy: 0, bullet: 0 });
```

게임 규칙과 simulation state는 Rust/Wasm core가 소유한다. 앱 코드는 `createFerrumRuntime(...)`, `createEngine(...)`, `BrowserPlatformHost`, `InputManager`, `WebGL2Renderer`처럼 package entrypoint에서 export하는 API만 사용한다.

독립 `QuestLog`/`DialogueSession`/`PixelMaskTerrain` 생성 전에는 `await initializeFerrumWasm()`을 호출한다.
일반 `createEngine`/`createFerrumRuntime`은 같은 초기화를 수행한다. 이 helper의 진행/충돌 상태는 Rust가 소유하며,
최종 사용 후 소유자가 `destroy()`로 해제한다. 자세한 계약은 [Core API](https://github.com/silbaram/ferrum2d/blob/main/docs/engine/public-api/core.md)를 참고한다.

## Public entrypoints

신규 코드는 목적별 subpath를 우선 사용한다.

| Entry point | 용도 |
| --- | --- |
| `@ferrum2d/ferrum-web/core` | runtime, renderer, input/audio/asset, Physics Spec/API, 순수 2D 기하 변환 helper |
| `@ferrum2d/ferrum-web/authoring` | Scene Composition, Behavior Recipe, FSM, gameplay/physics authoring helper |
| `@ferrum2d/ferrum-web/starter-scenes` | Shooter Game Spec, starter input profile, starter scene helper |
| `@ferrum2d/ferrum-web/labs` | WebGPU, PixelMaskTerrain, lighting/material/VFX/atlas helper |
| `@ferrum2d/ferrum-web/quality` | diagnostic, runtime budget, screenshot summary, replay/report helper |
| `@ferrum2d/ferrum-web` | 기존 코드 호환용 aggregate entrypoint |

`environment: "development"`에서는 DebugOverlay가 기본 활성화되고, `environment: "production"` 또는 생략 상태에서는 기본 비활성화된다. `debug: true` 또는 `debug: false`를 명시하면 environment 기본값보다 우선한다.

1.0에서 지운 root aggregate import나 내부 `dist/*`, `pkg/*`, `src/*` import를 쓰는 프로젝트는 [Public API migration guide](https://github.com/silbaram/ferrum2d/blob/main/docs/engine/public-api/migration-guide.md)를 따라 목적별 subpath로 옮긴다.

point/body local-world 변환과 collider reference point 계산은 `core`의
`bodyLocalToWorld2D(...)`, `writePhysicsColliderWorldReferencePoints(...)` 등을 사용한다.
좌표축과 collider별 회전 규칙은 [좌표계와 2D 기하 변환](https://github.com/silbaram/ferrum2d/blob/main/docs/engine/coordinate-system.md)을 따른다.

## 패키지 산출물

npm package에는 다음 파일만 포함한다.

- `LICENSE`
- `dist`: TypeScript build output과 declaration files
- `pkg/ferrum_core.js`
- `pkg/ferrum_core.d.ts`
- `pkg/ferrum_core_bg.wasm`
- `pkg/ferrum_core_bg.wasm.d.ts`
- `pkg/package.json`
- `README.md`

## 라이선스

`@ferrum2d/ferrum-web`는 `MIT OR Apache-2.0` 듀얼 라이선스로 배포한다. package tarball에는 `LICENSE` 파일을 포함한다.

배포 후보를 만들기 전 저장소 루트에서 다음 명령을 실행한다.

```bash
pnpm package:check
```

이 명령은 Wasm package와 TypeScript dist를 생성한 뒤 실제 `pnpm pack` 결과에 필요한 파일이 포함되고 source/test/cache 파일이 빠져 있는지 확인한다.

실제 publish 직전에는 저장소 문서의 npm 베타 패키징 절차를 따르고 `pnpm package:publish-check`로 `private: false`와 beta semver 상태를 별도로 확인한다.

## 기본 2D 픽셀 퍼펙트

Scene Authoring JSON의 `display.pixelPerfect: {width: 320, height: 180}`으로 가상 해상도를 지정한다.
실제 런타임과 게임 미리보기는 정수 확대·nearest·여백을 적용하며, 편집 화면은 기존 viewport를 유지한다.
같은 객체에 `snap: true`를 추가하면 카메라 변환 후의 타일·스프라이트를 가상 픽셀에 맞춘다.
생략·false는 기존 출력이며 게임 상태·명령 ABI는 바꾸지 않는다. 회전된 객체는 원점 이동만 정렬한다.
작은 창의 축소, 포인터 변환과 opt-in 사용법은 [표시 계약](../../docs/engine/public-api/core.md#기본-2d-픽셀-퍼펙트-표시)을 따른다.


`colorManagement:"linear-srgb"`는 WebGL2와 WebGPU 모두 지원한다.
색 texture는 sRGB, normal/mask는 linear/data로 표시하고 숫자 RGB는 선형 값을 사용한다.
합성 후 최종 표시 변환을 수행하며 기본 legacy 동작은 유지한다.

Spatial `fog.height`는 기준 높이·밀도·감쇠율로 낮은 곳에 짙은 안개를 만듭니다.
`height` 생략 시 기존 선형 거리 안개를 유지하며 WebGL2/WebGPU를 지원합니다.
설정과 적분 구간의 의미는 [높이 안개 계약](../../docs/engine/data-scene-spatial.md#선택형-높이-안개)을 따릅니다.
