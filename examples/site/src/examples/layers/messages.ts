export const layersCopy = {
  title: { ko: "레이어와 그리기 순서", en: "Layers and Draw Order" },
  summary: { ko: "겹친 두 카드 중 어느 쪽이 위에 보일지 레이어와 정렬 순서로 정합니다.", en: "Layer and sort order decide which of two overlapping cards appears on top." },
  observe: [
    { ko: "꼬리표의 숫자는 엔진이 그린 순서입니다. 나중에 그린 카드가 위에 보입니다.", en: "The number on each tag is the engine's draw order. The card drawn later appears on top." },
    { ko: "레이어가 다르면 레이어 번호가 큰 카드가 위에 옵니다.", en: "On different layers, the higher layer appears on top." },
    { ko: "레이어가 같으면 정렬 순서가 큰 카드가 위에 옵니다.", en: "On the same layer, the higher sort order appears on top." },
  ],
  about: {
    useCase: { ko: "배경·캐릭터·앞쪽 장식처럼 겹치는 그림을 어느 쪽부터 그릴지 정할 때", en: "Decide which overlapping art is drawn first, such as backgrounds, characters, and foreground decoration." },
    steps: [
      { ko: "주황 카드의 레이어를 1로 낮춰 보세요. 정렬 순서가 커도 청록 카드 아래로 갑니다.", en: "Lower the amber card's layer to 1. It goes under the teal card even with a higher sort order." },
      { ko: "레이어를 2로 되돌리고 정렬 순서를 1로 낮춰 보세요. 같은 레이어에서는 정렬 순서가 큰 청록 카드가 위로 옵니다.", en: "Set the layer back to 2 and lower the sort order to 1. On the same layer, the teal card with the higher sort order comes on top." },
      { ko: "씬 파일 탭에서 카드마다 layer와 sortOrder 값을 확인하세요.", en: "Check each card's layer and sortOrder in the scene file tab." },
    ],
    reading: { ko: "꼬리표의 숫자는 엔진이 보낸 그리기 명령의 순서이고, 그 옆은 씬 파일의 레이어와 정렬 순서입니다. 배경은 레이어 0, 청록 카드는 레이어 2·정렬 순서 2로 고정입니다.", en: "The number on each tag is the order of the engine's draw commands; next to it are the layer and sort order from the scene file. The background is on layer 0, and the teal card stays on layer 2 with sort order 2." },
  },
  api: [
    { name: "components.visual.layer · sortOrder", text: { ko: "레이어를 먼저, 같은 레이어에서는 정렬 순서를 적용합니다.", en: "Sorts by layer first, then by sort order within the layer." } },
    { name: "frame.renderCommandBuffer", text: { ko: "엔진이 보낸 명령 순서로 꼬리표 번호와 맨 위 카드를 정합니다.", en: "Numbers the tags and finds the top card from the commands the engine emitted." } },
  ],
};

export const layersControls = {
  layer: { ko: "주황 레이어", en: "Amber Layer" },
  sort: { ko: "주황 정렬 순서", en: "Amber Sort Order" },
  front: { ko: "맨 위", en: "On Top" },
  teal: { ko: "청록 카드", en: "Teal Card" },
  amber: { ko: "주황 카드", en: "Amber Card" },
  hint: { ko: "화면을 누르거나 화면에서 Enter를 누르면 두 카드가 레이어 2에서 위아래를 바꿉니다.", en: "Tap the view or focus it and press Enter to swap the cards on layer 2." },
  tags: { ko: "그리기 순서", en: "Draw Order" },
  /** Short names on the tags over the picture. */
  tagNames: {
    mat: { ko: "배경", en: "Background" },
    teal: { ko: "청록", en: "Teal" },
    amber: { ko: "주황", en: "Amber" },
  },
  tagValues: (layer: number, sortOrder: number) => ({ ko: `레이어 ${layer} · 순서 ${sortOrder}`, en: `layer ${layer} · order ${sortOrder}` }),
};
