export const stackingCopy = {
  title: { ko: "쌓기와 접촉", en: "Stacking and Contacts" },
  summary: {
    ko: "계량실 저울 위에 상자를 쌓으면, 엔진이 찾은 접촉점과 솔버가 준 힘이 보이고 저울판에 실린 질량이 읽힙니다.",
    en: "Stack crates on a platform scale: you see the contact points the engine finds and the forces its solver applies, and the scale reads the mass on its plate.",
  },
  observe: [
    {
      ko: "노란 점은 상자가 닿은 접촉점이고, 화살표는 지난 물리 틱에 솔버가 그 점에서 상자를 민 힘입니다. 아래 상자일수록 위의 무게를 받아 화살표가 길고 붉어집니다.",
      en: "Yellow dots are where crates touch, and each arrow is the push the solver gave a crate at that point in the last physics tick. Lower crates carry the ones above, so their arrows grow longer and redder.",
    },
    {
      ko: "저울 눈금은 저울판에 닿은 접촉의 충격량을 더해 중력으로 나눈 값입니다. 나무 상자 5개를 쌓으면 25, 쇠 상자는 하나에 15입니다.",
      en: "The scale adds up the impulses at the contacts on its plate and divides by gravity. Five wooden crates read 25, and each steel crate adds 15.",
    },
    {
      ko: "엇갈린 탑에서는 무게가 오른쪽으로 쏠려 맨 아래 상자의 오른쪽 화살표가 왼쪽보다 깁니다. 중간 상자를 빼면 위 상자가 떨어지며 힘이 다시 나뉩니다.",
      en: "In the leaning stack the weight shifts right, so the right arrow under the bottom crate is longer than the left. Lift out a middle crate and the ones above drop and share the load again.",
    },
  ],
  about: {
    useCase: {
      ko: "물체가 어디에 닿아 있고 얼마나 세게 눌리는지 읽어, 저울·압력판·무너질 듯한 탑 경고처럼 게임 규칙에 쓸 때",
      en: "Read where objects touch and how hard they press, to drive scales, pressure plates, or warnings for a tower about to fall.",
    },
    steps: [
      { ko: "쌓는 모양을 곧은 탑, 피라미드, 엇갈린 탑으로 바꾸며 바닥 화살표의 길이를 비교하세요.", en: "Switch the stack between the column, the pyramid, and the leaning stack, and compare the arrows at the bottom." },
      { ko: "빈 곳을 누르면 고른 상자가 그 자리에서 떨어집니다. 저울 위에 쇠 상자를 올려 눈금이 15씩 오르는지 보세요.", en: "Press an empty spot to drop the chosen crate there. Put steel crates on the scale and watch the reading climb by 15." },
      { ko: "상자를 누르면 그 상자를 빼냅니다. 탑 중간의 상자를 빼 보세요.", en: "Press a crate to lift it out. Try one from the middle of a stack." },
      { ko: "표시에서 접촉점과 힘 화살표를 따로 끄고 켜 보세요.", en: "Turn the contact points and the force arrows on and off separately under Display." },
    ],
    reading: {
      ko: "접촉점은 queryUnifiedPhysicsContactManifolds가 지금의 형상으로 찾은 접촉면의 점입니다. 솔버를 거치지 않은 기하 조회라 힘은 없습니다. "
        + "평면 물리도 3D로 계산하므로 면이 닿으면 앞뒤 두 모서리에 3D 점이 생기고, 화면에서는 왼쪽과 오른쪽 두 자리에 겹쳐 보입니다. 두 면의 꼭짓점이 겹치는 곳에서는 같은 점이 두 번 나오기도 해서, 상태 막대의 접촉점은 면마다 4~8개로 셉니다. "
        + "화살표는 queryUnifiedPhysicsObservations가 주는 지난 틱의 법선 충격량을 틱 길이로 나눈 힘입니다. 솔버는 평면의 면 하나를 겹친 자리마다 한 점, 모두 두 점으로 풉니다. 화살표 길이는 힘의 제곱근에 비례하고 나무 상자 하나의 무게가 14입니다. "
        + "저울은 저울판에 닿은 접촉의 충격량 중 수직 성분을 더해 틱 길이와 중력(800)으로 나누고, 마지막 20틱을 평균합니다. 상자의 질량은 밀도 × 부피라 나무 5, 쇠 15입니다. "
        + "잠든 몸체의 접촉은 솔버가 풀지 않아 충격량이 없으므로, 이 예제의 상자는 잠들지 않게 두었습니다. 매 틱의 충격량을 읽도록 한 프레임에 물리 틱을 하나만 돌립니다.",
      en: "The contact points come from queryUnifiedPhysicsContactManifolds, which finds the contact patches from the current shapes. It is a geometry query, so it carries no forces. "
        + "Planar physics is still computed in 3D, so touching faces make 3D points along the front and back edges, which overlap at a left and a right spot on screen. Where the corners of the two faces meet, the same point can appear twice, so Contact Points in the status bar counts 4 to 8 per face. "
        + "The arrows are last tick's normal impulses from queryUnifiedPhysicsObservations divided by the tick length. The solver solves a planar face at two points, one per overlapping spot. An arrow's length grows with the square root of its force; one wooden crate's weight is 14. "
        + "The scale adds the vertical part of the impulses at the contacts on its plate, divides by the tick length and gravity (800), and averages the last 20 ticks. A crate's mass is its density times its volume: 5 for wood, 15 for steel. "
        + "The solver does not solve contacts between sleeping bodies, so they have no impulses; the crates here never sleep. To read every tick's impulses, this example runs at most one physics tick per frame.",
    },
  },
  api: [
    { name: "engine.queryUnifiedPhysicsContactManifolds", text: {
      ko: "상자(분류 1·2)가 닿은 접촉면과 그 점을 읽습니다. 솔버를 거치지 않는 지금 형상의 조회입니다.",
      en: "Reads the contact patches and points where a crate (categories 1 and 2) touches anything, from the current shapes, without the solver.",
    } },
    { name: "engine.queryUnifiedPhysicsObservations", text: {
      ko: "지난 물리 틱에 솔버가 접점마다 준 법선 충격량, 점, 법선을 읽어 화살표와 저울 눈금을 만듭니다.",
      en: "Reads the normal impulse, point, and normal the solver applied at each contact in the last tick, for the arrows and the scale.",
    } },
    { name: "engine.setUnifiedPhysicsBodyOptions", text: {
      ko: "상자를 끄고 켭니다. 꺼진 상자는 방 밖에서 기다리며 아무것과도 닿지 않습니다.",
      en: "Switches crates off and on. A switched-off crate waits outside the room and touches nothing.",
    } },
    { name: "engine.setUnifiedPhysicsPoses / setUnifiedPhysicsVelocities", text: {
      ko: "고른 모양대로 상자를 쌓고, 누른 자리에 상자를 멈춘 채로 놓습니다.",
      en: "Stacks the crates in the chosen shape and puts a crate at the pressed spot at rest.",
    } },
    { name: "engine.configureFixedTimestep", text: {
      ko: "한 프레임에 물리 틱을 하나만 돌려, 매 틱의 충격량을 빠짐없이 읽습니다.",
      en: "Runs at most one physics tick per frame so every tick's impulses are read.",
    } },
  ],
};

