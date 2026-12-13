# 저장과 문서 형식의 버전

Ferrum2D가 읽고 쓰는 파일마다 1.x 동안 지키는 약속을 정한다. 게임을 업데이트한 뒤에도 이전 씬 문서와
세이브를 열 수 있는지, 열 수 없다면 어떻게 알리는지가 이 문서의 내용이다.

## 한눈에 보기

| 형식 | `format` | 1.0이 쓰는 버전 | 1.x가 읽는 버전 | 약속 |
| --- | --- | --- | --- | --- |
| 씬 작성 문서 | `ferrum2d.consumer.scene-authoring` | 1 | 1 | 1.x 내내 읽는다 |
| 프리팹 라이브러리 | `ferrum2d.consumer.prefab-library` | 1 | 1 | 1.x 내내 읽는다 |
| 배치 patch | `ferrum2d.scene-placement.patch` | 1~6 중 필요한 최소 | 1~6 | 1.x 내내 읽는다 |
| 공간 patch | `ferrum2d.scene-spatial.patch` | 1~16 중 필요한 최소 | 1~16 | 1.x 내내 읽는다 |
| JSON 게임 상태 | `ferrum2d.game-state.snapshot` | 2 | 2 | 1.x 내내 읽는다 |
| ↳ Data Scene 상태 | `ferrum2d.data-scene-state` | 2~18 중 필요한 최소 | 2~18 | 1.x 내내 읽는다 |
| ↳ 내장 슈터 상태 | `ferrum2d.builtin-shooter-state` | 19 | 19 | 1.x 내내 읽는다 |
| JSON 물리 world | `ferrum2d.physics-world.snapshot` | 2 | 1, 2 | 1.x 내내 읽는다 |
| 텍스처 아틀라스 pack | `ferrum-texture-atlas-pack` | 1 | 1 | 1.x 내내 읽는다 |
| 비트맵 폰트 | `ferrum-bitmap-font` | 1 | 1 | 1.x 내내 읽는다 |
| Native 게임 파일 | `F2DFILE` | 빌드마다 | 같은 빌드만 | 다른 빌드는 `VERSION`으로 거절 |
| 메모리 `RuntimeCheckpoint` | (바이트) | 빌드마다 | 같은 Engine만 | 저장 파일이 아니다 |
| 도구 자료 | handoff, replay run 등 | 빌드마다 | 만든 버전 | 업데이트 뒤 다시 만든다 |

"1.x 내내 읽는다"는 1.0이 쓴 파일을 이후 모든 1.x SDK가 같은 뜻으로 읽는다는 뜻이다. 1.0이 읽던 이전 버전도
계속 읽는다.

## 버전을 올리는 기준

같은 버전을 유지하는 변경:

- 생략할 수 있는 필드를 더하고, 생략했을 때 이전과 똑같이 동작하는 경우
- 허용 값의 범위를 넓히는 경우

버전을 올리는 변경:

- 이미 있는 필드의 뜻이나 단위를 바꾸는 경우
- 생략할 수 있던 필드를 반드시 적게 하거나, 허용하던 값을 거절하게 되는 경우
- 쓰는 쪽이 이전 SDK가 모르는 내용을 담아야 하는 경우

버전을 올리면 SDK는 이전 버전을 계속 읽는다. 읽을 때 메모리 안에서 새 형식으로 바꾸고, 쓸 때는 담긴 내용을 표현할
수 있는 가장 낮은 버전을 쓴다. 그래서 새 기능을 쓰지 않은 파일은 이전 1.x SDK에서도 열린다.
이전 버전을 읽지 않게 되는 변경은 2.0에서만 하며 [이전 안내](migration-guide.md)에 적는다.

## 더 새로운 파일

이 SDK보다 새로운 버전의 파일은 읽지 않고 거절한다. 거절 메시지에는
`(version N comes from a newer Ferrum2D; update the engine to read it)`가 붙으므로 손상된 파일과 구별해
"엔진을 업데이트하라"고 안내할 수 있다. 한 번도 쓰인 적 없는 버전(0, 음수, 소수)에는 이 문구가 붙지 않는다.

