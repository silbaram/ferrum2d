export const shadowsCopy = {
  title: {ko: "조명과 그림자", en: "Lights and Shadows"},
  summary: {ko: "해 질 녘 돌마당에 가로등, 나무, 울타리, 마을 사람이 서 있습니다. 광원과 태양의 방향, 가로등 그림자의 원본을 바꿔 보세요.", en: "A lamp, a tree, a fence, and a villager stand on a stone court at dusk. Change the light, the sun's direction, and what casts the lamp's shadow."},
  observe: [
    {ko: "태양 방위를 돌리면 바닥에 드리운 그림자의 방향이 바뀝니다.", en: "Changing the sun azimuth turns the shadow on the ground."},
    {ko: "낮은 태양은 긴 그림자를 만듭니다.", en: "A lower sun casts a longer shadow."},
    {ko: "부피와 표시 평면은 같은 등불에 다른 모양의 그림자를 만듭니다. 나무·울타리·마을 사람은 늘 표시 평면으로 그림자를 드리웁니다.", en: "The volume and billboard cast different shadows for the same lantern. The tree, fence, and villager always cast as billboards."},
  ],
  about: {
    useCase: {ko: "2D 사물을 공간에 놓고 그림자 모양을 고를 때", en: "Choose how a sprite casts a shadow in a spatial scene."},
    steps: [
      {ko: "광원을 바꿔 푸른 점광원과 따뜻한 태양빛을 비교합니다.", en: "Switch lights to compare the cool point light and warm sun."},
      {ko: "태양이나 혼합을 고른 뒤 방위와 고도를 바꿉니다.", en: "Choose Sun or Both and change the azimuth and elevation."},
      {ko: "그림자 원본을 바꾸고 PCF로 경계를 부드럽게 합니다.", en: "Switch the shadow caster and select PCF to soften its edge."},
    ],
    reading: {ko: "최대 그림자 패스와 그림자 삼각형은 설정을 바꾼 뒤 그림자 맵을 가장 많이 다시 그린 프레임의 값입니다. 렌더러는 그림자 맵이 바뀔 때만 다시 그립니다. 부피는 등불 모델의 삼각형을, 표시 평면은 사각형 하나를 그림자 맵에 그립니다. 사물 그림자를 끄면 나무·울타리·마을 사람의 사각형 셋이 빠집니다. 지형과 등불은 공간 패스가 그리므로 평면 그리기 명령은 0입니다.", en: "Peak Shadow Passes and Shadow Triangles come from the frame that redrew the most shadow maps since the last edit. The renderer redraws the maps only when they change. The volume adds the lantern model's triangles to the map, and the billboard adds one quad. Turning off Scenery Shadows removes the tree, fence, and villager quads. The spatial pass draws the terrain and lantern, so planar render commands stay at zero."},
  },
  api: [
    {name: "runtime.dataScene.reapply", text: {ko: "바꾼 환경 설정을 씬에 적용합니다.", en: "Applies the new environment settings to the scene."}},
    {name: "engine.setDataSceneSpatialCamera", text: {ko: "장면 중심을 기준으로 카메라를 돌립니다.", en: "Orbits the camera around the scene center."}},
    {name: "spatial.environment.lighting", text: {ko: "점광원과 태양의 방향·그림자를 정합니다.", en: "Configures point and directional lighting and their shadows."}},
    {name: "spatial.models / billboards", text: {ko: "그림자를 만드는 부피나 평면을 고릅니다.", en: "Chooses a volume or billboard as the shadow caster."}},
    {name: "rendererStats.spatial", text: {ko: "광원 수와 그림자 맵의 패스·삼각형 수를 읽습니다.", en: "Reports the light counts and the shadow-map passes and triangles."}},
    {name: "loadSpatialGlb / engine.registerDataSceneSpatialModel", text: {ko: "등불 부피 GLB를 읽어 씬의 models가 가리킬 모델로 등록합니다.", en: "Loads the lantern volume GLB and registers it for the scene's models entry."}},
    {name: "renderer.preloadSpatialModels", text: {ko: "WebGPU가 그리기 전에 모델을 GPU에 올립니다.", en: "Uploads the model to the GPU before WebGPU draws it."}},
  ],
};

export const shadowControls = {
  mode: {ko: "광원", en: "Light"},
  point: {ko: "점광원", en: "Point"},
  sun: {ko: "태양", en: "Sun"},
  mixed: {ko: "혼합", en: "Both"},
  azimuth: {ko: "태양 방위", en: "Sun Azimuth"},
  elevation: {ko: "태양 고도", en: "Sun Elevation"},
  source: {ko: "그림자 원본", en: "Shadow Caster"},
  volume: {ko: "부피", en: "Volume"},
  billboard: {ko: "표시 평면", en: "Billboard"},
  off: {ko: "끄기", en: "Off"},
  filter: {ko: "그림자 경계", en: "Shadow Edge"},
  hard: {ko: "선명하게", en: "Hard"},
  pcf3: {ko: "PCF", en: "PCF"},
  passes: {ko: "최대 그림자 패스", en: "Peak Shadow Passes"},
  triangles: {ko: "그림자 삼각형", en: "Shadow Triangles"},
  scenery: {ko: "사물 그림자", en: "Scenery Shadows"},
};
