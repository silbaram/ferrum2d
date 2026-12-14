import { createEngine, type CollisionEventView, type FrameState, type PhysicsEntityHandle } from "@ferrum2d/ferrum-web/core";
import { Hud } from "../ui/hud";
import { KeeperDialogue, type DialogueView } from "./keeper";
import {
  CHASER, DOORS, INTERACTABLES, LANES, ROOM_TITLES, ROOMS, START, loadRooms, roomDocument,
  type Point, type RoomDocuments, type RoomName,
} from "./rooms";
import { SaveSlot } from "./save";
import { Sound } from "./sound";
import { createStage, ENGINE_OPTIONS, type Stage } from "./stage";

const SPEED = 150;
const INTERACT_ACTION = 91;
const INVULNERABLE_MS = 1500;
/** Hero sheet rows: 0 faces down, 1 faces up, 2 faces right (left mirrors it). Even clips stand, odd clips walk. */
const pose = (row: number) => ({ down: { clip: row }, up: { clip: row + 2 }, left: { clip: row + 4, flipX: true }, right: { clip: row + 4 } });
/** title: before the first start; play: the hero moves; menu/talk/busy/won/over: the hero waits. */
type Mode = "title" | "play" | "menu" | "talk" | "busy" | "won" | "over";
interface Progress { shards: number; talks: number; gateOpen: boolean; lit: boolean }
type PlaytestWindow = Window & { lanternKeep?: { state(): unknown } };

export async function startLanternKeep(parent: HTMLElement): Promise<void> {
  const controller = new AbortController();
  window.addEventListener("pagehide", () => controller.abort(), { once: true });
  const hud = new Hud(parent);
  try {
    const rooms = await loadRooms(controller.signal);
    await new Game(hud, rooms, controller.signal).boot();
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error(error);
    // A lost WebGL context while shaders compile is usually gone after a reload.
    hud.showPanel("시작하지 못했다", error instanceof Error ? error.message : String(error),
      [{ id: "retry", label: "다시 시도" }], () => location.reload());
  }
}

class Game {
  private stage!: Stage;
  private slot!: SaveSlot;
  private mode: Mode = "title";
  private room: RoomName = "gatehouse";
  private entry: Point = START.gatehouse;
  private progress: Progress = { shards: 0, talks: 0, gateOpen: false, lit: false };
  private names = new Map<string, string>();
  private invulnerableUntil = 0;
  private blinking = false;
  private moving = false;
  private doorQueued = false;
  private readonly sound = new Sound();
  private readonly keeper = new KeeperDialogue();

  constructor(private readonly hud: Hud, private readonly rooms: RoomDocuments, private readonly signal: AbortSignal) {}

  async boot(): Promise<void> {
    const onFrame = (stage: Stage, frame: FrameState) => { if (stage === this.stage) this.frame(frame); };
    const first = await createStage(this.hud.stage, onFrame, this.signal);
    const engine = await createEngine(first.callbacks["frame.onFrame"], first.callbacks["frame.inputProvider"], first.assets,
      first.callbacks["frame.viewportProvider"], ENGINE_OPTIONS);
    await first.connect(engine, roomDocument(this.rooms, "gatehouse", false, START.gatehouse));
    this.stage = first;
    this.slot = await SaveSlot.create(engine, this.hud.stage, onFrame, this.signal, () => { first.dispose(); engine.destroy(); });
    this.setupRoom();
    window.addEventListener("keydown", event => this.key(event), { signal: this.signal, capture: true });
    this.signal.addEventListener("abort", () => { this.sound.destroy(); void this.slot.dispose(); this.stage.dispose(); });
    this.stage.runtime.start();
    this.title();
    if (new URLSearchParams(location.search).has("playtest")) (window as PlaytestWindow).lanternKeep = { state: () => this.state() };
  }

