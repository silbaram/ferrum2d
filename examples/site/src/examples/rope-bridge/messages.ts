export const ropeBridgeCopy = {
  title: { ko: "흔들다리와 사슬", en: "Rope Bridge and Chains" },
  summary: {
    ko: "협곡의 판자 다리·크레인 사슬·나무 인형으로, 관절 여러 개가 이어진 장치에서 무게가 어디로 퍼지고 어느 관절이 먼저 끊어지는지 봅니다.",
    en: "With a plank bridge over a gorge, a crane chain, and a wooden puppet, see where weight spreads through many linked joints and which joint snaps first.",
  },
  observe: [
    {
      ko: "관절마다 붙은 네모는 그 관절의 반력이 끊어지는 힘에 얼마나 가까운지를 초록·노랑·빨강으로 보입니다. 빈 다리는 판자 관절이 모두 비슷한 힘으로 당겨지고 양 끝이 가장 크며, 사슬은 위 고리일수록 아래에 매달린 무게를 더 받습니다.",
      en: "The square on each joint shows how close its reaction force is to the break limit, from green through yellow to red. On the empty bridge every deck joint pulls with about the same force and the two ends the most; up the chain each joint holds more of the weight below it.",
    },
    {
      ko: "상자를 다리 가운데에 내려놓으면 다리가 V자로 꺾이며 양 끝의 힘이 커집니다. 높이서 떨어뜨리거나 쇠 상자를 쓰면 부딪는 순간의 반력이 한계를 넘어 관절이 끊어지고, 이벤트 탭에 이름과 힘이 남습니다.",
      en: "Set a crate down in the middle and the bridge bends into a V while the pull at its ends grows. Drop it from higher up, or use an iron crate, and the reaction at impact passes the limit: a joint snaps, and the Events tab records its name and force.",
    },
    {
      ko: "밧줄 여유를 줄여 다리를 팽팽하게 하면 같은 짐에도 관절 반력이 커집니다.",
      en: "Take up the rope slack to pull the bridge tight, and the same load puts more force on its joints.",
    },
  ],
  about: {
    useCase: {
      ko: "흔들다리·사슬·밧줄·래그돌처럼 여러 몸체를 관절로 줄지어 잇고, 정한 힘을 넘으면 끊어지게 할 때",
      en: "Link many bodies in a row with joints, as in rope bridges, chains, ropes, and rag dolls, and let them snap past a set force.",
    },
    steps: [
      { ko: "떨어뜨릴 것을 고르고 하늘을 누르세요. 누른 자리에서 상자나 인형이 떨어집니다. 몸체를 누르면 끌 수 있습니다.", en: "Pick what to drop and press the sky: a crate or the puppet falls from that spot. Press a body to drag it instead." },
      { ko: "관절 색과 상태 막대의 최대 하중을 보며 짐을 다리 가운데와 끝에, 낮게와 높게 떨어뜨려 비교하세요.", en: "Watch the joint colors and the highest load in the status bar while you drop loads in the middle and near the ends, from low and from high." },
      { ko: "끊어지는 힘과 밧줄 여유를 바꾸고 다시 떨어뜨리세요. 리셋하면 끊어진 다리가 돌아옵니다.", en: "Change the break limit and the rope slack, then drop again. Reset brings a broken bridge back." },
    ],
    reading: {
      ko: "다리는 판자 16장을 회전 관절 17개로 잇고 양 끝을 기둥에 묶었습니다. 판자 관절은 linearSpring으로 고정된 축을 아주 단단한 용수철로 바꿔, 밧줄처럼 조금 늘어나며 부딪는 힘을 몇 틱에 나눠 받습니다. "
        + "사슬은 고리 8개와 쇠공을 단단한 회전 관절로 잇고, 인형의 목·어깨·엉덩이는 각도 한계가 있는 회전 관절입니다. 인형 관절은 끊어지지 않습니다. "
        + "최대 하중은 마지막 물리 틱에서 가장 큰 관절 반력과 그 관절 이름이고, 다리 위 짐은 판자 바로 위에 놓인 상자와 인형의 수입니다. "
        + "끊어지는 힘은 같은 관절에 새 설정을 넣어(updateUnifiedPhysicsJoint) 다리를 다시 만들지 않고 바꾸며, 이미 끊어진 관절은 리셋해야 돌아옵니다. "
        + "씬을 적용한 직후에는 다리가 내려앉아 자리를 잡느라 끝 관절의 반력이 쉴 때의 두 배 가까이(가장 팽팽할 때 약 20000) 올라서, 끊어지는 힘은 30000부터 고릅니다. "
        + "떨어뜨리는 상자는 화면 밖 선반에 종류마다 세 개씩 둔 몸체를 예제가 옮겨 오는 것이라, 네 번째부터는 가장 먼저 떨어뜨린 상자를 다시 가져옵니다.",
      en: "The bridge is 16 planks linked by 17 revolute joints and tied to a post at each end. The deck joints use linearSpring to turn their locked axes into very stiff springs, so like rope they stretch a little and take a blow over several ticks. "
        + "The chain is 8 links and an iron ball on rigid revolute joints, and the puppet's neck, shoulders, and hips are revolute joints with angle limits. The puppet's joints do not snap. "
        + "Highest load is the largest joint reaction in the last physics tick and that joint's name; loads on bridge counts the crates and the puppet resting right on a plank. "
        + "The break limit goes into the same joints as new settings (updateUnifiedPhysicsJoint), so the bridge is not rebuilt; joints that already snapped come back only on reset. "
        + "Right after the scene is applied the deck drops into place and its end joints overshoot to nearly twice their resting force (about 20000 on the tightest bridge), so the break limit starts at 30000. "
        + "The crates you drop are bodies kept on a shelf out of view, three of each kind, which the example moves in; from the fourth drop on it brings back the earliest one.",
    },
  },
  api: [
    { name: "physics.joints", text: {
      ko: "판자·사슬 고리·인형을 잇는 회전 관절과 각도 한계, 늘어나는 밧줄(linearSpring), 끊어지는 힘(breakForce)을 씬 문서에 적습니다.",
      en: "Writes the revolute joints that link the planks, chain links, and puppet, with angle limits, stretchy rope (linearSpring), and a break limit (breakForce), in the scene document.",
    } },
    { name: "engine.queryUnifiedPhysicsJointStates", text: {
      ko: "매 프레임 살아 있는 관절과 각 관절의 반력을 읽어 색을 칠하고 최대 하중을 셉니다.",
      en: "Reads the live joints and each one's reaction force every frame to color the marks and find the highest load.",
    } },
    { name: "engine.drainUnifiedPhysicsJointEvents", text: {
      ko: "끊어진 관절의 이유와 끊어질 때의 반력을 이벤트로 받습니다.",
      en: "Receives each snapped joint's reason and the reaction force it snapped at as events.",
    } },
    { name: "engine.updateUnifiedPhysicsJoint", text: {
      ko: "끊어지는 힘을 바꿀 때 살아 있는 관절마다 새 설정을 넣습니다.",
      en: "Puts new settings into every live joint when the break limit changes.",
    } },
    { name: "engine.setUnifiedPhysicsPoses / applyUnifiedPhysicsImpulses", text: {
      ko: "떨어뜨릴 상자와 인형을 누른 자리로 옮기고, 끄는 몸체를 충격으로 포인터 쪽으로 당깁니다.",
      en: "Moves the crate or puppet to drop to the pressed spot, and pulls a dragged body toward the pointer with impulses.",
    } },
  ],
};

