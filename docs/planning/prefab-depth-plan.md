# 프리팹 고도화 계획

기준일: 2026-12-13

상태: 2026-12-13 사용자 승인(PF-1 → PF-2 → PF-3 → PF-4 순서, 하나의 PR). 단계별 진행은 [진행 상태](#진행-상태)에 적는다.
이 문서의 새 형식과 동작은 계획이며, 구현을 마친 단계만 [Authoring API](../engine/public-api/authoring.md)와
[Data Scene Authoring Contract](../engine/data-scene-authoring.md)에 현재 동작으로 옮긴다.

## 목표

지금 프리팹(ObjectDefinition)은 장면 파일 하나 안에 있고, 오브젝트 하나를 통째로 담으며,
놓인 오브젝트는 프리팹을 전부 따르거나 `props.components`를 통째로 가진다.
아래 네 가지를 순서대로 더해, 장면이 여럿인 게임에서도 프리팹 하나를 고쳐 전체를 바꿀 수 있게 한다.

| 단계 | 내용 | 사용자에게 달라지는 것 |
| --- | --- | --- |
| PF-1 | 공유 프리팹 파일 | 여러 장면이 같은 프리팹을 쓴다. 한 번 고치면 모든 장면이 바뀐다. |
| PF-2 | 항목 단위로 따로 고치기 | 색만 따로 두고 크기는 프리팹을 따르게 할 수 있다. |
| PF-3 | 변형 프리팹 편집 | "빨간 상자"처럼 원본에서 몇 가지만 다른 변형을 Studio에서 만들고 고른다. |
| PF-4 | 프리팹 안에 프리팹 | "포탑 + 받침대"처럼 여러 오브젝트를 묶은 프리팹을 만든다. |

AI agent가 patch 하나로 같은 일을 할 수 있어야 하고, Studio에서 본 것을 AI에게 가리킬 수 있어야 한다는
기존 원칙은 네 단계 모두에 적용한다.

## 지금 구조에서 확인한 것

| 사실 | 근거 | 계획에 주는 영향 |
| --- | --- | --- |
| 장면 합성은 메모리의 문서 하나를 동기로 해석한다. 호출하는 곳이 30곳이 넘는다. | `packages/ferrum-web/src/sceneComposition.ts` `resolveSceneCompositionSpec`, `instantiateSceneFragment` | 공유 파일은 해석기에 넣지 않고, 읽을 때 합치고 쓸 때 나누는 경계에서 처리한다. |
| `components`는 프리팹·variant·instance 병합에서 통째로 교체된다. | `sceneComposition.ts` `mergeJsonObjects`의 `key !== "components"` | 기존 장면의 뜻을 바꾸지 않도록 항목 단위 변경은 새 key로 더한다. |
| SDK에는 장면 파일을 읽어 주는 공개 함수가 없다. 게임이 JSON을 직접 fetch하거나 import한다. | `templates/_shared/src/ferrum-built-in-scene-authoring.ts`, 예제 사이트의 `scene.json` import | 공유 파일을 함께 읽는 공개 loader와, import한 JSON을 합치는 동기 함수를 둘 다 제공한다. |
| 장면을 디스크에 쓰는 곳은 세 곳이다. | Studio 개발 서버 `/__ferrum-placement-save`, 데스크톱 `save_placement_scene_document`, harness `ferrum:apply-placement-patch` | 세 곳 모두 여러 파일을 함께 검증한 뒤에 쓴다. |
| Studio 저장은 디스크의 파일이 읽은 때와 같은지 확인한 뒤에 쓴다. | `apps/studio/server/sceneDocumentStore.mjs`, `placement_document/checked_save.rs` | 공유 파일에도 같은 확인을 적용해, 다른 탭이나 AI가 고친 내용을 덮어쓰지 않는다. |
| instance의 variant나 prefab을 바꾸는 API와 patch operation이 없다. | `scenePlacementViewer.ts`의 operation 목록 | PF-3에서 더한다. |
| 프리팹 편집 중에도 캔버스는 장면 전체를 보여 준다. 프리팹만 따로 보는 화면은 없다. | `apps/studio/src/main.ts` `placementPrefabEditDefinition` | PF-3·PF-4의 편집 UI는 프리팹 패널과 속성 패널에 둔다. 프리팹 전용 캔버스는 만들지 않는다. |

## 공통 결정

- **patch 버전 6.** 새 operation은 모두 `ferrum2d.scene-placement.patch` v6에서만 받는다.
  v5까지의 patch는 지금처럼 병합된다. viewer는 새 operation이 있을 때만 v6으로 내보낸다.
- **기존 장면 호환.** 새 key가 없는 장면은 지금과 똑같이 해석된다. 기존 `props.components` 통째 교체도 그대로 둔다.
- **Rust 코어는 바꾸지 않는다.** 프리팹은 TypeScript의 작성 시점 합성이다. Rust는 데스크톱 host의 파일 읽기·쓰기만 바뀐다.
- **범위 밖.** HD-2D 장면의 프리팹 편집 화면, 템플릿 뷰어(`npm run ferrum:studio`)의 편집 화면, 실행 중 부모·자식 연결(자식이 부모를 따라 움직이는 것)은
  이번 계획에 넣지 않는다. 두 뷰어 모두 새 형식의 장면을 읽고 보여 주는 것까지는 한다.
- **이름.** 코드와 patch는 지금처럼 ObjectDefinition이라는 이름을 쓰고, 화면과 문서는 프리팹이라고 부른다.

## PF-1 공유 프리팹 파일

### 형식

공유 파일(프리팹 라이브러리)은 장면과 다른 형식의 JSON이다. 파일 이름은 `*.prefab-library.json`을 권한다.
파일에는 `format`, `version`, `prefabs`만 둔다. 다른 키가 있으면 읽기를 거절한다.
저장이 합친 문서의 프리팹으로 파일 전체를 다시 쓰므로, 모르는 키를 받아 주면 조용히 지워지기 때문이다.

```json
{
  "format": "ferrum2d.consumer.prefab-library",
  "version": 1,
  "prefabs": {
    "crate": { "props": { "components": { "...": "..." } } }
  }
}
```

장면은 쓰는 공유 파일을 `sceneComposition.prefabLibraries`에 적는다. 경로는 장면 파일이 있는 폴더 기준이다.

```json
"sceneComposition": {
  "prefabLibraries": ["prefabs/common.prefab-library.json"],
  "prefabs": { "door": { "...": "..." } },
  "fragments": { "...": "..." }
}
```

### 규칙

- 읽을 때 공유 파일의 프리팹을 장면의 `prefabs`에 합친다. 합친 문서에서 공유 프리팹은 `library`에 자기 파일 경로를 가진다.
  해석기와 Studio, 진단은 합친 문서만 다룬다.
- 쓸 때 `library`가 있는 프리팹은 그 파일로, 없는 프리팹은 장면 파일로 나눈다. 디스크의 장면 파일에는 공유 프리팹이 들어가지 않는다.
- 같은 id가 장면과 공유 파일, 또는 두 공유 파일에 함께 있으면 읽기를 거절하고 두 위치를 알린다.
- 목록에 있는 공유 파일을 읽지 못하면 장면 읽기를 거절한다. 일부만 읽은 채로 열지 않는다.
- 경로는 `/`로 구분한 상대 경로만 받는다. 절대 경로, URL, `\`, 빈 조각은 거절한다. 데스크톱 host는 프로젝트 폴더 밖을 가리키는 경로를 거절한다.
- 합치지 않은 장면을 해석하면 지금처럼 `references unknown prefab`으로 실패하되, 공유 파일을 먼저 읽으라는 안내를 붙인다.
- 저장은 내용이 바뀐 파일만 쓴다. 각 파일은 디스크의 내용이 읽은 때와 같을 때만 쓰고, 하나라도 다르면 아무 파일도 쓰지 않는다.
- 공유 프리팹의 이름을 바꾸거나 지우거나 다른 곳으로 옮길 때는 같은 프로젝트의 다른 장면이 그 프리팹을 쓰는지 확인하고, 쓰는 장면이 있으면 거절하고 목록을 알린다.
  값만 고치는 편집은 막지 않는다. 다른 장면도 함께 바뀌는 것이 공유의 목적이다.
- 저장 요청은 장면 파일과, 프리팹이 바뀐 공유 파일만 싣는다. 각 공유 파일은 읽은 때의 내용을 함께 싣고, 새로 만드는 파일은 `null`을 싣는다(그 파일이 이미 있으면 거절).
  host는 모든 파일을 검증·비교하고 임시 파일에 쓴 뒤, 공유 파일을 먼저, 장면을 마지막에 바꾼다.
- Studio에서 이미 있는 공유 파일을 연결하거나 연결을 끊는 일은 저장하지 않은 변경이 없을 때만 되고, 장면을 바로 저장한다.
  프리팹을 새 경로로 옮기면 저장할 때 그 파일이 만들어진다. 연결을 끊어도 공유 파일은 지우지 않는다.

### 바뀌는 곳

| 영역 | 내용 |
| --- | --- |
| SDK (`packages/ferrum-web`) | `mergeScenePrefabLibraries`, `splitScenePrefabLibraries`, 장면과 공유 파일을 함께 읽는 `loadSceneAuthoringDocument`. patch v6 `moveObjectDefinition { id, library }`(null이면 장면으로), `addObjectDefinition`의 `library`, `addPrefabLibrary`·`removePrefabLibrary`. viewer의 프리팹 요약에 `library`. |
| Studio 앱 | 장면을 읽을 때 공유 파일을 함께 읽는다. 프리팹 패널에 저장 위치를 보여 주고 **공유 파일로 옮기기**·**이 장면으로 가져오기**·**공유 파일 연결**을 둔다. 저장, 밖에서 바뀐 파일 다시 읽기, **AI 요청용 복사**가 공유 파일을 다룬다. |
| Studio 개발 서버·데스크톱 host | 저장 요청이 공유 파일을 함께 싣는다. 모든 파일을 검증·비교한 뒤 임시 파일을 한꺼번에 바꾼다. |
| 생성 프로젝트 | `loadBuiltInSceneAuthoringDocument`가 공유 파일을 함께 읽는다. `ferrum:authoring-report`가 프리팹의 파일을 알리고, `ferrum:apply-placement-patch`가 여러 파일을 쓴다. 템플릿의 장면 자체는 바꾸지 않는다. |
| AI 안내 (`packages/agents`) | 공유 파일 형식, 프리팹을 옮기는 patch, 다른 장면에 미치는 영향. |

### 완료 조건

- 두 장면이 같은 공유 파일을 쓰는 fixture에서, 한 장면에서 고친 프리팹이 다른 장면을 다시 읽을 때 반영된다.
- 프리팹을 공유 파일로 옮기고 되돌리는 patch가 SDK 단위 테스트와 harness 검사에서 왕복한다.
- 디스크의 공유 파일이 읽은 때와 다르면 저장이 거절되고 어떤 파일도 바뀌지 않는다(개발 서버, 데스크톱 host 각각).
- 다른 장면이 쓰는 공유 프리팹의 이름 변경·삭제가 거절된다.
- Studio 브라우저 검사에 공유 파일 장면 열기·옮기기·저장이 들어간다.

## PF-2 항목 단위로 따로 고치기

### 형식

instance와 variant의 `props`에 `componentOverrides`를 더한다. 물려받은 `components` 위에 바뀐 항목만 덮는다.

```json
{ "id": "crate_red", "prefab": "crate", "x": 96, "y": 0,
  "props": { "componentOverrides": { "visual": { "color": "#c0392b" } } } }
```

### 규칙

- 프리팹 → variant 사슬 → instance 순서로 한 층씩 적용한다. include의 props는 지금처럼 값을 통째로 바꾸거나 더할 뿐이다.
  층에 `components`가 있으면 통째로 교체하고, `componentOverrides`가 있으면 그때까지의 값에 덮는다.
- 덮는 방식: object는 key별로 합치고, 배열과 값은 교체하고, `null`은 그 key를 지운다.
  덮는 object가 `kind`·`type`·`shape`를 다른 값으로 바꾸면 그 object는 합치지 않고 교체한다(사각형을 원으로 바꾸면 사각형의 너비·높이가 남지 않는다).
- 한 층이 `components`와 `componentOverrides`를 함께 가지면 거절한다. 프리팹 자신의 `props`와 include의 props에는 `componentOverrides`를 둘 수 없다(include는 덮을 프리팹이 하나로 정해지지 않는다).
- 물려받을 `components`가 없거나 공유 component template을 가리키면 `componentOverrides`를 거절한다.
- 덮은 결과는 지금과 같은 component 검증을 통과해야 한다.
- 해석된 instance의 `props`에는 합친 `components`만 남는다. 해석된 instance는 따로 `componentOverrides`와 덮기 전의 `inheritedComponents`를 함께 알린다.
- patch에서 `updateComponents`로 통째 components를 주면 그 instance의 `componentOverrides`는 지운다. 덮은 결과는 patch의 모든 operation을 적용한 뒤 한 번에 검사한다(instance operation이 definition operation보다 먼저 나오기 때문).

### 바뀌는 곳

| 영역 | 내용 |
| --- | --- |
| SDK | 층별 병합, `diffDataSceneComponents`·`applyDataSceneComponentOverrides`. patch v6 `updateComponentOverrides { instanceId, overrides }`(null이면 전부 따름). viewer는 프리팹을 따르는 instance의 편집을 바뀐 항목만으로 저장하고, instance마다 바뀐 항목의 경로를 알린다. |
| Studio 앱 | 프리팹을 따르는 오브젝트를 고치면 바뀐 항목만 따로 둔다. 속성 패널이 따로 고친 항목을 표시하고 항목별 **프리팹 값으로**를 둔다. 프리팹 패널의 집계가 따름·일부 고침·따로 고침 세 가지가 된다. |
| 생성 프로젝트·AI 안내 | report가 항목 단위 변경을 알린다. 안내는 한 항목만 바꿀 때 `updateComponentOverrides`를 쓰게 한다. |

기존에 `components`를 통째로 가진 instance는 그대로 "따로 고침"으로 남는다. **프리팹 설정으로 되돌리기** 뒤에 다시 고치면 항목 단위가 된다.

### 완료 조건

- 색만 덮은 instance가 프리팹의 크기 변경을 따르고 색은 유지한다(SDK 테스트, Studio 브라우저 검사).
- 항목 하나를 프리팹 값으로 되돌리면 그 항목만 사라지고, 마지막 항목을 되돌리면 "따름"이 된다.
- Undo·Redo와 저장·다시 열기에서 같은 결과가 나온다.
- `kind`·`type`을 바꾸는 덮기와 `null` 지우기가 테스트로 고정된다.

## PF-3 변형 프리팹 편집

### 형식

`prefabs.<id>.variants.<variantId> = { extends?, props }`는 이미 있다. 새 변형은 `props.componentOverrides`로 원본과 다른 항목만 가진다.
`props.components`를 통째로 가진 기존 변형도 계속 읽는다.

### 규칙

- 변형은 자기 프리팹 안에서만 유효하다. `extends`는 같은 프리팹의 다른 변형을 가리키고 순환을 거절한다(지금과 같다).
- 쓰이는 변형은 지울 수 없다(instance, 다른 변형의 `extends`, 프리팹 자식 모두). 이름을 바꾸면 그 변형을 쓰는 instance·`extends`·자식이 함께 바뀐다.
- instance의 변형을 바꿔도 그 instance가 따로 고친 항목은 유지된다.
- 새 변형은 프리팹 자체에서 시작한다. viewer는 변형 편집을 받은 통째 components와 물려받는 값의 차이로 저장한다.
- 저장된 변형 이름은 저장할 때까지 예약된다. `constructor` 같은 prototype 이름은 거절한다.
- 공유 파일의 프리팹을 다른 장면이 배치하고 있으면 Studio에서 그 변형의 이름 바꾸기·지우기를 거절한다(다른 장면의 변형 이름이 끊기지 않게).

### 바뀌는 곳

| 영역 | 내용 |
| --- | --- |
| SDK | patch v6 `addObjectDefinitionVariant`, `updateObjectDefinitionVariant`, `renameObjectDefinitionVariant`, `removeObjectDefinitionVariant`, `updateInstanceVariant { instanceId, variant }`(null이면 원본). viewer에 같은 편집과 변형별 사용 수. |
| Studio 앱 | 프리팹 편집 중 프리팹 패널에 변형 목록(원본 포함)을 두고 만들기·이름 바꾸기·지우기·고를 대상 선택을 한다. 변형을 고르면 속성 패널이 그 변형을 고치고, 원본과 다른 항목을 표시한다. 오브젝트를 고르면 변형을 선택하는 목록이 나온다. |
| 생성 프로젝트·AI 안내 | report가 변형과 사용 수를 알린다. 안내에 변형 patch를 더한다. |

### 완료 조건

- 변형을 만들고 색을 바꾸면 그 변형을 쓰는 오브젝트만 바뀌고, 원본의 크기를 바꾸면 변형도 따른다.
- 쓰이는 변형의 삭제가 거절되고, 이름 변경이 사용처를 함께 바꾼다.
- 오브젝트의 변형을 바꾸고 저장·다시 열기 뒤에도 유지된다(Studio 브라우저 검사).

## PF-4 프리팹 안에 프리팹

### 형식

프리팹에 `children`을 더한다. 자식은 다른 프리팹을 부모 기준 위치에 놓는다.

```json
"turret": {
  "props": { "components": { "...": "..." } },
  "children": [
    { "id": "base", "prefab": "turret_base", "y": 12, "layer": -1 },
    { "id": "lamp", "prefab": "lamp", "variant": "red", "x": 8, "y": -10 }
  ]
}
```

### 규칙

- 자식이 있는 프리팹을 놓으면 부모 오브젝트와 자식 오브젝트가 함께 생긴다. 자식의 id는 `<부모 id>/<자식 id>`이고,
  위치·회전·크기·레이어는 부모와 합성한다. 자식도 자식을 가질 수 있다.
- 프리팹이 자기 자신을 직접 또는 돌아서 포함하면 거절한다. 깊이는 fragment include와 같은 한도(16)를 쓴다.
- 자식 id는 한 프리팹 안에서 고유해야 하고 `/`를 쓸 수 없다. 장면의 instance id도 `/`를 포함한 새 id는 받지 않는다(추가와 이름 바꾸기).
- 자식 항목은 `id`, `prefab`, `variant`, `x`, `y`, `rotationRadians`, `scale`, `layer`, `props`만 받는다. `props`는 instance와 같은 규칙(통째 `components` 또는 `componentOverrides`)을 따른다.
- include가 옮긴 instance의 자식은 함께 옮겨진다. include의 `instanceTransforms`로 자식을 따로 옮길 수 없다.
- 공유 파일에 든 프리팹의 자식은 같은 파일의 프리팹만 가리킨다(리뷰에서 나온 규칙: 다른 장면이 그 파일만 연결해도 자식을 놓을 수 있게). 파일 읽기, patch 병합, viewer 편집이 모두 검사한다.
- 자식을 더하거나 고칠 수 있는 프리팹과 자식이 가리키는 프리팹은 저장된 것이어야 한다. 이번 draft에서 만든 프리팹은 저장한 뒤에 쓴다(viewer가 draft 프리팹을 합성에 넣지 않기 때문).
- viewer에서 draft로 추가한 오브젝트는 저장 전까지 자식이 보이지 않는다. 캔버스는 합친 문서를 다시 적용하므로 자식을 그린다.
- 자식으로 쓰이는 프리팹은 지울 수 없고, 이름을 바꾸면 자식 참조도 함께 바뀐다. 사용 수에 자식으로 쓰인 횟수를 포함한다.
- 놓인 묶음의 자식은 장면에서 따로 옮기거나 고칠 수 없다. 자식은 프리팹 편집에서 바꾼다(묶음별 자식 override는 이번 범위 밖).
- 실행 중에는 부모와 자식이 서로 독립된 개체다. 평면 2D에는 실행 중 부모 연결이 없다(attachment는 HD-2D `spatial.attachments`에만 있다). 실행 중에 함께 움직이게 하는 것은 이번 범위 밖이다.

### 바뀌는 곳

| 영역 | 내용 |
| --- | --- |
| SDK | 합성에서 자식 전개와 새 배치 종류 `prefabChildInstance`. patch v6 `addObjectDefinitionChild`, `updateObjectDefinitionChild`, `removeObjectDefinitionChild`. viewer는 자식을 읽기 전용으로 보여 주고, 자식을 고르면 묶음의 부모를 고른다. |
| Studio 앱 | 프리팹 편집 중 프리팹 패널에 자식 목록을 두고 더하기·빼기와 위치·회전·크기·레이어·변형을 숫자로 고친다. 캔버스는 그 프리팹을 쓰는 오브젝트에 바로 반영한다. |
| 생성 프로젝트·AI 안내 | report가 자식을 알린다. 안내에 자식 patch와 id 규칙을 더한다. |

### 완료 조건

- 자식이 둘인 프리팹을 두 번 놓으면 오브젝트 여섯 개가 생기고, 부모를 돌리면 자식이 함께 돈다(SDK 테스트).
- 순환과 깊이 초과, 중복 자식 id가 진단과 함께 거절된다.
- Studio에서 자식을 더하고 옮기고 저장한 뒤 다시 열어도 같다(Studio 브라우저 검사).
- 자식으로 쓰이는 프리팹의 삭제가 거절된다.

## 검사

각 단계에서 바뀐 범위만큼 돌리고, PR 직전에 한 번 전체를 돌린다.

| 검사 | 대상 |
| --- | --- |
| `pnpm --filter @ferrum2d/ferrum-web test`·`lint` | SDK 합성, patch, viewer |
| Studio `tsc --noEmit`, `pnpm test:placement-inspector` 등 배치 단위 테스트 | Studio 로직 |
| `node tests/smoke/browser-render-smoke.mjs --mode=studio` / `studio-save` / `studio-desktop-assets` | Studio 화면, 저장, 데스크톱 host 흉내 |
| `cargo test` (`apps/studio-desktop/src-tauri`) | 데스크톱 host의 여러 파일 저장 |
| `tests/smoke/create-game-template-report-envelope-smoke.mjs`, package 검사 | 생성 프로젝트의 report와 patch 적용 |
| `validate:public-api-surface`, `validate:docs-links`, `test:language-boundaries` | 공개 API 목록과 문서 |

Windows 설치판에서의 확인은 이 계획에 넣지 않는다. [설치판 검증](feature-candidates.md#설치판과-업데이트-검증)에서 함께 한다.

## 위험

| 위험 | 대응 |
| --- | --- |
| 공유 파일을 여러 탭이나 AI가 동시에 고쳐 서로 덮어씀 | 파일마다 읽은 때의 내용과 비교한 뒤에만 쓴다. 다르면 전체 저장을 거절한다. |
| 공유 프리팹을 고쳐 열지 않은 장면이 깨짐 | 이름 변경·삭제 전에 프로젝트의 다른 장면을 확인한다. 값 편집은 영향 범위를 화면에 알린다. |
| 여러 파일을 쓰다가 중간에 실패 | 모든 파일을 검증하고 임시 파일로 쓴 뒤 이름을 바꾼다. 이름 바꾸기는 공유 파일을 먼저, 장면을 마지막에 한다. |
| 항목 단위 변경이 기존 장면의 결과를 바꿈 | 새 key로만 동작한다. 기존 `components` 교체는 그대로 두고 테스트로 고정한다. |
| 자식 전개로 instance id가 겹침 | `/`를 구분자로 예약하고, 전개 뒤 id 중복을 지금처럼 거절한다. |
| viewer의 draft 상태가 늘어 Undo가 어긋남 | 새 draft도 기존 snapshot에 넣고, 단계마다 Undo·Redo 왕복 테스트를 더한다. |

## 진행 상태

| 단계 | 상태 | 남은 일 |
| --- | --- | --- |
| PF-1 공유 프리팹 파일 | 구현·검사·문서 완료 (2026-12-13) | 두 장면 fixture는 harness smoke와 Studio 브라우저 검사의 가짜 두 번째 장면으로 대신함 |
| PF-2 항목 단위로 따로 고치기 | 구현·검사·문서 완료 (2026-12-13) | 없음 |
| PF-3 변형 프리팹 편집 | 구현·검사·문서 완료 (2026-12-13) | 없음 |
| PF-4 프리팹 안에 프리팹 | 구현·검사·문서 완료 (2026-12-13) | 없음(새로 놓은 오브젝트의 자식도 저장 전에 목록에 나오게 고침) |
| 후속: 프리팹으로 만들기가 본뜬 오브젝트를 전환 | 구현·검사·문서 완료 (2026-12-13) | 없음 |

### 후속: 프리팹으로 만들기가 본뜬 오브젝트를 전환

로컬 확인 중 사용자가 승인한 후속 작업이다. **프리팹으로 만들기**를 누르면 본뜬 오브젝트가 같은 편집(Undo 한 번)에서 새
프리팹을 쓴다. 이를 위해 patch v6에 `updateInstancePrefab { instanceId, prefab }`를 더했고, viewer에 `updateInstancePrefab`과
`addObjectDefinition(id, definition, { instanceId })`를 더했다. 새 프리팹은 원래 프리팹이 주던 행동 연결을 이어받는다. 원래
프리팹에 자식이 있거나 placement patch가 쓸 수 없는 게임 속성이 있으면 오브젝트가 그것을 잃으므로 전환하지 않고, Studio는
프리팹만 만든 뒤 이유를 알려 준다. 잠긴 오브젝트로는 만들 수 없다.
