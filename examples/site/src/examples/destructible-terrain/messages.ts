export const destructibleTerrainCopy = {
  title: { ko: "지형 파괴", en: "Destructible Terrain" },
  summary: {
    ko: "채석장 절벽을 삽으로 파거나 다이너마이트로 발파해, 위에 놓인 바위 세 개가 아래 광차로 굴러 들어가게 합니다.",
    en: "Dig a quarry cliff with a shovel or blast it with dynamite so its three rocks roll down into the mine cart below.",
  },
  observe: [
    {
      ko: "판 자리는 바로 어두운 굴이 되고, 그 둘레의 충돌 청크만 다시 만들어집니다. 바위 아래를 파면 바위가 새 구멍으로 떨어집니다.",
      en: "A dug spot turns into a dark hollow at once, and only the collision chunks around it are rebuilt. Dig under a rock and it drops into the new hole.",
    },
    {
      ko: "다이너마이트는 1초 뒤 삽보다 1.6배 큰 원을 깎고, 가까운 바위를 바깥으로 튕겨 냅니다. 수정은 잘 튀고, 둥근 바위는 잘 구릅니다.",
      en: "Dynamite carves a circle 1.6 times the shovel's after one second and throws nearby rocks outward. The crystal bounces, and the boulder rolls well.",
    },
  ],
  about: {
    useCase: {
      ko: "폭발이나 굴착으로 지형이 바뀌는 게임: 땅굴 파기, 포격전, 채굴",
      en: "Games where blasts or digging reshape the ground: tunneling, artillery duels, and mining.",
    },
    steps: [
      { ko: "삽으로 바위 아래를 눌러 파고, 바위가 아래로 내려갈 길을 내세요.", en: "With the shovel, tap under a rock to dig and open a way down." },
      { ko: "도구를 다이너마이트로 바꾸고 절벽을 눌러 심지를 붙이세요. 깎인 셀과 갱신 청크 수가 바뀝니다.", en: "Switch the tool to dynamite and tap the cliff to light a charge. The dug-cell and rebuilt-chunk counts change." },
      { ko: "바위 세 개를 모두 광차에 담아 보세요. 이벤트 탭에 발파와 실린 바위가 남습니다.", en: "Get all three rocks into the cart. The Events tab records each blast and each loaded rock." },
    ],
    reading: {
      ko: "절벽 그림(ground.png)의 알파가 그대로 지형 마스크입니다. 그림 한 칸이 마스크 한 칸(월드 2 × 2)이고, 깎기는 마스크에서 원을 비운 뒤 바뀐 청크의 경계선으로 충돌체를 다시 만듭니다. "
        + "엔진의 마스크 텍스처는 한 색과 알파뿐이라, 예제는 텍스처 업로드를 받아 '그림에는 바위가 있는데 마스크는 빈 칸'만 어두운 굴 색으로 칠해 그림 위에 겹칩니다. "
        + "깎인 셀은 그림의 바위 칸 중 비워진 수입니다. 광차 집계는 바위 중심이 광차 두 벽 사이 바닥까지 내려왔는지로 셉니다.",
      en: "The cliff picture's (ground.png) alpha is the terrain mask. One picture texel is one mask cell (2 × 2 in world units); digging clears a circle in the mask and rebuilds colliders from the boundary of each changed chunk. "
        + "The engine's mask texture holds one color and alpha, so the example takes its texture uploads and paints only the cells that are rock in the picture but empty in the mask, in a dark hollow color, over the picture. "
        + "Dug cells count the picture's rock cells that are now empty. A rock counts as loaded once its center comes down between the cart's two walls.",
    },
  },
  api: [
    { name: "createPixelMaskTerrain", text: { ko: "그림의 알파로 셀 단위 지형 마스크를 만듭니다.", en: "Creates the cell-based terrain mask from the picture's alpha." } },
    { name: "createPixelMaskTerrainRuntime", text: {
      ko: "마스크와 충돌 청크, 마스크 텍스처를 함께 갱신합니다. 예제는 텍스처 대상(target)을 감싸 굴 모양만 올립니다.",
      en: "Keeps the mask, its collision chunks, and the mask texture in step. The example wraps the texture target to upload only the hollow.",
    } },
    { name: "PixelMaskTerrainRuntime.carveCircle", text: { ko: "원 안을 비우고 바뀐 청크 수를 돌려줍니다.", en: "Clears a circle and returns how many chunks were rebuilt." } },
    { name: "engine.setPhysicsBodyVelocity / spawnParticleBurst", text: {
      ko: "발파 둘레의 바위를 바깥으로 튕기고, 흙·돌·풀·불꽃 파편을 뿌립니다.",
      en: "Throws rocks near a blast outward, and scatters dirt, stone, grass, and spark chips.",
    } },
  ],
};
export const destructibleTerrainControls = {
  tool: { ko: "도구", en: "Tool" },
  tools: { shovel: { ko: "삽", en: "Shovel" }, dynamite: { ko: "다이너마이트", en: "Dynamite" } },
  radius: { ko: "깎기 반경", en: "Dig Radius" },
  removed: { ko: "깎인 셀", en: "Dug Cells" },
  rebuilt: { ko: "갱신 청크", en: "Rebuilt Chunks" },
  cart: { ko: "광차", en: "Cart" },
  rocks: {
    boulder: { ko: "둥근 바위", en: "boulder" },
    ore: { ko: "광석", en: "ore" },
    crystal: { ko: "수정", en: "crystal" },
  },
  hint: { ko: "절벽을 눌러 파거나 다이너마이트를 붙이세요.", en: "Tap the cliff to dig or to plant dynamite." },
  events: {
    lit: { ko: "점화", en: "Lit" },
    blast: { ko: "발파", en: "Blast" },
    loaded: { ko: "광차에 실림", en: "Loaded" },
  },
};