export const ropeBridgeControls = {
  load: { ko: "떨어뜨릴 것", en: "Drop" },
  loads: {
    crate: { ko: "나무 상자", en: "Crate" },
    iron: { ko: "쇠 상자", en: "Iron Crate" },
    puppet: { ko: "인형", en: "Puppet" },
  },
  breaks: { ko: "끊어짐", en: "Snapping" },
  limit: { ko: "끊어지는 힘", en: "Break Limit" },
  slack: { ko: "밧줄 여유", en: "Rope Slack" },
  hint: { ko: "하늘을 누르면 떨어뜨리고, 몸체를 누르면 끕니다. Enter·Space는 다리 가운데 위에서 떨어뜨립니다.", en: "Press the sky to drop, or press a body to drag it. Enter or Space drops over the middle of the bridge." },
  marks: { ko: "관절 하중", en: "Joint Loads" },
  off: { ko: "끔", en: "Off" },
  joints: { ko: "관절", en: "Joints" },
  peak: { ko: "최대 하중", en: "Highest Load" },
  broken: { ko: "끊어진 관절", en: "Snapped" },
  onBridge: { ko: "다리 위 짐", en: "Loads on Bridge" },
  events: {
    snap: { ko: "관절 끊어짐", en: "Joint snapped" },
    drop: { ko: "떨어뜨림", en: "Dropped" },
  },
};