  /** Read-only state for tests/playtest; the game never reads it. While a save is written or opened it reports
   *  only the mode: even a read such as getPhysicsEntity() writes the Engine's output buffer, which the save holds,
   *  and the load would be refused as STALE. */
  private state() {
    if (this.mode === "busy") return { mode: this.mode };
    const scene = this.stage.runtime.dataScene!;
    const hero = this.handles.hero && this.stage.runtime.engine.getPhysicsEntity(this.handles.hero);
    return {
      mode: this.mode, room: this.room, shards: this.progress.shards, hearts: Number(scene.variables.get("hearts")),
      gateOpen: this.progress.gateOpen, lit: this.progress.lit, x: hero?.x ?? NaN, y: hero?.y ?? NaN,
      wisps: Object.fromEntries(Object.entries(this.handles).filter(([id]) => id.startsWith("wisp-")).map(([id, handle]) => {
        const body = handle && this.stage.runtime.engine.getPhysicsEntity(handle);
        return [id, { x: body?.x ?? NaN, y: body?.y ?? NaN }];
      })),
    };
  }

  // ------------------------------------------------------------------ frame

  private frame(frame: FrameState): void {
    const scene = this.stage.runtime.dataScene;
    if (!scene) return;
    this.follow();
    if (this.mode === "play") for (const event of frame.collisionEvents) this.collision(event);
    this.move();
    this.patrol();
    this.blink();
    this.hud.status(Number(scene.variables.get("hearts")), this.progress.shards, ROOM_TITLES[this.room]);
    this.hud.setPrompt(this.mode === "play" ? this.prompt() : "");
  }

  private get handles(): Record<string, PhysicsEntityHandle | undefined> {
    return this.stage.runtime.dataScene!.result.entityHandles;
  }

  /** Reacts to the variables the scene's behavior recipes change: pickups, the keeper, the lever and the beacon. */
  private follow(): void {
    const variables = this.stage.runtime.dataScene!.variables;
    const next: Progress = {
      shards: Number(variables.get("shards")), talks: Number(variables.get("talks")),
      gateOpen: variables.get("gateOpen") === true, lit: variables.get("lit") === true,
    };
    const before = this.progress;
    this.progress = next;
    if (next.shards > before.shards) {
      variables.set(`shard.${this.room}`, true);
      this.sound.play("pickup");
      this.hud.toast(next.shards >= 3 ? "조각을 모두 모았다! 전당의 등불로 가자."
        : this.room === "vault" ? "도깨비불이 깨어났다! 출구로 달아나자." : `빛의 조각을 얻었다 (${next.shards}/3)`);
    }
    if (next.gateOpen && !before.gateOpen) {
      this.syncRoom();
      this.sound.play("lever");
      this.hud.toast("쇠창살이 올라가 동쪽 문이 열렸다.");
    }
    if (next.talks > before.talks && this.mode === "play") this.talk();
    if (next.lit && !before.lit) this.win();
  }

  private collision(event: CollisionEventView): void {
    if (event.kind !== "trigger-enter") return;
    const a = this.names.get(`${event.aId}:${event.aGeneration}`), b = this.names.get(`${event.bId}:${event.bGeneration}`);
    const other = a === "hero" ? b : b === "hero" ? a : undefined;
    if (!other) return;
    if (other.startsWith("door-")) this.door(other);
    else if (other.startsWith("wisp-")) this.hurt();
  }

  private move(): void {
    const hero = this.handles.hero;
    if (!hero) return;
    const engine = this.stage.runtime.engine;
    let x = 0, y = 0;
    if (this.mode === "play") {
      const input = this.stage.input.snapshot();
      x = Number(input.d) - Number(input.a);
      y = Number(input.s) - Number(input.w);
      const length = Math.hypot(x, y);
      if (length > 0) { x /= length; y /= length; }
    }
    const moving = x !== 0 || y !== 0;
    if (moving || this.moving) engine.setPhysicsBodyVelocity(hero, x * SPEED, y * SPEED);
    this.moving = moving;
  }

