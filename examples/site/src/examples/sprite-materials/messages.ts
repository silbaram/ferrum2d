type Text2 = { ko: string; en: string };

export const spriteMaterialsCopy = {
  title: { ko: "스프라이트 재질", en: "Sprite Materials" },
  summary: {
    ko: "같은 그림의 로봇들을 다시 그리지 않고, 렌더러 재질로 팀 색·피격 번쩍임·외곽선·색 섞기·더하기 블렌드를 바꿉니다.",
    en: "Change team colors, hit flashes, outlines, color mixing, and additive blending on the robots with the renderer's sprite material, without redrawing the art.",
  },
  observe: [
    { ko: "네 로봇은 같은 그림입니다. 로봇마다 다른 텍스처 이름으로 불러 팔레트를 따로 주므로 팀 색이 갈립니다. 로봇을 누르면 그 로봇의 팔레트만 잠깐 흰색으로 바뀌어 번쩍입니다.", en: "The four robots are the same picture. Each is loaded under its own texture name and gets its own palette, which gives each team its color. Tap a robot and only its palette turns white for a moment." },
    { ko: "블렌드·외곽선·색 섞기는 렌더러 전체 설정이라 상자·그림자·바닥 무늬에도 걸립니다. 바닥 색은 스프라이트가 아니라 지우기 색이라 그대로입니다.", en: "Blend, outline, and color mix are renderer-wide, so the crates, shadows, and floor markings get them too. The floor color is the clear color, not a sprite, so it stays as it is." },
    { ko: "더하기 블렌드는 스프라이트 색을 바닥 색에 더해 빛처럼 밝게 그립니다. 어두운 그림자는 더해도 거의 밝아지지 않아 사라진 것처럼 보입니다.", en: "Additive blending adds each sprite's color onto the floor, so things glow like light. The dark shadows add almost nothing and seem to vanish." },
  ],
  about: {
    useCase: { ko: "팀 색, 피격 표시, 선택 강조, 빛나는 효과, 밤이나 경보 같은 분위기를 그림을 다시 그리지 않고 바꿀 때", en: "Change team colors, show hits, highlight things, make things glow, or set a night or alarm mood without redrawing the art." },
    steps: [
      { ko: "팀 색을 끄고 켜며 네 로봇이 같은 그림인지 확인하세요. 움직이는 로봇을 누르거나 실행 화면에서 Enter를 누르면 번쩍입니다.", en: "Turn Team Colors off and on to see that the four robots are one picture. Tap a moving robot, or press Enter in the live view, to flash one." },
      { ko: "외곽선을 4방향·대각·8방향으로 바꾸고 두께와 외곽선 색을 바꿔 모서리를 비교하세요. 방향마다 한 번씩 더 그리므로 드로우 콜이 늘어납니다.", en: "Switch the outline between 4 ways, diagonal, and 8 ways, and change its thickness and color to compare the corners. Each direction draws again, so the draw calls rise." },
      { ko: "색 섞기를 밤·경보·흐리게로 바꾸고 섞는 양을 움직여 보세요. 맥박을 켜면 매 프레임 재질을 다시 정해 양이 오르내립니다.", en: "Switch Color Mix to Night, Alarm, or Fade and move Mix Amount. Turn on Pulse and the material is set again every frame, so the amount rises and falls." },
      { ko: "블렌드를 더하기로 바꿔 보세요.", en: "Switch Blend to Additive." },
    ],
    reading: {
      ko: "재질은 스프라이트 하나가 아니라 렌더러 전체에 하나만 걸립니다. 그중 paletteSwap만 텍스처마다 따로 정할 수 있어서, "
        + "이 예제는 같은 로봇 그림을 로봇마다 다른 이름의 텍스처로 불러 팀 색과 번쩍임을 로봇마다 다르게 줍니다. 팔레트 교체는 텍스처의 #RRGGBB 색이 정확히 같을 때만 바꾸므로, "
        + "그림을 색 공간 변환 없이(colorSpace: \"none\") 읽습니다. "
        + "colorMix는 그림의 색이 아니라 스프라이트 색(tint)을 섞고, 그 색이 그림에 곱해집니다. 그래서 흰색을 섞어도 하얗게 번쩍이지 않으며(엔진의 flash 프리셋도 같음), 번쩍임은 팔레트를 흰색으로 바꿔 만듭니다. "
        + "흐리게는 preserveAlpha: false로 알파까지 섞어, 알파가 0인 색 쪽으로 스프라이트를 투명하게 만듭니다. "
        + "blendMode: \"additive\"는 그린 색을 화면 색에 더합니다. 외곽선은 스프라이트를 방향마다 밀어 외곽선 색으로 한 번 더 그리므로, 4방향과 대각은 드로우 콜이 5배, 8방향은 9배가 됩니다. "
        + "이때 모든 스프라이트의 외곽선을 먼저 그리고 원래 그림을 나중에 그립니다. 바닥을 화면 크기 스프라이트로 깔면 외곽선이 그 아래에 가려지므로, 이 예제는 바닥 색을 지우기 색(clearColor)으로 칠하고 무늬만 투명한 스프라이트로 둡니다. "
        + "재질은 createFerrumRuntime의 spriteMaterial에 함수를 넘겨 매 프레임 정합니다. 번쩍임은 시간이 지나면 저절로 끝나고, 맥박은 시간에 따라 섞는 양을 바꿉니다. 한 번만 정할 때는 renderer.setSpriteMaterial을 부릅니다. "
        + "재질은 씬 문서가 아니라 렌더러 설정이라, 바꿔도 씬을 다시 적용하지 않습니다.",
      en: "The material is one value for the whole renderer, not one per sprite. Only paletteSwap can differ per texture, "
        + "so this example loads the same robot picture under a different texture name for each robot and gives each one its own team color and flash. A palette swap replaces a texture color only on an exact #RRGGBB match, "
        + "so the pictures load without color space conversion (colorSpace: \"none\"). "
        + "colorMix mixes the sprite's color (its tint), not the picture, and that color multiplies the picture. Mixing in white therefore does not flash white (the engine's flash preset behaves the same), so the flash turns the palette white instead. "
        + "Fade sets preserveAlpha: false to mix alpha too, toward a color with alpha 0, so the sprites turn transparent. "
        + "blendMode: \"additive\" adds the drawn color to the screen. The outline draws each sprite again in the outline color, shifted once per direction, so 4 ways and diagonal multiply the draw calls by 5 and 8 ways by 9. "
        + "It draws the outlines of all sprites first and the pictures after them. A screen-sized floor sprite would cover the outlines, so this example paints the floor with the clear color (clearColor) and keeps only the markings in a transparent sprite. "
        + "The material comes from a function passed as createFerrumRuntime's spriteMaterial, called every frame: a flash ends by itself, and the pulse changes the mix amount over time. To set it once, call renderer.setSpriteMaterial. "
        + "The material is a renderer setting, not part of the scene document, so changing it does not apply the scene again.",
    },
  },
  api: [
    { name: "createFerrumRuntime({ spriteMaterial: frame => material })", text: { ko: "매 프레임 재질을 정합니다. 번쩍임과 맥박처럼 시간에 따라 바뀌는 재질에 씁니다. 한 번만 정할 때는 renderer.setSpriteMaterial입니다.", en: "Sets the material every frame, for materials that change over time such as the flash and the pulse. To set it once, use renderer.setSpriteMaterial." } },
    { name: "paletteSwap [{ textureId, colors }]", text: { ko: "텍스처마다 #RRGGBB 색 쌍을 바꿉니다. 팀 색과 번쩍임에 씁니다.", en: "Replaces #RRGGBB color pairs per texture, for the team colors and the flash." } },
    { name: "blendMode: \"alpha\" | \"additive\"", text: { ko: "보통은 알파로 겹쳐 그리고, 더하기는 색을 더해 빛나게 합니다.", en: "Alpha draws over what is below; additive adds the color so it glows." } },
    { name: "outline { color, thickness, directions }", text: { ko: "스프라이트 가장자리에 선을 그립니다. 방향은 cardinal(4방향), diagonal(대각), eight(8방향)입니다.", en: "Draws a line around each sprite's edge. Directions are cardinal (4 ways), diagonal, and eight (8 ways)." } },
    { name: "colorMix { color, amount, preserveAlpha }", text: { ko: "모든 스프라이트의 색(tint)에 색을 섞습니다. preserveAlpha가 false면 알파도 섞습니다.", en: "Mixes a color into every sprite's color (tint). With preserveAlpha false it mixes alpha too." } },
    { name: "webgl2.clearColor · webgpu.clearColor", text: { ko: "바닥 색입니다. 스프라이트가 아니라서 재질이 걸리지 않습니다.", en: "The floor color. It is not a sprite, so the material does not apply to it." } },
    { name: "assets.textureOptions.colorSpace: \"none\"", text: { ko: "색을 바꾸지 않고 읽어 팔레트 교체가 정확히 맞게 합니다.", en: "Loads colors unchanged so the palette swap matches exactly." } },
  ],
};

