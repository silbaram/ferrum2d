export const effectsCopy = {
  title: {ko: "화면 효과", en: "Spatial Screen Effects"},
  summary: {ko: "해 질 녘 마을 모퉁이입니다. 불 켜진 집과 석등, 덤불과 소나무, 발광 창에 안개·빛 번짐·초점 효과를 하나씩 또는 분위기 묶음으로 적용해 보세요.", en: "A village corner at dusk. Apply fog, bloom, and focus effects one by one, or as a mood, to a house with lit windows, stone lanterns, bushes, pines, and a glowing window."},
  observe: [
    {ko: "안개를 켜면 먼 소나무와 집이 안개색에 가까워집니다. Bloom은 그림에서 밝은 곳, 곧 창과 석등 불빛 주변으로만 빛을 퍼뜨립니다.", en: "Fog shifts the far pine and the house toward the fog color. Bloom spreads light only around the bright parts of the pictures: the windows and the lantern lights."},
    {ko: "DOF를 켜면 초점 거리에서 벗어난 부분이 흐려집니다. 분위기의 '등불 밤'은 Bloom·AO·ACES를, '안개 낀 새벽'은 안개·ACES를 함께 켭니다.", en: "DOF blurs surfaces away from the focus distance. The Lantern Night mood turns on Bloom, AO, and ACES together, and Misty Dawn turns on fog and ACES."},
  ],
  about: {
    useCase: {ko: "깊이가 있는 장면에서 효과를 하나씩 비교하거나 조합할 때", en: "Compare and combine effects that use the color and depth of a spatial scene."},
    steps: [
      {ko: "안개를 켜고 앞쪽 소나무와 뒤쪽 소나무·집의 색을 비교합니다.", en: "Turn on Fog and compare the near pine with the far pine and the house."},
      {ko: "Bloom을 켜서 창 주변을 보고, AO로 단차 주변의 음영을 비교합니다.", en: "Inspect the glow around the window with Bloom and the shading around the steps with AO."},
      {ko: "분위기에서 '등불 밤'과 '사진 초점'을 차례로 골라 효과 묶음을 비교합니다.", en: "Pick Lantern Night, then Photo Focus, under Mood to compare the sets of effects."},
    ],
    reading: {ko: "켜진 효과는 적용된 씬에서 읽습니다. 샘플 예산은 렌더러에서 읽으며, 효과를 끄면 0입니다. 이 장면에서는 다섯 효과가 합성 패스 하나를 함께 씁니다. 공간 패스가 장면을 그리므로 평면 그리기 명령은 0입니다.", en: "Active Effects lists the settings in the applied scene. The sample budgets come from the renderer and drop to zero when their effect is off. In this scene the five effects share one composite pass. The spatial pass draws the scene, so planar render commands stay at zero."},
  },
  api: [
    {name: "runtime.dataScene.reapply", text: {ko: "바꾼 환경 설정을 씬에 적용합니다.", en: "Applies the new environment settings to the scene."}},
    {name: "engine.setDataSceneSpatialCamera", text: {ko: "장면 중심을 기준으로 카메라를 돌립니다.", en: "Orbits the camera around the scene center."}},
    {name: "spatial.environment", text: {ko: "안개, Bloom, AO, DOF와 색 보정을 조합합니다.", en: "Combines fog, bloom, ambient occlusion, depth of field, and color grading."}},
    {name: "rendererStats.spatial", text: {ko: "Bloom·AO·DOF 샘플 예산과 보이는 모델 수를 읽습니다.", en: "Reports the Bloom, AO, and DOF sample budgets and the visible models."}},
    {name: "loadSpatialGlb / engine.registerDataSceneSpatialModel", text: {ko: "발광 창 GLB를 읽어 씬의 models가 가리킬 모델로 등록합니다.", en: "Loads the glowing window GLB and registers it for the scene's models entry."}},
    {name: "renderer.preloadSpatialModels", text: {ko: "WebGPU가 그리기 전에 모델을 GPU에 올립니다.", en: "Uploads the model to the GPU before WebGPU draws it."}},
  ],
};

export const effectControls = {
  fog: {ko: "안개", en: "Fog"},
  bloom: {ko: "Bloom", en: "Bloom"},
  ambientOcclusion: {ko: "AO", en: "AO"},
  depthOfField: {ko: "DOF", en: "DOF"},
  colorGrading: {ko: "ACES", en: "ACES"},
  none: {ko: "없음", en: "None"},
  mood: {ko: "분위기", en: "Mood"},
  dawn: {ko: "안개 낀 새벽", en: "Misty Dawn"}, night: {ko: "등불 밤", en: "Lantern Night"},
  photo: {ko: "사진 초점", en: "Photo Focus"}, clear: {ko: "모두 끄기", en: "All Off"},
  active: {ko: "켜진 효과", en: "Active Effects"},
  bloomSamples: {ko: "Bloom 샘플 예산", en: "Bloom Sample Budget"},
  aoSamples: {ko: "AO 샘플 예산", en: "AO Sample Budget"},
  dofSamples: {ko: "DOF 샘플 예산", en: "DOF Sample Budget"},
  drawn: {ko: "보이는 모델", en: "Visible Models"},
};
