export const physicsQueriesCopy = {
  title: { ko: "광선과 영역 찾기", en: "Rays and Area Queries" },
  summary: {
    ko: "밤의 박물관 수장고에서 경비 드론이 광선·원·사각형·이동 원·가장 가까운 점 검색으로 전시품과 장애물을 찾습니다.",
    en: "In a museum vault at night, a security drone finds exhibits and obstacles with a ray, a circle, a rectangle, a sweeping circle, and a nearest-point search.",
  },
  observe: [
    {
      ko: "광선은 지나가는 충돌체를 가까운 순서로 모두 돌려주고, '첫 물체만'을 켜면 첫 번째에서 멈춥니다. 이동 원의 점선은 처음 닿을 때의 원입니다.",
      en: "The ray returns every collider it passes, closest first, and \"First Hit Only\" stops at the first. The sweep's dashed circle is where it first touches.",
    },
    {
      ko: "찾을 대상을 '전시품'으로 바꾸면 기둥·상자·벽은 빠지고, 경보 발판(센서)은 '센서 포함'을 켜야 붉게 잡힙니다.",
      en: "Set the target to exhibits and the columns, crates, and walls drop out. The alarm pad, a sensor, is found in red only with \"Include Sensors\" on.",
    },
    {
      ko: "가장 가까운 점 검색은 반경 안의 충돌체마다 가장 가까운 점과 거리를 돌려줍니다.",
      en: "The nearest-point search returns the closest point and distance on each collider within its reach.",
    },
  ],
  about: {
    useCase: {
      ko: "총알이 맞을 곳, 근처의 아이템, 이동 중 막힐 곳, 시야에 든 대상처럼 물리를 진행하지 않고 충돌체를 찾을 때",
      en: "Find colliders without stepping physics: where a shot lands, nearby items, where a moving shape stops, or what is in sight.",
    },
    steps: [
      { ko: "화면에서 포인터를 움직이거나 누르면 드론이 따라오며 그 자리에서 검색합니다.", en: "Move the pointer on the view, or tap it: the drone follows and searches from there." },
      { ko: "검색 모양과 크기, 방향을 바꾸며 번호가 붙은 결과를 비교하세요.", en: "Change the query shape, size, and direction, and compare the numbered results." },
      { ko: "찾을 대상, 센서 포함, 첫 물체만을 바꾸며 같은 자리에서 결과가 어떻게 달라지는지 보세요.", en: "Change the target, Include Sensors, and First Hit Only, and see how the results change from the same spot." },
    ],
    reading: {
      ko: "전시품은 충돌 분류 2, 기둥·상자·벽은 1, 우상 아래 경보 발판은 분류 4인 센서입니다. 찾을 대상은 검색 필터의 mask로 분류를 고릅니다. "
        + "분류를 적지 않으면 씬 문서의 충돌 레이어가 기본값이 되므로(wall → 8) 모두 직접 적었습니다. "
        + "드론 자신의 몸체는 excludeBody로 빼서 검색에 잡히지 않습니다. 결과 번호는 엔진이 돌려준 순서이고, 광선과 가장 가까운 점은 거리 순, 이동 원은 이동 비율 순입니다. "
        + "노란 표식에서 뻗는 짧은 선은 엔진이 돌려준 접촉 법선이고, 센서는 붉게 표시합니다. 원·사각형은 겹친 물체의 중심에 표식을 둡니다.",
      en: "Exhibits are collision category 2, columns, crates, and walls 1, and the alarm pad under the idol is a sensor in category 4. The target picks categories through the query filter's mask. "
        + "Without a category, the scene document's collision layer sets the default (wall → 8), so every collider states its own. "
        + "The drone's own body is left out with excludeBody, so the search never finds it. Result numbers follow the engine's order: distance for the ray and nearest search, travel fraction for the sweep. "
        + "The short line from each yellow mark is the contact normal the engine returned, and sensors show in red. The circle and rectangle mark each overlapping object at its center.",
    },
  },
  api: [
    { name: "createUnifiedPhysicsQueryBatch", text: {
      ko: "검색 종류(ray·overlap·sweep·nearest)와 필터(mask·includeSensors·excludeBody)·limit을 숫자 버퍼로 준비합니다. 드론이 움직이면 위치 칸만 바꿉니다.",
      en: "Prepares the query kind (ray, overlap, sweep, nearest), its filter (mask, includeSensors, excludeBody), and its limit in numeric buffers. When the drone moves, only the position is rewritten.",
    } },
    { name: "engine.queryUnifiedPhysics", text: {
      ko: "물리를 진행하지 않고 충돌체를 찾습니다. 결과 행마다 엔티티, 거리나 비율, 맞은 점과 법선, 센서 플래그가 있습니다.",
      en: "Finds colliders without stepping the simulation. Each result row has the entity, a distance or fraction, the hit point and normal, and a sensor flag.",
    } },
    { name: "setUnifiedPhysicsKinematicTargets", text: {
      ko: "드론의 위치 기반 키네마틱 몸체를 포인터 위치로 옮깁니다.",
      en: "Moves the drone's position-kinematic body to the pointer.",
    } },
    { name: "runtime.dataScene.view.pointerToWorld", text: { ko: "포인터를 월드 좌표로 바꿉니다.", en: "Converts a pointer position to world coordinates." } },
  ],
};

export const physicsQueriesControls = {
  kind: { ko: "검색 모양", en: "Query Shape" },
  kinds: {
    ray: { ko: "광선", en: "Ray" },
    circle: { ko: "원", en: "Circle" },
    box: { ko: "사각형", en: "Rectangle" },
    sweep: { ko: "이동 원", en: "Sweeping Circle" },
    nearest: { ko: "가장 가까운 점", en: "Nearest Point" },
  },
  size: { ko: "검색 크기", en: "Query Size" },
  angle: { ko: "방향", en: "Direction" },
  target: { ko: "찾을 대상", en: "Target" },
  targets: {
    all: { ko: "전부", en: "Everything" },
    exhibits: { ko: "전시품", en: "Exhibits" },
    obstacles: { ko: "장애물", en: "Obstacles" },
  },
  sensors: { ko: "센서 포함", en: "Include Sensors" },
  firstOnly: { ko: "첫 물체만", en: "First Hit Only" },
  drawing: { ko: "검색 표시", en: "Query Overlay" },
  hits: { ko: "찾은 물체", en: "Hits" },
  firstObject: { ko: "첫 물체", en: "First Hit" },
  first: { ko: "첫 거리", en: "First Distance" },
  origin: { ko: "시작 위치", en: "Origin" },
  hint: { ko: "화면에서 포인터를 움직이거나 누르면 드론이 따라와 그 자리에서 검색합니다.", en: "Move the pointer or tap the view: the drone follows and searches from there." },
  names: {
    wall: { ko: "벽", en: "wall" },
    column: { ko: "기둥", en: "column" },
    crate: { ko: "상자", en: "crate" },
    alarm: { ko: "경보 발판", en: "alarm pad" },
    jar: { ko: "항아리", en: "jar" },
    bust: { ko: "흉상", en: "bust" },
    gem: { ko: "보석", en: "gem" },
    helmet: { ko: "투구", en: "helmet" },
    idol: { ko: "우상", en: "idol" },
    "": { ko: "?", en: "?" },
  },
};
