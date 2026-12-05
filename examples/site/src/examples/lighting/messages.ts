export const lightingCopy = {
  title: { ko: "조명", en: "Lighting" },
  summary: {
    ko: "지하 유적을 포인터를 따라가는 등불과 깜빡이는 횃불 두 개로 비추고, 노멀 맵의 돋을새김과 기둥 그림자가 빛을 따라 바뀌는 것을 봅니다.",
    en: "Light an underground crypt with a lantern that follows the pointer and two flickering torches, and watch the normal-mapped relief and the pillars' shadows follow the light.",
  },
  observe: [
    {
      ko: "등불을 돋을새김 판의 위아래나 기둥의 양옆으로 옮기면 빛을 받는 면이 바뀝니다. 벽·기둥·상자는 노멀 맵이 있어 평평한 그림인데도 높낮이가 보입니다.",
      en: "Move the lantern above or below the carved panel, or to either side of a pillar, and the lit faces change. The wall, pillars, and chest have normal maps, so flat pictures show depth.",
    },
    {
      ko: "기둥은 가림막이라 각 빛의 반대쪽으로 그림자가 늘어집니다. 횃불을 끄면 등불 하나의 그림자만, 그림자를 끄면 빛이 기둥을 지나 벽까지 닿습니다.",
      en: "The pillars are occluders, so each light casts their shadows away from it. With the torches off only the lantern's shadows remain; with shadows off the light passes the pillars to the wall.",
    },
  ],
  about: {
    useCase: { ko: "어두운 실내, 동굴, 밤 장면에서 빛의 방향과 그림자를 표현할 때", en: "Show light direction and shadows in dark interiors, caves, and night scenes." },
    steps: [
      { ko: "화면에서 포인터를 움직여 등불을 옮기세요. 광원 X·Y로도 옮길 수 있습니다.", en: "Move the pointer on the view to carry the lantern, or set Light X and Y." },
      { ko: "빛 색, 횃불, 그림자를 바꾸며 같은 자리를 비교하세요.", en: "Change the light color, torches, and shadows, and compare the same spot." },
      { ko: "조명을 끄고 원래 그림과 노멀 드로우 수를 비교하세요.", en: "Turn lighting off to compare the original picture and the normal draw count." },
    ],
    reading: {
      ko: "씬 문서의 lighting은 lit 프로필로, 주변광(ambientIrradiance), 점광원 셋(등불·횃불 둘), 기둥 모양의 볼록 가림막(polygonOccluders), 그림자 설정을 가집니다. "
        + "벽·기둥·상자는 수광 재질이라 자기 색에 빛을 곱하고, 횃불 불꽃은 수광하지 않아 늘 밝습니다. 벽은 꽉 찬 그림이라 opaque, 기둥과 상자는 둘레가 투명해 투명한 픽셀을 버리는 cutout입니다. 기둥은 shadowMask 0이라 자기가 드리운 그림자에 가려지지 않습니다. "
        + "노멀 맵은 픽셀마다 표면이 향하는 방향을 저장하고, 점광원의 height가 빛이 표면 위로 얼마나 떠 있는지를 정합니다. "
        + "횃불의 깜빡임은 씬 문서를 매 프레임 바꾸지 않고 렌더에 넘기는 사본의 세기만 바꿉니다. 노멀 드로우는 노멀 맵을 그리는 추가 호출 수입니다.",
      en: "The scene document's lighting uses the lit profile, with ambient irradiance, three point lights (the lantern and two torches), convex occluders shaped like the pillars (polygonOccluders), and shadow settings. "
        + "The wall, pillars, and chest are light receivers that multiply their color by the light, while the torch flames receive none and stay bright. The wall fills its picture and is opaque; the pillars and chest have transparent edges and are cutout, which drops transparent pixels. The pillars have shadowMask 0, so their own shadows do not cover them. "
        + "A normal map stores the direction each pixel faces, and a point light's height sets how far above the surface it hangs. "
        + "The torches flicker without changing the scene document every frame: only the copy handed to the renderer changes intensity. Normal draws count the extra calls that draw normal maps.",
    },
  },
  api: [
    { name: "components.visual.normalTexture", text: { ko: "색 텍스처와 같은 크기의 노멀 맵을 연결합니다.", en: "Binds a normal map matching the color texture." } },
    { name: "lighting.pointLights / polygonOccluders / shadows", text: {
      ko: "점광원마다 위치·반경·높이·색·세기를, 볼록 가림막과 그림자 색을 씬에 적습니다.",
      en: "Writes each point light's position, radius, height, color, and intensity, plus convex occluders and the shadow color, in the scene.",
    } },
    { name: "components.visual.lighting", text: {
      ko: "sprite를 수광 재질(opaque·cutout)로 만들고, shadowMask로 어떤 그림자를 받을지 고릅니다.",
      en: "Makes a sprite a light receiver (opaque or cutout) and picks which shadows it takes with shadowMask.",
    } },
    { name: "dataScene.reapply(document, { flatLightingPreparer })", text: {
      ko: "lit 문서는 렌더러가 텍스처를 먼저 검사해야 해서, 런타임을 만든 뒤 렌더러를 넘겨 다시 적용합니다.",
      en: "A lit document needs the renderer to check its textures first, so it is applied again with the renderer once the runtime exists.",
    } },
    { name: "runtime.dataScene.view.lighting", text: { ko: "매 프레임 월드 조명을 렌더 좌표로 바꿔 넘깁니다. 깜빡이는 사본도 여기서 넘깁니다.", en: "Converts the world lighting to render coordinates every frame; the flickering copy goes through it too." } },
    { name: "rendererStats.normalDrawCalls", text: { ko: "노멀을 그리는 추가 호출 수입니다.", en: "Counts the extra normal-map draws." } },
  ],
};

export const lightingControls = {
  enabled: { ko: "조명 적용", en: "Lighting" },
  position: { ko: "광원 X", en: "Light X" },
  positionY: { ko: "광원 Y", en: "Light Y" },
  color: { ko: "빛 색", en: "Light Color" },
  warm: { ko: "따뜻한 빛", en: "Warm" },
  cool: { ko: "차가운 빛", en: "Cool" },
  green: { ko: "초록 빛", en: "Green" },
  torches: { ko: "횃불", en: "Torches" },
  shadows: { ko: "그림자", en: "Shadows" },
  original: { ko: "원본", en: "Original" },
  lights: { ko: "빛", en: "Lights" },
  normals: { ko: "노멀 드로우", en: "Normal Draws" },
  hint: { ko: "그림 위에서 마우스를 움직이거나 손가락으로 끌어 등불을 옮기세요.", en: "Move the mouse over the picture or drag a finger to carry the lantern." },
};
