export const particlesCopy = {
  title: { ko: "파티클", en: "Particles" },
  summary: { ko: "분사기에서 불꽃과 먼지의 퍼지는 모양을 비교합니다.", en: "Compare how sparks and dust spread out from an emitter." },
  observe: [
    { ko: "불꽃은 빠르게 튀고 작아집니다.", en: "Sparks move quickly and shrink." },
    { ko: "먼지는 천천히 퍼지며 흐려집니다.", en: "Dust drifts, expands, and fades." },
    { ko: "방출을 끄면 살아 있는 입자는 수명이 다할 때까지 남습니다.", en: "When emission stops, existing particles remain until they expire." },
  ],
  about: {
    useCase: { ko: "충돌, 연기, 먼지처럼 많은 작은 그림을 움직일 때", en: "Animate many small sprites for hits, smoke, or dust." },
    steps: [
      { ko: "화면을 눌러 불꽃 한 묶음을 쏘세요. 방출을 켜면 같은 양이 반복됩니다.", en: "Tap the view for a single burst. Enable emission to repeat it." },
      { ko: "먼지로 바꾸고 한 번에 나오는 수를 늘리세요.", en: "Switch to Dust and raise the particles per burst." },
      { ko: "방출을 끄고 상태 막대의 입자 수가 0으로 줄어드는지 보세요.", en: "Stop emitting and watch the live particle count reach zero." },
    ],
    reading: { ko: "현재 입자는 엔진에서 읽고 누적 방출은 방출기가 실제로 만든 수를 셉니다.", en: "The engine reports live particles. The emitter counts how many it has spawned." },
  },
  api: [
    { name: "ParticleVfxEmitter", text: { ko: "시간 간격에 맞춰 지정한 입자를 방출합니다.", en: "Spawns preset particles at the configured interval." } },
    { name: "engine.particleCount", text: { ko: "엔진에 살아 있는 입자를 셉니다.", en: "Counts live particles in the engine." } },
    { name: "engine.clearParticles", text: { ko: "효과를 바꾸거나 리셋할 때 남은 입자를 지웁니다.", en: "Clears particles on effect changes or reset." } },
  ],
};

export const particlesControls = {
  effect: { ko: "효과", en: "Effect" },
  sparks: { ko: "불꽃", en: "Sparks" },
  dust: { ko: "먼지", en: "Dust" },
  count: { ko: "방출량", en: "Particles per Burst" },
  emit: { ko: "방출", en: "Emit" },
  active: { ko: "방출 중", en: "Emitting" },
  stopped: { ko: "정지", en: "Stopped" },
  alive: { ko: "현재 입자", en: "Live Particles" },
  issued: { ko: "누적 방출", en: "Total Emitted" },
  hint: { ko: "화면을 누르거나 화면에 초점을 두고 Enter를 누르면 한 번 방출합니다.", en: "Tap the view or focus it and press Enter for one burst." },
};