  /** Hall wisps turn at the ends of their lanes and the vault wisp drifts toward the hero.
   *  The velocity lives in the Engine, so a restored save keeps it. */
  private patrol(): void {
    const engine = this.stage.runtime.engine;
    if (this.room === "vault") {
      const handle = this.handles[CHASER.id], hero = this.handles.hero;
      const body = handle && engine.getPhysicsEntity(handle), target = hero && engine.getPhysicsEntity(hero);
      if (!handle || !body || !target) return;
      const dx = target.x - body.x, dy = target.y - body.y, distance = Math.hypot(dx, dy);
      const awake = this.stage.runtime.dataScene!.variables.get("shard.vault") === true;
      const speed = awake && this.mode === "play" && distance > 1 ? CHASER.speed / distance : 0;
      engine.setPhysicsBodyVelocity(handle, dx * speed, dy * speed);
      return;
    }
    if (this.room !== "hall") return;
    for (const [id, lane] of Object.entries(LANES)) {
      const handle = this.handles[id];
      const body = handle && engine.getPhysicsEntity(handle);
      if (!handle || !body) continue;
      const frozen = this.mode !== "play";
      const direction = body.x >= lane.right ? -1 : body.x <= lane.left ? 1 : Math.sign(body.velocityX) || 1;
      const velocity = frozen ? 0 : direction * lane.speed;
      if (velocity !== body.velocityX || body.velocityY !== 0) engine.setPhysicsBodyVelocity(handle, velocity, 0);
    }
  }

  private blink(): void {
    const now = performance.now();
    const blinking = now < this.invulnerableUntil;
    if (!blinking && !this.blinking) return;
    this.blinking = blinking;
    this.stage.runtime.dataScene!.updateSprites([{ instance: "hero", visible: !blinking || Math.floor(now / 90) % 2 === 0 }]);
  }

  private prompt(): string {
    const hero = this.handles.hero && this.stage.runtime.engine.getPhysicsEntity(this.handles.hero);
    if (!hero) return "";
    const instances = this.rooms[this.room].sceneComposition.fragments![this.room]!.instances!;
    for (const target of INTERACTABLES[this.room]) {
      const place = instances.find(instance => instance.id === target.id);
      if (!place || Math.hypot(hero.x - place.x!, hero.y - place.y!) > target.radius) continue;
      if (target.id === "keeper") return "Space·E: 문지기와 이야기하기";
      if (target.id === "lever") return this.progress.gateOpen ? "레버가 당겨져 있다." : "Space·E: 레버 당기기";
      if (target.id === "beacon") return this.progress.shards >= 3 ? "Space·E: 등불 밝히기" : `등불을 밝히려면 빛의 조각 3개가 필요하다 (${this.progress.shards}/3)`;
    }
    if (this.room === "gatehouse" && !this.progress.gateOpen) return "레버를 당겨 동쪽 문을 열자.";
    return "";
  }

  // ------------------------------------------------------------------ rooms

  /** After a room is applied, transitioned or restored: input, walking poses, names and the lever's results. */
  private setupRoom(): void {
    const runtime = this.stage.runtime, scene = runtime.dataScene!, engine = runtime.engine;
    this.room = ROOMS[Number(scene.variables.get("room"))] ?? "gatehouse";
    if (!engine.setInputActionBinding(INTERACT_ACTION, 0, { control: "space", activation: "pressed" })) throw new Error("Could not bind the interaction key.");
    if (!engine.configureDataSceneMovementAnimation({ idle: pose(0), walk: pose(1) })) throw new Error("The hero's walk animation was not accepted.");
    this.names = new Map(Object.entries(scene.result.entityHandles).map(([name, handle]) => [`${handle.entityId}:${handle.entityGeneration}`, name]));
    this.progress = {
      shards: Number(scene.variables.get("shards")), talks: Number(scene.variables.get("talks")),
      gateOpen: scene.variables.get("gateOpen") === true, lit: scene.variables.get("lit") === true,
    };
    this.moving = true;
    this.syncRoom();
  }