## 형식별 규칙

### 씬 작성 문서와 프리팹 라이브러리

버전 1이 1.0의 기준이다. Studio와 `resolveSceneAuthoringDocument()`, `mergeScenePrefabLibraries()`가 같은 규칙을
따른다. 문서 구조는 [Scene Authoring](../data-scene-authoring.md)을 따른다.

### 배치 patch와 공간 patch

patch는 사용한 작업을 모두 담을 수 있는 가장 낮은 버전을 쓴다. 새 작업 종류가 생기면 다음 번호를 쓰고,
이미 있는 번호의 뜻은 바꾸지 않는다. 배치 patch의 번호별 작업은 [Authoring](authoring.md)을 따른다.

### JSON 게임 상태

`captureGameStateSnapshot()`이 쓰고 `restoreGameStateSnapshot()`이 읽는다. 게임을 업데이트해도 이어지는 세이브는
이 형식이다. Data Scene 상태는 진행에 쓰인 내용을 담을 수 있는 가장 낮은 버전으로 쓴다.

Data Scene 진행(`includeDataSceneProgress`)은 지금 `physics`를 생략한 문서를 호환 물리(`physicsBackend: "legacy"`)
Engine에서 실행할 때만 담는다. 기본 런타임의 통합 물리 Engine은 `physics`를 생략한 문서도 진행 저장을 거절한다. 진행 저장이 담는 범위는
[Core Runtime](core.md)을 따른다.
전역 변수는 `custom`의 `ferrum2d.variables`에 담기며 복원할 때 게임의 `applyCustomState`보다 먼저 적용된다.

### Native 게임 파일

Native 파일은 World 전체를 그대로 담으므로 쓴 빌드에서만 연다. 다른 Engine·SDK 빌드나 다른 파일 형식 버전이 쓴
파일은 `prepare`가 `NativeGameFileError`의 `VERSION` code로 거절하며 현재 게임은 바뀌지 않는다. 손상된 파일은
`DATA`다. 따라서 통합 물리 Engine으로 만든 게임은 게임을 업데이트하면 이전 Native 세이브를 열 수 없다.
`VERSION`이면 "이전 버전의 세이브"라고 알리고 새로 시작하게 한다. 호환 물리 Engine의 게임은 JSON 게임 상태를 함께
저장해 두고 `VERSION`이면 JSON 쪽을 열 수 있다. 자세한 사용법은 [Native 게임 파일](native-game-files.md)을 따른다.

### 도구 자료

Studio의 에이전트 handoff, 배치 binding 이전 미리보기, gameplay replay run, 물리 replay 입력 기록, screenshot
요약, 검증 보고서 JSON과 create-game의 replay fixture는 만든 엔진 버전의 결과를 기록한다. 엔진을 업데이트하면
다시 만든다. 호환을 약속하지 않는다.

### JSON Schema 파일

저장소의 `schemas/*.schema.json`은 편집기 자동 완성과 CI 검증을 돕는 자료이며 npm 패키지에 들어 있지 않다.
어떤 파일을 읽는지는 SDK의 검증 함수가 정한다.

## 회귀

`packages/ferrum-web/test/fixtures/formats/`의 파일은 1.0이 쓴 그대로 고정한 기준이다.
`test/formatVersions.test.ts`가 이 파일을 읽고, JSON 게임 상태는 복원 뒤 다시 저장해 같은 파일이 나오는지 확인한다.
더 새로운 버전의 거절도 같은 테스트가 확인한다. Native 파일의 `VERSION` 거절은 `test/nativeGameFile.test.ts`와
Rust `file_prepare` 테스트가 확인한다.

읽는 코드를 바꾸다 fixture가 깨지면 fixture를 다시 만들지 않는다. 새 버전을 정하고, 고정된 파일을 계속 읽는
경로를 만든다.
