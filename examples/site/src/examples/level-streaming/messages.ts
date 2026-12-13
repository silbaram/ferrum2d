export const levelStreamingCopy = {
  title: { ko: "레벨 스트리밍", en: "Level Streaming" },
  summary: {
    ko: "3 × 3 조각으로 나뉜 세계를 걸어 다니면, 화면에 들어오는 조각의 그림을 불러오고 멀어진 조각은 해제합니다. 불러오기 정책과 느린 연결로 조각이 늦게 뜨는 경우를 만들어 보세요.",
    en: "Walk a world cut into 3 × 3 chunks: chunks coming into view are loaded and chunks left behind are released. Use the loading policy and a slow connection to make chunks appear late.",
  },
  observe: [
    {
      ko: "모서리 지도의 칸이 조각의 상태입니다: 어두우면 비어 있음, 노랗게 깜박이면 받는 중, 밝으면 불러옴. 흰 테두리가 지금 화면입니다.",
      en: "The corner map shows each chunk's state: dark is empty, blinking amber is on its way, bright is loaded. The white frame is the view.",
    },
    {
      ko: "'보이는 곳만'에 느린 연결을 켜고 경계를 넘으면 새 땅이 늦게 나타나고 '늦게 보인 조각'이 늘어납니다. '한 조각 미리'로 바꾸면 미리 받아 두어 늦지 않습니다.",
      en: "With Only What Is Seen and a slow connection, crossing an edge shows the new ground late and Late Chunks goes up. One Chunk Ahead loads it beforehand, so nothing is late.",
    },
  ],
  about: {
    useCase: { ko: "넓은 맵에서 플레이어 근처 조각의 자원만 메모리에 둘 때", en: "Keep only the chunks near the player in memory on a large map." },
    steps: [
      { ko: "방향키나 화면을 눌러 끌어 마을에서 동쪽으로 걸어갑니다.", en: "Walk east from the village with the arrow keys, or by holding on the view." },
      { ko: "느린 연결을 켜고 지도의 먼 칸을 눌러 이동한 뒤 늦게 뜨는 조각을 봅니다.", en: "Turn on Slow Connection, tap a far chunk on the map to travel there, and watch it load late." },
      { ko: "정책을 '한 조각 미리'로 바꿔 같은 이동을 하고, 불러온 조각 수와 텍스처 바이트를 비교합니다.", en: "Switch the policy to One Chunk Ahead, travel again, and compare the loaded chunks and texture bytes." },
    ],
    reading: {
      ko: "LevelChunkStreamer.plan에 지금 화면의 범위를 주면 보이는 조각, 미리 받을 조각, 남겨 둘 조각과 해제할 조각을 돌려줍니다. 여유는 조각 단위라 한 조각 미리는 화면 둘레 한 조각씩을 더 받습니다. "
        + "불러온 조각이 바뀌면 그 조각의 땅 스프라이트를 실행 중인 씬에 더하거나 뺍니다(dataScene.addInstances·removeInstances). 씬을 다시 적용하지 않으므로 여행자와 카메라는 그대로 움직입니다. 해제 바이트는 렌더러가 보고하는 텍스처 크기의 차이입니다.",
      en: "Give LevelChunkStreamer.plan the view's rectangle and it returns the chunks in view, the ones to load ahead, the ones to keep, and the ones to release. Margins count in chunks, so One Chunk Ahead loads one more chunk all around the view. "
        + "When the loaded chunks change, their ground sprites are added to or removed from the running scene (dataScene.addInstances and removeInstances). The scene is not applied again, so the traveller and camera keep moving. Released bytes are the difference in the renderer's texture size.",
    },
  },
  api: [
    { name: "LevelChunkStreamer.plan", text: { ko: "화면 범위에서 불러올 조각과 해제할 조각을 구합니다.", en: "Finds the chunks to load and to release for the view." } },
    { name: "engine.loadAssets / releaseAssets", text: { ko: "조각의 그림을 불러오고 해제합니다.", en: "Loads and releases each chunk's picture." } },
    { name: "dataScene.addInstances / removeInstances", text: { ko: "그림이 도착한 조각을 실행 중인 씬에 더하고, 해제할 조각을 뺍니다. 다른 개체의 handle은 그대로입니다.", en: "Adds a chunk to the running scene once its picture arrives and removes the ones to release; every other entity keeps its handle." } },
    { name: "renderer.resourceStats", text: { ko: "실제로 남은 텍스처 수와 크기를 읽습니다.", en: "Reads the count and size of resident renderer textures." } },
  ],
};
export const chunkNames: Record<string, { ko: string; en: string }> = {
  "chunk-0-0": { ko: "설산", en: "Snowy peaks" }, "chunk-1-0": { ko: "고개", en: "Mountain pass" }, "chunk-2-0": { ko: "빙하 호수", en: "Glacier lake" },
  "chunk-0-1": { ko: "숲", en: "Forest" }, "chunk-1-1": { ko: "마을", en: "Village" }, "chunk-2-1": { ko: "풍차 밭", en: "Windmill fields" },
  "chunk-0-2": { ko: "늪", en: "Swamp" }, "chunk-1-2": { ko: "강 하구", en: "River mouth" }, "chunk-2-2": { ko: "해변", en: "Beach" },
};
export const levelStreamingControls = {
  policy: { ko: "불러오기 정책", en: "Loading Policy" },
  visible: { ko: "보이는 곳만", en: "Only What Is Seen" },
  retain: { ko: "지나온 곳 남기기", en: "Keep What Was Left" },
  preload: { ko: "한 조각 미리", en: "One Chunk Ahead" },
  slow: { ko: "느린 연결", en: "Slow Connection" },
  map: { ko: "조각 지도", en: "Chunk Map" },
  region: { ko: "지역", en: "Region" },
  loaded: { ko: "불러온 조각", en: "Loaded Chunks" },
  fetching: { ko: "받는 중", en: "Fetching" },
  late: { ko: "늦게 보인 조각", en: "Late Chunks" },
  released: { ko: "최근 해제 바이트", en: "Last Released Bytes" },
  arrived: { ko: "도착", en: "Arrived" },
  releasedEvent: { ko: "해제", en: "Released" },
  lateEvent: { ko: "늦게 보임", en: "Seen Late" },
  hint: { ko: "방향키·WASD로 걷거나 화면을 누른 채 끌고, 지도의 칸을 누르면 그곳으로 갑니다.", en: "Walk with the arrow keys or WASD, or hold and drag on the view; tap a chunk on the map to go there." },
};