  /** The open gate and the lit beacon are variables; the room shows them whenever it is entered. */
  private syncRoom(): void {
    const engine = this.stage.runtime.engine, handles = this.handles;
    if (this.room === "gatehouse" && this.progress.gateOpen && handles.gate && handles.lever) {
      engine.setPhysicsColliderEnabled(handles.gate, false);
      engine.updateDataSceneSpriteAnimations([{ entity: handles.lever, clip: 1 }, { entity: handles.gate, clip: 1 }]);
    }
    if (this.room === "hall" && this.progress.lit && handles.beacon) engine.updateDataSceneSpriteAnimations([{ entity: handles.beacon, clip: 1 }]);
  }

  private door(name: string): void {
    const target = DOORS[name];
    if (!target || this.doorQueued) return;
    this.doorQueued = true;
    // Change rooms between frames, not inside the Engine's frame callback.
    requestAnimationFrame(() => {
      this.doorQueued = false;
      if (this.mode !== "play" || this.signal.aborted) return;
      this.enter(target.to, target.at);
      this.sound.play("door");
      this.hud.toast(ROOM_TITLES[target.to]);
    });
  }

  private enter(room: RoomName, at: Point): void {
    const scene = this.stage.runtime.dataScene!;
    const taken = scene.variables.get(`shard.${room}`) === true;
    scene.transition(roomDocument(this.rooms, room, taken, at));
    scene.variables.set("room", ROOMS.indexOf(room));
    this.entry = at;
    this.invulnerableUntil = 0;
    this.stage.input.clear();
    this.setupRoom();
  }

  private hurt(): void {
    const now = performance.now();
    if (now < this.invulnerableUntil) return;
    const scene = this.stage.runtime.dataScene!;
    const hearts = Number(scene.variables.get("hearts")) - 1;
    scene.variables.set("hearts", Math.max(0, hearts));
    this.sound.play("hurt");
    const hero = this.handles.hero;
    if (hero) {
      this.stage.runtime.engine.setPhysicsBodyPosition(hero, this.entry.x, this.entry.y);
      this.stage.runtime.engine.setPhysicsBodyVelocity(hero, 0, 0);
    }
    if (hearts <= 0) { this.over(); return; }
    this.invulnerableUntil = now + INVULNERABLE_MS;
    this.hud.toast("도깨비불에 닿아 입구로 밀려났다.");
  }

  // ------------------------------------------------------------------ modes and panels

  private setMode(mode: Mode): void {
    this.mode = mode;
    const playing = mode === "play";
    this.stage.input.setEnabled(playing);
    this.stage.input.clear();
    if (playing) { this.hud.hidePanel(); this.stage.canvas.focus({ preventScroll: true }); }
  }

  private title(): void {
    this.setMode("title");
    this.hud.showPanel("Lantern Keep", "꺼진 등불을 다시 밝혀 어둠에 잠긴 성채를 구하자. 빛의 조각 세 개를 찾아 전당의 등불에 가져가면 된다.", [
      { id: "new", label: "새로 시작" },
      { id: "load", label: "이어 하기", disabled: !this.slot.hasSave() },
    ], id => void this.start(id === "load"));
  }

  private async start(load: boolean): Promise<void> {
    await this.sound.unlock(this.signal).catch(error => console.warn("Sound is off:", error));
    if (load) { await this.load(); return; }
    this.newGame();
  }

  private newGame(): void {
    const scene = this.stage.runtime.dataScene!;
    for (const variable of this.rooms.gatehouse.variables ?? []) scene.variables.set(variable.name, variable.default);
    this.progress = { shards: 0, talks: 0, gateOpen: false, lit: false };
    this.enter("gatehouse", START.gatehouse);
    this.setMode("play");
    this.hud.toast("문지기에게 말을 걸어 보자.");
  }

