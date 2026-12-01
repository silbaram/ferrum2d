export const navigationCopy = {
  title: { ko: "길 찾기", en: "Pathfinding" },
  summary: { ko: "목적지를 찍고 벽 칸을 바꿔 엔진이 찾은 경로를 봅니다.", en: "Choose a destination and edit wall cells to see how the engine routes around them." },
  observe: [
    { ko: "벽 너머의 목적지까지 경로가 표시됩니다.", en: "The path reaches a destination on the other side of the wall." },
    { ko: "길을 막거나 열면 그 자리에서 새 경로를 계산합니다.", en: "Blocking or opening a cell recalculates the path from the current position." },
    { ko: "경로 점 수와 길이는 엔진 조회 결과입니다.", en: "The point count and length come from the engine path query." },
  ],
  about: {
    useCase: { ko: "클릭 이동과 런타임에 바뀌는 장애물", en: "Click-to-move maps with obstacles that change during play." },
    steps: [
      { ko: "벽 건너편의 빈 칸을 누릅니다.", en: "Tap an open cell across the wall." },
      { ko: "벽 칠하기에서 경로가 지나는 칸을 막아 봅니다.", en: "Choose Paint Walls and block a cell on the route." },
      { ko: "위치에서 새로 찾은 경로와 길이를 비교합니다.", en: "Compare the new route and its length from the current position." },
    ],
    reading: { ko: "노란 선은 직전 길 찾기 조회를 표시합니다. 벽 편집 후 실행한 조회만 다시 찾기 횟수에 넣습니다.", en: "The line shows the most recent path query. The replan count tracks queries after wall edits." },
  },
  api: [
    { name: "engine.queryTilemapNavigationPath", text: { ko: "경로 점과 길이를 읽습니다.", en: "Reads the path points and distance." } },
    { name: "engine.moveDataSceneActorTo", text: { ko: "엔진이 목적지까지 캐릭터를 움직입니다.", en: "Lets the engine move the actor toward the destination." } },
    { name: "engine.setDataSceneNavigationCost", text: { ko: "0인 칸은 길을 막습니다.", en: "A zero-cost cell blocks the path." } },
  ],
};
export const navigationControls = {
  mode: { ko: "조작", en: "Tool" },
  target: { ko: "목적지", en: "Destination" },
  wall: { ko: "벽 칠하기", en: "Paint Walls" },
  hint: { ko: "칸을 눌러 목적지를 고르거나 벽을 칠하고 지웁니다.", en: "Tap a cell to choose a destination or toggle a wall." },
  points: { ko: "경로 점", en: "Path Points" },
  distance: { ko: "경로 길이", en: "Path Length" },
  replans: { ko: "다시 찾기", en: "Replans" },
  state: { ko: "이동", en: "Movement" },
  idle: { ko: "대기", en: "Idle" },
  moving: { ko: "이동 중", en: "Moving" },
  arrived: { ko: "도착", en: "Arrived" },
  blocked: { ko: "막힘", en: "Blocked" },
  noPath: { ko: "경로 없음", en: "No path" },
  cancelled: { ko: "취소", en: "Cancelled" },
};
