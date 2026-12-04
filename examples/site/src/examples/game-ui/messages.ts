export const gameUiCopy = {
  title: { ko: "게임 UI", en: "Game UI" },
  summary: { ko: "체력 HUD를 바꾸고 일반 확대와 9-slice 창을 비교합니다.", en: "Change a health HUD and compare a stretched panel with a 9-slice panel." },
  observe: [
    { ko: "HUD는 장면 위에 체력 값을 보여 줍니다.", en: "The HUD shows health above the scene." },
    { ko: "너비만 늘려 보세요. 왼쪽 창의 청록색 모서리 장식도 옆으로 늘어납니다.", en: "Increase just the width. The turquoise corner stones stretch sideways on the left." },
    { ko: "오른쪽은 크기가 달라져도 모서리의 크기가 유지됩니다.", en: "On the right, the corners retain their size as the panel changes." },
  ],
  about: {
    useCase: { ko: "게임 상태를 보여 주거나 같은 테두리를 여러 크기의 창에 쓸 때", en: "Show game state and reuse a frame at different panel sizes." },
    steps: [
      { ko: "체력을 내리면 위쪽 HUD의 막대가 줄어듭니다.", en: "Lower Health to shorten the bar at the top." },
      { ko: "창 너비와 높이를 바꿔 두 창의 모서리를 비교하세요.", en: "Change the panel width and height and compare their corners." },
      { ko: "씬 파일에서 오른쪽 창의 9-slice 경계를 확인하세요.", en: "Inspect the right panel's 9-slice borders in the scene file." },
    ],
    reading: { ko: "같은 24×24 그림을 씁니다. 왼쪽은 한 명령으로, 오른쪽은 아홉 조각으로 그립니다.", en: "Both panels use the same 24×24 image. The left draws in one command and the right in nine pieces." },
  },
  api: [
    { name: "createFerrumRuntime({ hud })", text: { ko: "체력 값으로 접근 가능한 HUD 막대를 만듭니다.", en: "Builds an accessible HUD meter from a health value." } },
    { name: "components.visual.nineSlice", text: { ko: "네 모서리 크기를 유지하며 창을 늘립니다.", en: "Resizes a panel while preserving the four corners." } },
    { name: "frame.renderCommandBuffer", text: { ko: "두 창의 조각 수와 모서리 크기를 읽습니다.", en: "Reads the panel elements and corner size." } },
  ],
};

export const gameUiControls = {
  width: { ko: "창 너비", en: "Panel Width" },
  height: { ko: "창 높이", en: "Panel Height" },
  health: { ko: "체력", en: "Health" },
  comparison: { ko: "일반 / 9-slice", en: "Stretched / 9-slice" },
  corner: { ko: "모서리", en: "Corner" },
  hint: { ko: "왼쪽은 일반 확대, 오른쪽은 9-slice입니다.", en: "Stretch on the left. 9-slice on the right." },
};
