# Data Scene 입체 지형·카메라·빌보드

현재 개발 소스는 **WebGL2 기본, opt-in 공간 렌더링**을 제공한다.
높이가 있는 사각 지형과 2D 스프라이트를 같은 깊이 버퍼로 그린다. 직교/원근 카메라,
실제 지형 클릭, native kinematic 계단·경사 이동, 물리 elevation에 연결한 빌보드를 포함한다.
선택 `environment`로 고정 해상도·픽셀 스냅, normal atlas·점광원/태양광·PCF·그림자 캐시/컬링,
실제 거리 DOF·actor 초점·색 보정·안개를 제공한다.
기존 beta 설치본에 이 기능이 있다고 가정하지 말고 아래 API가 포함된 빌드를 사용한다.
선택 WebGPU의 지형·빌보드·정적 모델·환경 효과 지원 범위는 [WebGPU 공간 경로](#webgpu-공간-경로)를 따른다.

## 공개 작성 경로

`@ferrum2d/ferrum-web/authoring`의 `applyDataSceneAuthoringDocument`에 optional `spatial`을 작성한다.
기존 Scene Authoring envelope version 1을 유지하며 `spatial` 생략 시 기존 평면 경로를 사용한다.
`resolveDataSceneSpatialSpec`과 `resolveSpatialCameraSpec`은 `/core`, `/authoring`에서 제공한다.

```ts
const spatial = {
  camera: {
    projection: "orthographic",
    position: { x: 160, y: -200, elevation: 380 },
    target: { x: 32, y: 40, elevation: 24 },
    height: 360, near: 0.1, far: 2000,
  },
  terrain: [
    { id: "low", x: -96, y: -64, width: 64, depth: 128, elevation: 0 },
    { id: "step", x: -32, y: -64, width: 64, depth: 128, elevation: 16, kind: "stair" },
    { id: "upper", x: 32, y: -64, width: 64, depth: 128, elevation: 32, kind: "stair" },
  ],
  billboards: { actor: { unitsPerPixel: 1, alphaCutoff: 0.5 } },
  actor: { instanceId: "actor", speed: 80, maxStepHeight: 16, maxDropHeight: 32 },
};
// document의 선택 fragment에 actor가 있어야 한다.
// actor components: inline visual, enabled non-trigger AABB,
// body: { type: "kinematic", heightSpan: { floorId: 0, elevation: 0, height: 8 } }
const result = applyDataSceneAuthoringDocument(engine, { ...document, spatial });
```

전체 실행 recipe는 `examples/data-scene-native/spatial.mjs`다. 이 파일은 공개 `/core`·`/authoring`만
사용하며 Rust 입력 업데이트, 지형 이동, bitmap label과 DOM HUD를 연결한다.
걷기 atlas를 함께 사용하려면 기존 `gameplay.primaryActor`와 이동 애니메이션 설정을 같은 actor에 연결한다.

공식 Ferrum2D Studio의 작업 격자·작업 평면은 authoring 보조 표시다. 맵 밖에도 표시되지만
`spatial.terrain`이나 보행 지지면을 자동 생성하지 않는다. 기본 지형 배치와 명시적 작업 평면 배치를 구분하며
sprite의 물리 높이·층과 visual-only 모델의 시각 높이는 기존 저장 계약을 따른다.
설정 방법은 [뷰어 사용법](https://github.com/silbaram/ferrum2d/blob/main/apps/studio/README.md)을 참고한다.

Ferrum2D Studio의 `카메라 → 게임 카메라`는 씬의 `spatial.camera`를 작성한다. 편집용 탐색 시점은 별도로 유지하고,
명시적인 현재 시점 적용·숫자 입력만 [spatial patch v5](public-api/authoring.md#hd-2d-spatial-placement-patch)의
`setCamera`로 저장한다. 게임 구도 확인은 실제 viewport/pixelArt를 사용하는 일시정지 미리보기이며,
camera-only patch도 기존 Undo/Redo·export·host 저장·다시 열기 계약을 따른다.

## 통합 3D 물리의 캐릭터 이동

문서에 `physics.space: "spatial"`을 설정하면 `spatial.actor`는
`body.kind: "kinematic-position"`, capsule collider, `body.character`가 있는 billboard를 참조한다.
`up`은 `[0,1,0]`이어야 한다. 앞의 AABB/heightSpan 예제는 `physics`를 생략한 기존 경로다.
planar native 기본 world는 이 actor를 실행할 수 없다. 따라서 `physics`를 생략하고 `spatial.actor` 또는
`gameplay.combatNavigation`을 쓰는 문서를 무옵션 `createEngine()`에 적용하면, SDK는 Data Scene을
legacy 경로로 활성화(`use_legacy_data_scene`)한다. Rust는 legacy Engine이거나, built-in 씬에서 Data Scene으로
실제 전환하면서 기본 world·clock·자동 실행 설정이 그대로인 경우에만 받아들인다. 이때 새 Data Scene에는
native world를 설치하지 않으며, 이전 built-in world는 일반 씬 전환과 같이 폐기한다. 결과는
`physicsBackend: "legacy"`로 만든 Engine과 같아 이후 씬도 legacy 기본값을 따른다.
명시적 `physicsBackend: "unified"`, 장면 전용 native world, 이미 활성인 Data Scene의 world는 바꾸지 않는다.
이 경우 SDK는 기존처럼 활성화하며 문서는 거절된다. 예를 들어 같은 Engine에서 native 2D Data Scene 다음에
이 문서를 적용하면 거절된다.
이 문서의 JSON 진행 저장(`includeDataSceneProgress`)은 무옵션 새 Engine에도 `restoreGameStateSnapshot`으로 복원한다.
복원 사전 검사는 Engine을 바꾸지 않고 같은 Rust 조건(`can_use_legacy_data_scene`)과 명시적 `"unified"` 제외를 확인한다.
이어지는 문서 적용이 legacy 경로를 선택한다. 조건을 만족하지 않는 명시적 `"unified"`, 바뀐 native 기본 설정,
이미 활성인 native Data Scene은 변경 전에 거절한다. `physics`가 있는 문서의 JSON 진행 저장은 계속 거절한다.
`spatial.actor`·`gameplay.combatNavigation`이 없는 문서는 무옵션 새 Engine에서 native 기본 world로 적용되므로
그 Engine으로의 진행 복원도 거절한다.
[캐릭터·관절 샘플](samples/data-scene-constraints.scene-authoring.json)은 native 캡슐을 사용한다.

WASD와 목적지 이동 의도는 Rust에서 native fixed tick 앞에 전달한다. 실제 이동·높이·접지는
같은 3D 충돌 world가 결정하며, 완료된 pose가 billboard와 이동 애니메이션에 반영된다.
actor 교체·해제는 이전 actor의 수평 입력을 정지한다. 이동 중 키 입력, 명시적 취소 또는
외부 teleport는 route를 취소한다. 잘못된 목적지 요청은 기존 route와 pose를 유지한다.

`moveDataSceneSpatialActorTo`는 현재 접지한 authored surface에서 시작한다. `floorId`는 목적지
지지면 선택에 쓰며 충돌을 나누는 가상 층이 아니다. walkable surface와 실제 캡슐 probe로
경사·단차·장애물 우회를 탐색한다. 통합 경로의 탐색과 추종은 같은 지지면에서 컨트롤러의 접지 범위 안에 있는 높이를 동등하게 처리하며, 같은 평면 좌표에 겹친 층도 실제 지지면으로 구분한다.
오르막에서 캡슐이 접지를 잃으면 실제 경사로의 위쪽 모서리를 지나는지 검사한다. 공중에 뜬 캡슐의 수평 범위가 모서리에 걸쳐 있고, 그 조각에서 올라간 높이 안에 걸을 수 있는 바닥에 다시 닿아야 한다. 경사면 중간에서는 경사를 따라 올라간 캡슐이 같은 면에 다시 닿고, 아래로 보정한 거리가 접촉 여유 두 배 이내일 때만 진행한다.
통합 탐색은 8방향 격자 A*를 사용한다. native 경로는 기존 `connections`가 아니라 실제 3D 연결성을 따른다.
mesh/body만으로 구성한 지지면에서의 경로 탐색과 이동 발판의 미래 궤적 계획은 아직 남아 있다.
장애물이 경로 생성 뒤 바뀌면 실제 fixed tick이 충돌을 처리하고 진행할 수 없을 때 `blocked`가 된다.
자동 재탐색은 하지 않는다. 신규 요청은 노드 4,096개·probe 32,768회·work 8,000,000으로 제한한다. 대기 heap도 32,768개로 제한한다.
검색 커널은 frontier와 진행 중인 edge/probe를 보관해 작업 예산별로 재개할 수 있다. 현재 공개 단일 actor 요청은
기존처럼 한 호출에서 요청 예산 안에 완료한다. 전투 Chase에는 별도 fixed-geometry policy와
순환 frame 검색과 검증된 connector를 사용하는 공유 route cache를 연결했다. 선택 native crowdAvoidance는
실제 capsule·관측 속도 기반 회피와 지형/예산 검사를 사용한다. Native all-pattern은 별도 capability로
SeekTarget의 경로/회전 보간과 Accelerate의 틱당 가속·지형 검사도 같은 source/예산에 연결한다.
무옵션 기본 backend 전환·native JSON 진행 저장과 임의 body/mesh 지지면 길찾기는 계속 진행 중이다.
중단한 검색을 재개할 때는 native 도형 identity·pose·enabled·sensor·group·one-way·height span 및
캐릭터 설정/위치를 비교한다. 변경이 있으면 이전 edge를 사용하기 전에 취소하며, mesh 정점을 복사하지 않는다.
이 내부 조회 상태 보관은 게임의 snapshot/replay 지원을 의미하지 않는다.
work는 collider 수와 지형 후보 검사에 기반한 보수적 작업 단위이며 시간·mesh triangle 방문 실측이 아니다.
`collisionProxyCount`는 native 모드에서 actor·지형을 포함한 등록 collider 수다.

`moveDataSceneSpatialBody`는 현재 geometry에 캡슐을 sweep하여 허용된 위치를 즉시 반영한다.
시간을 진행하거나 대기한 점프를 소비하거나 dynamic body에 충격을 가하지 않는다.
연속 게임 이동은 WASD·목적지 이동 또는 native character input을 사용한다. `maxStepHeight`와
`maxDropHeight`의 문서 기본값·우선순위는 [캐릭터 작성](data-scene-authoring.md#캡슐-캐릭터와-관절-작성)을 따른다.

이 연결은 기존 AABB 캐릭터 데이터의 자동 변환, 기본 backend 전환, native 진행 저장 완료를 뜻하지 않는다.
통합 물리 문서의 JSON 진행 저장·복원은 거부한다. 동일 Engine 메모리 checkpoint는 지원하며
외부 파일 import·버전 이전과 구분한다.

## 정적 GLB 배경 모델

`/core`의 `loadSpatialGlb(source, { materialProfile: "diffuse" | "specular", signal? })`로 URL 또는 ArrayBuffer를
먼저 준비하고 `engine.registerDataSceneSpatialModel(id, asset)`로 등록한다. 반환 `SpatialModelAsset`은
불변 contentId(SHA-256)·bounds·primitiveCount·triangleCount·byteLength·diagnostics이며 geometry나 GPU handle을 노출하지 않는다.
`spatial.models`는 applied instance ID를 key로 사용하며 같은 instance를 billboard와 중복 연결할 수 없다.

```ts
const rock = await loadSpatialGlb("/models/rock.glb", { materialProfile: "diffuse" });
if (!engine.registerDataSceneSpatialModel("rock", rock)) throw new Error("model registration failed");
const models = { rockInstance: { asset: "rock", contentId: rock.contentId } };
applyDataSceneAuthoringDocument(engine, { ...document, spatial: { ...spatial, models } }, {
  spatialModelPreparer: renderer, // WebGL2Renderer: native 씬 교체 전에 모델 GPU 준비
});
```

- 자체 완결 GLB 2.0, 단일 embedded BIN, 선택 scene의 정적 TRIANGLES를 읽는다. POSITION/NORMAL은
  f32 VEC3, UV는 선택 f32 TEXCOORD_0이며 texture 사용 시 필수다. Blender에서는 UV/Normals를 내보내고
  normal map 사용 시 Tangents도 내보낸다. vertex color·animation·skin/morph는 제외한다. index는 unsigned 8/16/32-bit 또는 생략이다.
  node TRS/affine matrix를 합성하고 정점·inverse-transpose normal에 bake한다. pivot을 자동 중앙 정렬하지 않는다.
  mirrored/singular 변환, sparse/normalized accessor, skin/morph/animation·지원하지 않는 필수 확장·외부 URI는 거절한다.
- `OPAQUE`/`MASK` baseColorFactor/baseColorTexture, embedded PNG/JPEG와 glTF filter/wrap/mipmap sampler를 지원한다.
  `OPAQUE`는 factor alpha를 무시한다. 현재 diffuse subset에서 OPAQUE에 사용한 이미지의 alpha는 모두 255여야 한다.
  `MASK`는 image alpha × factor alpha가 `alphaCutoff` 이상인 fragment만 color/depth·point/sun shadow에 기록한다.
  cutoff는 기본 0.5이며 0 이상의 finite f32다. 0은 모든 fragment를 유지하고 1 초과는 모두 제거한다.
  양수가 f32에서 0으로 underflow하는 입력은 거절한다. 1 바로 위의 입력도 반올림으로 1이 되지 않도록
  정규화하며 cutoff는 보간하지 않는 primitive 값으로 main/shadow에 전달한다.
  `doubleSided`는 기본 false다. true이면 해당 primitive의 양면을 그리고 뒷면 조명 normal을 반전하며 그림자도 양면을 사용한다.
  재질 값은 GLB에 저장되며 instance마다 별도 레이어를 바꾸거나 정점을 양면 복제하지 않는다.
  base color texture는 sRGB, factor와 normal은 linear다. `diffuse`는 기존 조명으로 변환하는 명시적 프로파일이며
  metallic/roughness scalar를 PBR로 렌더링하지 않는다는 diagnostics를 반환한다.
- 개발 소스의 `materialProfile:"specular"`는 비금속 직접광 반사를 선택한다. lit 재질의
  `pbrMetallicRoughness.metallicFactor`를 명시적으로 0으로 내보내야 하며, 기본값 1이나 금속 입력은 거절한다.
  `roughnessFactor`는 0..1(기본 1), `metallicRoughnessTexture`의 **G**는 raw roughness이며 곱한 뒤
  shader에서 최소 0.12로 제한한다. `diffuse`의 기존 roughness texture 거절은 유지한다.
  `KHR_materials_specular`의 `specularFactor`는 0..1(기본 1), `specularTexture`의 **A**는 raw 세기다.
  `specularColorFactor`는 linear RGB 0..1(기본 흰색), `specularColorTexture`의 RGB는 **sRGB**다.
  map이 없으면 각 채널은 1이며 세 map은 UV0·`KHR_texture_transform`·sampler를 독립적으로 사용한다.
  [Khronos 채널·색공간 정의](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_specular)를 따른다.
  고정 F0=0.04×색, Schlick Fresnel/Smith-GGX의 제한 lobe를 기존 Lambert 직접광에 더하는 표현용 profile이다.
  lobe의 채널별 상한은 16이며 factor 0은 diffuse와 일치한다. point/spot/sun의 falloff·차폐를 공유하고,
  ambient/hemisphere에는 반사를 추가하지 않는다. separated AO는 반사를 어둡게 하지 않는다.
  emission·fog·DOF·Bloom·exposure/톤매핑은 기존 순서를 사용한다. 금속·IBL·에너지 보존형 전체 glTF PBR·
  transmission·BLEND와 1 초과 specular 색 계수는 지원하지 않는다. 지원하지 않는 확장이나 unlit/specular 조합은 준비 오류다.
  기존 base OPAQUE/MASK·양면·normal/emission 계약은 동일하다. 추가 map은 shadow alpha를 바꾸지 않는다.
  반환 handle은 이 profile에서만 선택 `materialProfile:"specular"`를 포함한다. contentId는
  `ferrum2d.specular.v1`+NUL+입력 GLB bytes의 SHA-256으로 구분하며 diffuse의 기존 hash는 유지한다.
  분리형 glTF는 종속 bytes를 포함한 정규화 GLB에 같은 규칙을 적용한다. CPU 공유 캐시 key에도 profile이 들어간다.
  재import는 새 contentId로 준비한 뒤 기존 `replaceModelAsset` patch/문서 적용을 사용한다. 저장·Undo·복원에는
  asset ID/contentId만 남기며 opaque handle/GPU 자원은 넣지 않는다. 실패한 준비는 현재 자산을 유지한다.
- `normalTexture`는 linear RGB tangent-space normal이다. UV0와 f32 `TANGENT VEC4`가 필수이며
  자동 tangent 생성은 하지 않는다. Blender export에서 Tangents를 켜고 tangent가 없는 입력은 준비 전에 거절한다.
  tangent XYZ는 unit/normal과 직교, W는 ±1이며 한 triangle의 W가 섞인 입력도 거절한다.
  node의 inverse-transpose normal과 변환한 tangent를 정규직교화해 bake하며 root yaw도 함께 반영한다.
  bitangent는 `cross(normal, tangent.xyz) * tangent.w`다. `normalTexture.scale`은 기본 1,
  finite f32 -64..64이며 sampled normal의 X/Y에 곱한다. 0이면 정점 normal과 같은 조명을 사용한다.
  양면 뒷면에서는 normal map을 적용한 최종 normal을 반전한다. 공간 billboard의 기존 normal atlas 경로는 유지한다.
- `emissiveFactor`는 linear RGB 0..1, 기본 `[0,0,0]`이다. 선택 `emissiveTexture`는 UV0의 sRGB RGB를 사용하고
  alpha는 무시한다. texture가 없으면 factor 자체가 발광 색이다. diffuse 조명과 무관하게 더한 뒤
  기존 HDR 노출·톤 매핑·DOF·거리 안개를 적용하며 environment 없는 경로에도 표시한다.
  주변 사물을 밝히는 광원이나 GI로 변환하지 않는다. `KHR_materials_emissive_strength`의 finite 0..64 배율을 적용한다.
  `KHR_materials_unlit`은 base color/alpha만 표시하고 조명·발광을 무시한다. 두 확장의 같은 재질 조합은 거절한다.
  base/normal/emissive는 각각의 glTF sampler를 사용한다. 같은 이미지의 base/emissive GPU 자원은 공유하며
  두 renderer 색상 모드 모두 color는 sRGB8, normal은 RGBA8로 준비한다. 따라서 LINEAR 보간과
  mipmap 생성 전에 color가 linear RGB로 해석된다. normal과 color가 같은 이미지이면 별도 GPU texture를 사용한다.
  실제 복제 texture와 mipmap bytes도 resource stats에 포함하고 재질에서 참조하지 않는 image는 GPU에 올리지 않는다.
  BLEND·occlusion·metallic/roughness texture는 후속이다.
- `KHR_texture_transform`은 base/normal/emissive textureInfo마다 독립적으로 지원한다.
  [Khronos 확장 규격](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_texture_transform)의
  `scale` → 원점 기준 `rotation`(라디안) → `offset` 순서이며 기본값은 `[1,1]`, `0`, `[0,0]`이다.
  UV의 +V는 아래쪽이므로 양의 회전은 `u′=ox+cos(r)·sx·u+sin(r)·sy·v`,
  `v′=oy−sin(r)·sx·u+cos(r)·sy·v`다. Blender/three.js와 같은 방향이며,
  규격 예제의 부호 문제는 [Khronos #1563](https://github.com/KhronosGroup/glTF/issues/1563)을 참고한다.
  음수/0 배율도 허용하며 sampler의 repeat/mirror/clamp는 변환 후 적용한다.
  유효 UV set은 `TEXCOORD_0`만 지원한다. 확장의 `texCoord`는 textureInfo의 값을 덮어쓰므로
  `texCoord: 0` override는 허용하고 다른 UV set은 준비 오류로 거절한다.
  offset/scale은 두 수, rotation은 수여야 하며 null·비정수 texCoord·f32 범위 밖 수치와 변환 중 UV overflow를 거절한다.
  GLB와 분리형 glTF는 `KHR_texture_transform`, `KHR_materials_unlit`, `KHR_materials_emissive_strength`를
  같은 required-extension 허용 목록으로 검사한다. 이 목록은 생략하거나 배열로 작성해야 하며 null은 거절한다.
  지원하지 않는 required/textureInfo 확장은 계속 거절한다.
  텍스처 변환은 정점·geometry bounds·exported tangent basis를 바꾸지 않는다. normal map은 해당 UV로 샘플링하고
  기존 TANGENT 기준으로 조명을 계산한다. base alpha는 main/depth·point/sun shadow·CPU triangle picking에 같은 변환을 쓴다.
  WebGL2/WebGPU 모두 지원하며 UV만 다른 재질을 한 batch로 합치지 않는다. Rust ABI·씬 저장 버전은 유지한다.
  Blender Mapping 노드의 UV/Point 매핑을 exporter가 이 확장으로 저장한 모델을 사용할 수 있다.
  임의의 procedural shader/Generated 좌표를 지원한다는 뜻은 아니다.
- 기존 root 배치는 native entity XY와 heightSpan.elevation을 사용한다. 선택 `elevation`은 시각 offset(기본 0),
  `yawDegrees`는 Y-up 회전(-360..360, 기본 0), `scale`은 world units/meter인 양수 균일 배율(0.0001..10000, 기본 1)이다.
  Blender의 정상 Y-up glTF 출력에 Z-up 보정을 다시 적용하지 않는다. imported hierarchy는 정적 bake이며
  선택 native attachment는 아래 움직이는 묶음 계약을 따른다. 기존 component body yaw는 authored yaw에 더한다.
  Inline static/kinematic/생략 body와 명시적 spatial native body의 모든 kind를 허용하며 runtime scale 변경은 제공하지 않는다.
- 명시적 spatial native body에 연결한 모델은 현재 body XYZ에 world-space `renderOffset`과 모델 `elevation`을 더한다.
  회전은 native XYZW quaternion × 모델 local yaw, 배율은 모델의 균일 scale이다. 동적 pitch/roll도 bounds·culling·
  main/shadow draw·picking에 반영한다. 이 경로는 위치와 quaternion 모두 현재 pose를 쓰며 보간하지 않는다.
  기존 legacy 모델·billboard·planar 표현의 보간 계약은 유지한다. 모델 draw ABI는 기존 80바이트다.
  Studio의 선택·프레이밍·ghost 경계는 별도 작성 geometry이며 placement Y회전 × body quaternion × model local yaw와
  균일 scale로 AABB 8개 꼭짓점을 변환하고 `geometrySource: "authoring"`으로 표시하며, 실제 Rust 렌더 pose와 구분한다.
- 기존 충돌은 같은 instance의 `components.collider`와 `body.heightSpan`으로 명시한다. AABB·원·캡슐·
  회전 박스·convex polygon 등 Data Scene이 지원하는 모양을 사용한다. 이 proxy의
  크기·offset·높이는 **최종 world 단위**다. 모델 yaw/scale/시각 offset이 proxy를 자동 변형하지 않으므로
  일치하는 값을 작성한다. 명시적 spatial native body는 대신 `collider: "none"`과 `body.collider`에
  [7종 물리 형상](data-scene-authoring.md#단일-3d-물리-월드-작성)을 작성한다. GLB 삼각형에서 충돌체·보행층을
  자동 생성하지 않는다. 모델 triangle picking은 아래 `raycastSpatialModel` 계약을 따른다.
- 모델은 같은 camera/depth/HDR target에서 terrain/billboard와 가리고 point/sun cast/receive·DOF/fog에 참여한다.
  `castShadow`/`receiveShadow`는 기본 true다. native가 world bounds와 camera/light culling을 계산한다.
  `shadowOnly: true`(기본 false)는 main camera와 placement viewer의 모델 triangle picking에서 제외하고 point/sun caster로만 사용한다.
  `castShadow: false`와 함께 쓰면 표시와 그림자가 모두 꺼진다. collision/navigation metadata와 authored collider는
  이 옵션으로 바뀌지 않는다. GLB의 alpha MASK·재질·기존 LOD/chunk 정책과 제출 예산을 그대로 사용하므로
  카메라 거리로 LOD가 바뀌면 proxy 형상도 달라질 수 있다. 고정 형상에는 단일 LOD를 사용한다.
  TS는 공유 indexed GPU buffers와 decoded RGBA 자원을 관리하며 정적 정점을 매 frame 전송하지 않는다.
  같은 handle에 anchor한 world text도 공간 depth와 물리 elevation·시각 offset을 따른다.
  글꼴은 1 world unit/font pixel에 text scale을 적용하며 모델의 meter 배율로 확대하지 않는다.
- HTTP 입력은 최대 32 MiB의 연속 버퍼를 단계적으로 확장하며 작은 network chunk의 참조를 누적하지 않는다.
  제한은 파일 32 MiB/JSON 2 MiB, node 128/depth 32, bake 후 vertex 65,536/index 196,608, 소스 primitive 1,024(단일 mesh 256), 최종 재질 batch 32,
  image 16개/각 2048²/합계 8M pixels다. engine 등록은 asset 16개/CPU byteLength 합계 128 MiB,
  한 scene은 model instance 1,024개/제출 primitive 합계 4,096개/triangle 262,144개다. primitive/triangle은
  카메라 밖 모델도 포함한 입력 상한이다. 모델 shadow는 face당 최악 4,096 draw이며 기존 terrain/billboard
  face당 64와 별도 합산한다. 상한 통과는 실제 GPU frame time 보장이 아니다.
- `releaseDataSceneSpatialModel(id)`는 native binding이 남아 있으면 false다. 설정 해제/다른 document 적용 뒤
  release하며 engine destroy도 registry 참조를 해제한다. GPU 자원은 scene에서 참조가 사라진 다음 render 또는
  renderer destroy에서 해제한다. image decode는 `premultiplyAlpha: none` bitmap을 임시 WebGL2
  texture/FBO에서 읽어 alpha 0의 RGB·부분 alpha·행 방향을 보존한다. Canvas 2D 재출력을 거치지 않는다.
  이미지가 있는 GLB 준비에도 WebGL2가 필요하며 OffscreenCanvas 미지원 시 HTML canvas를 사용한다.
  각 이미지의 동기 readback 직후 texture/FBO·bitmap을 해제하고, 지원 시 임시 context도 lose한다.
  다음 async decode 전에 정리하므로 병렬 asset 준비에서도 GPU context를 여러 이미지에 걸쳐 유지하지 않는다.
  자원에는 CPU RGBA만 남고 caller renderer의 context/state는 사용하지 않는다.
- 기존 component 모델의 공간 진행 v6/v7은 stable authored ID·XY/heightSpan·physics enabled 상태를 재사용한다.
  명시적 native body 모델의 JSON 진행 저장은 거절하며 같은 Engine 메모리 checkpoint를 사용한다. asset/contentId·
  yaw/scale/시각 offset은 저장된 authoring document가 보존하며 GPU ID/bytes를 진행 상태로 저장하지 않는다.
  fresh engine에도 자원을 먼저 load/register해야 한다. 누락/다른 contentId와 잘못된 문서는 cold preflight에서 거절한다.
  GLB decode 실패도 활성 씬을 변경하지 않는다. capture도 native 모델 pose를 검사하여 GPU 변환 범위를
  벗어난 좌표를 복원 불가능한 저장 데이터로 반환하지 않는다. 모델의 영속 GPU 자원 upload는 첫 draw 시 수행한다.
  allocation/texture/buffer 업로드 오류 시 staging 자원을 회수하고 실패 자원을 캐시에 등록하지 않는다.
  upload 중 caller의 unpack row/skip·PBO 상태를 격리·복구하며 첫 upload에서만 WebGL 오류를 확인한다.
  실패의 후속 WebGL 오류도 제한된 횟수로 비워 정상 재시도가 이전 오류로 거절되지 않게 한다.
  null을 반환하는 texture/buffer/sampler 할당 실패도 오류 flag를 정리해 다음 정상 재시도를 막지 않는다.
  선택 GPU 준비 경로는 아래 계약을 사용한다. 기존 모델 없는 v5/v6/v7 포맷·hash 계약은 유지한다.

카메라가 회전해도 일정한 billboard 그림자가 필요하면 별도 instance의 volume 모델을 연결한다.
표시 billboard는 `castShadow: false`, proxy 모델은 `shadowOnly: true`로 작성한다. 얇은 평면 한 장은
빛과 평행할 때 그림자가 사라지므로 간단한 상자·캡슐 등 부피가 있는 GLB가 적합하다.

```ts
spatial.billboards.actor = { castShadow: false };
spatial.models.actorShadow = {
  asset: "actor-shadow", contentId: actorShadowAsset.contentId,
  shadowOnly: true, castShadow: true,
};
spatial.attachments = {
  ...spatial.attachments,
  actorShadow: { parent: "actor", elevation: 0 },
};
```

`actorShadow`는 별도 composition instance이며 `collider: "none"`, body 생략으로 작성할 수 있다.
부모는 heightSpan이 있는 model 또는 billboard다. Rust가 부모의 XY·높이·yaw를 따라가며 proxy에
물리 body·collider·영속 heightSpan을 추가하지 않는다. 모델 asset 등록·resident 참조·해제 규칙은 보이는 모델과 같다.
옵션은 cold configuration flag로 전달하고 기존 80-byte model output ABI에는 추가 bit를 내보내지 않는다.
이 flag를 모르는 이전 Wasm은 해당 설정을 거절한다. 사용 시 TS와 Wasm을 함께 갱신한다.

실제 정원 캐릭터·나무의 표시 평면/부피 그림자를 비교하는 예제는
[기능 실험실의 HD-2D 그림자 비교](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=hd2d-shadow-proxy)다.
로컬 실행과 에셋 재생성 방법은 저장소의 `examples/starter-runtime/README.md`를 따른다.
간소화 모델 표시와 카메라·높이·회전·애니메이션을 전환한다. 고정 volume은 프레임별 실루엣의 근사이며
원본 표시 그림과 다른 shadow caster를 사용하는 선택이다.

표시 애니메이션의 `flipX`/`flipY`는 UV만 반전한다. 부모의 월드 pose와 attachment 부피는 반전하지 않는다.
반전 방향에 맞춰 비대칭 부피도 바꾸려면 별도 asset/yaw를 명시해야 한다. 자동 실루엣 추출이나 프레임별 proxy 전환은 없다.
비교 예제의 `부피 정밀도`는 기본 단일 LOD를 유지하며, 거리 LOD를 켜면 기존 `models.lods`를 사용한다.
기준은 카메라 eye에서 각 모델 원점까지의 3D 거리다. `minDistance:600`의 진입은 660 이상, 복귀는 540 미만이다.
직교 카메라의 eye 거리는 확대율과 독립이다. LOD 교체는 caster geometry와 그림자 cache를 갱신하며,
같은 LOD에서 고정 월드 영역의 camera-only 변경은 cache를 재사용한다. 원래 부피로 돌아오면 같은 지면의 차폐를 복구한다.
정원 비교는 `applyDataSceneAuthoringDocument`의 선택 `preserveAnimationAndLod`를 사용한다.
부피 표시·원본·태양·attachment yaw를 바꿔도 호환되는 재생 단계와 LOD 선택 이력을 유지하며,
사물을 바꾸면 해당 모델의 policy만 새로 시작한다. 명시한 초기 프레임/클립 변경과 실험 초기화는 새 값을 적용한다.

| 비교 asset | 표시 크기 / originY | 부피 바닥·높이 | 근사 범위 |
| --- | --- | --- | --- |
| 나무 | 64×96 / 1 | 0·96 | 기존 baseline 유지. 원본의 투명 발 여백 3px 포함 |
| 가로등 | 32×96 / 1 | 0·90 | 원본 16×48을 2배 표시. 가는 기둥·머리를 상자로 근사 |
| 상자 | 64×64 / 30÷32 | 0·56 | 원본의 아래 투명 여백 2px를 피벗에서 제외 |

이는 수동 측정한 근사다. 자동 생성이나 픽셀 단위 실루엣 일치를 보장하지 않는다.
GLB의 임의 `extras`는 collision/navigation 입력으로 해석하지 않는다. `addSpatialModelAssembly`도
명시한 `colliders`/`terrain`/`connections`만 생성한다. `shadowOnly`·LOD 변경은 이 입력들을 바꾸지 않으며,
생략한 정적 proxy에는 body·충돌·보행면을 자동으로 추가하지 않는다.
예제의 재생 상태 JSON은 공개 `captureGameStateSnapshot`의 authored document와 progress를 담는다.
일반 설정 JSON과 달리 runtime flip·경과 시간을 포함한다. 복원은 asset 선등록 후 기존
`restoreGameStateSnapshot`의 authoring/progress 계약을 따른다.

### 분리형 glTF 배경 모델

`loadSpatialGltf(source, { materialProfile: "diffuse", signal? })`와 `SpatialGltfOptions`를 `/core`에서 제공한다.
HTTP(S)의 `.gltf` JSON과 상대 경로의 `.bin`·PNG/JPEG를 미리 준비하고 기존 GLB와 같은 불투명
`SpatialModelAsset`을 반환한다. URI·이미지 표현의 기준은 [Khronos glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#uris)이다.
아래는 엔진이 지원하는 정적 subset이며 전체 glTF renderer나 Blender shader 호환을 뜻하지 않는다.

```ts
import { loadSpatialGltf } from "@ferrum2d/ferrum-web/core";
const house = await loadSpatialGltf("/models/house/scene.gltf", { materialProfile: "diffuse" });
if (!engine.registerDataSceneSpatialModel("house", house)) throw Error("model registration failed");
// 이후 models의 asset/contentId, 명시적 collider·보행면, GPU 준비와 저장은 GLB와 동일하다.
```

- document 최대 2 MiB, 외부 binary buffer 최대 16개, 이미지 최대 16개다. Fetch가 디코딩한 전체 고유 자원
  bytes(document 포함)와 정규화한 bundle은 각각 32 MiB 이하로 제한한다. 같은 URL은 한 요청 안에서 한 번만 읽는다.
  Content-Length 유무와 무관하게 stream을 검사하고 실패/취소 시 reader를 cancel·unlock한다.
  HTTP gzip/br 등의 Content-Length는 압축된 길이이므로 binary byteLength와 비교하지 않는다.
  CORS 응답은 Content-Encoding이 숨겨질 수 있어 Content-Length 사전 검사를 생략하고 실제 decoded stream 상한을 적용한다.
- root URL과 dependency는 HTTP(S)만 허용하고 userinfo·fragment는 거절한다. dependency는 document와 같은
  origin이어야 한다. 상대 경로·percent encoding·같은 origin의 절대 URL은 지원하며 redirect와 data/file/blob URI는
  이번 subset에서 지원하지 않는다. 서로 다른 origin의 CDN 파일은 하나의 asset origin에서 제공해야 한다.
- 외부 buffer byteLength는 실제 파일 길이와 같아야 한다. 모든 bufferView를 **원래 파일 범위**로 먼저 검사한다.
  여러 buffer를 4-byte 정렬로 병합한 뒤 view를 재배치하므로 다른 binary/image의 인접 bytes가 잘못된 view를
  유효하게 만들지 않는다. accessor/image의 bufferView 참조도 **원래 view 목록**에 대해 먼저 검사하므로
  외부 image를 위해 추가한 view가 잘못된 원래 참조를 유효하게 만들지 않는다. URI/bufferView를 동시에 지정한 image는 거절한다.
- external PNG/JPEG는 magic bytes로 MIME을 판별하고 명시한 mimeType과 일치하는지 검사한다.
  기존 bufferView image도 지원하며 2,048²/총 8M pixels·정적 mesh/재질/normal/tangent 한도는 GLB와 같다.
- 결과를 자체 포함 GLB로 정규화해 **기존 geometry·node bake·재질·이미지 디코더**로 넘긴다. `contentId`는 이
  정규화 bundle의 SHA-256이며 종속 binary/image bytes와 정규화에 남는 document 값을 포함한다.
  URL·전송 형식·JSON 공백만 달라져도 항상 다른 ID가 되는 raw document hash는 아니다. source URL을 진행 저장에 넣지 않는다.
- CPU load가 성공한 뒤 등록·authoring apply를 수행한다. 누락 파일/취소는 그 자체로 native 씬이나 renderer cache를
  변경하지 않는다. 변경된 contentId를 이전 authoring resource 참조에 적용하면 기존 preflight가 사전 거절한다.
  fresh engine 복원 전 stable ID로 자원을 다시 등록해야 한다. 저장에는 기존 asset/contentId·pose/proxy만 남기며
  네트워크 bytes·GPU handle·원본 glTF node hierarchy는 넣지 않는다.

네트워크를 stream으로 제한해 읽지만 실시간 geometry streaming/LOD는 제공하지 않는다. cold 준비 중 원본 자원·
정규화 bundle·기존 GLB 입력 사본이 일시적으로 함께 상주할 수 있다. 완료 후에는 기존 decoded CPU 자원만 유지한다.
실제 Blender 출력물 acceptance·추가 포맷/PBR·runtime parent graph는 별도다.

### 공유 모델 캐시와 preload 수명

`/core`의 `SpatialModelAssetCache`는 GLB/glTF를 여러 씬·청크에서 미리 준비할 때 쓰는 CPU 자원 캐시다.
같은 정규화 URL·명시적 format·선택 contentId revision의 요청은 한 번의 다운로드/디코딩과 같은 불투명
`SpatialModelAsset` handle을 공유한다. GPU cache도 기존 resource identity를 재사용할 수 있다.
소스별 형식·재질 제한과 HTTP 정책은 각각 기존 loader를 따른다. 별도 production 의존성은 없다.

```ts
import { SpatialModelAssetCache } from "@ferrum2d/ferrum-web/core";
const cache = new SpatialModelAssetCache({ maxEntries: 16, maxBytes: 64 * 1024 * 1024, maxPendingLoads: 2 });
const lease = await cache.acquire({
  url: "/models/house/scene.gltf", format: "gltf", materialProfile: "diffuse",
}, { signal: abortController.signal });
if (!engine.registerDataSceneSpatialModel("house", lease.asset)) {
  lease.release(); throw Error("registration failed");
}
// 기존 authoring apply/GPU 준비/저장 복원 경로를 사용한다.
// 씬에서 모델 사용을 끝내고 해당 engine 등록도 해제한 뒤:
if (!engine.releaseDataSceneSpatialModel("house")) throw Error("model still in use");
lease.release();
cache.evictUnused(); // 사용하지 않는 ready 항목만 제거한다.
```

- `maxEntries`는 pending 포함 기본 16/최대 64, `maxBytes`는 유지하는 decoded CPU 자원 합계의 기본/최대 128 MiB다.
  `maxPendingLoads`는 서로 다른 동시 다운로드·디코딩의 기본 2/최대 8이다. 상한은 양수 정수만 받는다.
  같은 요청을 기다리는 추가 소비자는 pending 슬롯을 더 쓰지 않는다. 한도를 넘는 새 요청은 큐잉 없이 거절하므로
  게임의 preload 계획에서 동시 요청을 제한하거나 재시도한다. engine 등록의 16개/128 MiB 한도는 별도다.
  취소한 로드도 실제 decoder/reader 정리가 끝날 때까지 동시 로드 슬롯을 유지한다. 반복 취소로 상한을 우회할 수 없다.
- URL은 1~16,384자 HTTP(S) 경로이며 credentials/fragment는 거절한다. 브라우저 상대 경로는 현재 document URL로
  정규화한다. contentId를 지정하면 loader가 반환하는 64자리 소문자 SHA-256 identity를 사용한다.
- `acquire(source, { signal? })`는 독립 lease를 반환한다. 한 소비자의 취소는 다른 소비자와 공유하는 로드를 중단하지 않는다.
  signal은 acquire 대기에 적용하며 이미 받은 lease는 자동 해제하지 않는다. 사용을 끝낸 호출자는 release해야 한다.
  마지막 대기자가 취소하면 내부 로드도 중단하고, 늦은 완료가 같은 key의 새 요청을 제거하거나 등록하지 못하게 한다.
  누락·디코딩·contentId 불일치·용량 실패 항목은 캐시에 남기지 않으며 다음 요청으로 재시도할 수 있다.
- lease가 있거나 acquire 대기자가 있는 항목은 제거하지 않는다. entry/byte 공간이 필요하면 최근 획득/해제 순서의
  오래된 idle 자원을 제거한다. 모두 사용 중이면 현재 lease를 보존하고 새 요청을 거절한다.
  byte admission은 필요한 idle 제거 목록을 먼저 검증한다. entry 슬롯 확보를 위한 idle 제거는 로드 시작 전에 일어날 수 있다.
- `lease.release()`는 멱등이며 이 lease의 `asset` 접근을 종료한다. 이후 접근은 거절한다. 다른 lease의 같은 handle은 유효하다.
  `evictUnused()`는 unused ready 자원을 모두 제거하고 개수를 반환한다. `destroy()`는 멱등이며 pending 대기자를 즉시 취소하고
  캐시 소유권을 제거한다. 이미 반환한 lease는 release 전까지 유효하고, destroy 뒤 acquire는 거절한다.
- `stats()`는 entry/pending load/대기 요청/active lease 수, 유지하는 decoded `byteLength`, eviction 수와 destroyed 상태를 반환한다.
  byteLength는 같은 handle의 여러 lease에 중복 청구하지 않는다. destroy 뒤 byteLength가 0이어도 외부 lease가 살아 있을 수 있다.
  원본·decoder 임시 사본, 캐시 밖 handle/engine 등록, GPU 자원은 이 CPU 캐시 예산에 포함하지 않는다.
  pendingLoadCount는 취소 후 정리 중인 작업도 포함하므로 destroy 직후에도 0보다 클 수 있다.
- URL 내용 변경을 자동 감지하지 않는다. versioned URL/새 contentId revision을 사용하거나 release 후 unused 항목을 제거해 다시 읽는다.
  contentId를 지정하면 실제 loader 결과와 일치해야 한다. format/profile/revision이 다른 요청과 다른 URL은 별도 key다.

캐시는 native 씬을 교체하거나 engine 등록·GPU 자원을 해제하지 않는다. 모델을 사용하는 동안 lease를 보관하고,
씬/engine/GPU 수명은 기존 authoring·registration·preparer 계약으로 관리한다. 저장에는 캐시/lease를 넣지 않는다.
이는 spatial streaming의 자원 준비 기반이며 자동 청크 선택·동적 지형 활성화·geometry streaming/LOD를 제공하지 않는다.

## 정적 모델 로컬 proxy 묶음 배치

`/authoring`의 `addSpatialModelAssembly(document, assembly)`는 모델 원점 기준 로컬 AABB·보행면을
월드 좌표로 변환해 initial fragment에 추가한 새 `SceneAuthoringDocumentSpec`을 반환한다.
입력 문서는 변경하지 않는다. `SpatialModelAssemblySpec`와 `SpatialModelColliderProxy`도 공개한다.

```ts
import { addSpatialModelAssembly } from "@ferrum2d/ferrum-web/authoring";

const placed = addSpatialModelAssembly(document, {
  id: "house-a", x: 120, y: 32, elevation: 16, yawDegrees: 90, scale: 1.25,
  model: { asset: "building", contentId: building.contentId },
  colliders: [{ id: "wall", x: 46, y: 96, halfWidth: 2, halfDepth: 32,
    elevation: 32, height: 48, floorId: 1 }],
  terrain: [
    { id: "ramp", x: -16, y: 32, width: 32, depth: 32,
      elevation: 0, endElevation: 32, kind: "ramp" },
    { id: "upper", x: -48, y: 64, width: 96, depth: 64,
      elevation: 32, baseElevation: 24, kind: "bridge", floorId: 1 },
  ],
  connections: [{ from: "ramp", to: "upper" }],
  children: [{
    id: "sign", x: 0, y: 12, elevation: 48, yawDegrees: -90, scale: 0.5,
    model: { asset: "sign", contentId: sign.contentId },
  }],
});
```

로컬 ground XY·위쪽 elevation은 GLB의 X/Y-up/-Z와 대응한다. GLB 내부 node 변환은 import 때
이미 bake되어 있으므로 다시 적용하지 않는다. 위치·높이와 단일 양수 `scale`(기본 1, 0.0001~10000)을
모델·collider 크기·높이·보행면 모두에 적용한다. `yawDegrees`는 기본 0이며 -360~360이다.
보행면이 있는 묶음은 최종 world yaw가 90도 배수여야 한다. 일반 각도 collider는 OBB를 생성하며
카메라 표현뿐 아니라 native sweep·길찾기도 실제 회전 박스를 검사한다. pitch/roll·비균일/음수 배율은 지원하지 않는다.
`floorId`는 기본 0인 **전역 층 번호**이며 배치 때 자동 변경하지 않는다.

root instance ID는 `id`, collider ID는 `id/colliders/localId`, terrain ID는 `id/terrain/localId`,
생성 prefab은 `id/prefab`이다. 각 입력 ID는 1~128자, collider·terrain은 각각 최대 256개다.
문서 전체의 모델 1,024개·지형 256개 제한도 적용한다. 중복 ID·동일 층 지형 겹침·잘못된 연결·
숫자 범위 오류는 결과를 반환하기 전에 거절한다. 로컬 지형은 로컬 좌표에서 정규화한 뒤
최종 월드 위치/크기와 그 합을 f32로 반올림한 경계로 겹침·연결을 검증한다. JS double의 미세한
겹침을 실제 native 겹침으로 오판하지 않으며, f32에서 폭/깊이가 소실되는 배치는 activation 전에 거절한다.
반올림 뒤에도 실제로 겹치거나 떨어진 면을 임의 허용하는 tolerance는 추가하지 않는다. collider는 투명 visual과 static AABB 또는 OBB/heightSpan을 가진다.
지형은 항상 `render:false`이며 로컬 `render:true`·texture·shadow 활성은 거절한다.
결과는 기존 Scene Composition·spatial 데이터로 이루어져 JSON 저장·복원과 prefab/include 사용을 유지한다.
결과 문서는 기본 composition transform과 initial fragment로 적용한다. 다른 전역 fragment transform은
world-unit spatial 지형을 함께 변환하지 않는다.

선택 `children`은 같은 `SpatialModelAssemblySpec`의 배열이며 생략 시 빈 배열이다.
자식의 XY·높이는 부모 원점 기준이고 부모의 yaw·scale을 적용한다. 자식 yaw는 더하고 scale은 곱해
모델과 모든 proxy에 같은 월드 변환을 적용한다. 자식 자체의 scale은 부모 기준 위치 offset에는 적용하지 않는다.
각 노드의 로컬 scale과 합성한 월드 scale 모두 0.0001~10000이어야 하며, 자식의 월드 yaw는
0/90/180/270도로 정규화한다. 자식 ID는 `parentId/children/localId`이고 그 아래 collider·terrain·prefab도
같은 namespace를 사용한다. 완성된 자식 ID도 최대 128자다. 다른 부모 아래에서는 같은 로컬 ID를 재사용할 수 있다.
`floorId`는 자식에서도 전역 번호이며 부모로부터 상속하거나 자동 변경하지 않는다. 각 노드의 connection은
그 노드의 로컬 terrain ID만 참조한다. 노드마다 model은 필요하며 GLB 내부 node 이름과는 무관하다.
asset·castShadow/receiveShadow는 각 노드의 model 설정을 사용하며 부모 설정을 상속하지 않는다.

한 호출은 root 포함 최대 64개 assembly, root 포함 최대 깊이 8, 노드당 최대 63개 children을 허용한다.
순환 참조·중복 완성 ID·잘못된 자식·합성 overflow를 거절하며 기존 문서의 모델/지형 제한도 함께 적용한다.
모든 자식을 추가한 뒤 완성된 Scene을 검증하므로 자식 terrain이 actor의 보행면을 제공할 수 있다.
실패 시 입력 문서와 원본 계층은 변경하지 않는다. 동일한 자식 정의 객체를 다른 부모 아래에 재사용하는 것은 순환이 아니다.
colliders·terrain·connections·children 배열의 기본값은 생략할 때만 빈 배열이다. `null`이나 빈 칸이 있는
배열은 충돌체/연결을 조용히 누락시키지 않고 거절한다. 변환된 collider는 중심·크기 각각의 f32 유효성뿐
아니라 실제 `center ± halfExtent` 경계·전체 폭/깊이·`elevation + height` 구간도 유한하고 양수여야 한다.
큰 좌표에서 두 경계가 같은 f32 값이 되거나 높이가 소실되는 배치는 native 적용 전에 거절한다.

배치는 authoring 시점에 한 번 계산한다. 원본 assembly는 게임 제작 코드/데이터에서 보관하고 배치를
바꿀 때 원본 문서에서 다시 생성한다. 이후 native model 위치만 변경해도 proxy가 따라가는 runtime
parent graph는 제공하지 않는다. 진행 저장에는 생성된 일반 Scene JSON과 native model pose를 사용하며
assembly 입력이나 메시/GPU bytes를 별도로 직렬화하지 않는다. 저장 포맷 버전은 바뀌지 않는다.
`children`도 작성 입력에만 존재한다. 저장한 일반 Scene JSON은 합성된 위치·높이·yaw·scale과
안정된 전체 ID를 보존하지만 원본 부모 관계를 복원하지 않는다. 계층 편집에는 원본 assembly를 사용한다.

`SpatialTerrainSurface.rampAxis?: "x" | "y"`는 `kind:"ramp"`에만 허용된다. 기본은 Y이며 생략한
기존 문서는 필드/해시를 유지한다. X ramp는 x→x+width, Y ramp는 y→y+depth를 따라
`elevation`→`endElevation`으로 변한다. 90/270도 배치에서는 축을 교환하고 음의 방향이면 양 끝 높이를
뒤집는다. native 물리·층 연결·길찾기 추종·mesh/picking/debug는 같은 축을 사용한다.
기존 11-float/4-u32 cold terrain layout에서 bit 5를 사용하며 독립
`spatial_ramp_axis_abi_version() === 1` capability가 없는 Wasm은 X ramp를 씬 활성화 전에 거절한다.
기존 render buffer/물리 높이·surface proxy v1 ABI는 유지한다.
공간 보행면은 최소 경계를 포함하고 최대 경계를 제외하는 `[min,max)` 소유 규칙을 사용한다.
음의 방향으로 정확히 경계에 도착할 때 인접 아래층 surface를 잘못 선택하던 문제를 수정했다.
일반 tilemap query의 기존 경계 규칙은 유지한다. 정확한 cardinal model yaw도 삼각함수 잔차 없이
계산해 큰 배율에서 축 정렬 proxy와 일치시키며 근접한 일반 각도는 스냅하지 않는다.

## 모델 GPU 준비 후 활성화

평면 frame 사이 또는 frame 완료 직전에 commit된 새 모델 준비는 이전 flat frame 정리에서 보존한다.
실제 다음 flat frame에도 사용하지 않으면 해제하며, 모델 제출 뒤에는 공간 VAO의 index binding을
비워 cold commit으로 제거한 buffer를 다음 upload에서 다시 bind하지 않는다.

`applyDataSceneAuthoringDocument(engine, document, { spatialModelPreparer: renderer })`는
`WebGL2Renderer.prepareSpatialModels(assets)`를 CPU/content/pose 검증 뒤, 기존 씬·progress context를
교체하기 전에 호출한다. 원본 문서에는 callback/renderer를 저장하지 않는다. 옵션 생략 시 기존 첫 draw 업로드를 유지한다.

모든 모델의 texture·vertex/index buffer·sampler와 기본 공간 geometry shader를 동기 준비하고
WebGL 할당/업로드 오류를 확인한다. 한 모델이라도 실패하면 이번 batch의 새 자원 전부를 회수하고
기존 모델 GPU 자원·entity handle·playing/paused 상태·저장 context를 유지한다. 모델 준비는 framebuffer에 그리지 않는다.
실패 후 정상 재시도도 지원하며 caller의 active texture/texture 0, ARRAY/ELEMENT buffer·VAO element binding,
unpack/PBO·row/skip 상태를 복구한다. entity별 Wasm 호출이나 simulation 복제는 추가하지 않는다.

`/core`와 `/authoring`의 `SpatialModelPreparer`는 opaque `SpatialModelAsset[]`만 받는다.
반환 `SpatialModelPreparation`의 `uploadBytes`는 이번 준비의 CPU→GPU 전송량이며 mipmap 보관량은
renderer resource stats에서 확인한다. `commit()`은 준비한 자원을 활성 cache로 채택하고 이전 참조를 해제한다.
`dispose()`는 미commit 자원을 취소하며 반복 호출할 수 있다. commit/취소/destroy 뒤 stale commit과
같은 renderer의 중복 pending 준비는 거절한다. 수동 호출자는 반드시 commit 또는 dispose해야 한다.
authoring 경로는 native 설정 성공 뒤 commit하고 finally에서 dispose한다. 성공한 준비에서 생성한
기본 공간 pass/shader·64 KiB 모델 행렬 buffer는 renderer 수명의 cache로 유지하며, lease 취소는 모델 staging 자원을 해제한다.

pending 자원도 resource stats에 포함하며 준비 중에는 기존/신규 자원이 함께 상주한다. 새 자원 할당 실패 시
기존 cache를 먼저 비우지 않는다. cache는 엔진별 숫자 ID 대신 불변 CPU 자원 identity를 사용해
같은 asset을 새 engine ID로 복원해도 재업로드하지 않는다. 성공한 장면의 첫 render부터 modelUploadBytes는 0이며,
사전 전송량은 preparation.uploadBytes로 별도 측정한다. 정상 프레임에는 오류 polling을 추가하지 않는다.

fresh restore에서도 `dataSceneAuthoringApplyOptions: { spatialModelPreparer: renderer }`를 전달할 수 있다.
CPU 자원은 새 엔진에 미리 등록해야 한다. 모델 GPU 준비 실패는 기존 씬과 저장 context를 보존하며,
preparer 객체·GPU lease는 JSON/progress hash에 포함하지 않는다. 저장 버전과 native/frame ABI는 유지한다.

보호 범위는 **모델 GPU 준비 실패**다. environment HDR/shadow FBO·postprocess target·동적 frame buffer의
첫 렌더링 할당과 runtime context loss, custom texture/component callback의 부수 효과를
복원하지 않는다. Native physics apply의 별도 rollback은 [씬 작성 계약](data-scene-authoring.md#단일-3d-물리-월드-작성)을 따른다. 준비 lease를 유지한 채 renderer를 파괴하거나 apply 중 재진입하는 callback도 지원하지 않는다.
이 범위를 넓히는 전체 scene GPU transaction은 별도 후속이다. GPU 실행 완료를 기다리는 fence API는 아니다.

독립 `spatial.models` buffer v1은 80-byte `repr(C)` record다. u32 asset ID/flags/visibility mask/reserved와
f32 column-major model matrix 16개를 bulk 소비한다. camera bit 0, point face bits 1..6, sun bit 7이며
미제출 instance도 자원 수명 참조로 유지한다. 기존 44-byte 정점과 shadow source 0/1 ABI는 바꾸지 않는다.
renderer도 record의 typed-array 형식과 실제 참조 geometry의 scene primitive/triangle 한도를 GPU 작업 전에 검사한다.
`RendererStats.spatial`의 modelCount/visibleModelCount/modelDrawCalls/modelTriangleCount/modelUploadBytes는
실제 모델 제출·정적 geometry/image 업로드이며 전체 draw/triangle/upload와 GPU resource stats에도 합산한다.
`modelInstancedDrawCalls`는 main pass에서 실제 실행한 인스턴싱 draw 수이고 `modelDrawCalls`에 포함된다.
`modelInstanceUploadBytes`는 main 및 재계산한 shadow pass의 동적 행렬 전송량이며 전체 `uploadBytes`에도 포함한다.
기존 `shadowUploadBytes`는 terrain/billboard caster 정점 전송량이다. 정적 자원의 warm `modelUploadBytes=0`과
동적 행렬 비용을 구분한다.

WebGL2는 pass별 native visibility mask로 제외한 뒤, 같은 불변 CPU resource와 main receiveShadow 설정을 가진
연속 모델을 인스턴싱한다. 서로 다른 자원의 제출 순서를 재정렬하지 않는다. 한 모델만 남으면 기존 uniform/draw 경로를
사용한다. 여러 primitive의 순서는 모델별 순회에서 primitive별 인스턴싱 순회로 바뀌므로 완전히 겹친 coplanar 면의
동점 소유권은 보장하지 않는다. 모델은 기존 OPAQUE/MASK 범위이며 반투명 정렬 기능은 추가하지 않는다.
renderer 수명에 64 KiB 행렬 buffer 하나와 CPU staging을 예약해 재사용한다. geometry/texture는 개체 수와 무관하게
공유하고 매 pass의 visible instance당 64 bytes를 전송한다. shadow cache hit에는 shadow 행렬 업로드가 없다.
1,000개 1-primitive 바위의 main draw는 1회, warm asset 전송은 0, 동적 행렬은 64,000 bytes다.
확장 입력 한도는 cold native batch capability v1을 확인하며, 구 Wasm에는 기존 64 instance/64 primitive 범위만 적용한다.
80-byte draw ABI·저장 버전·모델 자원 등록 한도는 그대로다.
renderer에 직접 전달하는 모델 packet도 실제로 참조하는 서로 다른 CPU 자원 16개·`byteLength` 합계 128 MiB를
모델 자원의 GPU 업로드 전에 검사한다. 미참조 handle은 업로드하지 않으며 같은 CPU 자원의 숫자 ID 별칭은 공유로 계산한다.
동일 CPU 자원의 재질/geometry 검증은 프레임당 한 번 수행하며 모든 instance의 행렬·메타데이터와 제출 예산은
개별 검사한다. 프레임 간 검증 생략이나 GPU cache 수명 연장은 하지 않는다. native output 공간은 설정 단계에서
예약해 첫 렌더 프레임의 개체 수 증가에 따른 buffer 재할당을 피한다.
CPU model vertex는 normal map이 없으면 XYZ/UV/normal 8 floats, 있으면 tangent XYZW를 추가한 12 floats다.
이는 TS asset 내부 포맷이며 native instance ABI와 terrain/billboard의 44-byte 포맷은 유지한다.

`examples/data-scene-native/assets/rock.glb`는 자체 제작한 8-triangle 검증 fixture다. 실제 Blender 프로젝트
출력물의 외관 검증을 대신하지 않는다. packed browser gate는 캐릭터 가림·shadow flag·AABB 차단/아래 통과·
높이 matrix·fresh engine 전체 픽셀 일치·실패 원자성·자원 해제를 검사한다.
`tree.glb`는 opaque 줄기와 MASK/양면 잎 2개 primitive·14 triangles의 자체 검증 fixture다.
`node tests/smoke/generate-spatial-tree-fixture.mjs`로 같은 파일을 재생성할 수 있다. 잎의 alpha 0/128/255,
factor alpha·cutoff 동등 비교, 앞/뒷면 조명·깊이와 point/sun shadow 구멍, 줄기 AABB와 fresh restore를 검사한다.
`tree-material.glb`는 같은 나무에 exported tangent·normal/emissive texture를 추가한 자체 검증 fixture다.
`node tests/smoke/generate-spatial-material-fixture.mjs`로 재생성한다. alpha 0의 normal/emissive RGB,
scale 0·handedness·양면 normal, 발광의 조명 독립성·HDR/fog·두 renderer 색상 모드와 LINEAR 색 경계,
point/sun MASK shadow·unit 4 state 복구·fresh restore 픽셀 일치·자원 해제를 검사한다.
`building.glb`는 열린 문·상층 바닥·경사로·벽을 가진 자체 제작 8 primitive/96 triangles fixture다.
`node tests/smoke/generate-spatial-building-fixture.mjs`로 재생성한다. imported node 계층은 정적으로 bake하고,
SceneComposition `include`의 `idPrefix`로 모델/벽 proxy assembly를 작성한다. 보행면은 `render:false`인
terrain 6개와 ramp→upper 연결, 벽은 층/높이가 있는 별도 world-unit AABB로 명시한다.
fragment 변환이 전역 terrain이나 모델 yaw/scale·충돌 proxy를 자동 동기화하지 않으므로 이 fixture는
identity assembly transform을 사용한다. 일반 runtime parent hierarchy는 후속이다.
같은 actor의 문 통과·층 이동과 상층 벽 차단/아래 통과, 모델 depth·point/sun 그림자, 직교/원근 picking,
목적지 이동·fresh v7 복원 픽셀 동일성·collision 유지와 GPU buffer 해제를 packed gate에서 검사한다.
`spatial-model-preparation-browser-fixture.mjs`는 texture/buffer/sampler/실제 업로드 오류 4종과
cold shader/pipeline allocation 실패를 주입한다. 기존 handle·paused·snapshot hash·framebuffer·GPU 수와
caller GL state 유지, 전체 batch 회수·재시도, 첫 render 10 draw/110 triangles·model upload 0,
fresh engine의 다른 numeric ID에서 재업로드/픽셀 차이 0, cancel/stale/destroy 해제를 같은 packed gate에서 검사한다.
재질 해석은 [glTF 2.0 additional textures·tangents 규격](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#additional-textures)과
[glTF 2.0 alpha coverage·double sided 규격](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#alpha-coverage)을 기준으로 한다.

## 좌표·지형과 이동

simulation의 `x/y`는 지면 좌표이고 `elevation`은 위쪽 높이다. 렌더 축은
`(x, elevation, -y)`이며 world 단위는 지면과 높이에서 동일하다. `floorId`는 이동/충돌 구역이고
가림은 실제 geometry depth로 결정한다. 층별 수동 layer 전환은 필요 없다.

각 terrain surface의 계약은 다음과 같다.

| 필드 | 계약 |
| --- | --- |
| `id` | 중복 없는 비어 있지 않은 문자열, picking의 stable identity |
| `x`, `y`, `width`, `depth` | 사각 footprint. 크기는 양수이며 좌표/끝점은 유한 f32 |
| `elevation` | 앞쪽(`y`) 윗면 높이 |
| `endElevation` | 뒤쪽(`y + depth`) 윗면 높이. 기본 `elevation`, ramp만 다른 값 허용 |
| `baseElevation` | 바닥면 높이. 기본 `min(0, elevation, endElevation)`, 양 끝 윗면 이하 |
| `kind` | 기본 `flat`, 또는 `stair`, `ramp`, `bridge`. 계단 한 칸은 한 surface |
| `floorId` | 기본 0, 정수 0..65535 |
| `walkable` | 기본 true. false는 진입을 막는 높이 volume으로 컴파일 |
| `render` | 선택 boolean, 기본 true. false이면 물리·보행·picking·debug만 유지하고 color/depth·그림자 제출에서 제외 |
| `color` | 기본 `[0.6, 0.65, 0.7, 1]`, 채널 0..1, alpha=1. renderer 작업 색 공간의 RGB |
| `textureId` | 선택 numeric asset texture id 0..16777214, 생략하면 단색 |

GLB 바닥과 같은 위치의 보행면은 `render: false`로 작성해 중복 면의 깊이 충돌을 막는다.
이 경우 `textureId`와 true인 `castShadow`/`receiveShadow`는 거절하고 shadow flags를 false로 정규화한다.
카메라 클릭은 계속 authored 사각 보행면을 판정하므로 GLB의 실제 높이·footprint와 맞춰 작성한다.
모델 삼각형 자체의 raycast/충돌을 생성하는 기능은 아니다. `render`를 생략한 과거 문서에는 필드를 주입하지 않아
기존 저장 hash를 유지한다. 새 필드를 쓰는 문서는 대응 JS/Wasm을 함께 설치해야 한다.

최대 256개 surface를 지원하며 같은 floor의 footprint 겹침은 거절한다. 서로 다른 floor는 겹칠 수 있다.
한 원천에서 윗면·옆면·아랫면의 12개 삼각형과 기존 native tile height metadata를 만든다.
텍스처 UV는 각 면의 0..1이다. 다각형 보행 지형·mesh 모델링 API는 제공하지 않는다. 정적 배경 mesh 입력은 위 GLB 경로로 제한한다.

`spatial.actor`는 선택적인 native WASD 이동 설정이다. 최대 step/drop 높이를 적용하고 이동 중
같은 entity의 `heightSpan.elevation`을 갱신한다. 목적지 기반 평면 navigation과 동시 구동하지 않으며
spatial actor 설정 시 기존 route를 취소한다. 이 controller가 설정되어 있으면 `moveDataSceneActorTo`
요청은 false다. 아래 명시적 `connections`를 통과할 때만 floor를 자동 전환한다.
연결되지 않은 다리 위·아래는 작성한 floor를 유지한다. 공간 목적지 이동은 아래 별도 API를 사용한다.

낮은 빈도 직접 이동은 `engine.moveDataSceneSpatialBody(handle, dx, dy, { maxStepHeight, maxDropHeight })`다.
이동하는 actor에는 enabled kinematic body, heightSpan, 단일 enabled non-trigger AABB가 필요하다.
장애물은 AABB·원·캡슐·회전 박스·convex polygon·edge·chain과 compound child를 검사한다.
각 장애물 collider의 enable·trigger·양방향 mask와 body 층/높이를 사용하며, chain은 segment별로 sweep한다.
장애물의 모양 지원이 actor의 모양 제한을 확장하거나 3D mesh 충돌을 생성하지는 않는다.
true는 유효한 요청을 처리했다는 뜻이며 장애물로 일부만 이동할 수 있다. 높이 query와 이동 계산은 Rust가 소유한다.
기존 rigid-body solver의 자동 stepping/별도 velocity로 같은 actor를 중복 구동하지 않는다.

### 지형 연결과 자동 층 전환

`DataSceneSpatialSpec.connections?: readonly SpatialSurfaceConnection[]`은 선택 항목이다.
각 `{ from: string, to: string }`은 terrain의 stable surface ID를 참조하는 **양방향** 연결이다.
예를 들어 `connections: [{ from: "ramp", to: "bridge" }]`로 경사로 끝과 다리를 연결한다.
생략/빈 배열은 연결 없음이며 정규화 결과에도 빈 필드를 추가하지 않는다.

- 최대 256개 연결이다. 양 끝은 walkable이며 서로 다른 floor여야 한다. 같은 floor의 인접 이동은 연결 없이 기존 규칙을 따른다.
- 두 사각형은 f32로 컴파일된 좌표에서 길이가 양수인 동일 경계를 공유해야 한다.
  떨어진 지형, footprint 겹침, 모서리만 닿는 연결은 거절한다. 좌표를 자동 보정하거나 층을 높이로 추정하지 않는다.
- 중복/역방향 중복과 같은 출발 경계 구간에 목적지 층이 둘 이상인 모호한 연결은 activation 전에 diagnostic으로 거절한다.
  native도 bulk u32 ID pair를 검사하고 새 scene 전체를 검증한 뒤 교체한다.
- 같은 kinematic entity의 collider center가 실제 경계를 넘을 때 source support와 native 높이가 일치해야 한다.
  AABB가 공유 경계 폭 안에 들어가야 하고 도착 높이 차이는 `maxStepHeight`/`maxDropHeight` 이하여야 한다.
- 짧은 이동 구간을 source floor와 destination floor 양쪽의 collision filter·heightSpan으로 각각 검사한다.
  처음/끝에 solid와 겹치는 경우도 거절한다. 한쪽이라도 통과하지 못하면 해당 substep의 XY/floor/elevation을 복구한다.
  앞선 substep의 유효한 이동은 유지하므로 반환 true는 도착 보장이 아니다.
- 작은 경계 이동도 실제 XY가 목적지 내부로 넘어간 뒤에만 floor를 바꾼다.
  한 substep이 대각선으로 중간 지형을 지나 두 연결을 건너뛰면 그 substep을 거절한다. 입력을 나눠 이동할 수 있다.

WASD spatial actor와 `moveDataSceneSpatialBody` 모두 같은 native 연결을 사용한다.
entity ID/generation·body height는 유지하고 floor/elevation·billboard/label/debug 높이가 함께 갱신된다.
terrain revision·static mesh·render packet v2·기존 평면 ABI는 바뀌지 않는다. 이동 중 string/개체별 JS 왕복은 없다.

`connections`는 authoring document와 함께 JSON 저장되고 v6 progress는 전환 뒤의 실제 floor/elevation을 저장한다.
fresh engine restore에서 연결을 다시 구성하므로 역방향 이동도 이어진다. 별도 progress version은 추가하지 않는다.
연결을 지원하지 않는 과거 Wasm으로 nonempty 연결을 직접 configure하면 false이며 조용히 무시하지 않는다.
연결 없는 설정은 기존 raw configure 경로를 유지한다. 개발 소스에서 generic stair/ramp 추론으로 연결 없이
다른 floor로 바뀌던 경로는 차단한다. 의도한 cross-floor 이동은 명시적 연결로 작성한다.
낮은 수준 terrain 교체 성공 시 연결은 제거하며 실패 시 기존 terrain/연결을 모두 유지한다.
one-way/teleport/overlap portal, 임의 collider·3D vertical sweep는 이번 계약에 포함하지 않는다.

## 목적지 기반 다층 이동

`moveDataSceneSpatialActorTo(options: SpatialMoveOptions)`는 설정된 `spatial.actor` 한 개를 대상으로 한다.
Rust가 같은 floor의 인접 surface와 명시적 층 연결을 탐색하고, 기존 native 충돌·step/drop 검사를 통과한 경로를 추종한다.
목적지 `x/y`는 entity origin이며 collider offset을 반영해 실제 support를 찾는다. `floorId`는 필수다.
같은 XY라도 다른 floor는 도착으로 처리하지 않고 연결된 경로로 이동한다.

```ts
const accepted = engine.moveDataSceneSpatialActorTo({
  x: hit.x, y: hit.y, floorId: hit.floorId, speed: 96,
  cellSize: 8, arrivalRadius: 0.5, cancelOnInput: true,
});
const status = engine.dataSceneSpatialMoveStatus();
const stats = engine.dataSceneSpatialMoveStats();
// engine.cancelDataSceneSpatialMove();
```

| 옵션 | 계약 |
| --- | --- |
| `x`, `y` | 유한 f32 entity-origin 지면 좌표 |
| `floorId` | 목적지 support floor, 정수 0..65535 |
| `speed` | 양수 f32, world units/second |
| `cellSize` | 양수 f32, 기본 8. 지면 격자 간격 |
| `arrivalRadius` | 0 이상 유한 f32, 기본 0.5. 마지막 waypoint의 같은 surface/floor에서만 적용 |
| `cancelOnInput` | 기본 true. WASD가 같은 update에서 경로를 취소하고 수동 이동을 시작. false면 이동 중 WASD 무시 |

`true`는 경로를 설치했다는 뜻이다. 일시정지 중 요청할 수 있고 재개 후 이동한다. 잘못된 JS 옵션은
`spatial.move` diagnostic, 도달 불가·unsupported actor·예산 초과는 false다. 실패한 새 요청은
기존 route/status와 actor XY/span/velocity를 보존한다. 탐색은 시뮬레이션 tick·collision event를 발생시키지 않는다.
경로 이동 중 실제 native collision을 다시 검사하며, 새 장애물로 막히면 `blocked`로 멈춘다.
자동 재탐색은 하지 않는다. 게임이 새 요청을 보내 우회 경로를 계산한다. 높이와 billboard/label 및 기존 primary-actor 걷기/idle 애니메이션은 함께 갱신한다.

entity AABB의 접촉 검사는 native sweep과 같은 f32 최소/최대 모서리를 비교한다. 소수 크기의 모델
proxy 표면에 수동 이동으로 멈춘 뒤에도 접선 방향이나 바깥쪽 목적지로 이동할 수 있다. 경로 요청은
actor 위치를 보정하지 않으며, 모서리가 실제로 겹치는 시작/목적지는 거절하고 장애물 안쪽 이동은 계속 차단한다.
고정 epsilon으로 작은 겹침을 허용하지 않고 collider offset·floor/height 필터를 유지한다.

`dataSceneSpatialMoveStatus()`는 `idle | moving | arrived | blocked | cancelled`이며 Data Scene 밖에서는 undefined다.
`cancelDataSceneSpatialMove()`는 진행 중 route를 취소했을 때만 true다. actor 직접 이동·외부 teleport/span 변경·
유효하지 않은 body는 진행 경로를 취소한다. 다른 entity의 직접 이동은 취소하지 않는다.
terrain/billboard/actor 재설정은 route를 취소하고 전체 spatial configure/clear·scene reset·진행 복원은 idle로 초기화한다.
route/waypoint/탐색 통계는 저장하지 않는다. 기존 공간 v6 pose를 복원한 뒤 새 요청을 보낸다.
평면 `moveDataSceneActorTo`와 spatial follower를 동시에 구동하지 않는다. 카메라 변경은 경로에 영향을 주지 않는다.
과거 Wasm에 새 raw method가 없으면 요청/취소는 false, 상태/통계는 undefined다. render ABI와 authoring version은 유지한다.

레거시 높이 구간 탐색은 결정적 4방향 XY 격자 A*다. 같은 surface의 직접 이동은 먼저 검사한다.
격자 node 최대 4,096개(+정확한 시작/목적지 2개), edge probe와 대기 heap 최대 32,768개다.
추가로 native sweep/substep·proxy 정렬 비용을 보수적으로 추산해 요청 8,000,000 work units,
frame 1,000,000 work units와 follower 최대 64회 iteration으로 제한한다. work units는 CPU/GPU ms가 아니다.
탐색 요청/추종 frame 안에서 target collider/chain segment bounds를 한 번 준비·정렬하고 native sweep/overlap에 재사용한다.
다음 요청/frame에는 다시 준비하므로 동적 장애물 변경을 반영하며, ordinary 수동 이동에 snapshot을 남기지 않는다.
준비 비용은 alive 순회·target 정렬, 반복 probe 비용은 enabled collider/segment proxy 수·surface 수·substep과
candidate 정렬에 근거한다. collider 없는 장식 entity는 최초 순회 비용에만 포함한다.
준비 중 방문한 disabled/invalid collider·segment도 `preparationWorkUnits`에 포함한다.
한 frame의 준비와 최소 이동조차 실행할 수 없는 요청은 미리 거절하고, 수락 뒤 비용이 증가하면 follower는 blocked로 멈춘다.
미세 속도는 f64 잔여 이동량을 다음 frame으로 이어가고 실제 변위만 차감한다.
경사면에서는 현재/목적지 surface의 기울기와 step/drop 허용량으로 추종 조각 길이를 추가 제한한다.
전체 격자 edge의 분할 검사는 통과했지만 짧은 frame 조각의 높이 변화가 더 커져 멈추는 경우를 방지한다.

`dataSceneSpatialMoveStats(): SpatialMoveStats | undefined`는 낮은 빈도로 읽는 진단이다.
`searchNodeCount`(확장 node), `edgeProbeCount`, `probeWorkUnits`는 마지막 native 요청 시도,
`waypointCount`/`remainingWaypointCount`는 설치한 경로, `searchCount`는 현재 공간 설정의 누적 탐색 횟수다.
새 요청은 시도 통계를 초기화하고, 실제 탐색을 시작하면 `probeWorkUnits`에 준비 비용도 포함한다.
입력/actor/최소 frame 예산 사전 거절은 searchCount를 늘리지 않는다. frame 추종도 검색 횟수를 늘리지 않는다.

새 Wasm의 optional 진단 확장이 있으면 `lastRequest`를 함께 반환한다. 구 Wasm에는 이 필드가 없다.

| `lastRequest` 필드 | 의미 |
| --- | --- |
| `status` | `notRequested`, `accepted`, `invalidRequest`, `unsupportedActor`, `noPath`, `nodeBudgetExceeded`, `probeBudgetExceeded`, `workBudgetExceeded`, `frameBudgetExceeded` |
| `count` | native 요청 횟수. 탐색 전 거절도 포함하며 JS 옵션 검증에서 throw한 요청은 제외 |
| `collisionProxyCount` | 준비한 enabled target collider/chain segment의 proxy 수. compound는 child별, chain은 segment별로 센다. actor·terrain은 제외하고 narrow phase의 trigger/filter/height 판정은 유지 |
| `preparationWorkUnits` | 최초 순회·정렬 비용. 탐색 시작 시 probeWorkUnits에 이미 포함되므로 합산하지 않음 |

`noPath`는 선택한 격자에서 경로를 찾지 못했다는 뜻이며 연속 공간에서 불가능하다는 증명은 아니다.
예산 거절 시 기존 route가 moving이어도 `lastRequest.status`는 해당 거절 사유다. `waypointCount`를
실패한 새 요청의 부분 경로로 해석하지 않는다. 구 raw 통계의 6개 u32 layout은 유지하며 새 진단은
독립 v1 `[version, status, count, collisionProxyCount, preparationWorkUnits]`의 5개 u32로 전달한다.
알 수 없는 진단 version/status는 생략하고 기존 통계는 읽는다. 경로·진단은 진행 저장에 추가하지 않는다.

전체 지형 격자가 너무 크거나 통로가 선택한 격자보다 좁으면
물리적으로 가능한 경로도 false일 수 있다. 적절한 cellSize/지형 분할을 선택한다.
navmesh·대규모 streaming·복수 actor 목적지 이동·자동 replan은 현재 범위 밖이다.

## Camera와 화면 클릭

`position`과 `target`으로 카메라 방향·기울기를 지정한다. 수직축은 고정이며 roll은 없다.
수평 바라보기 방향이 0인 카메라는 거절한다. 직교는 `height`(기본 240), 원근은
`fovDegrees`(기본 45, 1..170)를 사용한다. near 기본 0.1, far 기본 10000이며 far > near다.
aspect는 native viewport에서 frame마다 갱신된다. DPR은 물리 높이를 바꾸지 않는다.

```ts
import { createDataSceneSpatialView } from "@ferrum2d/ferrum-web/core";
const view = createDataSceneSpatialView(engine, canvas);
engine.setDataSceneSpatialCamera(camera, renderer.viewportSize());

// frame은 실제로 표시한 renderCommandBuffer.spatial이다.
const screen = view.project({ x: 80, y: 108, elevation: 64 }, frame);
const hit = view.pick({ x: event.clientX, y: event.clientY }, frame);
// hit: surfaceId, floorId, x, y, elevation, normal[x, elevation, -y], distance, walkable
```

`project`의 x/y는 **client 좌표**이며 `pick`과 바로 왕복할 수 있다. 캔버스 offset/CSS scale을 반영한다.
canvas 회전/skew는 지원하지 않는다. 뒤쪽 점의 projection은 undefined이고 clip 밖 점은 `visible: false`다.
클릭은 화면 frame의 camera로 가장 가까운 terrain triangle을 찾으며 sprite/투명 이미지 자체를 pick하지 않는다.
옆면·아랫면 hit는 walkable=false다. 걷기 목표의 도달 가능성은 앱에서 별도로 확인한다.
hit만으로 actor의 층/높이를 순간 변경하지 않는다. 지형 재작성·reset 뒤 오래된 terrain revision은 undefined다.

## 빌보드·문자·깊이

`billboards`는 선택 fragment의 instance ID를 참조한다. cylindrical billboard는 수직축을 유지하고
수평 방향만 카메라를 향한다. `unitsPerPixel` 기본 1, `alphaCutoff` 기본 0.5(0.001..1),
정적 추가 `elevation` 기본 0이다. body가 있는 entity는 native heightSpan 높이를 자동으로 더한다.
크기·발 pivot·atlas UV/clip/flip과 sprite 회전을 native renderable에서 읽는다.
같은 handle에 anchor한 bitmap world text도 같은 높이와 camera basis를 사용한다.

WebGL2에서 지형과 빌보드는 하나의 depth attachment를 검사/기록한다. alpha가 cutoff보다 작으면
discard하며 살아남은 픽셀은 불투명하게 출력한다. 반투명 blending, 별도 sprite material 효과는
이 spatial pass에 적용하지 않는다. nearest sampling을 사용하며 bound sprite는 평면 command로 중복 출력하지 않는다.
빌보드의 실제 quad로 frustum을 판정한다. 발 pivot이 화면 밖이어도 quad 일부가 보이면 유지하며,
회전한 bounds도 같은 판정을 사용한다. near/eye plane을 가로지르는 quad는 GPU가 잘라 그린다.
지형은 작성한 surface 하나를 chunk 하나로 사용한다. Rust가 top/side/bottom 전체 AABB를 camera의
6개 clip plane과 보수적으로 비교하고, 확실히 화면 밖인 chunk의 draw만 제외한다. 큰 절벽의 옆면이나
near/eye plane을 가로지르는 지형은 유지하고 실제 절단은 GPU에 맡긴다. 자동 grid 분할·LOD·streaming은 제공하지 않는다.
clip.w와 clip 축을 합치기 전의 matrix 계수 크기로 float32 오차 여유를 계산해, 특히 먼 far plane의
상쇄 오차로 GPU에 보이는 지형을 CPU가 먼저 제외하지 않도록 한다.

기존 15-float/60-byte sprite ABI와 평면 경로는 유지한다. spatial 설정 시 기존 flat tilemap 출력은 제외한다.
bound world text 외의 일반 sprite/particle/text는 기존 평면 좌표로 spatial 뒤에 그려진다.
이들을 공간 객체로 자동 해석하지 않는다. DOM HUD는 depth와 무관하다.
기존 `createDataSceneView`의 follow/bounds/groundYScale/평면 picking 대신 위 공간 camera/view를 사용한다.

`WebGL2Renderer.supportsSpatialScene`과 `WebGPURenderer.supportsSpatialScene`은 true다.
이 capability가 없는 custom renderer는 공간 packet을 명시적으로 거절한다.
`renderToTexture`의 공간 capture도 아직 지원하지 않는다.

## WebGPU 공간 경로

WebGPU는 같은 native v1/v2 geometry와 모델 확장 v1/v2를 소비한다. 모델 v2는 환경 v10의 두 번째 점광원 그림자 face bit를 추가한다.
직교/원근 camera, terrain draw range, 발 피벗 billboard, alpha cutout, 정적 GLB/glTF 모델을
같은 depth24plus attachment로 그린다. clip-depth 변환만 GPU에서 수행하며 물리·카메라·LOD·컬링은 Rust가 결정한다.
모델은 indexed/instanced draw, 기본색·발광, MASK·양면, sRGB/data texture 분리와 glTF filter/wrap/mipmap을 지원한다.
공간 ambient·최대 4 point light·directional light, 지형의 표면 normal, 모델 tangent normal·발광·unlit과 billboard normal atlas를 지원한다.
normal atlas는 색 atlas와 같은 크기의 `colorSpace: "none"` 또는 `"linear"` 데이터 텍스처여야 한다.
환경 효과가 켜지면 rgba16float 색·depth24plus 깊이를 공유하며 DOF 표준13/고품질25 sample·actor focus,
노출·톤 매핑·색 보정·camera-depth fog를 합성한다. native pixelArt 내부 해상도/viewport와 공간 debug line도 소비한다.
flat HUD는 공간 합성 뒤에 그리므로 이 효과의 영향을 받지 않는다.

point light 6면과 directional sun의 그림자, hard/PCF3 필터, terrain/billboard/model cast·receive와 alpha cutout을 지원한다.
native face range·caster revision·모델 visibility/matrix를 사용하므로 카메라 밖 모델도 그림자를 드리운다.
같은 terrain/caster/광원/matrix/색 atlas revision이면 깊이 map을 재사용하며 shadow draw/upload는0이다.
카메라 이동으로 billboard caster 모양이 바뀌면 native revision에 따라 다시 그린다. normal atlas만 갱신하면 WebGPU 깊이 cache는 유지한다.
`linear-srgb` renderer 색 관리는 양 backend에서 지원한다. Spatial 합성·flat HUD·전역 후처리 뒤 최종 표시 변환을 수행한다.
전체 화면 후처리 Bloom과 Spatial 환경의 HDR Bloom은 WebGPU에서도 지원하며 서로 별도의 효과다.
같은 평면 `LightingScene2D`를 공간 packet에 중복 적용할 수 없다.

```ts
const renderer = await createRenderer(canvas, { preferred: "webgpu", spatial: document.spatial });
if ("preloadSpatialModels" in renderer) {
  await renderer.preloadSpatialModels([rock]);
}
applyDataSceneAuthoringDocument(engine, document, { spatialModelPreparer: renderer });
```

`createRenderer`의 선택 `spatial`은 context 결정 전에 지원 요구사항을 검사한다. malformed spec은 오류이며,
지원 공간 요구사항은 WebGPU로 연결하며 adapter/GPU 준비 실패나 기존 미지원 renderer 옵션은 WebGL2 fallback으로 연결된다.
`createFerrumRuntime({ dataScene })`도 초기 문서의 공간 요구사항을 자동 전달한다.
생성 도중에는 옵션과 GPU pipeline 오류를 canvas 연결 전에 확인한다. 연결 후 configure/resize 실패는
같은 canvas에서 다른 API로 바꿀 수 없으므로 오류를 전파한다. 이 경우 새 canvas로 재생성해야 한다.
게임 진행 중 요구사항 변경에 따라 renderer를 자동 교체하지 않는다.

WebGPU 모델은 **먼저 `await renderer.preloadSpatialModels(assets)`** 해야 한다. 반환값은 새로 업로드한 바이트 수다.
업로드·밉맵 생성과 GPU validation/OOM 결과를 기다린 뒤에만 검증 완료 cache에 등록한다.
동기 `prepareSpatialModels`는 준비된 자원만 commit/dispose lease로 제공하고 uploadBytes는 0이다.
준비되지 않은 모델은 장면 활성화 전 또는 draw 전 거절한다. 실패한 preload는 기존 장면 자원을 유지한다.
preload 중 기존 장면을 계속 그려도 재사용 자원은 완료까지 보호한다.
현재 warm set은 최대 16 CPU 자원·128 MiB이며 staging을 포함한 GPU geometry/mip 추정량은 256 MiB로 제한한다.
preload 목록의 모든 LOD 자원은 GPU에 유지한다. 목록을 교체하거나 `preloadSpatialModels([])`로 비워서
현재 장면에서도 사용하지 않는 warm 자원을 해제한다. renderer destroy는 전체 자원을 해제한다.
terrain/billboard GPU buffer는 각각 64 MiB, depth/HDR target은 device texture limit과 8,388,608 pixel 상한을 검사한다.
HDR 저장량은 내부 해상도당 색8+깊이4 byte로 추정한다. warm frame은 같은 target을 재사용하고 disable/destroy 때 해제한다.
동기 target 생성 실패는 이전 target을 유지한다. 비동기 GPU allocation/validation 실패는 해당 target을 폐기하고
다음 렌더 호출에 오류를 전달한다. 그림자 target과 그 view를 참조하는 bind group도 같은 실패 계약을 따른다.
이는 cold 모델 활성화의 rollback 계약과 구분하며 HDR/그림자 resize의 원자적 복구를 보장하지 않는다.
그림자 저장량 추정은 point 한 개당 해상도²×6면×4 byte와 sun 해상도²×4 byte이며 최대 해상도는 각각1024다.

`pnpm smoke:spatial-webgpu`는 packed public API의 실제 WebGPU와 WebGL2 픽셀을 비교한다.
미지원 adapter나 GPU 오류를 skip하지 않는다. Linux CI에는 `pnpm smoke:spatial-webgpu-offscreen`을 연결해
실제 WebGPU의 별도 GPU target에서 같은 전체 픽셀 조건과 context 전 fallback을 검증한다.
CI target adapter는 canvas presentation 성공으로 해석하지 않는다. 브라우저별 검증 범위와
Linux Chromium readback 제약은 [Smoke Check](../development/quality/smoke-check.md)를 따른다.
WebGPU도 GPU 시간·자원 통계와 명시적 장치 손실 복구를 제공한다. 시간 측정은
`gpuTiming` opt-in과 adapter의 `timestamp-query` 지원이 필요하다.
[Core 통계](public-api/core.md)와 [WebGPU 복구 계약](public-api/labs.md)을 따른다.
fade 등 기존 fullscreen 후처리는 사용할 수 있으며 scene FBO에 depth attachment를 설치한다.
기존 `LightingScene2D`는 높이/표면을 계산하지 않으므로 spatial과 함께 활성화하면 거절한다.
공간 효과는 아래 `environment`를 사용한다. 공간 물리 진단의 범위는 아래 계약을 따른다.

## 높이 기반 조명·그림자와 분위기

`DataSceneSpatialSpec.environment?: SpatialEnvironmentSpec`는 기본 생략이다.
`resolveSpatialEnvironmentSpec`과 관련 `Spatial*Spec`/`SpatialRgb`/`SpatialEnvironmentBufferView` 타입은
root·`/core`·`/authoring`에서 제공한다. 잘못된 필드·범위는 authoring activation 전에 거절한다.

```ts
import type { SpatialEnvironmentSpec } from "@ferrum2d/ferrum-web/core";
const environment: SpatialEnvironmentSpec = {
  lighting: {
    ambient: [0.1, 0.1, 0.14],
    lights: [{ position: { x: 0, y: 40, elevation: 96 }, radius: 240,
      color: [1, 0.8, 0.6], intensity: 2 }],
    shadows: { lightIndex: 0, resolution: 256, bias: 0.1 },
  },
  depthOfField: { focusDistance: 400, focusRange: 24, aperture: 8, maxBlurRadius: 8 },
  colorGrading: { exposure: 0, toneMapping: "aces", contrast: 1, saturation: 1, tint: [1, 1, 1] },
  fog: { color: [0.04, 0.05, 0.08], start: 500, end: 1200 },
};
// authored: document.spatial.environment = environment
engine.setDataSceneSpatialEnvironment(environment);
engine.setDataSceneSpatialEnvironment(null); // 다음 frame부터 공간 효과 해제
```

런타임 setter는 낮은 빈도의 presentation 설정 변경이며 물리 pose·진행 중 경로·terrain source revision을
바꾸지 않는다. native preflight 실패는 false, 잘못된 JSON은 diagnostic이다. 공간 camera가 필요하며
구 Wasm에서는 false다. `{}`는 켜진 효과가 없는 설정이다. 명시적인 해제는 null을 사용한다.

| 설정 | 계약과 기본값 |
| --- | --- |
| `lighting.ambient` | linear RGB 0..4, 기본 `[0.15,0.15,0.15]` |
| `lighting.enabled` | 선택 boolean, 생략/true는 조명 활성화. false는 작성된 광원·그림자 설정을 보존하고 조명/그림자 렌더만 끔 |
| `lighting.lights` | 필수 배열, 최대 16개 작성 광원. 프레임당 최대 4개를 선택하며 빈 배열은 ambient만 사용 |
| `lights[].position` | world `x/y/elevation`, 각 ±1,000,000의 유한 f32 |
| `lights[].radius` | 필수 0.1..1,000,000 world 단위, 범위 밖 기여 0 |
| `lights[].color/intensity` | linear RGB 0..1 기본 white, 강도 0..64 기본 1 |
| `lighting.shadows` | 선택 단일 광원 depth cube. `lightIndex`는 배열의 유효 index |
| `shadows.resolution/bias` | 각 면 128/256/512/1024, 기본 256. bias는 world 단위 0..10, 기본 0.05 |
| `depthOfField.focusDistance` | 필수 양수 0.001..1,000,000. 카메라 전방 축의 실제 view distance |
| `focusRange/aperture/maxBlurRadius` | 선명 영역의 반폭 world 단위 기본 10(0..1M), 조리개 계수 기본 8(0..32), blur 기본 8 CSS px(0..12) |
| `colorGrading.exposure` | EV -10..10, 기본 0. HDR에서 `2^EV` 적용 |
| `toneMapping` | `none`(기본)/`reinhard`/`aces`, HDR 공간 target에서 출력 범위를 조절 |
| `contrast/saturation/tint` | 각 0..2 기본 1, 0..2 기본 1, RGB 0..4 기본 white |
| `fog.color/start/end` | 필수 linear RGB 0..1, view distance 0..1M, end > start. 거리 사이 선형 혼합 |

조명은 실제 triangle 표면 방향과 광원 위치/높이·거리 감쇠를 사용한다. terrain의 top/side/bottom과
authoring에 연결한 cutout billboard가 그림자를 만들고 받는다. 동일 native atlas UV·flip·alpha cutoff와
물리 elevation을 사용하며 화면 밖 caster도 광원 기준으로 판정한다. 기본 그림자는 nearest depth의 hard shadow다.
점광원 hard/PCF는 각 cube texel 중심의 광선과 기하 수신 평면의 교점까지 거리를 비교한다.
표시/노멀맵 법선 대신 triangle의 기하 법선을 사용하며, `normalBias`로 이동한 조회 위치를 평면 기준으로 삼는다.
큐브 면 선택은 X→Y→Z 우선순위로 동률을 해소하고 texel을 먼저 정한다. GL은 해당 중심 광선으로 nearest lookup,
WebGPU는 같은 texel의 행만 뒤집어 array face에서 읽으므로 경계에서 서로 다른 면을 암묵적으로 고르지 않는다.
[Khronos cube map 규칙](https://registry.khronos.org/OpenGL/specs/gl/glspec46.core.pdf)의 좌표 변환을 사용한다.

점광원 caster의 radial depth도 화면의 texel 좌표와 reciprocal clip-W로 복원한다.
90° cube 투영에서 `uv = fragCoord.xy × 2/resolution - 1`이면 world 거리는
`length([uv.x, uv.y, 1]) / fragCoord.w`다. 광원 반경으로 나눠 기존 radial depth 형식에 저장한다.
`fragCoord.w`는 [GLSL](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf)과
[WGSL fragment position](https://www.w3.org/TR/WGSL/)의 reciprocal-W 입력이다.
점광원 eye plane에 정렬된 원본 정점의 world-position varying에 의존하지 않으며,
정점의 clip-W나 light pose를 임의로 이동하지 않는다. alpha cutoff와 태양 projected depth 경로는 유지한다.
WebGPU는 기존 camera record의 여유 field로 inverse resolution을 전달하고 업로드 크기·Rust ABI는 바꾸지 않는다.

유효 교점은 광원 앞·반경 안에 있어야 하며, 광선과 기하 법선의 내적 절댓값이 `1e-6`보다 커야 한다.
조회 위치 `q`, 광원 `L`, 단위 기하 법선 `n`, texel 중심 단위 광선 `r`이면
`t = dot(n, q-L) / dot(n,r)`다. 이때 world 비교 허용량은 다음과 같다.

```text
authored bias
+ sqrt(2) × t / (8 × resolution) × sqrt(max(1 - dot(n,r)², 0)) / abs(dot(n,r))
+ radius / 2²⁴
+ max(t, distance(q,L)) × 1e-6
```

두 번째 항은 래스터 X/Y 각각 texel의 1/16 크기에 해당하는 정밀도 여유를 두 축의 길이로 합친 값이다.
거의 평행한 면에서는 이 작은 좌표 오차도 큰 깊이 오차가 되므로 교점 거리와 입사각을 함께 사용한다.
[OpenGL ES의 최소 subpixel 정밀도](https://registry.khronos.org/OpenGL/specs/es/3.1/es_spec_3.1.pdf)와
GL depth24의 한 단계 오차를 고려한 보수적 보정이며 실물 GPU 전체의 시각적 무오차를 보장하지는 않는다.
PCF 폭 때문에 일반 수신면의 bias를 3배로 늘리지 않는다. 교점을 구할 수 없거나 광원 뒤/반경 밖이면
기존의 제한된 slope 보정과 중심 수신 거리를 사용한다. 작성한 bias/normalBias와 렌더·저장 ABI는 유지한다.
이전 버전보다 낮은 물체의 접촉 그림자가 가깝고 진하게 나타날 수 있다. 매우 얇은 물체·큰 반경·낮은 해상도에서
발생하는 표본화 한계는 남으므로, 필요한 경우 해상도·광원 범위와 authored bias를 함께 조절한다.
태양의 수신 평면 보정은 아래 [태양 방향광과 PCF](#태양-방향광과-pcf)를 따른다.
billboard는 하나의 camera-facing 평면이므로 입체 캐릭터 메시나 normal map을 대신하지 않는다.
bitmap world label은 caster에 포함하지 않는다. 선택형 두 점광원 그림자는 [다중 점광원 계약](#선택형-다중-점광원-그림자)을 따른다. 태양광 가변 반그림자는 [선택형 PCSS](#선택형-태양광-pcss)를 따른다.

효과가 켜지면 `EXT_color_buffer_float`가 필요한 RGBA16F color + depth24 target을 사용한다.
미지원 환경은 명시적 오류를 내며 효과를 조용히 생략하지 않는다. linear 공간에서 조명→안개→DOF→
노출/톤 매핑/색 보정을 적용한다. legacy는 공간 pass 안에서 decode/encode하고 `linear-srgb`는 기존
최종 renderer encode를 유지한다. HDR spatial composite는 현재 scene FBO에 출력한 뒤 flat sprite/text/HUD를
그린다. 따라서 이 효과들은 HUD에 적용하지 않는다. 별도 설정한 기존 전체 화면 bloom/CRT/fade 등은
그 뒤 실행되므로 기존 정책대로 HUD에도 적용될 수 있다. 공간 debug 선은 조명·안개를 생략하지만
DOF·색 보정에는 포함된다.

DOF는 실제 depth texture에서 직교/원근 view distance를 복원하며 중심+최대 12개 이웃을 읽는다.
초점 범위 안은 그대로 출력하고 깊이 불연속/빈 배경 샘플은 제외한다. opaque/cutout의 첫 표면을 처리하는
화면 공간 효과다. `quality: "high"`는 아래 전경 coverage 확장을 추가한다. 반투명 다중 depth·숨은 배경 복원은 제공하지 않는다.
수동 focusDistance와 opt-in native actor 초점 추적을 선택한다.

### 그림자 캐시·광원 기준 컬링

그림자 활성 시 authored billboard 최대 1,024개, terrain texture run과 caster texture group 합은
면당 최대 64개다. 점광원 6면 최대 384 draw, 방향광 1면 최대 64 draw이며 둘을 함께 켜면 최대 448 draw다.
비연속 컬링 범위 때문에 batch가 늘면 해당 면은 cast 허용 geometry 전체 범위로 되돌려 상한을 지킨다.
화면 밖 caster를 main camera visibility로 제거하지 않는다. Rust는 각 광원 면의 frustum에 대한
보수적 범위와 caster revision을 만들고 TS는 GPU 그림자 결과를 재사용한다.

지형·caster·광원·camera-facing 방향·atlas frame/flip/alpha와 texture 내용이 같으면 그림자 draw와
caster upload가 0이다. texture 등록/교체/제거와 pixel-mask patch는 cache를 무효화한다.
RenderTexture 또는 revision을 제공하지 않는 외부 texture source는 재계산한다. 캐시는 GPU 결과만
보관하며 JS가 entity pose를 소유하지 않는다. CPU의 native geometry 생성·packet 검증까지 생략하는 기능은 아니다.
구 packet에 제출 extension이 없으면 전체 재계산 경로를 유지한다.
지형 stream identity는 backing buffer·byteOffset·length·revision을 함께 사용한다. 같은 backing memory에서
다른 구간의 typed-array view를 제출하면 GPU geometry와 그림자 cache를 모두 갱신한다.

HDR target은 최대 8,388,608 pixel·각 축 8,192이며, 추정 attachment 저장량은
`width×height×12 + pointResolution²×6×4 + sunResolution²×4` bytes다. normal atlas는 별도로 집계한다.
켜지지 않은 shadow 항의 resolution은 0이다. caster bulk 최대 크기는 `1,024×6×44` bytes이고
정적 지형 buffer는 재사용한다. warm frame GPU object 추가 생성 없이 resize/disable/destroy 시 회수한다.

### 고정 해상도와 픽셀 안정성

```ts
engine.setDataSceneSpatialEnvironment({
  pixelArt: { width: 320, height: 180, snapCamera: true },
});
```

`pixelArt.width/height`는 정수 1..2,048, 곱은 최대 1,048,576이다. 고정 내부 scene target을
nearest로 확대하고 CSS 크기의 정수 배율로 가운데 배치한다. 창이 더 작으면 비율을 유지하며
축소하고 여백은 기존 scene 배경을 유지한다. DPR 2에서도 같은 CSS 배율을 사용한다.
픽셀 모드도 공간 환경의 HDR capability 계약을 따른다. 물리 pose와 원본 camera는 반올림하지 않는다.

`snapCamera`는 기본 false이며 직교 camera의 표시 eye/target을 내부 pixel 격자에 맞춘다.
원근 camera에는 스냅을 적용하지 않으며 원근에서 모든 world pixel 크기가 일정해진다고 보장하지 않는다.
표시 camera·정규화 viewport를 native frame으로 전달해 지형 컬링·picking·project·label을 맞춘다.
여백을 클릭하면 hit가 없다. HUD는 기존 최종 해상도로 그리며 DOF 반경은 계속 CSS px 단위다.

### normal atlas와 개체별 그림자

```ts
await renderer.loadTexture(12, "/hero-color.png");
await renderer.loadTexture(13, "/hero-normal.png", { colorSpace: "none" });
document.spatial.billboards.hero = {
  normalTextureId: 13, castShadow: true, receiveShadow: true,
};
document.spatial.terrain[0].receiveShadow = false;
```

`SpatialBillboardSpec.normalTexture`는 선택 project texture 이름이다. `normalTextureId`는 기존 numeric ID 방식이며
두 필드는 동시에 지정할 수 없다. 이름은 앞뒤 공백이 없는 1..256자 문자열이고 null은 거절한다.
저장 문서에는 이름을 유지하고 apply 전에 현재 registry의 numeric ID로 해석한다. 이름 누락·잘못된 ID는
씬 activation 전에 거절한다. `applyDataSceneAuthoringDocument(..., { textureId })`의 resolver도 같은 경로에 사용한다.
직접 `engine.configureDataSceneSpatial` 호출은 engine의 AssetHost registry를 사용한다.
color/normal은 같은 크기의 atlas이며
UV·frame·pivot·rotation·flip을 공유한다. 별도 normal frame metadata를 만들지 않는다.
normal은 sprite-local X 오른쪽/Y 위쪽/Z 바깥쪽이며 RGB 0..1을 -1..1로 복원한다. shader는 UV·world
미분으로 basis를 만들어 flip 방향을 반영한다. 누락하면 기존 평면 normal을 사용한다.
알려진 크기의 color atlas와 `colorSpace: "none"` 또는 `"linear"` normal atlas를 미리 로드해야 한다.
크기 불일치·sRGB normal·metadata를 알 수 없는 외부 texture는 GPU 제출 전에 거절한다.
모든 alpha coverage·깊이·그림자는 color atlas를 기준으로 한다. normal 제작은 게임 에셋 작업이다.

terrain/billboard의 `castShadow`/`receiveShadow`는 선택 boolean이며 기본 true다. false는 각각
caster 제출 또는 직접 그림자 수신만 끈다. 조명 자체와 물리 충돌은 유지한다. normal/material이 다른
연속 geometry는 draw batch가 나뉠 수 있다. normal atlas는 공간 조명 경로에 적용하며 flat sprite
material이나 기존 15-float render command에 추가 ID를 포장하지 않는다.

#### 선택형 노멀맵 생성 CLI

저장소 개발 환경에서 [Sprite Fusion](https://github.com/Hugo-Dz/spritefusion-sprite-normals)을 선택형 asset 도구로 사용할 수 있다.
`scripts/tools/sprite-normals-tool.json`의 upstream commit과 Cargo.lock을 고정하여 설치하고,
`artifacts/tools/sprite-normals/`에 source·MIT LICENSE·binary·설치 provenance를 보관한다.
Rust/Cargo 1.85 이상과 Git이 필요하며 첫 설치는 네트워크를 사용한다. 엔진/npm runtime dependency나 기본 build에는 포함하지 않는다.

```bash
pnpm normals:install
pnpm normals:generate -- --config docs/engine/samples/sprite-normal-job.json
```

[예제 config](samples/sprite-normal-job.json)는 기존 Shooter player PNG에서 생성하고
`artifacts/sprite-normal-jobs/player/`에 결과를 둔다. 입력·outputDir은 **config 파일 기준** 상대 경로다.
새 작업은 config를 복사해 inputs·outputDir을 바꾼다. 성공한 outputDir은 재사용하지 않는다.

```json
{
  "format": "ferrum2d.sprite-normals.config",
  "version": 1,
  "inputs": ["hero.png", "crate.png"],
  "outputDir": "generated/normals-v1",
  "settings": { "normalStrength": 1.5, "detailStrength": 6, "detailScale": 0.6, "shapeStrength": 1.15 }
}
```

settings는 선택 사항이다. 위 기본값과 `shapeRadius: 4`, `shapeSoftness: 1.15`, `alphaThreshold: 0.03`을 사용한다.
normalStrength/detailStrength/shapeStrength/shapeSoftness는 0–8, detailScale은 0.6–8,
shapeRadius는 0.5–512, alphaThreshold는 0–0.99 범위다. 미지원 필드·null·범위 밖 값은 거절한다.
균일 PNG sheet에는 settings의 `frameSize: { "width": 32, "height": 32 }`를 사용한다.
셀은 이미지 크기를 나누어야 하며 최대 256개다. 외부 irregular/trimmed/rotated atlas 역변환은 지원하지 않는다.

최대 64개 PNG/GIF/APNG 입력을 처리한다. 입력당 64 MiB, upstream decoded/padded pixel 4,194,304,
animated/frame sidecar 256 frame 상한을 적용한다. PNG·uniform sheet와 GIF/APNG의 합성·프레임 복원,
시간 변환·native 재생/조명 연결을 검증했다. 입력 basename stem의 중복은 거절한다.

입력 스냅샷에서 생성하고 원본 변경·native 실패·잘못된 출력을 확정 전에 거절한다.
기존 결과·보고서·symlink를 덮어쓰지 않으며 `--force`는 제공하지 않는다.
다른 writer와 충돌하면 자기 작업이 새로 만든 파일만 정리한다. 완료 보고서를 마지막에 배치하므로
보고서가 없는 출력은 완료 결과로 소비하지 않는다.

- `<stem>_n.png`: OpenGL normal PNG. `colorSpace: "none"`으로 로드한다.
- animated/sheet의 `<stem>_n.color.png`, `<stem>_n.frames.json`: 같은 배치의 color atlas와 upstream frame/timing 정보.
- `normal-generation.report.json`: `ferrum2d.sprite-normals.report` v1. generator commit/binary SHA-256,
  config hash, settings, input/output SHA-256·bytes·PNG 크기와 sidecar 경로를 기록한다.
- stdout은 성공 JSON이다. 실패 stderr는 `ferrum2d.sprite-normals.error` v1과 code를 제공한다.
  도구 누락/불일치는 `FERRUM_NORMAL_TOOL_MISSING`/`FERRUM_NORMAL_TOOL_MISMATCH`,
  출력 충돌은 `FERRUM_NORMAL_OUTPUT_EXISTS`, 원본 변경은 `FERRUM_NORMAL_SOURCE_CHANGED`다.

cache의 commit·platform·binary hash가 다르면 실행하지 않는다. 손상된 해당 관리 cache를 확인·정리하고 다시 설치한다.
생성 파일의 배치·로딩은 host가 담당한다. stable project 이름 연결은 아래 binding API를 사용한다.

#### GIF/APNG와 균일 sheet의 Ferrum 애니메이션 변환

기존 v1 config에 선택형 `animation`을 추가하면 raw 결과를 유지하면서 패킹된 color/normal과
기존 `visual.animationSet`에 넣을 데이터를 함께 만든다. `animation`이 없으면 기존 출력 계약을 유지한다.

```json
{
  "format": "ferrum2d.sprite-normals.config",
  "version": 1,
  "inputs": ["hero.gif", "effect.apng"],
  "outputDir": "generated/animations-v1",
  "animation": { "loop": true, "clipId": 0, "padding": 1, "maxSize": 2048, "powerOfTwo": true }
}
```

- `loop`는 **필수 boolean**이다. upstream이 원본 반복 횟수를 내보내지 않으므로 true(무한 반복)/false(한 번 재생)를
  호출자가 정한다. 유한 N회 반복 횟수는 자동 복원하지 않는다.
- 나머지는 선택형이다. `clipId`는 0..65535(기본 0), `padding`은 0..8(기본 1), `maxSize`는 한 변의 상한
  1..4096(기본 2048), `powerOfTwo`는 boolean(기본 true)이다. null·미지원 필드는 거절한다.
- GIF/APNG 또는 `settings.frameSize`를 지정한 PNG만 변환한다. 단일 정적 PNG를 함께 지정하면 전체 작업을 거절한다.
  [실행 가능한 PNG sheet 예제](samples/sprite-normal-animation-job.json)도 같은 변환 경로를 사용한다.
  예제는 기존 32×32 player PNG를 16×16 셀 4개로 나누어 변환 경로를 확인한다.
- 각 프레임은 합성 완료된 원본 canvas 크기를 유지한다. 컬러·노멀은 하나의 비회전 layout을 공유하고,
  같은 edge pixel을 padding에 복제한다. UV는 padding 안쪽이며 원본 frame 크기·사용자 pivot을 바꾸지 않는다.
  decode·padding 면적·최종 아틀라스 각각 4,194,304 pixel 상한을 적용한다. 남는 source 셀은 투명해야 한다.
- APNG 반투명 Over 합성은 고정 upstream 디코더의 정수화로 예상 RGBA 대비 1바이트 차이가 날 수 있다.
  디코딩된 프레임에서 normal 생성·재패킹까지는 해당 픽셀과 알파를 그대로 보존한다.

추가 출력은 `<stem>_n.ferrum.color.png`, `<stem>_n.ferrum.normal.png`, `<stem>_n.ferrum.json`이다.
descriptor는 `ferrum2d.sprite-normal.animation` v1이며 다음을 기록한다.

- `textures`: descriptor 기준 상대 경로와 color=`srgb`, normal=`none` 로딩 계약.
- `atlas`: 기존 `ferrum-texture-atlas-pack` v1 형식의 frame UV·크기·배치. texture 이름은 `color`다.
- `animationSet`: 기존 `resolveDataSceneSpriteAnimationSet`/`visual.animationSet`에서 받는 clip 데이터.
- `timing`: `sourceDelaysMs`(유리수 밀리초 쌍), `tickMs`, `repeats`, `sourceFrameIndices`,
  `requestedFps`/`nativeFps`, `sourceCycleMs`/`nativeCycleMs`/`nativeCycleErrorMs`와 `sourceLoopCount: "not-exported"`.
- `packing`: padding·비회전/비trim 정책. `source`: raw color/normal SHA-256과 canonical JSON metadata SHA-256.
  실제 raw metadata 파일 hash는 완료 report의 `outputs`에 별도로 기록한다.

원본 지연 시간의 유리수 최대공약수를 tick으로 삼아 UV frame을 반복한다. 예를 들어 50/90/120/60ms는
10ms tick의 5/9/12/6 frame으로 변환된다. 이 변환기의 **1..32 frame, 고정 FPS 0.001..1000** 한도 안에서만
변환하며, 0 지연·32개 초과·범위 밖 FPS는 `FERRUM_NORMAL_TIMING_UNSUPPORTED`로 거절한다.
타이밍을 임의로 반올림하거나 프레임을 버리지 않는다. native FPS는 f32로 저장하므로 descriptor에 cycle 오차를 남긴다.
이 수치는 FPS 표현 오차이며 프레임 루프 delta 누적·화면 표시 시점의 오차까지 보장하지 않는다.
메타데이터·레이아웃·알파·패킹 한도 불일치는 `FERRUM_NORMAL_ATLAS_INVALID`다.
변환 실패·새 출력 이름 충돌도 전체 생성 transaction의 정리·원본 보호 규칙을 따른다.

게임은 두 PNG에 직접 numeric texture ID를 할당해 로드하고 descriptor의 `animationSet`을 visual에 넣는다.
다음은 이미 로드한 color=101, normal=102를 연결하는 필드 예다. normal은 반드시 `{ colorSpace: "none" }`으로 로드한다.

```ts
const visual = {
  kind: "sprite", texture: 101, width: 32, height: 32,
  animationSet: generated.animationSet,
};
// spatial.billboards.<instanceId>:
const billboard = { normalTextureId: 102 };
```

descriptor 자체를 scene 문서로 적용하지 않는다. stable reference·patch/handoff는 다음 binding API로 연결한다.

#### 생성 에셋 binding과 패치·handoff

`@ferrum2d/ferrum-web/authoring`의 `createSpriteNormalAssetBinding`은 완료된 CLI/Worker report와 project asset 이름에서
`ferrum2d.sprite-normal.binding` v1 JSON을 만든다. 정적 PNG는 report만, 애니메이션/PNG grid는 Ferrum descriptor와
**descriptor 파일 bytes의 실제 SHA-256**도 전달한다. report의 `resultIndex`는 기본 0이다.
animated raw sidecar만 있는 결과는 거절하므로 먼저 `animation.loop`를 지정해 변환한다.

```ts
import {
  createSpriteNormalAssetBinding, diagnoseSpriteNormalAssetBinding,
  createSceneSpriteNormalPatch, mergeScenePlacementPatch,
  createScenePlacementAgentHandoff,
} from "@ferrum2d/ferrum-web/authoring";

const binding = createSpriteNormalAssetBinding({
  report, descriptor, descriptorSha256, // host가 읽은 JSON과 descriptor bytes의 SHA-256
  resultIndex: 0, colorAsset: "hero.color", normalAsset: "hero.normal",
});
const diagnostics = diagnoseSpriteNormalAssetBinding(binding, hostMeasuredTextures);
// hostMeasuredTextures: 실제 decoded/uploaded bytes에서 측정한 id, width, height,
// colorSpace, sha256, 선택형 frames. report 값을 그대로 복사해 검증을 대신하지 않는다.
if (diagnostics.length) throw new Error(diagnostics[0].message);

await engine.loadAssets({
  textures: { "hero.color": colorUrl, "hero.normal": normalUrl },
  textureOptions: { "hero.normal": { colorSpace: "none" } },
});
const { patch, evidence } = createSceneSpriteNormalPatch(sourceDocument, binding, {
  instanceId: "hero", assets: hostMeasuredTextures,
});
const merged = mergeScenePlacementPatch(sourceDocument, patch).document;
const handoff = createScenePlacementAgentHandoff({
  document: sourceDocument, state: viewer.state(), patch,
  normalBindings: [evidence], normalAssetDiagnostics: diagnostics,
});
```

binding을 별도 project JSON/asset catalog에 보관하고 `resolveSpriteNormalAssetBinding`으로 재검증한다.
binding의 `textures.color/normal`은 stable 이름·report path·SHA-256·색 공간을, `width/height/frames`와 선택형
`animationSet`은 두 이미지가 공유할 layout을 기록한다. `generation`은 generator repository/revision/binary hash,
config hash·settings·선택형 animation packing 설정, input path/hash·선택형 descriptor hash를 보존한다.
path는 provenance locator이며 URL로 자동 해석하거나 읽지 않는다. report digest는 출처의 주장이고,
실제 파일 hash·decode 크기·업로드 색 공간은 host가 측정해 검증해야 한다. 서명·신뢰 검증 기능은 아니다.

진단 code는 `missingTexture`, `duplicateTexture`, `colorSpaceMismatch`, `dimensionsMismatch`,
`contentHashMismatch`, `frameLayoutMismatch`다. normal은 none/linear, color는 srgb여야 한다.
선택형 asset frames를 제공하면 순서까지 shared layout과 같아야 한다. binding 내부 UV는 pixel 경계·native 유효 범위를
만족하고 animation clip의 UV는 shared frame 중 하나여야 한다. 원본 bytes가 바뀌면 이전 binding을 재사용하지 않고
명시적으로 재생성·재검증한다. binding API는 파일/GPU를 수정하지 않으므로 실패한 후보는 기존 결과를 보존한다.

HD-2D patch는 기존 `updateComponents`와 spatial v4의 `setBillboardNormalTexture`를 함께 반환한다.
일반 2D는 component-only v2 patch의 `visual.normalTexture`를 사용하며 공간 billboard를 추가하지 않는다.
초기 fragment에서 적용된 기존 sprite와 직접 편집 가능한 component 대상이 필요하다.
[일반 2D 재질·조명 계약](data-scene-authoring.md#일반-2d-노멀-재질과-조명)을 따른다.
포함 fragment의 모호한 대상·primitive·template는 거절한다. 기존 collider/body·pose·pivot·visual 크기·behavior는 유지하며
texture/frame/animation을 생성 결과로 교체한다. 기존 legacy animation과 asset 별칭은 정리한다.
normal 참조 교체는 기존 numeric ID를 제거한다. 이 operation의 `normalTexture: null`은 두 참조를 모두 해제한다.
`viewer.updateSpatial`에서도 v4 참조 변경의 Undo/Redo·draft export를 지원한다.
source document·binding을 변경하지 않으며 파일 저장은 기존 host save adapter가 담당한다.

handoff의 선택형 `normalBindings`에는 instanceId와 검증한 binding이 들어간다.
handoff 생성 시 patch를 적용한 문서의 색/노멀 이름·clip·초기 frame과 일치하는지 확인하고 복사한다.
오래된 근거는 거절하며 `normalAssetDiagnostics`로 실패 후보의 진단을 별도 전달할 수 있다.
공식 Assets UI는 아래 생성·비교 화면 절을 따른다. 선택형 브라우저 생성 API는 다음 절을 따른다.

#### 선택형 브라우저 노멀맵 Worker

`createSpriteNormalWorkerClient`는 PNG·GIF·APNG를 별도 module Worker의 생성기 Wasm으로 처리한다.
기본 엔진 build와 npm 배포에는 생성기 binary를 포함하지 않는다. Rust toolchain·`wasm32-unknown-unknown` target과
`wasm-pack`을 준비한 개발 환경에서 선택형 bundle을 만든다.

```bash
pnpm normals:wasm:build
```

고정 upstream을 별도 staging에 checkout하고, Wasm에 빠진 CLI 설정 3개만
`scripts/tools/sprite-normals-wasm.patch`로 연결한다. 기존 CLI 설치 cache는 수정하지 않는다.
bundle은 `artifacts/tools/sprite-normals/<revision>/wasm-web/`에 생성하며 `manifest.json`,
`spritefusion_sprite_normals.js`, `spritefusion_sprite_normals_bg.wasm`, `LICENSE`를 host의 asset 경로에 함께 제공한다.
MIT 고지를 유지하고 stdout의 `manifestSha256`을 host 설정에 고정한다. 기존 cache의 hash가 다르거나 파일이 없으면
자동 복구하지 않고 오류를 반환하므로 변경 원인을 확인한 뒤 해당 관리 cache를 제거하고 다시 빌드한다.

```ts
import {
  createSpriteNormalWorkerClient, createSpriteNormalAssetBinding,
  SpriteNormalWorkerError,
} from "@ferrum2d/ferrum-web/authoring";

const client = createSpriteNormalWorkerClient({
  generator: {
    manifestUrl: "/assets/normal-generator/manifest.json",
    manifestSha256: generatorManifestSha256, // 빌드 stdout에서 고정한 실제 hash
  },
  cacheBytes: 8 * 1024 * 1024, // 0이면 결과 cache 비활성화
});
const controller = new AbortController();
try {
  const generated = await client.generate({
    name: "hero-sheet.png", bytes: sourceBytes,
    settings: { frameSize: { width: 32, height: 32 }, normalStrength: 1.5 },
    animation: { loop: true, clipId: 0 },
  }, { signal: controller.signal, timeoutMs: 30_000 });
  const binding = createSpriteNormalAssetBinding({
    report: generated.report, descriptor: generated.descriptor,
    descriptorSha256: generated.descriptorSha256,
    colorAsset: "hero.color", normalAsset: "hero.normal",
  });
  // generated.colorPng/normalPng는 caller 소유 ArrayBuffer다.
  // host가 실제 bytes의 hash·decode 크기·색 공간을 측정한 뒤 binding 진단과 patch 흐름을 수행한다.
} catch (error) {
  if (error instanceof SpriteNormalWorkerError) console.error(error.code, error.message);
  else throw error;
} finally {
  client.destroy(); // 실제 화면에서는 document/tool 수명이 끝날 때 해제한다.
}
```

client 생성은 Worker나 generator를 로드하지 않는다. 첫 요청에서 manifest SHA-256과 고정 provenance를 확인하고
JS·Wasm·LICENSE의 bytes/hash를 검증한 뒤 lazy init한다. host는 HTTP(S), WebCrypto와 module Worker를 제공해야 한다.
검증한 JS bytes를 Blob module로 import하므로 CSP에서 해당 `script-src blob:`과 Worker/Wasm 실행을 허용해야 한다.
환경이 지원하지 않으면 오류를 반환하며 main thread의 동기 생성으로 우회하지 않는다.
기본 Worker URL을 bundler가 처리하지 못하는 host는 `workerFactory`로 동일 entry를 빌드한 module Worker를 제공한다.
반환된 Worker는 client가 소유하고 종료한다. Worker 내부 entry를 package public subpath로 직접 import하지 않는다.

입력은 `name` basename·`bytes: Uint8Array`와 선택형 settings/animation이다. 원본 bytes를 복사한 뒤 복사본만 transfer한다.
7개 생성 설정과 `frameSize`의 범위·기본값은 위 CLI와 같다. 브라우저 v1은 upstream의 **원본 frame grid**를 유지한다.
추가 packing·padding·회전·trim 설정을 받지 않으며 `animation`은 명시적 `loop`와 선택형 `clipId`만 받는다.
descriptor의 padding은 0이고 color/normal은 같은 grid·UV를 쓴다. 유리수 delay와 변환기의 32 frame/FPS 한도는 CLI와 같다.
정적 PNG color는 원본 bytes이며 애니메이션 color는 생성된 RGBA8 atlas다. normal은 OpenGL 방향·non-color다.

결과에는 owned color/normal PNG, upstream `metadataJson`, CLI 호환 report, 선택형 descriptor/hash와 resource stats가 있다.
descriptor를 저장할 때 `JSON.stringify(descriptor, null, 2) + "\n"`로 직렬화해야 반환된 hash와 일치한다.
report의 `config.path`는 `worker:<name>` locator이며 파일이 아니다. generator provenance는 Wasm·manifest·adapter hash를 기록한다.
반환 자체가 씬/파일/GPU에 적용되지는 않으며 host가 기존 binding 진단·명시적 patch/저장을 수행한다.

| 자원 | 상한 |
| --- | --- |
| 입력 bytes·이름 | 16 MiB, 경로 없는 PNG/GIF/APNG basename 128자 |
| 이미지 | 각 변 4096, 전체 4,194,304 pixel, source frame 256 |
| 변환기 clip 출력 | 반복 UV를 포함해 32 frame, FPS 0.001..1000 |
| 결과·metadata | color/normal 합계 40 MiB, metadata 256 KiB |
| Wasm linear memory | linker에 최대 256 MiB를 인코딩하고 bundle 검사에서도 확인 |
| cache·시간 | LRU 최대 4건/8 MiB, 기본 30초·요청별 최대 120초 |

새 유효 요청은 이전 요청을 `superseded`로 끝낸다. 잘못된 설정이나 이미 abort된 요청은 진행 중 요청을 취소하지 않는다.
`cancel()`/AbortSignal·timeout은 동기 Rust 작업을 실행하는 Worker 전체를 종료한다. 오래된 응답은 Worker identity와
request id로 거절한다. 실패 후 다음 요청은 새 Worker에서 시작하며 기존 씬·원본·이미 적용된 결과는 수정하지 않는다.
정상 반환은 getter의 owned bytes를 복사한 뒤 `finally`에서 Rust result를 free한다. 강제 종료 시에는 Worker realm을 해제한다.
`clearCache()`는 진행 중 요청을 취소하고 compiled generator와 결과 cache를 버린다. `destroy()`는 반복 호출할 수 있고
이후 요청을 거절한다. cache hit 결과도 별도 복사하므로 결과 bytes를 변경하거나 transfer해도 cache를 손상시키지 않는다.

`SpriteNormalWorkerError.code`는 `invalidInput`, `unavailable`, `aborted`, `superseded`, `timeout`, `destroyed`,
`generatorInvalid`, `generationFailed`, `resultInvalid`다. 설정·취소·환경 오류를 구분해 처리한다.
stats의 `wasmMemoryBytes`는 할당된 linear memory 용량이며 JS heap/전체 process 메모리나 누수 부재의 증명은 아니다.
cache bytes는 보관한 PNG/직렬화 payload 기준이다. 메모리 증가가 필요한 입력은 hard cap에서 실패할 수 있다.

#### Assets 생성·비교 화면

공식 Ferrum2D Studio의 Assets에서 `Generate Normal` 또는 sprite의 `Normal` 버튼을 연다.
Settings는 파일/원본 asset·7개 설정·preset·PNG grid와 animation/loop를, Preview는 color/normal·Flat/Normal과
고정/이동 광원 비교를 제공한다. Expand/Restore는 도구 영역만 임시로 넓힌다.
생성·비교는 원래 씬을 수정하지 않으며, Apply는 선택한 unlocked HD-2D sprite billboard에 한 번의 Undo로 적용한다.
2D에서는 생성·비교·export를 제공하고 공간 billboard를 자동 추가하지 않는다.
이 별도 Lambert 조명 preview는 asset 비교용이며 최종 씬의 환경/그림자/톤 매핑을 복제하지 않는다.

실제 생성 bytes에서 hash/decode 크기를 측정해 binding을 진단하고 내용 기반 이름으로 기존 에셋 충돌을 거절한다.
유효한 binding evidence만 handoff에 포함하며 Undo/다른 visual 수정으로 오래된 근거는 내보내지 않는다.
같은 오브젝트에 여러 생성 pair를 적용해도 pair별 근거를 문서 수명 동안 보관한다. Undo/Redo로 이전 pair에
돌아가면 해당 생성 근거를 복원하며, 현재 씬과 일치하는 근거만 handoff에 포함한다.
입력/설정/후보는 문서별로 보관하고 문서 전환·모드 변경은 진행 중 작업을 취소한다.
정상 적용한 pair는 Undo/Redo에 필요한 동안 유지하며 문서 닫기에서 해제한다.
source는 세션 전체 64 MiB, 생성 pair는 8건/64 MiB/8,388,608 pixel 한도다.
다른 문서의 session 참조를 복사한 JSON은 거절하고, project catalog에 설치한 뒤 다시 열도록 안내한다.

`Export Assets`는 PNG bytes/base64·hash, report/metadata/descriptor, binding과 texture manifest를 담은
`ferrum2d.sprite-normal.assets` v1 JSON이다. project 파일 저장과 구분하며 자동 덮어쓰기를 하지 않는다.
`Save Assets`는 app 전용 host adapter가 있을 때만 제공한다. host는 `overwrite:false`, AbortSignal과 파일 충돌 정책을
지켜 파일/이름/색 공간을 project catalog에 함께 등록한다. 반환된 durable URL의 bytes/hash·크기를 다시 검사한 뒤
저장 완료로 인정한다. 미저장 생성 에셋을 참조하는 Scene Save는 막는다.
host의 catalog 반영·재개방과 filesystem transaction은 host 책임이다. 기본 desktop/browser 쓰기 권한을 넓히지 않는다.
준비/adapter/상세 UI 사용법은 저장소의 `apps/studio/README.md`를 따른다.

Settings/Preview 탭은 방향키·Home/End로 전환하며 숨은 패널의 입력은 Tab 순서에서 제외된다.
Cancel은 일반 버튼처럼 Enter/Space로 실행한다. 한도 초과는 기존 씬과 생성 pair를 유지한 채 거절하며,
문서를 닫아 자원을 해제한 뒤 다시 생성할 수 있다.
PNG 측정·해시 확인 중 취소도 반영한다. 재사용한 pair는 원래 소유 문서가 계속 보관하며,
취소된 요청이 기존 pair를 해제하지 않는다. 취소 후에는 다시 생성해 설정 일치를 확인한 뒤 적용한다.

#### Export bundle로 agent 작업 재개

기본 host에서 프로젝트에 반영하려면 `Export Assets` bundle과 `Copy Patch` 또는 handoff를 함께 보관한다.
bundle의 `document`는 세션 문서 키이며 씬 JSON 자체가 아니다. 에셋 bundle만 설치해도 씬이 자동으로 바뀌지는 않는다.
bundle의 PNG는 출력 pair다. GIF/APNG 원본 bytes는 포함하지 않으므로 원래 입력 파일도 별도로 보관한다.

1. `resolveSpriteNormalAssetBinding(bundle.binding)`으로 binding을 읽고 report의 config/input/output provenance를 확인한다.
   각 `files[].base64`를 decode해 SHA-256·실제 PNG 크기를 측정한다. manifest의 이름/색 공간을 사용해
   `diagnoseSpriteNormalAssetBinding(binding, measuredAssets)`가 빈 배열인지 확인한다.
   descriptor가 있으면 `JSON.stringify(descriptor, null, 2) + "\n"` bytes의 SHA-256도 binding과 비교한다.
2. 프로젝트 에셋 디렉터리 안에 PNG를 기존 파일 덮어쓰기 없이 설치한다. manifest의 stable asset 이름을 유지하고
   URL만 프로젝트 경로로 바꾼다. color는 `srgb`, normal은 `none`으로 catalog에 함께 등록한다.
3. 동반 patch/handoff를 원래 씬에 검토·반영한다. 런타임은 `loadAssets({ textures, textureOptions })`를 마친 뒤
   씬을 적용한다. 새 세션에서는 numeric texture ID가 달라져도 문자열 참조로 같은 pair를 찾는다.
4. 새 세션에서 문서를 다시 열어 missing/hash/dimension/UV 진단과 조명을 확인한 뒤 씬을 저장한다.
   source/report/descriptor/binding은 다음 재생성·재import 검증을 위해 프로젝트 근거로 보관한다.

변경된 PNG를 이전 binding의 hash로 간주하지 않는다. 재import 후보의 bytes를 다시 측정하고 불일치하면
기존 pair를 유지한다. 새 생성 결과는 새 binding/patch로 명시적으로 교체한다.

### 태양 방향광과 PCF

```ts
engine.setDataSceneSpatialEnvironment({ lighting: {
  lights: [],
  directional: {
    direction: { x: -1, y: -1, elevation: 2 },
    color: [1, 0.95, 0.85], intensity: 2,
    shadows: { resolution: 512, extent: 256, distance: 512, bias: 0.1 },
  },
  shadowFilter: "pcf3",
} });
```

`SpatialDirectionalLightSpec.direction`은 표면에서 태양을 향하는 nonzero world 벡터다.
compiler가 정규화하며 color/intensity의 범위와 기본값은 point light와 같다. 프레임당 점광원/스포트라이트 최대 4개에
방향광 1개를 추가할 수 있다. shadows 생략 시 방향광 그림자는 꺼진다.
이미 정규화된 f32 방향은 저장·복원 때 다시 정규화하지 않아 numeric buffer를 그대로 보존한다.
`resolution`은 128/256/512/1024(기본 512), `extent`는 직교 맵 반폭 1..10,000(기본 256),
`distance`는 target 중심 앞/뒤 깊이의 반폭 1..10,000(기본 512), `bias`는 world 0..10(기본 0.05)다.
기본적으로 카메라 target 주변 유한 영역을 덮고 light-space texel에 중심을 맞춘다. 영역 밖에서는 직접 조명만
적용하며 무한 거리 그림자나 cascade를 제공하지 않는다.
범위 안쪽의 경계 구간에서는 차폐를 smoothstep으로 줄여 직접 조명으로 이어진다.
구간 폭은 XY shadow texel 4개에 해당하는 world 거리(`8 × extent / resolution`)이며 같은 거리를 깊이 경계에도 적용한다.
영역 밖으로 그림자를 늘리거나 다른 광원·환경광을 감쇠하지 않는다. target이 움직일 때의 texel snapping은 유지한다.

`directional.shadows.center?: { x, y, elevation }`는 그림자 영역의 **고정 월드 기준점**이다.
세 좌표는 모두 필수 finite world 값(각 ±1,000,000)이며 `null`·불완전한 좌표는 거절한다.
생략하면 기존 camera target 추적을 그대로 유지한다. 지정하면 카메라 pan·zoom·orbit가 map의
중심·해상도·extent·distance를 바꾸지 않는다. 태양·caster의 월드 형상이 같으면 카메라만 바꿀 때 depth map을 재사용할 수 있다.
예를 들어 마을 중심에 `center: { x: 0, y: 10, elevation: 0 }`를 작성해 해당 지역의 그림자를 고정한다.
이 설정은 카메라를 움직이거나 광원의 방향을 고정하는 설정과 별개다. `extent`·`distance`는 그대로 유한하며
범위를 자동 확대하거나 모든 화면 밖 물체를 포함하지 않는다. 카메라에 보이지 않는 caster도 light volume 안에 있으면
그림자 제출에 남지만, light volume 밖 geometry·빈 shadow texel·영역 밖 수신점의 그림자를 보장하지 않는다.

고정 기준점은 environment **v5 numeric528**을 사용한다. 0..511은 기존 v4 prefix,
512는 center 존재 flag(0/1), 513..515는 native XYZ(`x`, `elevation`, `-y`), 516..527은 reserved 0이다.
flag가 0이면 center 좌표는 모두 0이어야 하며 flag가 1이면 활성 sun shadow가 있어야 한다.
native capture는 컴파일한 numeric 설정을 보존한다. 활성 sun shadow의 center는 기존 progress의
environment JSON·patch/저장/복원 경로에서 유지한다. 조명을 끈 작성 문서에는 center가 남지만,
native 출력은 기존 조명 설정처럼 비활성 표현을 사용하므로 작성 원본을 별도로 유지한다.
새 JS/Wasm을 함께 사용해야 한다. 과거 Wasm은 길이 528을 거절하며 새 reader는 기존 v1~v4를 계속 수용한다.
기존 vertex/model ABI와 GPU uniform 배치는 유지한다. TS는 v5 center를 GPU 카메라 슬롯으로 복사하지 않으며
Rust가 만든 기존 16-float sun matrix를 양 renderer가 사용한다.

그림자 맵의 기준축은 월드 +elevation에서 태양 방향으로 최소 회전한 고정 프레임으로 계산한다.
고도 약 81.9°에서 reference-up을 교체하지 않으므로 천정과 지평선 통과 때 격자가 갑자기 회전하지 않는다.
정확히 -elevation을 향하는 방향은 회전축이 유일하지 않아 고정된 축을 사용한다. 그 반대 극점까지
모든 접근 방향의 격자 연속성을 보장하지는 않는다. 기존 버전과 사각 맵의 방향이 달라질 수 있어
범위 경계와 그림자 가장자리 픽셀은 달라질 수 있다. 광원의 방향·강도와 저장 형식은 유지한다.
같은 target에서 camera만 회전하면 sun matrix는 유지되지만, camera-facing billboard의
기본 caster 형상은 camera를 따른다. 고정된 형상이 필요하면 표시 billboard의 cast를 끄고
위의 `shadowOnly` 모델 proxy를 attachment로 연결한다.

`lighting.shadowFilter`는 `hard`(기본)/`pcf3`다. PCF는 최대 9회 깊이 비교를 평균하며 point cube의
면 경계를 건너는 방향 sampling도 포함한다. 추가 shadow target이나 pass를 만들지 않지만
수신 pixel의 sample 비용은 증가한다. PCSS처럼 물리적 광원 크기에 따른 가변 반그림자는 아니다.

WebGL2의 sun depth sampler와 point/sun caster의 alpha sampler는 highp를 명시한다.
main/caster가 같은 정밀도로 alpha cutoff를 판정하며 depth24 조회를 기본 lowp sampler에 맡기지 않는다.
[GLSL ES 3.00](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf)의
sampler 기본값과 조회 반환 정밀도 규칙에 따른 선언이다. 낮은 정밀도를 실제 사용하는 기기의 차이는
software adapter의 픽셀 동등성 결과만으로 확인할 수 없다.

태양 hard/PCF는 각 shadow texel 중심에서 수신 평면의 깊이를 계산해 비교한다.
기하 노멀과 직교 sun matrix로 깊이 기울기를 구하므로 노멀맵과 화면 해상도로 그림자 접촉 위치를 흔들지 않는다.
PCF를 켠다는 이유만으로 평면 전체의 자동 bias를 3배로 늘리지 않아 낮은 caster의 그림자가 사라지는 문제를 줄인다.
정규화된 깊이의 UV 기울기를 `g`, map 해상도를 `N`이라 하면 raster 정밀도 여유는
`(|g.x| + |g.y|) / (8N)`이다. 두 번의 1/16-pixel 좌표 오차를 보수적으로 합친 값이며
필터 폭으로 곱하지 않는다. 1°의 낮은 태양에서도 열린 평면의 자기 그림자를 억제한다.
각 tap의 예상 깊이가 `[0,1]` 밖이면 그 tap은 유효한 수신 평면 교점이 없으므로 밝게 처리한다.
빈 texel의 깊이 1을 범위 밖 예상 깊이와 비교해 가림으로 오인하지 않는다.
`abs(n·L) > 1e-6`에서는 평면 보정을 유지한다. 더 평행한 수신면은 기존의 제한된 slope 보정을 사용하며
깊이 비교에는 작은 부동소수점 허용량도 포함한다. 작성한 `bias`와 `normalBias`의 world 단위·기본값은 유지한다.
이 변경으로 기존 버전보다 접촉 그림자가 가깝게 나타날 수 있다. caster 형상·영역 밖의 visibility·필터 sample 수는 같다.
점광원의 radial cube 보정은 위 환경·조명 계약을 따른다.

### 수신면 해상도와 bias 진단

수신 평면 보정은 각 fragment의 **접평면** 근사다. 굽은 메시의 먼 PCF 이웃까지 같은 평면으로
취급하면, 실제 표면이 접평면보다 올라오는 부분에서 자기 그림자가 남을 수 있다.
자동 raster 여유는 좌표 정밀도 오차를 다루며 임의 곡률까지 상쇄하는 보정이 아니다.
해상도와 광원-수신면 거리, world 단위 `normalBias`를 함께 조절한다. 큰 bias만 올리면
가까운 caster 그림자가 분리되거나 사라질 수 있으므로 같은 설정에서 접촉도 비교해야 한다.
평면 바닥·태양 고도 θ에서 normal offset `s`가 만드는 경계 이동의 기하적 근사는 `s × cot(θ)`다.
`normalBias: 0.35`라면 30°에서는 약 0.61 world unit이지만 1°에서는 약 20 world unit이다.
낮은 태양의 접촉 손실은 해상도와 함께 이 작성값도 확인한다. 엔진은 이 값을 자동으로 키우지 않는다.

회귀용 곡면·반경 2048의 점광원에서는 128 PCF/normalBias 0의 오차와
512/normalBias 0.35, 1024/normalBias 0의 해소 여부를 각각 기록한다.
1024 PCF/normalBias 0.35에서는 곡면 바로 위의 작은 caster 그림자도 별도로 유지해야 한다.
이는 해당 fixture의 검증 조합이며 모든 에셋의 권장 기본값은 아니다. 그림자 기본 해상도와 bias는 바꾸지 않는다.

### 하늘·지면 반구광과 그림자 표면 보정

```ts
engine.setDataSceneSpatialEnvironment({ lighting: {
  ambient: [0.15, 0.15, 0.15], lights: [],
  hemisphere: {
    skyColor: [0.68, 0.8, 1], groundColor: [0.4, 0.28, 0.16], intensity: 0.38,
  },
  directional: {
    direction: { x: -1, y: -1, elevation: 2.4 },
    shadows: { normalBias: 0.35 },
  },
} });
```

`SpatialHemisphereLightSpec`는 선택형 간접 fill이다. 기본 방향은 `+elevation`이며 `direction`에
nonzero X/Y/elevation 벡터를 줄 수 있다. 최종 shading normal과 하늘 방향의 내적을 0..1로
옮겨 `groundColor`와 `skyColor`를 혼합한다. 두 색은 linear RGB 0..1이며 기본값은 각각
`[0.3,0.22,0.14]`, `[0.6,0.75,1]`이다. `intensity`는 0..64, 기본 0.35다.
노멀맵·모델·billboard·지형에 동일하게 적용하지만 unlit에는 적용하지 않는다. 반구광 자체는
그림자·광원 위치 감쇠·실시간 GI를 만들지 않으며 기존 ambient에 더해진다.
`enabled`는 기본 `true`다. `false`이면 색·방향·세기는 작성 데이터에 보존하고 조명 계산만 끈다.
반구광의 선택 필드와 아래 `normalBias`는 생략한 경우에만 기본값을 적용한다. 명시적인 `null`은 조명을 껐더라도 오류로 거절한다.

점광원의 `lighting.shadows.normalBias`와 태양의 `lighting.directional.shadows.normalBias`는
world 0..10, 기본 0이다. 기하 법선을 따라 shadow 조회 위치만 이동하며 실제 geometry·collider·
Lambert 조명 위치·그림자 caster는 바꾸지 않는다. 노멀맵으로 bias 방향을 흔들지 않는다.
기존 깊이 비교 `bias`와 함께 사용할 수 있으며 값이 과도하면 그림자가 표면에서 떨어진다.
두 값과 반구광의 색·세기만 바꾸어도 shadow depth map은 재생성하지 않는다.

참고한 [Three.js 반구광](https://threejs.org/docs/pages/HemisphereLight.html)과
[normalBias](https://threejs.org/docs/pages/LightShadow.html)의 계산 원리를 현재 diffuse/HDR 경로에
맞게 적용했다. 분석한 소스 revision은 `83f6bd095356c68334df7d9b7ec03a0abebff3fc`이며 Three.js를 의존성으로 추가하지 않는다.

### 고급 DOF와 native actor 초점

```ts
engine.setDataSceneSpatialEnvironment({ depthOfField: {
  focusDistance: 400, focusRange: 12, aperture: 8, maxBlurRadius: 8,
  quality: "high", focusTarget: "actor", focusOffset: 16,
} });
```

`quality`는 `standard`(기본, 중심 포함 최대 13개 sample 위치)/`high`(최대 25개)다.
high는 부호 있는 CoC로 전경/배경 색을 별도 누적한 뒤 전경 coverage를 합성한다. 선명한 전경 색을
배경 blur에 섞지 않으며 흐려진 전경을 이미 렌더된 배경 위로 확장한다. 단일 composite 안에서
누적하므로 중간 texture를 추가하지 않는다. 빈 투명 배경 바깥으로의 확장·물리적 bokeh·숨은 배경이나
여러 겹 반투명 복원은 지원하지 않는다. quality를 바꿔도 blur 상한 12 CSS px와 HUD 제외는 유지한다.

`focusTarget: "actor"`는 `spatial.actor`의 현재 native entity를 추적한다. 발의 물리 elevation과
billboard 시각 offset에 `focusOffset`(world ±1M, 기본 0)을 더해 camera 전방 축의 깊이를 계산한다.
원근·직교 모두 유클리드 거리를 사용하지 않는다. actor 부재/삭제/카메라 뒤·clip 범위 밖에서는
작성한 focusDistance로 돌아간다. 프레임마다 JS에서 pose를 복제하거나 entity별 Wasm 호출을 하지 않는다.
진행 v7은 수동 fallback·target 정책·품질을 저장하며 파생 focus 값은 저장하지 않는다.
fresh restore는 authored actor의 새 handle을 사용한다.

### 선택형 조명 성분 분리 · 개발 소스

```ts
engine.setDataSceneSpatialEnvironment({
  composition: "separated",
  lighting: { ambient: [0.15, 0.15, 0.15], lights: [] },
  ambientOcclusion: { strength: 0.6, radius: 12, bias: 0.2 },
  bloom: { strength: 0.4, radius: 8, threshold: 1 },
});
```

생략하면 기존 합성을 유지한다. `composition:"separated"`는 AO를 ambient·hemisphere·프로브 간접광 기여에만 적용한다.
직접광·발광·unlit 색은 AO로 줄이지 않으며, 그 뒤 fog → 선택형 빛줄기 → DOF → Bloom → exposure/톤 매핑·색 보정 순서로 처리한다.
Bloom threshold는 exposure 전의 선형 HDR 값이다. flat HUD는 기존처럼 Spatial 합성 뒤에 그린다.
명시적인 `composition:"legacy"` 선택도 저장하며 기존 화면으로 돌아간다.

환경 v6 numeric544를 사용한다. 0..527은 기존 prefix, 528은 legacy=0/separated=1,
529..543은 reserved 0이다. v1..v5의 길이·의미를 유지하고 혼합 version/length는 거절한다.
새 JS/Wasm을 함께 사용해야 하며 과거 core는 새 길이를 거절한다. JSON·patch·진행 저장과 fresh restore에 선택을 보존한다.

선택형 AO에는 환경광 MRT와 AO/fog resolve용 RGBA16F target 두 개를 추가한다.
DOF와 양수 Bloom을 함께 켜면 Bloom이 DOF 결과를 읽도록 RGBA16F target 하나를 추가한다.
기본 HDR color+depth는 physical pixel당 12 bytes, AO 분리만 사용하면 28 bytes,
AO 분리와 DOF/Bloom을 함께 사용하면 36 bytes다. shadow target은 별도다.
추가 resolve는 AO 활성 시 1회, DOF/Bloom 동시 활성 시 1회다. 해당 strength가 0이면 추가 target/pass를 만들지 않는다.
기존 표준/고품질 DOF의 단일 깊이 근사·반투명/숨은 배경 복원 한계는 유지한다.
세부 수식과 검증 기준은 [합성 구조](../development/architecture/spatial-lighting-composition.md)를 따른다.

### 버퍼와 통계 호환

기존 spatial render ABI v2/vertex 44 bytes/flat ABI는 유지한다. environment v1 numeric80도 읽고 쓴다.
방향광·pixelArt·고급 DOF 설정만 사용하는 경우에는 v2 numeric112를 사용한다. 80..82는 pixel 크기/snap, 83..94는 방향광,
95는 shadow filter, 96..98은 DOF 품질/actor focus/offset, 99는 frame 파생 focus, 100..111은 reserved 0이다.
설정 입력의 99는 0이며 capture는 설정 원본을 반환한다. matrix는 point 96/sun 16 floats를 순서대로
전달하므로 총 0/16/96/112다. 환경 없는 v5/v6 및 기존 v7 설정은 이전 capture 형태를 유지한다.
다른 v4 기능 없이 반구광 또는 양수 normalBias를 작성한 경우 environment v3 numeric128을 사용한다.
112는 반구광 flag, 113..115는 native XYZ 하늘 방향, 116..118은 sky RGB, 119는 intensity,
120..122는 ground RGB, 123/124는 point/sun normalBias, 125..127은 reserved 0이다.
v1/v2 문서는 기존 buffer와 화면을 유지하며 새 reader도 계속 읽는다. 새 필드는 기존 진행 v7/v8의
environment JSON에 선택적으로 저장한다. v3를 지원하지 않는 과거 core는 설정을 거절한다.
새 optional field를 쓰는 문서는 지원하는 JS/Wasm을 함께 설치해야 하며 과거 reader는 거절할 수 있다.
authoring 적용과 진행 복원은 실제 적용할 camera/environment 조합을 native에서 먼저 검사한다.
개별 필드가 유효해도 태양 shadow matrix를 유한하게 만들 수 없는 조합은 장면 교체 전에 거절하며
현재 장면과 entity handle을 보존한다.

독립 shadow submission v1은 u32 `[face, source, first, count]` 범위와 native caster revision이다.
face 0..5는 point cube, 6은 sun이며 source 0/1은 terrain/caster다. material v1은 object별
u32 `[normalTextureId, castReceiveFlags]`이고 기본 none ID는 16,777,215다. terrain object는 36 vertices,
billboard는 6 vertices다. bitmap label에 material이 없으면 기본값을 쓴다. presentation v1의 6 floats는
정규화된 top-left viewport x/y/w/h와 내부 width/height다. borrowed 배열은 지연 사용 전에 모두 복사한다.

`RendererStats.spatial`은 `lightCount`/`directionalLightCount`, `shadowPassCount`/`shadowDrawCalls`,
`shadowTriangleCount`/`shadowCulledTriangleCount`, `shadowUploadBytes`/`shadowCacheHit`, `effectDrawCalls`,
`effectTextureBytes`, `dofSampleBudget`을 제공한다. 전체 draw/triangle/upload에도 그림자와 composite를 합산한다.

## 공간 디버그 표시 (개발 소스)

```ts
// configureDataSceneSpatial 또는 spatial authoring apply 이후에 활성화한다.
engine.setDataSceneSpatialDebug({
  terrain: true,
  billboards: true,
  heightSpans: true,
  colliders: true,
  contacts: true,
  floorIds: true,
  depthTest: true,
});
// 가려진 선까지 확인할 때는 depthTest: false. 종료할 때:
engine.setDataSceneSpatialDebug(null);
```

`engine.setDataSceneSpatialPreviewFilter({ hiddenEntities, hiddenSurfaces })`는 authoring preview 전용 cold API다.
entity는 generational handle, surface는 authored ID를 사용한다. 한 번의 bulk 호출로 최대 16,384 entity와 256 surface를
검증한 뒤 교체하며 stale/unknown 입력은 전체 거절한다. `null`은 표시를 복원한다.
숨긴 대상은 terrain/billboard/model draw와 terrain picker에서 제외하지만 physics/support/navigation/저장 문서는 바꾸지 않는다.
전체 spatial 설정과 scene 교체 시 필터를 초기화한다. render command ABI는 유지한다.

`createSpatialModelThumbnailSvg(asset, size = 80)`는 `/core`의 cold utility다. loader가 발급한 실제 asset만 받으며
16–256px, 최대 2,048 triangle의 정적 diffuse SVG를 만든다. GPU/DOM·scene 상태를 변경하지 않는다.
재질/조명/그림자의 최종 렌더링을 재현하는 preview는 아니다.

`SpatialDebugOptions`의 category는 각각 기본 false이며 `depthTest`만 기본 true다.
`{ depthTest: true }`만 지정해 Engine native joint-only 선의 깊이 검사를 선택할 수도 있다. False는 overlay다.
옵션 객체의 알 수 없는 필드/잘못된 boolean은 diagnostic으로 거절한다. 공간 설정이 없거나
이 확장을 제공하지 않는 과거 Wasm이면 setter는 false다. 새 category bit를 모르는 과거 Wasm도 false로 거절한다. 기본은 꺼짐이며 선분 버퍼를 확보하지 않는다.

| 표시 | 색 | 원천과 범위 |
| --- | --- | --- |
| `terrain` | 청록 | 제출한 authored surface의 top/base 외곽과 네 옆모서리. ramp의 양 끝 높이도 반영 |
| `billboards` | 노랑 | live binding의 실제 제출 quad 외곽과 visual foot 십자. origin·회전·unitsPerPixel·visual elevation 포함 |
| `heightSpans` | 자홍 | live renderable billboard entity 원점에서 native elevation→elevation+height의 세로선과 양 끝 십자. visual elevation offset을 더하지 않음 |
| `colliders` | backend별 body/sensor/sleep 색 | legacy는 World collider XY/heightSpan prism, native는 실제 backend wire geometry. Visual 없는 body도 포함 |
| `contacts` | 빨강 | legacy는 spatial 이동 hit/rigid impulse snapshot, native는 cached contact witness/normal |
| `floorIds` | 흰색 | 제출 지형과 visible collider entity의 camera-facing `F숫자` stroke label. heightSpan 없는 body는 `F-` |
| `sunShadowCoverage` | 청록·주황 | 실제 finite sun matrix의 높이 0 평면 교선. 청록은 유한 맵 외곽, 주황은 내부 fade의 full-weight 경계 |

`sunShadowCoverage`는 현재 프레임에서 선택한 태양 행렬을 사용한다. point+sun 조합에서도 cube face와 혼동하지 않는다.
Rust가 affine 역변환과 12개 edge/지면 교차를 계산하며, 고도·방위·fixed center·texel snapping·extent·distance를 그대로 반영한다.
천정/지평선·이전 reference-up 전환 지점 약 81.9°에서도 같은 계산을 사용한다. 태양 map이 없거나
맵이 높이 0 평면과 만나지 않으면 선을 만들지 않는다. 극도로 좁은 깊이에서는 full-weight 내부가 없어 주황 선이 생략될 수 있다.
fade 폭 `f = 8 × extent / resolution`에 대해 내부 clip 한계는 XY `1 − 8 / resolution`, Z `1 − 2f / distance`다.
Z의 2배 계수는 셰이더의 `[-1, 1] → [0, 1]` 변환을 반영한다. `distance < 2f`이면 full-weight 내부가 없다.
`distance = 2f`에서는 내부가 평면으로 줄며, 이 평면이 높이 0 지면과 일치하면 주황 외곽선을 그린다.
이는 terrain의 실제 각 표면이나 최종 shadow 픽셀의 윤곽이 아니다. normalBias·PCF·caster 유무는 별도로 결과에 영향을 준다.

단독 활성화는 두 다각형의 최대 24 vertices만 예약한다. 다른 진단 category와 조합하면 기존 공용 budget을 사용한다.
별도 render target 없이 기존 debug pass를 재사용한다. 첫 활성화가 Wasm memory를 확장하면 기존 cache의 buffer-identity
보호 조건 때문에 한 번 shadow miss가 날 수 있다. 같은 메모리·geometry에서 반복 on/off는 shadow map을 재사용한다.
진단은 runtime-only이고 authored JSON·progress에 저장하지 않는다. 기존 debug v1/11-float vertex ABI를 유지하며,
새 bit128을 모르는 Wasm은 선택을 거절한다.

`heightSpans`는 entity 원점의 metadata 높이 표시다. Native backend wire의 extrusion과 구분한다.
다음 heightSpan prism과 이동 hit 설명은 legacy backend의 `colliders`/`contacts` 경로다.
AABB·원·회전 박스·캡슐·edge·chain·convex polygon 및 compound child를 기존 native collider geometry에서 읽는다.
회전 박스/convex polygon은 entity 회전과 collider 회전을 반영하고 offset·enabled/body enabled를 공유한다.
캡슐은 기존 물리 debug와 같은 두 끝 원+축의 진단 glyph이며 원은 16선분 근사, edge/chain은 중심선이다.
heightSpan 없는 collider는 지면 높이 0의 XY 선만 그린다. 이는 무한 높이의 충돌 필터에 임의 3D 두께를 부여하는 계약이 아니다.
`F-`는 floor 0을 뜻하지 않는다. 층 문자에는 외부 font/texture가 필요 없고 같은 카메라를 향하는 native stroke를 쓴다.

`contacts`는 render 때 collision pair/narrowphase를 재실행하지 않는다. opt-in 상태의 마지막 nonzero
`moveDataSceneSpatialBody`/WASD/목적지 추종 이동에서 실제 선택된 sweep hit를 최대 128개 저장한다.
AABB 접촉면의 대표점과 native normal을 표시하며 solver manifold의 모든 접촉점을 뜻하지 않는다.
경로 탐색·gateway 가상 sweep·step/drop/floor rollback의 hit는 기록하지 않는다.
다음 nonzero 이동이 이전 기록을 교체하며 입력 0/일시정지는 유지한다. actor pose/span 변경·stale handle은 표시에서 제외한다.
rigid contact는 기존 solver의 nonzero impulse snapshot을 최대 256개 읽고 heightSpan 교집합의 가운데 높이에 표시한다.
zero-impulse resting contact·trigger overlap·gateway에서만 막힌 접촉·전체 tile/terrain 접촉은 이 snapshot 범위에 포함하지 않는다.
기록은 simulation state/progress에 저장하지 않는다. 이 진단을 전체 3D contact solver 또는 접촉 이력 수집기로 해석하지 않는다.

Native backend에서는 `colliders`/`contacts`를 실제 native debug category에 연결하고 legacy prism·이동 hit를 중복 출력하지 않는다.
Terrain·billboard·heightSpan·floor label은 기존 authored/World metadata를 표시하므로 native shape의 증거와 구분한다.
Engine PhysicsDebugOptions만으로 native 선을 XYZ packet에 넣을 수 있다. 내부 output marker256은 설정 category나 depth preference가 아니다.
Native spatial world의 XYZ는 그대로 표시하고 native planar `[x,y,z]`는 `[x,z,-y]`로 옮긴다.
Planar 선의 높이는 backend의 실제 수치적 extrusion이며 heightSpan bottom/top을 임의로 적용하지 않는다.
공간 camera가 없으면 Planar XY, Spatial `(x,-z)` footprint를 flat buffer로 표시하므로 전체3D 표시가 아니다.

Wire geometry는 실제7종 shape의 body×fixture pose와 현재 admit된13종 joint의 frame/link를 사용한다. 곡선은16분할 근사다.
Contacts는 마지막 tick의 local manifold cache를 현재 pose로 재투영한다. Teleport 후 다음 tick까지 남을 수 있으며 새 query/solve가 아니다.
CCD는 frame의 이른 fixed tick과 entity 없는 tile/surface도 포함한 저장 witness marker/normal이다. Frame4,096개 또는 native 기록 누락은 truncated로 알린다.
Broadphase는 shape AABB이며 BVH node/proxy는 아니다.
일시정지 중 legacy joint component를 수정하는 것만으로 새 native joint를 import하지 않는다.
Engine은 추출 전 component/terrain을 한 번 cold prepare_query로 동기화하되 tick·예약 force/impulse를 소비하지 않는다.
이 import와 spatial metadata 생성 비용은 native 추출 work 상한 밖이다. Native geometry+CCD 추출은 최대16,384선·65,536 방문 work를 공유하며 빈 arena slot도 센다.
미지원·한도 초과는 truncated, native admission 실패는 rejected로 알리며 legacy 형상으로 전환하지 않는다.
`queryUnifiedPhysicsDiagnostics()?.debug`와 `FrameState.unifiedPhysics.debug`에서 lineCount/workUnits/truncated/unsupportedShapes/rejected와
xy/xz/xyz projection을 소유 값으로 읽는다. Debug off는 이 값을 생략하며 상태 buffer를0으로 지운다.

실제 scene depth를 따르거나 가려진 선까지 볼 수 있으며, 어느 모드에서도 depth buffer에 쓰지 않는다.
선은 공간 scene 뒤, 기존 flat sprite/text/HUD 앞에 그리며 fullscreen 후처리는 그대로 적용된다.
선 굵기는 WebGL `LINES` 기본 1 device pixel이며 coverage/MSAA는 브라우저에 따라 다를 수 있다.

Rust가 같은 frame camera·native entity에서 endpoint를 생성해 optional `spatial.debug`로 bulk 전달한다.
이 확장은 독립 `version: 1`이며 기본 공간 ABI v2와 기존 평면 ABI를 바꾸지 않는다.
`SpatialDebugBufferView`의 `vertexStride: 11`은 기존 공간 vertex와 같다. `vertices: Float32Array`의
인접 두 vertex가 선분 하나이고 `vertexCount`는 endpoint 수다. `depthTest`와 `truncated`는 boolean이다.
확장 부재는 꺼짐이며 version/stride/짝수 count/전체 길이/finite/boolean이 잘못되면 draw 전에 거절한다.

최대 32,768 vertices/16,384 lines/1,441,792 bytes의 native 버퍼를 enable 시 예약한다.
같은 크기까지 GPU buffer도 재사용하며 camera/toggle마다 새 GPU object를 만들지 않는다.
한도를 넘거나 비유한 진단 geometry를 생략하면 `truncated=true`다. 이때 일부 진단선은 표시되지 않는다.
legacy physics 진단 순회는 frame당 alive entity 최대 4,096개·collider/chain segment 최대 2,048개다.
추가 접촉 상한(이동 hit 128, rigid snapshot 256)도 초과하면 truncated를 표시한다.
Native와 metadata category도 같은 전체 vertex/1 draw 예산을 공유하므로 metadata가 먼저 사용한 출력만큼 native 선 여유가 줄어든다.
Legacy 표시와 native core 추출은 새 collision 판정을 실행하지 않으며 Engine의 cold admission과 구분한다.
disable 후 확보한 capacity는 재사용을 위해 유지한다. native 버퍼는 전체 scene 교체 때 정리하며
GPU 버퍼는 renderer destroy까지 재사용한다.
최초 enable은 Wasm memory grow를 일으킬 수 있으므로 모든 borrowed view를 다음 frame에서 다시 받는다.
지연 사용은 `debug.vertices`도 `.slice()`해야 한다.

SpatialDebugOptions 설정·선분은 authoring document와 진행 저장에 포함하지 않는다. 전체 spatial configure,
scene reset와 public authoring/native progress restore 뒤에는 꺼지며 capture한 이동 접촉도 제거한다.
skip-render는 이전 frame 선분을 제거하고 다음 render에서 설정에 맞춰 재생성한다.
debug toggle은 simulation pose, camera, terrain revision, picking과 저장 progress를 변경하지 않는다.
동일 Engine 메모리 checkpoint는 native debug 통계·geometry 상태도 보존한다. 이는 authoring/progress JSON 파일 저장과 별개다.

`RendererStats.spatial`의 `debugLineCount`, `debugDrawCalls`, `debugUploadBytes`, `debugTruncated`가
진단 비용을 별도로 기록한다. 선분은 triangle/billboard 통계에 포함하지 않으며 aggregate drawCalls/uploadBytes에는
합산한다. nonempty debug는 texture와 무관하게 `LINES` 1 draw이고 depth write는 false다.
WebGL2는 선의 RGBA alpha를 반영하여 혼합한다. alpha 0은 framebuffer를 바꾸지 않으며
선 pass 전후의 blend enable·RGB/alpha factor·equation과 depth 상태를 복원한다.
GPU buffer는 첫 nonempty frame에 생성하고 native `vertexCount×44` bytes를 매 frame 업로드한다.
debug off에서는 line draw/upload가 0이다. 이 상한은 실제 GPU 시간/FPS 보장이 아니다.
Runtime의 physicsDebugLineCount는 기존 flat 선과 이 spatial debugLineCount를 합친 제출 비용이며 terrain/floor label 등 metadata 선도 포함한다.
기존 profiler/budget도 이 합계를 사용한다. Native-only lineCount와 전체 제출 debug 비용을 같은 값으로 해석하지 않는다.
WebGPU는 선이0개여도 truncated packet의 상태를 유지한다. 직접 Engine debug setter는 active native에서 capability를 검사한다.
Passive Spec debug 적용은 이전 core의 native 설정을 거절하지 않으며 미지원 debug 출력 소비에서 거절한다. Debug-off 실행과 구분한다.

## Buffer·저장·비용

현재 `renderCommandBuffer.spatial`은 version 2 / vertexStride 11의 borrowed Wasm view다.
선택 `models.assets`는 native asset ID→`SpatialModelAsset`의 `ReadonlyMap`이며 공개 load 함수가 반환한
동일한 불투명 핸들만 담는다. vertex/index·decoded RGBA 배열은 공개 frame에 노출하지 않고 renderer가
내부 자원 저장소에서 읽는다. 복제/위조한 핸들은 draw 전에 거절한다. 모델의 유효한 instance ID가
`constructor`·`__proto__`·`toString`이어도 origin 기본값 조회는 상속된 속성을 읽지 않는다.
각 vertex는 position3, UV2, RGBA4, texture ID, cutoff로 44 bytes다. camera는 행렬16 + numeric camera12다.
terrainRevision과 vertex count를 함께 전달하며, 지형은 revision 또는 Wasm memory 변경 때만 GPU에 재업로드한다.
v2의 필수 `terrainDrawRanges`는 `Uint32Array`의 `[firstVertex, vertexCount]` 쌍이다. Rust `repr(C)` range는
8 bytes/u32 stride 2이며 각 범위는 전체 static terrain을 기준으로 한 절대 vertex index다.
범위는 정렬·비중복이며 first/count는 surface의 36 vertices에 맞고 count>0, 끝은 전체 vertex count 이하다.
빈 배열은 지형 전체 cull이다. 누락/잘못된 범위는 draw 전에 거절하며 full terrain으로 조용히 대체하지 않는다.
`terrainVertexCount`와 `terrain`은 가림 여부와 무관하게 전체 메시를 유지한다.
`render:false`도 surface당 36 vertices의 index를 유지하며 main/shadow range만 제외한다. cold terrain metadata의
kind/walkable word bit 4(16)가 proxy 표시이며 native `spatial_surface_proxy_abi_version() === 1`을 요구한다.
지원하지 않는 native는 authoring 씬 교체 전에 거절하고 직접 configure도 변경 없이 false를 반환한다.
이는 cold 입력의 선택 확장이며 frame v2/vertex 44 bytes/model instance 80 bytes ABI는 유지한다. camera-only 변화는
configuration revision을 올리지 않고 범위만 갱신하므로 안정된 Wasm memory에서 지형 upload는 0이다.
physics·picking·stable surface ID·공간 저장은 원본 전체 지형을 사용한다. draw 범위는 저장하지 않는다.

새 reader/renderer는 범위가 없는 과거 v1 packet을 전체 terrain 제출로 처리한다. v1에 범위를 넣으면 거절한다.
이 호환은 새 reader가 v1/v2를 읽는 방향이며 구 JS가 새 v2 Wasm을 읽는 호환은 아니다.
개발 소스의 JS/Wasm은 함께 빌드·교체한다. authoring envelope v1, 공간 progress v6와 기존 60-byte sprite ABI는 바뀌지 않는다.

billboard 정점은 프레임마다 bulk upload한다. 지연 렌더/클릭에서는 camera·terrain·billboards·terrainDrawRanges(v2)·debug.vertices(활성 시)를 모두
`.slice()`하여 보존하거나 그 프레임의 view를 즉시 사용한다. 다음 update 뒤 이전 view의 내용은 보장하지 않는다.

문서의 spatial 설정은 JSON snapshot authoring document와 함께 저장·재적용된다.
`includeDataSceneProgress: true`를 함께 사용하면 아래 v6 공간 진행 데이터도 저장한다.
`clearDataSceneSpatial()`은 공간 설정을 해제하고 다음 frame부터 평면 경로로 돌아간다.

`RendererStats.spatial`은 triangleCount, billboardCount(anchored glyph 포함), drawCalls, billboardDrawCalls,
textureBindCount, textureSwitchCount,
uploadBytes, terrainUploadBytes, depthBufferBytes를 기록한다. depthBufferBytes는 pass가 소유한 FBO depth
storage의 합(width×height×4)이며 browser 기본 framebuffer 저장량은 제외한다.
v2의 `terrainChunkCount`는 proxy를 포함한 전체 surface 수, `visibleTerrainChunkCount`는 실제 제출한 수,
`culledTerrainChunkCount`는 제외한 수다. v1은 chunk 구분이 없어 세 값이 0이다.
`terrainTriangleCount`는 실제 제출 지형 삼각형 수이며 `triangleCount`는 여기에 billboard 삼각형을 더한다.
메모리는 전체 지형을 유지하며 JS의 finite/texture 검증도 전체 버퍼를 검사한다. 숨은 missing texture도 거절한다.
이 최적화는 GPU 제출량을 줄이며 CPU 검증 비용·GPU 상주 메모리가 같은 비율로 줄어든다는 보장은 아니다.
`resourceStats().bufferCount/bufferBytes`에는 공간 vertex buffer와 이 renderbuffer가 포함된다.
연속 texture 단위로 draw를 묶으며 최대 billboard binding은 10000이다. 상한은 성능 보장이 아니다.
일반 FrameState/profiler와 renderer의 spriteCount에는 spatial billboard도 포함한다.
renderer aggregate batchCount는 billboard batch를, textureBindCount/textureSwitchCount는 공간 texture
제출 비용을 합산한다. renderCommandCount는 기존 raw 15-float command 수를 유지한다.

## 공간 상태 저장·새 엔진 복원 (개발 소스)

```ts
import { captureGameStateSnapshot, restoreGameStateSnapshot } from "@ferrum2d/ferrum-web/core";
import { createSceneInstanceHandleRegistry } from "@ferrum2d/ferrum-web/authoring";
const saved = captureGameStateSnapshot(engine, {
  includeDataSceneState: true,
  includeDataSceneProgress: true,
  dataSceneAuthoringDocument: document,
});
// JSON 직렬화/디스크 저장 후 새 engine에서도 같은 API로 복원한다.
const registry = createSceneInstanceHandleRegistry();
restoreGameStateSnapshot(freshEngine, JSON.parse(JSON.stringify(saved)), {
  dataSceneAuthoringApplyOptions: { instanceHandleRegistry: registry },
});
const actor = registry.get("actor"); // 새 entity handle. 이전 engine의 handle을 사용하지 않는다.
```

authoring 문서에 `spatial`이 있는 기본 전체 apply가 대상이다. 저장하는 공간 정보는 다음과 같다.

| 위치 | 내용 |
| --- | --- |
| `dataScene.progress.spatial.camera` | 현재 native camera의 projection/position/target/height 또는 FOV/near/far. null은 공간 모드 명시 해제 |
| `dataScene.progress.instances[].spatialPose` | 살아 있는 authored billboard의 `x`, `y`, `heightSpan`(floorId/elevation/height 또는 null), 선택 `surfaceId` |

body 없는 장식도 XY를 저장하며 heightSpan은 null이다. body의 span 추가·해제·높이 변경도 명시적으로 보존한다.
native actor는 heightSpan이 필요하다. `surfaceId`는 entity origin이 실제 walkable terrain 위에 있을 때만
Rust가 기록한다. origin과 collider offset이 다른 경우 또는 지형 위에 있지 않은 객체는 이 링크가 없을 수 있다.
복원 시 링크가 있으면 해당 authored surface의 위치·floor·elevation이 일치하는지 검증한다.
제거된 instance와 billboard가 아닌 instance에는 spatialPose를 넣지 않는다.

camera는 마지막 render buffer가 아닌 현재 native state에서 읽는다. 저장에 viewport/DPR/matrix,
terrain revision, entity ID/generation 또는 GPU handle을 넣지 않는다. 새 엔진의 viewport로 행렬을 재생성한다.
pose/camera는 body/collider flag와 atlas playback, 기존 진행 상태와 함께 복원하고 playing/paused/complete도 유지한다.
속도·회전·타이머·FSM·동적 spawn·world text 내용과 DOM HUD는 저장하지 않는다. momentum은 이어지지 않는다.
label은 registry의 새 actor handle에 다시 anchor한다. recipe의 `save()`/`restore()`가 이 연결을 보여준다.

지형·billboard·actor의 runtime 재설정은 원래 문서와 다른 source revision이므로 capture를 거절한다.
동일한 설정을 다시 configure해도 해당한다. 변경한 문서를 전체 apply한 뒤 다시 저장한다.
`setDataSceneSpatialCamera`의 camera-only 변경은 지원하며 명시적으로 공간 모드를 clear한 상태도 저장한다.
문서에 spatial이 없는 장면에 runtime spatial 설정을 추가한 경우도 누락 저장을 허용하지 않는다.
camera:null 저장은 pose를 포함하지 않으므로 복원되는 개체 위치는 authored 기본값이다.

바깥 GameStateSnapshot version은 2다. 공간 pose/camera capture는 Data Scene v6이며,
authored 또는 runtime environment만 있는 공간 진행 capture는 **v7**이다. attachment·LOD·chunk 또는 model runtime yaw가 있으면 **v8**이다. 일반 capture는 v5를 유지한다.
`DATA_SCENE_STATE_VERSION`은 최신 지원값18이다. 프로브는v18, 빛줄기는v17, 높이 안개는v16, 점광원 PCSS는v15, 태양 PCSS는v14를 사용한다.
나머지 기능별 저장 버전은 [공간 API의 저장 계약](public-api/core.md#data-scene-공간-경로-개발-소스)을 따른다. v2~v17을 기본값 주입이나 재해시 없이 계속 읽으며,
과거 공간 문서에 pose/camera 진행이 없으면 authored 기본값으로 복원한다.
v5 이하에 새 공간 필드를 넣으면 거절한다. `includeDataSceneProgress` 생략 시에는 이전처럼 문서 설정만 복원한다.
v7의 `progress.spatial.environment`는 현재 native 설정이며 null은 authored 효과의 명시적 해제다.
필드 생략은 authored 설정 유지다. v6 이하에 environment progress를 넣으면 activation 전에 거절한다.
camera:null과 non-null environment의 조합도 거절한다. effect GPU object·그림자/색/depth texture는 저장하지 않고
새 renderer에서 재생성한다. runtime environment 변경은 source mismatch로 취급하지 않으며
flag/animation/pose/camera/environment를 같은 native progress batch에서 검증 후 commit한다.

잘못된 JSON/instance/surface/pose/camera와 환경 caster/texture 예산은 씬 활성화 전 검증한다.
texture 예산은 저장된 제거 상태를 반영해 최종 생존 caster 기준으로 계산하고 authored caster 상한은 유지한다.
native progress는
flag·animation·pose·camera 전체 batch를 검증한 뒤 commit하며, 실패 시 일부 개체에 먼저 적용하지 않는다.
navigation collider obstacle은 모든 pose/flag 적용 후 갱신한다. 문서 적용 전체나 custom callback까지
포함한 엔진 전체 rollback을 보장하는 계약은 아니다.

## 검증

```bash
pnpm smoke:spatial-scene
```

실제 packed `/core`·`/authoring` consumer에서 1280×720 / 390×844와 DPR 1/2를 검사한다.
직교/원근·camera tilt의 지형 클릭, canvas offset/CSS scale, 같은 entity의 계단 높이,
다리 위아래 픽셀·제출 순서 역전, alpha 구멍, postprocess FBO depth를 assert한다.
100/500/1000 billboard는 draw 2회, 정적 terrain upload 0, 동적 upload `count×6×44`,
반복 frame의 GPU object 추가 할당 0을 검사하고 CPU submission median/P95를 기록한다.
scene reset의 stale handle 제거와 destroy 이후 GPU object 잔여 0도 검사한다.
공간 화면 fixture는 atlas 2 frame × flipX/flipY × 직교/원근의 16개 조합에서 구분되는 색,
투명 구멍과 atlas 경계 안쪽의 nearest 픽셀을 확인한다. frame/flip 변경 시 비중앙 발 pivot과 native
body 위치·높이는 고정한다. 실제 시간 진행과 pause의 atlas 픽셀/상태도 검사한다.
cutout을 배경보다 먼저 제출한 경우에도 구멍을 통해 배경이 그려지고 불투명 부분은 가리는지 확인해
투명 픽셀의 depth 미기록을 검증한다. fixture 이후 원래 장면의 pose/camera/geometry와 전체 화면도 복원한다.
아래쪽/왼쪽 화면 밖 pivot, near plane의 부분 절단→완전 cull→복귀와 eye plane(w=0) 교차를
실제 framebuffer로 검증한다. RGB 오차 허용은 채널당 3이며 native billboard 수와 draw/upload 비용도
함께 assert한다. 회전한 발 pivot과 bounds는 native Rust 회귀에서도 검사한다.
v6 JSON을 fresh engine/renderer에 복원해 같은 actor XY/높이, 다리 floor, 변경 camera, 새 label anchor,
paused 상태와 저장 전후 전체 framebuffer 픽셀 동일성을 검사한다. 잘못된 pose/층/surface/버전의
씬 교체 전 거절, v5 해시 유지와 authored 기본 복원은 public Wasm test에서 검증한다.
`spatial-terrain-chunks-browser-fixture.mjs`는 256 surface/9216 static vertices에서 camera 이동·zoom·orbit·near·
전체 cull·복귀의 7개 조건을 검사한다. 각 조건에서 v2 culling과 같은 camera/전체 메시의 v1 제출을
framebuffer 전체로 비교하며 실제 range/triangle/draw/upload 비용을 확인한다. 잘못된 range 9종은 draw 0으로
거절하고, 명시적 빈 range는 draw 0이며 framebuffer를 남기지 않는지 확인한다. camera-only 이동 후 공간 저장도 유효해야 한다.
정상 v2/v1/빈 제출에서 실제 GL drawArrays의 first/count 합과 bufferData/bufferSubData 호출·bytes를 관찰해
엔진 통계와 독립적으로 비용을 검증한다. 큰 far depth의 float32 상쇄 경계에서도 v1과 실제 픽셀이 같아야 한다.
`spatial-navigation-browser-fixture.mjs`는 공개 목적지 API로 경사로→다리와 같은 XY의 아래층 이동,
실패한 요청의 기존 route 보존, WASD 취소, 동적 solid 정지와 명시적 우회 요청, paused v6 fresh restore의
pose 보존·idle 초기화·재이동을 검사한다. 도착 floor/elevation·지형 picking·terrain revision/upload와
탐색량 상한·추종 중 searchCount 불변을 함께 assert한다.
같은 debug fixture는 새 collider prism/층 label의 depth/overlay 픽셀과 실제 `LINES` 제출·업로드를 확인한다.
실제 wall sweep의 actor 정지·접촉 marker/normal 픽셀, navigation probe 후 동일 접촉 buffer,
disable 뒤 draw/upload 0과 progress 불변도 검사한다. native 회귀는 모든 shape·compound/chain·offset·
disabled body·floor/높이·rigid snapshot·생성량/순회 상한을 추가한다.
보고서·스크린샷은 `artifacts/spatial-scene-consumer-*/`에 남는다.
`spatial-environment-browser-fixture.mjs`는 다리/벽 receiver 차폐와 아래 광원의 윗면 비조명,
alpha 구멍·동적/화면 밖 caster, 직교/원근 실제 거리 DOF·refocus·노출/톤 매핑·색 보정·fog camera 이동,
HUD 불변·legacy/linear-sRGB 입력·현재 FBO composite·배경 debug coverage를 같은 gate에서 검사한다.
환경 진행 v7은 fresh Engine/renderer의 paused 상태·설정·전체 픽셀 차이 0을 확인한다.
실제 GL cube 6면·draw 비용, warm object 할당 0·terrain upload 0, HDR/cube bytes, invalid packet draw 0과
disable/destroy 해제를 확인한다. shadow/DOF PNG도 저장한다.
추가 회귀는 외부 scissor/color mask 상태의 유지와 내부 HDR/cube의 독립 작업,
cold/resize debug-only feedback 방지, 불완전 cube 생성 후 재시도, 같은 frame flat HUD 유지와
전체 flat frame 전환 후 effect target 해제를 검사한다.
소프트웨어 Chromium 정합성/CPU submission 측정은 실제 모바일 GPU 성능 보장을 대체하지 않는다.

## 모델 고도화: 재질 batch·움직이는 묶음·청크/LOD

작성 도구는 클릭 같은 cold 작업에서 `engine.dataSceneSpatialModelDrawSnapshot(handle)`로 마지막
native 렌더의 실제 LOD asset·소유한 world XYZ 행렬·cameraVisible을 조회한다. 미렌더/미등록 handle과
이 capability가 없는 이전 Wasm은 undefined다. shadow-only draw는 cameraVisible이 false다.
표시 frame의 camera 행렬과 함께 `raycastSpatialModel`에 사용하며 거리/hysteresis 정책을 TS에서 복제하지 않는다.
문서/진행 저장 계약과 기존 model render command ABI는 바뀌지 않는다.

소스 primitive가 32개 이하면 기존 순서와 draw 구성을 유지한다. 그보다 크면 동일한 정규화 재질
(base/normal/emissive texture·UV 변환·sampler·색·unlit·alpha cutoff·양면)을 공유하는 정적 geometry를 병합한다.
정점을 이어 붙이고 index를 다시 지정하며 최종 batch가 32개를 넘으면 거절한다. geometry·image·등록
상한은 유지한다. GLB/glTF의 알 수 없는 required extension은 준비 오류로 거절한다.
지원하지 않는 material extension은 재질 이름/인덱스가 포함된 진단으로 거절한다. emissive strength는 광원/GI를 생성하지 않는다.

`addSpatialModelAssembly`의 `motion:"kinematic"`은 native root body와 `spatial.attachments`를 생성한다.
자식 model/collider는 static body와 heightSpan을 가지며 Rust가 root의 XY·elevation·yaw로부터 계산한다.
root의 native body rotation은 초기 authored yaw에 더해지고 자식 OBB에도 적용된다. floor를 생략한
proxy는 root floor를 따르고, 명시한 proxy floor는 유지한다. 움직이는 terrain/connection은 거절한다.
static 기본 묶음은 기존처럼 한 번 컴파일한다. moving root의 body는 collider proxy를 운반하는
kinematic transform이며 운반체 자체를 solid actor로 sweep하거나 탑승자를 함께 이동시키지는 않는다.

일반 attachment는 `{parent,x,y,elevation,yawDegrees,inheritFloor}`이며 수치는 parent body 좌표다.
x/y/elevation/yawDegrees 기본 0, inheritFloor 기본 true다. 최대 1,024개·깊이 8이고 순환·중복·
자기 참조·없는 handle·heightSpan 없는 root를 거절한다. root parent는 model 또는 billboard다.
child는 static body+heightSpan 또는 body·collider가 없는 visual-only model이다.
후자는 렌더 pose에서만 부모 elevation+local offset을 적용하고 높이 0의 가상 span을 사용한다.
중첩 attachment도 같은 방식으로 계산한다. `inheritFloor: false`인 visual-only child의 가상 floor는 0이며,
이 값은 물리·navigation 층을 생성하지 않는다. 기존 static child는 자신의 높이와 명시한 floor를 유지한다.
연결된 root/child의 XY는 ±1,000,000 이내여야 하며 모델 GPU pose와 heightSpan도 유한해야 한다.
부모 제거는 자식을 연쇄 제거하며 generation이 다른 재사용 entity를 건드리지 않는다. 자식의 직접
position/height/rotation/velocity/force 변경은 거절한다. 유효하지 않은 root setter는 원복하며 자율
적분이 잘못된 pose를 만들면 마지막 유효 root pose로 복구하고 선속도·각속도를 중지한다.

저장 v8은 root model 또는 attachment 부모인 billboard의 native `spatialPose.rotationRadians`를 선택적으로 보존한다. attachment child의
공간 pose는 별도 저장하지 않고 fresh restore 시 root에서 재계산한다. root yaw가 0인 기존 static
문서는 v5/v6/v7 capture/hash를 유지하며 v2~v7 읽기도 유지한다. 경로·LOD 선택 상태·GPU ID는 저장하지
않는다. fresh engine에는 모든 referenced model 자원을 먼저 등록한다. graph/pose/content를 cold preflight하며, 실패한 native progress restore는 기존 pose를 유지한다.

`spatial.modelChunks`는 visual GPU residency용 world AABB다. 물리·terrain·navigation은 내리지 않는다.
최대 64개이고 min/max는 `{x,y,elevation}`, `loadDistance`는 카메라에서 AABB까지의 진입 거리,
`unloadDistance`는 더 큰 이탈 거리다. 단위는 world unit이며 범위는 ±1M/거리 0..1M이다.
각 model의 `chunk`는 해당 ID를 참조한다. inactive chunk는 camera draw에서 제외하지만 light frustum에
있는 shadow caster는 유지한다. active chunk의 camera 밖 모델도 GPU resident 상태를 유지한다.

각 model의 `lods`에는 `{asset,contentId,minDistance}`를 최대 3개 추가한다. 기본 asset은 거리 0이고
거리값은 양의 오름차순이다. Rust가 camera-eye와 model origin의 3D 거리를 비교하며, 먼 단계 전환은
threshold×1.1, 가까운 단계 복귀는 threshold×0.9로 경계 진동을 줄인다. 모든 단계의 공통 보수 bounds를
사용하고 scene 제출 예산은 instance마다 단계별 최대 primitive/triangle 수로 검사한다.

```ts
spatial.modelChunks = {
  village: {
    min: { x: -100, y: -100, elevation: 0 },
    max: { x: 100, y: 100, elevation: 160 },
    loadDistance: 600, unloadDistance: 800,
  },
};
spatial.models.house = {
  asset: "house", contentId: house.contentId, chunk: "village",
  lods: [{ asset: "house-low", contentId: houseLow.contentId, minDistance: 400 }],
};
```

모든 LOD의 CPU asset은 apply 전에 load/register한다. `SpatialModelAssetCache` lease를 사용하면
다운로드·decode를 공유하고 사용하지 않는 CPU 자원을 LRU로 회수할 수 있다. 이 계약은 네트워크 지연을
프레임 안에 숨기는 자동 다운로드 시스템이 아니다. GPU는 native의 resident/그림자 reference로 준비·
공유·해제하며 warm frame upload는 0이다. 비활성화한 청크 재진입 시 bounded 동기 GPU upload가 필요하다.
`spatialModelPreparer`로 초기 모든 단계를 검증/준비할 수 있으며 실패 시 활성 씬을 유지한다.

모델 선택은 기존 80-byte render row ABI를 유지한다. TS는 frame마다 entity의 위치나 거리·층을
재계산하지 않는다. renderer의 `gpuTiming:true`, `beginGpuTiming/endGpuTiming/gpuTimingStats` 및
profiler의 GPU elapsed/resource/upload/draw metric으로 측정한다. timer unsupported/disjoint 상태는
측정값 0으로 위장하지 않는다. Headless software GPU 결과는 대상 기기의 frame-time 보장이 아니다.

### 밀집 모델의 instance 업로드와 그림자 캐시

프레임에서 실제 제출할 main/point 6면/sun의 연속 batch를 먼저 준비하고, instanced matrix를 한 번의
`bufferSubData`로 전송한다. 각 batch·face는 독립 offset을 사용해 같은 프레임에서 이미 제출한 matrix
영역을 다시 덮어쓰지 않는다. native 제출 순서·면별 visible subset과 단일 model의 uniform 경로를 유지한다.
shadow cache hit이면 main matrix만 준비한다. upload bytes는 실제 준비한 범위만 합산한다.
인스턴스 GPU 버퍼는 최대 1,024개×8 pass×64 bytes인 고정 512KiB이며 기존 64KiB보다 448KiB 크다.
모델의 primitive 색상·alpha cutoff는 main/shadow program의 uniform으로 전달한다. context-global
generic vertex attribute 값을 바꾸지 않으므로 frame마다 두 번 하던 `getVertexAttrib` 조회·복원이
필요 없다. terrain/billboard의 vertex color와 caller VAO/program 복원은 유지한다.
GPU object 수는 늘지 않으며 resourceStats.bufferBytes에 확보 용량을 반영한다.

model shadow key는 실제 shadow face mask·선택 asset/contentId·native matrix를 비교한다.
camera visibility/receiveShadow만의 변경, shadow mask가 없는 model의 변화나 미사용 자원 등록은
shadow map을 무효화하지 않는다. pose·선택 LOD·실제 cast/face 변경과 기존 terrain/caster/light/texture
revision은 계속 비교한다. cache는 CPU model handle이나 borrowed Wasm view를 frame 사이에 보관하지 않는다.
측정 가능한 구조적 비용을 줄이는 변경이며 특정 GPU의 지연 제거를 보장하는 계약은 아니다.


## 광원 작성과 씬 효과

`spatial.environment.lighting.lights`는 최대 16개 점광원/스포트라이트를 작성한다.
`maxActiveLights`는 1/2/3/4(기본 4)이며 Rust가 카메라 target까지의 거리, 반경과 intensity로
영향도를 정렬한다. 동점은 작성 순서로 결정한다. 그림자를 담당하는 광원은 첫 슬롯에 고정한다.
`shadows.lightIndex`는 활성 슬롯이 아닌 작성 배열의 index(0..15)다. shader loop는 최대 4회이며
광원을 추가해도 프레임별 entity 단위 JS/Wasm 호출을 하지 않는다.

```json
{
  "lightBindings": { "lantern_0": [0] },
  "environment": {
    "lighting": {
      "ambient": [0.04, 0.05, 0.09],
      "maxActiveLights": 2,
      "lights": [{
        "position": { "x": 0, "y": 0, "elevation": 36 },
        "radius": 160,
        "color": [1, 0.62, 0.24],
        "intensity": 3,
        "spot": {
          "direction": { "x": 0, "y": 1, "elevation": -1 },
          "angle": 45,
          "penumbra": 0.25
        }
      }]
    },
    "bloom": { "strength": 0.5, "radius": 8, "threshold": 1 },
    "ambientOcclusion": { "strength": 0.6, "radius": 16, "bias": 0.3 }
  }
}
```

- `spot.direction`은 광원에서 바깥으로 향하는 nonzero X/Y/elevation 벡터다. compiler가 정규화한다.
  `angle`은 조사 **반각** 1..89도(기본 45), `penumbra`는 0..1(기본 0.25)이며 0은 단단한 경계다.
  기존 감쇠/그림자를 공유하고 반경 밖에서는 0이다. 스포트라이트도 선택한 shadow owner마다 cube 1개를 사용하며 최대 2개 owner 한도를 공유한다.
- `lightBindings`는 씬의 instance ID → 광원 index 배열이다. 하나의 광원에는 하나의 target만 허용한다.
  position은 객체 위치·물리 elevation·시각 offset에 더하는 **월드 축 기준 offset**이다. 회전/scale은 상속하지 않는다.
  대상은 cold apply에서 generation handle로 연결하고 native가 추적한다. 씬을 새로 열 때 ID를 새 handle에 연결한다.
  대상이 삭제되거나 유효 범위를 벗어나면 해당 광원은 비춘 빛을 내지 않는다. 다른 객체의 재사용 handle을 추적하지 않는다.
- `followActor: true`는 `spatial.actor`에 같은 offset 규칙으로 연결한다. 같은 광원에 lightBindings와 함께 쓸 수 없다.
  runtime environment capture는 원본 light 배열을 저장하고 파생 위치·활성 순서는 저장하지 않는다.
  객체 연결은 원본 scene의 `lightBindings`로 복구하므로 snapshot은 같은 씬 정의에 복원해야 한다.
- `bloom`: strength 0..4(기본 0.5), radius 0.1..24 CSS px(기본 8), threshold 0..64(기본 1).
  HDR 밝기 임계값 추출 → 최대 32개 위치의 Gaussian 가중 disk gather → 색상 조정/톤 매핑 → HUD 순서다.
  scene target을 재사용하고 추가 render target을 만들지 않는다. 기존 전체 화면 Bloom과 별도이며 WebGPU fallback을 요구하지 않는다.
- `ambientOcclusion`: strength 0..1(기본 0.6), radius 0.1..1000 world units(기본 12), bias 0..100(기본 0.2).
  깊이로 view-space 위치/법선을 복원하고 인접 접촉을 어둡게 한다. 법선 4곳+접촉 12곳, 총 16개 위치로 제한하며
  화면 반경은 최대 64 target px다. 배경/HUD는 제외한다. 화면에 없는 occluder와 숨은 다층 표면은 복원하지 않으며
  조명이 합성된 scene 색에 적용하는 근사 효과다. Bloom을 더하기 전에 적용한다.
- 두 효과는 속성을 생략하면 꺼진다. strength 0일 때 sample loop를 생략한다. pixelArt 해상도와 resize/DPR을 따른다.
  `SpatialRendererStats`의 `authoredLightCount`, `lightCount`, `bloomSampleBudget`, `ambientOcclusionSampleBudget`으로 실제 비용을 확인한다.

새 기능은 environment **v4 numeric512**를 사용한다. 128..135는 Bloom/AO, 136은 광원 budget,
137은 작성 광원 수, 138..141은 원본 shadow index/resolution/bias/normalBias, 144..175는 활성 cone,
192..511은 16×20 원본 light record다. 142..143과 176..191은 reserved 0이다.
기존 12..59는 선택된 최대 4개 light, 2는 remapped shadow slot이다. capture는 원본 값, frame buffer는 파생 값을 반환한다.
기존 v1(80)/v2(112)/v3(128)도 그대로 허용한다. 새 입력은 v4 지원 JS/Wasm을 함께 사용한다.
WebGPU는512-float prefix + 카메라/7 shadow matrix·channel tail·wide Bloom·두 번째 점광원·태양/점광원 PCSS·높이 안개 설정을2,704-byte private uniform에 담는다.
256-byte 정렬 간격은2,816 bytes이며 두 슬롯을 사용한다. native 환경 record와 별도 구조다.
render vertex/flat command ABI와 기존 진행 저장 버전은 변경하지 않는다.

### 선택형 native 광원 전환

`lighting.selection`을 생략하면 기존 순위 교체 정책을 유지한다. 다음 객체를 명시하면 Rust가
simulation step마다 최대4개 슬롯의 선택·fade 이력을 소유한다. shadow owner는 첫 슬롯에 고정한다.

```json
"selection": { "enabled": true, "hysteresis": 0.15, "fadeSeconds": 0.15, "resetDistance": 0 }
```

- `enabled`: 기본 true. false도 작성 값을 보존하며 legacy 선택을 사용한다.
- `hysteresis`: 0..1, 기본0.15. 기존 슬롯의 점수에 `1 + hysteresis`를 곱해 경계 왕복을 완화한다.
- `fadeSeconds`: 0..5초, 기본0.15. 기존 광원 fade-out → 같은 슬롯에서 교체 → 새 광원 fade-in의
  **각 leg** 길이다. 전체 교체는 최대2배 길이며0은 즉시 교체한다. 활성 슬롯 상한을 늘리지 않는다.
- `resetDistance`: camera target의 update당 이동 거리0..1,000,000, 기본0. 0은 자동 cut 감지를 끈다.
  양수 임계값을 넘으면 현재 순위로 즉시 초기화한다. `resetDataSceneSpatialLightSelection()`도 명시적으로 이력을 지운다.

활성 정책은 `intensity × max(R,G,B) / (1 + distance²/radius²)`로 순위를 계산한다. 거리는 camera target 기준이다.
RGB가 모두0이거나 direct `lightMask`가0인 광원, 광원 반경의 AABB가 camera frustum과 전혀 교차하지 않는
광원은 일반 슬롯에서 제외한다. frustum은 pixelArt의 표시 비율·camera snap까지 반영해 simulation seed 전 계산한다.
경계·near/eye plane을 보수적으로 포함하며 구·cone·수신면의
정확한 가시성 판정은 아니다. shadow owner는 기여가 없어도 첫 슬롯 예약을 유지하고 제출 intensity를0으로 한다.
`selection` 생략/disabled의 종전 intensity·거리 순위는 그대로 유지한다.

선택은 simulation pose, 최종 광원 위치는 render interpolation pose를 사용한다. render preview와 반복 build,
pause/zero step은 전환 시간을 진행하지 않는다. point 선택 입력(config·광원·채널·상한·shadow owner)/실제 binding 변경·씬 재시작/해제는 초기화하고,
동일 source·노출/후처리 편집은 전환을 보존한다. global lighting OFF는 이력을 초기화하고 작성 설정을 보존한다.
GPU 장치 복구는 native history를 소유하거나 초기화하지 않는다.

정책을 명시한 source는 **environment v8 numeric580**을 사용한다. 기존0..575와 예약565..575의0을
유지하고576..579에 enabled/hysteresis/fadeSeconds/resetDistance를 추가한다. 구/부분 Wasm은 자산 조회나
씬 변경 전에 거절한다. 환경 수정 patch는 **spatial patch v9**이며 v1..v8 읽기는 유지한다.

활성 정책의 진행 저장은 **Data Scene state v11**의 `progress.spatial.lightSelection`에 native source 서명,
initialized/step/anchor와4개 source/pending/weight/phase 슬롯을 저장한다. global OFF도 초기화된 codec을 저장한다.
정책 disabled/생략과 legacy 문서는 종전 저장 버전을 유지한다. source와 history의 native preflight는 handle 교체 전에
수행하며 normal/combat motion을 단일 native transaction으로 복원한다. 서명을 JS에서 재계산하지 않는다.

`SpatialEnvironmentBufferView.lightSelection`은 optional borrowed v1/stride6이며 authored source당24-byte 행이다.
`words`와 `values`는 같은 메모리다. source/slot/reason/flags는 u32이며 slot 없음은0xffffffff,
score/weight는 마지막2개 f32다. reason은 active1/in2/out3/retained4/budget5/missing6/no-contribution7/OFF8/position9/pending10,
사유7은 intensity0·RGB0·direct mask0·frustum 밖을 포함한다.
flags는 pinned1/retained2/preview4/pending8이다. retained는 pause 등으로 유지된 집합도 포함한다.
매 frame 다시 읽고 지연 소비 전에 소유 복사한다. 정책 disabled/작성 광원0개는 행을 생략할 수 있다.
GPU target/pass·shader loop 상한은 늘지 않는다. 실제 양 backend 전환 픽셀·버퍼·복구와 통계는 전용 smoke로 검증하며,
실게임·실기기는 전체 개발 완료 뒤 진행한다.

`SpatialRendererStats`는 `authoredLightCount`와 packed `lightCount` 외에
`contributingLightCount`를 기록한다. 이는 선택된 행의 intensity·색·direct mask가 모두 nonzero라는 뜻이며
각 수신면이나 화면 pixel의 실제 가시성을 뜻하지 않는다. v8 진단이 있을 때만 `pendingLightCount`,
`retainedLightCount`, `fadingLightCount`, `culledLightCount`, `droppedLightCount`, `disabledLightCount`를 기록한다.
culled는 missing/no-contribution/position 사유6/7/9, dropped는 budget 사유5, disabled는 OFF 사유8이다.
pending/retained는 flags8/2, fading은 사유2/3을 세므로 서로 겹칠 수 있으며, 이 값들은 source의 partition이 아니다.
구 policy/core의 상세 값은 undefined이며0으로 추정하지 않는다.

뷰어는 **보기 → 조명**에서 분위기(낮/노을/밤/실내), 품질(낮음/균형/높음), 활성 광원 수와
효과를 조절한다. 품질은 활성 1/2/4개, 그림자 128/512/1024, hard/PCF3를 적용하며 낮음은 추가 효과를 끈다.
분위기는 기존 광원 배치·연결을 보존한다. `광원 조작 표시`를 켜면 아이콘 드래그로 이동하고 선택 후 높이/반경을 조절한다.
화살표는 1 단위, Shift+화살표는 10 단위이며 Esc는 드래그 전체를 취소한다. 한 드래그는 한 Undo로 복원한다.
`광원 연결`은 연결 전 위치를 보존하도록 offset을 바꾼다. 연결 해제·광원 삭제 시 남은 index도 정리한다.
attachment 자식에 연결한 광원도 상위 몸체 위치·높이·회전을 반영한 anchor를 사용한다. 광원 자체의 offset은 계속 world-axis 기준이다.
객체나 지형을 다시 선택하면 광원 조작 도구를 숨긴다. 키보드 조절은 좌표·반경의 허용 한계에서 멈춘다.
scene-wide spatial patch v6의 `setEnvironment.changes.lightBindings`로 환경과 연결을 함께 저장/복원한다.
마을 예제는 가로등 5개에 광원이 연결돼 있으며 밤 프리셋으로 비교할 수 있다.


## 공간 오디오

`/core`의 `AudioManager`와 `createSpatialAudioScene`은 거리·방향에 따른 SFX와 반복 환경음을 지원한다.
게임 `(x,y,elevation)`을 Web Audio `(x,elevation,-y)`로 변환하며, 개체 listener/source는 native pose를
최대 65개씩 묶어 읽는다. game camera listener는 표시 frame의 eye/target 방향을 따른다.
층 번호는 추가 거리나 차폐로 사용하지 않고 실제 elevation 차이로 감쇠한다. 설정·해제·복원 후 rebind와
Panner 미지원 fallback은 [공간 오디오 사용 계약](public-api/core.md#공간-오디오)을 따른다.


## 정적 모델 제출 최적화와 실게임 품질

개발 소스 loader는 인접한 동일 재질 primitive를 합쳐 triangle/material 순서를 유지하면서 draw를 줄인다.
원래 primitive가 32개를 초과할 때의 material batching 계약과 resource/geometry 상한은 유지한다.
`contentId`는 원본 bytes의 식별자이며 파생 primitiveCount가 과거 빌드와 항상 같다는 뜻은 아니다.
원본 bounds·삼각형·alpha/normal/emissive·picking 계약은 유지한다.

공식 마을의 원본 기반 LOD 후보·효과·전투·오디오·경사 이동·checkpoint 비교는
[실게임 품질 검증](../development/quality/smoke-check.md#실제-마을-성능과-lod-외형)을 따른다.
후보의 삼각형 감소만으로 FPS 개선을 주장하거나 기본 마을 모델을 교체하지 않는다.
장치 손실의 명시적 복구는 [WebGPU 수명 계약](public-api/labs.md#webgpu-장치-수명과-복구)을 따른다.

## 이동 보행면·승강 발판

`spatial.movingPlatforms`는 native HD-2D support의 위치·높이를 왕복 이동시킨다.

```json
"movingPlatforms": [
  { "surfaceId": "lift", "offsetElevation": 32, "durationSeconds": 2 },
  { "surfaceId": "bridge", "offsetX": 48, "durationSeconds": 3 }
]
```

`durationSeconds`는 편도 시간(0.05~3600초), offset은 authored 위치에서의
변위다. 최대 16개, 서로 다른 flat walkable surface만 허용한다. surface ID,
배열 순서, material 및 **floorId는 유지**한다. ramp, 회전 이동, 명시적 층 간
connection에 연결된 이동면은 지원하지 않는다. 보행면의 수평 이동·승강을
위한 기능이며 범용 3D rigid solver가 아니다.

접지한 캐릭터는 지지점에서 발판의 이동을 따르고, 보행면을 벗어나면 운반이 끝난다.
경로의 매듭마다 물리 스텝을 나누며, 한 틱 안에 왕복하고 같은 발판에 접지하면 운반을 기록한다.
발판과 탑승자의 이동을 하나의 묶음으로 검사한다. 외부 콜라이더가 막으면 묶음은 막힌 구간의
시작 자세에 머문다. 틱에 구간이 하나면 틱 시작 자세다. 다음 틱은 멈춘 경로 시점부터 이어진다.
탑승자의 자체 보행은 정지한 발판 위에서 계속 적용된다. 이동 구간 검사에서 모서리 부근은
보수적으로 정지할 수 있다.
층 변경은 자동 추론하지 않는다.

레거시 물리에서는 활성 운동학적 AABB 바디의 중심·층·발 높이로 탑승자를 판정한다. 이 경로의
한도는 발판당 탑승자 256명과 이동 분할 64회이며, 한도를 넘으면 정지한다.
`dataSceneMovingPlatformStats()`는 마지막 step의 `carriedBodies`,
`blockedPlatforms`를 돌려준다. pause 시 발판도 멈춘다. 지형 GPU mesh와
navigation revision은 이동이 있는 step에 한 번 갱신하고, collision layer는
변경된 surface만 갱신한다. navigation 경로는 이동 지형에 맞춰 무효화한다.

Data Scene state **v10**은 발판별 phase를 `progress.spatial.movingPlatforms`
sidecar에 저장한다. 기존 entity pose 8값 stride는 유지하며 authored kinematic
비시각 body도 저장한다. 복원은 이동된 terrain에서 support를 먼저 검증한 후
phase·body pose·camera를 함께 적용한다. 손상된 ID/phase는 scene 교체 전에
거부한다. 기존 v2~v9 저장은 계속 지원하며 발판 없는 scene은 기존 저장 버전을
사용한다. Runtime terrain revision과 저장용 configuration revision을 분리하여
정상 발판 이동 때문에 저장이 막히지 않는다.
`clearDataSceneSpatial()`로 공간 모드를 해제한 뒤에도 저장·복원할 수 있다.
이때 `camera: null`로 비활성 상태를 기록하고 발판 phase와 공간 pose는 생략한다.
공간 모드가 활성인 저장에서 phase가 누락되거나, 비활성 저장에 phase가 포함되면 거부한다.

`examples/data-scene-native/moving-platforms.mjs`의
`startMovingPlatformScene(canvas)`은 승강 바닥과 이동 다리를 함께 체험하는
예제다. 기존 spatial recipe의 `save()`/`restore()`도 사용할 수 있다.

## Spatial 독립 수신 mask · 개발 소스

`spatial.terrain[]`, `spatial.billboards[id]`, `spatial.models[id]`의 선택형
`lightMask`·`shadowMask`는 정수0..255이며 생략하면255다. 점광원
`environment.lighting.lights[]`와 태양 `lighting.directional`에도 같은 필드를 지정한다.
수신면과 광원의 `lightMask` 교집합이0이면 해당 직접광의 diffuse·GGX 반사를 생략한다.
`shadowMask` 교집합이0이면 그 광원의 그림자 감쇠만 생략한다. 환경광·반구광·발광은 유지한다.
기존 `castShadow`·`receiveShadow`는 계속 독립적으로 작동하며 수신 mask로 caster를 제거하지 않는다.
비표시 `render:false` 지형에는 기본255만 허용한다. 생성 glyph·particle·projectile은255/255를 사용한다.

```json
{
  "lightMask": 1,
  "shadowMask": 0
}
```

이 설정은 채널1 직접광을 받고 그림자 감쇠를 건너뛴다. 광원 mask와 수신 mask를 함께 작성한다.
공간 patch **v8**은 두 필드의 객체 변경과 mask가 포함된 `setEnvironment`를 저장한다.
기존 v1..v7 patch 읽기는 유지하고 구 버전 patch의 새 필드는 거절한다.
Undo/Redo·JSON 재적용·진행 복원은 명시적0을 보존한다. Authoring envelope는 기존 v1이다.

광원 mask가 있는 환경은 **v7 numeric576**을 사용한다. 기존0..543 prefix와 v6 composition은 유지한다.
544는 sun,545..548은 선택된4개,549..564는 작성된16개 광원의 채널이며 각 값은
정확한 정수 `lightMask | (shadowMask << 8)`이다.565..575는 예약0이다.
Rust가 실제 선택 순서에 따라 채널을 함께 옮긴다. v7 OFF는 원본 광원·채널을 저장하되 표시 복사본의
활성 광원·그림자를 비운다. raw capture를 decode하면 생략한 채널은255로 정규화될 수 있다.
원본 JSON은 생략 여부도 보존한다. 기존 v1..v6 입력은 이전 길이와 동작을 유지한다.
구 Wasm에서 새 mask를 요청하면 자산 조회·scene 변경 전에 거절한다. JS/Wasm을 함께 교체한다.

`SpatialRenderBufferView.receiverMasks`는 `/core`의 선택형 `SpatialReceiverMaskBufferView`다.
`{version:1,stride:2,terrain,billboards,models}`의 Uint32Array에8-byte pair를 담는다.
지형은 비표시 proxy 슬롯을 포함한 전체 surface, billboard는 실제 출력 quad, model은 ModelDraw 순서다.
전체 기본값인 stream은 빈 배열이며 모든 stream이 비었으면 view를 생략한다.
다음 Wasm 호출·memory growth 전에 소비하고 deferred callback은 소유 복사한다.
기존44-byte vertex·8-byte material·80-byte ModelDraw와 reserved0은 유지한다.

WebGL2는 draw uniform을 사용하고 WebGPU는 고유한 수신 pair를256-byte 간격의 동적 uniform 테이블로 공유한다.
기본/OFF에는 새 테이블을 만들지 않는다. 테이블은 따뜻한 재사용을 위해 비활성 뒤에도 유지하며
최대65,536 pair/16 MiB다. 환경 uniform은2,992-byte record2개를3,072-byte 간격(총6,144B)으로 둔다.
수신 mask만으로 target·합성 pass·shadow pass를 추가하지 않는다. 서로 다른 mask는 color batch/instancing을 나눌 수 있다.
회귀 범위와 실기기 검증의 구분은 [품질 검사](../development/quality/smoke-check.md#spatial-독립-수신-mask-회귀)를 따른다.


### 선택형 넓은 HDR Bloom (개발 소스)

기존 `bloom`은32-tap gather를 유지한다. 넓은 halo는 `composition: "separated"`에서 명시적으로 선택한다.

```json
{
  "composition": "separated",
  "bloom": { "mode": "wide", "quality": "balanced", "radius": 64, "threshold": 1, "strength": 0.5 }
}
```

wide의 기본값은 quality `balanced`, radius48 CSS pixels, threshold1, strength0.5다.
radius는0.1..96이며 기존 gather의0.1..24 범위는 그대로다. strength0..4와 threshold0..64를 사용한다.
mode 생략은 gather이며 quality는 wide에서만 허용한다. wide를 legacy composition에 붙이면 거절한다.

threshold는 **AO/fog/DOF 이후·노출 전 scene-linear HDR의 RGB 최대 채널**에 적용한다.
각 source texel의 `color × max(peak-threshold,0)/max(peak,epsilon)`을 구한 뒤 평균하므로
작은 밝은 물체를 먼저 평균해 threshold 아래로 없애지 않는다. 전체 밝기 기반이며 emission도 포함한다.
노출·tone mapping·색 보정·최종 sRGB 변환과 HUD는 Bloom 뒤다. 별도 emissive-only 입력은 제공하지 않는다.

low는4배, balanced/high는2배 box prefilter로 시작한다. 반경이 kernel 범위를 넘으면2배 downsample을
추가해 큰 sample stride의 구멍을 피한다. 마지막 해상도에서 low/balanced9-tap, high17-tap의
정규화된 가로·세로 Gaussian blur(tap당2-load 보간)와4-load bilinear 합성을 수행한다. source pixel grid를 보존해
홀수 extent의 padding을 이미지 전체로 늘리지 않는다. 경계는 clamp-to-edge다.
coarse prefilter·upsample 근사이므로 작은 물체와 경계의 halo는 품질에 따라 달라진다.
pixelArt는 내부 해상도에서 계산하고 wide 합성 좌표도 해당 pixel 중심에 고정해 nearest 확대를 유지한다.

strength0 또는 mode 생략은 **추가 wide target/pass0**이다. 사용했던 pipeline·uniform buffer는
renderer destroy/recovery까지 재사용할 수 있다. 품질/해상도/OFF 변경은 불필요한 target을 회수한다.
WebGPU는 첫 사용에4 KiB stage uniform buffer를 만들고 활성 합성마다 갱신하며, warm geometry/upload0과
모든 uniform 업로드0을 같은 의미로 해석하지 않는다. 생성/쓰기 실패 재시도와 비동기 GPU 실패 후 복구를 검증한다.

wide source는 **environment v9 numeric584**다. 기존0..579를 보존하고580mode,581기본 downsample,
582kernel 반경,583selection 존재 bit를 추가한다. bit583은 생략과 disabled+모든 설정0을 구분한다.
기존 v8의580 길이는 종전 selection 존재 의미를 유지한다. 광원 전환 이력·서명은 Bloom 품질 편집과 독립이다.
구 core는 cold `spatial_wide_bloom_abi_version` capability 검사로 자산 조회/씬 변경 전에 거절한다.
환경 patch는 **spatial patch10**, wide를 포함한 문서/진행 저장은 **Data Scene state12**다.
구 patch/저장에 새 mode를 넣은 downgrade는 거절하며 기존 v1..v8 환경과 저장 버전은 유지한다.

`SpatialRendererStats.bloomDrawCalls`, `bloomTextureBytes`, `bloomTexelFetchBudget`는 한 spatial 제출의
추가 draw·알려진 target texel 저장량·texture-load 작업 상한이다. `bloomSampleBudget`은 최대 단일 pass의 pixel당 texture load 수이며
다중 해상도 전체 비용은 texel budget과 함께 읽는다. gather는 별도 draw/target0·최대32 samples다.
`RendererStats.spatialBloomDrawCalls`/`spatialBloomTexelFetchBudget`는 begun frame의 모든 packet을 합산하고,
`spatialBloomTextureBytes`는 그 frame의 spatial 제출에서 관찰한 wide target bytes의 peak다. HUD 뒤에도 보존하고 다음 `render()`에 초기화한다.
같은 이름의 DebugOverlay/profiler/frame trace와 선택형 max budget에 전달한다.
frame/window에 미측정 값이 있으면 설정한 budget은 `missingMetric`이며0으로 채우지 않는다.
이 상한은 실제 GPU 시간·VRAM·texture cache miss 측정값이 아니다.

128×128 scene/output, radius64·threshold1·strength1의 자동 fixture에서 사용하는 예산은 다음과 같다.
실게임·실기기의 ms/FPS 예산은 전체 개발 후 검증한다.

| 품질 | DPR | 추가 draw | target bytes | texture-load budget |
| --- | --- | --- | --- | --- |
| low | 1 | 5 | 11,264 | 85,504 |
| balanced | 1 | 6 | 44,032 | 89,600 |
| high | 1 | 5 | 45,056 | 104,448 |
| low | 2 | 6 | 44,032 | 335,360 |
| balanced | 2 | 7 | 175,104 | 351,744 |
| high | 2 | 6 | 176,128 | 366,592 |

동일 fixture의 gather radius24는 별도 target/draw0·DPR1 texture-load budget524,288이다.
넓은 halo는 추가 pass/target으로 품질을 높이면서 full-resolution gather보다 load 작업을 줄인다.
반경·extent·DPR에 따라 chain 길이가 바뀌므로 품질 이름만으로 draw 수의 순서를 가정하지 않는다.

### 선택형 다중 점광원 그림자

개발 소스의 `SpatialLightingSpec.pointShadows?: readonly SpatialPointShadowSpec[]`는
1~2개 점광원의 독립적인 전방향 그림자를 지정한다. 기본 단일 `lighting.shadows`와 동시에 지정할 수 없다.

```ts
engine.setDataSceneSpatialEnvironment({ lighting: {
  lights: [
    { position: { x: -64, y: 0, elevation: 80 }, radius: 320, color: [1, 0, 0] },
    { position: { x: 64, y: 0, elevation: 80 }, radius: 320, color: [0, 0, 1] },
  ],
  pointShadows: [
    { lightIndex: 0, resolution: 128, bias: 0.02 },
    { lightIndex: 1, resolution: 256, bias: 0.03, normalBias: 0.1 },
  ],
  shadowFilter: "pcf3",
} });
```

각 항목의 `lightIndex`는0~15의 유효한 authored light를 중복 없이 참조한다.
`resolution`은128/256/512/1024(기본256), `bias`·`normalBias`는 world 단위0~10(기본0.05/0)이다.
`maxActiveLights`는 그림자 광원 수 이상이어야 한다. 배열 순서대로 native render slot0/1을 먼저 점유하며,
남은 슬롯은 기존 순위 또는 hysteresis/fade 정책을 따른다. authored16/active4 상한은 유지한다.
두 owner 모두 기존 추적·light/shadow 수신 mask·hard/PCF3·cast/receive·cutout·모델을 사용한다.
그림자는 해당 광원의 직접광·specular에만 적용하며 다른 광원·ambient·hemisphere·emission은 보존한다.
방향광 그림자와도 함께 사용할 수 있다. 별도 설정이 없는 기존 단일 그림자 동작은 유지한다.

새 source는 **environment v10/592 floats**, patch는 **spatial patch11**, 문서/진행 저장은 **Data Scene state13**이다.
0~583 기존 prefix를 유지하고584~587에 두 번째 authored source/resolution/bias/normalBias,
588에 두 번째 render slot, 589에 새 source mode 표식1을 둔다.590~591은 reserved0이다.
wide Bloom이 없으면580~582는0이며583은 선택 정책의 존재를 보존한다.
기존 source v1~v9·patch1~10·state2~12를 계속 읽는다. 새 기능을 구 core에 적용하면 OFF source나
progress-only override도 자산 조회·씬 변경 전에 명시적으로 거절한다.

첫 큐브의 face0~5와 sun face6을 유지하고 두 번째 큐브는 face7~12를 사용한다.
행렬은 첫 큐브6개·두 번째 큐브6개·마지막 sun1개 순서로 압축한다.
80-byte **model ABI v2**는 기존 metadata/matrix 크기를 유지하며 두 번째 큐브 가시성을 bits8~13으로 추가한다.
기존 camera0/첫 큐브1~6/sun7과 model ABI v1은 유지한다. v2 모델은 환경 v10 또는 v11과 함께 읽어야 한다.
`dataSceneSpatialModelDrawSnapshot`은 마지막 프레임의 owned 변환·camera 가시성을 반환하며,
다중 그림자를 해제한 직후 다음 프레임이 재생성되기 전에도 조회할 수 있다.

광원당6면이므로 두 큐브가 갱신되면12 shadow pass, sun까지 갱신되면13 pass다.
양 backend의 depth 저장을 보수적4-byte texel로 계측하며 최대1024 해상도 두 큐브는48 MiB다.
HDR/태양 자원은 별도다. 정적 shadow set의 warm frame은 shadow draw/upload0을 유지한다.
첫 큐브·두 번째 큐브·sun은 독립 GPU 결과 cache를 사용한다. 점광원 위치/반경·행렬·해상도가 바뀌면 해당6면,
태양 행렬·해상도가 바뀌면 해당1면만 갱신한다. sun 추가/제거도 다른 큐브를 다시 그리지 않는다.
model의 face membership·pose·LOD/contentId는 그 model을 제출하는 map을 무효화한다.
공통 terrain stream/길이/revision·caster revision·alpha texture 변경은 활성 map 전체를 보수적으로 갱신한다.
bias/normalBias/filter는 저장된 depth를 바꾸지 않아 sampling 설정만 갱신한다.
`shadowCacheHit`은 활성 map 모두가 재사용됐을 때만 true다. 부분 재사용은 false이며 실제 갱신 면 수를 `shadowPassCount`로 확인한다.
준비 전에 갱신할 map을 무효화하고 선택된 map 전체가 성공한 뒤만 cache를 확정한다.
WebGPU는 queue 제출 뒤에 확정하며, 실패/미제출 시 다른 정상 map의 cache는 유지한다.
map별 model metadata는 backend당 고정221,184 bytes로 이전보다144 KiB CPU 메모리가 늘어난다.
GPU target/instance scratch 상한과 공개 source·ABI·저장 형식은 바꾸지 않는다.
단일 항목/legacy에서는 두 번째 cube target을 만들지 않으며 OFF/clear/destroy에서는 회수한다.
`shadowPassCount`·draw/triangle/upload와 `effectTextureBytes`에 실제 비용을 포함한다. GPU ms/FPS 보장을 뜻하지 않는다.

Ferrum2D Studio의 Point Shadows는 광원별로 켤 수 있다. 두 번째를 켜면 기존 설정을 보존해 `pointShadows`로 전환하고,
세 번째는 선택을 제한한다. 광원 삭제 시 참조 인덱스를 보정하며 Undo/Redo로 복원한다.
Low 품질도 지정된 그림자 광원 2개를 유지하고 두 큐브를128 해상도로 낮춘다.

## 선택형 태양광 PCSS

`lighting.directional.shadows.pcss`를 지정하면 태양광에 거리별 반그림자를 적용한다.
물체와 수신면이 가까우면 경계가 선명하고 떨어질수록 넓어진다. 생략하면 기존
`lighting.shadowFilter`의 hard/PCF3를 사용한다. 점광원도 별도 PCSS override가 없으면 해당 공통 필터를 사용한다.
공개 타입 `SpatialSunPcssSpec`은 root/core/authoring에서 제공한다.

```ts
engine.setDataSceneSpatialEnvironment({
  lighting: {
    lights: [],
    shadowFilter: "pcf3",
    directional: {
      direction: { x: 0.3, y: -0.4, elevation: 1 },
      shadows: {
        resolution: 512, extent: 192, distance: 400,
        pcss: { angularRadius: 0.5, maxRadiusTexels: 16 },
      },
    },
  },
});
```

| 설정 | 범위·기본값 | 의미 |
| --- | --- | --- |
| `pcss` | 선택 object | 존재하면 태양 PCSS 활성. 빈 object도 기본값으로 활성 |
| `angularRadius` | 도 단위0~5, 기본0.5 | 광원의 각반경.0은 hard 태양 그림자 |
| `maxRadiusTexels` | shadow-map texel 단위1~32, 기본16 | 탐색·필터 반경의 공통 상한 |

각도/반경은 유한한 수만 허용한다. 공통 `shadowFilter: "pcss"`는 지원하지 않는다.
조명 OFF 상태도 작성한 PCSS 값을 보존한다. 필터 활성/각도/반경만 바꾸면 깊이 맵을 다시 그리지 않는다.
해상도·태양 방향·고정 중심/카메라 추적·caster가 바뀌면 기존 cache 규칙에 따라 갱신한다.
작성 JSON/API로 설정하며 전용 UI는 추가하지 않는다. Studio의 품질 preset은 태양 해상도를 바꾸고,
명시적으로 작성한 PCSS override는 보존한다. hard/PCF3로 되돌리려면 `pcss`를 제거한다.

WebGL2·WebGPU 모두 기존 태양 depth map을 사용한다. blocker 탐색16회 뒤 평균 깊이 차이로
반경을 구하고 최대32회 PCF 비교를 수행한다. 수신 query당 최대48 depth fetch이며,
각도0은1회, blocker가 없으면16회, 반경0.5 texel 미만이면 탐색+hard 비교17회다.
추가 target/pass/texture나 프레임별 noise는 없다. CPU 샘플 배열은 모듈 초기화 때 한 번 만들고
두 shader 언어에 같은 좌표를 제공한다. 기존 geometric-normal receiver-plane 보정과 bias/normalBias를
탐색·필터 모두에 적용한다. 유한 맵 밖 샘플은 lit로 처리하며 기존 map-edge fade를 유지한다.

반경은 `평균 깊이 차이 × tan(각반경)`을 world→texel로 변환한 근삿값이다.
최대 반경 제한 때문에 큰 각도/높은 해상도에서는 기대한 world-space 번짐보다 좁아질 수 있다.
고정된 적은 샘플은 매우 얇거나 복잡한 겹침에서 모든 blocker를 찾는 것을 보장하지 않는다.
넓은 그림자의 품질은 실제 씬에서 확인해야 하며 GPU ms/FPS는 별도 측정 대상이다.
이 태양 옵션은 점광원 필터를 바꾸지 않으며 cascade, 무한 태양 범위, temporal accumulation은 포함하지 않는다.
알고리즘의 탐색·반경 추정·필터 단계는 [NVIDIA PCSS 설명](https://developer.download.nvidia.com/shaderlibrary/docs/shadow_PCSS.pdf)을 참고하고,
이 구현은 엔진의 orthographic 태양 맵에 맞춰 각반경과 고정 비용 상한을 사용한다.

PCSS source는 **environment v11/600 floats**, **spatial patch12**, **Data Scene state14**를 사용한다.
0~591 prefix는 유지한다.592는 활성1,593은 각반경,594는 최대 texel 반경,595~599는 reserved0이다.
v11에서 `pointShadows`가 없으면584~591은 모두0이며 legacy `shadows`와도 함께 쓸 수 있다.
명시적 `pointShadows`가 있으면 기존589=1 표식과 두 owner 계약을 유지한다.583은 선택 정책 존재를 나타낸다.
OFF render copy는592~599를0으로 만들고 authored source는 보존한다.
v11의 model ABI는 기존80-byte v2이며 태양 face6·마지막 행렬 위치는 같다.
기존 환경v1~v10·patch1~11·state2~13은 계속 읽는다. 새 기능은 cold capability
`spatial_sun_pcss_abi_version() === 1`로 확인하며 구 core에서는 OFF/progress-only 입력도
자산 준비와 씬 변경 전에 거절한다.

## 선택형 점광원 PCSS

`lighting.shadows.pcss` 또는 `lighting.pointShadows[i].pcss`는 각 점광원 그림자에
접촉 경화 필터를 적용한다. 물체와 수신면이 가까우면 선명하고 떨어지면 번짐이 넓어진다.
최대 두 owner에 서로 다른 값을 쓸 수 있으며 태양 PCSS와도 함께 사용한다.
생략한 owner는 기존 공통 `shadowFilter`의 hard/PCF3를 그대로 사용한다.
공개 타입 `SpatialPointPcssSpec`은 root/core/authoring에서 제공한다.

```ts
engine.setDataSceneSpatialEnvironment({
  lighting: {
    lights: [
      { position: { x: -40, y: 0, elevation: 100 }, radius: 300 },
      { position: { x: 40, y: 0, elevation: 80 }, radius: 240 },
    ],
    shadowFilter: "pcf3",
    pointShadows: [
      { lightIndex: 0, resolution: 512, pcss: { sourceRadius: 4, maxRadiusTexels: 16 } },
      { lightIndex: 1, resolution: 256, pcss: { sourceRadius: 2, maxRadiusTexels: 8 } },
    ],
  },
});
```

| 필드 | 범위·기본값 | 의미 |
| --- | --- | --- |
| `pcss` | 선택 object | 빈 object도 기본값으로 활성. 제거하면 공통 필터로 복귀 |
| `sourceRadius` | world 단위 0~1000, 기본 1 | 그림자 필터의 광원 반지름. 0은 hard 그림자 |
| `maxRadiusTexels` | 1~32, 기본 16 | 탐색·필터 tangent disk의 반경 상한. 분수 허용 |

반경 단위는 큐브 면 중심의 texel을 기준으로 하며 방향 공간의 기울기는 `2 × 반경 / 해상도`다.
큐브 가장자리에서는 투영 때문에 실제 면 texel 간격과 다르다. 각 tap은 방향에서 면과 texel 중심을
다시 선택하므로 면을 넘는 필터도 같은 radial depth 계약으로 비교한다.
`sourceRadius`는 기존 점광원의 조도·감쇠·영향 반경·spot cone이나 발광 mesh를 변경하지 않는다.
모든 숫자는 유한 범위로 검증한다. 기존 `shadows`와 `pointShadows`의 동시 작성은 계속 거절한다.

WebGL2/WebGPU 모두 기존 depth cube를 사용한다. 탐색 16회 뒤 receiver-plane으로 보정한
blocker/receiver 거리 비율을 평균하고, `sourceRadius × (수신 거리 - blocker 거리) / blocker 거리`를
방향 공간으로 환산해 최대 32회 PCF 비교를 수행한다. 탐색은 기존 cube near plane과 최대 반경으로
제한한다. 두 backend는 같은 고정 disk와 면 선택 규칙을 사용하며 프레임별 noise는 없다.
기존 geometric-normal receiver-plane 보정·bias·normalBias를 탐색과 필터 모두에 적용한다.
알고리즘의 단계와 거리 비율은 [NVIDIA PCSS 설명](https://developer.download.nvidia.com/assets/gamedev/docs/PCSS_Integration.pdf)을
참고하며 이 구현은 radial cube depth와 제한된 샘플 수를 사용한다.

점광원 query당 최대 48 depth fetch다. 반지름 0은 1회, blocker가 없으면 16회,
필터 반경이 기준 0.5 texel 미만이면 탐색과 hard 비교를 합쳐 17회다.
두 점광원과 태양이 모두 PCSS이면 모두를 수신하는 fragment에서 총 최대 144회다.
이는 샘플 수 상한이며 GPU ms/FPS 예산이 아니다. 추가 target·depth pass·texture를 만들지 않고,
필터 존재·광원 반지름·상한만 바꾸면 기존 깊이 맵을 재사용한다. 광원 위치·영향 반경·해상도·caster 변경은
기존 map별 무효화 규칙을 따른다.

큰 광원·얇거나 복잡한 blocker·가까운 광원·곡면에서는 고정 샘플과 단일 수신 평면의 근사 한계가 있다.
cap이 걸리면 기대한 world-space 번짐보다 좁을 수 있다. 해상도·반경 설정과 실제 게임에서의 품질·성능을
함께 확인한다. area-light 조도 적분, temporal accumulation, 3개 이상 shadow owner는 포함하지 않는다.
작성은 JSON/API로 하며 전용 UI는 추가하지 않는다. 저장/복원·Undo/Redo와 조명 OFF에서도 설정을 보존한다.
배열형 `pointShadows`도 legacy 단일 설정과 같은 authored billboard 1024개 및 보수적 face texture batch
64개 예산을 작성/활성화 전에 검사한다. PCSS 생략 여부와 무관하며 한도 초과를 native 설정 실패까지 미루지 않는다.

점광원 PCSS source는 **environment v12/608 floats**, **spatial patch13**, **Data Scene state15**다.
0~599 prefix는 유지한다. 600~603은 첫 owner, 604~607은 두 번째 owner의
`[활성, sourceRadius, maxRadiusTexels, reserved0]`다. 생략한 record는 모두 0이다.
OFF render copy는 두 record를 0으로 만들고 authored source는 유지한다. 첫 owner는 legacy 단일
`shadows` 또는 `pointShadows[0]`이며 두 번째 record는 실제 두 번째 owner가 있을 때만 활성화한다.
태양 PCSS가 없는 v12도 592~599는 0이다. 기존 model80-byte v2, face ID, 깊이 행렬 순서는 그대로다.
기존 environment v1~v11·patch1~12·state2~14를 계속 읽는다. 새 문서 또는 진행 값에 PCSS가 있을 때만
state15를 생성하며 outer snapshot은 계속 v2다. cold capability `spatial_point_pcss_abi_version() === 1`이
없는 core에서는 OFF/progress-only 입력도 자산 준비와 native mutation 전에 거절한다.

## 선택형 높이 안개

`environment.fog.height`는 낮은 곳에 짙고 높은 곳에 옅은 안개를 만든다.
`height`를 생략하면 기존 `start`~`end` 선형 거리 안개를 그대로 사용한다.
공개 타입 `SpatialHeightFogSpec`은 root/core/authoring에서 제공한다.

```ts
engine.setDataSceneSpatialEnvironment({
  composition: "separated",
  fog: {
    color: [0.55, 0.65, 0.75],
    start: 20,
    end: 500,
    height: { baseHeight: 0, density: 0.01, falloff: 0.02 },
  },
});
```

| 필드 | 범위·기본값 | 의미 |
| --- | --- | --- |
| `height` | 선택 object | `{}`도 기본값으로 활성. 제거하면 선형 거리 안개로 복귀 |
| `baseHeight` | world elevation -1,000,000~1,000,000, 기본 0 | 이 높이 이하는 일정한 밀도 |
| `density` | world 단위당 0~10, 기본 0.01 | 기준 높이의 소광 계수. 0이면 안개 혼합 없음 |
| `falloff` | world 단위당 0~10, 기본 0.02 | 기준 높이 위의 지수 감쇠율. 0이면 모든 높이에서 같은 밀도 |

밀도는 `density × exp(-falloff × max(elevation - baseHeight, 0))`다.
시선 구간의 밀도 적분값을 `τ`라 할 때 안개 혼합률은 `1 - exp(-τ)`다.
원근 카메라는 눈에서 수신면까지, 직교 카메라는 각 픽셀의 카메라 평면에서 수신면까지 적분한다.
기준 높이를 가로지르는 시선과 수평 시선도 처리한다. 빈 object와 명시적 기본값의 결과는 같다.

높이 모드에서 **`start`/`end`는 카메라 view-depth로 제한한 적분 구간**이다.
`start` 앞에는 안개가 없고 `end` 이후에는 추가로 적분하지 않는다.
기존 선형 모드와 달리 `end`에서 반드시 완전히 불투명해지지는 않는다.
수신면까지의 실제 시선 길이를 사용하므로 원근 화면 가장자리와 중앙은 같은 depth에서도 다를 수 있다.
`color`는 기존 안개와 같은 선형 RGB이며, 최종 표시 변환 전에 합성한다.
`lighting.enabled: false`에서도 안개는 독립적으로 적용된다.

WebGL2/WebGPU는 같은 해석적 적분을 사용한다. ray march, 추가 texture fetch, 별도 안개 target/pass는 없다.
기존 거리 안개의 HDR 합성 경로를 재사용하므로 효과 전체를 끈 화면과는 target·MSAA 처리에 따른
경계 픽셀 차이가 있을 수 있다. separated AO를 쓰면 AO resolve 뒤에 한 번 적용하고 DOF/Bloom보다 앞에 둔다.
pixelArt의 표시 카메라·가상 해상도를 사용하며 HUD와 전역 후처리의 기존 적용 범위는 유지한다.
광원에 반응하는 산란, 그림자 진 안개, light shaft, 지역 volume/noise, volumetric froxel은 포함하지 않는다.

높이 안개 source는 **environment v13/616 floats**, **spatial patch14**, **Data Scene state16**이다.
기존 0~607 prefix는 보존하고 608~611은 `[활성, baseHeight, density, falloff]`, 612~615는 reserved 0이다.
비활성 tail은 모두 0이며 활성 tail에는 기존 fog flag가 필요하다. 조명 OFF render copy도 안개 tail은 보존한다.
기존 environment v1~v12·patch1~13·state2~15를 계속 읽는다. 높이 설정이 문서 또는 진행 값에 있을 때만
state16을 생성하며 outer snapshot은 v2다. 저장/복원·Undo/Redo는 선택 여부와 값을 보존한다.
cold capability `spatial_height_fog_abi_version() === 1`이 없는 core는 밀도 0·progress-only 입력도
자산 준비와 native mutation 전에 거절한다.

## 선택형 태양광 빛줄기

`environment.lightShafts`는 화면의 시선을 따라 태양광이 보이는 구간의 산란을 적분하는 선택 효과다.
`composition:"separated"`와 `lighting.directional.shadows`가 필요하다. 원근·직교 카메라,
WebGL2·WebGPU에서 같은 계약을 사용한다. 공개 `SpatialLightShaftSpec`는 root/core/authoring에서 제공한다.

```ts
const environment = {
  composition: "separated",
  lighting: {
    lights: [],
    directional: {
      direction: { x: 0.5, y: -1, elevation: 2 },
      color: [1, 0.9, 0.7], intensity: 1,
      shadows: { resolution: 512, extent: 300, distance: 500 },
    },
  },
  lightShafts: {
    intensity: 0.5, color: [1, 1, 1], density: 0.01,
    maxDistance: 200, anisotropy: 0, quality: "balanced",
  },
} satisfies SpatialEnvironmentSpec;
```

| 필드 | 기본값 | 범위·의미 |
| --- | --- | --- |
| `intensity` | 0.5 | 0..4. 산란 밝기 배율. 0은 효과 비활성 |
| `color` | [1,1,1] | 채널0..1의 선형 RGB. 태양광 색에 곱하는 tint |
| `density` | 0.01 | world unit당0..1. 0은 효과 비활성 |
| `maxDistance` | 200 | 0.1..10000 world units. 카메라에서의 최대 적분 거리 |
| `anisotropy` | 0 | 0..0.9. 0은 방향에 독립적, 큰 값은 태양을 향한 시선에 집중 |
| `quality` | balanced | low/balanced/high. 아래 고정 작업 상한을 선택 |

적분 시작은 camera near plane이며 종료는 화면의 첫 depth 또는 `maxDistance` 중 가까운 위치다.
기존 태양 depth map을 각 구간 중점에서 hard 비교한다. 태양의 PCSS·표면 `normalBias`는 빛줄기에
적용하지 않고, world 단위 `bias`는 기존 map 깊이 단위로 변환한다. map 밖의 산란 기여는0이며
내부 네 texel 폭의 경계 fade를 적용한다. 따라서 작성한 태양 map 범위가 빛줄기 범위도 제한한다.

각 구간은 Beer–Lambert 가중치 `exp(-density*a)-exp(-density*b)`를 사용한다.
전방 분포는 `((1-g)^2/(1+g*g-2*g*cosine))^1.5`이며 최대1이다. 태양 색·강도와 효과 tint·intensity를
곱한 결과를 HDR 장면에 더한다. 원래 표면색을 별도로 감쇠하지 않는 단일 산란 근사이며,
`fog.height` 밀도를 자동으로 공유하지 않는다. 별도 높이 안개의 밀도와 빛줄기 밀도는 독립 설정이다.

합성은 **AO → 안개 → 빛줄기 → DOF → Bloom → exposure/톤매핑/색보정 → HUD** 순서다.
빛줄기는 Spatial 표면까지의 공간에만 합성한다. 빈 투명 배경·장면 밖 letterbox·뒤에 그리는 HUD는
대상이 아니며 기존 배경색을 덮지 않는다. 하늘·별도 skybox의 산란은 이 기능에 포함하지 않는다.

| 품질 | 저해상도 크기 | 시선당 태양 depth 샘플 상한 |
| --- | --- | --- |
| low | ceil(W/4) × ceil(H/4) | 16 |
| balanced | ceil(W/2) × ceil(H/2) | 32 |
| high | ceil(W/2) × ceil(H/2) | 48 |

활성 상태는 저해상도 RGBA16F target1과 raymarch draw1을 추가한다. AO resolve가 없으면
full-resolution RGBA16F resolve target1/draw1도 추가한다. 각 저해상도 pixel은 화면 depth1회와
최대16/32/48회의 shadow depth를 읽고, full-resolution resolve는 bilinear 복원에4회 읽는다.
추가 resolve가 생기면 color/depth2회도 비용에 포함한다. `pixelArt`에서는 가상 해상도를 W/H로 사용한다.

`SpatialRendererStats.lightShaftDrawCalls`, `lightShaftTextureBytes`, `lightShaftTexelFetchBudget`,
`lightShaftSampleBudget`가 효과의 추가 비용을 제공한다. `RendererStats.spatialLightShaft*`의 draws/fetch는
begun frame의 packet 합, target bytes는 peak다. 같은 지표가 `DebugOverlayMetrics`, RuntimeProfiler의
`maxSpatialLightShaftDrawCalls`/`maxSpatialLightShaftTextureBytes`/`maxSpatialLightShaftTexelFetchBudget`에 연결된다.
이는 작업량 상한이며 GPU 시간이나 목표 FPS 보장이 아니다.

intensity0/density0/태양 강도0/lighting OFF에서는 추가 target·pass가0이다. 기존 태양 그림자 맵과
다른 효과의 자원은 각각의 설정을 따른다. 활성화 후의 program/uniform은 재사용할 수 있다.
작성값은 OFF에서도 보존하고 Undo/Redo·저장/재열기·장치 복구에 포함한다.

source는 **environment v14/632 floats**, **spatial patch15**, **Data Scene state17**이다.
기존 v1..v13 환경, patch1..14, state2..16은 계속 지원한다. 신규 설정을 낮은 저장 버전에 숨기면 거절한다.
구 core에서는 `spatial_light_shafts_abi_version()->1` cold capability 확인 후 에셋 준비·native 변경 전에 거절한다.

이 효과는 고정 샘플·저해상도 근사다. 얇은 차폐물, 깊이 불연속의 bilinear 경계, 긴 시선의 띠 현상,
단일 태양 map 밖은 한계이며 temporal 누적, froxel, 다중 산란, 지역 volume/noise, GI는 포함하지 않는다.
실게임·목표 기기의 품질/FPS 수용 검증은 해당 게임 장면과 기기에서 별도로 진행한다.

## 지역별 간접광 프로브

선택형 `environment.lighting.probes`는 최대 **8개**의 고정 구형 영역에 등방성 diffuse 간접광을
지정한다. 움직이는 모델·빌보드와 지형 모두 표면의 월드 위치에서 보간한다.
공개 타입 `SpatialLightProbeSpec`은 root/core/authoring에서 제공한다.

```ts
const environment = {
  composition: "separated",
  lighting: {
    ambient: [0.15, 0.15, 0.15],
    lights: [],
    probes: [
      { position: { x: 0, y: 20, elevation: 24 }, radius: 120, color: [1, 0.65, 0.3], intensity: 0.8 },
      { position: { x: 160, y: 20, elevation: 24 }, radius: 100, color: [0.2, 0.35, 1], intensity: 0.25 },
    ],
  },
} satisfies SpatialEnvironmentSpec;
```

| 필드 | 범위·기본값 |
| --- | --- |
| `position` | 필수 X/Y/elevation, 각 -1e6~1e6 월드 단위 |
| `radius` | 필수 0.1~10000 월드 단위 |
| `color` | 선형 RGB, 각 0~1, 기본 `[1,1,1]` |
| `intensity` | 0~4, 기본 1. **0은 검정 간접광 영역**이며 프로브 제거와 다르다. |

프로브마다 중심까지의 거리 `d`로 `t=clamp(1-d/radius,0,1)`, `w=t²(3-2t)`를 구한다.
겹친 프로브의 `color*intensity`를 `w`로 가중 평균하고, 최대 `w`를 사용해 기존
`ambient + hemisphere`와 섞는다. 중심에서는 프로브 색, 경계·영역 밖에서는 기존 간접광이다.
배열 순서는 결과를 바꾸지 않으며 동일 프로브의 중복 배치는 영향 범위를 더 강하게 만들지 않는다.
다른 색의 여러 프로브가 중심에서 겹치면 그 가중 평균을 사용한다.

프로브는 표면 법선과 무관한 등방성 fill이다. fallback hemisphere는 기존대로 최종 shading normal을
사용한다. `lightMask`/`shadowMask`는 직접광/그림자 수신에만 적용되므로 프로브에는 적용되지 않는다.
직접 diffuse·직접 specular·발광·unlit은 유지하며, separated AO는 프로브를 포함한 간접광에만 작용한다.
legacy 합성에서는 기존 전체 색 AO 정책을 유지한다. 안개·빛줄기·DOF·Bloom·색보정·HUD 순서는 바뀌지 않는다.

프로브 전용 texture·render target·draw pass는 없다. 조명 적용 fragment당 최대 8개를 평가하며,
WebGPU에서도 color와 indirect MRT가 같은 계산 결과를 공유한다. 프로브가 없는 경우 반복 본문은 실행하지 않는다.
WebGPU 환경 uniform은 고정 2,992-byte record, 3,072-byte 간격, 두 record 총 6,144 bytes다.
이는 이전 allocation보다 512 bytes 증가한다. 실제 fragment 수·overdraw에 비례하는 ALU 비용은 남는다.

배열 생략은 기존 동작, `[]`는 명시적으로 비어 있는 소스다. `lighting.enabled:false`는 렌더 프로브를
비활성화하지만 작성한 위치·색·밝기를 저장한다. 잘못된 수치·개수·알 수 없는 필드는 변경 전에 거절한다.
source는 **environment v15/700 floats**, **spatial patch16**, **Data Scene state18**이며
이전 environment v1~v14·patch1~15·state2~17을 계속 읽는다. 외부 game snapshot은 version2 그대로다.
구형 core는 capability 확인으로 거절하고, 새 설정을 숨긴 낮은 patch/state 버전도 자원·엔티티 변경 전에 거절한다.

이 기능은 작성한 간접광의 근사다. 자동 베이킹, 방향성 SH, 반사 IBL, 실시간 GI, 벽·층에 의한 차폐는
포함하지 않는다. 구가 벽을 가로지르면 반대쪽 표면에도 영향을 주므로 반경과 배치를 직접 제한해야 한다.
실제 게임·목표 기기의 인수 및 FPS 검증은 개발 이후 별도로 진행한다.
