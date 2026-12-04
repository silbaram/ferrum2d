export const attachmentsCopy = {
  title: { ko: "부모·자식 연결", en: "Parent–Child Attachments" },
  summary: { ko: "수레를 옮기거나 돌려서 짐이 따라오는지 보세요.", en: "Move or turn the cart and see how its cargo follows." },
  observe: [
    { ko: "짐을 연결하고 수레를 돌려 보세요. 상자 위의 흰 배송표도 함께 돌며 수레 위 자리를 지킵니다.", en: "Turn the cart with its cargo attached. The white label on top turns with the cart and keeps its place on the deck." },
    { ko: "연결을 끄고 수레를 움직이면 짐은 그 자리에 남습니다.", en: "Detach the cargo and move the cart. The cargo stays in place." },
    { ko: "다시 연결하면 짐은 수레 위의 원래 자리로 돌아갑니다.", en: "Reattach the cargo and it returns to its original spot on the cart." },
  ],
  about: {
    useCase: { ko: "수레의 짐이나 캐릭터의 장비를 함께 옮길 때", en: "Carry cargo on a cart or equipment on a character." },
    steps: [
      { ko: "수레 X와 수레 회전을 바꿔 짐의 위치를 살펴봅니다.", en: "Change Cart X and Cart Turn and watch the cargo position." },
      { ko: "짐 연결을 끄고 수레를 옮겨 짐의 위치가 유지되는지 봅니다.", en: "Turn off Attach Cargo and move the cart to see the cargo stay in place." },
      { ko: "짐을 다시 연결하고 씬 파일에서 cargo의 부모가 cart인지 확인합니다.", en: "Attach the cargo again and check that cart is its parent in the Scene File." },
    ],
    reading: {
      ko: "연결 수는 적용된 씬의 연결 수입니다. 짐 위치는 엔진에서 읽은 X, Y, 높이입니다. 수레 회전은 씬 파일이 아니라 수레 바디에 적용합니다. 보이는 모델은 공간 패스가 그린 수레와 짐 상자 수이고, 평면 그리기 명령은 0입니다.",
      en: "Links counts attachments in the applied scene. Cargo Position shows X, Y, and elevation from the engine. The cart turn is applied to the cart's body, not the scene file. Visible Models counts the cart and crate the spatial pass draws, and the planar render command count stays 0.",
    },
  },
  api: [
    { name: "spatial.attachments", text: { ko: "자식의 위치와 높이를 부모 기준으로 정합니다.", en: "Sets the child's position and elevation relative to its parent." } },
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
};
