export const shadowsCopy = {
  title: {ko: "조명과 그림자", en: "Lights and Shadows"},
  summary: {ko: "등불의 그림자를 보며 광원과 그림자 원본을 바꿔 보세요.", en: "Change the light and the shape that casts the lantern’s shadow."},
  observe: [
    {ko: "태양 방위를 돌리면 바닥에 드리운 그림자의 방향이 바뀝니다.", en: "Changing the sun azimuth turns the shadow on the ground."},
    {ko: "낮은 태양은 긴 그림자를 만듭니다.", en: "A lower sun casts a longer shadow."},
    {ko: "부피와 표시 평면은 같은 등불에 다른 모양의 그림자를 만듭니다.", en: "The volume and billboard cast different shadows for the same lantern."},
  ],
  about: {
    useCase: {ko: "2D 사물을 공간에 놓고 그림자 모양을 고를 때", en: "Choose how a sprite casts a shadow in a spatial scene."},
    steps: [
      {ko: "광원을 바꿔 푸른 점광원과 따뜻한 태양빛을 비교합니다.", en: "Switch lights to compare the cool point light and warm sun."},
      {ko: "태양이나 혼합을 고른 뒤 방위와 고도를 바꿉니다.", en: "Choose Sun or Both and change the azimuth and elevation."},
      {ko: "그림자 원본을 바꾸고 PCF로 경계를 부드럽게 합니다.", en: "Switch the shadow caster and select PCF to soften its edge."},
    ],
    reading: {ko: "최대 그림자 패스는 설정을 적용한 뒤 한 프레임에서 그림자 맵을 가장 많이 그린 횟수입니다. 지형과 등불은 공간 패스가 그리므로 평면 그리기 명령은 0입니다.", en: "Peak Shadow Passes is the most shadow-map passes in a frame since the last edit. The spatial pass draws the terrain and lantern, so planar render commands stay at zero."},
  },
  api: [
    {name: "runtime.dataScene.reapply", text: {ko: "바꾼 환경 설정을 씬에 적용합니다.", en: "Applies the new environment settings to the scene."}},
    {name: "engine.setDataSceneSpatialCamera", text: {ko: "장면 중심을 기준으로 카메라를 돌립니다.", en: "Orbits the camera around the scene center."}},
    {name: "spatial.environment.lighting", text: {ko: "점광원과 태양의 방향·그림자를 정합니다.", en: "Configures point and directional lighting and their shadows."}},
    {name: "spatial.models / billboards", text: {ko: "그림자를 만드는 부피나 평면을 고릅니다.", en: "Chooses a volume or billboard as the shadow caster."}},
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
  drawn: {ko: "빌보드", en: "Billboards"},
};
