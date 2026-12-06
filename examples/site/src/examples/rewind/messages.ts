export const rewindCopy = {
  title: { ko: "되감기", en: "Rewind" },
  summary: {
    ko: "과학관 전시대의 도미노 장치를 되감았다가 다시 돌리면, 모든 도미노와 구슬이 틱마다 처음 기록과 비트 하나 다르지 않게 같은 자리로 움직입니다. 기록에 없는 손길로 도미노를 밀면 그때부터 갈라집니다.",
    en: "Rewind the domino run on a science museum stand and play it again: every domino and ball lands on the same spot as in the record at every tick, down to the last bit. Push a domino the record does not have, and the run parts from it.",
  },
  observe: [
    {
      ko: "위쪽 화면의 타임라인에서 청록 막대는 기록된 구간, 흰 눈금은 체크포인트, 흰 세로줄은 지금 시각입니다. 노란 삼각형은 기록에서 종이 울린 때입니다.",
      en: "On the timeline at the top, the teal bar is the recorded span, the white ticks are checkpoints, and the white line is the current time. The yellow triangle marks when the bell rang in the record.",
    },
    {
      ko: "되감은 뒤에는 초록 막대가 기록과 같은 구간을 보여 주고, 끝까지 같으면 이벤트에 '기록과 일치'가 남습니다. 흰 윤곽(기록의 자리)이 도미노와 구슬에 꼭 겹칩니다.",
      en: "After a rewind, the green bar shows the span that matches the record, and Matches the Record appears in the events once the whole span matches. The white outlines, the record's poses, sit exactly on the dominoes and balls.",
    },
    {
      ko: "되감은 뒤 도미노를 누르면 주황 삼각형이 찍히고 비교가 멈춥니다. 흰 윤곽은 기록대로 움직이므로, 밀린 도미노와 윤곽이 어긋나는 모습이 보입니다.",
      en: "Press a domino after a rewind: an orange triangle appears and the comparison stops. The white outlines keep moving as recorded, so you can see the pushed dominoes part from them.",
    },
  ],
  about: {
    useCase: {
      ko: "리플레이·되감기 기능, 퍼즐의 '한 수 무르기', 네트워크 게임의 롤백, 버그를 같은 순서로 다시 만들어 보는 디버깅에",
      en: "Replays and rewinds, undo in puzzle games, rollback in networked games, or reproducing a bug in exactly the same order while debugging.",
    },
    steps: [
      { ko: "장치가 끝까지 움직이고 종이 울릴 때까지 지켜보세요. 처음 8초가 기록됩니다.", en: "Watch the run until the bell rings. The first eight seconds become the record." },
      { ko: "'되감을 시각'을 1.5초쯤으로 옮기거나, 화면을 누른 뒤 ←를 눌러 1초씩 되감으세요.", en: "Move Rewind To to about 1.5 s, or focus the view and press ← to go back one second at a time." },
      { ko: "다시 돌아가는 장치가 기록과 틱마다 같은지 상태 줄의 '기록과 비교'와 이벤트를 보세요. 종이 울리는 시각도 같습니다.", en: "Watch Compared with Record in the status bar and the events: the run matches the record tick by tick, and the bell rings at the same time." },
      { ko: "되감은 뒤 아직 서 있는 도미노를 눌러 밀어 보세요. 기록과 다른 갈래가 됩니다. 다시 되감으면 기록으로 돌아옵니다.", en: "After a rewind, press a domino that still stands to push it. The run takes another branch; rewind again to return to the record." },
    ],
    reading: {
      ko: "물리 엔진은 같은 상태에서 같은 틱을 돌리면 같은 결과를 냅니다(결정성). 그래서 되감기는 지난 상태를 그대로 되돌리기만 하면 됩니다. "
        + "이 예제는 기록이 이어지는 동안 0.5초(30틱)마다 captureRuntimeCheckpoint로 엔진 전체의 상태를 담아 두고, 되감을 때 그 시각 이전의 가장 가까운 체크포인트를 restoreRuntimeCheckpoint로 되돌립니다. 체크포인트는 프레임 밖에서만 다룰 수 있어 잠깐 루프를 멈췄다 다시 돌리고, 그동안 한 프레임을 건너뜁니다. "
        + "기록은 매 틱 모든 몸체의 자리와 회전을 그대로 담은 숫자이고, 되감은 뒤에는 같은 틱의 숫자를 비트 단위로 비교합니다. 프레임마다 도는 틱 수는 그때그때 달라도 결과는 틱 수로만 정해집니다. "
        + "도미노 밀기는 기록에 없는 입력이라 결과가 갈라집니다. 실제 리플레이는 이런 입력을 틱과 함께 저장해 같은 틱에 다시 넣습니다.",
      en: "A physics engine that runs the same ticks from the same state produces the same result (determinism), so rewinding only needs to put back an earlier state. "
        + "While the run follows the record, the example stores the whole engine state with captureRuntimeCheckpoint every half second (30 ticks), and a rewind restores the nearest earlier checkpoint with restoreRuntimeCheckpoint. Checkpoints work only outside a frame, so the example stops the loop for a moment and starts it again, which skips one frame. "
        + "The record is every body's position and rotation as raw numbers at each tick, and after a rewind the example compares the numbers at the same tick bit for bit. How many ticks a frame runs varies, but the result depends only on the tick count. "
        + "A push is input the record does not have, so the run parts from it. A real replay stores such input with its tick and feeds it in again at the same tick.",
    },
  },
  api: [
    { name: "engine.captureRuntimeCheckpoint", text: {
      ko: "기록이 이어지는 동안 30틱마다 엔진 상태를 담습니다. 루프를 멈춘 상태에서만 부를 수 있습니다.",
      en: "Stores the engine state every 30 ticks while the run follows the record. It works only with the loop stopped.",
    } },
    { name: "engine.restoreRuntimeCheckpoint", text: {
      ko: "되감은 시각 이전의 가장 가까운 체크포인트로 엔진 상태를 되돌립니다.",
      en: "Puts the engine back to the nearest checkpoint before the chosen time.",
    } },
    { name: "runtime.pause · resume", text: {
      ko: "체크포인트를 다루는 동안 루프를 잠깐 멈춥니다.",
      en: "Stops the loop for a moment while a checkpoint is taken or restored.",
    } },
    { name: "runtime.dataScene.pause · resume", text: {
      ko: "재생 막대의 일시 정지입니다. 그림은 계속 그리고 물리만 멈춥니다.",
      en: "The play bar's pause: drawing goes on and only the physics stops.",
    } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: {
      ko: "틱마다 모든 몸체의 자리와 회전을 읽어 기록하거나 기록과 비교합니다.",
      en: "Reads every body's position and rotation each tick, to record them or compare them with the record.",
    } },
    { name: "engine.setUnifiedPhysicsVelocities", text: {
      ko: "누른 도미노나 구슬을 밉니다.",
      en: "Pushes the pressed domino or ball.",
    } },
  ],
};

export const rewindControls = {
  rewindTo: { ko: "되감을 시각", en: "Rewind To" },
  hint: {
    ko: "도미노나 구슬을 누르면 밀립니다. 화면에서 ←를 누르면 1초 되감습니다.",
    en: "Press a domino or a ball to push it. With the view focused, ← rewinds one second.",
  },
  time: { ko: "시각", en: "Time" },
  checkpoints: { ko: "체크포인트", en: "Checkpoints" },
  recordLength: { ko: "기록", en: "Record" },
  compare: { ko: "기록과 비교", en: "Compared with Record" },
  bell: { ko: "종", en: "Bell" },
  notYet: { ko: "아직", en: "not yet" },
  recording: { ko: "기록 중", en: "recording" },
  recordDone: { ko: "기록 끝", en: "record done" },
  offRecord: { ko: "기록 밖", en: "off the record" },
  showOutlines: { ko: "기록 윤곽", en: "Record Outlines" },
  matched: { ko: "기록과 일치", en: "Matches the record" },
  diverged: { ko: "기록과 다름", en: "Differs from the record" },
  rewound: { ko: "되감기", en: "Rewind" },
  pushed: { ko: "밀기", en: "Push" },
  rang: { ko: "종 울림", en: "Bell rang" },
};