export const spriteMaterialsControls = {
  teams: { ko: "팀 색", en: "Team Colors" },
  blend: { ko: "블렌드", en: "Blend" },
  alpha: { ko: "보통", en: "Alpha" },
  additive: { ko: "더하기", en: "Additive" },
  outline: { ko: "외곽선", en: "Outline" },
  off: { ko: "끔", en: "Off" },
  cardinal: { ko: "4방향", en: "4-way" },
  diagonal: { ko: "대각", en: "Diag." },
  eight: { ko: "8방향", en: "8-way" },
  lineColor: { ko: "외곽선 색", en: "Outline Color" },
  sky: { ko: "하늘색", en: "Sky" }, black: { ko: "검정", en: "Black" }, white: { ko: "흰색", en: "White" }, gold: { ko: "금색", en: "Gold" },
  thickness: { ko: "두께", en: "Thickness" },
  mix: { ko: "색 섞기", en: "Color Mix" },
  none: { ko: "없음", en: "None" },
  night: { ko: "밤", en: "Night" },
  alarm: { ko: "경보", en: "Alarm" },
  fade: { ko: "흐리게", en: "Fade" },
  amount: { ko: "섞는 양", en: "Mix Amount" },
  pulse: { ko: "맥박", en: "Pulse" },
  hint: { ko: "로봇을 누르면 그 로봇만 번쩍입니다. 실행 화면에서 Enter를 누르면 다음 로봇이 번쩍입니다.", en: "Tap a robot to flash only that robot. In the live view, Enter flashes the next robot." },
  panel: { ko: "재질 값", en: "Material Values" },
  paletteTextures: { ko: "팔레트 텍스처", en: "Palette Textures" },
  hits: { ko: "피격", en: "Hits" },
  paletteLine: (textures: number, pairs: number) => ({ ko: `텍스처 ${textures} · 색 ${pairs}쌍`, en: `${textures} textures · ${pairs} color pairs` }),
  outlineLine: (directions: Text2, thickness: number, color: Text2) => ({ ko: `${directions.ko} · ${thickness}px · ${color.ko}`, en: `${directions.en} · ${thickness}px · ${color.en}` }),
  mixLine: (name: Text2, amount: number, pulse: boolean) => ({ ko: `${name.ko} · ${amount}%${pulse ? " · 맥박" : ""}`, en: `${name.en} · ${amount}%${pulse ? " · pulse" : ""}` }),
};
