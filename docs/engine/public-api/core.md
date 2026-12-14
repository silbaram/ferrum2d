# Core Runtime Public API

`@ferrum2d/ferrum-web/core`는 Ferrum2D의 stable runtime entrypoint다. 게임 실행,
WebGL2 renderer, asset/audio/input, physics runtime, snapshot, buffer decoder를
사용할 때 이 subpath를 우선 import한다.

```ts
import {
  createFerrumRuntime,
  createEngine,
  createRenderer,
  WebGL2Renderer,
  AudioManager,
  GAME_STATE_CODE,
  gameStateName,
  resolvePhysicsSpec,
  bodyLocalToWorld2D,
  writePhysicsColliderWorldReferencePoints,
  captureGameStateSnapshot,
} from "@ferrum2d/ferrum-web/core";
```

공개 엔진 타입은 generated Wasm의 `Symbol.dispose` 선언에 필요한 `ESNext.Disposable` 타입 라이브러리를
함께 참조한다. ES2022·DOM consumer의 strict 검사에서도 별도 `lib` 추가나 `skipLibCheck`가 필요하지 않다.
이는 타입 선언의 의존성이며 런타임의 엔진 해제는 기존 `destroy()` 계약을 따른다.

## 독립 native helper 초기화

`initializeFerrumWasm(module?: BufferSource | WebAssembly.Module): Promise<void>`는
world·renderer 없이 Wasm 모듈만 준비한다. `/core`에서 export한다.
브라우저 기본 호출은 package의 Wasm URL을 로드하고, headless/custom host는 bytes나 컴파일된 모듈을 전달한다.
반복 호출은 초기화된 모듈을 재사용하며 게임 상태를 초기화하지 않는다.

```ts
import { initializeFerrumWasm } from "@ferrum2d/ferrum-web/core";
await initializeFerrumWasm();
// 이제 QuestLog, DialogueSession, PixelMaskTerrain을 동기 생성할 수 있다.
```

일반 `createEngine`/`createFerrumRuntime` 흐름에서는 별도로 호출할 필요가 없다.
`createFerrumRuntime({dialogue: {graph}})`가 생성한 session은 runtime 종료/초기화 실패 시 해제한다.
외부 `dialogue.session`을 주입한 경우에는 호출자가 해제한다.

## 현재 JSON 에셋 조회

`AssetLoader.getJsonAsset(name)`와 `BrowserPlatformHost.getJsonAsset(name)`는 현재 로드된 JSON 값을 반환한다.
`loadAssets()`가 반환한 `json[name]`과 같은 객체이며 추가 다운로드나 복사는 하지 않는다. 파일 복원으로
adopt한 JSON도 같은 getter로 읽는다. 아직 로드되지 않았거나 release한 이름은 `undefined`다.
반환 타입은 `unknown`이므로 앱의 데이터 규격으로 검사한 뒤 사용한다. 반환 객체를 수정하면 다음 파일 저장에도
그 현재 값이 반영된다. Loader/host 해제 뒤 조회는 오류다. 사용자 정의 `AssetHost`의 이 getter는 선택 기능이다.

## Native 게임 파일

`createNativeGameFileSession`은 Native 상태와 SDK 작성 정보·변수·자원을 파일로 저장하고 새 Engine으로 복원한다.
`capture → prepare → commit`으로 새 대상을 준비·검증한 뒤 전환하고, 실패하면 기존 세션을 유지한다.
공개 타입·같은 빌드 정책·platform adapter와 한도는 [Native 게임 파일](native-game-files.md)을 따른다.

## 기본 2D 픽셀 퍼펙트 표시

```ts
const runtime = await createFerrumRuntime({
  canvas,
  dataScene: document,
  pixelPerfect: { width: 320, height: 180, snap: true, background: [0, 0, 0] },
});
const presentation = runtime.renderer.pixelPerfectPresentation?.();
```

`PixelPerfectOptions`는 flat 2D의 가상 해상도다. WebGL2/WebGPU에서 스프라이트·노멀·조명·지원 후처리를
가상 크기로 그린 뒤 nearest로 한 번 확대한다. 물리 canvas(CSS×DPR)에 들어가는 가장 큰 정수 배율을 쓰고
나머지는 불투명 RGB 여백으로 채운다. 홀수 여백은 오른쪽/아래가 1픽셀 더 클 수 있다.
한 변은 정수 1~2048, 전체는 최대 1,048,576픽셀이다. 잘못된 치수·RGB·알 수 없는 필드는 오류다.
가상 화면보다 작은 창은 nearest fit으로 축소하며 `integerScale: false`다.
브라우저 CSS transform·페이지 확대·OS 합성 이후까지 물리 픽셀의 정수 배율을 보장하지 않는다.

- `createRenderer`·직접 renderer 생성·`createFerrumRuntime`의 `pixelPerfect`는 기본 표시 설정이다.
  shared/backend 옵션을 함께 주면 동일한 값을 사용해야 한다. 충돌은 context 연결 전에 거부한다.
- 씬의 `display.pixelPerfect`가 runtime 기본값보다 우선한다. `false`는 해제하고 생략하면 기본값을 사용한다.
  `transition`/`reapply` 시 함께 갱신하며 문서 적용 실패 시 이전 표시로 복귀한다.
  native viewport는 문서 적용 성공 후 변경하므로 검증 실패가 기존 bounded/follow 카메라를 재배치하지 않는다.
  복원 자체도 실패하면 오류의 `cause`에 원래 적용 오류, `displayRollbackError`에 복원 오류를 보관한다.
  이 경우 오류 메시지에 두 원인이 표시되며 호출자는 renderer를 복구하거나 다시 생성해야 한다.
- `renderer.setPixelPerfect(options | false | undefined)`는 프레임 사이에 호출한다.
  `pixelPerfectPresentation()`은 불변 설정·가상/물리 크기·왼쪽 위 기준 표시 영역·배율을 반환한다.
  비활성 상태에서는 `undefined`다. 동기 타깃 준비 실패 시 이전 설정·화면·할당을 유지한다.
  WebGPU 장치 복구에서도 마지막 성공 설정을 유지한다.
- `resolvePixelPerfectOptions`, `resolvePixelPerfectPresentation`, `pixelPerfectPointToViewport`는 GPU 없이
  동일 설정과 표시 영역, canvas CSS 좌표의 가상 픽셀 변환을 제공한다. 여백 좌표는 clamp하지 않고 `inside: false`다.
- runtime은 포인터를 논리 viewport 좌표로 변환한 뒤 `inputTransform`에 전달하고, 여백의 `mouseLeft`를 끈다.
  키보드·게임패드·가상 버튼은 유지한다. `InputManager.snapshot({pointerPrimaryEnabled: false})`는 물리 포인터만 제외한다.
  `actionSnapshot`/입력 context를 직접 소비하는 앱은 자체 영역 가드를 적용해야 한다.
- `createDataSceneView(..., {pixelPerfect})` 또는 `view.setPixelPerfect(...)`는 renderer와 native viewport를 함께 바꾼다.
  `pointerToWorld`/`screenToWorld`/`worldToScreen`은 표시 영역·DPR·zoom·groundYScale을 반영한다.
  직접 canvas 이벤트로 이동 명령을 보내는 앱은 helper의 `inside`를 먼저 확인한다.
- `viewportSize()`는 가상 크기/scene zoom이다. 표시 확대 배율과 카메라 zoom은 서로 다른 값이다.
- 선택 `snap: true`는 이미 카메라 변환된 스프라이트·타일·bitmap text·파티클의 화면 좌표를 가상 픽셀에 맞춘다.
  생략·`false`는 기존 연속 좌표 출력을 유지하며, boolean 이외의 값은 오류다. 가상 해상도를 켜는 것만으로 스냅을 켜지 않는다.
  WebGL2/WebGPU의 색상·노멀 패스가 같은 정렬을 사용하고 추가 draw나 명령 버퍼 복사 없이 처리한다.
  축 정렬 사각형은 양쪽 경계를 `floor(가상 픽셀 좌표 + 0.5)`로 반올림한다. 소수 zoom에서도 인접 타일의 경계를 맞추며,
  크기가 정수 픽셀로 표현되지 않으면 화면상 폭/높이가 최대 1픽셀 달라지거나 아주 작은 요소가 사라질 수 있다.
  회전된 sprite·투영된 지면 그림자는 원점 이동만 정렬해 회전·투영 모양을 유지한다. atlas UV/padding은 변경하지 않는다.
  렌더링에 전달된 camera shake와 material offset도 정렬 대상이다. 광원·물리 debug 좌표와 시뮬레이션·충돌·replay는 연속 좌표를 유지한다.
  화면 경계를 넘을 때는 한 픽셀씩 이동하며 모든 소수 이동에서 이미지가 고정되는 옵션은 아니다.
  포인터/world helper는 연속 좌표를 왕복하므로 실제 sprite 테두리와 반올림 차이가 날 수 있다.
  `renderToTexture`는 캡처 고유 viewport를 사용하며 화면 스냅을 적용하지 않는다.

custom renderer는 `setPixelPerfect`와 `pixelPerfectPresentation` capability를 함께 제공해야 한다.
저수준 `applyDataSceneAuthoringDocument`는 renderer를 소유하지 않으므로 표시를 자동 변경하지 않는다.
`spatial`과 flat pixel-perfect를 동시에 활성화할 수 없다. HD-2D는 기존 `spatial.environment.pixelArt`를 사용한다.
WebGPU는 `fade`·`bloom`·`crt`·`vignette`·`glitch`·`pixelArt` 후처리를 지원하며,
`linear-srgb`에서도 같은 WebGPU backend로 합성·최종 표시를 수행한다.

최종 확대 비용은 `RendererStats.presentationPassCount: 1`과 `drawCalls`에 포함한다.
가상 타깃의 GPU 메모리는 `resourceStats().textureBytes`에 포함하며 CSS/DPR resize만으로 커지지 않는다.
픽셀 퍼펙트 모드의 최종 출력 alpha는 두 backend 모두 1이다. 활성 프레임 없이 `renderPostProcess`를 반복 호출해도 출력·fade·비용이 누적되지 않는다.
이때 인자로 전달한 새 후처리 설정은 다음 프레임에 사용한다.
WebGL2에서 후처리/색 관리가 필요하면 별도 가상 출력 타깃을 사용한다. 해제/재설정은 기존 타깃을 재사용하거나 정리한다.

## 월드 화면 맞춤

```ts
const runtime = await createFerrumRuntime({
  canvas,
  dataScene: document,
  fit: { width: 640, height: 384 },
});
const view = runtime.dataScene!.view;
const world = view.pointerToWorld({ x: event.clientX, y: event.clientY });
```

