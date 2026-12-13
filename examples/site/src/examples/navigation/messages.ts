export const navigationCopy = {
  title: { ko: "길 찾기", en: "Pathfinding" },
  summary: {
    ko: "정원 미로에서 목적지를 찍으면 엔진이 흙길·잔디·진흙의 비용을 따져 가장 싼 길로 정찰 로봇을 걸립니다. 걷는 중에 산울타리를 심거나 진흙을 뿌리면 그 자리에서 다시 찾습니다.",
    en: "Pick a destination in a garden maze and the engine weighs the dirt path, grass, and mud to walk the scout along the cheapest way. Plant a hedge or spread mud while it walks and the route is found again from where it stands.",
  },
  observe: [
    {
      ko: "흙길(비용 1)은 잔디(2)보다 싸서 조금 돌아가도 길을 따라갑니다. 진흙 비용을 올리면 진흙밭을 피해 돌아가는 길로 바뀌고, 1로 내리면 가로질러 갑니다.",
      en: "The dirt path (cost 1) is cheaper than grass (2), so the route follows it even with a small detour. Raise the mud cost and the route goes around the mud; drop it to 1 and it cuts straight through.",
    },
    {
      ko: "물과 산울타리는 비용 0이라 지나갈 수 없습니다. 경로 위에 산울타리를 심으면 다시 찾기가 1 늘고 새 길이 그려집니다.",
      en: "Water and hedges have cost 0, so they cannot be crossed. Plant a hedge on the route and the replan count goes up by one with a new route drawn.",
    },
  ],
  about: {
    useCase: { ko: "클릭해서 이동하는 게임, 땅마다 걷기 어려움이 다른 지도, 플레이 중에 바뀌는 장애물", en: "Click-to-move games, maps where ground is harder to cross in places, and obstacles that change during play." },
    steps: [
      { ko: "오른쪽 아래 빈터를 눌러 목적지를 정하세요.", en: "Press the open ground at the bottom right to set a destination." },
      { ko: "산울타리나 진흙을 골라 경로가 지나는 칸을 눌러 보세요.", en: "Pick Hedge or Mud and press a cell on the route." },
      { ko: "진흙 비용을 바꾸고 칸 비용을 켜서 경로 비용을 비교하세요.", en: "Change the mud cost, turn on Cell Costs, and compare the route cost." },
    ],
    reading: {
      ko: "땅 그림은 타일 맵(collisionTilemap)이고, 길 찾기는 같은 크기의 navigation 격자 비용을 씁니다. 엔진은 비용의 합이 가장 작은 길을 찾고, 경로 길이는 실제 거리, 경로 비용은 경로가 지나는 칸의 비용을 더한 값입니다. "
        + "심은 산울타리와 진흙은 미리 둔 스프라이트를 dataScene.updateSprites로 옮기거나 숨기고, setDataSceneNavigationCost로 칸 비용만 바꿉니다.",
      en: "The ground is a tile map (collisionTilemap), and pathfinding uses a navigation grid of the same size with a cost per cell. The engine finds the way with the smallest total cost; the path length is the real distance and the route cost adds up the cells the route enters. "
        + "Planted hedges and mud move or hide sprites set aside in the scene with dataScene.updateSprites, and setDataSceneNavigationCost changes only the cell's cost.",
    },
  },
  api: [
    { name: "navigation.costs", text: { ko: "칸마다 걷는 비용을 둡니다. 0은 지나갈 수 없습니다.", en: "Gives each cell a walking cost; 0 cannot be crossed." } },
    { name: "engine.queryTilemapNavigationPath", text: { ko: "경로 점과 길이를 읽습니다.", en: "Reads the route's points and length." } },
    { name: "engine.moveDataSceneActorTo", text: { ko: "엔진이 목적지까지 주인공을 걸립니다.", en: "The engine walks the main actor to the destination." } },
    { name: "engine.setDataSceneNavigationCost", text: { ko: "플레이 중에 칸 비용을 바꿉니다. 걷는 중이면 경로를 다시 찾습니다.", en: "Changes a cell's cost during play; a walk in progress finds its way again." } },
    { name: "dataScene.updateSprites", text: { ko: "몸체 없는 스프라이트를 인스턴스 id로 옮기고 숨깁니다. 씬을 다시 적용하지 않습니다.", en: "Moves and hides bodyless sprites by instance id, without applying the scene again." } },
  ],
};
export const navigationControls = {
  mode: { ko: "조작", en: "Tool" },
  target: { ko: "목적지", en: "Destination" },
  hedge: { ko: "산울타리", en: "Hedge" },
  mud: { ko: "진흙", en: "Mud" },
  mudCost: { ko: "진흙 비용", en: "Mud Cost" },
  dots: { ko: "경로 점", en: "Path Dots" },
  costs: { ko: "칸 비용", en: "Cell Costs" },
  hint: { ko: "칸을 눌러 목적지를 고르거나, 산울타리·진흙을 심고 다시 눌러 거둡니다.", en: "Press a cell to choose a destination, or plant a hedge or mud and press again to remove it." },
  points: { ko: "경로 점", en: "Path Points" },
  distance: { ko: "경로 길이", en: "Path Length" },
  cost: { ko: "경로 비용", en: "Route Cost" },
  replans: { ko: "다시 찾기", en: "Replans" },
  state: { ko: "이동", en: "Movement" },
  idle: { ko: "대기", en: "Idle" },
  moving: { ko: "이동 중", en: "Moving" },
  arrived: { ko: "도착", en: "Arrived" },
  blocked: { ko: "막힘", en: "Blocked" },
  noPath: { ko: "경로 없음", en: "No path" },
  cancelled: { ko: "취소", en: "Cancelled" },
};