export const stackingControls = {
  shape: { ko: "쌓는 모양", en: "Stack" },
  shapes: {
    column: { ko: "곧은 탑", en: "Column" },
    pyramid: { ko: "피라미드", en: "Pyramid" },
    stairs: { ko: "엇갈린 탑", en: "Leaning" },
  },
  material: { ko: "떨어뜨릴 상자", en: "Crate to Drop" },
  materials: {
    wood: { ko: "나무 (5)", en: "Wood (5)" },
    steel: { ko: "쇠 (15)", en: "Steel (15)" },
  },
  hint: {
    ko: "빈 곳을 누르면 상자가 떨어지고, 상자를 누르면 빼냅니다. 화면에서 Enter를 누르면 저울 위에서 떨어뜨립니다.",
    en: "Press an empty spot to drop a crate; press a crate to lift it out. With the view focused, Enter drops one over the scale.",
  },
  scale: { ko: "저울", en: "Scale" },
  strongest: { ko: "가장 센 접점", en: "Strongest Point" },
  manifolds: { ko: "접촉면", en: "Contact Patches" },
  points: { ko: "접촉점", en: "Contact Points" },
  crates: { ko: "상자", en: "Crates" },
  showPoints: { ko: "접촉점", en: "Contact Points" },
  showArrows: { ko: "힘 화살표", en: "Force Arrows" },
  dropped: { ko: "상자 내려놓음", en: "Crate dropped" },
  lifted: { ko: "상자 뺌", en: "Crate lifted" },
};
