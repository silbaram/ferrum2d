export const layersCopy = {
  title: { ko: "레이어와 그리기 순서", en: "Layers and Draw Order" },
  summary: { ko: "작은 공원에서 네 레이어와 발 위치 정렬로 무엇이 위에 보일지 정합니다.", en: "In a small park, four layers and sorting by feet decide what appears on top." },
  observe: [
    { ko: "꼬리표의 숫자는 엔진이 그린 순서입니다. 나중에 그린 것이 위에 보입니다.", en: "The number on each tag is the engine's draw order. Whatever is drawn later appears on top." },
    { ko: "서 있는 것은 발 위치로 정렬합니다. 캐릭터의 발이 나무 밑동보다 위에 있으면 나무 뒤로 지나갑니다.", en: "Standing things are sorted by their feet. When the walker's feet are above a tree's base, it passes behind the tree." },
    { ko: "레이어가 발 위치보다 먼저입니다. 캐릭터를 레이어 3으로 올리면 어디서든 맨 위에 보입니다.", en: "The layer comes before the feet. Raise the walker to layer 3 and it is on top everywhere." },
  ],
  about: {
    useCase: { ko: "바닥·캐릭터·나무·앞쪽 장식처럼 겹치는 그림을 어느 쪽부터 그릴지 정할 때", en: "Decide which overlapping art is drawn first, such as the ground, characters, trees, and foreground decoration." },
    steps: [
      { ko: "캐릭터가 참나무 뒤를 지날 때와 앞을 지날 때 꼬리표 번호를 비교하세요. 바닥을 누르면 캐릭터가 그리로 걸어갑니다.", en: "Compare the tag numbers while the walker passes behind the oak and in front of it. Tap the ground to send the walker there." },
      { ko: "발 위치 정렬을 끄면 서 있는 것이 씬 파일 순서대로 그려집니다. 캐릭터가 나무 뒤에 있어도 나무 위에 보입니다.", en: "Turn Sort by Feet off and the standing things are drawn in scene file order. The walker shows over the trees even behind them." },
      { ko: "캐릭터 레이어를 1로 낮추면 모든 나무 아래로, 3으로 올리면 앞쪽 풀 위로 지나갑니다.", en: "Lower the walker to layer 1 and it passes under every tree; raise it to 3 and it passes over the foreground grass." },
      { ko: "게시판을 누르면 주황 엽서의 정렬 순서가 3과 1로 바뀝니다. 같은 레이어의 청록 엽서(순서 2)보다 크면 위, 작으면 아래에 옵니다.", en: "Tap the board to switch the amber postcard's sort order between 3 and 1. Above the teal postcard's 2 on the same layer it is on top; below it, underneath." },
      { ko: "그리기 재생을 켜면 엔진이 그린 순서대로 그림이 한 장씩 쌓입니다. 표시 메뉴에서는 레이어를 하나씩 끌 수 있습니다.", en: "Turn on Replay Draws to build the picture up one sprite at a time in the engine's order. The Show menu turns layers off one at a time." },
    ],
    reading: { ko: "꼬리표의 숫자는 엔진이 보낸 그리기 명령의 순서이고, 숫자 색은 레이어입니다. 노란 점선은 캐릭터의 발 위치이고, 나무·가로등·벤치 밑의 짧은 선은 그것들의 발 위치입니다(발 위치 정렬을 끄면 흐려집니다). 엔진은 레이어를 먼저 보고, 같은 레이어에서 발 위치로 정렬하는 것끼리는 발 위치를, 그다음 정렬 순서를 봅니다. 발 위치로 정렬하지 않는 그림은 발 위치를 0으로 보므로, 캐릭터를 레이어 1이나 3으로 옮기면 그 레이어의 엽서·꽃밭·풀보다 나중에 그려집니다.", en: "The number on each tag is the order of the engine's draw commands, and its color is the layer. The yellow dashed line is the walker's feet, and the short marks under the trees, the lamp, and the bench are theirs (they fade while Sort by Feet is off). The engine looks at the layer first. Within a layer, sprites sorted by feet compare their feet, then their sort order. A sprite that is not sorted by feet counts as having its feet at 0, so the walker on layer 1 or 3 is drawn after that layer's postcards, flowers, or grass." },
  },
  api: [
    { name: "components.visual.layer · sortOrder", text: { ko: "레이어를 먼저, 같은 레이어에서는 정렬 순서를 적용합니다.", en: "Sorts by layer first, then by sort order within the layer." } },
    { name: "components.visual.depthSort: \"hd2d\"", text: { ko: "같은 레이어 안에서 발 위치(originY로 정한 아래쪽 끝)가 위인 것부터 그립니다. 이름은 hd2d지만 평면 씬에서도 씁니다.", en: "Within a layer, draws whatever has its feet (the bottom edge set by originY) higher first. It is named hd2d, but flat scenes use it too." } },
    { name: "frame.renderCommandBuffer", text: { ko: "엔진이 보낸 명령 순서로 꼬리표 번호, 맨 위 엽서와 재생 순서를 정합니다.", en: "Numbers the tags and finds the top postcard and the replay order from the commands the engine emitted." } },
    { name: "engine.moveDataSceneActorTo", text: { ko: "캐릭터가 길찾기 격자를 따라 산책 지점이나 누른 곳으로 걸어갑니다.", en: "Walks the walker along the navigation grid to the next stroll point or to the tapped spot." } },
    { name: "dataScene.updateSprites", text: { ko: "레이어 끄기와 그리기 재생은 스프라이트를 숨기고 다시 보입니다. 씬을 다시 적용하지 않아 캐릭터는 걷던 길을 이어 갑니다.", en: "Turning layers off and replaying the draws hide and show sprites without applying the scene again, so the walker keeps its way." } },
  ],
};

export const layersControls = {
  walkerLayer: { ko: "캐릭터 레이어", en: "Walker Layer" },
  feet: { ko: "발 위치 정렬", en: "Sort by Feet" },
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
