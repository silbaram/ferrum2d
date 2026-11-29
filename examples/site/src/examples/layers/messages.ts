export const layersCopy = {
  title: { ko: "레이어와 그리기 순서", en: "Layers and Draw Order" },
  summary: { ko: "같은 위치에 놓은 카드 두 장의 앞뒤를 바꿉니다.", en: "Swap the order of two cards anchored at the same position." },
  observe: [
    { ko: "레이어 번호가 큰 카드가 앞에 옵니다.", en: "The higher layer appears in front." },
    { ko: "레이어가 같을 때는 정렬 순서가 큰 카드가 앞에 옵니다.", en: "On the same layer, the higher sort order appears in front." },
    { ko: "앞면 값은 엔진이 보낸 그리기 명령의 순서를 읽습니다.", en: "The Front value comes from the engine's submitted draw order." },
  ],
  about: {
    useCase: { ko: "겹치는 오브젝트나 장식을 어느 쪽부터 그릴지 정할 때", en: "Choose the drawing order for overlapping objects and decoration." },
    steps: [
      { ko: "주황 카드의 레이어를 1로 낮춰 보세요.", en: "Lower the amber card's layer to 1." },
      { ko: "두 카드를 레이어 2에 두고 주황 카드의 정렬 순서를 바꾸세요.", en: "On layer 2, change the amber card's sort order." },
      { ko: "씬 파일에서 두 카드의 좌표와 레이어·정렬 값을 비교하세요.", en: "Compare the cards' coordinates, layer, and sort order in the scene file." },
    ],
    reading: { ko: "청록 카드는 레이어 2, 정렬 순서 2입니다. 두 카드의 기준점은 (320, 192)입니다.", en: "The teal card stays on layer 2 with sort order 2. Both cards share anchor (320, 192)." },
  },
  api: [
    { name: "components.visual.layer · sortOrder", text: { ko: "레이어를 먼저, 같은 레이어에서는 정렬 순서를 적용합니다.", en: "Sorts by layer first, then by sort order within the layer." } },
    { name: "frame.renderCommandBuffer", text: { ko: "엔진에서 나온 명령 순서로 앞면을 확인합니다.", en: "Identifies the front card from the commands emitted by the engine." } },
  ],
};

export const layersControls = {
  layer: { ko: "주황 레이어", en: "Amber Layer" },
  sort: { ko: "주황 정렬 순서", en: "Amber Sort Order" },
  front: { ko: "앞면", en: "Front" },
  teal: { ko: "청록 카드", en: "Teal Card" },
  amber: { ko: "주황 카드", en: "Amber Card" },
  hint: { ko: "청록 카드는 레이어 2, 정렬 순서 2입니다.", en: "The teal card has layer 2 and sort order 2." },
};
