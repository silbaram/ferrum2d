export const layersCopy = {
  title: { ko: "레이어와 그리기 순서", en: "Layers and Draw Order" },
  summary: { ko: "작은 공원에서 네 레이어와 발 위치 정렬로 무엇이 위에 보일지 정합니다.", en: "In a small park, four layers and sorting by feet decide what appears on top." },
  observe: [
    { ko: "꼬리표의 숫자는 엔진이 그린 순서입니다. 나중에 그린 것이 위에 보입니다.", en: "The number on each tag is the engine's draw order. Whatever is drawn later appears on top." },
    { ko: "서 있는 것은 발 위치로 정렬합니다. 캐릭터의 발이 나무 밑동보다 위에 있으면 나무 뒤로 지나갑니다.", en: "Standing things are sorted by their feet. When the walker's feet are above a tree's base, it passes behind the tree." },
    { ko: "게시판의 두 엽서는 같은 레이어라서 정렬 순서가 큰 쪽이 위에 옵니다.", en: "The two postcards share a layer, so the one with the higher sort order is on top." },
  ],
  about: {
    useCase: { ko: "바닥·캐릭터·나무·앞쪽 장식처럼 겹치는 그림을 어느 쪽부터 그릴지 정할 때", en: "Decide which overlapping art is drawn first, such as the ground, characters, trees, and foreground decoration." },
    steps: [
      { ko: "캐릭터가 참나무 뒤를 지날 때와 앞을 지날 때 꼬리표 번호를 비교하세요. 바닥을 누르면 캐릭터가 그리로 걸어갑니다.", en: "Compare the tag numbers while the walker passes behind the oak and in front of it. Tap the ground to send the walker there." },
      { ko: "그리기 재생을 켜면 엔진이 그린 순서대로 그림이 한 장씩 쌓입니다.", en: "Turn on Replay Draws to build the picture up one sprite at a time, in the engine's draw order." },
      { ko: "표시 메뉴에서 레이어를 하나씩 꺼 보세요. 그 레이어의 그림과 그리기 명령이 빠집니다.", en: "Turn the layers off one at a time in the Show menu. That layer's sprites and draw commands drop out." },
      { ko: "주황 엽서의 레이어를 0으로 낮추면 정렬 순서가 커도 청록 엽서 아래로 갑니다. 게시판을 누르면 두 엽서가 위아래를 바꿉니다.", en: "Lower the amber postcard to layer 0. It goes under the teal postcard even with a higher sort order. Tap the board to swap the postcards." },
    ],
    reading: { ko: "꼬리표의 숫자는 엔진이 보낸 그리기 명령의 순서이고, 숫자 색은 레이어입니다. 노란 점선은 캐릭터의 발 위치이고, 나무·가로등·벤치 밑의 짧은 선은 그것들의 발 위치입니다. 엔진은 레이어를 먼저 보고, 같은 레이어에서 발 위치로 정렬하는 것끼리는 발 위치를, 그다음 정렬 순서를 봅니다. 발 위치로 정렬하지 않는 그림을 같은 레이어에 두면 발 위치를 0으로 보아 서 있는 것보다 먼저 그려집니다. 주황 엽서를 레이어 2로 올리면 번호로 확인할 수 있습니다.", en: "The number on each tag is the order of the engine's draw commands, and its color is the layer. The yellow dashed line is the walker's feet, and the short marks under the trees, the lamp, and the bench are theirs. The engine looks at the layer first. Within a layer, sprites sorted by feet compare their feet, then their sort order. A sprite on the same layer that is not sorted by feet counts as having its feet at 0, so it is drawn before the standing things. Raise the amber postcard to layer 2 and read its number to see this." },
  },
  api: [
    { name: "components.visual.layer · sortOrder", text: { ko: "레이어를 먼저, 같은 레이어에서는 정렬 순서를 적용합니다.", en: "Sorts by layer first, then by sort order within the layer." } },
    { name: "components.visual.depthSort: \"hd2d\"", text: { ko: "같은 레이어 안에서 발 위치(originY로 정한 아래쪽 끝)가 위인 것부터 그립니다. 이름은 hd2d지만 평면 씬에서도 씁니다.", en: "Within a layer, draws whatever has its feet (the bottom edge set by originY) higher first. It is named hd2d, but flat scenes use it too." } },
    { name: "frame.renderCommandBuffer", text: { ko: "엔진이 보낸 명령 순서로 꼬리표 번호, 맨 위 엽서와 재생 순서를 정합니다.", en: "Numbers the tags and finds the top postcard and the replay order from the commands the engine emitted." } },
    { name: "engine.moveDataSceneActorTo", text: { ko: "캐릭터가 길찾기 격자를 따라 산책 지점이나 누른 곳으로 걸어갑니다.", en: "Walks the walker along the navigation grid to the next stroll point or to the tapped spot." } },
  ],
};

export const layersControls = {
  layer: { ko: "주황 레이어", en: "Amber Layer" },
  sort: { ko: "주황 정렬 순서", en: "Amber Order" },
  stroll: { ko: "산책", en: "Stroll" },
  replay: { ko: "그리기 재생", en: "Replay Draws" },
  front: { ko: "맨 위 엽서", en: "Top Postcard" },
  teal: { ko: "청록 엽서", en: "Teal Postcard" },
  amber: { ko: "주황 엽서", en: "Amber Postcard" },
  walkerOrder: { ko: "캐릭터 순서", en: "Walker Order" },
  hint: { ko: "바닥을 누르면 캐릭터가 그리로 걷습니다. 게시판을 누르거나 화면에서 Enter를 누르면 두 엽서가 위아래를 바꿉니다.", en: "Tap the ground to walk there. Tap the board, or focus the view and press Enter, to swap the postcards." },
  tags: { ko: "그리기 순서", en: "Draw Order" },
  /** "표시" menu items, one per layer. */
  layers: [
    { ko: "레이어 0 바닥", en: "Layer 0 Ground" },
    { ko: "레이어 1 바닥 소품", en: "Layer 1 Flat Props" },
    { ko: "레이어 2 서 있는 것", en: "Layer 2 Standing" },
    { ko: "레이어 3 앞쪽", en: "Layer 3 Foreground" },
  ],
  legendTitle: { ko: "레이어", en: "Layer" },
  legend: [
    { ko: "0 바닥", en: "0 Ground" },
    { ko: "1 소품", en: "1 Props" },
    { ko: "2 서 있는 것", en: "2 Standing" },
    { ko: "3 앞쪽", en: "3 Front" },
  ],
  /** Short names on the tags over the picture. */
  tagNames: {
    ground: { ko: "바닥", en: "Ground" },
    teal: { ko: "청록", en: "Teal" },
    amber: { ko: "주황", en: "Amber" },
    flowersA: { ko: "꽃밭", en: "Flowers" },
    flowersB: { ko: "꽃밭", en: "Flowers" },
    oak: { ko: "참나무", en: "Oak" },
    pine: { ko: "소나무", en: "Pine" },
    birch: { ko: "자작나무", en: "Birch" },
    lamp: { ko: "가로등", en: "Lamp" },
    bench: { ko: "벤치", en: "Bench" },
    walker: { ko: "캐릭터", en: "Walker" },
    leaves: { ko: "나뭇잎", en: "Leaves" },
    grass: { ko: "풀", en: "Grass" },
  },
  tagValues: (layer: number, sortOrder: number) => ({ ko: `레이어 ${layer} · 순서 ${sortOrder}`, en: `layer ${layer} · order ${sortOrder}` }),
  footValue: (y: number) => ({ ko: `발 y ${y}`, en: `feet y ${y}` }),
};
