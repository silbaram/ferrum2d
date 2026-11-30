export const effectsCopy = {
  title: {ko: "화면 효과", en: "Spatial Screen Effects"},
  summary: {ko: "발광 창과 앞뒤의 나무에 안개·빛 번짐·초점 효과를 적용해 보세요.", en: "Compare fog, bloom, and focus across a glowing window and two trees at different depths."},
  observe: [
    {ko: "안개를 켜면 먼 나무가 안개색에 가까워집니다.", en: "Fog shifts the distant tree toward the fog color."},
    {ko: "Bloom은 밝은 창 주변으로 빛을 퍼뜨립니다.", en: "Bloom spreads light around the bright window."},
    {ko: "DOF를 켜면 초점 거리에서 벗어난 부분이 흐려집니다.", en: "DOF blurs surfaces away from the focus distance."},
  ],
  about: {
    useCase: {ko: "깊이가 있는 장면에서 효과를 하나씩 비교하거나 조합할 때", en: "Compare and combine effects that use the color and depth of a spatial scene."},
    steps: [
      {ko: "안개를 켜고 앞쪽 나무와 뒤쪽 나무의 색을 비교합니다.", en: "Turn on Fog and compare the colors of the near and far trees."},
      {ko: "Bloom을 켜서 창 주변을 보고, AO로 단차 주변의 음영을 비교합니다.", en: "Inspect the glow around the window with Bloom and the shading around the steps with AO."},
      {ko: "DOF로 초점 밖을 흐리게 하고 ACES로 밝은 부분의 색조를 비교합니다.", en: "Use DOF for out-of-focus blur and ACES to compare the tones in bright areas."},
    ],
    reading: {ko: "켜진 효과는 적용된 씬에서 읽습니다. 효과 드로우 콜은 렌더러에서 읽으며 여러 효과가 한 패스를 공유할 수 있습니다. 공간 패스가 장면을 그리므로 평면 그리기 명령은 0입니다.", en: "Active Effects lists the settings in the applied scene. Effect Draw Calls comes from the renderer. Several effects can share a pass. The spatial pass draws the scene, so planar render commands stay at zero."},
  },
  api: [
    {name: "runtime.dataScene.reapply", text: {ko: "바꾼 환경 설정을 씬에 적용합니다.", en: "Applies the new environment settings to the scene."}},
    {name: "engine.setDataSceneSpatialCamera", text: {ko: "장면 중심을 기준으로 카메라를 돌립니다.", en: "Orbits the camera around the scene center."}},
    {name: "spatial.environment", text: {ko: "안개, Bloom, AO, DOF와 색 보정을 조합합니다.", en: "Combines fog, bloom, ambient occlusion, depth of field, and color grading."}},
    {name: "rendererStats.spatial", text: {ko: "효과 드로우 콜과 DOF 샘플 예산을 읽습니다.", en: "Reports effect draw calls and the DOF sample budget."}},
  ],
};

export const effectControls = {
  fog: {ko: "안개", en: "Fog"},
  bloom: {ko: "Bloom", en: "Bloom"},
  ambientOcclusion: {ko: "AO", en: "AO"},
  depthOfField: {ko: "DOF", en: "DOF"},
  colorGrading: {ko: "ACES", en: "ACES"},
  none: {ko: "없음", en: "None"},
  active: {ko: "켜진 효과", en: "Active Effects"},
  draws: {ko: "효과 드로우 콜", en: "Effect Draw Calls"},
  samples: {ko: "DOF 샘플 예산", en: "DOF Sample Budget"},
  drawn: {ko: "보이는 모델", en: "Visible Models"},
};
