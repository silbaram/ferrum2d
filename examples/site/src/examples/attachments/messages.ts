export const attachmentsCopy = {
  title: { ko: "부모·자식 연결", en: "Parent–Child Attachments" },
  summary: {
    ko: "부두의 손수레에 짐 상자가 실리고, 상자에는 깃발이 꽂혀 있고, 손잡이에는 등불이 매달려 있습니다. 수레를 옮기거나 돌려서 연결된 것들이 따라오는지 보세요.",
    en: "A dock trolley carries a crate with a flag stuck in it, and a lantern hangs from the handle. Move or turn the cart and see what follows.",
  },
  observe: [
    {
      ko: "연결은 나무 모양입니다: 수레 → 짐 상자 → 깃발, 수레 → 등불. 짐 연결을 끄고 수레를 옮기면 상자는 깃발과 함께 그 자리에 남고, 다시 연결하면 수레 위로 돌아갑니다.",
      en: "The links form a tree: cart → crate → flag, and cart → lantern. Detach the crate and move the cart: the crate stays with its flag, and reattached it returns to the deck.",
    },
    {
      ko: "깃발 부모를 수레로 바꾸면 깃발이 상자를 떠나 수레 앞 모서리로 옮겨 갑니다. 수레를 돌려도 깃발과 등불은 화면에서 똑바로 섭니다.",
      en: "Make the cart the flag's parent and the flag leaves the crate for the deck's front corner. However the cart turns, the flag and lantern stand upright on screen.",
    },
  ],
  about: {
    useCase: { ko: "수레의 짐이나 캐릭터의 장비를 함께 옮길 때", en: "Carry cargo on a cart or equipment on a character." },
    steps: [
      { ko: "수레 X와 수레 회전을 바꿔 짐의 위치를 살펴봅니다.", en: "Change Cart X and Cart Turn and watch the cargo position." },
      { ko: "짐 연결을 끄고 수레를 옮겨 짐의 위치가 유지되는지 봅니다.", en: "Turn off Attach Cargo and move the cart to see the cargo stay in place." },
      { ko: "깃발 부모를 바꾸고, 씬 파일에서 flag의 parent와 cargo의 parent를 확인합니다.", en: "Change the flag's parent, then check flag's and cargo's parent in the Scene File." },
    ],
    reading: {
      ko: "연결 수는 적용된 씬의 연결 수입니다. 짐과 깃발 위치는 엔진에서 읽은 X, Y, 높이입니다. 수레 회전은 씬 파일이 아니라 수레 바디에 적용합니다. 보이는 모델은 수레와 짐 상자, 빌보드는 깃발과 등불이고, 평면 그리기 명령은 0입니다. "
        + "빌보드는 바디의 회전을 화면에서의 기울기로 그리고 연결은 부모의 회전을 자식에게 넘기므로, 깃발과 등불의 연결에 부모 회전의 반대(yawDegrees)를 주어 똑바로 세웁니다.",
      en: "Links counts attachments in the applied scene. Cargo and Flag Position show X, Y, and elevation from the engine. The cart turn is applied to the cart's body, not the scene file. Visible Models are the cart and crate, Billboards the flag and lantern, and the planar render command count stays 0. "
        + "A billboard draws its body's turn as a tilt on screen, and a link passes the parent's turn to the child, so the flag's and lantern's links carry the opposite turn (yawDegrees) to stand upright.",
    },
  },
  api: [
    { name: "spatial.attachments", text: { ko: "자식의 위치·높이·회전을 부모 기준으로 정하고, 연결을 이어 나무를 만듭니다.", en: "Sets the child's position, elevation, and turn relative to its parent; links chain into a tree." } },
    { name: "loadSpatialGlb", text: { ko: "수레와 상자 GLB 모델을 읽습니다.", en: "Loads the cart and crate GLB models." } },
    { name: "engine.registerDataSceneSpatialModel", text: { ko: "씬의 models가 가리킬 모델을 엔진에 등록합니다.", en: "Registers the models that the scene's models entries name." } },
    { name: "renderer.preloadSpatialModels", text: { ko: "WebGPU가 그리기 전에 모델을 GPU에 올립니다.", en: "Uploads the models to the GPU before WebGPU draws them." } },
    { name: "runtime.dataScene.reapply", text: { ko: "수레 위치와 짐 연결을 바꾼 씬을 다시 적용합니다.", en: "Reapplies the scene with the new cart position and cargo link." } },
    { name: "engine.setPhysicsBodyRotation", text: { ko: "수레의 바디를 돌리고, 떼어 낸 상자의 방향을 유지합니다.", en: "Turns the cart's body and keeps a detached crate's turn." } },
    { name: "engine.getPhysicsEntity", text: { ko: "짐의 월드 위치와 높이를 읽습니다.", en: "Reads the cargo's world position and elevation." } },
  ],
};
export const attachmentsControls = {
  position: { ko: "수레 X", en: "Cart X" },
  rotation: { ko: "수레 회전", en: "Cart Turn" },
  attach: { ko: "짐 연결", en: "Attach Cargo" },
  activeLinks: { ko: "연결 수", en: "Links" },
  cartPose: { ko: "수레 자세", en: "Cart Pose" },
  cargoPose: { ko: "짐 위치", en: "Cargo Position" },
  models: { ko: "보이는 모델", en: "Visible Models" },
  billboards: { ko: "빌보드", en: "Billboards" },
  flagPose: { ko: "깃발 위치", en: "Flag Position" },
  flagParent: { ko: "깃발 부모", en: "Flag Parent" },
  onCrate: { ko: "짐 상자", en: "Crate" }, onCart: { ko: "수레", en: "Cart" },
};