`SceneFitSpec`은 평면 Data Scene에서 화면에 맞출 월드 사각형이다. 씬의 `display.fit`으로 런타임 기본값을
덮어쓸 수 있고, `false`로 해제할 수 있다. [문서 형식과 검증](../data-scene-authoring.md#월드-화면-맞춤).

- 씬을 적용하거나 `reapply`·`transition`하면 사각형의 중심에 카메라를 둔다. 배율은 CSS 캔버스 폭과 높이에
  사각형이 들어가는 가장 큰 균일 배율이며 0.0001~10,000 범위로 제한한다. 비어 있는 여백은 렌더러 배경색으로 보인다.
  사각형 바깥쪽에 보이는 장면 내용도 그린다.
- 캔버스 크기 변화에서는 배율만 갱신하고 카메라의 추적·경계 설정을 유지한다. 숨겨져 크기가 0인 동안에는
  배율 갱신을 미루고, 다시 보이는 크기로 바뀔 때 맞춘다. 적용 실패 시 이전 표시와 카메라 설정을 복원한다.
  WebGPU 장치가 손실되거나 복구 중이면 크기 변경을 보류하고 복구가 끝날 때 최신 캔버스 크기를 사용한다.
  런타임이 일시 정지 중일 때도 적용된다.
- 맞춤이 활성화된 상태에서 `view.setZoom`을 호출해도 다음 크기 변화나 씬 적용 때 맞춤 배율이 다시 적용된다.
  맞춤을 해제하면 zoom을 1로 되돌린다. 처음부터 맞춤을 쓰지 않는 씬은 기존 카메라와 zoom 설정을 사용한다.
- `runtime.dataScene.view`는 맞춤 여부와 관계없이 제공되며 씬을 다시 적용하거나 전환해도 같은 객체다.
  좌표 변환은 현재 렌더러 배율과 카메라를 읽는다. 직접 `createDataSceneView`를 호출하는 경로는 기존 초기 설정 동작을 유지한다.
- 맞춤을 사용하는 custom renderer의 `setViewportZoom`은 현재 캔버스 크기에 맞게 표시를 갱신해야 한다.
  저수준 `applyDataSceneAuthoringDocument`는 씬 문서의 표시 설정을 검증하고 보존한다. 화면 맞춤은 브라우저 런타임이 적용한다.

## 도트 후처리

`postProcess`의 `pixelArt` 패스는 WebGL2/WebGPU에서 RGB 채널별 포스터라이즈·4×4 Bayer 디더링·
정수 행 스캔라인을 적용한다. 확대 전에 렌더 타깃의 좌상단 픽셀을 기준으로 계산하므로
`pixelPerfect`를 함께 쓰면 CSS 크기·DPR이 변해도 같은 가상 픽셀 패턴을 유지한다.
픽셀 퍼펙트가 꺼져 있으면 물리 렌더 픽셀 기준이며 DPR에 따라 패턴의 CSS 크기가 달라진다.

```ts
const runtime = await createFerrumRuntime({
  canvas,
  dataScene: document,
  pixelPerfect: { width: 320, height: 180 },
  postProcess: {
    kind: "pixelArt",
    levels: 8,
    dither: 0.5,
    scanlineIntensity: 0.15,
  },
});
// 설정 변경은 프레임 사이에 수행한다. provider를 사용하면 provider의 반환값을 변경한다.
runtime.renderer.setPostProcess?.(false);
```

| 설정 | 범위 · 기본값 |
| --- | --- |
| `levels` | 채널별 단계 수, 정수 2~256 · 기본 8 |
| `dither` | 양자화 임계값에 더하는 ordered dither 강도, 0~1 · 기본 0 |
| `scanlineIntensity` | 위에서 센 홀수 행의 RGB 감쇠, 0~1 · 기본 0 |

`{ pixelArt: { ... } }` shorthand와 기존 순서 있는 pass 배열을 지원한다. shorthand는 다른 효과 뒤에 적용한다.
`[{ kind: "pixelArt", levels: 4 }, { opacity: 0.25 }]`는 양자화 후 fade를 적용하며, 순서를 바꾸면 결과도 달라진다.
잘못된 수치·정수가 아닌 단계 수는 오류다. 직접 pass에는 `kind`와 해당 효과의 필드만, shorthand에는 해당 효과의 필드만 허용한다.
예외적으로 기존 `fade` shorthand의 `kind: "fade"`도 허용한다. 알 수 없는 필드·`kind: null`·`color: null`은 오류이고,
`enabled`는 boolean만 받는다. `enabled: false`도 내부 설정을 검증한 후 비활성화한다.
`{ levels: 4 }`처럼 도트 설정에서 `kind`를 빠뜨리면 오류이며 검정 fade로 대체하지 않는다.
기존 기본 fade `{}`는 계속 유효하다. `false`·`undefined`는 전체 후처리를 해제하고,
`pixelArt: false`는 해당 shorthand만 해제한다. `levels: 256`도 명시적인 8-bit 양자화 패스이며 해제와 다르다.

효과는 렌더된 RGB에 적용하고 pass 입력의 alpha를 보존한다. 원본 PNG·팔레트·노멀맵은 수정하지 않는다.
`fade`의 opacity도 색상 혼합 강도이며 장면의 alpha를 늘리지 않는다. `fade`와 `pixelArt`를 어느 순서로 조합해도
WebGL2·WebGPU 모두 입력의 투명도를 유지한다.
`linear-srgb`에서는 premultiplied linear RGB를 straight sRGB로 변환해 양자화·감쇠한 뒤 원래 작업 공간으로 복귀한다.
따라서 이 패스의 단계/디더는 표시 색상 기준이며 기존 bloom 등 linear 연산과 구분한다.
계산 입력은 실제 8-bit 프레임버퍼다. 특히 반투명·여러 pass에서는 중간 저장 반올림이 양자화 임계값을 넘을 수 있으므로,
같은 효과를 두 번 적용한 결과가 한 번의 결과와 같다고 보장하지 않는다.
픽셀 퍼펙트의 최종 확대 출력은 기존처럼 불투명하다. 레터박스는 효과 적용 대상이 아니다.

패스 하나당 `postProcessPassCount: 1`, `postProcessDrawCalls: 1`이며 최종 확대는 별도 `presentationPassCount`다.
WebGPU는 타깃 복사를 위한 scratch texture 하나를 재사용한다. 같은 크기의 반복 설정/프레임은 texture·buffer·pipeline을
다시 만들지 않는다. 해제하면 선택적 자원을 해제하며 장치 복구는 마지막 성공 설정을 다시 적용한다.
WebGL2는 기존 fullscreen 타깃을 재사용한다. 원본을 읽는 WebGPU copy 비용은 draw 횟수에 포함되지 않는다.

WebGPU는 기존 `bloom`·곡면 `crt`·`vignette`·`glitch`도 같은 설정과 순서로 지원한다.
`pixelArt`는 정확한 texel을 읽고 나머지 네 효과는 선형 보간으로 장면을 샘플한다.
Bloom의 `threshold: 1`은 밝은 영역 추가를 끄며, vignette의 `radius: 0`은 화면 전체에 일정한 색 혼합을 적용한다.
양수 `softness`가 float32에서 너무 작아 비네트의 안팎 경계가 같아지면 해당 반경에서 선명하게 전환한다.
정확히 `softness: 0`이면 기존처럼 비네트 패스를 비활성화한다.
Bloom의 `intensity`/`radius`, CRT의 `curvature`/`chromaticAberration`, glitch의 `intensity`/`chromaticAberration`은
0~3.4028234663852886e38, glitch의 `seed`는 ±3.4028234663852886e38 범위다.
이를 넘는 수치는 JavaScript에서 유한하더라도 GPU float32로 전달할 수 없어 설정 단계에서 거절한다.
비활성 설정에도 같은 검증을 적용하며 실패하면 이전 효과와 자원을 유지한다.
CRT는 휘어진 중심 좌표의 alpha를 사용하고 화면 밖을 불투명 검정으로 채운다. Glitch는 이동한 중심 좌표의 alpha를 사용한다.
두 효과의 가장자리 alpha가 원래 위치와 같지는 않다. 효과를 가상 해상도에 적용하면 CRT도 확대 전 행을 기준으로 계산한다.

Glitch는 양쪽 backend에서 같은 float32 seed 비트와 32-bit 정수 hash를 사용한다. 이에 따라 기존 WebGL2의
삼각함수 hash 기반 줄무늬와 무늬가 달라진다. 같은 seed의 반복과 seed 복귀는 동일한 결과를 낸다.
WebGL2 fullscreen 계산은 WebGPU와 맞춰 highp를 사용한다. legacy 모드의 기존 sprite alpha 혼합은 유지하므로,
반투명 sprite의 효과 적용 전 입력 alpha 자체가 backend마다 다를 수 있다. 후처리는 각 입력의 alpha 계약을 따른다.
`linear-srgb`는 WebGL2와 WebGPU 모두 제공한다.
이 API는 게임 코드의 runtime 설정이며 Data Scene 저장 필드나 에디터 UI를 추가하지 않는다.
Top-down Shooter의 기존 `postProcessing`도 같은 resolver를 사용하므로 JSON 스키마에서 선택적 `pixelArt`를 허용한다.
위 수치 범위의 기존 설정은 그대로 유효하며 생략하면 동작이 바뀌지 않는다.
명시적 타입 `PixelArtPostProcessPassInput`, `ResolvedPixelArtPostProcessPass`와 resolver는 `@ferrum2d/ferrum-web/authoring`에서 제공한다.

## Runtime 생성

| API | 계약 |
| --- | --- |
| `createFerrumRuntime(...)` | canvas, assets, renderer, input, audio, engine loop를 묶은 browser runtime을 만든다. |
| `createEngine(...)` | Wasm `Engine`과 platform provider를 직접 연결할 때 사용한다. |
| `createRenderer(...)` | WebGL2 또는 WebGPU renderer를 만들고 callback으로 fallback 정보를 전달한다. |
| `WebGL2Renderer` | 기본 renderer 구현체다. Rust render command buffer만 소비한다. |
| `AudioManager` | browser audio channel, BGM/SFX/UI와 위치 음향 voice를 담당한다. |

`FerrumRuntime`은 browser app에서 권장되는 상위 wrapper다. 더 세밀한 제어가 필요하면
`createEngine(...)`으로 `FerrumEngine`을 직접 만들 수 있다.
`createFerrumRuntime({ dataScene })`은 `ferrum2d.consumer.scene-authoring`
문서를 startup 단계에서 `applyDataSceneAuthoringDocument(...)`로 적용하고,
`runtime.dataScene` handle을 통해 적용 결과와 `transition(...)`/`reapply(...)` 경로를 제공한다. 게임 파일을 연 뒤에는 새 Engine의 런타임에서 `reconnectDataScene()`으로 변수와 인스턴스 핸들을 연결한다. [Native 게임 파일](native-game-files.md#복원된-data-scene에서-이어-하기)
handle의 `variables`는 현재 문서에 선언된 Data Scene 변수만 읽고 쓸 수 있다. `reapply(...)`는
동일 이름·동일 타입의 global 값을 유지하고 scene 값을 다음 문서의 default로 초기화한다. 검증 실패 시
현재 document/result/variable store와 인자 없는 다음 reapply의 기준 문서는 마지막 성공 상태를 유지한다.

```ts
const startup = new AbortController();
const runtime = await createFerrumRuntime({
  canvas,
  dataScene: document,
  assets: { textures: { hero: "/assets/hero.png" } },
  assetLoadOptions: { concurrency: 4 },
  onAssetProgress: progress => loadingOverlay.update(progress),
  signal: startup.signal,
  rendererPreference: "webgpu",
  onRendererFallback: ({ reason }) => console.info(reason),
});
```

- `assets`는 렌더러 준비 뒤 엔진 생성과 함께 읽는다. 둘 다 끝나면 Data Scene, 물리 프로필 순서로 적용한다.
  `runtime.assets`로 로딩 결과를 읽을 수 있다. manifest를 생략하면 이 속성은 없다.
- `signal`은 시작이 끝나기 전에 적용된다. 이미 취소됐거나 시작 중 취소하면 `AbortError`로 거절하고
  런타임이 만든 자원을 정리한다. 생성이 끝난 뒤의 abort는 무시하며, 호출자가 `runtime.destroy()`로 정리한다.
- 에셋 로딩이나 엔진 생성이 실패하면 첫 오류로 거절하고 같은 방식으로 정리한다. 둘 다 실패해도 처리되지 않은
  promise 거절을 남기지 않는다. 취소·실패 때 주입한 renderer·engine·에셋 호스트는 정리하지 않는다.
- 캔버스 크기 감시는 시작이 성공한 뒤 연결하고, 시작 중 바뀐 크기는 반환 전에 한 번 반영한다.
  시작 실패·취소나 `runtime.destroy()` 뒤에는 렌더러의 `resize()`를 호출하지 않는다.
- `runtime.rendererBackend`는 실제 백엔드인 `"webgl2"` 또는 `"webgpu"`를 반환한다. 주입한 렌더러가 SDK의
  `WebGL2Renderer`·`WebGPURenderer`가 아니면 `"custom"`이다.
- `hud`와 `ui`의 기본 글꼴은 시스템 글꼴 목록이다. 한글 글꼴이 없는 기기(Linux 기본 설치, headless 캡처)에서는 한글이 □로 보인다.
  한글을 쓰는 게임은 `ui: { theme: { font: "13px/1.35 'My Font', sans-serif" } }`처럼 웹 글꼴을 지정한다.
- 반환 타입은 옵션에 따라 좁혀지지 않는다. `dataScene`을 넘겨도 `runtime.dataScene`은 선택 타입이고 `rendererBackend`에는
  `"custom"`이 남는다. 옵션의 `inputTransform`·`onFrame`이 `runtime`을 참조해도 타입이 순환하지 않게 하려는 선택이다.
  시작 직후 `if (!runtime.dataScene) throw ...`처럼 한 번 확인한다.
  `onRendererFallback`은 런타임이 렌더러를 만들 때 `createRenderer`의 callback으로 전달하며, 기존 경고 출력은 그대로 유지한다.
- 초기 씬을 적용하기 전에 런타임이 시작 자원을 준비한다. 초기 문서에 `kind: "primitive"` 도형이 있으면
  `DATA_SCENE_PRIMITIVE_TEXTURES`의 흰 도형 텍스처를 아직 등록되지 않은 것만 만들어 둔다. 나중에 도형 문서로 바꾸는
  게임은 `loadDataScenePrimitiveTextures(runtime.engine)`를 먼저 부른다.
- `spatialModels: { [id]: SpatialModelAsset }`은 초기 씬 전에 `engine.registerDataSceneSpatialModel`로 등록하고,
  렌더러에 `preloadSpatialModels`가 있으면 GPU 준비까지 기다린다. 엔진이 거절한 모델은 `runtime.spatialModels.<id>` 오류로
  시작을 거절한다. `spatialModelPreparer`는 기본으로 넘기지 않는다. WebGPU 공간 씬의 모델 검증은 호출자가 고른다.
- 렌더러에 `prepareFlatLighting`이 있으면 `flatLightingPreparer`의 기본값이 그 렌더러다. `profile: "lit"` 문서를
  초기 문서로 바로 쓸 수 있고 `transition`·`reapply`에도 같이 쓴다. `FerrumRuntimeRenderer`는 선택 capability
  `preloadSpatialModels`와 `prepareFlatLighting`을 가진다.

`createRenderer(canvas, { preferred: "webgpu", spatial })`의 선택 공간 spec은 context 결정 전에
지원 요구사항을 검사한다. `createFerrumRuntime({ dataScene })`는 초기 문서의 요구사항도 전달한다.
미지원 요청·GPU 준비 오류는 WebGL2로 fallback하며, 이미 canvas가 연결된 뒤의 오류는 전파한다.
공간 point/sun 그림자·normal·DOF를 포함한 지원 범위와 모델 preload는 [WebGPU 공간 경로](../data-scene-spatial.md#webgpu-공간-경로)를 따른다.

`FerrumRuntimeRenderer`는 특정 renderer 클래스의 상속을 요구하지 않는 구조적 계약이다.
기본 동작에는 `render`, `renderCommands`, `resize`, `viewportSize`, `stats`, `destroy`,
ID 기반 `loadTexture`를 제공한다. 디버그 라인·모델 준비·픽셀 마스크·조명·후처리·GPU 진단은 선택 capability다.
프레임 소비자는 그리기 method만 사용하며 asset 로딩·canvas resize·renderer 수명을 관리하지 않는다.
요청한 디버그 라인 또는 공간 geometry를 지원하지 않으면 frame clear 전에 명시적 오류를 반환한다.
외부에서 주입한 renderer의 수명은 호출자가 소유하며 `runtime.destroy()`로 해제하지 않는다.
런타임이 엔진과 렌더러를 생성한 경우, `runtime.pause()` 중에 캔버스의 표시 크기가 바뀌어도 마지막 프레임을 유지한다. 재개할 때 최신 크기를 적용한다.

`releaseCanvasContext: true`는 런타임이 렌더러를 만드는 전용 캔버스에만 쓸 수 있다. 주입한 렌더러와 함께 지정하면 시작 전에 오류로 거절한다.
종료 또는 시작 실패·취소 시 렌더러 자원을 정리한 뒤 WebGL2의 `WEBGL_lose_context` 확장이 있으면 컨텍스트를 잃게 하고, WebGPU는 캔버스 구성을 해제한다.
기본값은 `false`이며 캔버스 컨텍스트가 유지된다. 컨텍스트를 해제한 캔버스는 다시 쓰지 않고 새 런타임에 새 캔버스를 제공한다.
렌더러를 직접 소유한 호출자는 `destroy()` 뒤 선택 capability인 `releaseContext()`로 전용 캔버스를 해제할 수 있다.
기본 생성 경로와 `createRenderer()`의 구체 반환형은 유지한다.
직접 backend 기능을 쓰던 consumer는 [custom renderer 이전 방법](migration-guide.md#custom-renderer-계약-이전)을 따른다.

선택 `Renderer.isRenderReady()`가 false이면 runtime은 해당 프레임의 visual provider 평가·GPU 타이밍·렌더 제출을 건너뛴다.
Rust update와 `onFrame`/overlay/profiler 흐름은 계속되고 renderer 통계는 0으로 보고된다.
메서드가 없으면 기존처럼 준비된 renderer로 취급한다. 복구 후에는 최신 provider 값을 다시 평가하며,
반복 primitive 설정의 캐시는 setter가 성공한 뒤에만 갱신한다. provider나 setter의 일반 오류를 숨기지는 않는다.

## 실행 중 Data Scene 개체 갱신

씬 문서를 다시 적용하지 않고 적용된 개체 하나를 바꾸는 저빈도 명령이다. 다른 개체의 handle과 상태는 그대로다.
상태는 Rust가 가지며 TypeScript는 따로 들고 있지 않는다. 매 프레임 많은 개체를 움직이는 용도가 아니다.

| API | 하는 일 |
| --- | --- |
| `engine.updateDataSceneSprites(updates)` | handle마다 위치(`x`/`y`), 보이기(`visible`), `rotationRadians`, 크기(`width`/`height`), 기준점(`originX`/`originY`), `tint`(렌더 색 [r, g, b]), `opacity`를 바꾼다. |
| `engine.dataSceneSpriteState(handle)` | 진단용으로 보이기·회전·크기·기준점·색·불투명도를 읽는다. |
| `engine.setDataSceneCollisionTiles(column, row, width, height, tiles)` | Data Scene 격자(`physics.collisionTilemap`)의 사각형 영역을 바꾼다. 충돌과 그림이 같이 바뀐다. |
| `runtime.dataScene.updateSprites(updates)` | 위 스프라이트 갱신을 인스턴스 id(`instance`)나 handle(`entity`)로 보낸다. `tint`에 sRGB `#RGB`·`#RRGGBB`를 쓰면 씬의 색 관리를 따른다. |
| `runtime.dataScene.addInstances(instances, { fragment })` / `removeInstances(ids)` | 그림만 있는 인스턴스를 실행 중인 씬에 더하거나 뺀다. |
| `runtime.dataScene.authoringDocument()` | 마지막으로 적용·편집한 작성 문서의 사본. JSON 진행 저장의 `authoringDocument`로 쓴다. |
| `updateDataSceneSpriteAnimations`의 `speed`, `direction` | 개체마다 재생 배율(0..64)과 방향을 바꾼다. [애니메이션 재생 빠르기와 방향](../data-scene-presentation.md#재생-빠르기와-실행-중-방향) |

- 스프라이트 갱신은 batch 전체가 원자적이다. 형식 오류는 diagnostic을 던지고, 없는·오래된·중복 handle이나 몸체가 있는
  개체의 위치는 false로 거절하며 아무것도 바꾸지 않는다. 몸체가 있으면 `setPhysicsBodyPosition`으로 옮긴다.
  짝(`x`/`y`, `width`/`height`, `originX`/`originY`)은 같이 넘긴다. 한 번에 16384개까지 받는다.
- 숨긴 스프라이트는 개체·몸체·애니메이션이 그대로 돌고 그리기와 지면 그림자만 멈춘다.
- 위치를 옮기면 Data Scene 길 찾기 장애물도 다시 맞춘다.
- `tiles`는 사각형 전체를 채우는 id 하나나 `width * height`개의 행 우선 id다. id는 0(빈 칸)이거나 문서의
  `definitions`에 있어야 한다. 격자 밖 칸, 없는 id, native 지형 검사 실패는 false이며 기존 격자를 그대로 둔다.
- 더하기·빼기는 몸체와 충돌체가 없고 문서의 다른 곳(동작 레시피, 조명, 규칙 등)이 이름으로 가리키지 않는 인스턴스만
  받는다. 빼는 인스턴스는 조각이 직접 나열한 것이어야 한다. 공간 문서, `instanceHandleRegistry`를 쓰는 씬은 거절한다.
  텍스처는 더하기 전에 불러 둔다. 조건에 맞지 않으면 아무것도 바꾸지 않고 오류를 던진다.
- `reapply`는 문서대로 다시 만든다. 스프라이트 갱신은 사라지고, 더하기·빼기로 바뀐 문서는 다음 reapply의 기준이 된다.
- 저장: native checkpoint와 native 게임 파일은 World 전체를 저장하므로 위 갱신이 모두 들어간다. JSON
  `DataSceneProgressSnapshot`은 문서가 정한 진행만 담아, 스프라이트 갱신·격자 칸·재생 배율과 방향을 담지 않는다.
  더하기·빼기 뒤 JSON 진행은 `authoringDocument()`를 문서로 쓴다. gameplay replay는 JSON 진행을 비교하므로
  이 갱신 때문에 어긋나지 않는다. 같은 입력에 같은 명령을 보내는 것은 게임 코드의 몫이다.

## 에셋 묶음 로딩과 취소

`AssetLoadOptions`는 core에서 제공한다. `FerrumEngine.loadAssets`, `AssetLoader.loadAssets`,
`BrowserPlatformHost.loadAssets`의 세 번째 인자로 전달한다.

초기 Data Scene에서 이름으로 텍스처를 참조하면 `createFerrumRuntime({ assets, assetLoadOptions, onAssetProgress, signal, dataScene })`로
씬 적용 전에 등록할 수 있다. 로딩은 런타임의 에셋 호스트를 사용하며, `assetLoadOptions`의 묶음 설정과 시작 `signal`을 함께 전달한다.
프로파일러를 켜면 시작 로딩 진행률도 기록한다. 주입한 에셋 호스트와 그 안에 로딩된 자원은 호출자 소유다.

```ts
const controller = new AbortController();
const loading = runtime.engine.loadAssets({
  textures: { hero: "/assets/hero.png", village: "/assets/village.png" },
  sounds: { hit: "/assets/hit.wav" },
  json: { level: "/assets/level.json" },
}, progress => loadingOverlay.update(progress), {
  concurrency: 4,
  signal: controller.signal,
});

// 화면을 떠나거나 로딩을 취소할 때 controller.abort()를 호출한다.
try {
  await loading;
} catch (error) {
  if (!(error instanceof Error) || error.name !== "AbortError") throw error;
}
```

- `concurrency`는 묶음당 정수 1~16이며 기본값은 1이다. texture/sound/JSON이 같은 상한을 공유한다.
  기존 두 인자 호출의 순차 처리는 유지한다. 병렬 작업의 ID 예약은 manifest 시작 순서이며,
  `onProgress`는 성공한 항목의 완료 순서로 증가한다. 수치는 byte 전송률이 아닌 완료 항목 비율이다.
- `signal` 취소 또는 첫 실패 시 대기 항목은 시작하지 않고 진행 중 작업에 취소를 전파한다.
  첫 오류를 보존하며 시작된 작업이 정리된 뒤 reject한다. 취소 이후 진행률/성공 결과는 발행하지 않는다.
  이미 취소된 signal은 빈 manifest에서도 `AbortError`로 거절하며 초기 progress도 발행하지 않는다.
- `textureOptions[name].signal`과 묶음 signal은 함께 적용한다. 해당 texture의 취소도 묶음 실패로 처리한다.
  `preloadAssetManifest(manifest, { concurrency, signal, ... })`는 묶음 signal로 실제 fetch를 취소하며,
  preload 자체는 GPU 업로드나 audio decode를 하지 않는다.
- **부분 성공 계약**이다. 이미 로딩된 자원, 예약 ID, 저장된 cache는 자동 rollback하지 않는다.
  중단 전에 시작한 cache 쓰기는 완료될 수 있다. ID만 존재하는 상태를 로딩 성공으로 해석하지 않는다.
  필요한 자원 해제는 `releaseAssets`/owner의 해제 API로 수행하고 같은 manifest로 재시도할 수 있다.
- `AudioManager.loadSound`와 `AudioAssetLoader.load`도 세 번째 인자 `{ signal }`을 받는다.
  AudioManager의 같은 ID 재요청, `evictSound`, `destroy`는 진행 중 요청을 취소한다.
  Web Audio decode 자체는 중단할 수 없어 완료를 기다리지만, 늦은 결과를 registry에 등록하지 않는다.
  `evictSound`의 boolean은 실제 저장된 buffer 삭제 여부이며 pending 작업만 취소한 경우 `false`다.
- `engine.destroy()`는 해당 engine의 로딩을, `BrowserPlatformHost.destroy()`는 해당 host의 로딩을 취소한다.
  engine이 외부 host 자원을 임의로 해제하지는 않는다. 사용자 주입 `AssetHost`/manager/fetch는 전달받은
  signal을 준수해야 한다. 무시하는 작업은 종료까지 기다리며 자체 side effect는 엔진이 되돌릴 수 없다.

서로 다른 묶음의 전역 동시성 제한·네트워크 중복 제거·자동 재시도·scene 전체 transaction은 제공하지 않는다.
검증은 `pnpm smoke:asset-loading`과 SDK 테스트를 사용한다.

## 공간 오디오

`AudioManager.playSpatial(soundId, options, volume?, pitch?)`는 일반 SFX fallback에서 실제 위치 음향으로
확장됐다. [Web Audio PannerNode](https://www.w3.org/TR/webaudio/#PannerNode)의 거리 감쇠·좌우 방향과
source cone을 사용하며 SFX → master bus를 거친다. three.js의 소유권/pose 갱신 패턴을 참고하되 의존성은 추가하지 않는다.

```ts
const audio = new AudioManager();
await audio.loadSound(1, "/assets/water.wav");
// Web Audio 좌표: X 오른쪽, Y 위쪽, 기본 전방 -Z.
const water = audio.playSpatial(1, {
  x: 80, y: 0, z: -108, refDistance: 32, maxDistance: 500, loop: true,
});
audio.setListenerPose(0, 12, 0, 0, 0, -1);
water?.setPose(100, 0, -108); // 같은 노드를 재사용한다.
water?.stop();
```

- `SpatialAudioOptions`: 필수 x/y, z 기본 0. 위치는 finite ±1e9, `refDistance` 기본 1/최소 1e-6,
  `maxDistance` 기본 10000/기준 거리 초과/최대 1e9다. 거리와 위치는 동일한 world 단위다.
- `distanceModel` 기본 `inverse`, 선택 `linear`/`exponential`. `rolloffFactor` 기본 1, inverse/exponential은
  0..64, linear는 0..1이다. `maxDistance`는 Web Audio 모델의 매개변수이며 inverse/exponential의 강제 무음 반경이 아니다.
- `panningModel`은 기본 `equalpower`, 선택 `HRTF`. `direction` 기본 `(0,0,-1)`이며 nonzero 방향은 정규화한다.
  `coneInnerAngle`/`coneOuterAngle` 기본 360도, 0≤inner≤outer≤360이고 `coneOuterGain` 기본 0/범위 0..1이다.
- volume 기본 1/범위 0..16, pitch 기본 1/범위 0.01..16, loop 기본 false다. null·NaN·Infinity 등 잘못된 입력은 거절한다.
  `SpatialAudioVoice`는 active/spatialized 조회, `setPose`, `setVolume`, `stop`을 제공한다. setPose의 생략 방향은 -Z다.
- 동시에 최대 64 spatial voices를 유지한다. 상한 초과는 새 노드를 만들기 전에 오류다.
  자연 종료·stop·해당 sound evict·AudioManager.destroy에서 source/panner/gain을 해제한다.
  state의 선택 `spatialVoiceCount`는 현재 구현에서 활성 voice 수를 반환하며 기존 상태 객체 타입과 호환된다.
- `setListenerPosition(x,y,z?)`는 방향을 유지하며 위치만 바꾼다. `setListenerPose(x,y,z,fx?,fy?,fz?,ux?,uy?,uz?)`는
  전방 기본 -Z/위쪽 기본 +Y를 함께 설정한다. 전방/위쪽은 nonzero·서로 평행하지 않아야 한다.
  listener 입력은 AudioContext 생성 전에 검증하므로 잘못된 입력으로 장치 연결을 시작하지 않는다.
- `createPanner`가 없는 브라우저는 같은 voice 수명/버스의 일반 SFX로 재생하며 `voice.spatialized`가 false다.
  PannerNode가 있는 환경의 실제 할당 오류는 숨기지 않고 오류로 보고한다. user gesture에서 `audio.unlock()`을 호출한다.
  브라우저가 오디오를 시작하지 않으면(자동 재생 설정, 출력 장치 없음) `resume()`이 끝나지 않으므로 `unlock()`은 최대 2초 뒤
  `false`를 반환한다. 게임 시작을 `unlock()` 결과에 묶지 말고, 다음 사용자 입력에서 다시 호출할 수 있다.

### native 개체·카메라에 연결

`createSpatialAudioScene(engine, audio, spec, { handles, soundId })`는 별도의 JSON-compatible binding spec을 받는다.
`handles`는 현재 Scene Authoring 적용 결과의 instanceId → generational handle, `soundId`는 로드된 sound 이름 조회다.
씬 문서/물리/저장 포맷을 변경하지 않으며 audio spec은 게임 프로젝트가 별도로 보관한다.

```ts
const ambience = createSpatialAudioScene(engine, audio, {
  listener: { instanceId: "hero", offset: { x: 0, y: 0, elevation: 12 } },
  sources: [{ id: "water", sound: "water", position: { x: 80, y: 108, elevation: 0 },
    options: { refDistance: 32, maxDistance: 500 }, volume: 0.5 }],
}, { handles: applied.entityHandles, soundId: name => name === "water" ? 1 : 0 });
// onFrame에서 renderer가 borrowed render buffers를 소비한 다음:
ambience.update(state.renderCommandBuffer.spatial);
// 개체를 다시 만든 씬 전환/복원 뒤에는 새 handles로 연결한다.
ambience.rebind(restored.entityHandles);
// 씬 종료 시:
ambience.destroy();
```

- listener는 `{instanceId, offset?}` 또는 `"camera"`다. 카메라는 마지막 native spatial frame의 eye/target과
  같은 Y-up 방향을 사용한다. 2D 게임은 entity listener를 사용한다. camera frame이 없거나 잘못되면 음소거한다.
- source는 고유 id/sound와 **instanceId 또는 position 중 하나**를 가진다. position/offset은 게임 좌표
  `(x,y,elevation)`이며 audio 좌표 `(x,elevation,-y)`로 변환한다. source는 최대 64개다.
  instance offset의 XY는 body yaw로 회전하며 높이는 native elevation에 더한다. visual offset/collider offset은 자동 적용하지 않는다.
  source options는 위 SpatialAudioOptions 중 위치를 제외한 값이다. direction은 audio 축이며 정규화한 뒤 개체 source에서 native yaw로 회전한다.
  입력 벡터의 크기는 방향/감쇠에 영향을 주지 않으며 원본 spec을 변경하지 않는다.
  scene source의 loop 기본값은 true다. entity listener의 yaw 0 전방은 게임 +Y(audio -Z)다.
- `update(frame?)`는 최대 65개 native pose를 묶어 조회한 뒤 AudioParam을 갱신한다. 개체별 Wasm 왕복을 하지 않는다.
  rendering 뒤에 동기 호출한다. query 중 Wasm memory가 grow할 수 있어 이전 borrowed frame/pose view를 이후 재사용하지 않는다.
  새 AudioNode는 만들지 않는다. source와 listener의 simulation pose/높이/generation은 Rust가 소유한다.
- stale/deleted source나 audio 범위를 벗어난 native 위치는 음소거하고 listener가 사라지면 전체를 음소거한다. native floor 번호를 별도 거리로 더하지 않으며
  실제 elevation으로만 감쇠한다. physics body 활성화 여부와 소리는 별개다. 벽 차폐·층별 강제 차단·Doppler는 제공하지 않는다.
- `setEnabled(false)`는 즉시 음소거하고 update의 query도 생략한다. true 전환은 다음 update에서 현재 위치·음량을 반영한다.
  반복 source의 재생 시간은 Web Audio clock을 따른다. `setListener`와 `rebind`는 검증된 연결만 교체하며 실패하면 이전 연결을 유지한다.
- 생성 시 instanceId 누락은 기본적으로 오류다. 이미 삭제된 개체를 제외한 저장 상태에서 바로 생성하려면 factory options에
  `allowMissingEntities: true`를 명시한다. 누락된 source는 음소거하고 listener가 누락되면 전체를 음소거한다.
  `rebind`는 live-only handle map을 허용하며 이후 rebind로 개체가 연결될 때까지 같은 음소거 정책을 적용한다.
  `setListener`는 기존 source 누락을 허용하지만 새 listener 누락은 기본적으로 거절한다(`allowMissingEntities: true`이면 허용).
  key가 존재하는데 handle 값이 잘못된 경우는 항상 거절한다.
- 같은 sound를 여러 source가 사용할 수 있다. AudioManager와 scene의 합산 voice 상한은 그대로 64다.
  씬 생성 중 오류는 새로 만든 voice만 정리한다. 애플리케이션이 씬 종료/엔진 종료 전에 scene.destroy를 호출한다.
  snapshot에 AudioNode/음성 재생 위치를 저장하지 않는다. restore 후 rebind하거나 scene을 다시 생성한다.

`engine.queryAudioPoseBuffer(Uint32Array([id,generation,...]))`와 `AudioPoseBufferView`는 저수준 동기 query다.
최대 65 handle pairs, stride 8 words의 borrowed `.words`/`.floats`를 반환한다.
행은 `[valid,id,generation,floor,x,y,elevation,yawRadians]`이며 앞 4 words는 u32, 뒤 4 words는 f32다.
몸체가 없는 transform도 읽으며 stale handle은 valid 0이다. 다음 query/메모리 증가 전에만 소비한다.
이 capability가 없는 이전 Wasm에서는 명확한 오류로 거절한다. 기존 4-float audio event ABI는 유지한다.

저장소의 `examples/data-scene-native/spatial.mjs`에서 `startSpatialScene(canvas, {audio:true})`를 선택하면
`spatial-audio.json`의 물·횃불 ambient를 재생한다. canvas 클릭으로 오디오를 잠금 해제한다.
합성 WAV와 재생성 스크립트는 예제 자산이며 실제 녹음 자료가 아니다.

## 입력 액션과 context

`InputManager`는 기존 `snapshot()` 외에 `keyBindings`, `actionProfile`,
`actionSnapshot()`, `setEnabled()`, `clear()`, `setVirtualInput()`을 제공한다.
`InputActionSnapshot`, `InputKeyBindings`, `VirtualInputState`, `resolveInputActionProfile`은
core에서 import한다. `0.1.0-beta.4`부터 제공하며 [입력 계약과 기존 게임 이행](../input-actions.md)을 참고한다.
두 snapshot 사이에 눌렀다 뗀 키는 다음 `snapshot()`·`actionSnapshot()`에서 한 번 눌린 것으로 나온다.
snapshot이 이미 눌린 채로 본 키는 뗀 뒤 다시 알리지 않는다. `clear()`는 아직 알리지 않은 키도 버린다.
`input.configure(settings)`는 바인딩·프로필·게임패드 설정을 실행 중에 바꾸고(`InputManagerConfiguration`),
`virtualControls.configureJoystick({ deadzone, maxDistance })`는 화면 조이스틱을 바꾼다.
action은 `{ gamepadButton: n }`으로 게임패드 버튼에, 축은 `gamepadAxis: n`으로 아날로그 스틱 값에 묶는다.
자세한 규칙은 [게임패드 버튼과 아날로그 축](../input-actions.md#게임패드-버튼과-아날로그-축)과
[실행 중 입력 설정 바꾸기](../input-actions.md#실행-중-입력-설정-바꾸기)를 따른다.

## GPU 실행 시간과 Wasm 메모리

`engine.memoryStats(): EngineMemoryStats`는 `wasmLinearMemoryBytes`를 반환한다.
현재 Wasm linear memory의 확보 용량이며 같은 모듈의 여러 engine 인스턴스가 공유한다.
`memory.grow` 이후 새 buffer에서 바이트를 읽는다. JS heap, 실제 사용 중인 Rust heap,
GPU 저장량은 포함하지 않으며, 용량이 일정해도 메모리 누수가 없다고 판정할 수 없다.
Wasm memory는 개체/장면 해제 후에도 축소되지 않을 수 있다.
`FrameState.wasmLinearMemoryBytes`와 DebugOverlay/RuntimeProfiler에도 같은 값이 전달된다.

```ts
const runtime = await createFerrumRuntime({
  canvas,
  webgl2: { gpuTiming: true },
  profiler: true,
});
const bytes = runtime.engine.memoryStats().wasmLinearMemoryBytes;
const timing = runtime.renderer.gpuTimingStats?.();
const report = runtime.profiler?.snapshot();
```

GPU timer는 기본 비활성이다. WebGL2는 `EXT_disjoint_timer_query_webgl2`, WebGPU는
runtime의 `rendererPreference: "webgpu"`, `webgpu: { gpuTiming: true }`와 adapter의 `timestamp-query` 지원이 필요하다.
`RendererGpuTimingStats`의 `status`는 `disabled`, `unsupported`, `pending`, `ready`,
`disjoint`, `context-lost` 중 하나다. `elapsedMs`와 `frameId`는 유효한 이전 frame 결과가
완료되었을 때만 제공한다. 결과는 후속 frame에서 비동기로 읽으며 같은 결과를 다음 frame에
다시 기록하지 않는다. CPU 제출 시간인 `renderTimeMs`와 별개이며 화면 표시 지연은 측정하지 않는다.
타이머는 최대 4개 query를 재사용한다. GPU가 느리면 새 측정을 생략하고 기다리거나 `gl.finish()`를 호출하지 않는다.
disjoint/context loss 결과를 폐기하고 renderer destroy에서 query를 해제한다.
이 동작은 [Khronos 확장 명세](https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/)를 따른다.

공식 runtime은 clear, sprite, 조명, physics debug, post-process 전체를 자동으로 감싼다.
renderer를 직접 호출할 때는 `beginGpuTiming()`과 `endGpuTiming()`을 `try/finally`로
호출하고 필요한 offscreen pass도 사이에 배치한다. 구간 밖의 asset upload와 render 작업은 제외된다.
WebGPU는 [render pass timestamp](https://gpuweb.github.io/gpuweb/#dictdef-gpurenderpasstimestampwrites)의
시작/끝 차이를 합산한다. renderer 내부 clear·geometry·shadow·environment·debug·post-process pass를 포함하고,
pass 사이 CPU 제출 간격·외부 device 작업·presentation은 제외한다. WebGL2의 전체 query 구간과 직접 동등한 값은 아니다.
최대 4개 readback 슬롯, 슬롯당 128 pass를 재사용한다. 슬롯이 가득 차거나 pass 상한을 넘으면 그 frame 측정을 생략한다.
query resolve/copy 뒤 `mapAsync`로 완료 결과를 읽고 frame에서는 기다리지 않는다.
늦게 도착한 과거 결과는 재발행하지 않는다. 장치 손실은 `context-lost`, 복구 뒤 새 계측 자원과 연속된 frame ID를 사용한다.
계측 전용 자원 할당·readback 제출에서 동기 예외가 발생하면 해당 측정을 생략하고 query 슬롯을 반환하며 렌더링은 계속한다.
runtime은 렌더 pass가 실패한 frame의 부분 측정을 폐기한다. 수동 begin/end 호출도 실패한 작업은
`endGpuTiming(true)`로 닫을 수 있다. 인자를 생략하면 정상 완료 측정으로 처리하며 기존 custom renderer와 호환된다.
custom renderer는 이 capability가 없을 수 있다. 미지원/대기/무효 결과는 0ms로 보정하지 않는다.

## GPU 자원 통계

`WebGL2Renderer.resourceStats()`는 renderer가 소유한 현재 자원을 독립된
`RendererResourceStats` snapshot으로 반환한다. `render()`로 초기화되는 draw 통계와 달리
생성/교체/resize/evict/destroy 수명주기를 따른다. destroy 뒤에도 조회할 수 있으며 모두 0이다.
타 renderer의 자원과 외부에서 직접 생성·수정한 GL 자원은 집계하지 않는다.

| 필드 | 계산/범위 |
| --- | --- |
| `textureCount` | 중복 없는 texture 객체 수. 기본 placeholder, raw load, asset, 내부 후처리와 공개 RenderTexture의 color attachment 포함 |
| `bufferCount` | sprite, physics debug line, lighting shadow buffer 객체 수. 아직 storage를 할당하지 않은 객체도 포함 |
| `programCount` | 현재 소유한 linked WebGL program 수 |
| `renderTargetCount` | 내부 후처리 및 공개 RenderTexture framebuffer 수. attachment는 `textureCount`에 이미 포함 |
| `textureBytes` | 저장 형식별 base mip byte 합. RGBA8/SRGB8_ALPHA8은 4 byte/pixel, flat shadow R8 마스크는 1 byte/pixel |
| `bufferBytes` | `bufferData`로 할당한 GPU buffer 용량 합. 실제 frame에서 사용하지 않는 여유 용량도 포함 |
| `estimatedBytes` | `textureBytes + bufferBytes`. render target attachment를 중복 합산하지 않음 |
| `unmeasuredTextureCount` | 크기를 모르는 외부 texture나 직접 업로드한 DOM image/video source의 수. 하나라도 있으면 `textureBytes`와 `estimatedBytes`는 `undefined` |

메모리 값은 저장 형식/크기에 따른 **추정치**다. 실제 VRAM 점유, driver 정렬·캐시,
shader 실행 코드, VAO/FBO metadata, browser canvas backbuffer, CPU image/staging은 포함하지 않는다.
WebGL context loss나 외부 GL 호출로 변경된 실제 driver 상태를 탐지하는 API도 아니다.
일반 URL 로딩은 ImageBitmap 크기를 사용한다. 저수준 `createTextureFromSource`의
HTMLImageElement/video/VideoFrame은 SVG·해상도 보정·frame 표현에 따라 표시 크기와
업로드 픽셀 크기가 달라질 수 있어 추정을 생략한다.
[WebGL texture 크기 규약](https://registry.khronos.org/webgl/specs/latest/1.0/#TEXTURE_UPLOAD_SIZE)을 따른다.

```ts
const runtime = await createFerrumRuntime({
  canvas,
  debug: true,
  profiler: { budget: { maxGpuTextureCount: 64, maxGpuEstimatedBytes: 64 * 1024 * 1024 } },
});
const resources = runtime.renderer.resourceStats?.();
```

지원 여부는 실제 renderer 기준이다. WebGL2는 두 색 공간 모드에서 지원하고,
native WebGPU도 소유 buffer·texture·pipeline·attachment texture 통계를 제공한다.
WebGPU의 `programCount`는 보유한 render pipeline 수, `renderTargetCount`는 렌더 패스에서 쓰는 attachment texture 수다.
외부 이미지 업로드의 호환성 때문에 붙인 render-attachment usage만으로 색/데이터 asset을 target으로 세지 않는다.
실제 mip 생성에 렌더 패스를 사용하는 모델 texture와 정적 shadow fallback attachment는 포함한다.
texture 저장량은 알려진 형식의 mip·array layer를 포함한다. `depth24plus`처럼 저장 형식이 기기별로 달라지는 texture가 있으면
`unmeasuredTextureCount`를 올리고 `textureBytes`/`estimatedBytes`는 생략한다. `bufferBytes`와 객체 수는 계속 제공한다.
WebGPU canvas의 presentation texture와 외부에서 직접 만든 GPU 객체·pipeline code/driver 저장량은 집계하지 않는다.
image/RGBA 업로드나 bind-group 생성 실패 시 새 texture만 해제하고 기존 ID의 texture·revision을 유지한다.
손실 장치의 소유 자원은 해제해 0으로 표시하고 복구한 장치의 자원만 다시 집계한다.
`Renderer` 인터페이스의 method는 optional이므로 기존 custom renderer는 구현 없이 호환된다.
미지원 값을 0으로 대체하지 않는다. GPU 예산을 설정한 경우 누락된 측정은 `missingMetric` 위반이다.

후처리 target과 batch buffer 용량은 재사용을 위해 유지한다. 따라서 반복 씬 전환은
충분히 큰 scene/후처리/debug 경로를 한 번 실행한 **warmup 기준값**과 비교한다.
asset은 명시적으로 `evictTexture`하고 RenderTexture는 `destroyRenderTexture`로 해제한다.
raw `loadTexture(url)` 자원은 renderer destroy까지 소유한다. 등록된 여러 ID가 같은 texture를
참조하면 한 번만 집계하고 마지막 ID가 교체/evict될 때 해제한다. 다른 renderer 사이의 공유는 지원하지 않는다.

`createFerrumRuntime`은 frame의 render/post-process가 끝난 시점에 자원을 snapshot하고
DebugOverlay와 RuntimeProfiler에 같은 값을 전달한다. 이후 `onFrame`에서 직접 실행한
추가 offscreen 작업은 즉시 `resourceStats()`로 조회하거나 다음 runtime frame에서 관찰한다.
자세한 예산 필드는 [Quality API](quality.md#gpu-자원-예산)를 따른다.
Flat point-shadow의 실제 geometry 업로드·vertex 제출은 `RendererStats.pointShadowGeometryUploadBytes`,
`pointShadowGeometryVertexCount`, `pointShadowGeometryCacheHit`로 조회한다. 같은 frame의 여러 command packet을
누적하며 다음 `render()`에서 초기화한다. [작업 예산](quality.md#runtime-profiler)과
[캐시 범위](../../development/architecture/flat-lighting-composition.md#정적-point-shadow-gpu-업로드와-작업-예산)를 따른다.


## 색 공간 관리

기본 `colorManagement: "legacy"`는 기존 출력과 asset URL 문자열 계약을 유지한다.
`"linear-srgb"`는 양 backend의 opt-in 모드이며 texture 입력, 혼합·조명·후처리 계산,
canvas 출력을 구분한다. 실행 중 모드를 바꾸려면 renderer와 asset을 새로 만든다.

```ts
import { createFerrumRuntime, srgbToLinear } from "@ferrum2d/ferrum-web/core";

const gray = srgbToLinear(128 / 255);
const runtime = await createFerrumRuntime({
  canvas,
  colorManagement: "linear-srgb",
  rendererPreference: "webgpu", // 사용 가능한 WebGPU에서 같은 모드로 실행
  webgl2: { clearColor: [gray, gray, gray, 1] },
  webgpu: { clearColor: [gray, gray, gray, 1] },
});
await runtime.engine.loadAssets({
  textures: { sprite: "/sprite.png", mask: "/mask.png", lightMap: "/linear-light.png" },
  textureOptions: {
    sprite: { colorSpace: "srgb" }, // 생략 시 기본값
    mask: { colorSpace: "none" },
    lightMap: { colorSpace: "linear" },
  },
});
```

`ColorManagementMode`, `TextureColorSpace`, `TextureLoadOptions`, `srgbToLinear`,
`linearToSrgb`는 core entrypoint에서 제공한다. 변환 함수는 0..1의 유한한
RGB 채널을 받으며 alpha에는 적용하지 않는다. `createRenderer`와 `WebGL2Renderer`, `/labs`의 `WebGPURenderer`
직접 생성에도 같은 option을 사용할 수 있다. runtime에 renderer를 직접 주입했다면
색 공간은 그 renderer를 생성한 쪽에서 설정한다.

| 입력/단계 | `linear-srgb` 계약 |
| --- | --- |
| 색상 이미지 | 기본 `srgb`. GL의 `SRGB8_ALPHA8`, GPU의 sRGB color view가 샘플을 linear RGB로 변환한다. |
| linear 이미지/수치 데이터 | `linear`/`none`. RGB 전송함수 변환을 생략한다. data 이미지의 브라우저 색 보정도 끈다. |
| 숫자 색상 | sprite command/tint, material, clear, light, shadow, fade/vignette, debug RGB는 **linear 값**이다. alpha는 선형 coverage 값이다. |
| 중간 target/RenderTexture | GL은 `SRGB8_ALPHA8`, GPU 장면은 `rgba8unorm-srgb`에 저장한다. 저장·샘플·blend의 변환으로 선형 계산과 어두운 색의 8-bit 정밀도를 유지한다. RenderTexture API는 기존 GL capability 범위다. |
| 후처리 | 기본적으로 linear 샘플에 적용한다. bloom threshold와 intensity도 linear 기준이다. `pixelArt`는 표시용 sRGB로 변환해 양자화한 뒤 linear로 복귀한다. |
| 화면 | 마지막 fullscreen pass에서 sRGB로 변환한다. 투명 canvas는 linear premultiplied RGB를 풀어서 변환한 뒤 sRGB에서 다시 premultiply한다. |

`renderer.loadTexture(id, url, { colorSpace })`, raw texture 반환형인
`renderer.loadTexture(url, { colorSpace })`, `TextureManager`에도 metadata를 전달할 수 있다.
`AssetManifest.textureOptions`의 키는 같은 manifest의 `textures`에 있어야 하며,
잘못된 값은 load/preload 전에 거절한다. 숫자 id와 기존 progress/release URL 계약은 유지한다.
preload fingerprint에는 기본값이 아닌 색 공간도 포함한다. 이 metadata는 직접
`loadAssets`/preload manifest용이며 Level Streaming의 chunk asset schema에는 추가하지 않는다.
PixelMaskTerrain의 RGB byte 색상은 sRGB, alpha byte는 coverage로 처리한다.

기존 프로젝트를 전환할 때는 이미지의 color/data 의미부터 표시하고, sRGB로 작성했던
숫자 RGB를 `srgbToLinear`로 변환한다. Data Scene hex authoring은 apply의 `colorManagement`를 명시하면 RGB를 변환하며,
runtime이 렌더러를 생성하면 최상위 또는 `webgl2`/`webgpu`의 최종 색 공간을
Data Scene 초기 적용·reapply·transition에 동일하게 전달한다. 충돌하는 Data Scene 색 공간은
적용 전에 거부한다. 외부 renderer를 주입할 때는 caller가 `dataScene.colorManagement`를
renderer와 일치시켜야 한다. 다른 CSS/hex authoring 경로는
출력한 숫자 tint가 이 계약을 따르는지 별도로 확인한다.
밝기와 bloom 수치는 linear 기준으로 다시 확인한다. `legacy`는 metadata를 받아도
GPU의 sRGB decode/출력 변환을 활성화하지 않는다.

낮은 수준 API는 매 frame `render()` → `renderCommands(...)` → `renderPostProcess()`를
호출해야 한다. 명시적 후처리가 없어도 managed 모드는 출력 변환에 fullscreen draw 1회를
사용하며 `postProcessDrawCalls`와 전체 `drawCalls`에 포함한다. GL은 후처리의 마지막 pass에
변환을 합친다. GPU는 모든 효과 후 표시 draw1회를 별도로 수행하고 pixelPerfect에서는 최종 확대에 합친다.
managed scene target은 pixel당4 bytes 1개다. GL은 여러 효과에 scratch2개, GPU는 sampled 효과에
copy source1개를 재사용한다. backend의 기존 정적 자원은 별도이며 크기 변경 외에는 재사용한다.
전역 managed 경로의 target은 8-bit LDR이다. 별도 opt-in Flat lit HDR은 아래 계약을 따르며 Display-P3는 제공하지 않는다.

WebGPU 직접 생성은 같은 모드를 지원하고 초기 pipeline 검증을 canvas 취득 전에 수행한다.
`createRenderer`는 실제 adapter/초기화 실패 때 같은 색 공간을 유지한 WebGL2 fallback과 `onFallback` 진단을 제공한다.
canvas API가 이미 선택된 이후의 실패는 기존 `WebGpuCanvasCommitError` 경계를 유지한다.
renderer별 option에 서로 다른 모드를 지정하면 오류다. 양쪽 renderer의 기본 legacy 동작은 유지한다.

예제는 `examples/minimal-game`의 `?colorManagement=linear-srgb`로 확인한다.
구현 추적: [#54](https://github.com/silbaram/ferrum2d/issues/54).
설계 참고: [three.js Color Management](https://threejs.org/manual/pages/color-management.html),
[WebGL sRGB 규격](https://registry.khronos.org/webgl/extensions/EXT_sRGB/).

## RenderTexture (WebGL2)

`WebGL2Renderer`는 기존 sprite command buffer를 불투명 8-bit RGBA 텍스처에 그리는
낮은 수준 API를 제공한다. 장면 전환 전 화면을 캡처하거나 기존 화면 좌표를 축소해서
다시 표시할 때 사용한다. `RenderTexture`, `RenderTextureOptions`,
`RenderToTextureOptions` 타입은 `@ferrum2d/ferrum-web/core`에서 import한다.

| Method | 계약 |
| --- | --- |
| `createRenderTexture(textureId, { width, height, filter? })` | 물리 texel 크기로 할당한다. 크기는 양의 정수이고 `MAX_TEXTURE_SIZE` 이하여야 한다. 필터는 `nearest` 기본값 또는 `linear`다. |
| `resizeRenderTexture(target, width, height)` | 같은 크기는 재할당하지 않는다. 크기가 바뀌면 픽셀을 버리고 다시 그려야 한다. 할당 실패 시 기존 이미지와 크기를 유지한다. |
| `renderToTexture(target, commands, options?)` | 현재 sprite material/screen offset으로 sprite만 그린다. 기존 main framebuffer/viewport/clear color/color mask/scissor 상태를 복구한다. 반환값은 해당 pass의 `RendererStats`다. |
| `destroyRenderTexture(target)` | 자원을 해제하고 id를 다시 사용할 수 있게 한다. 동일 handle의 중복 해제는 `false`를 반환한다. |

handle은 renderer 소유의 readonly 객체이며 `textureId`, 현재 `width`/`height`,
`uv: [0, 0, 1, 1]`만 제공한다. raw GPU 객체는 노출하지 않는다. 일반 asset과 같은
좌상단 기준 UV를 사용하며, renderer가 target texture를 읽는 batch에서만 V 방향을
보정한다. Data Scene `sprite.frame`과 Rust sprite의 기존 UV 검증을 그대로 통과하며,
부분 영역 UV도 같은 규칙을 따른다. 같은 renderer가 소유한 texture id로 기존 sprite
batch가 결과를 읽는다. caller가 UV를 다시 뒤집으면 안 된다.

```ts
import { WebGL2Renderer } from "@ferrum2d/ferrum-web/core";
import type { RenderCommandBufferView } from "@ferrum2d/ferrum-web/core";

const renderer = new WebGL2Renderer(canvas);
// asset manifest/TextureRegistry와 겹치지 않는 id를 호출자가 배정한다.
const preview = renderer.createRenderTexture(100, { width: 256, height: 144 });

function renderFrame(source: RenderCommandBufferView, main: RenderCommandBufferView) {
  renderer.render();
  renderer.renderToTexture(preview, source, {
    viewport: { width: 1280, height: 720 },
    clearColor: [0.08, 0.1, 0.15],
  });
  // main의 표시용 sprite는 preview.textureId와 preview.uv를 사용한다.
  // source에는 preview 자체를 읽는 sprite가 포함되면 안 된다.
  renderer.renderCommands(main);
  renderer.renderPostProcess();
  return renderer.stats();
}

// 더 이상 사용하지 않을 때 호출한다. renderer.destroy()도 남은 target을 모두 해제한다.
renderer.destroyRenderTexture(preview);
```

`options.viewport`는 **입력 command의 논리 화면 크기**이며 생략하면 현재 canvas의
논리 viewport를 사용한다. 실제 target texel 크기와 분리하므로 DPR 1/2에서도 같은
영역을 캡처한다. `clearColor`는 `[r, g, b]`의 0..1 값이며 기본값은 검정이다.
target alpha는 항상 1이다. 반투명 sprite도 배경과 합성된 불투명 이미지가 된다.
생성/resize 직후에는 먼저 `renderToTexture`로 초기화한 다음 sampling한다.
저장 형식은 legacy 모드의 `RGBA8`, managed 모드의 `SRGB8_ALPHA8`이다.
managed target은 sampling 때 GPU가 linear RGB로 복원하므로 caller가 색 공간을 재변환하지 않는다.

id는 기존 f32 command ABI에서 정확하게 표현되는 `1..16777215` 정수로 제한한다.
이미 로드했거나 비동기 로드 중인 asset id, 다른 target id와의 충돌을 거절한다.
반대로 target id에 asset을 로드하거나 `evictTexture`/PixelMaskTerrain API로 변경할 수 없다.
다른 renderer의 handle, 해제한 handle, 잘못된 크기/viewport/clear color/buffer layout,
누락된 입력 texture 및 출력 texture를 동시에 읽는 feedback은 오류다.
feedback/누락 입력 검증은 clear 전에 수행하므로 기존 target 이미지를 보존한다.

`render()`는 main/offscreen 통계를 초기화한다. 그 뒤 실행한 `renderToTexture`의
draw/batch/sprite/command/texture 비용은 main 렌더 통계에 더해진다. `stats()` 및
`renderCommands`/`renderPostProcess` 반환값에 합계가 반영되므로 추가 pass 비용이 숨지 않는다.
`renderToTexture` 자체의 반환값은 해당 pass만 나타낸다. 일반 sprite batch와 동일하게
GPU buffer를 재사용하며 target 자원은 생성/resize 때만 할당한다.

첫 버전은 WebGL2 전용이다. `createRenderer`의 결과는 `instanceof WebGL2Renderer`로
확인하거나 필요한 게임에서 `preferred: "webgl2"`를 지정한다. `createFerrumRuntime`에
자동 캡처 option을 추가하지 않으며 낮은 수준 frame integration에서 명시적으로 호출한다.
offscreen pass에는 lighting/debug line/post-process를 적용하지 않지만, main framebuffer의
후처리 체인과 함께 사용할 수 있다. 현재 Rust command는 기존 카메라에서 컬링된 화면 좌표이므로
이 기능만으로 독립 카메라나 월드 전체 미니맵을 생성하지 않는다. 독립 카메라/layer 선택,
투명 target 합성, offscreen 후처리, WebGPU 지원은 후속 범위다.

구현 추적: [#53](https://github.com/silbaram/ferrum2d/issues/53).

## FerrumEngine 그룹

`FerrumEngine`은 여러 facade interface의 합성이다.

| 그룹 | 주요 method |
| --- | --- |
| Lifecycle | `start`, `pause`, `resume`, `stop`, `destroy`, `time`, `version` |
| Scene | `resetGame`, `setViewportSize`, `setGameSpec`, `useDataScene`, `dataSceneState`, `pauseDataScene`, `resumeDataScene`, `completeDataScene`, `useBreakoutGame`, `usePlatformerGame`, `builtIn*Handle`, `setBuiltInSceneEntityPosition` |
| Asset | `loadAssets`, `releaseAssets`, `textureId`, `soundId`, `setTextureIds`, `setSoundIds` |
| Bitmap text | `loadBitmapFont`, `registerBitmapFont`, `setWorldText`, `removeWorldText`, `worldTextGlyphCount` |
| Particle | `setParticlePreset`, `spawnParticleBurst`, `clearParticles`, `particleCount` |
| Physics runtime | `configurePhysicsRuntime`, `configureFixedTimestep`, `stepRigidBodies` |
| Physics body/joint | `spawnRigidBody`, `despawnPhysicsEntity`, `addPhysicsBodyCollider`, `spawnPhysicsJoint`, `clearPhysicsJoint` |
| Physics query | body query, raycast, shape cast, tile obstacle query |
| Gameplay authoring | 낮은 빈도 behavior command apply. 세부는 [Authoring](authoring.md)을 본다. |
| Input action | `setInputActionBinding`, `clearInputActionBindings`, `resetInputActionBindings` |

scene 전체를 다시 적용하는 method와 부분 변경 method를 구분한다.

| Method | 상태 영향 |
| --- | --- |
| `setGameSpec(...)` | Shooter scene config를 다시 적용한다. 진행 중 enemy/wave 상태가 초기화될 수 있다. |
| `setShooterAtlasFrame(...)` | prefab의 texture/frame만 교체한다. world config와 wave는 다시 적용하지 않는다. |
| tilemap edit helper | 낮은 빈도 runtime tile metadata 변경용이다. 대량 편집은 spec 단계에서 처리한다. |
| `builtInShooterPlayerHandle()`, `builtInPlatformerPlayerHandle()`, `builtInBreakoutPaddleHandle()`, `builtInBreakoutBallHandle()` | 현재 활성 built-in scene의 generation-safe authoring handle만 반환한다. 다른 scene에서는 `undefined`다. |
| `builtInShooterProgress()` | Native/legacy Shooter의 실제 wave index·경과 초·출현 수를 읽는다. 다른 scene에서는 `undefined`다. Legacy 저장 snapshot을 만들거나 physics/input을 진행하지 않는다. |
| `builtInShooterPlayerActions()` | 현재 built-in player의 입력 projectile·dash binding을 낮은 빈도로 읽는다. ID·cooldown·남은 cooldown과 projectile speed/damage/lifetime 또는 dash distance를 반환하며, 없는 binding은 생략한다. 다른 scene/없는 player는 `undefined`다. |
| `queryGameplayPositions(handles)` | 최대 65,536개 generation-safe handle을 한 번에 조회한다. 순서·중복을 보존하고 stale/위치 없는 handle은 `undefined`로 반환한다. Native body는 보간·render offset 없는 simulation XYZ, 다른 entity는 authored XY/Z=0이다. 반환 값은 소유 복사본이다. |
| `setBuiltInSceneEntityPosition(...)` | 현재 활성 built-in scene이 소유한 generation-safe player/paddle/ball entity의 x/y만 낮은 빈도로 바꾼다. Scene Authoring adapter용이며 frame별 이동 API가 아니다. |

`FerrumRuntimeOptions.dataScene`은 built-in starter scene을 거치지 않는 generic
Data Scene boot path다. 옵션이 문서 자체이면 기본 apply option을 쓰고,
`{ document, ...applyOptions }` 형태이면 texture resolver, binding id,
instance handle registry 같은 `applyDataSceneAuthoringDocument(...)` option을 함께
전달한다. 이 경로는 낮은 빈도 scene load/apply 단계에서만 실행되며 frame마다
TypeScript callback을 만들지 않는다.

## Data Scene Flow

`runtime.dataScene.transition(nextDocument, options?)`은 문서 A에서 B로 이동하는 명시적 scene/level
전환이고, `reapply(document?, options?)`는 현재 문서를 다시 적용하는 reload다. `transition(...)`과 기본
`reapply(...)`는 validation 성공 뒤 Rust Data Scene reset boundary를 통과하며 빈 instance 문서도 실제
전환으로 처리한다. 기존 low-level 호환용 `reapply(..., { activateDataScene: false })`만 caller-prepared
Data Scene에 reset 없이 적용되며 `transition(...)`은 activation opt-out을 허용하지 않는다.
reset boundary를 지나면 `configurePhysicsImpactFeedback`의 프로필, `configurePhysicsContactImpacts` 설정,
`configureFixedTimestep`의 `maxStepsPerUpdate`가 기본값으로 돌아간다. 이 값을 쓰는 게임은 적용할 때마다 다시 설정한다.

`transition(...)`과 `reapply(...)`는 프레임 콜백 밖에서 부른다. `physics`나 `display`가 있는 씬은 `onFrame` 안에서
부르면 오류를 낸다. 프레임 중에 전환을 결정했다면 `queueMicrotask(...)`로 미룬다. 미룬 호출은 그 프레임이 끝난 뒤,
다음 프레임을 그리기 전에 실행된다.

```ts
let switching = false;
const runtime = await createFerrumRuntime({
  canvas,
  dataScene: { document: firstStage },
  onFrame: () => {
    if (!reachedGoal() || switching) return;
    switching = true;
    queueMicrotask(() => {
      runtime.dataScene?.transition(nextStage);
      switching = false;
    });
  },
});
```

| API | 계약 |
| --- | --- |
| `runtime.dataScene.state()` | `playing`, `paused`, `levelComplete` 또는 Data Scene 외부의 `undefined`를 반환한다. |
| `pause()` / `resume()` | `playing ↔ paused`의 허용된 방향에서만 `true`를 반환한다. |
| `complete()` | `playing` 또는 `paused`를 `levelComplete`로 바꾼다. |
| `transition(document)` | 새 문서를 적용하고 lifecycle을 `playing`으로 초기화한다. |
| `GAME_STATE_CODE`, `gameStateName(...)` | stable numeric ABI `title=0`, `playing=1`, `gameOver=2`, `paused=3`, `levelComplete=4`를 해석한다. |

`paused`와 `levelComplete`에서는 render는 계속되지만 Rust tween, rigid physics, gameplay timer/FSM,
particle simulation은 진행하지 않는다. 전환 시 같은 이름·타입의 `global` 변수만 다음 문서에 생존하고
`scene` 변수는 default로 돌아간다. World/tilemap/particle/tween, physics history/fixed-step/input latch,
frame event/render/audio buffer, pending spawn/deferred despawn queue는 모두 정리된다.

## 월드 공간 비트맵 텍스트

`FerrumBitmapTextApi`는 시스템 폰트/Canvas `fillText` 대신 기존 sprite renderer를
사용한다. `loadBitmapFont(fontId, policy)`는 `BitmapFontPolicySpec.image` texture와
`data` atlas JSON을 기존 `AssetHost`로 로드하고 Rust cache에 등록한다. `data`는 기존
URL string을 그대로 지원하며, `BitmapFontAtlasSpec` inline object도 선택할 수 있다.
정책의 optional `lineHeight`는 atlas `lineHeight`를 override하므로 기존 URL 기반
정책과 하위 호환된다.

```ts
const atlas = {
  format: "ferrum-bitmap-font",
  version: 1,
  lineHeight: 12,
  glyphs: {
    A: {
      uv: { u0: 0, v0: 0, u1: 0.5, v1: 1 },
      size: { width: 8, height: 10 },
      advance: 9,
    },
  },
} as const;

engine.registerBitmapFont(1, engine.textureId("font-atlas"), atlas);
engine.setWorldText(10, {
  fontId: 1,
  text: "AAA",
  x: 320,
  y: 180,
  alignment: "center",
  color: [1, 0.85, 0.25, 1],
  scale: 2,
  renderLayer: 20,
});
```

`WorldTextSpec`의 `alignment` 기본값은 `left`, `scale`은 `1`, `color`는 흰색,
`maxWidth`/`renderLayer`/`floorId`/`elevation`은 `0`이다. `maxWidth > 0`이면 glyph
advance 기준으로 줄을 나누고 명시적 `\n`도 지원한다. `anchor`에 generation을 포함한
entity handle을 주면 `x/y`가 local offset이 되어 Rust transform을 따라간다. 따라서
오브젝트 label을 위해 frame마다 위치나 문자열을 다시 전달할 필요가 없다.
`x/y`는 첫 줄의 layout origin이며 `center`/`right` 정렬은 각 줄을 이 origin 기준으로
왼쪽으로 이동한다.

같은 `textId`와 같은 normalized spec을 다시 설정하면 TypeScript facade가 Wasm 호출을
생략한다. 문자열 내용은 같고 좌표·색상 같은 속성만 바뀌면 숫자 전용 update 경로를
사용한다. 좌표·render/HD-2D metadata·anchor만 바뀌는 update는 glyph command도 다시
만들지 않는다. 변경된 문자열만 Wasm 문자열 경계를 지나 Rust에서 다시 glyph command로
전개되며, 변경 없는 frame은 cache를 재사용해 camera 변환·glyph 단위 culling·기존
sprite sort만 수행한다.
텍스트 하나와 font 하나는 각각 최대 4,096 glyph, font는 최대 16,384 kerning pair를
허용한다. 이 기능은 월드 공간 표현용이며 화면 고정 HUD/dialogue DOM overlay를
대체하지 않는다.

폰트와 텍스트 등록은 engine 수명에 속하며 `resetGame()`이나 scene 전환이 자동으로
제거하지 않는다. scene 단위로 소유하는 label은 teardown에서 `removeWorldText(...)`나
`clearWorldTexts()`를 호출한다. entity anchor는 해당 handle이 현재 world에서 resolve될
때만 render command를 만든다.

## FrameState

`FrameState`는 한 frame에서 관측된 runtime output이다. render/audio/collision/gameplay,
effect, physics debug, profiler용 snapshot을 포함할 수 있다.
`gameState`는 `GameStateCode`이며 기본 debug label은 `Title`, `Playing`, `GameOver`, `Paused`,
`LevelComplete`를 사용한다. 알 수 없는 telemetry code는 임의 숫자로 통과시키지 않고 frame 조립 시 거절한다.

Typed-array view는 해당 frame에서 동기 소비한다. frame 밖에 보관하거나 `await` 이후
읽어야 하면 먼저 복사한다.

| 옵션 | 기본값 | 영향 |
| --- | --- | --- |
| `includeAudioEvents` | `true` | decoded audio event 배열 포함 여부 |
| `includeCollisionEvents` | `false` | collision lifecycle tracking과 decoded collision event 포함 여부 |
| `includeGameplayEvents` | `true` | gameplay event buffer와 decoded event 포함 여부 |
| `includeEffectEvents` | `true` | presentation effect event buffer와 decoded event 포함 여부 |
| `enablePhysicsDebugLines` | `false` | Rust physics debug line buffer 생성 여부 |
| `includePhysicsDebugLines` | `false` | decoded physics debug line 배열 포함 여부 |

`FrameState`는 game simulation의 source of truth가 아니다. 장기 상태는 Rust core와
snapshot/replay API를 기준으로 관리한다.

`createFerrumRuntime(...)`의 `physicsDebugLineComposer`는 `physicsDebugLines`가 활성화된
frame에서 Rust `PhysicsDebugLineBufferView`를 받아 renderer에 넘길 최종 buffer를 반환한다.
`DebugGizmoLineBufferWriter`로 원본 buffer를 append한 뒤 line/polyline/arrow/circle을 추가하면
WebGL2/WebGPU가 기존 8-float debug line ABI를 그대로 소비한다. 옵션이 비활성화되면 composer도
호출되지 않는다. composer와 반환 buffer는 frame 안에서 동기 처리하고 보관하지 않는다.

## Physics Runtime

Core subpath는 Physics Spec resolver와 imperative Physics API를 함께 노출한다.

| API | 계약 |
| --- | --- |
| `resolvePhysicsSpec(...)` | JSON authoring 입력을 resolved physics spec으로 정규화한다. |
| `validatePhysicsRuntime(...)` | 설정 전 capability·clock mode·nominal step·mode 전환을 검사한다. |
| `configurePhysicsRuntime(...)` | rigid와 arcade Spec의 고정·가변 시간을 Data Scene의 planar native backend에 적용한다. |
| `physicsBackend()` | Rust가 소유한 현재 backend `"legacy"` 또는 `"unified-3d"`를 반환한다. |
| `configureAutoRigidBodyStep(...)` | native의 boolean은 기존 solver 설정을 유지한 채 실행만 켜고 끈다. 객체 입력은 설정도 적용하고, native가 수용한 중력·연속 충돌을 `frame.physics` 표시에 반영한다. 호환 물리는 Physics Spec 중력 표시를 유지한다. |
| `spawnRigidBody(...)` | 낮은 빈도 rigid body 생성용 imperative API다. |
| `despawnPhysicsEntity(...)` | body와 그 body를 endpoint로 참조하는 모든 joint를 함께 제거하고 기존 joint handle을 무효화한다. |
| `stepRigidBodies(...)` | 수동 스텝 또는 테스트에 사용한다. 기본 native 엔진은 자동 스텝이 켜져 있다. 한 프레임에 두 번 계산하지 않으려면 `configureAutoRigidBodyStep(false)`를 호출하거나 씬을 일시 정지한 뒤 사용한다. 자동 스텝 중 수동 호출을 처음 감지하면 콘솔에 한 번 경고한다. |
| body/tile query | nearest, overlap, raycast, segment cast, shape cast query를 제공한다. |

Physics authoring 세부 계약은 [Physics Spec](../physics-spec.md)을 기준으로 한다.

### 통합 3D 물리 연결

`FerrumUnifiedPhysicsApi`의 다음 메서드는 `FerrumEngine`에서 제공한다.
활성 Data Scene에 Physics Spec의 `rigid`와 `arcade`를 적용하면 고정·가변 시간 모두 별도 opt-in 없이 planar native backend를 사용한다.
Physics Spec에서 mode를 생략하면 기본 arcade와 고정 시간을 사용한다. Arcade의 mode 표시·중력0·CCD 꺼짐·solver1/1·sleep 꺼짐 기본값은 유지한다.
`solver.fixedTimestep: false`는 같은 native backend의 가변 시간을 선택한다. `none`은 native backend를 선택하지 않는다.
옵션 없는 Engine은 생성할 때부터 planar native 기본 world를 사용한다([생성 시 backend 기본 정책](#생성-시-backend-기본-정책)).
`physicsBackend: "legacy"`로 만든 Engine에서는 Scene Authoring의 physics를 생략해도 native를 켜지 않는다.
아래 API는 XYZ·단위·capacity를 직접 설정하는 경로다. 파일 저장은 [Native 게임 파일](native-game-files.md)을,
같은 Engine의 롤백은 [메모리 롤백](#같은-engine의-메모리-롤백)을 사용한다. 내부 구조와 안전 규칙은
[물리 기능 맵의 통합 물리 백엔드](../../development/architecture/physics-engine.md#통합-물리-백엔드)를 따른다.

Native 물리는 clock mode와 별개로 scene profile의 실행 소유권을 따른다. `manual`은 직접 step 전까지 native 물체를 정지시키고, `runtime`은 `autoStep: false`가 아니면 자동 step한다. Native 활성 중 `none`으로
바꾸는 요청은 기존 그룹 제거 전에 거절한다. Arcade와 rigid의 동일 world 설정 재적용은 허용하지만 살아 있는 바디가 있는 world의 전역 설정 변경 제한은 유지한다. Native arcade에서도 JSON 진행/물리 저장은 거절하며 같은 Engine 메모리
checkpoint를 사용한다.
Arcade와 rigid solver는 clock mode와 무관하게 native 범위를 따른다. Velocity/position 반복 수는 각각 정수1..32다. F32 변환 뒤 nominal stepSeconds는0.0001..0.1이며, 중력 각 성분은 유한하고 절댓값1,000,000 이하여야 한다. 범위 밖은 설정 전에 거절한다.
Physics world JSON capture/restore는 `physicsBackend()`의 명시적 legacy 결과가 필요하며 getter가 없거나 native/unknown이면 거절한다. Backend가 legacy여도 world/snapshot Spec이 rigid 또는
고정 시간 arcade이면 staging·clear·transaction 전에 거절한다. Legacy JSON helper는 none 또는 fixedTimestep이 명시적 false인 arcade Spec만 지원하며, Arcade의 누락·비boolean clock을 가변 시간으로
해석하지 않는다. 옛 fixed-arcade 파일의 자동 migration·solver 변환은 하지 않는다.
기존 JSON 복원은 legacy clock·metadata만 복구하며 새 Spec의 native 설정을 실행하지 않는다. 일반 가변 Spec authoring을 legacy에 남기는 계약이 아니다.

Data Scene의 native planar world에서 collider-only 객체는 0이 아닌 선형·각속도 또는 Static 이외의 AI pattern이 있으면 implicit kinematic, 없으면 fixed로 가져온다. 한번 implicit mover로 가져온 바디는 속도0·정지
pattern에서도 역할을 유지하고, 명시적 body component가 생기면 해당 type을 따른다. 새 collider-only mover가 World와 native에서 중복 적분되지 않으며, 지원하는 convex implicit mover에는 기본 자동 이동 한도를 적용한다.
Per-entity custom controller 설정은 명시적 kinematic body component가 필요하고 이 component를 제거하면 다음 native 준비에서 해당 설정도 지운다. Rigid body·collider가 모두 없는 velocity entity는 기존
World 이동을 유지한다.

| API | 현재 계약 |
| --- | --- |
| `configureUnifiedPhysics(options)` | Data Scene 또는 planar Shooter·Breakout·Platformer를 설정한다. 기존 body/fixture/joint를 검증해 가져오고 고정 틱·자동 step을 켠다. 연결된 바디가 있으면 재설정을 거절한다. |
| `queryUnifiedPhysicsBodyStates(handles)` | `Uint32Array`의 entity id/generation 쌍을 요청 순서대로 일괄 조회. stale/unbound 핸들은 오류이며 이전 출력은 지운다. |
| `setUnifiedPhysicsVelocities(handles, velocities)` | 핸들당 `Float32Array` 6개(linear XYZ, angular XYZ). 전체 검증 뒤 적용하며 중복 핸들은 마지막 값이 적용된다. |

`UnifiedPhysicsOptions`의 `space`는 `planar-xy` 또는 `spatial`이다. `gravity` XYZ와 `lengthUnit`을 명시한다.
Planar는 Z 이동 및 X/Y 회전을 허용하지 않는다. Spatial은 Y-up이며 상태 좌표는 화면 투영과 별개다.
`stepSeconds` 기본값은 1/60, solver 반복 수는 각각 1, `continuous`는 `true`다.
동적 몸체의 선속도는 초속 400 × `lengthUnit` 월드 단위에서 잘린다(`lengthUnit` 16이면 6400). 이 상한은 설정으로 바꿀 수 없다.
통합 물리 world에서 `continuous`는 Rapier CCD를 켠다. 빠른 동적 물체는 고정
콜라이더를 대상으로 검사한다. 동적 물체의 `ccd: true`는 운동학적 물체와 `ccd`를 켜지 않은 동적 물체도 검사한다.
CCD 대상의 매우 빠른 물체는 통과를 막는 과정에서 부딪힌 직후 잠시 겹칠 수 있다. Rapier의 접촉
풀이가 이후 여러 틱에 걸쳐 분리한다. `lengthUnit: 1`과 0.01초 간격으로 초속 200 월드 단위의
CCD 상자가 캡슐에 부딪힌 장면에서는 허용 겹침 0.005까지 돌아오는 데 약 0.2초가 걸렸다.
`continuous: false`는 CCD를 끄고 틱 단위 접촉은 계속 처리한다. 지정 경로는 매듭에서 틱을 나눈다. 투사체는
틱 시작·끝 타깃 자세의 보간으로 충돌을 검사하므로 한 틱 안에 방향을 바꿔 돌아온 타깃을 놓칠 수 있다.
선택 capacity 기본값은 bodies 8192, colliders 16384, events 4096, characters 128, joints 16384다.
설정 오류·controller의 직접 속도 변경·잠긴 회전·stale 핸들은 예외로 보고하고 기존 상태를 유지한다.

#### 고정·가변 시간 실행

Native world의 clock과 solver는 Rust가 소유한다. 고정 시간은 nominal `stepSeconds`로 실행하고,
`configureFixedTimestep(false)` 또는 `{ enabled: false }`는 같은 world에서 실제 가변 시간 구간을 선택한다.
Boolean 옵션과 `stepSeconds` 생략은 활성 native world의 nominal 값을 유지한다. 명시한 다른 nominal 값은 거절하며,
nominal을 바꾸려면 기존 live-body 제약을 만족하는 새 world 설정이 필요하다.

```ts
// 이미 설정된 native world의 nominal step을 유지하며 가변 시간으로 전환한다.
engine.configureFixedTimestep({
  enabled: false,
  maxFrameSeconds: 0.25,
  maxStepsPerUpdate: 8,
});
```

Native clock의 `maxFrameSeconds`는 유한 f32 `0.0001..102.4`, `maxStepsPerUpdate`는 정수 `1..1024`다.
가변 frame은 두 예산 안의 실제 승인 시간을 균등 구간으로 나누며 각 구간은 `0.0001..0.1`초다.
Scene·tween·입력/AI 이동·지형·캐릭터·물리가 같은 실제 구간을 사용한다. TypeScript에 별도 물리 적분기는 없다.
각 구간이 끝나거나 오류로 반환하면 world/backend dt는 nominal 값으로 복구한다.
입력 edge는 첫 승인 구간에서 한 번 소비하고 held input은 뒤 구간에서도 유지한다.
자동 캐릭터 외력은 첫 실제 구간과 전체 승인 시간의 한도를 진입 전에 확인하며,
예약 impulse는 실제 실행 구간에서 한 번만 소비한다.

음수·NaN·Infinity·f32 변환 뒤 비유한인 시간은 native frame에서 거절한다. 가변 시간의 양수 `0.0001`초 미만 요청도 거절한다.
고정 시간의 작은 양수 입력은 기존처럼 accumulator에 남긴다. 잘못된 시간이나 첫 구간 진입 실패는 시간·입력·예약 impulse를 부분 소비하지 않는다.
뒤 구간 진입에서 실패하면 이미 완료한 구간만 소비로 기록하고 나머지는 제외 시간에 더한다.
0초 가변 frame은 물체·입력을 진행하지 않으면서 렌더 출력을 다시 만들고 해당 frame의 물리 통계를 0으로 갱신한다.

`stepRigidBodies(dt)`의 수동 가변 실행은 `0.0001..0.1`초의 한 구간이며 frame처럼 여러 구간으로 나누지 않는다.
수동 고정 실행은 nominal dt와 일치해야 한다. 자동 실행을 꺼도 일반 frame의 게임 시간과 입력 처리는 별개로 진행하므로,
수동 물리 시간은 호출자가 관리한다.

ABI를 유지하기 위해 `frame.physics.fixedSteps`·`fixedConsumedSeconds`·`fixedDroppedSeconds` 이름을 그대로 사용한다.
가변 시간에서는 각각 실행한 Engine 구간 수·소비 시간·예산/실패로 제외된 시간이다. `fixedTimestepEnabled`는 `false`,
`fixedStepSeconds`는 nominal 값이며 native 내부 하위 step 수는 `frame.unifiedPhysics.frame.backendSteps`로 구분한다.
`interpolate`는 렌더 설정이며 고정 시간의 pose 보간에 사용한다.

Clock version1 capability와 수치 범위를 확인하고 checked setter가 성공한 뒤에만 보간·SDK metadata를 변경한다.
새 clock API가 전혀 없는 이전 backend version1 코어에는 기존 고정 시간 Physics Spec 설정만 계속 허용한다.
가변 시간 Spec·명시적 clock 제어와 부분 구현·잘못된 clock version은 설정 전에 거절한다.
생성 `fixedTimestep` override가 있으면 Spec의 nominal step은 그 제약과 일치해야 한다. Mode는 최초 native 설정에서 생성 값과 비교하고,
활성 native world에서는 Rust의 현재 값을 기준으로 검사한다. 성공한 명시 clock 변경 뒤에도 과거 생성 mode를 다시 강제하지 않는다.
같은 world/clock mode의 `configurePhysicsRuntime` 또는 추가 authored group 적용은 accumulator·예약 입력·frame 상한·보간 이력을 보존한다.
실제 Spec clock mode를 바꿀 때도 현재 frame/step 상한과 보간 옵션을 유지한다. 명시적인 `configureFixedTimestep(...)` 호출은
기존과 같이 clock 누적 상태를 재설정하고 사용자가 지정한 보간 옵션을 적용한다.

#### 생성 시 backend 기본 정책

`CreateEngineOptions.physicsBackend?: "legacy" | "unified"`는 현재와 후속 씬의 기본 선택 정책이다. 생략하면 planar native·가변 시간·자동 실행을 사용한다.
Raw `Engine::new`/`Default`도 같은 기본 선택을 사용한다. `"legacy"`는 실제 실행·import·사용자 물리 설정 전 초기 native 정책만 제거하는 명시적 호환 선택이다.
`"legacy"`로 생성해도 Physics Spec이나 `configureUnifiedPhysics`로 특정 씬을 native에 연결할 수 있다.
`physicsBackend()`는 이 옵션을 되돌려주는 getter가 아니라 Rust의 현재 실제 backend인 `"legacy" | "unified-3d"`를 반환한다.
생성 시 options 최상위와 fixedTimestep 객체를 복사하므로 호출 뒤 원본을 수정해도 생성 정책은 바뀌지 않는다.

```ts
const engine = await createEngine(onFrame, inputProvider, undefined, viewportProvider, {
  physicsBackend: "unified",
  fixedTimestep: { stepSeconds: 0.01 },
});

const runtime = await createFerrumRuntime({
  canvas,
  engine: {
    physicsBackend: "unified",
    fixedTimestep: { stepSeconds: 0.01 },
  },
});
```

생략과 `"unified"` 모두 Rust가 소유한 지속적인 planar·auto 기본 설정을 적용한다. `"unified"`는 기존 명시 선택의 고정 시간 기본값을 유지한다.
Mode·중력·solver·continuous와 step은 생성 시 `physicsMode` 및 `fixedTimestep`에서 resolve하며, `arcade`·`rigid`의 native 범위를 적용한다.
Native 생성의 `none`은 Wasm Engine 생성 전에 거절한다. `fixedTimestep: false`는 native 가변 시간을 선택한다. 기본 정책 version1 또는 native clock version1 capability가 없는 이전 Wasm도 생성에 실패하며 legacy로 내리지 않는다.
무옵션 생성은 native variable clock에 맞게 Physics Spec metadata의 fixedTimestep도 false로 표시한다. `physicsMode: "none"`은 `physicsBackend: "legacy"`와 함께 선택한다. 명시적 fixed override의 step은 실제 clock과 함께 반영한다.

다른 built-in 또는 Data Scene으로 전환하면 저장한 기본 설정으로 새 native world를 설치한다. Physics를 생략한 Data Scene도 이 정책을 따른다.
예외로 physics를 생략한 HD-2D heightSpan/AABB actor 문서는 [통합 캐릭터 이동](../data-scene-spatial.md#통합-3d-물리의-캐릭터-이동)의 장면 단위 legacy 호환 선택을 따른다.
같은 씬의 선택·reset은 현재 world를 유지하며 auto=false 상태와 clock의 frame/step 상한도 보존한다.
기존 `configureUnifiedPhysics`만 사용하면 씬별 선택으로 유지된다.
이 API는 현재 scene을 고정 시간·자동 실행으로 구성하지만 저장된 다음 scene의 clock mode는 바꾸지 않는다.
생성 정책이 켜진 Engine에서도 기존 live-body 제약을 만족하면 현재 Data Scene 설정을 바꿀 수 있지만 다음 다른 씬은 저장한 기본값으로 돌아간다.
명시 `configureFixedTimestep`은 현재 clock과 다음 씬에 사용할 저장 mode도 함께 갱신한다.
새 씬의 형상을 native에 연결할 수 없으면 native 오류로 거절하며 legacy 이동·충돌로 전환하지 않는다.

이 정책의 `setGameSpec`은 같은 Shooter에서 physics를 생략하면 현재 native 설정을 유지하고, 다른 씬에서 Shooter로 전환하면 생성 기본값을 상속한다.
무옵션 native 생성의 명시 game.physics는 mode/clock 우선순위를 검증한 뒤 실제 Shooter reset 이후 native world에 적용하며 자동·수동 소유권은 유지한다.
기존 명시 `physicsBackend: "unified"`는 mode override 뒤 선택 대상의 물리 설정과 비교한다. 같은 Shooter는 현재 설정, 다른 씬에서 전환할 때는 저장 기본값이 대상이며 `none`·이 명시 정책의 설정 불일치는 scene/entity 변경 전에 거절한다.
비교 항목은 clock mode·중력·nominal step·solver 반복·continuous다.
다음 scene의 clock은 Rust의 저장 정책에서 읽으므로 현재 scene만 고정 시간으로 바꾼 경우나 checkpoint 복원 후에도 이를 구분한다.
Physics를 생략한 policy 경로의 `setGameSpec`은 debug만 적용하고 생성 시 clock override를 다시 적용하지 않는다.
Aggregate shape authoring의 명시적 physics 요건은 유지한다.
반환된 Game Spec의 physics와 관측 metadata는 저장한 생성 기본값과 분리한 복사본을 사용하므로 이를 수정해도 이후 씬의 기본 정책을 바꾸지 않는다.
명시적 씬 선택과 sound·texture·tile 작성 API의 암묵적 Shooter 전환 뒤에도 FrameState의 physics metadata를 실제 씬에 맞춘다. 같은 씬의 명시 설정은 유지한다.
동일 Engine 메모리 checkpoint는 Rust의 기본 정책과 이후 씬 선택도 함께 복원한다. 전체 파일은 [Native 게임 파일](native-game-files.md)의 bounded same-build public 세션을 사용한다. 저장된 legacy 정책을 새 native 기본값으로 자동 변환하지 않는다.
Checkpoint는 capture 전에 metadata를 동기화하고 restore 시 Spec과 씬 식별 정보를 함께 복원하며 이 동기화로 물리 tick을 실행하지 않는다.

#### 내장 Shooter의 planar native 선택

기존 `configureUnifiedPhysics`로 내장 Shooter의 물리 이동을 명시적으로 native에 연결할 수 있다.
Raw Engine의 기본 backend는 planar native다. 명시 world 설정은 현재 씬의 설정을 바꾼다.
Shooter는 `space: "planar-xy"`만 지원하며 spatial built-in 설정은 거절한다.
내장 Breakout·Platformer의 별도 planar 경로는 다음 절들을 따른다.
Physics Spec의 planar 설정은 Data Scene과 Shooter에서 사용할 수 있다.

```ts
engine.configureUnifiedPhysics({
  space: "planar-xy",
  gravity: [0, 0, 0],
  lengthUnit: 1,
  stepSeconds: 1 / 60,
});
```

Shooter의 한 Playing 틱은 입력·action·AI·spawn 의도 계산, native import·이동, gameplay 후처리 순서다.
Shooter의 Player·Enemy·Bullet 레이어는 초기 속도0에서도 kinematic으로 가져와 역할을 유지한다.
이동 뒤 world clamp·bullet lifetime/arc·damage·pickup을 처리하고 `prepare_query`로 결과를 동기화한다.
마지막 동기화는 추가 물리 틱이나 예약 force/impulse를 소비하지 않는다.
플레이어·적의 자동 이동은 Wall mask로 막히며 서로 겹치는 접촉 피해·pickup 판정은 유지한다.
정지 actor 아래 추가한 solid tile과의 초기 겹침도 mask·floor 필터를 유지한 최대8회 native contact 복구로 처리하며, 해결하지 못하면 이동 batch를 되돌리고 legacy 보정으로 전환하지 않는다.
기본 template의 Player/Enemy가 trigger여도 World flag를 유지하고 native fixture만 solid로 매핑한다.
따라서 native Player/Enemy 접촉은 ENTER/STAY/EXIT 채널, native Bullet sensor는 TRIGGER_* 채널을 사용한다.
피해·점수는 별도 World gameplay HIT 정책이며, World collider의 trigger 조회와 native 관측 값은 다를 수 있다.
Bullet은 native sensor·kinematic으로 이동한다. Shooter의 기존 swept gameplay·tile impact·pierce·bounce·despawn 정책은 유지한다.
이는 Shooter의 모든 충돌 검색을 native query로 옮겼다는 의미가 아니다.

Title 시작·GameOver 재시작을 누른 `update` 틱은 상태 전환만 수행하고 native 이동·후처리는 다음 Playing 틱부터 실행한다.
같은 활성 Shooter의 authoring 재적용·reset은 native 설정을 유지한다.
다른 built-in 또는 Data Scene으로 전환하면 현재 Shooter world를 폐기하며 생성 시 unified 정책이 있으면 기본 world로 교체한다.

자동 실행이 기본 권장 경로다. `configureAutoRigidBodyStep(false)` 뒤에도 Shooter의 `update`는 현재 정지 pose에서
입력 의도·타이머·gameplay 후처리를 계속 수행하므로 전체 게임 일시정지가 아니다.
직접 `stepRigidBodies`를 호출하면 고정 시간은 nominal dt, 가변 시간은 승인된 한 구간으로 native 이동만 수행하며 Shooter gameplay callback을 실행하지 않는다.
따라서 수동 step과 `update`의 역할을 구분한다.

Native Shooter에서는 legacy Shooter snapshot capture/restore를 상태 변경 전에 거절한다.
같은 Engine의 `captureRuntimeCheckpoint`·`restoreRuntimeCheckpoint`를 사용하며 native JSON 파일 저장은 지원하지 않는다.

#### 내장 Breakout의 planar native 선택

활성 Breakout도 기존 `configureUnifiedPhysics`로 `planar-xy` native를 명시적으로 선택한다.
Raw Engine·Breakout 기본 backend는 planar native이며 spatial built-in 설정은 거절한다.
Physics Spec의 `configurePhysicsRuntime`은 Data Scene과 Shooter를 지원하며 Breakout 설정은 `configureUnifiedPhysics`를 사용한다.

```ts
engine.useBreakoutGame();
engine.configureUnifiedPhysics({
  space: "planar-xy",
  gravity: [0, 0, 0],
  lengthUnit: 1,
  stepSeconds: 1 / 60,
});
```

Breakout이 소유한 paddle·ball은 속도0이나 collider 제거 뒤에도 native kinematic으로 유지하고 일반 자동 controller에서 제외한다.
이 두 entity에 명시적 rigid component를 붙이면 enabled kinematic이어야 하며, 다른 type·disabled component는 설정 변경 전 또는 step admission에서 거절한다.
World의 trigger flag는 유지하되 Player·Bullet·Enemy·Wall 레이어의 native fixture는 solid로 매핑한다.

Playing의 승인 물리 구간은 paddle의 clamp된 목적지를 native에 먼저 반영한 뒤 ball의 실제 native fixture를 지정 target에 sweep한다.
대상은 scene이 소유한 paddle·wall·brick ID이며 같은 레이어의 외부 entity를 자동으로 포함하지 않는다.
같은 시각의 충돌은 paddle, walls 저장 순서, bricks 저장 순서를 우선한다.
Ball은 최초 hit fraction만큼의 속도로 공통 native tick에서 한 번 이동하고 원래 명령 속도를 복구한 뒤 반사·brick effect·피해·점수·despawn을 적용한다.
Paddle 반사는 기존 ContactOffsetX 정책을 유지하며 접촉 offset에 따라 vx가 -285..285, vy가 -285가 되고 벡터를 정규화하지 않는다.
남은 dt를 다시 적분하지 않으며 후처리 결과는 추가 tick 없는 query preparation으로 동기화한다.
표면에서 멀어지는 접촉은 재충돌로 잡지 않지만 실제 초기 침투는 즉시 hit로 처리한다. 회전 CCD나 상대 운동 전체를 보장하는 경로는 아니다.

Title 시작·GameOver 재시작 tick은 level·launch를 재구성하고 이동하지 않는다.
같은 활성 Breakout 선택·reset은 native를 유지하고 다른 built-in 또는 Data Scene 전환은 현재 world를 폐기한다. 생성 시 unified 정책이 있으면 기본 world로 교체한다.
동일 Engine 메모리 checkpoint와 [Native 게임 파일](native-game-files.md)을 지원하며 Breakout 전용 JSON snapshot API는 제공하지 않는다.

Breakout의 수동 실행은 Shooter·Data Scene과 구분한다. `configureAutoRigidBodyStep(false)`의 Playing `update`는 입력 명령만 저장하고 물체를 이동시키지 않는다.
이후 같은 fixed dt의 `stepRigidBodies`가 저장한 명령으로 이동·반사·brick HIT·점수·종료 판정까지 수행한다.
이 step은 입력을 새로 읽거나 Title/restart 전환·일반 gameplay timer를 실행하지 않는다. Shooter와 Data Scene의 기존 수동 실행 계약은 유지한다.

#### 내장 Platformer의 planar native 선택

`configureUnifiedPhysics`는 내장 Shooter·Breakout·Platformer 모두에서 현재 `planar-xy` native world를 명시적으로 설정한다.
Spatial built-in 설정은 거절한다. 무옵션 Raw 생성과 physics 생략 씬은 planar native 기본 정책과 선택된 clock mode를 따른다.
Physics Spec의 `configurePhysicsRuntime`은 Data Scene과 Shooter를 지원하며 Platformer 설정은 `configureUnifiedPhysics`를 사용한다.

```ts
engine.usePlatformerGame();
engine.configureUnifiedPhysics({
  space: "planar-xy",
  gravity: [0, 0, 0],
  lengthUnit: 1,
  stepSeconds: 1 / 60,
});
```

기본 level의8개 물체를 같은 native world에 연결하며 player의 기존28×36 AABB를 유지한다.
기본 속도210·중력900·점프420·낙하 상한760·ground probe2·step12·coyote0.08초·jump buffer0.10초와 기존 authored 튜닝을 사용한다.
Legacy와 native는 속도·점프 타이머의 순수 helper를 공유하고 native geometry가 충돌 검색을 맡는다. 실패 시 legacy collision으로 전환하지 않는다.
Enemy 레이어의 one-way는 하강 방향과 시작 feet/top을 먼저 검사하며, ground probe는 지지 가능한 normal을 가진 후보만으로 가장 가까운 바닥을 고른다.
접선 이동·표면 이탈을 새 충돌로 잡아 점프나 횡이동을 막지 않는다.

이동 발판 carry는 이동 전 선택된 ground가 scene 소유 발판일 때만 적용한다.
발판 자신을 제외한 장애물로 rider delta를 검사하고 발판을 경로 endpoint로 옮긴 뒤 player controller를 실행한다.
계획한 위치를 native에 반영하고 소유 물체의 선속도를0으로 두어 공통 fixed tick에서 중복 적분하지 않는다.
Player·발판은 정지하거나 collider를 제거해도 native kinematic 소유권을 유지하며 일반 자동 controller에서 제외한다.
명시적 rigid component가 있으면 enabled kinematic이어야 하고 configure 변경 전과 step admission에서 검사한다.
Capsule 변환·회전 carry·회전 CCD·동적 지지체 전체를 지원하는 경로로 해석하지 않는다.

Title/restart tick은 level만 재구성하고 물리 이동하지 않으며, 시작에 사용한 Space를 계속 눌러도 자동 점프하지 않는다.
같은 활성 Platformer 선택·reset은 native를 유지한다. 재생성한 소유 entity는 public query 전에 갱신하고 다른 built-in/Data Scene 전환은 현재 world를 폐기한다. 생성 시 unified 정책이 있으면 기본 world로 교체한다.
동일 Engine의 메모리 checkpoint만 지원하며 native 전체 JSON 파일 저장은 제공하지 않는다.

수동 auto=false의 Playing `update`는 수평 axis와 OR로 누적한 jump edge만 저장하고 Platformer 물리 이동·시간·점수를 진행하지 않는다.
같은 fixed dt의 `stepRigidBodies`가 이동·carry·coyote/buffer·물리 시간·점수·landing·종료 판정을 함께 처리한다.
직접 step은 입력을 새로 읽거나 Title/restart 전환을 실행하지 않는다. 예약 명령은 checkpoint에 저장되며 성공한 step에서만 jump edge를 소비한다.
Shooter·Breakout·Data Scene의 기존 수동 계약은 각 절을 따른다.

설정 성공 뒤 frame의 mode·gravity·fixed step·continuous 표시는 native가 수용한 값으로 갱신한다.

```ts
engine.useDataScene();
const body = engine.spawnRigidBody({
  x: 0, y: 0, mass: 1, collider: { type: "circle", radius: 8 },
});
engine.configureUnifiedPhysics({ space: "planar-xy", gravity: [0, 980, 0], lengthUnit: 100 });
const handles = new Uint32Array([body.entityId, body.entityGeneration]);
engine.setUnifiedPhysicsVelocities(handles, new Float32Array([120, 0, 0, 0, 0, 0]));
const state = engine.queryUnifiedPhysicsBodyStates(handles);
```

`UnifiedPhysicsBodyStateBufferView`는 16-word/64-byte 행의 `words`와 `floats`를 제공한다.
`UNIFIED_PHYSICS_STATE_LAYOUT`의 offset은 id 0, generation 1, flags 2, position XYZ 3,
rotation XYZW 6, linear XYZ 10, angular XYZ 13이다. flags의 bit 0은 sleeping이다.
핸들은 최대 65,536개이며 entity id/generation은 float로 변환하지 않는다.
반환 뷰는 다음 조회, Wasm 메모리 확장 또는 engine 해제 뒤 보존되지 않는다. 저장하려면 `.slice()`로 복사한다.
호출마다 native 처리 후 현재 memory에서 뷰를 다시 만들며, 같은 Wasm 메모리를 가리키는 입력은 먼저 복사한다.
직접 생성한 기존 component body는 다음 native prepare/query 또는 유효 physics step에서 연결된다.
Physics Spec 전체 적용은 설정 전에 그룹을 생성하므로 반환 직후 조회할 수 있다.
`capturePhysicsBodyStateBuffer`는 component 소유 2D 행만 읽으며 직접 생성한 native-only 바디는 거절한다.
기존 snapshot API는 새 backend의 solver 상태를 빠뜨린 성공을 반환하지 않고 거부한다.
추가 Web API로 공간 body 생성, controller 입력, body 명령, 공간 query batch, 접촉·센서 이벤트와 관측·진단을 제공한다.

### 공간 바디·형상·캐릭터

`spawnUnifiedPhysicsBody(options: UnifiedPhysicsBodyOptions)`는 native body와 collider 하나, entity를 함께 만든다.
반환값은 기존 `PhysicsEntityHandle`이다. 생성 실패는 바디나 entity를 남기지 않는다.
`removeUnifiedPhysicsBody(handle)`은 연결된 body·joint·controller·entity를 즉시 제거한다.
sprite나 model asset은 생성하지 않는다. 기존 시각 객체는 아래의 binding API로 연결한다.
이 API로 직접 생성한 바디에는 기존 2D rigid-body component가 없으므로 `getPhysicsEntity`는 `undefined`다.
물리 XYZ pose·속도는 `queryUnifiedPhysicsBodyStates`로 읽는다. `getPhysicsBodyHeightSpan`의 elevation은
렌더 오프셋을 적용한 표시 높이이며 물리 pose와 구분한다.

기존 시각 객체에는 `FerrumUnifiedPhysicsBindingApi`의 `bindUnifiedPhysicsBody(entity, options)`를 사용한다.
`createDataSceneRuntimeTarget` 등으로 만든 live entity의 ID·sprite·animation·behavior를 유지하며,
`UnifiedPhysicsBodyOptions`로 지정한 XYZ pose를 즉시 적용한다. 픽셀 위치에서 물리 pose를 추정하지 않는다.
대상은 기존 native binding, rigid-body component, collider가 없어야 한다. Scene 작성 시 body를 생략하고
`collider: "none"`을 지정한 객체를 연결할 수 있다. 잘못된 설정·stale identity·중복 연결은 거부한다.
`unbindUnifiedPhysicsBody(entity)`는 native body와 collider·joint·controller를 제거하고,
entity와 시각 자산은 마지막 표시 위치에 남긴다. 선형·각속도를 0으로 만들어 기존 적분에 의한 이동을 막는다.
충돌 exit와 joint 제거 이벤트는 제거 전 identity를 유지한다. component에서 가져온 바디와 생성된
투사체는 원래 소유 경로에서 제거해야 하므로 이 해제를 거부한다. 해제한 entity에는 다시 연결할 수 있다.
이 연결 API는 설정 시 사용하며 프레임별 pose 동기화는 Rust가 처리한다.
Scene Authoring은 루트 `physics`와 `props.components.body.collider`로 이 경로를 사용한다.
공개 `DataScenePhysicsBodySpec`의 위치는 placement/elevation에서 정하며, Studio의 재생·정지와
배치 변경 및 읽기 전용 XYZ 진단에 연결한다. [작성 계약](../data-scene-authoring.md#단일-3d-물리-월드-작성)을 따른다.
Scene의 `body.character`와 `physics.joints`로 native 컨트롤러·관절을 작성할 수 있다.
HD actor의 WASD·목적지 이동은 spatial Y-up native capsule에 연결했다. 설정과 경계는
[통합 캐릭터 이동](../data-scene-spatial.md#통합-3d-물리의-캐릭터-이동)을 따른다. 기존 AABB actor 데이터는 자동으로 변환하지 않는다.
`physics` 문서의 JSON 진행 저장은 거부한다. 파일 저장은 [Native 게임 파일](native-game-files.md)을 사용한다.
같은 Engine의 메모리 롤백은 아래 `RuntimeCheckpoint` 경로로 지원한다.

`kind`는 `fixed`, `dynamic`(기본), `kinematic-position`, `kinematic-velocity`다.
`pose.position`은 XYZ, `pose.rotation`은 단위 XYZW quaternion이며 기본값은 원점/identity다.
선형·각속도, gravity scale(1), 두 damping(0), `ccd`(false), sleep 허용(true)을 설정할 수 있다.
world의 `continuous`가 켜진 상태에서 빠른 동적 물체는 고정 콜라이더를 검사한다. 동적 물체의 `ccd: true`는
빠른 상태에서 운동학적 물체와 `ccd`를 켜지 않은 동적 물체에 대해서도 검사한다.
`renderOffset`은 물리 XYZ 시각 앵커 오프셋이다. Spatial 위치는 기존 월드의 `(x, y, elevation) = (X, -Z, Y)`로 표시한다.
Planar에서는 Z 위치·속도와 X/Y 회전을 허용하지 않는다.

`collider`의 기본값은 density 1, friction 0.5, restitution 0, surfaceVelocity `[0,0,0]`, sensor false,
category 1, mask `0xffffffff`, local pose identity다. density는 두 모드 모두 **3D 부피 밀도**다.
선택 `contactCorrection`은 velocityRate·maxVelocity·positionRate·positionSlop·velocitySlop을 모두 요구하고
splitImpulse 기본값은 false다. 미지정하면 native contact softness를 사용한다.

| `shape.type` | 입력과 범위 |
| --- | --- |
| `box` | 양의 `halfExtents` XYZ |
| `sphere` | 양의 `radius` |
| `capsule` | Y축 원통의 `halfHeight`(0 이상)와 양의 `radius` |
| `convexHull` | `points`: 4–256개 XYZ 좌표. 평면/퇴화 hull 거부 |
| `triangleMesh` | flat XYZ `vertices` 3–65,536개, flat index triple `triangles` 1–131,072개. fixed/kinematic 전용 |
| `heightfield` | Z방향 `rows`, X방향 `columns` 각각 2 이상, row-major `heights` 최대 65,536개, 전체 X/Z `size`. fixed/kinematic 전용 |
| `compound` | local `pose`와 convex `shape`로 된 `parts` 1–64개. terrain·중첩 compound 금지 |

일반 geometry 좌표/크기 상한은 10,000이며 native geometry 검증을 그대로 따른다.
shape count·길이·index·중첩·quaternion·유한값·capacity를 생성 전에 검사한다. raw wire의 추가/부족 데이터도 거부한다.
이 API는 기존 Physics Spec JSON의 body schema를 확장하지 않는다.

`configureUnifiedPhysicsCharacter(handle, options)`는 position-kinematic body의 단일 solid capsule에 controller를 설정한다.
capsule 장축은 `up`과 나란해야 한다. 재설정은 이전 입력/상태를 초기화하며 `false`는 body를 유지하고 controller만 제거한다.
`UnifiedPhysicsCharacterOptions` 기본값은 up `[0,1,0]`, skinWidth 0.01, maxSlopeAngle π/4,
slideAngle은 maxSlopeAngle, stepHeight 0.3, stepMinWidth 0.2, snapDistance 0.2, maxVerticalSpeed 50, pushMass 0이다.
stepHeight/snapDistance 0은 해당 기능을 끈다. pushMass는 0 또는 0.0001..10,000이다.
고정 계단의 높이는 착지할 계단 윗면이나 모서리가 캡슐의 가장 낮은 점보다 높은 정도로 재며, stepHeight 이하만 오른다.
걷는 속도와 상관없이 오르며, 캡슐은 계단 모서리가 maxSlopeAngle 안에 들어올 만큼만 앞으로 올라선다(최대 stepMinWidth).
움직이는 body(다른 캐릭터 포함) 위의 계단 처리는 Rapier 동작을 그대로 쓴다.
땅은 표면 법선 방향으로 skinWidth의 두 배 안에 있는 걸을 수 있는 면이며, maxSlopeAngle 이하의 가파른 면도 포함한다.
0은 prescribed controller다. 양수는 캐릭터가 동적 물체를 밀 때의 가상 질량이다. 동적 물체에
준 충격의 반작용을 캐릭터의 외부 속도에 반영하며, 외부 힘과 충격도 이 질량으로 적분한다.
들어오는 동적 물체에는 캐릭터가 키네마틱 바디로 작동하며 접촉만으로 자동 밀리지 않는다.
캐릭터는 Rapier KCC로 이동한다. 캐릭터끼리는 서로 막고 표면을 따라 미끄러지며, 운동량을 주고받지 않는다.
벽이 가로막은 외부 속도 성분은 소거된다. 지지체나 키네마틱 장애물에 의해 이동한 거리는
캐릭터 상태에 반영된다. 막힌 발판은 해당 물리 구간의 시작 자세에 머문다. 틱에 구간이 하나면
틱 시작 자세다. 탑승자는 정지한 발판 위에서도 KCC 입력으로 걸을 수 있다.
`carryTranslation`은 틱에 실제로 운반된 변위이며 0이 아니면 `carriedBy`가 운반했던 지지체를 가리킨다.

`setUnifiedPhysicsCharacterVelocities(handles, velocities)`는 핸들마다 up에 수직인 지면 속도 XYZ 3개만 바꾸고 대기 중인 점프를 유지한다. 잘못된 행이 있으면 전체 요청을 거절하고 중복 핸들은 마지막 속도를 쓴다.

`updateUnifiedPhysicsCharacterLimits(handles, configurations)`는 접지·지지체·수직 속도·입력·외력을 유지하며 한도를 일괄 변경한다.
`@ferrum2d/ferrum-web/core`의 `encodeUnifiedPhysicsCharacter(options)`는 설정할 때와 같은 기본값으로 11칸짜리 새 `Float32Array`를 만든다.
인코더는 유한한 f32로 변환할 수 있는지, `up`이 세 성분인지, `pushMass`가 허용 범위인지 확인한다.
계단 높이, `up`의 단위 길이, 경사각 사이의 관계 등은 설정·한도 갱신 호출에서 최종 검증한다. 예를 들어 `{ stepHeight: -1 }`은 행으로 변환되지만 두 호출 모두 거절한다.
여러 캐릭터는 `const rows = new Float32Array(handles.length / 2 * 11)`를 준비하고 핸들 순서대로 `rows.set(encodeUnifiedPhysicsCharacter(options), i * 11)`로 채워 한 번에 넘긴다.
행마다 up XYZ, skinWidth, maxSlopeAngle, slideAngle, stepHeight, stepMinWidth, snapDistance, maxVerticalSpeed, pushMass 순으로 11개 f32를 준다.
up과 pushMass는 기존 값과 같아야 한다.
skinWidth가 캡슐 반지름의 절반 이상이거나 새 수직 속도 한도가 현재 수직 속도의 절댓값 또는 대기 점프 속력보다 작으면 전체 요청을 거절한다.
기본 설정과 같은 수치 범위를 쓰며 중복 핸들은 마지막 행을 적용한다.

`queryUnifiedPhysicsCharacterSupport(handles)`는 통합 공간 world에서 요청 순서대로 독립적인 `Float32Array`를 반환한다.
`UNIFIED_PHYSICS_CHARACTER_SUPPORT_LAYOUT`의 4개 값은 캡슐 발의 월드 Y, 지지 종류(0 공중·1 층 미분류 지지체·2 공간 지형), floor ID, 발을 받치는 지형 표면의 월드 Y다.
로컬 배치와 회전을 적용한 캡슐에서 up 반대쪽 끝을 사용한다.
층이 없거나 지형 편집이 물리에 반영되기 전에는 floor ID가 -1이고 표면 높이 칸은 0이다.
이동 발판은 물리 틱에서 확정한 자세를 쓴다. 발을 지나는 `-up` 방향으로 표면을 찾으므로 똑바로 선 캐릭터는 발의 수평 위치에서 잰 경사면 높이를, 거꾸로 천장에 선 캐릭터는 천장 아랫면 높이를 얻는다. 발이 가장자리 밖으로 나가도 캡슐이 걸쳐 있으면 발 쪽 반구의 중심에서 가장 가까운 지형 표면의 높이를 쓴다.

캐릭터 상태의 `couplingVisits`, `couplingLimitFlag`, `obstacleLimitFlag`, `failedPairCasts`,
`failedObstacleContacts`는 28-word v1 상태의 예약 필드다. 카운터는 0, flag는 false로 반환한다.

```ts
const actor = engine.spawnUnifiedPhysicsBody({
  kind: "kinematic-position", pose: { position: [0, 0.76, 0] },
  collider: { shape: { type: "capsule", halfHeight: 0.5, radius: 0.25 } },
});
engine.configureUnifiedPhysicsCharacter(actor, {});
const actorHandles = new Uint32Array([actor.entityId, actor.entityGeneration]);
engine.setUnifiedPhysicsCharacterInputs(actorHandles, new Float32Array([1, 0, 1, 0]));
```

`setUnifiedPhysicsCharacterInputs`는 핸들당 4개 f32(지면 속도 XYZ, 점프 속력)를 일괄 수용한다.
속도는 up에 수직이어야 하며 계속 유지된다. 점프는 접지된 상태에서 다음 fixed step에 한 번 소비한다.
새 입력은 대기 중 점프를 대체하며 중복 핸들은 마지막 행이 적용된다. 마지막 행 오류도 전체 입력을 거부한다.
이 속도 입력은 매 fixed tick에 다시 요청하는 이동 motor다. 충돌 반작용이 다음 tick의 이동 요청까지
영구히 없애지는 않으므로 입력을 유지하면 추가 운동량을 공급할 수 있다. 외부 impulse로만 생긴 수동 넉백과 구분한다.

양수 `pushMass` 캐릭터에는 `addUnifiedPhysicsCharacterForces(handles, forces)`와
`applyUnifiedPhysicsCharacterImpulses(handles, impulses)`로 핸들당 XYZ f32 3개를 일괄 전달한다.
최대 65,536행이며 값과 누적 결과는 각 축 ±1,000,000의 유한값, planar Z는 0이어야 한다.
중복 행은 더하며 마지막 행·stale handle·누적 한도 오류도 전체 batch를 변경 없이 거절한다.
Force는 `clearUnifiedPhysicsCharacterForces(handles)`까지 유지한다. Impulse는 다음 승인된 캐릭터 simulation interval에서
한 번 소비한다. Clear는 누적 외부 속도와 대기 impulse를 없애지 않는다. Preview·cold admission은 예약 입력을 소비하지 않는다.
별도 character-force capability v1을 사용하며 기존 4-f32 입력과 28-word 상태 layout은 유지한다.
양수 `pushMass` 구성도 이 capability를 요구해 구형 코어의 다른 밀기 동작으로 조용히 실행하지 않는다.

피격 넉백은 게임에서 적용한다. `setUnifiedPhysicsCollisionEventsEnabled(true)`로 이벤트를 켜고,
`drainUnifiedPhysicsCollisionEvents()`의 고체 접촉 진입에서 대상 캐릭터를 찾는다. 게임이 정한
XYZ 충격을 그 캐릭터의 entity 핸들과 함께 `applyUnifiedPhysicsCharacterImpulses`에 전달한다.
충돌 버퍼는 다음 읽기 전에 사용한다.

움직이는 위치·속도 키네마틱과 지정 경로는 각 물리 구간의 이동으로 주변 캡슐을 검사하고 남은 이동으로 밀어낸다.
회전 경로는 Parry의 비선형 cast로 검사한다.
밀림이 다른 물체에 막히면 해당 키네마틱을 막힌 구간의 시작 자세에서 정지시키고
`kinematicPathStops`에 기록한다. 틱에 구간이 하나면 틱 시작 자세에서 정지한다. 탑승자 운반은 동적·키네마틱 지지체의 실제 이동과 회전을 따른다. 발판이 한 틱 안에
왕복해도 계속 실려 있었고 틱 끝에 접지라면 `carriedBy`에 그 발판이 남는다.

`queryUnifiedPhysicsCharacterStates`는 마지막 fixed tick의 28-word/112-byte 상태를 반환한다.
`UNIFIED_PHYSICS_CHARACTER_LAYOUT`에 id/generation, flags, ground collider/body, carriedBy,
translation, velocity, carryTranslation, verticalSpeed 및 query/풀이 비용 offset을 제공한다.
ground/carry 핸들은 해당 physics world의 native object identity이며 **render entity 핸들과 다르다**.
presence flag가 없는 핸들 필드는 무시한다. flags는 접지·슬라이딩·천장·다른 캐릭터/장애물 차단·풀이 한도도 구분한다.
반환 view는 다음 character query, memory.grow 또는 engine 해제 전까지 유효하다. 풀이 한도는 해의 부재나 성능 수용을 증명하지 않는다.

#### 상태와 충돌을 객체로 읽기

칸 번호를 직접 읽지 않으려면 `/core`의 읽기 helper로 borrowed view를 객체 배열로 복사한다.
행마다 작은 객체를 만들므로 개체가 많고 매 프레임 읽는 곳에서는 view를 직접 읽는다.
view가 무효가 되기 전(다음 같은 종류의 읽기 전)에 부른다.

| 함수 | 입력 view | 행 객체 |
| --- | --- | --- |
| `readUnifiedPhysicsBodyStates(view)` | `queryUnifiedPhysicsBodyStates` | `entity`, `position`, `rotation`(XYZW), `planarRotationRadians`, `linearVelocity`, `angularVelocity`, `sleeping` |
| `readUnifiedPhysicsCharacterStates(view)` | `queryUnifiedPhysicsCharacterStates` | `entity`, 접지·충돌 boolean, `groundCollider?`, `translation`, `velocity`, `carryTranslation`, `verticalSpeed` |
| `readUnifiedPhysicsCollisionEvents(view)` | `drainUnifiedPhysicsCollisionEvents`, `queryUnifiedPhysicsCollisionPairs` | `phase`(`"enter"`·`"exit"`·`"active"`), `sensor`, `removed`, `first`, `second` |

캐릭터의 boolean은 `grounded`, `sliding`, `hitCeiling`, `blockedByCharacter`, `blockedByObstacle`, `carried`(움직이는 지지체가 운반)다.
`translation`은 위치가 아니라 마지막 틱에 움직인 양이다. 위치는 body state의 `position`으로 읽는다.
충돌 참가자는 `entity?`(지형이면 없음), `sensor`, `collider`, `terrain?`(`kind`·`id`·`tileIndex`)을 가진다.
`unifiedPhysicsCollisionPartner(event, entity)`는 그 entity가 참가한 접촉에서 반대쪽 참가자를, 아니면 `undefined`를 돌려준다.
누락 여부는 원래 view의 `droppedEvents`·`droppedTransitions`로 확인한다.

```ts
import {
  encodePhysicsEntityHandles, readUnifiedPhysicsCharacterStates, readUnifiedPhysicsCollisionEvents,
  unifiedPhysicsCollisionPartner,
} from "@ferrum2d/ferrum-web/core";

const player = encodePhysicsEntityHandles([playerHandle]);
const [character] = readUnifiedPhysicsCharacterStates(engine.queryUnifiedPhysicsCharacterStates(player));
for (const event of readUnifiedPhysicsCollisionEvents(engine.drainUnifiedPhysicsCollisionEvents())) {
  const other = event.phase === "enter" ? unifiedPhysicsCollisionPartner(event, playerHandle) : undefined;
  if (other?.sensor && other.entity) collect(other.entity);
}
```

### 통합 바디 명령 batch

`FerrumUnifiedPhysicsCommandApi`는 `FerrumEngine`에 포함되며 core에서 타입을 제공한다.
각 호출의 `handles`는 최대 65,536개의 `[entityId, entityGeneration]` 쌍을 담은 `Uint32Array`다.
아래 값 배열은 `Float32Array`이며, 전체 핸들·행 길이·유한값·body 종류·축 제한을 먼저 검증한다.
오류는 예외로 전달하고 앞 행의 pose/속도/힘/대기 target/sleep 상태도 바꾸지 않는다.
같은 Wasm memory의 입력은 native allocation 전에 복사한다. 게임의 바디 제어 루프는 Rust 안에서 실행한다.

| 메서드 | 핸들당 값 | 동작 |
| --- | --- | --- |
| `setUnifiedPhysicsPoses(handles, poses)` | position XYZ + 단위 rotation XYZW, 7개 | 즉시 teleport와 표시 위치 갱신. 중복은 마지막 행 적용 |
| `setUnifiedPhysicsKinematicTargets(handles, poses)` | 동일한 7개 | position-kinematic의 다음 고정 틱 목표. 중복은 마지막 행 적용 |
| `addUnifiedPhysicsForces(handles, forces)` | force XYZ + torque XYZ, 6개 | dynamic body에 지속 외력 추가. 중복 행은 합산 |
| `clearUnifiedPhysicsForces(handles)` | 없음 | 누적 force/torque 제거. 현재 속도는 유지 |
| `applyUnifiedPhysicsImpulses(handles, impulses)` | linear impulse XYZ + angular impulse XYZ, 6개 | dynamic body의 속도를 즉시 변경. 중복 행은 합산 |
| `setUnifiedPhysicsSleeping(handles, sleeping)` | 공통 boolean | dynamic body를 sleep/wake. sleep은 두 속도도 0으로 만듦. 씬 적용 직후처럼 접촉이 아직 없을 때 재워도 다음 틱이 찾는 새 접촉과 그 전에 만든 관절은 깨우지 않음. 깨어 있는 body가 닿거나 관절로 이어지면 깨어남 |

pose는 world XYZ/XYZW, force·torque·impulse는 world 축 기준이다. 입력 벡터 각 성분의 절댓값 상한은 1,000,000이다.
힘은 clear 전까지 유지된다. `addUnifiedPhysicsForces`를 매 프레임 호출하면 기존 힘에 계속 **추가**되므로,
지속 힘을 교체할 때는 clear 후 새 값을 보낸다. 충격은 한 번 적용하며 이후 가속도를 유지하지 않는다.
planar pose는 Z 위치와 X/Y quaternion 성분이 0이어야 한다. force/impulse는 잠긴 축 성분을
native inverse mass/inertia로 제한한다. 잠긴 축의 속도를 직접 지정하는 기존 velocity batch는 거부한다.

`encodePhysicsEntityHandles(handles)`는 entity handle 배열을 위 `handles` 형식의 새 `Uint32Array`로 만든다.
`encodeUnifiedPhysicsPlanarPoses(poses, into?)`는 `planar-xy`의 `{ x, y, rotationRadians? }`를
`setUnifiedPhysicsPoses`·`setUnifiedPhysicsKinematicTargets`가 받는 7개 값으로 바꾼다. z와 X/Y quaternion은 0,
회전은 +Z 축 기준 radian(기본 0)이다. `into`에는 pose마다 정확히 7칸인 배열을 넘겨 매 프레임 재사용할 수 있다.

```ts
import { encodePhysicsEntityHandles, encodeUnifiedPhysicsPlanarPoses } from "@ferrum2d/ferrum-web/core";

const lift = encodePhysicsEntityHandles([handles.lift!]);
const pose = new Float32Array(7);
engine.setUnifiedPhysicsKinematicTargets(lift, encodeUnifiedPhysicsPlanarPoses([{ x, y: 200 }], pose));
```

controller가 소유한 body에는 kinematic target을 지정할 수 없다. teleport는 capsule up 축을 보존해야 하며
완료된 controller 상태와 support를 초기화한다. 기존 대기 입력 자체는 지우지 않는다.
회전 잠긴 position-kinematic body의 target은 현재 회전을 유지해야 한다.
target은 즉시 teleport하지 않고 다음 고정 틱에 움직인다. 캡슐 압착 제약이 목표 중간에서 이동을 멈추면
새 target을 보내기 전까지 그 위치를 유지한다. 이 계약은 최종 회전 장애물/각 CCD 수용을 뜻하지 않는다.

```ts
// 질량 1인 물체의 X 속도에 +3, Z축 각운동량에 +1을 한 번 적용한다.
engine.applyUnifiedPhysicsImpulses(bodyHandles, new Float32Array([3, 0, 0, 0, 0, 1]));
// 지속 힘을 설정했다가 제거해도 이미 얻은 속도는 남는다.
engine.addUnifiedPhysicsForces(bodyHandles, new Float32Array([2, 0, 0, 0, 0, 0]));
engine.clearUnifiedPhysicsForces(bodyHandles);
```

### 통합 공간 조회 batch

`createUnifiedPhysicsQueryBatch(queries)`는 아래 요청을 숫자 버퍼로 만든다.
`engine.queryUnifiedPhysics(batch)`는 최대 256개 요청을 한 번에 Rust로 전달한다.
입력은 재사용할 수 있으며, 반복 조회에서 `batch.values`의 좌표를 변경할 때는
`UNIFIED_PHYSICS_QUERY_LAYOUT.inputStride`(13)와 `inputPosition/inputMotion` 등의 offset을 사용한다.
형상 자체를 바꾸면 builder로 batch를 다시 만든다. TS는 조회 결과를 계산하거나 entity별 Wasm 호출을 하지 않는다.
contact/collision 조회와 같은 scene 계약을 따른다. Data Scene과 native PlanarXy 기본 world를 쓰는 built-in Scene에서
사용할 수 있다. 모든 행의 형상과 제외 entity를 먼저 검증한 뒤 대기 중인 component를 반영하므로, 뒤쪽 행이
잘못된 batch는 상태를 바꾸지 않고 거부된다.

| `type` | 입력 | 반환 `value`와 geometry |
| --- | --- | --- |
| `ray` | origin·direction XYZ, maxDistance, solid(기본 true) | 거리, world hit point·normal. 방향은 native에서 정규화 |
| `point` | point XYZ | 포함 collider. value/point/normal은 0 |
| `overlap` | convex shape, 선택 pose | 겹친 collider. value/point/normal은 0 |
| `sweep` | convex shape, 선택 pose, translation XYZ | 이동 비율 `[0,1]`, target의 world point·normal과 initialOverlap flag |
| `nearest` | point XYZ, maxDistance | collider까지 거리와 최근접 점. normal은 0, 내부이면 inside flag |

query shape는 box/sphere/capsule/convexHull이다. mesh·heightfield·compound는 충돌 **대상**으로 조회한다.
sweep는 회전을 고정하고 translation만 이동시킨다. 이동량 0이면 현재 겹침을 검사한다.
ray 방향의 길이는 1e-8 이상이어야 한다. solid false는 내부 시작점에서 탈출 표면을 찾는다.
ray/nearest 거리 상한과 위치·방향·이동량의 각 성분
절댓값 상한은 1,000,000이다. Planar 모드에서 Z 위치·이동·방향과 X/Y quaternion 성분은 0이어야 한다.

각 요청의 `limit`은 기본 32, 범위 1..65,536이며 batch의 limit 합은 65,536 이하다.
limit이 world의 collider 수용량보다 커도 사용할 수 있다. 한 collider는 한 요청에 첫 hit 하나를 반환한다.
ray/nearest는 거리, sweep는 비율 순이며 같은 값의 hit는 native collider identity 순이다.
point/overlap은 collider identity 순이다. compound 내부 부분마다 별도 행을 만들지 않는다.

선택 `filter`는 category/mask(기본 `0xffffffff`), respectTargetMask(true), includeSensors(false),
excludeBody(entity 핸들), excludeCollider(`{slot,generation}`), planarSpan을 받는다.
`terrain: "all" | "movement" | "projectile" | "vision"`을 지정하면 실제 authored 지형만 조회하고
해당 movement/projectile/vision flag를 결과 limit 적용 전에 검사한다. 이 선택은 지형의 query용 sensor도 포함하며
response mask를 적용하지 않는다. Category/mask 선택과 명시적 제외는 유지한다. 생략하면 기존 일반 query 계약을 따른다.
respectTargetMask false는 상대 mask의 역방향 검사만 생략하고 target category 선택은 유지한다.
planarSpan은 `{floorId?: number, elevation, height}`이며 floorId 기본값은 0이다.
명시적 planarSpan은 범위가 없는 대상도 제외하며 Spatial에서는 사용하지 않는다.
오래된 제외 핸들은 miss로 무시하지 않고 오류로 전달한다. native body/collider 핸들은 해당 world에서만 유효하며
entity 핸들과 구분한다. world를 교체하면 이전 native 핸들을 사용하지 않는다.

반환 `UnifiedPhysicsQueryBufferView`에는 요청별 `summaries`(offset/count/truncated, 3 u32)와
hit의 `words/floats`(19 words/76 bytes)가 있다. summary offset은 바이트가 아닌 **hit 행 번호**다.
hit는 queryIndex·kind·flags, entity/native body/native collider 핸들, value·point·normal·terrain을 포함한다.
`entityPresentFlag`가 없으면 entity 필드는 무시한다. 타일/공간 표면은 native 핸들과 함께
terrainKind 1/2를 반환하며 `terrainId`는 tile layer 또는 surface id, `terrainTileIndex`는 row-major tile index다.
terrainKind 0은 authored terrain이 아님을 뜻한다. truncated flag는 다른 hit가 생략됐다는 뜻이며 총 개수를 제공하지 않는다.

```ts
const batch = createUnifiedPhysicsQueryBatch([
  { type: "ray", origin: [0, 10, 0], direction: [0, -1, 0], maxDistance: 20, limit: 4 },
  { type: "sweep", shape: { type: "sphere", radius: 0.25 },
    pose: { position: [0, 2, 0] }, translation: [0, -4, 0] },
]);
const result = engine.queryUnifiedPhysics(batch);
const rayHitCount = result.summaries[UNIFIED_PHYSICS_QUERY_LAYOUT.summaryCount];
```

조회는 생성·teleport·제거 및 pending authoring geometry를 반영하지만 물리 tick이나 대기 target/input을 소비하지 않는다.
native 조회 실패 시 batch 전체 출력 행을 비운다. 실패는 앞선 authoring 동기화를 되돌리는 transaction은 아니다.
출력 view는 다음 query, memory.grow 또는 engine 해제 전까지만 사용하고 보존할 때 `.slice()`로 복사한다.
native scratch는 world collider capacity까지 커질 수 있으며, 입력 재사용이 geometry 처리 비용을 없애지는 않는다.
최종 밀집 시간·메모리 예산은 별도로 검증한다.

#### 지형 충돌과 렌더 보간

`RenderCommandBufferView.terrainImpacts`는 `TerrainImpactBufferView`의 빌린 24-word 행이다.
`TERRAIN_IMPACT_LAYOUT`으로 actor/entity 세대, native body/collider 세대, 실제 authored terrain과 XYZ point/normal을 읽는다.
Kind 1은 solved impulse·approach speed, kind 2는 swept projectile 도착 fraction을 담는다. Native terrain을 가짜 entity나 tile로 바꾸지 않는다.
`GameplayEvent.kind === "terrainImpact"`의 `payloadBits`는 같은 frame의 행 번호이고 source entity는 absence sentinel `0xffffffff/0`이다.
행은 frame당 최대 4096개이며 생략 수는 `dropped`로 확인한다. 기존 Entity pair impulse/tile DTO는 그대로 유지한다.
다음 native 호출·메모리 성장 전에 읽고, 보존하려면 `snapshotRenderFrameBuffers` 또는 `snapshotFrameBuffers`를 사용한다.
두 helper는 terrain 행의 u32/f32 alias와 signed zero를 소유 복사본으로 보존한다.

움직이는 발판의 표시 mesh는 성공한 authored path·실제 accepted prefix를 고정 시간 보간에 사용한다.
렌더 읽기는 물리 surface·picker·authoring revision을 바꾸지 않는다. `SpatialRenderBufferView.terrainRenderRevision`은
표시 mesh의 GPU cache revision이고 `terrainRevision`은 authoritative source revision이다.
고정 타일은 8×8 셀과 같은 height span을 공유하는 fixed body에 묶되, 셀별 실제 collider/형상·one-way·filter·source identity는 유지한다.
따라서 terrain body ID는 chunk 소유이며 셀 식별에는 collider 세대와 authored terrain source를 사용한다.

### 통합 콜라이더 접촉·센서 이벤트

`setUnifiedPhysicsCollisionEventsEnabled(true)`로 수집을 켜고
`drainUnifiedPhysicsCollisionEvents()`로 native enter/exit를 한 번에 읽는다.
기본값과 월드 재설정 직후는 off다. Data Scene은 `physics.collisionEvents: true`이면 적용·`transition`·`reapply`마다
다시 켠다. enable 상태가 바뀌면 이 스트림의 대기 이벤트와 누락 수를 비우며,
같은 값을 반복 설정하면 유지한다. 이미 접촉 중인 pair의 enter를 새로 만들지 않으므로 처음 켤 때는
`queryUnifiedPhysicsCollisionPairs()`로 현재 목록을 함께 읽는다.

게임 객체의 frame lifecycle 이벤트와 독립적인 **콜라이더 단위** 스트림이다.
한 객체의 여러 fixture를 합치지 않으며, stay는 만들지 않는다. 타일·공간 표면처럼 entity가 없는 접촉도 포함한다.
물리 step에서 시작/종료를 수집하고, 명시적 body/collider 삭제는 이전 세대와 지형 식별자를 보존한 exit를 넣는다.
좌표 변경만으로 새로운 접촉 상태를 계산하지 않는다. 일반 공간 query가 저작 지형을 동기화하면서 제거한
collider의 exit는 기록하지만, 이벤트 읽기 자체는 geometry 동기화·simulation step·예약 입력 소비를 하지 않는다.

`UNIFIED_PHYSICS_COLLISION_LAYOUT`은 22-u32/88-byte row의 offset이다.

| 영역 | 값 |
| --- | --- |
| `phase`, `flags` | enter=0 / exit=1 / active snapshot=2. flags의 sensor=1, 명시적 삭제=2 |
| `first`=2, `second`=12 | native collider identity 순서의 두 참가자. 아래 offset은 각 참가자 시작 기준 |
| `participantFlags`=0 | entity 존재=1, 해당 collider의 sensor=2 |
| `entity`=1, `body`=3, `collider`=5 | 각각 id 또는 slot / generation 두 word. native 핸들은 해당 물리 월드에서만 유효 |
| `terrainKind`=7, `terrainId`=8, `terrainTileIndex`=9 | 0=없음, 1=tile(layer/row-major tile index), 2=spatial surface(surface id/0) |

결과 `UnifiedPhysicsCollisionBufferView`의 `count`, `stride`, `words`를 읽는다.
`droppedTransitions`는 native 큐에서 누락한 전이 수, `droppedEvents`는 Web 소비를 기다리던 별도 큐에서
누락한 수이며 포화 u32 카운터다. 두 큐 모두 월드의 `maxEvents`로 제한하고, drain은 두 카운터도 비운다.
어느 쪽이든 0이 아니면 `queryUnifiedPhysicsCollisionPairs()`의 전체 목록으로 현재 상태를 복구한다.
이는 잃어버린 과거의 순간 접촉을 재생하는 기능은 아니다.

active snapshot은 마지막 step과 명시적 삭제를 반영하고, streaming off일 때도 제공하며 이벤트 큐를 소비하지 않는다.
snapshot은 `maxEvents`로 자르지 않는다. 저장 공간은 실제 활성 pair 수에 따라 증가하므로 밀집 접촉 비용에 주의한다.
두 읽기 API가 출력 버퍼를 공유한다. 다음 collision 읽기·Wasm 메모리 확장·destroy 전에 필요한 값은 복사한다.
기존 frame collision 이벤트의 enable/flush는 이 스트림을 초기화하거나 소비하지 않는다.

```ts
import { UNIFIED_PHYSICS_COLLISION_LAYOUT as C } from "@ferrum2d/ferrum-web/core";

engine.setUnifiedPhysicsCollisionEventsEnabled(true);
// fixed tick 이후, 다음 읽기 전에 필요한 이벤트를 처리한다.
const events = engine.drainUnifiedPhysicsCollisionEvents();
for (let i = 0; i < events.count; i++) {
  const row = i * C.stride;
  const phase = events.words[row + C.phase];
  const sensor = (events.words[row + C.flags] & C.sensorFlag) !== 0;
  // phase/sensor 및 두 참가자 식별자를 게임의 소비자에 전달한다.
}
if (events.droppedTransitions || events.droppedEvents) {
  const active = engine.queryUnifiedPhysicsCollisionPairs();
  // active.words로 현재 접촉 목록을 교체한다.
}
```

### 통합 접촉면·충격량·CCD 관측과 native 진단

| API | 시점과 의미 |
| --- | --- |
| `queryUnifiedPhysicsContactManifolds(options?)` | 현재 geometry를 동기화한 접촉 patch와 두 표면의 XYZ witness. 물리 step·대기 force/target/input은 소비하지 않는다. |
| `queryUnifiedPhysicsObservations()` | 마지막 완료 물리 구간의 충격량, 현재 Engine frame의 CCD 관측, native step/frame 진단을 함께 읽는다. 비파괴 읽기다. |
| `queryUnifiedPhysicsDiagnostics()` | 진단만 읽는다. legacy/unconfigured 월드는 `undefined`이며 새 ABI가 없는 Wasm은 capability 오류다. |

접촉면 옵션의 `categoryA`/`categoryB` 기본값은 모두 `0xffffffff`, `includeSensors`는 false다.
두 collider의 category/mask와 planar floor/span 필터를 적용하며, 요청 category A→B 방향으로 참가자와 법선을 정렬한다.
둘 다 매칭되면 collider identity 순서를 사용한다. fixed-fixed도 검사하며 simulation의 joint 충돌 제외나
body-kind 조합 제한은 적용하지 않는 **기하 조회**다. 생성된 실제 native subshape patch와 모든 witness를 유지한다.
한 patch가 항상 1·2·4개 점을 갖는다고 가정하지 않는다. 법선은 first에서 second 방향이고 penetration은 음수가 아니다.

`maxManifolds` 기본 4096, `maxPoints` 기본 16384이며 각각 1..65536이다.
두 제한 안에 들어가는 **완전한 manifold의 앞부분**만 반환한다. 다음 patch의 모든 점이 들어가지 않으면
그 patch부터 생략하고 `truncated`를 설정한다. `totalManifolds`/`totalPoints`는 출력 제한 전 개수다.
이 제한은 결과 버퍼에 적용되며 native geometry 탐색·임시 저장 전체 비용을 제한하지 않는다.
오류는 이전 contact 출력도 비운다. geometry 조회 결과에 solver impulse를 추정해서 채우지 않는다.

`UnifiedPhysicsContactBufferView`는 `manifolds`와 `points` 두 numeric buffer를 가진다.
각각 `count`, `stride`, `words: Uint32Array`, `floats: Float32Array`로 같은 native 메모리를 읽는다.
`UNIFIED_PHYSICS_CONTACT_LAYOUT`의 offset을 사용한다.

| buffer | word layout |
| --- | --- |
| manifold, stride 27 | first 참가자 0..9, second 10..19, native subshape id 20/21, normal XYZ 22..24, point offset/count 25/26 |
| point, stride 7 | first 표면 XYZ 0..2, second 표면 XYZ 3..5, penetration 6 |

참가자의 상대 offset은 flags=0, entity id/generation=1/2, native body=3/4, native collider=5/6,
terrain kind/id/tile index=7/8/9다. flags의 entity 존재=1, sensor=2와 terrain kind 0/1/2는
콜라이더 이벤트 계약과 같다. entity 없는 tile/surface도 반환한다. subshape id는 backend geometry 식별자이며
저작 타일 id로 해석하지 않는다.

`UnifiedPhysicsObservationBufferView`의 `impulses`/`ccd`는 같은 numeric buffer 형식이다.
`UNIFIED_PHYSICS_OBSERVATION_LAYOUT`은 다음 구조를 정의한다.

| buffer | word layout과 의미 |
| --- | --- |
| impulse, stride 32 | 두 참가자 0..19, fixture category union 20, solver point XYZ 21..23, normal XYZ 24..26, normal impulse 27, tangent impulse XYZ 28..30, approach speed 31 |
| CCD, stride 28 | moving/target 참가자 0..19, 해당 sweep 구간 fraction 20, sweep seconds 21, point XYZ 22..24, normal XYZ 25..27 |

충격량은 실제 solve에 적용한 warm start와 내부 substep을 포함하며 normal은 first→second 방향이다.
tangent impulse는 **second body에 적용된 world-space 마찰 충격량**이며 별도 twist-friction 각충격량은 제외한다.
approach speed는 constraint 생성 당시 각속도를 포함한다. 잠든 접촉과 sensor에는 solved observation이 없다.
`maxEvents`로 제한된 마지막 tick 결과이며 `diagnostics.solvedContacts`는 생략 전 개수,
`impulsesDropped`는 생략 수다. 이전 tick 결과는 geometry 조회·삭제·0초 update가 덮어쓰지 않는다.

CCD normal은 **target에서 moving 방향**이고 fraction은 전체 fixed tick이 아닌 해당 개별 sweep 구간의 비율이다.
frame 시작마다 비우고 그 frame의 모든 fixed/manual tick을 합쳐 최대 4096개를 보존한다.
`ccdObservationsDropped`는 native tick과 Engine frame 제한의 누락 수다. CCD 위치 제한이 속도 충격량을 뜻하지 않는다.
충격량과 CCD의 entity/native/terrain identity는 solve 당시 저장하므로 이후 객체·지형 삭제에도 유지된다.

contact buffer는 다음 contact query, observation buffer는 다음 observation query까지 빌린 view다.
어느 쪽이든 Wasm 메모리 확장 또는 destroy 전에 필요한 값을 복사한다. 진단 객체는 JS 소유 값이며
이 view 수명과 독립적이다. 시각 render offset은 모든 XYZ witness를 바꾸지 않는다.

`UnifiedPhysicsDiagnostics`는 `backend: "rapier3d"`, `legacySolverRowMetricsAvailable: false`,
`fixedSteps`, `authoredJointBreaks`, `ccdObservationsDropped`, `solvedContacts`, `impulsesDropped`,
`step`/`frame`의 `UnifiedPhysicsCounters`를 제공한다. 두 counters의 32개 필드는 다음 그룹이다.

- `kinematicCharacterStops`, `kinematicPathCasts/Failures/Stops`: prescribed 이동 제한 작업.
- `characterPreviewPasses`, `characterPreviewPairCasts/PairContacts`, `characterPreviewCouplingVisits/CouplingLimits`,
  `characterPreviewObstacleCasts/ObstacleContacts/ObstacleFailures`: 71-word v1 진단의 예약 필드이며 항상 0이다.
- `backendSteps`, `ccdSubsteps`, `solverContacts`, `solverConstraints`: 실제 backend/CCD 호출과 solver에 제출한 점·manifold/관절 수.
- `trackedContactPairs`, `dynamicBodies`, `angularBodies`, `sleepingBodies`, `bodiesWoken`, `bodiesPutToSleep`:
  narrow-phase cache와 body 상태. tracked pair는 현재 닿지 않는 cache도 포함한다.
- `islands`, `islandBodies`, `activeIslands`, `sleepingIslands`, `largestIslandBodies`, `brokenJoints`:
  native island와 force/torque 관절 파손. authored geometry-limit 파손은 별도 header다.
- `ccdPredictionChecks`, `ccdClampChecks`, `ccdClamps`, `ccdClampsDropped`: native CCD 검사·위치 제한·관측 누락.

step은 마지막 완료 물리 구간이다. frame은 현재 Engine frame의 작업 수를 합치고 body/island/cache gauge는
마지막 tick 값을 쓴다. frame에서 tick을 실행하지 않으면 frame 수치는 0이며 step은 이전 tick 값을 유지한다.
`stepRigidBodies`가 첫 물리 틱을 시작하기 전에 예외가 발생하면 직전 완료 틱의 `step` 진단과
충돌 관측을 다시 읽을 수 있다. `UnresolvedMotion`은 기존 공개 오류 코드와 ordinal을 유지하는
예약 값이며 현재 제품 경로에서는 발생하지 않는다.
clock 입력(음수·NaN·0.1ms 미만 양수 등), native 준비·commit 실패(Transform 없는 collider, 범위를 넘는
legacy force, capacity 초과 등)로 그 frame의 native step을 건너뛴 경우에도 frame update와 `stepRigidBodies`는
`native physics step skipped` 오류를 던진다. 시계 입력과 가변 프레임의 외력 시간 검사에서 사전 거절한 오류는 해당 호출에만 보고하며 체크포인트와
Native 저장 파일에 기록하지 않는다. 지정 경로와 비캐릭터 대시는 한 틱에 합계 16개까지
진행한다. 이 한도는 입력 소비와 출력 변경 전에 검사한다. 경로 틱은 일반 Rapier 틱과
같이 시작 전 검사를 마친 뒤 완료한다. 조회·gameplay 보조 진단은 계속 진행 가능한
기록으로 남는다.
`UNIFIED_PHYSICS_COUNTER_LAYOUT`은 native 32-word 순서를 제공한다. 기존 solver의 row operation·warm start·
block solve 횟수는 이 값으로 추정하지 않으며 지원된 native 측정으로 표시하지 않는다.

`FrameState.unifiedPhysics`는 통합 backend가 활성일 때 자동으로 채우는 소유 진단 객체다.
Runtime의 debug metrics와 profiler sample에도 같은 값이 전달되고, overlay는 native backend·step·contact·constraint를 표시한다.
선택 `debug`는 마지막 native debug 추출의 `lineCount`, `workUnits`, `truncated`, `unsupportedShapes`, `rejected`,
`projection: "xy" | "xz" | "xyz"`를 제공한다. `queryUnifiedPhysicsDiagnostics()?.debug`도 같은 소유 값을 제공하며 borrowed Wasm view가 아니다.
Debug off에서는 이 객체를 생략한다. Profiler는 nested debug와 counters를 복사·freeze해 이후 외부 수정이 기록을 바꾸지 않게 한다.
DebugOverlay는 객체가 있을 때 `complete`/`partial`/`rejected`와 line/work/projection/unsupported 상태를 표시하며, 객체가 없으면 complete로 표시하지 않는다.
Runtime의 기존 `physicsDebugLineCount`는 renderer가 제출한 flat+spatial 전체 debug 선의 합이며 공간 metadata 선도 포함한다. 순수 물리 선 개수로 해석하지 않는다.
`RuntimeProfiler.snapshot()`의 `maxNativeFrameCounters`는 보존한 **native sample만**의 frame 필드별 최댓값이며,
`nativePhysicsSampleCount`를 함께 확인한다. legacy sample을 0으로 채우지 않는다. trace도 당시 native 값을 보존한다.
이 측정 연결은 성능 합격 기준의 수용을 뜻하지 않으며, 밀집 시간·메모리·크기 예산은 별도로 검증한다.

#### Native 물리 debug geometry

기존 `setPhysicsDebugOptions`의6개 bit로 실제 native7종 shape와13종 관절을 표시한다.
Body pose×fixture local pose를 읽으며 sphere/capsule·곡선은16분할 근사다.
Contacts는 마지막 tick의 cached local manifold를 현재 pose로 재투영한다. Teleport 뒤 다음 tick까지 cache가 남을 수 있으며 새 collision query/solve가 아니다.
CCD는 Engine frame에 보존한 witness/normal이며 이른 물리 구간과 entity 없는 native tile/surface도 포함한다. Entity-only 편의 조회와 대상 집합이 다를 수 있다.
Frame4,096개 또는 native CCD 기록 누락도 debug truncated에 반영하며 geometry와 CCD가 한 line/work 예산을 공유한다.
Broadphase는 shape AABB이며 native BVH node/proxy가 아니다. 관절은 현재 admit된 native frame·body link와 Pulley/Gear 관계를 표시한다.
일시정지 중 legacy joint component를 편집한 것만으로 새로운 native joint를 admit하지 않는다.
추출 전 component/terrain을 prepare_query로 한 번 동기화하며 tick·예약 입력을 소비하지 않는다. 이 import 비용은 work 상한 밖이다.
최대16,384선·65,536 방문 work unit이며 빈 arena slot도 센다. 한도·미지원 형상은 truncated, admission 실패는 rejected로 표시하고 legacy 형상으로 전환하지 않는다.

공간 camera가 활성인 경우 다음처럼 physics 옵션과 깊이 검사만 선택할 수 있다.

```ts
engine.setPhysicsDebugOptions({ colliders: true, joints: true });
engine.setDataSceneSpatialDebug({ depthTest: true });
```

이 경우 native geometry는 기존 XYZ debug packet에만 들어가며 flat line으로 중복하지 않는다.

| 공간 camera | Native backend | 출력 좌표/버퍼 | debug.projection |
| --- | --- | --- | --- |
| 활성 | Spatial | `[x,y,z]`, XYZ packet | `xyz` |
| 활성 | Planar | `[x,z,-y]`, XYZ packet | `xyz` |
| 없음 | Planar | `(x,y)`, flat buffer | `xy` |
| 없음 | Spatial | `(x,-z)` footprint, flat buffer | `xz` |

Planar의 XYZ 높이는 실제 backend extrusion이며 authored heightSpan은 아니다. Flat footprint는 전체3D 표시가 아니다.
Engine physics 옵션만으로 XYZ 선을 만들 수 있다. `{ depthTest: true }`는 joint-only 선에도 유효하며 false는 overlay다.
기존 `physicsDebugLineComposer`는 flat buffer API를 유지한다. Renderer/shader의 flat8-float·spatial11-float ABI는 바꾸지 않는다.
직접 debug setter는 active native에서 capability를 검사한다. Passive Spec debug 적용에는 guard가 없으므로 이전 Wasm의 native 설정은 성공할 수 있지만 미지원 출력 소비는 거절한다.
Debug-off native 실행과 구분하며 모든 이전 버전의 world 설정 전 거절을 보장하지 않는다.
동일 Engine 메모리 checkpoint는 debug 통계·geometry 상태도 보존한다. 밀집 장면 성능과 실기기 수용은 별도로 검증한다.

### 접촉 충격과 연속 충돌 설정

```ts
engine.configureFixedTimestep({ enabled: true, stepSeconds: 1 / 60, interpolate: true });
engine.configurePhysicsContactImpacts({ minApproachSpeed: 10 });
// update 뒤에 읽는다. resting contact cache와 달리 접근 속도를 만족한 충격만 포함한다.
for (const hit of engine.queryPhysicsContactImpacts()) {
  // hit.pointX/Y, normalX/Y, normalImpulse, tangentImpulse로 효과음/VFX를 선택한다.
}
const overflow = engine.getPhysicsContactImpactsDropped();
```

표시 보간은 기본 false이며 dynamic/kinematic rigid body에만 적용한다. 물리 한 step의 표시 지연이
있고 `getPhysicsEntity`/physics query/replay는 현재 simulation 좌표를 유지한다.
충격 수집은 기본 off, 최소 접근 속도 기본값 1이다. query는 비파괴이며 update 사이 최대 4096개를
순서대로 제공한다. 여러 manual step도 다음 update/재설정 전까지 누적된다. 초과분은 dropped 수로 확인한다.
통합 물리 world에서 이 40-byte 행은 Planar의 XY, Spatial의 X와 -Z로 투영한 값이다. Spatial의 투영 법선은
길이가 1이 아닐 수 있고, 수직 충돌이면 0이다. normal impulse는 3D 크기를 유지한다. 높이나 3D 법선이 필요하면
[XYZ 관측](#통합-접촉면충격량ccd-관측과-native-진단)을 사용한다.

`spawnPhysicsJoint({ type: "spring", frequencyHz: 2, dampingRatio: 1, ... })`로 Hz/감쇠비 튜닝을
선택할 수 있다. 범위와 legacy 기본값은 Physics Spec을 따른다.

`capturePhysicsSolverState(handles)`/`restorePhysicsSolverState(buffer)`는 accumulator 8 floats/body와
contact handles/6 floats/contact를 소유하는 cold-path bulk buffer를 사용한다. 복원은 전체 검증 후
적용하고 선택하지 않은 body의 cache는 유지한다. 일반 저장은 logical id와 v1/v2 검증을 갖춘
`capturePhysicsWorldSnapshot`/`restorePhysicsWorldSnapshot`을 우선한다.
`withPhysicsWorldTransaction`은 동기 physics world 변경의 rollback 경계이며 runtime 설정·임의 플랫폼
side effect나 비동기 작업을 transaction 안에 넣지 않는다.


`spawnPhysicsJoint(...)`의 `distance`/`rope`/`spring` 옵션은 `localAnchorAX/Y`,
`localAnchorBX/Y`를 선택값으로 받을 수 있다. 생략하면 각 body center(`0, 0`)에
연결되며, off-center anchor는 Rust solver에서 회전 관성까지 반영된다.
`pulley` 옵션의 `slack`은 기본 `false`이고, `true`이면 rest length 이하에서는
느슨한 줄로 취급해 correction을 적용하지 않는다.
`revolute` 옵션의 `continuousLimit`은 기본 `false`이고, `true`이면
`lowerAngle`/`upperAngle`을 정규화하지 않은 누적 상대 각도 기준으로 적용한다.

`setPhysicsBodyMassProperties(...)`의 `mass`/`inertia`는 양수·finite이고 Rust
`f32`에서 역수도 finite여야 한다. TypeScript API는 0·음수·NaN·Infinity를
Wasm 호출 전에 예외로 거부한다. TypeScript 검증을 통과했더라도 Rust `f32`
변환 결과가 양수·finite가 아니거나 역수가 finite가 아니면 body 상태를 변경하지
않고 `false`를 반환한다. bulk body snapshot restore도 dynamic body의
mass/inertia에 같은 Rust 경계를 적용하고, 위반 시 `false`를 반환한다.

## 2D 기하 변환

Core subpath는 엔진 상태에 접근하지 않는 순수 기하 변환 helper를 제공한다.

| API | 계약 |
| --- | --- |
| `rotatePoint2D(...)` | 원점 기준으로 점을 회전한다. |
| `transformPoint2D(...)`, `inverseTransformPoint2D(...)` | scale → rotation → translation 합성과 그 역변환을 수행한다. |
| `bodyLocalToWorld2D(...)`, `bodyWorldToLocal2D(...)` | body 원점 기준 local/world 점을 상호 변환한다. |
| `physicsColliderWorldCenter2D(...)` | resolved AABB/box, circle, capsule, oriented box, convex polygon의 Rust 기준 world center를 계산한다. |
| `physicsColliderWorldReferencePointCount(...)` | caller buffer에 필요한 point 개수를 반환한다. |
| `writePhysicsColliderWorldReferencePoints(...)` | `[x0, y0, ...]` numeric buffer에 collider reference point를 기록한다. |

```ts
import {
  bodyLocalToWorld2D,
  physicsColliderWorldReferencePointCount,
  writePhysicsColliderWorldReferencePoints,
  type MutablePoint2D,
  type PhysicsGeometryCollider2D,
} from "@ferrum2d/ferrum-web/core";

const body = { x: 320, y: 180, rotationRadians: Math.PI / 2 };
const scratch: MutablePoint2D = { x: 0, y: 0 };
bodyLocalToWorld2D({ x: 16, y: 0 }, body, scratch);

const collider: PhysicsGeometryCollider2D = {
  shape: "orientedBox",
  halfWidth: 16,
  halfHeight: 8,
  rotationRadians: 0,
  offsetX: 0,
  offsetY: 0,
  trigger: false,
  enabled: true,
};
const points = new Float32Array(
  physicsColliderWorldReferencePointCount(collider) * 2,
);
writePhysicsColliderWorldReferencePoints(collider, body, points);
```

단일 점 helper에 `out`을 넘기면 객체를 새로 만들지 않는다. collider helper는 caller가
할당·재사용하는 buffer에 기록하며 point 객체 배열을 만들지 않는다. AABB/box는 world
좌상단부터 시계 방향인 네 꼭짓점, oriented box는 local 좌상단부터 시계 방향인 꼭짓점을
world로 변환한 순서, circle은 중심 한 점, capsule은 start/end, convex polygon은 authored
vertex 순서를 반환한다. 좌표축, anchor, 회전 및 collider별 offset 규칙은
[좌표계와 2D 기하 변환](../coordinate-system.md)을 기준으로 한다.

## Snapshot And Buffer Decoder

| API | 계약 |
| --- | --- |
| `captureGameStateSnapshot(...)` | game state를 저장 가능한 snapshot으로 캡처한다. |
| `restoreGameStateSnapshot(...)` | snapshot을 runtime에 복원한다. |
| `capturePhysicsBodyStateBuffer(...)` | physics body state bulk buffer snapshot을 만든다. |
| `decodeRenderCommands(...)` | Rust render command buffer를 renderer 입력으로 decode한다. |
| `decodeGameplayEvents(...)` | gameplay event buffer를 telemetry object로 decode한다. |
| `decodeEffectEvents(...)` | presentation-only effect detail buffer를 decode한다. |
| `createRenderCommandAccessor()` | Rust `SpriteRenderCommand` layout을 읽어 재사용 가능한 named-field accessor를 만든다. |
| `createBuiltInShooterStateAccessor()` | Built-in Shooter snapshot layout을 읽어 재사용 가능한 named-field accessor를 만든다. |

Legacy Shooter snapshot은 native Shooter의 solver 저장 형식이 아니다.
Native가 활성화되어 있으면 Shooter capture/restore는 상태 변경 전에 거절하며 같은 Engine의 memory checkpoint를 사용한다.
읽기 전용 accessor가 존재한다고 native Shooter의 legacy snapshot capture가 허용되는 것은 아니다.

저수준 `createEngine(...)` 경로에서 raw offset을 직접 계산하지 않는다. accessor는
engine 생성 시 Rust가 내보낸 field enum/offset으로 초기화되며, layout stride가
일치하지 않으면 ABI mismatch로 즉시 실패한다.

```ts
const renderAccessor = engine.createRenderCommandAccessor();

const onFrame = (frame) => {
  renderAccessor.bind(frame.renderCommandBuffer);
  for (let index = 0; index < frame.renderCommandBuffer.commandCount; index += 1) {
    renderAccessor.select(index);
    drawDebugLabel(renderAccessor.x, renderAccessor.y, renderAccessor.textureId);
  }
};
```

`RenderCommandAccessor.bind(...)`와 `select(...)`는 내부 buffer reference와 index만
갱신한다. field getter는 scalar를 직접 반환하므로 accessor 자체가 frame마다 객체나
배열을 만들지 않는다. Wasm memory view는 기존 계약대로 현재 frame 안에서만 소비한다.
`bind(...)` 검증이 실패하면 이전 buffer와 선택을 지우고, `select(...)`가 실패하면
이전 선택을 지운다. 따라서 오류 이후 getter가 오래된 frame을 계속 읽지 않는다.

Shooter snapshot은 `bind(snapshot)` 후 `select(...)` 또는 `selectFirst(...)`로 읽는다.
smoke fixture처럼 snapshot copy를 수정해야 하는 낮은 빈도 경로는
`bindMutable(...)`을 사용한다. `gameState`, `enemySpawnTimer`, `kind`, `x`, `health`,
primary action, dash, melee 같은 명명 필드를 제공하며, raw header/entity index에
의존하지 않는다. `bind(...)`으로 연결한 read-only snapshot에 쓰려고 하면 실패한다.
bind/select 검증 실패는 이전 snapshot 참조, mutable 쓰기 권한, entity 선택을 함께
해제하므로 accessor를 다시 bind하기 전에는 읽거나 쓸 수 없다.

`captureGameStateSnapshot(..., { includeDataSceneState: true })`는 optional
`dataSceneAuthoringDocument`를 함께 받을 수 있다. 이 값은 JSON-compatible
`DataSceneStateSnapshot.authoringDocument`로 hash에 포함되며,
`restoreGameStateSnapshot(...)`은 기본적으로 이를 `applyDataSceneAuthoringDocument(...)`로
다시 적용한 뒤 `applyDataSceneCustomState` callback을 호출한다. 문서가 없거나
`restoreDataSceneAuthoringDocument: false`이면 restore는 기존처럼 빈 Data Scene mode만
활성화한다.

선언 변수가 있는 Data Scene을 `includeDataSceneState: true`로 캡처하면 global 값은
`snapshot.custom[DATA_SCENE_VARIABLES_SNAPSHOT_KEY]`, scene 값은
`snapshot.dataScene.custom[DATA_SCENE_VARIABLES_SNAPSHOT_KEY]`에 기록된다. 일반/built-in snapshot에는
이 저장소를 자동 주입하지 않는다. restore는 적용되거나 이미 연결된 authoring 선언과 두 스코프의
값을 runtime activation 전에 대조하고, reserved payload를 제외한 consumer custom state만 callback에
전달한다. 결과의
`dataSceneVariables`/`globalVariablesApplied`/`sceneVariablesApplied`로 적용 여부를 보고한다.

`0.1.0-beta.7`의 `GameStateSnapshot.version`은 `2`, 신규 `DataSceneStateSnapshot.version`은 `3`이다.
기존 Data Scene v2 파일도 읽으며 기존 해시는 그대로 검증한다. Data Scene lifecycle state는
snapshot/replay hash에 포함되며 restore는 변수 복원 뒤 lifecycle을 복원한 다음 custom callback을 호출한다.
따라서 `paused`와 `levelComplete` 저장은 fresh runtime에서도 같은 상태로 복원된다. version `1`은
validation에서 거절하므로 저장 데이터가 필요한 consumer는 새 버전으로 재캡처 또는 명시적 migration이
필요하다. Built-in Shooter state ABI는 version `19`이며 같은 버전만 읽는다. 버전 사이의 규칙은
[저장과 문서 형식의 버전](format-versions.md)을 따른다. Built-in snapshot은
기존 `title|playing|gameOver`만 허용하고 Data Scene 전용 `paused|levelComplete` code는 복원에서 거절한다.
`includeDataSceneState: true` capture는 active Data Scene에서만 허용되며 restore authoring option의
`activateDataScene: false`는 mutation 전에 거절한다.

beta.7의 `includeDataSceneProgress: true`는 `includeDataSceneState`와 동일한 authoringDocument를 요구한다.
`DataSceneProgressSnapshot`은 `dataScene.progress`의 instance ID별 제거·once interaction consumed·
optional `bodyEnabled`/단일 `colliderEnabled`와 현재 navigation의 기본 비용·obstacle binding 또는
null(clear), authored atlas playback과 native 이동 pose 연결을 표현한다. 일반 capture는 Data Scene v5이며
공간 pose/camera capture는 v6, authored/runtime environment 진행이 있으면 v7이다. 최신 지원값은 7이며 v2~v6 읽기와 기존 해시를 유지한다.
생략한 physics flag는 authored 기본값이다. 복원은 문서 재적용의 새 handle에 연결한다.
잘못된 payload는 씬 활성화 전에 거절한다. 기본 옵션 전체 apply만 지원하며 일반 v5는 위치를 저장하지 않는다.
타이머·추가 spawn은 공간 v6에도 포함하지 않는다. progress가 있으면 authoring 복원을 끌 수 없다. 자세한 제한은
[Data Scene 진행 저장](../data-scene-authoring.md)을 따른다.

일반 consumer는 decoder를 직접 호출하기보다 `FerrumEngine`과 `FrameState`를 우선
사용한다. decoder는 custom renderer, replay, smoke, diagnostic adapter에서 사용한다.


## KTX2 / Basis 압축 텍스처

`TextureLoadOptions.ktx2Url`로 압축 후보 URL을 지정한다. 원래 URL은 필수 이미지 fallback이다.
`AssetManifest.textureOptions`에서도 같은 옵션을 사용할 수 있다.

```ts
await renderer.loadTexture(1, "/assets/atlas.png", {
  ktx2Url: "/assets/atlas.ktx2",
  colorSpace: "srgb",
  signal: abortController.signal,
});
```

WebGL2는 ASTC 4×4 → BC7 → ETC2 RGBA 순으로 실제 지원하는 형식을 선택한다.
ETC1S/UASTC LDR, 단일 2D 이미지, right/down 방향, 4의 배수인 4..8192 크기를 지원한다.
장치 최대 크기가 더 작으면 그 제한을 적용한다. 입력은 64 MiB 이하, mip은 level 0만 업로드한다.
array/cube/HDR/premultiplied 입력과 색 공간 metadata 불일치는 이미지로 fallback한다.
legacy 모드의 alpha 입력도 기존 이미지 혼합 결과를 유지하도록 fallback한다.
`linear-srgb`에서는 straight alpha 압축 텍스처를 지원한다. Native WebGPU는 이미지 URL을 사용한다.
GPU 통계에는 RGBA 환산값 대신 실제 block byte 크기를 기록한다.

기본 decoder는 첫 압축 요청에서만 생성되는 module Worker다. `WebGL2Renderer`의
`ktx2: false`로 끄거나 `ktx2: createKtx2Transcoder(...)`로 공유할 수 있다.
주입한 `Ktx2Transcoder`는 caller가 `destroy()`한다. 내부 생성 decoder는 renderer가 해제한다.
`onKtx2Fallback({ url, ktx2Url, reason })`은 지원 실패, fetch/변환/업로드 실패를 알린다.
`signal` 취소, 같은 ID의 새 load, evict, destroy는 대기 작업을 취소하고 늦은 GPU 업로드를 막는다.
취소는 `AbortError`로 reject하며 fallback이나 placeholder를 만들지 않는다.

| API | 계약 |
| --- | --- |
| `createKtx2Transcoder(options?)` | lazy Worker decoder 생성. 입력 bytes를 복사해서 전송하므로 caller buffer를 detach하지 않는다. |
| `Ktx2Transcoder` | `transcode(data, options)`와 idempotent `destroy()` 계약. |
| `Ktx2TranscoderOptions` | `workerUrl`, `transcoderJsUrl`, `transcoderWasmUrl`로 배포 URL 지정 가능. |
| `Ktx2TranscodeOptions` | `format`, `srgb`, `allowAlpha`, `maxDimension`, optional `signal`. |
| `Ktx2TranscodedImage` | `width`, `height`, `format`, GPU block `data`. |
| `Ktx2TextureFormat` | `astc-4x4`, `bc7`, `etc2-rgba`. |

Worker당 대기 요청 32개, 요청당 timeout 30초다. 마지막 요청 취소 시 Worker를 종료한다.
[압축 텍스처 측정·배포 정책](../../development/quality/compressed-textures.md)을 함께 참고한다.


## 선택적 셰이더 준비

`new WebGL2Renderer(canvas, options)`는 기존 동기 생성 계약을 유지한다.
`await WebGL2Renderer.create(canvas, options, preparation)`는 선택적 async 생성 경로다.
`createRenderer(canvas, { shaderPreparation })` 및 `createFerrumRuntime({ shaderPreparation })`도
같은 준비 경로를 사용한다.
Native WebGPU 성공 경로에는 WebGL2 준비 callback이 없으며 WebGL2 fallback에는 적용된다.

```ts
const loading = new LoadingOverlay(document.body);
const abort = new AbortController();
try {
  const runtime = await createFerrumRuntime({
    canvas,
    shaderPreparation: {
      signal: abort.signal,
      onProgress: (progress) => loading.updateShaderPreparation(progress),
    },
  });
  loading.hide();
  runtime.start();
} catch (error) {
  loading.fail(error);
}
```

`ShaderPreparationOptions`는 `signal`, `timeoutMs`(기본 30,000, 0 초과 120,000 이하),
`onProgress`를 받는다. 준비 중에는 renderer 객체를 반환하지 않는다. 화면 이탈이나 요청 취소 시
AbortController를 abort하면 `AbortError`로 종료하고 중간 Shader/Program을 해제한다.
완료 후에는 기존 `renderer.destroy()`로 해제한다. callback 오류도 생성 실패로 처리한다.

`ShaderPreparationProgress`는 `phase: compiling | ready`, `completedPrograms`, `totalPrograms`,
`parallelCompile`, `elapsedMs`를 제공한다. 현재 sprite/debug/lighting/shadow/fullscreen 총 5개다.
`ready`는 프로그램뿐 아니라 renderer 구성 완료를 뜻하며 게임 에셋이나 첫 GPU frame의 완료를 뜻하지 않는다.
`LoadingOverlay.updateShaderPreparation`는 진행률과 준비 상태를 표시하되 전체 로딩 완료를 선언하지 않는다.
전체 runtime/에셋 준비 뒤 caller가 hide/complete한다.

지원 기기는 `KHR_parallel_shader_compile` 완료 상태를 poll한 뒤 link 상태와 uniform을 조회한다.
미지원 기기는 프로그램 사이에 event loop를 양보하지만 link 상태 조회가 동기적으로 멈출 수 있다.
shader compile/link driver 호출 자체나 첫 draw의 지연까지 제거하지 않는다.
context loss, timeout, 컴파일/링크 실패는 reject하며 context 자동 복구는 제공하지 않는다.
[측정과 검증 범위](../../development/quality/shader-preparation.md)를 참고한다.


## Data Scene native runtime

`createDataSceneView`, `DataSceneView`, `DataSceneViewOptions`, `DataSceneViewSnapshot`,
`DataSceneCameraOptions`는 `/core`에서 제공한다. `CameraRigController`, `resolveCameraRigSpec`,
`clampCameraToBounds`도 `/core`에서 사용할 수 있다. `/authoring`의 `DataSceneBodySpec`은 optional
static/kinematic/dynamic body와 sprite의 같은 핸들 연결을 정의한다. dynamic
작성은 `mass`, `gravityScale`, `linearDamping`, `angularDamping`, `canSleep`,
`material: { friction?, restitution? }`를 지원한다. 기본 mass는 1이며 collider geometry로 관성을
계산한다. simulation은 `configureAutoRigidBodyStep` 또는 `stepRigidBodies`로 실행한다.
authored handle을 native collider obstacle과 progress 저장에 함께 사용할 수 있지만 progress는
일반 v5는 물리 pose를 저장하지 않는다. 공간 v6의 billboard pose는 [공간 저장](../data-scene-spatial.md) 계약을 따른다.
bodyEnabled=false는 collider flag와 독립적으로 모든 body 공간 query와
cast에서 제외하며 `getPhysicsEntity`/bulk state 조회는 계속 가능하다. 자세한 기본값·호환 계약은
[Data Scene native runtime](../data-scene-native-runtime.md)을 따른다.
[Data Scene native runtime](../data-scene-native-runtime.md)에서 정렬·원점·색 공간·카메라·좌표·조명 계약을 확인한다.

## Data Scene 표현 확장 (#68~#70, 0.1.0-beta.3)

`/core`, `/authoring`은 `DataSceneSpriteAnimationSetSpec`, `DataSceneSpriteAnimationUpdate`,
`DataSceneSpriteAnimationState`, `DataSceneSpriteAnimationDirection`, `resolveDataSceneSpriteAnimationSet`, `DirectionalLight2D`,
`resolveDirectionalLight2D`, `DataSceneGroundShadowSpec`, `DataSceneGroundShadowStats`를 제공한다.
`FerrumEngine.configureDataSceneSpriteAnimation`, `updateDataSceneSpriteAnimations`,
`dataSceneSpriteAnimationState`, `setDataSceneGroundYScale`, `cameraGroundYScale`, `setDataSceneSun`,
`dataSceneGroundShadowStats`와 `view.setGroundYScale/setSun`의 사용법은
[애니메이션·투영·태양 그림자](../data-scene-presentation.md)에 정리했다.
현재 소스의 명시적 clip은 최대 256프레임, 프레임별 ms·reverse/pingpong·opt-in frame/completed 이벤트를 지원한다.
시간·seek·이벤트 예산과 저장 호환은 [클립 계약](../data-scene-presentation.md#캐릭터별-atlas-클립)을 따른다.

#73 B2의 `DataSceneGroundShadowSpec.shape: "alpha"`는 기존 texture/frame/flip의 alpha를
지면에 투영한다. 기존 ellipse/box는 유지한다. render buffer의 `groundShadowProjection` 세 f32와
flag 32를 함께 소비하며 15-float command layout은 유지한다. `0.1.0-beta.5`부터 제공한다.
현재 소스에서는 flat `LightingScene2D.directionalLight`를 함께 설정하면 지면 그림자를 별도 R8 마스크로
합성해 태양빛만 차폐한다. 중복 차폐율·upright alpha·OFF·비용·기존 standalone 경로의 호환 범위는
[태양 합성 계약](../data-scene-presentation.md#flat-태양광의-지면-그림자-합성)을 따른다.
현재 소스의 `DataSceneGroundShadowSpec.shape:"volume"`은 필수 `width/depth/height`와 선택형
`roofHeight/offsetX/offsetY`로 건물의 그림자용 도형을 작성한다. 기존 shape의 값 표현은 유지하며
정규화 타입은 shape별 union이다. 별도 flat sun·새 Wasm bulk sidecar가 필요하고 custom renderer는
`supportsGroundShadowVolumes:true`를 선언한다. sprite-only RenderTexture에서는 이 새 도형을 거절한다.
세부 범위와 메모리 수명은 [volume 계약](../data-scene-presentation.md#건물의-입체-그림자-도형)을 따른다.


## Data Scene gameplay / navigation (beta.7부터)

`physics` world에서는 기존 `meleeAction` 레시피를 native shape body에 사용할 수 있다.
실제 body 중심·도형·WALL 시야를 사용하고, spatial 높이와 planar 논리 높이를 각각 적용한다.
공격자의 첫 enabled fixture가 상호 mask를 결정하며, 복합 대상은 한 번만 피해를 받는다.
입력/타이머와 쿨다운은 기존 API를 공유한다. 상세 작성 계약은
[Native melee·dash](../data-scene-authoring.md#native-meleedash)를 따른다.
명시적 native body의 전투 이동은 실제 물리 좌표에서 표적을 선택하고 같은 Rust 고정 tick에서 실행한다.
기존 movement API를 재사용하며 새 per-entity JS/Wasm 프레임 호출을 요구하지 않는다.
캡슐/동적/키네마틱의 이동 계약과 길찾기 미완 범위는
[통합 물리의 전투 이동](../data-scene-authoring.md#통합-물리의-전투-이동)을 따른다.
`configureDataSceneGameplay`는 native Y-up capsule의 Chase 경로 실행도 제공한다.
`supportsDataSceneNativeCombatNavigation()`은 native capsule Chase의 작성/실행 연결을 지원하는 빌드에서 true다.
`physics.space: "spatial"` JSON은 이 기능을 검사한 뒤 source capsule·target shape body·개별 정지 거리와 입력 actor 소유권을 검증한다.
native `dataSceneCombatNavigationSchedulerStats()`의 cachedRoutes/cacheHits는 실제8개 경로 cache와
성공한 capsule 합류를 집계한다. searchSlices/frameSearchWorkUnits에는 재개한 connector 검사도 포함한다.
합류할 직선이 막히면 같은 bounded A*로 우회하고 실제 꺾임점과 cached waypoint suffix를 함께 실행한다.
전체 경로는 4096점, outer update의 공유 work는 1,000,000, 검색 slice는 262,144 이내다.
최대64명 source의 서비스 시작점은 tick마다 순환한다. Chase의 peer 회피는 검증된 다음 waypoint에 대해
대기·측면 이동을 선택하고 반복 역행을 피한다. Seek의 별도 steering detour 정책은 유지한다.
Planar 목적지 이동과 grid obstacle은 별도 World collider 없이도 실제 Native shape·pose·local offset을 사용한다.
시각적 render anchor를 물리 위치로 사용하지 않으며 enable·generation 변경도 조회에 반영한다.
`supportsDataSceneNativeCombatCrowd()`는 native capsule의 상대 속도 예측·지형 검사·budgeted 회피를 지원할 때 true다.
기존 crowdAvoidance 설정을 사용하며 이전 SDK/native 빌드는 적용 전에 거절한다. crowd7u32 진단에는 실제
정지/대기/peer 검사/회피 수를 기록한다. `supportsDataSceneNativeCombatMovement()`는 native all-pattern의
SeekTarget 경로/회전 보간과 Accelerate의 틱당 가속·지형 검사·공유 budget 소유권을 지원할 때 true다.
일반 v6 또는 이전 native Chase 빌드는 새 capability가 없으면 all-pattern 적용 전에 거절한다.
세 패턴은 같은 source 용량과 선택 crowd를 공유한다. 이동 의도는 Rust가 보관하며 메모리 `RuntimeCheckpoint`에도 포함된다.
native JSON 진행 저장은 아직 지원하지 않는다.
명령형 native 설정의 거절은 boolean 결과로 확인한다. render ABI/layout과 기존 진단 단어 수는 유지한다.


`dashAction`도 native 키네마틱 shape body에서 같은 고정 tick으로 실행한다. capsule은 이동/점프를 합성하고,
다른 키네마틱은 이동 장애물까지 swept 경로로 검사한다. 일반 경로는 발판과16개 한도를 공유한다.
기존 JSON 물리 snapshot은 계속 미지원이다. 메모리 rollback은 `RuntimeCheckpoint`를 사용한다.
자세한 한도와 native/기존 경로 구분은 위 작성 계약을 따른다.

- `engine.configureDataSceneGameplay({ primaryActor?, interactionInputActionId? })`: Data Scene 실행 활성화.
  주인공은 generation handle이며 입력 ID 생략 시 자동 근접 interaction, 지정 시 가까운 대상 한 곳에 적용한다.
- `engine.configureDataSceneNavigation(spec, entityHandles?)`: 최대 4096칸 단일 XY grid를 교체한다.
  현재 소스의 optional `spec.obstacles: [{ instanceId, cells: [{ column, row }] }]`는 apply 결과의
  `entityHandles`가 필요하다. 선언한 solid collider의 body/collider 비활성화·제거·재활성화를 Rust가
  통행 비용과 경로에 자동 반영한다. 전체 문서 apply/진행 복원은 handle 연결을 수행한다.
  문서 검증은 선택 fragment와 적용 옵션의 instance를 사용하고 빈 슬롯 배열은 activation 전에 거절한다.
  collider-only instance도 지원하며 `setPhysicsColliderEnabled`는 body 유무와 독립적으로 변경 성공 시 true를 반환한다.
  `cells` 대신 `collider: true`를 지정하면 현재 collider XY 경계와 겹치는 칸을 계산한다.
  위치/크기/회전 변경도 추적하며, 자동 obstacle은 최대 64개다. 보수적인 AABB coverage이며
  actor 반경 팽창은 하지 않는다. 이 확장은 beta.7 배포물에는 없다.
- `engine.setDataSceneNavigationCost(column, row, cost)`: 0=막힘, 1..65535=기본 지형 비용.
  활성 obstacle은 비용 수정 뒤에도 차단을 유지한다. 동일 기본값/잘못된 위치는 false.
- `engine.clearDataSceneNavigation()`: Data Scene navigation을 제거한다.
- `queryTilemapNavigationPath/Waypoint`: 활성 Data Scene의 grid를 조회한다. 캐릭터를 자동 이동시키지는 않는다.
- `/core` exports: `DataSceneGameplayOptions`, `DataSceneGameplaySpec`, `DataSceneNavigationSpec`,
  `resolveDataSceneGameplaySpec`, `resolveDataSceneNavigationSpec`.

`engine.configureDataSceneCollisionTilemap(options | false): boolean`은 활성 Data Scene의 collision-only 타일 grid와
HD-2D 정의를 bulk 교체한다. `/core`는 `DataSceneCollisionTilemapOptions`,
`DataSceneCollisionTileDefinition`을 export한다. columns/rows 각각 1..256, tile ID·정의 최대256개,
0=빈 칸, 정확한 row-major tiles 길이와 f32 bounds를 검증한다. false는 clear이며 scene activation은 하지 않는다.
Native 지형·현재 연결된 capacity를 사전 검사하며 실패는 기존 grid를 보존한다. 그래픽 타일을 생성하지 않는다.
Planar Scene JSON의 선택 `physics.collisionTilemap`도 같은 객체를 사용하며 spatial에서는 거절한다.
자세한 defaults·ramp·실패 계약은 [충돌 타일맵](../physics-spec.md#native-hd-2d-수동-이동과-충돌-타일맵)을 따른다.

`moveHd2dKinematicBodyWithTilemap`도 planar native world에서는 같은 형상 검색으로 최대8회 move-and-slide를 수행한다.
대상은 component 소유 단일 solid AABB kinematic body다. 공통 surface metadata로 계단/경사·낙차·층·다리 아래를 처리하며,
변경된 높이의 도착 형상이 막혀 있으면 이동을 되돌린다. Native pose/pair span과 World 출력이 함께 갱신된다.
호출은 tick·예약 impulse·속도·누적 회전각을 소비하지 않으며, 미지원 source/space에서 legacy fallback을 하지 않는다.

통합 planar world의 자동 물리는 component 소유 kinematic의 입력 속도를 승인 물리 구간당 한 번 native 충돌 검색·미끄러짐으로
처리한다. 지원 source는 AABB·회전 박스·원·캡슐·볼록 다각형 및 이 형상들을 여러 fixture로 구성한 복합 충돌체다.
source의 비활성·sensor fixture는 이동 검색에서 제외하며, 활성 solid fixture는 모두 지원 형상이어야 한다.
검색은 각 fixture의 실제 회전·offset·형상을 사용하고 상호 mask·sensor/enable·floor/height를 적용한다.
높이·층 전환 뒤 도착 검사는 활성 solid fixture 전체에 적용한다. Edge·chain·mesh source나 직접 생성한 native body에는
이 component controller를 자동 부착하지 않는다. 해당 body는 기존 native 이동 계약을 유지한다.
지형 surface 참조점은 단일 AABB에서는 collider 중심, 다른 형상과 복합 source에서는 body/entity 원점이다.
충돌 검색·도착 검사와 달리 전체 source footprint를 타일에 rasterize하지 않는다.

입력 코드가 `setPhysicsBodyVelocity`로 속도를 정하면 별도 수동 이동 호출 없이 벽을 검사한다. 속도는 다음 틱의 이동 명령으로
유지하며 WASD를 속도로 변환하는 코드는 게임이 담당한다. 목적지 route·대시·projectile 이동과 자동 sweep을 중복 실행하지 않는다.
상대 운동·회전 CCD·동적 밀기 수용은 별도 미완 범위다. 위 수동 HD-2D API와 XY 목적지 route의 단일 AABB source 계약은 유지한다.

### 자동 planar 캐릭터 이동 설정

`engine.configureDataSceneKinematicController(handle, options | false): boolean`은 캐릭터별 자동 이동 설정을 교체한다.
`/core`는 `PhysicsKinematicControllerOptions`를 export한다. 선택 필드와 기본값은 다음과 같다.

| 필드 | 기본값 | 범위·의미 |
| --- | --- | --- |
| `solidMaskBits` | `0xffffffff` | u32. source/target의 상호 collision mask에 추가 적용 |
| `maxIterations` | `4` | 정수 `1..8`. 틱당 sweep/slide 반복 상한 |
| `maxStepHeight` | `0` | 유한 f32 `0..65536`. 허용할 계단·경사 상승 높이 |
| `maxDropHeight` | `0` | 유한 f32 `0..65536`. 허용할 하강 높이 |
| `allowLedgeDrop` | `false` | 절벽·표면 밖 하강 허용 여부 |

```ts
engine.configureDataSceneKinematicController(actor, {
  maxStepHeight: 8,
  maxDropHeight: 16,
  allowLedgeDrop: true,
});
engine.setPhysicsBodyVelocity(actor, 40, 0);

// 캐릭터별 재설정을 지우고 위 기본값으로 복원한다.
engine.configureDataSceneKinematicController(actor, false);
```

옵션은 생략 필드를 기본값으로 채운 **전체 설정 교체**이며 이전 설정과 병합하지 않는다.
`false`는 기본값 복원이다. 자동 controller를 끄거나 충돌을 무시하는 명령이 아니다.
옵션 설정에는 활성 Data Scene의 planar native world와 component 소유 kinematic 및 지원하는 활성 solid source fixture가 필요하다.
`false` 초기화는 현재 세대의 component 소유 entity라면 source가 잠시 비활성·미지원 형상이거나 dynamic으로 변경된 상태에서도
허용한다. Planar native world·현재 handle·component 소유권은 초기화에도 필요하다.
잘못된 JS 필드·타입·범위는 native 호출 전에 throw하며, 해당 Wasm 메서드가 없는 빌드도 throw한다.
stale handle·다른 scene/backend·잘못된 소유권이나 옵션 설정의 미지원 source는 false를 반환하고 이전 설정을 보존한다.
설정은 낮은 빈도의 runtime API다. 같은 옵션 객체를 Physics Spec과 planar Scene JSON의 기존 kinematic body에
선택 `kinematicController`로 작성할 수 있다. 작성 값의 `false`는 거절하며 생략·`{}`는 기본값을 사용한다.
Spec은 rigid/arcade의 고정·가변 시간을 지원하며, Scene JSON은 명시적 planar physics와 enabled solid convex source를 요구한다.
[JSON 작성·실패 복원 계약](../physics-spec.md#자동-controller-json-작성)을 따른다. Studio는 작성 JSON과
실제 native quaternion·각속도를 읽기 전용으로 표시하며 controller runtime 적용 여부는 unknown으로 구분한다.
새 API를 호출하지 않은 캐릭터에는 위 기본값을 적용한다. 설정은 같은 Engine의 메모리 checkpoint와 함께 복원한다.

기존 2D component AI도 native 바디 변경 반영 후 같은 물리 구간에서 steering과 목표 선택을 실행한다.
목표 native body의 render offset 대신 실제 물리 위치를 사용하며, 예약 force/impulse는 steering 다음에 한 번 적용한다.
통합 planar world는 legacy 공간 `combatNavigation` 조합을 설정 시 거절한다. 활성 legacy 공간 navigation을 둔 채
native world로 전환하는 것도 거절하므로 먼저 navigation을 해제해야 한다. XY 주인공 목적지 grid 이동은 계속 지원한다.

목적지 이동은 별도 명령으로 실행한다. `/core`는 `DataSceneMoveOptions`,
`DataSceneMoveStatus` 타입을 export한다.

- `engine.moveDataSceneActorTo({ x, y, speed, arrivalRadius?, solidMaskBits?, cancelOnInput? }): boolean`:
  primary actor의 경로를 시작/교체한다. component가 소유하는 활성 kinematic body와 solid AABB 하나 및 navigation이 필요하다.
  기본 반경 0.5, 모든 solid layer, W/A/S/D 취소 활성이다. 잘못된 옵션은 throw하며
  조건 불충족/경로 없음/float32 셀 중심이 다른 칸으로 반올림되는 경로는 기존 이동을 보존하고 false를 반환한다.
- `engine.cancelDataSceneMove(): boolean`: moving 상태만 취소한다.
- `engine.dataSceneMoveStatus(): DataSceneMoveStatus | undefined`:
  `idle/moving/arrived/blocked/cancelled`, Data Scene 밖에서는 undefined다.

Rust가 waypoint별 거리 예산과 sweep을 처리한다. 통합 planar world에서는 actor의 실제 native box pose·회전·offset으로
검색하며 native 전용 장애물과 타일 지형도 검사한다. 센서·비활성 body와 상호 mask·native 층/높이 정책을 적용하고,
병진 이동은 첫 충돌에서 멈춘다. actor가 만든 SharedShape를 재사용하고 step당 한 번 component/지형 변경을 준비한다.
검색은 물리 tick이나 다른 body의 예약 force/impulse를 소비하지 않는다. Native pose를 World에 반영한 뒤
기존 AABB 타일 보정은 실행하지 않는다. Native가 없을 때는 기존 AABB 경로다.

직접 생성한 native-only actor·다중 collider·capsule은 이 XY API의 대상이 아니다. 공간 capsule actor에는
`moveDataSceneSpatialActorTo`를 사용한다. Native 전용 장애물을 grid 통행 비용에 자동 등록하거나 회전 CCD·동적 밀기를
추가하는 기능은 아니다. grid/위치 변경 시 다음 step에 재탐색하고,
막히면 blocked로 정지한다. pause는 경로를 유지하고 complete/gameplay 재설정은 취소한다.
작은 변위도 sweep하며 중간 코너는 거리 tolerance로 생략하지 않는다. 도착 반경 0은 float32 목적지까지 이동한다.
reset/전체 reapply는 idle이다. 경로·이동 상태·위치는 JSON 진행 snapshot에 포함하지 않는다. 동일 Engine의 메모리 `RuntimeCheckpoint`는 진행 중인 경로·fixed remainder와 native 상태를 함께 복원한다.

- `engine.configureDataSceneMovementAnimation(spec | false): boolean`: 주인공의 기존 clip을
  idle/walk × up/down/left/right에 연결한다. 각 pose는 `{ clip, flipX?, flipY? }`이고
  `initialDirection`은 기본 down이다. `/core`는 `DataSceneMovementAnimationSpec`,
  `DataSceneMovementAnimationPose`, `DataSceneMovementDirection` 타입을 export한다.
  경로 이동/도착/막힘과 실제 수동 이동에 맞춰 Rust가 전환하며 동일 clip의 시간은 유지한다.
  잘못된 JS 설정은 throw, 없는 주인공/playback/clip은 false이며 기존 설정을 보존한다.
  성공한 주인공 수동 playback 명령 또는 clip 재설정은 자동 연결을 해제한다. `false`는 현재 playback을
  바꾸지 않고 해제한다. gameplay 재설정/전체 reapply/restore 뒤에는 다시 연결해야 한다.
  설정은 runtime 전용이며 진행 snapshot에는 포함하지 않는다. 방향·pause·수동 연출의 상세 규칙은
  [자동 연결 계약](../data-scene-authoring.md#이동애니메이션-자동-연결-beta7부터)을 따른다.

설정·이동 명령은 다른 씬에서 false를 반환하고 씬을 전환하지 않는다. Shooter tile setter도 Data Scene을
암묵적으로 전환하지 않는다. 동적 save 범위와 single-plane 제약은
[Data Scene 계약](../data-scene-authoring.md)을 따른다.


현재 Data Scene progress v5는 authored `animationSet` instance의 clip·소수 경과 시간·pause·flip을
저장한다. native movement animation policy와 현재 방향도 자동 복원한다. 과거 v2/v3/v4는
해시를 유지하며 읽고, playback이 없는 저장은 초기 clip을 사용한다. 계약은
[진행 저장](../data-scene-authoring.md)을 따른다.

## Data Scene 공간 경로

`createDataSceneSpatialView`, `resolveDataSceneSpatialSpec`, `resolveSpatialCameraSpec`과
`SpatialTerrainSurface.render`는 기본 true이며 false는 물리·picking·debug용 proxy를 유지하고 렌더/그림자 제출에서 제외한다.
이 경우 texture와 true shadow flag를 거절하며 native capability v1이 필요하다. 기존 frame ABI와 저장 버전을 유지한다.

`DataSceneSpatialSpec`, `SpatialCameraSpec`, `SpatialPoint`, `SpatialTerrainSurface`, `SpatialSurfaceConnection`,
`SpatialMoveOptions`, `SpatialMoveStats`, `SpatialBillboardSpec`, `SpatialRenderBufferView`, `SpatialSurfaceHit`, `FerrumSpatialApi`,
`SpatialRendererStats`, `SpatialDebugOptions`, `SpatialDebugBufferView`를 `/core`에서 제공한다. 공간 확장은 opt-in이며 WebGL2/WebGPU가 같은 native packet을 소비한다. 세부 계약은
[입체 지형·카메라·빌보드](../data-scene-spatial.md)를 따른다.

`SpatialRendererStats.modelInstancedDrawCalls`는 main 모델 draw에 포함되는 실제 인스턴싱 호출 수다.
`modelInstanceUploadBytes`는 main/재계산 shadow의 동적 행렬 전송량이고 전체 upload에도 포함한다.
정적 자원 전송은 기존 `modelUploadBytes`로 구분한다. 연속 동일 자원/receive 설정만 묶으며 scene당 모델 입력 한도는 1,024개다.

| FerrumEngine method | 계약 |
| --- | --- |
| `configureDataSceneSpatial(spec, handles)` | terrain/camera/billboard/actor를 검증해 atomic configure. 잘못된 JSON은 diagnostic, native 거절은 false |
| `setDataSceneSpatialCamera(camera, viewport)` | 낮은 빈도 camera 변경. 다음 frame snapshot에 반영 |
| `setDataSceneSpatialEnvironment(spec \| null)` | 낮은 빈도 조명/그림자/DOF/색 보정/안개 변경. null은 해제, 다음 frame 반영. 물리·route·terrain revision 유지 |
| `resetDataSceneSpatialLightSelection()` | opt-in native 선택 이력 초기화. 다음 simulation step은 현재 순위로 시작하며 구 core/정책 비활성은 false |
| `setDataSceneSpatialDebug(options \| null)` | terrain/billboard/native heightSpan/collider/contact/floor ID 및 `sunShadowCoverage`의 높이 0 태양 맵 외곽·fade 진단선. 기본 꺼짐, depthTest 기본 true. null은 해제 |
| `clearDataSceneSpatial()` | 공간 설정 해제, 다음 frame부터 평면 출력 |
| `moveDataSceneSpatialBody(handle, dx, dy, options?)` | native kinematic 이동·높이와 명시적 shared-edge 연결의 층 전환. true는 도착 보장이 아님 |
| `moveDataSceneSpatialActorTo(options)` | x/y/floorId/speed 목적지. native bounded A*, cellSize 기본 8·arrivalRadius 0.5·cancelOnInput true. 실패 시 기존 경로 보존 |
| `cancelDataSceneSpatialMove()` | 진행 경로 취소 시 true |
| `dataSceneSpatialMoveStatus()` | idle/moving/arrived/blocked/cancelled, Data Scene 밖·구 Wasm은 undefined |
| `dataSceneSpatialMoveStats()` | 마지막 요청 node/probe/work·경로 waypoint/잔여·누적 searchCount, 구 Wasm은 undefined |
| `pickDataSceneSpatialSurface(ndcX, ndcY, frame)` | 표시 camera와 같은 native terrain ray hit, stale revision은 undefined |
| `dataSceneSpatialModelDrawSnapshot(handle)` | 마지막 native 렌더의 실제 LOD asset·world XYZ 변환·cameraVisible을 복사한 cold 조회. 미렌더/미등록 handle·구 Wasm은 undefined |

`loadSpatialGlb(source, { materialProfile: "diffuse" | "specular", signal? })`는 자체 완결 정적 GLB를 비동기 준비한다.
`SpatialGlbOptions`, `SpatialModelAsset`, `SpatialModelPrimitive`, `SpatialModelInstanceSpec` 타입을 제공한다.
`raycastSpatialModel(asset, ray: SpatialModelRay): SpatialModelRayHit | undefined`는 작성 도구의 시각 선택용
CPU 삼각형 검사다. ray는 asset-local glTF XYZ의 `origin`/`direction` 3개 좌표이며 방향은 내부에서 정규화한다.
선택적 `near`/`far`는 정규화 ray를 따라 잰 local 거리이며, 앞쪽 잘린 면을 건너뛰고 뒤의 유효한 면을 검사할 수 있다.
가장 가까운 전방 교차의 `distance`, `point`, `primitiveIndex`, `triangleIndex`를 반환한다. 빈 bounds 영역,
단면 재질의 뒷면, MASK 재질의 투명 픽셀을 제외한다. MASK 검사는 원본 이미지 base-level 최근접 샘플을 사용하므로
GPU 보간/mipmap 경계와 완전히 같은 픽셀 판정은 아니다. 전달한 asset의 정적 geometry를 검사하며 물리 collider를 생성하거나 수정하지 않는다.
렌더/시뮬레이션 frame loop가 아닌 포인터 선택처럼 드문 플랫폼 작업에서 사용한다. 불변 asset의 내부 geometry는 노출하지 않는다.
`SpatialModelDrawSnapshot`의 `asset`은 마지막 렌더에서 native가 선택한 LOD이며 `transform`은 소유한 16개 f32의
column-major glTF local XYZ → world XYZ 행렬이다. `cameraVisible`이 false인 shadow-only/culled draw는 클릭 대상에서 제외한다.
snapshot은 카메라/문서 변경을 예측하지 않고 다음 렌더 전까지 표시된 pose를 유지한다. frame loop에서 entity별로 호출하지 않는다.
`loadSpatialGltf(source, { materialProfile: "diffuse" | "specular", signal? })`와 `SpatialGltfOptions`는 HTTP(S) 분리형 glTF를 준비한다.
같은 document origin의 최대 16 binary/16 image, document 2 MiB·전체 입력/정규화 bundle 32 MiB와 취소를 검사한다.
기존 GLB decoder를 재사용하며 contentId는 종속 bytes를 포함한 정규화 bundle hash다. redirect/data URI는 지원하지 않는다.
자세한 계약은 [분리형 glTF](../data-scene-spatial.md#분리형-gltf-배경-모델)를 따른다.

`SpatialModelAssetCache`는 같은 source의 pending/ready CPU 자원을 공유하고 독립 취소·lease·LRU 용량을 관리한다.
`SpatialModelAssetSource`, `SpatialModelAssetCacheOptions`, `SpatialModelAssetAcquireOptions`, `SpatialModelAssetLease`,
`SpatialModelAssetCacheStats`를 제공한다. 기본 16 entry/128 MiB/동시 로드 2개이며 active 자원은 제거하지 않는다.
사용법과 destroy/engine/GPU 수명 구분은 [공유 모델 캐시](../data-scene-spatial.md#공유-모델-캐시와-preload-수명)를 따른다.

asset은 SHA-256 contentId/bounds/count/byteLength/diagnostics의 불변 식별자다.
`registerDataSceneSpatialModel(id, asset)` 후 `DataSceneSpatialSpec.models`에 instance별 asset/contentId를 연결한다.
`releaseDataSceneSpatialModel(id)`는 native binding이 있으면 false이며, `preflightDataSceneSpatialModels(spec, origins?)`는
등록 자원/content/제출 예산을 활성화 전에 검사한다. 자원 누락 fresh restore는 현재 씬을 보존하며 거절한다.
OPAQUE/MASK·단면/양면 base color·normal map·emissive·PNG/JPEG·sampler·공유 indexed geometry를 지원하며
물리는 최종 world 단위 AABB/heightSpan으로 따로 작성한다. 자세한 제한은 [정적 GLB 계약](../data-scene-spatial.md)을 따른다.
`SpatialModelPrimitive.alphaCutoff`는 OPAQUE에서 0, MASK에서 GLB의 cutoff(기본 0.5)이며
`doubleSided`는 GLB material의 양면 설정이다. alpha 비교는 color/depth와 그림자 pass에 동일하게 적용한다.
`SpatialModelPrimitive.normal`은 image/sampler/scale, `emissive`는 image/sampler 참조이며 선택 값이다.
`specular` profile은 명시적 metallicFactor=0, roughness 0..1과 제한된
`KHR_materials_specular` 계수/세 map을 지원한다. `SpatialModelPrimitive.specular`에는
factor/color/roughness와 선택 texture(A raw)/colorTexture(RGB sRGB)/roughnessTexture(G raw)가 있다.
각 참조의 image/sampler/uvTransform은 독립적이며 profile은 contentId와 CPU cache key에 포함된다.
`SpatialModelAsset.materialProfile`은 specular 선택 시에만 존재한다. factor 0은 diffuse와 같고,
비금속 직접광 GGX lobe만 더한다. 전체 glTF PBR·금속·IBL은 지원하지 않는다.
[계수 범위·호환성](../data-scene-spatial.md#정적-glb-배경-모델)을 따른다.
`uvTransform`과 `normal.uvTransform`/`emissive.uvTransform`은 선택 column-major 3×3 Float32Array이며
생략은 identity다. loader가 `KHR_texture_transform`을 각 textureInfo에서 해석하며 UV0만 지원한다.
변환은 각 텍스처 샘플과 base alpha 그림자/CPU picking에 적용하고 원본 geometry·tangent를 유지한다.
음수/0 scale을 허용하며 잘못된 값·유효 UV set 1 이상·GPU 중간 계산의 overflow는 준비 오류다.
[정적 모델 지원 범위](../data-scene-spatial.md#정적-glb-배경-모델)를 따른다.
원본 glTF `emissiveFactor`는 linear RGB 0..1(기본 0)이며 선택 emissiveStrength와 곱한 CPU 값은 0..64다.
CPU vertices는 normal map이 있으면 tangent XYZW를 포함한 12 floats,
없으면 기존 8 floats다. 정상적인 GLB normal map은 UV0와 exported TANGENT VEC4를 요구한다.
normal scale은 -64..64(기본 1), emissive texture는 sRGB·alpha 무시다. 발광도 기존 HDR/fog를 따른다.
모델 base/emissive texture는 renderer 색상 모드와 무관하게 sRGB GPU format을 사용해 보간 전에 해석한다.
이미지가 포함된 GLB 준비는 임시 WebGL2 readback을 사용해 투명 픽셀의 RGB도 보존한다.
각 이미지에서 bitmap·임시 GPU 자원을 해제하며 읽은 RGBA만 asset에 유지한다. WebGL2를 사용할 수 없으면 준비를 거절한다.
모델 handle에 anchor한 world text는 같은 공간 높이·depth를 사용하며 글꼴 크기는 모델 배율과 독립적이다.
공간 진행 capture는 GPU 변환 범위를 벗어난 모델 pose를 발견하면 예외를 발생시킨다.

`SpatialMoveStats.lastRequest`는 새 Wasm에서 제공하는 optional 진단이다.
`status`는 요청 전/수락·입력/actor·경로 없음·node/probe/work/frame 예산 거절을 구분한다.
`count`는 native 요청 횟수, `collisionProxyCount`는 준비한 target AABB 수,
`preparationWorkUnits`는 최초 순회·정렬 비용이다. 실패한 요청은 기존 경로·pose를 보존한다.
자세한 status와 비용·호환 계약은 [공간 목적지 이동](../data-scene-spatial.md)을 따른다.

`RenderCommandBufferView.spatial`은 borrowed Wasm geometry/camera view다. 현재 v2는 필수
`terrainDrawRanges: Uint32Array`의 `[firstVertex, vertexCount]` 쌍으로 visible authored surface만 제출한다.
빈 범위는 전체 cull이며 full terrain/physics/picking은 유지한다. 새 reader의 v1 packet에는 범위가 없고 전체 지형을 그린다.
구 JS/새 v2 Wasm을 혼합하지 않으며 지연 사용 시 range도 `.slice()`한다.
`RendererStats.spatial`의 terrainChunkCount/visibleTerrainChunkCount/culledTerrainChunkCount는 v2의 전체/제출/제외 수,
terrainTriangleCount/triangleCount는 실제 제출 지형/전체 삼각형 수다. 그 밖의 값은
triangle/billboard/draw/upload/depth storage metric이다. 미지원 renderer와 spatial RenderTexture capture,
활성 flat LightingScene2D는 거절한다. `includeDataSceneProgress` 공간 capture는 v6에서 현재 native camera와
authored billboard/model의 pose를 저장한다. `DataSceneSpatialPoseSnapshot`, `DataSceneSpatialProgressSnapshot`도 `/core`에서 제공한다.

optional `spatial.debug`는 독립 extension v1의 borrowed endpoint pairs다. 11-float vertex × 2가 선분 하나이며
최대 32,768 vertices, 초과 시 `truncated=true`다. `debugLineCount/debugDrawCalls/debugUploadBytes/debugTruncated`로
비용을 구분한다. 선분은 triangle 통계에서 제외하며 전체 draw/upload에는 합산한다. 설정은 저장하지 않고
전체 spatial configure/reset/authoring·native progress restore에서 해제한다.
`colliders`/`contacts`/`floorIds`는 같은 endpoint buffer·1 draw를 공유한다. native 형태/offset/회전·높이의
collider wireframe과 `F숫자`(span 없는 body는 `F-`)를 표시한다. entity 4,096·shape/chain segment 2,048 순회 상한이 있다.
contact는 마지막 실제 spatial nonzero 이동의 sweep hit 128개와 기존 nonzero rigid impulse contact 256개를 읽는다.
가상 이동/rollback은 제외하고 render에서 충돌을 다시 계산하지 않는다. 전체 접촉/trigger/resting manifold 이력이 아니다.
상한 초과는 `truncated`이며 자세한 범위·초기화는 공간 계약을 따른다.

`DataSceneSpatialSpec.connections`는 `{from,to}` stable surface ID의 선택 양방향 연결(최대 256개)이다.
서로 다른 floor의 walkable 지형이 f32 경계를 공유해야 하며 overlap/모서리/모호한 연결은 거절한다.
실제 collider center 경계 통과·폭·step/drop·양쪽 floor solid를 검사해 같은 entity의 floor/elevation을 바꾼다.
실패한 substep은 복구한다. WASD와 공간 목적지 이동도 같은 native 경로를 사용한다.
공간 목적지 이동은 node 4,096(+시작/목적지 2)·probe 32,768·요청 work 8M/frame 1M으로 제한한다.
이동 중 새 solid는 blocked이며 자동 재탐색하지 않는다. 새 목적지 요청으로 재탐색한다.
route는 저장하지 않으며 v6 pose 복원 뒤 idle이다. 세부 제한과 통계 의미는 공간 계약을 따른다.
연결은 authoring JSON에 저장하며 기존 v6 progress/공간 render ABI는 유지한다.

선택 `DataSceneSpatialSpec.environment`와 `resolveSpatialEnvironmentSpec`은 `SpatialEnvironmentSpec`을
검증한다. 관련 공개 타입은 `SpatialRgb`, `SpatialPointLightSpec`, `SpatialDirectionalLightSpec`, `SpatialHemisphereLightSpec`, `SpatialLightingSpec`,
`SpatialDepthOfFieldSpec`, `SpatialColorGradingSpec`, `SpatialFogSpec`, `SpatialEnvironmentBufferView`다.
점광원 4개·point shadow cube 기존1개/선택형 최대2개·태양 방향광/그림자 1개·caster 1,024개·면당 64 batch로 제한한다.
두 큐브의 설정·비용·저장 호환성은 [다중 점광원 그림자](../data-scene-spatial.md#선택형-다중-점광원-그림자)를 따른다.
선택 `directional.shadows.pcss: SpatialSunPcssSpec`은 태양에만 거리별 소프트 그림자를 적용한다.
각반경0~5도(기본0.5), 탐색/필터 반경1~32 texel(기본16)이며 최대16+32 depth fetch다.
기존 hard/PCF3·점광원은 유지한다. 환경v11/600·patch12/state14와 구 core 거절 조건은
[태양 PCSS 계약](../data-scene-spatial.md#선택형-태양광-pcss)을 따른다.
선택 `shadows.pcss` 또는 `pointShadows[i].pcss: SpatialPointPcssSpec`은 각 점광원에 독립적인 접촉 경화를 적용한다.
광원 반지름·기준 texel cap, 환경v12/608·patch13/state15와 비용 상한은
[점광원 PCSS 계약](../data-scene-spatial.md#선택형-점광원-pcss)을 따른다.
기본/고급 DOF는 최대 13/25 sample 위치이며 선택 actor 초점은 native view-axis depth를 사용한다.
HDR RGBA16F/depth24에는 `EXT_color_buffer_float`가 필요하다. 실제 surface normal·world view depth를
사용하며 flat HUD 이전에 composite한다. 기존 전체 화면 postprocess의 HUD 정책은 유지한다.
`spatial.environment`는 기존 numeric80 v1과 품질 설정용 numeric112 v2, 반구광/normalBias용 numeric128 v3를 지원한다.
선택형 `lighting.hemisphere`는 하늘·지면의 linear RGB와 최종 표면 법선으로 fill을 더한다. 기본 intensity는 0.35다.
point/sun `shadows.normalBias`는 world 0..10(기본 0)의 그림자 조회 위치 보정이며 caster/물리 pose는 그대로다.
기존 입력은 v1/v2 그대로 컴파일한다. 새 필드를 사용하는 문서는 함께 제공되는 v3 대응 JS/Wasm이 필요하다.
pixelArt 고정 해상도·직교 표시 스냅·normal atlas·cast/receive·방향광·PCF를 선택할 수 있다.
`SpatialBillboardSpec.normalTexture`는 저장 가능한 project texture 이름이며 기존 `normalTextureId`와 상호 배타적이다.
`configureDataSceneSpatial`은 AssetHost registry로 해석하고, authoring apply의 `textureId` override도 지원한다.
이름 해석은 apply 전 cold path에서 수행한다. native numeric material ABI와 legacy numeric 문서는 유지한다.
독립 presentation/material/shadow submission v1 배열도 borrowed이며 지연 사용 전 복사한다.
`directionalLightCount/shadowCacheHit/shadowCulledTriangleCount`와 기존 light/shadow/effect 비용 metric이
공간 통계에 추가된다. `progress.spatial.environment`가 있는 capture는 v7이며 null은 authored 효과 해제다.
v6 이하에 이 progress를 넣으면 거절한다. legacy v5·공간 v6 기본 capture/hash는 유지한다.
자세한 색 공간·자원 예산·cutout/DOF 제한은 [공간 environment 계약](../data-scene-spatial.md)을 따른다.

`SpatialModelPreparer`·`SpatialModelPreparation`은 모델 GPU 사전 준비의 opaque 자원/lease 계약이다.
`WebGL2Renderer.prepareSpatialModels(assets)`는 uploadBytes·commit/dispose를 반환한다.
`WebGPURenderer`는 먼저 `await preloadSpatialModels(assets)`로 GPU 오류까지 검증해야 한다.
그 뒤 동기 `prepareSpatialModels(assets)`는 준비된 자원의 lease만 반환한다.
authoring의 spatialModelPreparer 옵션으로 연결하며 실패 시 기존 씬을 유지한다.
[지원 범위와 수명 계약](../data-scene-spatial.md#모델-gpu-준비-후-활성화)을 따른다.

공간 frame의 `models.assets`는 native ID를 공개 `SpatialModelAsset` 핸들에 연결하며 내부 메시·RGBA 배열을
노출하지 않는다. 자원은 renderer 내부에서만 해석하고 위조한 핸들은 draw 전에 거절한다.
`preflightDataSceneSpatialModels`의 생략된 origin은 own property만 조회한 뒤 기본 XY/높이 0을 사용하므로
`constructor`·`__proto__` 같은 유효한 instance ID에서도 일관되게 동작한다.

`DataSceneSpatialSpec.modelChunks`와 `SpatialModelInstanceSpec.chunk/lods`는 bounded visual residency와
거리별 정적 model 선택을 작성한다. 모든 LOD 자원을 먼저 등록하며 native가 거리·hysteresis·shadow
필요 여부를 고른다. physics는 visual unload와 무관하다. 자동 네트워크 다운로드는 제공하지 않는다.
`attachments`는 parent body 기준 child pose이며 native가 위치·높이·회전을 갱신한다.
`DATA_SCENE_STATE_VERSION` 최신값은18이다. 프로브 문서/진행은v18, 빛줄기는v17, 높이 안개는v16, 점광원 PCSS 문서/진행은v15, 태양 PCSS 문서/진행은v14, `pointShadows`는v13, wide Bloom은v12, 선택 이력은v11을 사용한다. attachment·chunk/LOD 또는 native model rotation 진행은 v8,
기존 문서는 v5/v6/v7 capture/hash를 유지한다. root yaw를 저장하고 child pose는 복원 시 재계산한다.
[모델 고도화 계약](../data-scene-spatial.md#모델-고도화-재질-batch움직이는-묶음청크lod)을 따른다.

GPU stats의 `currentFrameId`는 현재 begun renderer frame이며 `frameId`는 완료한 과거 query의 발행
frame이다. 두 값을 구분해 `RuntimeProfilerOptions.frameTrace`가 느린 frame 전후의 CPU·GPU·공간 비용을
연결한다. `RuntimeFrameTraceOptions`·`RuntimeFrameTraceSample`·`RuntimeFrameTraceCapture`·
`RuntimeFrameTraceSnapshot`의 범위와 상한은 [quality 진단 계약](quality.md#느린-프레임-전후-기록)을 따른다.

## 저빈도 authoring 진단

`engine.gameplayEntityDiagnostics(handle)`는 현재 entity의 owned snapshot 또는 stale/존재하지 않는 handle에서
`undefined`를 반환한다. `stateId`(선택), `health`(선택), `timer`(선택), `actions`(최대 16개)를
지원한다. FSM 없음은 state 0과 구분한다. 숫자 packet version/길이/유한 값을 검사하고 상태는 변경하지 않는다.
선택 객체 Inspector 같은 저빈도 조회에 사용하며 entity별 프레임 루프에서 호출하지 않는다.
Ferrum2D Studio는 펼친 동안 최대 4 Hz로 읽는다. 변수·event UI 계약은 [Authoring API](authoring.md)를 따른다.

`createSpatialModelThumbnailSvg(asset, size?)`와 `engine.setDataSceneSpatialPreviewFilter(...)`의
preview 전용 계약은 [공간 scene](../data-scene-spatial.md)을 따른다.
이 filter는 flat Data Scene에서도 `hiddenEntities`를 받는다. 카메라가 없는 2D에서도 sprite와 소유 그림자만
제외하며 collider/simulation은 유지한다. `null` 또는 빈 목록은 필터를 해제한다.
호출 budget/세대 검증과 render command ABI는 기존과 같으며 entity별 frame 호출용 API가 아니다.


HD-2D 환경 v5의 선택형 `lighting.directional.shadows.center: SpatialPoint`는 유한 shadow map의 월드 기준점을 고정한다.
생략하면 기존 camera target 추적이다. 지정하면 카메라 pan/zoom/orbit만으로 map이 이동하지 않으며 extent/distance를 자동 확대하지 않는다.
좌표 x/y/elevation은 모두 필수이며 각각 finite ±1M이다. v5 numeric528은 v4 prefix와 center를 전달한다.
기존 v1~v4 reader 호환을 유지하는 새 JS/Wasm을 함께 사용하며 과거 core는 새 길이를 거절한다.
진행 environment JSON과 기존 scene-wide 환경 patch로 저장/복원한다. renderer uniform·vertex/model ABI는 유지한다.

HD-2D 환경 v4는 최대 16개 작성 광원과 `maxActiveLights: 1|2|3|4`, `spot`, `followActor`,
씬 전용 `bloom`/`ambientOcclusion`을 지원한다. `DataSceneSpatialSpec.lightBindings`는 instance ID를 광원 index에 연결하며
scene-wide `setEnvironment` patch의 선택형 `changes.lightBindings`로 함께 저장한다.
기존 v1/v2/v3 입력과 렌더 command ABI는 유지한다. 범위·기본값·저장/추적/효과 순서는
[Data Scene Spatial](../data-scene-spatial.md#광원-작성과-씬-효과)을 참조한다.


## 일반 2D sprite normal

`FerrumEngine.configureSpriteNormalMaterials(updates)`는 generation이 있는 entity handle과 선택형 `normalTextureId`를
받는 cold bulk API다. ID를 생략하면 해제한다. 최대65,536개이며 중복 ID·stale handle·sprite 없음·범위 오류가 있으면
전체 batch를 거절한다. normal ID는0..16,777,214이고 내부 NONE 값은16,777,215다.
Data Scene은 `components.visual.normalTexture` 또는 legacy `components.sprite.normalTexture`로 같은 기능을 설정한다.
normal은 color와 같은 크기의 데이터 texture(`none`/`linear`)이고 현재 animation UV·flip·rotation을 공유한다.
색상/노멀 패스는 프레임 `groundYScale`이 생략되면 renderer에 남아 있는 같은 투영값을 사용한다.
노멀 데이터는 mip 0의 nearest 텍셀을 읽는다. 정수 텍셀 경계에 걸친 UV의 작은 보간 차이는
정규화 UV `2^-22`의 경계 허용값으로 처리해 WebGL2/WebGPU의 선택을 맞춘다.
스냅이 꺼진 연속 좌표에서는 반 픽셀 가장자리의 raster coverage가 backend마다 다를 수 있다.
스냅을 켠 축 정렬 경계는 정수 가상 픽셀에 맞추며, 두 패스가 같은 경계를 사용한다.

기존 sprite command는15-f32/60-byte다. 선택형 `RenderCommandBufferView.spriteNormalMaterials`는 v1/stride2의
`Uint32Array`로 명령마다 `[normalTextureId,flags=0]`를 제공한다. 전부 NONE이면 생략한다.
command와 sidecar는 borrowed view이며 다음 Wasm 호출/frame/memory growth 후 다시 얻는다. 저장할 때 두 buffer를 함께 복사한다.
구 Wasm의 미지원 normal 요청은 거절하고 normal 없는 기존 씬은 유지한다.

WebGL2/WebGPU는 기존 2D additive point/sun 조명에 Lambert 응답을 적용한다.
`PointLight2D.height`는 normal 조명 Z 거리(0..1,000,000, 기본 `radius*0.5`), `DirectionalLight2D.elevationRadians`는 태양 고도(기본π/4)다.
`RendererStats.normalDrawCalls`는 추가 normal MRT draw 수이며 비활성일 때0 또는 생략된다.
전체 draw/texture 통계와 GPU resource 통계에도 비용을 포함한다. 활성 target 비용은 physical pixel당8 bytes다.
가림/색 공간/반투명 한계는 [2D 재질 계약](../data-scene-authoring.md#일반-2d-노멀-재질과-조명)을 따른다.


## 2D 9-slice 렌더링

`SpriteNineSliceSpec`와 `SpriteNineSliceUpdate`는 `/core`에서 type import한다.
`engine.configureSpriteNineSlices([{entity, nineSlice}])`는 원본 frame의 테두리를 유지하며
sprite의 width/height를 채운다. `nineSlice`를 생략한 update는 일반 늘이기로 되돌린다.
한 번에 최대65,536개의 고유 entity handle을 받으며 stale handle·중복·잘못된 값은 batch 전체를 거절해 `false`를 반환한다.

```ts
engine.configureSpriteNineSlices([{
  entity: panel,
  nineSlice: {
    sourceWidth: 16, sourceHeight: 12,
    left: 2, right: 4, top: 3, bottom: 1,
    borderScale: 1, flipX: false, flipY: false,
  },
}]);
```

source 크기는 선택된 UV frame의 픽셀 크기(1~16384)이며 테두리는0이상 정수다.
left+right와 top+bottom은 각각 sourceWidth/sourceHeight보다 작아야 한다.
borderScale은 양수 f32(최대65536)로 테두리의 월드 크기를 결정한다.
타깃이 테두리 합보다 작으면 양쪽을 같은 비율로 축소하고 가운데를 접는다.
각 cell은 stretch이며 타일 반복은 하지 않는다. flip은 비대칭 테두리와 UV를 함께 뒤집고
애니메이션 playback의 flip과 합성한다. clip의 모든 frame은 같은 원본 pixel 크기/테두리 레이아웃을 사용해야 한다.

Rust가 단일 entity에서 최대9개의 기존 sprite command를 만든다. collider·선택 영역은 전체 object 크기를 유지하고,
origin·rotation·layer·sort·tint·ground projection·normal material과 snapshot/actor prototype을 보존한다.
flat2D sprite용 기능이다. spatial billboard/model, alpha silhouette shadow 조합은 거절하며 ellipse/box shadow는 지원한다.
별도 per-frame JS/Wasm 호출이나 새 render command ABI는 없다.
Data Scene의 `components.visual.nineSlice` 및 호환용 `components.sprite.nineSlice`에도 같은 계약을 사용한다.

### 물리 제작 보조 API

- `setPhysicsBodyFixedRotation(handle, boolean)`: 회전 고정, 해제 시 기존 관성 복구.
- `setPhysicsJointLoadLimits(handle, {breakForce?, breakTorque?})`: 8종 관절의
  하중 제한 교체. 생략한 값은 무제한, 0은 작은 양의 하중에도 파손.
- `configurePhysicsDiagnostics(true)` / `queryPhysicsDiagnostics()`:
  마지막 solver 호출의 CCD 상한 원인(`sweepBudget`, `dependencyDepth`)과
  관절 handle·force·torque·기하 오차를 소유 배열로 조회한다. 기본 꺼짐.
  CCD와 관절 표본은 각각 최대 256개이며 `dropped`를 제공한다.
  관절 오차는 길이/anchor 간격/축 이탈, gear·weld는 각도다. `errorUnit`을
  확인해야 하며 prismatic/revolute의 모든 limit 오차를 대변하지 않는다.
  활성 상태에서는 `FrameState.physicsDiagnostics`와 DebugOverlay에도 연결된다.
  기존 Rust update ms와 CCD 작업량으로 비용을 함께 확인한다.
- `drainPhysicsJointBreaks()`: 최대 256개 누적 파손 이벤트와 overflow 수를
  **소비**한다. 각 이벤트는 관절 type/index/generation, `force | torque | geometry`
  사유와 하중을 담는다. 명시적 삭제는 파손 이벤트가 아니다.

```ts
engine.configurePhysicsDiagnostics(true);
const { events, dropped } = engine.drainPhysicsJointBreaks();
const results = engine.batchCastBodies([
  { kind: "ray", originX: 0, originY: 0, directionX: 1, directionY: 0,
    maxDistance: 500, maxHits: 8 },
  { kind: "circle", x: 10, y: 10, radius: 8, directionX: 0, directionY: 1,
    maxDistance: 200, heightSpan: { floorId: 0, elevation: 0, height: 16 } },
]);
```

`batchCastBodies`는 최대 128개 요청을 **단일 native 호출**로 처리한다.
`ray`, `segment`, `aabb`, `circle`, `orientedBox`, `capsule`, `convexPolygon`을
지원하며 단건 body cast와 동일한 최근접 순서를 사용한다. 각 요청의
`maxHits`는 1~32(기본 32), polygon은 3~16개 꼭짓점이다. 결과는
`requestIndex`, `hits`, `totalHits`, `truncated`를 포함한다. 다음 호출이나
Wasm memory grow 후에도 유효한 복사본이다. 유효하지 않은 입력은 전체 요청을
거부한다. 쿼리 연산 자체를 줄이는 기능이 아니라 JS/Wasm 호출 비용을 줄이는
기능이며 tile cast는 이 batch에 포함하지 않는다.

### 접촉 충격에 따른 소리·입자

```ts
engine.setParticlePreset(23, {
  texture: "spark", burstCount: 8, lifetime: [0.1, 0.3], speed: [20, 60],
});
engine.configurePhysicsImpactFeedback([
  { categoryBits: 2, minImpulse: 10, cooldownSeconds: 0.15,
    soundId: 7, particlePresetId: 23, volume: 0.4 },
]);
```

category는 물리 collision category 비트다. 금속·목재 등의 그룹에 대응시켜
재질별 profile을 지정하며, 두 body category의 합집합에서 **처음으로 조건을
만족하는 profile 하나**를 사용한다. `PhysicsMaterial`의 마찰/반발 수치를
자동으로 재질 이름으로 추론하지 않는다. 실제 접근 속도 > 1 world-unit/s인
충격과 `minImpulse`를 모두 통과해야 한다. body generation을 포함한 pair
cooldown이 접점·substep 중복을 제거한다. 최대 32 profiles, cooldown 0~60초,
동시 pair 1024개, frame당 32회로 제한한다. 수동 물리 step도 다음
engine update까지 같은 frame 예산을 공유한다.
`physicsImpactFeedbackStats()`에서 발생·누락·활성 cooldown 수를 확인한다.
`soundId`는 프로필을 설정하기 전에 `AudioManager`에 불러 둔다. 불러오지 않은 id의 소리 이벤트는 재생할 때 예외가 난다.

판정과 입자 발생은 Rust, 소리 재생은 기존 AssetHost/AudioManager 경로다.
particle preset은 설정 전에 등록하고 sound는 플랫폼에 로드해야 한다.
브라우저 오디오는 사용자 입력으로 unlock해야 한다. `[]`로 끄며, pause 중에는
cooldown 시간이 진행되지 않는다. 같은 게임 reset은 profile을 유지하고,
`useDataScene()`으로 씬을 교체하면 profile을 재설정한다. 효과 cooldown과
진단은 disposable 상태로 checkpoint 복원 시 비우며 물리 상태 hash에 넣지 않는다.
이 경로의 입자는 기존 2D particle renderer를 사용한다.


### 프레임 callback과 수명

입력·viewport·audio host·render callback에서 engine을 해제하면 이후 native frame 단계는 실행하지 않는다.
runtime의 provider·renderer callback에서 runtime을 해제하면 남은 GPU 제출·UI 소비를 중단한다.
callback 안에서 loop를 stop/pause/restart해도 RAF는 최대 하나만 예약된다.
frame 단계에서 예외가 발생하면 loop는 멈추고 예약한 RAF를 취소한 뒤 원래 예외를 전달한다.
Rust update 실패 시 해당 frame의 audio/render/`onFrame`은 실행하지 않는다. 실패한 callback이 끝난 뒤
checkpoint를 사용하거나 `start()`로 다시 시작할 수 있다.
효과 target은 객체와 클래스 인스턴스를 모두 받을 수 있고, 등록한 메서드는 원래 receiver를 유지한다.

`engine.stepFrame(deltaSeconds = 1/60)`와 `runtime.stepFrame(deltaSeconds)`는 루프가 돌지 않을 때
(`start()` 전, `pause()`·`stop()` 뒤) 실제 루프와 같은 한 프레임(입력·시뮬레이션·frame callback·렌더)을 바로 실행한다.
테스트와 플레이 검증용이다. 루프가 도는 중이나 frame callback·native authoring 안에서 부르면 오류다.
`deltaSeconds`는 0 또는 0.0001..0.05로 루프와 같은 범위다. 프레임 사이 microtask는 실행하지 않으므로
`queueMicrotask`로 미룬 씬 전환까지 진행하려면 `/quality`의 `createPlayCheck`를 쓴다.

## Flat lighting receivers

`SpriteLightingMaterialSpec`, `SpriteLightingBufferView`, `FlatLightingAsset`, `FlatLightingPreparer`를 `/core`에서 import한다.
`engine.configureSpriteLightingMaterials([{entity,lighting}])`는 cold bulk API다. 최대65,536개이며 lighting 생략은 해제다.
중복 ID/stale handle/잘못된 mode·cutoff는 전체 batch를 false로 거절한다. authoring 필드와 자산 사전 검증은
[표면 조명](../data-scene-presentation.md#flat-2d-표면-조명)을 따른다.

선택형 `RenderCommandBufferView.spriteLightingMaterials`는 `{version:1,stride:2,words,values}`다.
`words:Uint32Array`와 `values:Float32Array`는 같은 offset/buffer의 8-byte record를 공유한다.
짝수 word는 mode(0unlit/1opaque/2cutout), 홀수 float는 cutoff다. cutoff는 cutout에만 쓰며 다른 mode는0이다.
다음 Wasm 호출/frame/memory growth 전에 소비하고, 장기 보관할 때 alias를 유지한 소유 복사본을 만든다.
구 Wasm은 metadata 없는 기존 씬을 유지하며 lit/receiver 요청은 활성화 전에 거절한다.

선택형 point cookie 문서는 `FlatLightingPreparer.flatLightingCookieVersion?.()`의 결과1을 요구한다.
기존 preparer 구현은 cookie 없는 문서에 계속 사용할 수 있다. named cookie는 authoring preflight와
`view.lighting`에서 ID로 해석하고 renderer setter는 loaded numeric data 자산만 받는다.
[자산·저장·좌표 계약](../data-scene-presentation.md#flat-2d-cookie-조명)을 따른다.

선택형 polygon이 있는 문서는 `FlatLightingPreparer.flatLightingPolygonVersion?.() === 1`도 요구한다.
구 preparer는 polygon이 없는 문서를 계속 지원한다. [도형·원본·비용](../data-scene-presentation.md#flat-볼록-다각형-차폐)을 따른다.

## Spatial 효과 합성 선택

`SpatialEnvironmentSpec.composition: "legacy"|"separated"`를 선택한다. 생략은 기존 합성이다.
`engine.setDataSceneSpatialEnvironment(...)`와 authoring/patch·진행 저장에서 같은 선택을 보존한다.
새 environment v6/544-float는 AO를 환경광 성분에만 적용하고 직접광·발광을 보존하며,
fog·DOF 뒤의 HDR 결과를 Bloom 입력으로 사용한다. 비용·지원 범위는 [공간 합성 계약](../data-scene-spatial.md#선택형-조명-성분-분리)을 따른다.


## Flat HDR 출력

`FlatHdrOptions`, `ResolvedFlatHdrOptions`는 `/core`의 공개 type이다.
`renderer.setLighting({profile:"lit",hdr:{enabled:true,exposure:0,toneMapping:"reinhard"}})`로 선택한다.
exposure는 유한 -10..10 stop, toneMapping은 `none|reinhard|aces`다. 기본값은 0과 reinhard다.
HDR을 생략하거나 false/disabled로 두면 기존 SDR 경로를 유지한다. 비활성 설정도 검증·저장한다.
양 backend float16 world에 여러 command를 누적한 뒤 `setLighting(false)` 또는 `renderPostProcess()`에서
한 번 resolve한다. 이후 HUD는 노출·톤매핑을 받지 않는다. input/alpha·비용·실행 제한은
[Flat HDR 계약](../data-scene-presentation.md#flat-hdr)을 따른다.


## Flat sprite 표면 재질

`SpriteSurfaceMaterialSpec`와 `SpriteSurfaceBufferView`는 `/core`에서 import한다.
`engine.configureSpriteSurfaceMaterials([{entity,surface}])`는 최대65,536개 cold bulk API다.
`surface` 생략은 해제이며, 중복 ID·stale handle·잘못된 계수/ID·수광 mode는 전체 batch를 false로 거절한다.
lighting receiver를 해제하거나 unlit으로 바꾸면 해당 surface도 함께 해제한다.

```ts
engine.configureSpriteSurfaceMaterials([{entity:hero, surface:{
  emission:[4,2,1], emissionTextureId:12,
  specular:0.6, specularTextureId:10, roughness:0.5, roughnessTextureId:11
}}]);
```

`emission`은 선형 RGB0..64(기본0), `specular`는0..1(기본0), `roughness`는0..1(기본1)이다.
map ID는 정수0..16,777,214이며 생략하면 map을 쓰지 않는다. opaque/cutout receiver를 먼저 설정한다.
선택한 재질은 renderer의 flat lit profile에서만 지원한다. `enabled:false`는 설정을 유지하고 조명 비용을 끈다.
자산 조건·제한된 비금속 GGX·색공간·alpha·비용은 [재질 계약](../data-scene-presentation.md#flat-sprite-표면-재질)을 따른다.

선택형 `RenderCommandBufferView.spriteSurfaceMaterials`는 `{version:1,stride:10,words,values}`다.
40-byte `repr(C)` record의 같은 offset/buffer를 Uint32Array와 Float32Array가 공유한다.
word0/1/2는 emission/specular/roughness texture ID, word3은 flags(0없음/1선택),
float4/5/6은 emission RGB, float7은 specular, float8은 roughness, word9는 예약0이다.
미연결 ID는16,777,215다. flags0 record는 미연결 ID3개·계수0/0/0/0/1·예약0인 canonical 값만 허용한다.
정렬된 command와 개수·순서가 같고 전체 surface 미선택이면 sidecar를 생략한다. 기존15-float command와8-byte lighting ABI는 유지한다.
구 Wasm/부분 export/mixed version은 surface 요청에서 거절하며 기존 재질 없는 씬은 유지한다.
다음 Wasm 호출/frame/memory growth 전에 소비한다. deferred callback은 같은 buffer의 두 alias를 소유 복사한다.


## Flat 독립 수신 mask

`SpriteLightingMaterialSpec`의 `lightMask`·`shadowMask`는 정수0..255, 기본255다.
`configureSpriteLightingMaterials`의 기존 bulk 요청에서 두 값을 전달하면 native v2 설정으로 receiver·mask를 함께 원자적으로 적용한다.
명시적 mask는 opaque/cutout에만 지정한다. 생략한 필드는255로 돌아가며, 구 Wasm에 mask를 요청하면 변경 없이 false다.
각 광원의 같은 필드와 비교하고 환경광·발광은 유지한다. [의미·비용](../data-scene-presentation.md#flat-lightshadow-수신-mask)을 따른다.

`SpriteLightMaskBufferView`는 `/core`에서 import한다. `RenderCommandBufferView.spriteLightMasks`의 선택형 v1/stride2 metadata다.
`buffer:Uint32Array`는 command 순서의 `[lightMask,shadowMask]`를8-byte record로 담는다.
전체 기본값이면 생략하며 생성 command 간격은255/255다. custom 값은 opaque/cutout receiver metadata와 정합해야 한다.
다음 Wasm 호출·memory growth 전에 소비하며 deferred callback은 소유 복사한다. 기존 sprite15·lighting8·Surface40 ABI는 유지한다.

## Spatial 독립 수신 mask

`SpatialTerrainSurface`, `SpatialBillboardSpec`, `SpatialModelInstanceSpec`와
`SpatialPointLightSpec`·`SpatialDirectionalLightSpec`에 선택형 정수0..255의
`lightMask`·`shadowMask`를 지정한다. 기본값은255이며0도 유효하다.
직접광 수신과 그림자 감쇠를 별도로 고른다. [의미·버전·비용](../data-scene-spatial.md#spatial-독립-수신-mask)을 따른다.

`SpatialReceiverMaskBufferView`는 `/core`에서 import한다.
`SpatialRenderBufferView.receiverMasks`의 v1/stride2 view이며 세 Uint32Array
`terrain`·`billboards`·`models`는 각각 전체 surface·출력 quad·ModelDraw 순서의 pair다.
기본 stream은 비어 있고, deferred frame은 세 배열을 소유 복사한다. 기존 material/model ABI는 유지한다.
새 요청에 필요한 native receiver/light capability가 없으면 자산 조회와 scene 변경 전에 실패한다.

`SpatialHeightFogSpec`는 선택형 `environment.fog.height` 설정이다.
기준 높이·밀도·감쇠율과 원근/직교 시선 적분을 제공하며 environment v13/616·patch14/state16을 사용한다.
구간 의미와 기존 선형 안개 호환성은 [높이 안개 계약](../data-scene-spatial.md#선택형-높이-안개)을 따른다.

### 태양광 빛줄기

`SpatialLightShaftSpec`는 선택형 `environment.lightShafts` 설정이다. core/authoring에서 타입을 제공한다.
separated 합성 및 그림자를 가진 태양광을 요구하며, 강도·색상·밀도·거리·전방 산란·품질을 설정한다.
source는 environment v14/632·patch15/state17이고 이전 저장 버전은 계속 읽는다.
[설정·비용·근사 한계](../data-scene-spatial.md#선택형-태양광-빛줄기)를 따른다.

### 지역별 간접광 프로브

`SpatialLightProbeSpec`는 `environment.lighting.probes`의 최대8개 정적 간접광 영역 설정이다.
위치·반경·선형 RGB·밝기를 지정하며 source는 environment v15/700·patch16/state18이다.
[보간·AO·비용·호환성·차폐 한계](../data-scene-spatial.md#지역별-간접광-프로브)를 따른다.


#### 실행 중 물체 설정과 충돌체 변경

`FerrumUnifiedPhysicsControlApi`는 `FerrumEngine`에서 제공하는 저작·설정용 API다.
각 호출은 Rust에서 입력과 소유권을 검증한 뒤 적용한다. 매 틱의 위치·힘·속도 제어에는
기존 bulk command API를 사용한다. 이 API가 Physics Spec·Studio의 전체 이전을 완료한 것은 아니다.

| API | 계약 |
| --- | --- |
| `setUnifiedPhysicsBodyOptions(entity, settings)` | `UnifiedPhysicsBodySettings` 전체 교체. kind, enabled, gravityScale, linearDamping, angularDamping, canSleep, ccd, lockRotation을 모두 명시한다. |
| `setUnifiedPhysicsMassProperties(entity, properties)` | `UnifiedPhysicsMassProperties`의 mass, principalInertia XYZ, center XYZ, inertiaRotation XYZW를 설정한다. collider 질량에 **더해지는 값**이다. 정확한 총질량을 지정하려면 모든 collider density를 0으로 설정한다. |
| `queryUnifiedPhysicsColliders(entity)` | 현재 연결된 collider slot/generation 목록의 소유된 복사본. body당 최대 64개이며 다음 조회·메모리 확장에도 유지된다. |
| `addUnifiedPhysicsCollider(entity, options)` | `UnifiedPhysicsCollider`의 모든 지원 shape/material/filter로 추가하고 새 식별자를 반환한다. |
| `updateUnifiedPhysicsCollider(entity, collider, options)` | 식별자를 유지하면서 shape/local pose/material/filter를 전체 교체한다. 생략한 선택 필드는 생성 시 기본값으로 돌아간다. |
| `removeUnifiedPhysicsCollider(entity, collider)` | 한 fixture를 삭제한다. body는 남으며 fixture가 0개일 수도 있다. 기존 충돌 종료 이벤트를 슬롯 재사용 전에 수집한다. |

설정 변경은 위치와 선속도를 유지한다. `lockRotation: true`는 각속도를 0으로 만들고 모든 회전을 잠근다.
해제해도 planar의 Z 이동·X/Y 회전 제한은 유지된다. `enabled: false`는 시뮬레이션과 공간 조회에서
물체를 제외하며 다시 켜면 다음 step을 기다리지 않고 조회에 반영된다. 질량·관성은 fixture 변경 직후
다시 계산하므로 다음 impulse에도 새 값이 적용된다. mesh/heightfield는 dynamic으로 바꿀 수 없다.

입력 오류, 다른 entity 소유의 collider, 삭제된 generation은 예외이며 해당 호출은 상태를 바꾸지 않는다.
캐릭터 controller가 활성화된 body의 integration 설정 변경과 주 capsule 삭제·비 capsule 교체는 거부한다.
추가 sensor는 허용하며 controller를 먼저 끄면 일반 body 설정을 바꿀 수 있다.
기존 `RigidBody`/Physics Spec에서 가져온 body는 해당 component가 설정의 원본이므로 이 API의 변경은
`BodyOwnershipConflict`로 거부한다. 조회는 가능하다. 원본 component를 수정해야 다음 동기화에서 유지된다.
관절의 생성·수정·상태·이벤트는 다음 `FerrumUnifiedPhysicsJointApi`를 사용한다.


#### 통합 관절 생성·수정·관측

`FerrumUnifiedPhysicsJointApi`는 동일한 native solver의 13종 관절을 제공한다.
생성/수정은 저작용 호출이고, 매 프레임 상태 조회는 slot/generation을 묶어서 요청한다.

| API | 계약 |
| --- | --- |
| `createUnifiedPhysicsJoint(options)` | `UnifiedPhysicsJointOptions`를 검증해 native 관절을 만들고 `UnifiedPhysicsJointHandle`을 반환한다. |
| `updateUnifiedPhysicsJoint(joint, options)` | 전체 설정을 교체하고 이전 solver impulse/반력 cache를 지운다. 관절 식별자와 두 endpoint는 유지해야 한다. |
| `removeUnifiedPhysicsJoint(joint)` | 연결된 body를 깨우고 관절만 삭제한다. 이후 같은 generation은 오류다. |
| `queryUnifiedPhysicsJointStates(handles?)` | `Uint32Array`의 joint slot/generation 쌍을 요청 순서대로 반환한다. 중복 허용, 최대 65,536개. 생략하면 모든 생존 관절, 빈 배열이면 0개다. |
| `setUnifiedPhysicsJointEventsEnabled(enabled)` | 초기값 off. 변경하면 Web 큐·누락 카운터를 비우고, 동일 값은 기록을 유지한다. |
| `drainUnifiedPhysicsJointEvents()` | 파손/삭제 이벤트를 소비한다. 별도 legacy component 파손 진단은 소비하지 않는다. |

options의 `bodyA`/`bodyB`는 서로 다른 살아 있는 entity handle이고, 하나 이상은 dynamic이어야 한다.
`localFrameA`/`localFrameB`는 body-local pose이며 생략하면 원점/identity rotation이다.
`enabled` 기본값 true, `contactsEnabled`는 false다. `breakForce`/`breakTorque`는 선택한
비음수 solver 반력 한계이고, 생략하면 해당 반력으로 파손되지 않는다. 0은 실제 0 한계다.

`UnifiedPhysicsJointKind`는 다음 discriminated union이다.

| type | 주요 설정/의미 |
| --- | --- |
| `fixed`, `spherical` | 상대 frame 고정 / anchor 일치와 자유 회전 |
| `revolute`, `prismatic` | 각 local frame의 X축 회전 / 이동. 선택 `limits`, `motor` |
| `continuousRevolute` | planar 전용 다회전 hinge. 필수 `limits`와 선택 `motor`; 두 frame의 X축이 +Z를 향해야 한다. |
| `distance`, `rope` | 고정 `length` / 최대 `maxLength` |
| `frequencySpring` | `restLength`, `frequencyHz`, `dampingRatio` |
| `accelerationSpring`, `spring` | `restLength`, `stiffness`, `damping`. 각각 질량 정규화 가속도 / 물리 force 기반 |
| `elasticRope` | 늘어났을 때만 당기는 `maxLength`, `spring` |
| `gear` | planar 전용 `ratio`, `referenceAngle`, 선택 `spring` |
| `pulley` | world-space `groundA`/`groundB`, `length`, `ratio`, 선택 `slack`/`spring` |

기어·도르래·케이블 관절의 위치 보정으로 다른 콜라이더와 선형 허용 오차를 넘는 새 겹침이
생기거나 기존 겹침이 깊어지면, 그 pass의 보정을 건너뛴다. 틱은 계속 진행하며 이후 pass와
틱에서 위치 보정과 속도 제약을 다시 적용한다.

`UnifiedPhysicsJointMotor`의 targetPosition/targetVelocity/stiffness/damping/maxForce는
force 기반 actuator다. 회전 좌표는 radians이고 일반 revolute의 위치/limits는 ±π,
continuousRevolute는 ±1,000,000 범위다. planar revolute의 local X도 Z축을 향해야 한다.
`UnifiedPhysicsJointSpring`은 stiffness/damping의 질량 정규화 가속도 응답이다.
options의 `linearSpring`/`angularSpring`은 해당 frame joint의 잠긴 축을 탄성으로 바꾸며,
지원하지 않는 kind/axis 조합은 native가 거부한다. 값 두 개가 0이면 해당 좌표를 푼다.

조회/이벤트의 `UnifiedPhysicsJointBufferView`는 stride 14의 `words`/`floats`다.
`UNIFIED_PHYSICS_JOINT_LAYOUT`은 joint pair=0, code=2, flags=3,
entityA pair=4, entityB pair=6, native bodyA pair=8, bodyB pair=10, force=12, torque=13이다.
state code는 위 표의 native kind 번호 0..12이며 exported layout의 이름으로 읽는다.
flags는 entityA 존재=1, entityB 존재=2, enabled=4, contactsEnabled=8이다.
반력은 마지막 완료 물리 구간에서 solver substep별로 관측한 최대 크기로, 연속 시간의 정확한 최대 힘은 아니다.

event code는 forceBreak=0, torqueBreak=1, forceAndTorqueBreak=2, removed=3, bodyRemoved=4다.
event flags에는 entity 존재 bit만 들어간다. 삭제 전에 보존하므로 body/관절 슬롯이 재사용되어도
이전 entity/native generation과 마지막 반력이 유지된다. authored 거리·각도 오차에 따른 제거는
native event에서 removed이며 기존 component의 geometry-break 진단을 함께 사용한다.
큐는 월드 `maxEvents` 크기로 제한한다. `droppedNative`는 native 큐 누락,
`droppedEvents`는 그 뒤 Web 큐 누락이며 drain할 때 초기화한다. 누락 후에는 전체 생존 관절
조회로 복구한다. state 조회의 두 누락 수는 0이며 이벤트를 소비하지 않는다.

상태와 이벤트는 각각 다음 동일 스트림 읽기, Wasm growth 또는 engine 해제까지 빌린 뷰다.
오래 보관하려면 복사한다. 조회는 step·geometry 동기화를 실행하지 않는다.
입력 오류/stale handle/endpoint 변경은 기존 관절을 수정하지 않는다. 요청 중 하나라도 stale이면
state 출력 전체를 비운다. 기존 Physics Spec/component 소유 관절은 읽을 수 있지만 수정/삭제는
원본 component를 사용해야 한다. 관절 handle은 해당 native 월드 안에서만 유효하다.


### 같은 Engine의 메모리 롤백

`RuntimeCheckpoint`는 실행 중인 Rust 상태를 되돌리는 opaque 메모리 값이며,
`FerrumRuntimeCheckpointApi`는 `FerrumEngine`에 포함된다. 외부 asset/JS 서비스와 파일 저장은 별도다.

| API | 계약 |
| --- | --- |
| `supportsRuntimeCheckpoints()` | 설치한 Wasm이 memory checkpoint capability v1을 제공하는지 확인한다. |
| `captureRuntimeCheckpoint()` | RAF pause/stop 후 Rust 실행 상태와 SDK physics metadata를 복사한다. tick이나 입력/출력을 소비하지 않는다. |
| `restoreRuntimeCheckpoint(checkpoint)` | 같은 Engine의 완전한 candidate를 만든 뒤 교체한다. 반복 복원이 가능하고 실패 시 현재 상태를 유지한다. |
| `runtimeCheckpointRevision()` | 성공한 복원에서만 증가한다. u32 wrap은 거부한다. |
| `checkpoint.capturedRevision` / `checkpoint.dispose()` | 생성 당시 revision을 읽고, 보관이 끝난 native 메모리를 해제한다. 중복 dispose는 안전하다. |

```ts
engine.pause();
const checkpoint = engine.captureRuntimeCheckpoint();
engine.resume();
// 이후 프레임에서 되돌릴 때 다시 pause한 뒤 호출한다.
engine.pause();
engine.restoreRuntimeCheckpoint(checkpoint);
checkpoint.dispose();
engine.resume();
```

native 접촉/solver·예약 명령, entity generation/ownership, fixed clock/input latch,
AI intent·진행 중 검색·route cache, terrain/platform phase, projectile/hit,
보간·카메라·particles/tweens·미소비 출력 buffer가 포함된다. 내부 값은 전체 Rust 상태의 직렬화된
byte 데이터이며, 새 필드는 exhaustive schema에서 검토된다. 전체 인코딩은 header를 포함해 최대
64 MiB다. 이 한도는 전체 process 또는 복원 시 메모리 상한을 뜻하지 않는다.
복원은 재귀·처리량·할당 작업 admission도 검사하며, 제한 초과 시 원본 상태를 유지하고 거절한다.
내부 native 물리 형식 8은 지원 중인 rigid-body 상태와 관절 연결 이벤트·변경 대기 목록을 보존한다.
첫 물리 step 후 관절 생성 직후에도 같은 Engine의 checkpoint로 저장·복원할 수 있다.
다른 형식 번호는 거절하며 Web checkpoint capability는 1을 유지한다.
생성 API가 없는 multibody/soft-body 저장소는
정상적인 초기 empty 상태만 허용하며, 다른 데이터는 내부 객체를 역직렬화하기 전에 거절한다.
복원 시 BVH 연결과 height grid·sparse map 저장 불변식도 검사한다. 정상 partial update와 예약 refit 상태는
유지한다. mesh/convex/compound의 내부 topology·part bounds와 primitive SharedShape의 수치도 검사하며,
정상 feature ID와 cache 순서를 보존한다. 이는 기하학적 볼록성·모든 형상/수치 검증이나 임의 파일 import를
제공한다는 의미가 아니다.
접촉점·warm-start·solver contact의 수치와 실제 point index도 복원 전에 검사하며 정상 수면·예약 변경 이력은
유지한다. 미지원 접촉 workspace는 내용 생성 전에 거절한다. 지원 workspace의 내부 cache 전체와
geometry 의미·전체 메모리 상한 검증은 별도다.
내부 BVTT 충돌 쌍 검색과 depth 계산은 깊은 유효 트리를 반복 순회하며 기존 pair 반환 순서를 유지한다.
pair 검색은 재사용 workspace를 필요에 따라 성장시키므로 모든 검색/복원 작업의 메모리·시간 상한을
보장하지는 않는다.
내부 BVH refit도 깊이별 재귀 대신 기존 작업 buffer와 parent link로 갱신하며 기존 데이터 배치·flags·leaf
식별자를 유지한다. optional native parallel refit은 분리된 slice로 처리한 뒤 leaf mapping을 갱신한다.

다른 Engine/SDK instance, 위조되었거나 dispose한 token, RAF 실행 중의 capture/restore는 거부한다.
frame callback 안에서는 먼저 pause하더라도 해당 frame이 끝나기 전 capture/restore를 거부한다.
복원은 entity/native 세대와 Data Scene epoch도 저장 시점으로 되돌린다. 폐기된 미래의 handle/view는 버리고
Wasm view를 다시 조회해야 한다. revision은 기존 handle에 자동 결합되지 않는다.

이 API는 `captureGameStateSnapshot`의 JSON 저장을 대체하지 않는다. token을 `JSON.stringify`하면 실패한다.
외부 JS 서비스·dialogue/quest 객체·asset/GPU 자원·authoring registry는 복원하지 않는다.
이 외부 상태를 변경한 뒤 되돌리려면 호스트가 함께 관리해야 한다. 체크포인트 API는 파일 바이트를 받지 않는다.
같은 빌드의 파일을 읽을 때는 [Native 게임 파일 세션](native-game-files.md)을 사용한다. 전체 상태 인코딩/검증·복원은 cold 작업이며, 전체 process 메모리 상한이나
밀집 장면의 시간 budget을 보장하지 않는다. 사용이 끝난 token은 `dispose()`한다.
