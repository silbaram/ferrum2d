export const massDrawCopy = {
  title: { ko: "많이 그리기", en: "Drawing Many Sprites" },
  summary: {
    ko: "물고기 수천 마리를 그리며 텍스처 묶음과 화면 밖 건너뛰기가 드로우 콜과 그리기 명령을 어떻게 줄이는지 봅니다.",
    en: "Draw thousands of fish and see how texture batches and skipping what is off screen cut draw calls and commands.",
  },
  observe: [
    { ko: "아래 띠는 엔진이 보낸 그리기 명령의 순서입니다. 같은 색이 이어진 만큼 한 번에 그리므로, 색이 바뀌는 수가 드로우 콜 수입니다.", en: "The strip at the bottom is the order of the engine's draw commands. A run of one color is drawn at once, so the number of color changes is the number of draw calls." },
    { ko: "텍스처를 섞어서 그리면 물고기가 늘수록 드로우 콜이 함께 늘고, 아틀라스 한 장이면 몇 마리든 2번입니다.", en: "With mixed textures the draw calls grow with the fish; with one atlas they stay at two however many fish there are." },
    { ko: "확대하면 화면 밖 물고기는 그리지 않습니다. 보이는 스프라이트가 오브젝트보다 줄어듭니다.", en: "Zoom in and the fish off screen are not drawn: Visible Sprites drops below Entities." },
  ],
  about: {
    useCase: { ko: "물고기 떼·총알·풀숲처럼 같은 그림이 화면에 아주 많을 때", en: "Draw a great many copies of the same pictures, such as a school of fish, bullets, or grass." },
    steps: [
      { ko: "텍스처를 아틀라스(한 장), 모아서, 섞어서(종류별 네 장)로 바꾸며 아래 띠와 드로우 콜을 비교하세요.", en: "Switch Textures between Atlas (one texture), Grouped, and Mixed (four textures, one per kind) and compare the strip and the draw calls." },
      { ko: "섞어서에서 물고기 수를 올리면 드로우 콜이 물고기 수만큼 늘어납니다.", en: "In Mixed, raise the fish count and the draw calls rise with it." },
      { ko: "확대를 올리고 화면이나 전체 지도를 눌러 볼 곳을 옮기세요. 지도는 끌어도 됩니다. 지도에서 흐린 점은 화면 밖이라 그리지 않은 물고기입니다.", en: "Raise the zoom and tap the view or the tank map to look elsewhere; you can drag on the map too. Faint dots on the map are fish off screen that were not drawn." },
    ],
    reading: {
      ko: "물고기는 엔진의 물리가 움직이고, 수족관 양쪽 화면 밖에서 반대편으로 옮겨집니다. 엔진은 연달아 나오는 같은 텍스처의 명령만 한 드로우 콜로 묶고, 명령의 순서를 바꾸지는 않습니다. "
        + "그래서 텍스처 4장을 섞으면 이웃한 물고기마다 텍스처가 바뀌어 묶이지 않습니다. 같은 4장이라도 씬에서 종류별로 모아 두면 4번(바닥까지 5번)이고, 아틀라스는 한 장에서 frame으로 잘라 쓰므로 바닥까지 2번입니다. "
        + "확대하면 엔진이 화면과 겹치지 않는 스프라이트를 명령에서 뺍니다. 오브젝트는 그대로이고 보이는 스프라이트와 그리기 명령이 줄어듭니다.",
      en: "The engine's physics moves the fish, and fish leaving either side off screen come back on the other. The engine joins only consecutive commands that share a texture into one draw call, and it does not reorder commands. "
        + "With four textures mixed, the texture changes from one fish to the next and nothing joins. The same four textures grouped by kind in the scene take four calls (five with the reef), and the atlas, cut with frame, takes two with the reef. "
        + "When you zoom in, the engine leaves sprites that do not overlap the view out of the commands. Entities stay the same while Visible Sprites and draw commands drop.",
    },
  },
  api: [
    { name: "rendererStats.drawCalls · renderCommandCount", text: { ko: "백엔드가 실행한 드로우 콜과 그린 명령 수입니다. 둘 다 화면 밖을 뺀 뒤의 값입니다.", en: "Draw calls the backend ran and the commands it drew, both after leaving out what is off screen." } },
    { name: "frame.spriteCount · entityCount", text: { ko: "화면과 겹쳐 그린 스프라이트와 전체 엔티티 수입니다.", en: "Sprites drawn because they overlap the view, and all entities." } },
    { name: "frame.renderCommandBuffer", text: { ko: "명령의 텍스처 순서로 아래 띠를 그리고 사용 텍스처를 셉니다.", en: "Draws the strip from the commands' texture order and counts the textures used." } },
    { name: "components.visual.frame · animationSet", text: { ko: "아틀라스 한 장에서 종류와 꼬리 프레임을 잘라 씁니다.", en: "Cuts each kind and its tail frames from one atlas." } },
    { name: "engine.setUnifiedPhysicsVelocities · setUnifiedPhysicsPoses", text: { ko: "물고기의 속도를 한 번에 정하고, 화면 밖으로 나간 물고기를 반대편으로 옮깁니다.", en: "Sets every fish's velocity in one call and moves fish that left the tank to the other side." } },
  ],
};

export const massDrawControls = {
  count: { ko: "물고기 수", en: "Fish Count" },
  textures: { ko: "텍스처", en: "Textures" },
  atlas: { ko: "아틀라스", en: "Atlas" },
  grouped: { ko: "모아서", en: "Grouped" },
  mixed: { ko: "섞어서", en: "Mixed" },
  zoom: { ko: "확대", en: "Zoom" },
  swim: { ko: "헤엄", en: "Swim" },
  hint: { ko: "확대한 채 화면이나 전체 지도를 누르면 그곳을 가운데로 봅니다. 지도는 끌어도 됩니다.", en: "While zoomed in, tap the view or the tank map to center it there. You can drag on the map too." },
  visible: { ko: "보이는 스프라이트", en: "Visible Sprites" },
  used: { ko: "사용 텍스처", en: "Textures Used" },
  strip: { ko: "그리기 명령 순서", en: "Draw Command Order" },
  map: { ko: "전체 지도", en: "Tank Map" },
  stripCaption: (commands: number, calls: number) => ({ ko: `명령 ${commands} · 드로우 콜 ${calls}`, en: `${commands} commands · ${calls} draw calls` }),
};
