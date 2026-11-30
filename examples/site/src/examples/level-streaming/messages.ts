export const levelStreamingCopy = {
  title: { ko: "레벨 스트리밍", en: "Level Streaming" },
  summary: { ko: "구역을 바꾸며 텍스처가 들어오고 나가는 것을 봅니다.", en: "Switch zones and watch textures arrive and leave." },
  observe: [
    { ko: "선택한 구역 한 곳을 불러옵니다.", en: "One zone is loaded at a time." },
    { ko: "공통 바닥은 남고, 떠난 구역의 건물 텍스처는 해제됩니다.", en: "Shared ground stays loaded while the previous zone's building texture is released." },
    { ko: "크기가 다른 텍스처를 바꾸면 바이트 수가 달라집니다.", en: "The byte count changes as different-sized textures are swapped in." },
  ],
  about: {
    useCase: { ko: "큰 레벨에서 화면에 가까운 구역의 자원만 유지할 때", en: "Keep only the resources near the view in a large level." },
    steps: [
      { ko: "서쪽을 열어 구역과 공통 바닥을 불러옵니다.", en: "Open West to load the zone and shared ground." },
      { ko: "중앙이나 동쪽을 열어 이전 구역의 해제량을 봅니다.", en: "Open Center or East to see how much the previous zone released." },
      { ko: "처음 값으로 돌아가면 구역 텍스처를 모두 해제합니다.", en: "Reset to release all zone textures." },
    ],
    reading: { ko: "바이트는 렌더러가 보고하는 텍스처 크기 추정치입니다.", en: "Bytes are the renderer's estimated texture size." },
  },
  api: [
    { name: "LevelChunkStreamer.plan", text: { ko: "보이는 구역과 해제할 구역을 구합니다.", en: "Finds the visible chunks and the chunks to unload." } },
    { name: "engine.loadAssets / releaseAssets", text: { ko: "구역이 필요로 하는 파일을 불러오고 해제합니다.", en: "Loads and releases the assets required by the zones." } },
    { name: "renderer.resourceStats", text: { ko: "실제로 남은 텍스처 수와 크기를 읽습니다.", en: "Reads the count and size of resident renderer textures." } },
  ],
};
export const levelStreamingControls = {
  zone: { ko: "구역", en: "Zone" },
  overview: { ko: "지도", en: "Map" },
  west: { ko: "서쪽", en: "West" }, center: { ko: "중앙", en: "Center" }, east: { ko: "동쪽", en: "East" },
  chunks: { ko: "로드 구역", en: "Loaded Zones" },
  bytes: { ko: "텍스처 바이트", en: "Texture Bytes" },
  released: { ko: "최근 해제 바이트", en: "Last Released Bytes" },
  phase: { ko: "전환 상태", en: "Transition" },
  ready: { ko: "준비", en: "Ready" }, loading: { ko: "불러오는 중", en: "Loading" }, failed: { ko: "실패", en: "Failed" },
};
