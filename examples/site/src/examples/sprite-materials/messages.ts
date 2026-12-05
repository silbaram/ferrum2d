type Text2 = { ko: string; en: string };

export const spriteMaterialsCopy = {
  title: { ko: "스프라이트 표현", en: "Sprite Materials" },
  summary: {
    ko: "경기장을 도는 로봇들에 팀 색 팔레트, 피격 번쩍임, 외곽선, 색조를 겹쳐 적용합니다.",
    en: "Layer team palettes, hit flashes, outlines, and a tint on robots circling an arena.",
  },
  observe: [
    { ko: "네 로봇은 같은 그림입니다. 로봇마다 다른 텍스처 이름으로 불러 팔레트를 따로 주므로 팀 색이 갈립니다.", en: "The four robots are the same picture. Each is loaded under its own texture name and gets its own palette, which gives each team its color." },
    { ko: "로봇을 누르면 그 로봇의 팔레트만 잠깐 흰색으로 바뀌어 번쩍입니다.", en: "Tap a robot and only its palette turns white for a moment." },
    { ko: "외곽선과 색조는 렌더러 전체 설정이라 상자·그림자·바닥 무늬에도 걸립니다. 바닥 색은 스프라이트가 아니라 지우기 색이라 그대로입니다.", en: "The outline and the tint are renderer-wide, so the crates, shadows, and floor markings get them too. The floor color is the clear color, not a sprite, so it stays as it is." },
  ],
  about: {
    useCase: { ko: "팀 색, 피격 표시, 선택 강조, 밤이나 경보 같은 분위기를 그림을 다시 그리지 않고 바꿀 때", en: "Change team colors, show hits, highlight things, or set a night or alarm mood without redrawing the art." },
    steps: [
      { ko: "팀 색을 끄고 켜며 네 로봇이 같은 그림인지 확인하세요.", en: "Turn Team Colors off and on to see that the four robots are one picture." },
      { ko: "움직이는 로봇을 눌러 번쩍이게 하세요. 실행 화면에서 Enter를 누르면 다음 로봇이 번쩍입니다.", en: "Tap a moving robot to flash it. In the live view, Enter flashes the next robot." },
      { ko: "외곽선을 4방향과 8방향으로 바꾸고 두께를 올려 모서리를 비교하세요. 드로우 콜도 함께 늘어납니다.", en: "Switch the outline between 4 and 8 directions and raise the thickness to compare the corners. The draw calls rise too." },
      { ko: "색조를 밤과 경보로 바꿔 보세요. 스프라이트에만 색이 섞이고 바닥 색은 그대로입니다.", en: "Switch the tint to Night and Alarm. Only the sprites take the color; the floor color stays." },
    ],
    reading: {
      ko: "재질은 renderer.setSpriteMaterial 하나로 정하고 모든 스프라이트에 같은 값이 걸립니다. 그중 paletteSwap만 텍스처마다 따로 정할 수 있어서, "
        + "이 예제는 같은 로봇 그림을 로봇마다 다른 이름의 텍스처로 불러 팀 색과 번쩍임을 로봇마다 다르게 줍니다. 팔레트 교체는 텍스처의 #RRGGBB 색이 정확히 같을 때만 바꾸므로, "
        + "그림을 색 공간 변환 없이(colorSpace: \"none\") 읽습니다. 외곽선은 스프라이트를 4방향이나 8방향으로 밀어 외곽선 색으로 한 번 더 그리므로 드로우 콜이 늘어납니다. "
        + "이때 모든 스프라이트의 외곽선을 먼저 그리고 원래 그림을 나중에 그립니다. 바닥을 화면 크기 스프라이트로 깔면 외곽선이 그 아래에 가려지므로, 이 예제는 바닥 색을 지우기 색(clearColor)으로 칠하고 무늬만 투명한 스프라이트로 둡니다. "
        + "재질은 씬 문서가 아니라 렌더러 설정이라, 바꿔도 씬을 다시 적용하지 않습니다.",
      en: "renderer.setSpriteMaterial sets one material, and every sprite gets the same values. Only paletteSwap can differ per texture, "
        + "so this example loads the same robot picture under a different texture name for each robot and gives each one its own team color and flash. A palette swap replaces a texture color only on an exact #RRGGBB match, "
        + "so the pictures load without color space conversion (colorSpace: \"none\"). The outline draws each sprite again in the outline color, shifted in 4 or 8 directions, so the draw calls rise. "
        + "It draws the outlines of all sprites first and the pictures after them. A screen-sized floor sprite would cover the outlines, so this example paints the floor with the clear color (clearColor) and keeps only the markings in a transparent sprite. "
        + "The material is a renderer setting, not part of the scene document, so changing it does not apply the scene again.",
    },
  },
  api: [
    { name: "renderer.setSpriteMaterial", text: { ko: "렌더러 전체의 스프라이트 재질을 바꿉니다. 번쩍임처럼 자주 바꿔도 씬은 그대로입니다.", en: "Changes the sprite material for the whole renderer. The scene stays as it is, even when it changes as often as a flash." } },
    { name: "paletteSwap [{ textureId, colors }]", text: { ko: "텍스처마다 #RRGGBB 색 쌍을 바꿉니다. 팀 색과 번쩍임에 씁니다.", en: "Replaces #RRGGBB color pairs per texture, for the team colors and the flash." } },
    { name: "outline { thickness, directions, color }", text: { ko: "스프라이트 가장자리에 선을 그립니다.", en: "Draws a line around each sprite's edge." } },
    { name: "colorMix { color, amount, preserveAlpha }", text: { ko: "모든 스프라이트에 색을 섞어 밤·경보 색조를 만듭니다.", en: "Mixes a color into every sprite for the night and alarm tints." } },
    { name: "webgl2.clearColor · webgpu.clearColor", text: { ko: "바닥 색입니다. 스프라이트가 아니라서 외곽선과 색조가 걸리지 않습니다.", en: "The floor color. It is not a sprite, so the outline and the tint do not apply to it." } },
    { name: "assets.textureOptions.colorSpace: \"none\"", text: { ko: "색을 바꾸지 않고 읽어 팔레트 교체가 정확히 맞게 합니다.", en: "Loads colors unchanged so the palette swap matches exactly." } },
  ],
};

