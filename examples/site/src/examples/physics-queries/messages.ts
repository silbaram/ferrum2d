export const physicsQueriesCopy = {
  title: { ko: "광선과 영역 찾기", en: "Rays and Area Queries" },
  summary: { ko: "광선·원·사각형·이동하는 원으로 실제 충돌체를 찾습니다.", en: "Find actual colliders with a ray, circle, rectangle, or sweeping circle." },
  observe: [
    { ko: "광선은 맞은 위치와 거리를 돌려줍니다.", en: "The ray reports hit positions and distances." },
    { ko: "원과 사각형은 지금 겹치는 충돌체를 찾습니다.", en: "The circle and rectangle find overlapping colliders." },
    { ko: "이동 원의 점선은 처음 닿을 때의 원이고, 노란 점은 물체와 닿은 자리입니다.", en: "The dashed circle shows the sweep at first impact. The yellow dot marks contact with the collider." },
  ],
  about: {
    useCase: { ko: "멀리 맞힐 대상, 가까운 물체, 이동 중 막힐 곳을 찾을 때", en: "Find distant targets, nearby objects, or where a moving shape would stop." },
    steps: [
      { ko: "화면에서 포인터를 움직이거나 원하는 위치를 누르세요.", en: "Move the pointer on the view, or tap a location." },
      { ko: "검색 모양과 크기를 바꾸며 어떤 물체가 잡히는지 비교하세요.", en: "Change the query type and size to see which objects are found." },
      { ko: "광선이나 이동 원에서 첫 번째 표식의 거리를 읽으세요.", en: "Read the distance to the first marker with the ray or sweep." },
    ],
    reading: { ko: "색 테두리는 검색 모양입니다. 노란 점에서 뻗는 짧은 선은 엔진이 돌려준 접촉 법선입니다.", en: "The colored outline shows the query shape. The short line from each yellow contact dot shows the normal returned by the engine." },
  },
  api: [
    { name: "createUnifiedPhysicsQueryBatch", text: { ko: "검색 종류를 숫자 버퍼로 준비합니다.", en: "Prepares the query in reusable numeric buffers." } },
    { name: "engine.queryUnifiedPhysics", text: { ko: "물리를 진행하지 않고 충돌체를 조회합니다.", en: "Finds colliders without stepping the simulation." } },
    { name: "runtime.dataScene.view.pointerToWorld", text: { ko: "포인터를 월드 좌표로 바꿉니다.", en: "Converts a pointer position to world coordinates." } },
  ],
};

export const physicsQueriesControls = {
  kind: { ko: "검색 모양", en: "Query Shape" },
  size: { ko: "검색 크기", en: "Query Size" },
  ray: { ko: "광선", en: "Ray" },
  circle: { ko: "원", en: "Circle" },
  box: { ko: "사각형", en: "Rectangle" },
  sweep: { ko: "이동 원", en: "Sweeping Circle" },
  drawing: { ko: "검색 표시", en: "Query Overlay" },
  hits: { ko: "찾은 물체", en: "Hits" },
  first: { ko: "첫 거리", en: "First Distance" },
  origin: { ko: "시작 위치", en: "Origin" },
  hint: { ko: "화면에서 포인터를 움직이거나 누르면 검색 위치가 바뀝니다.", en: "Move the pointer or tap the view to move the query." },
};
