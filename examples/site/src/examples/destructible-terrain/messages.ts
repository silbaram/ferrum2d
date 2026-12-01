export const destructibleTerrainCopy = {
  title: { ko: "지형 파괴", en: "Destructible Terrain" },
  summary: { ko: "지형을 깎아 공이 떨어지는 길을 엽니다.", en: "Carve the terrain to open a path for a falling ball." },
  observe: [
    { ko: "깎인 자리가 바로 투명해집니다.", en: "Carved pixels become transparent immediately." },
    { ko: "깎은 부분의 충돌 청크를 다시 만듭니다.", en: "The collision chunks in the edited area are rebuilt." },
    { ko: "공 아래에서 바닥까지 깎으면 공이 구멍을 통과합니다.", en: "Cut all the way through below the ball and it falls through the hole." },
  ],
  about: {
    useCase: { ko: "폭발이나 굴착으로 지형이 바뀌는 게임", en: "Games where blasts or digging reshape terrain." },
    steps: [
      { ko: "공이 지형 위에 멈추는 것을 봅니다.", en: "Watch the ball come to rest on the terrain." },
      { ko: "영역을 누르거나 중앙에 구멍을 냅니다.", en: "Tap the terrain or punch a hole in the center." },
      { ko: "깎인 픽셀과 갱신한 충돌 청크 수를 봅니다.", en: "Read the removed-pixel and rebuilt-chunk counts." },
    ],
    reading: { ko: "녹색 부분은 남은 지형입니다. 공 높이는 화면 아래로 갈수록 값이 커집니다.", en: "The green area is solid terrain. The ball's Y coordinate increases down the screen." },
  },
  api: [
    { name: "createPixelMaskTerrain", text: { ko: "픽셀 단위의 지형을 만듭니다.", en: "Creates pixel-based terrain." } },
    { name: "createPixelMaskTerrainRuntime", text: { ko: "마스크와 충돌 청크를 함께 갱신합니다.", en: "Keeps the mask texture and collision chunks in sync." } },
    { name: "PixelMaskTerrainRuntime.carveCircle", text: { ko: "원 안을 깎아 비웁니다.", en: "Clears the pixels inside a circle." } },
  ],
};
export const destructibleTerrainControls = {
  radius: { ko: "깎기 반경", en: "Brush Radius" }, action: { ko: "깎기", en: "Carve" },
  hole: { ko: "중앙 구멍", en: "Center Hole" }, removed: { ko: "깎인 픽셀", en: "Removed Pixels" },
  rebuilt: { ko: "갱신 청크", en: "Rebuilt Chunks" }, ball: { ko: "공 Y", en: "Ball Y" },
  hint: { ko: "녹색 지형을 눌러 깎으세요.", en: "Tap the green terrain to carve." },
};