  private menu(): void {
    this.setMode("menu");
    this.hud.showPanel("일시 정지", "저장하면 방과 도깨비불의 위치까지 그대로 남는다.", [
      { id: "resume", label: "계속하기" },
      { id: "save", label: "저장하기" },
      { id: "load", label: "불러오기", disabled: !this.slot.hasSave() },
      { id: "new", label: "처음부터" },
    ], id => {
      if (id === "resume") this.setMode("play");
      else if (id === "save") void this.save();
      else if (id === "load") void this.load();
      else this.newGame();
    });
  }

  private talk(): void {
    this.setMode("talk");
    this.sound.play("talk");
    const show = (view: DialogueView) => this.hud.showDialogue(view, id => {
      if (!id) { this.hud.hideDialogue(); this.setMode("play"); return; }
      this.sound.play("talk");
      show(this.keeper.choose(id));
    });
    show(this.keeper.start());
  }

  private win(): void {
    this.setMode("won");
    this.syncRoom();
    this.sound.play("light");
    // Let the flame show before the ending covers the room.
    window.setTimeout(() => { if (this.mode === "won") this.ending(); }, 1200);
  }

  private ending(): void {
    this.hud.showPanel("등불이 다시 타오른다", "빛이 성채 구석구석으로 번져 나간다. 끝까지 함께해 줘서 고맙다.", [{ id: "new", label: "처음부터" }], () => this.newGame());
  }

  private over(): void {
    this.setMode("over");
    this.hud.showPanel("기운이 다했다", "마지막 저장으로 돌아가거나 처음부터 다시 시작할 수 있다.", [
      { id: "load", label: "마지막 저장 불러오기", disabled: !this.slot.hasSave() },
      { id: "new", label: "처음부터" },
    ], id => { if (id === "load") void this.load(); else this.newGame(); });
  }

  private async save(): Promise<void> {
    this.setMode("busy");
    this.stage.runtime.stop();
    try {
      await this.slot.save();
      this.sound.play("save");
      this.hud.toast("저장했다.");
    } catch (error) {
      console.error(error);
      this.hud.toast("저장하지 못했다.");
    } finally {
      this.stage.runtime.start();
      this.menu();
    }
  }

  private async load(): Promise<void> {
    const back = this.mode;
    this.setMode("busy");
    this.stage.runtime.stop();
    try {
      const next = await this.slot.load();
      // The session disposed the old stage's Engine; the new stage holds the restored one.
      this.stage = next;
      next.show(true);
      this.setupRoom();
      this.entry = START[this.room];
      this.invulnerableUntil = 0;
      this.stage.runtime.start();
      this.setMode("play");
      this.hud.toast(`${ROOM_TITLES[this.room]}에서 이어 한다.`);
    } catch (error) {
      const reason = SaveSlot.failure(error);
      if (reason === "other") console.error(`${String(error)}; cause: ${String((error as { cause?: unknown }).cause)}`);
      this.stage.runtime.start();
      this.hud.toast(reason === "older" ? "이전 버전 게임의 저장이라 열 수 없다." : reason === "damaged" ? "저장이 손상되어 열 수 없다." : "저장을 열지 못했다.");
      if (back === "title") this.title(); else if (back === "over") this.over(); else this.menu();
    }
  }

  private key(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      if (this.mode === "play") this.menu();
      else if (this.mode === "menu") this.setMode("play");
      else if (this.mode === "talk") { this.hud.hideDialogue(); this.setMode("play"); }
      else return;
      event.preventDefault();
      return;
    }
    if (this.mode === "talk" && /^[1-9]$/.test(event.key)) {
      this.hud.dialogueChoice(Number(event.key) - 1)?.click();
      event.preventDefault();
    }
  }
}
