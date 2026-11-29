export const massDrawCopy = {
  title: { ko: "많이 그리기", en: "Drawing Many Sprites" },
  summary: { ko: "오브젝트 수와 텍스처를 바꿔 그리기 명령과 드로우 콜을 비교합니다.", en: "Change the number of objects and their textures to compare draw commands and calls." },
  observe: [
    { ko: "보이는 오브젝트마다 그리기 명령 하나가 나옵니다.", en: "Each visible object contributes one render command." },
    { ko: "같은 텍스처를 공유하면 엔진은 여러 명령을 한 드로우 콜로 묶을 수 있습니다.", en: "Sprites sharing a texture can be batched in one draw call." },
    { ko: "FPS는 기기와 창 크기에 따라 달라집니다.", en: "FPS depends on the device and window size." },
  ],
  about: {
    useCase: { ko: "화면에 스프라이트가 많을 때 무엇이 렌더 비용을 늘리는지 살펴볼 때", en: "See which counts affect a scene with many visible sprites." },
    steps: [
      { ko: "오브젝트 수를 올려 그리기 명령 수를 비교하세요.", en: "Raise the object count and compare render command counts." },
      { ko: "텍스처 섞기를 켜고 같은 오브젝트 수에서 드로우 콜을 비교하세요.", en: "Mix textures and compare calls with the same object count." },
      { ko: "상태 막대의 전체 텍스처와 이번 프레임의 사용 텍스처를 비교하세요.", en: "Compare all allocated textures with the textures used in this frame." },
    ],
    reading: { ko: "세 텍스처를 미리 불러옵니다. 설정을 바꿔도 등록 수는 그대로이며, 사용 수와 드로우 콜은 달라집니다.", en: "All three sprite textures load up front. The number allocated stays the same while the used count and draw calls can change." },
  },
  api: [
    { name: "frame.entityCount · rendererStats.renderCommandCount", text: { ko: "오브젝트와 렌더러에 전달된 명령을 셉니다.", en: "Counts objects and commands submitted to the renderer." } },
    { name: "rendererStats.drawCalls · renderer.resourceStats", text: { ko: "백엔드가 실행한 드로우 콜과 등록된 텍스처 수를 읽습니다.", en: "Reads backend draw calls and allocated textures." } },
    { name: "frame.renderCommandBuffer", text: { ko: "이번 프레임에서 명령이 참조한 텍스처를 셉니다.", en: "Counts the distinct textures referenced by commands this frame." } },
  ],
};

export const massDrawControls = {
  count: { ko: "오브젝트 수", en: "Object Count" },
  mixed: { ko: "텍스처 섞기", en: "Mix Textures" },
  used: { ko: "사용 텍스처", en: "Textures Used" },
  hint: { ko: "같은 수로 두 텍스처 설정의 드로우 콜을 비교하세요.", en: "Keep the count fixed to compare draw calls across texture modes." },
};