export const spriteMaterialsControls = {
  teams: { ko: "팀 색", en: "Team Colors" },
  outline: { ko: "외곽선", en: "Outline" },
  off: { ko: "끔", en: "Off" },
  cardinal: { ko: "4방향", en: "4 Ways" },
  eight: { ko: "8방향", en: "8 Ways" },
  thickness: { ko: "두께", en: "Thickness" },
  tint: { ko: "색조", en: "Tint" },
  none: { ko: "없음", en: "None" },
  night: { ko: "밤", en: "Night" },
  alarm: { ko: "경보", en: "Alarm" },
  hint: { ko: "로봇을 누르면 그 로봇만 번쩍입니다. 실행 화면에서 Enter를 누르면 다음 로봇이 번쩍입니다.", en: "Tap a robot to flash only that robot. In the live view, Enter flashes the next robot." },
  panel: { ko: "재질 값", en: "Material Values" },
  paletteTextures: { ko: "팔레트 텍스처", en: "Palette Textures" },
  hits: { ko: "피격", en: "Hits" },
  paletteLine: (textures: number, pairs: number) => ({ ko: `텍스처 ${textures} · 색 ${pairs}쌍`, en: `${textures} textures · ${pairs} color pairs` }),
  outlineLine: (directions: Text2, thickness: number) => ({ ko: `${directions.ko} · ${thickness}px`, en: `${directions.en} · ${thickness}px` }),
  tintLine: (name: Text2, amount: number) => ({ ko: `${name.ko} · ${amount}%`, en: `${name.en} · ${amount}%` }),
};
