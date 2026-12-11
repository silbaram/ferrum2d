import { createEngine, createNativeGameFileSession, type NativeGameFileSession } from "@ferrum2d/ferrum-web/core";
import { createOwner, type EngineNumbers, type ExampleHost, type ExampleSession } from "../../example";
import { makeRoom } from "./platform";
import { words } from "./messages";
import scene from "./scene.json";

export default async function start(host: ExampleHost): Promise<ExampleSession> {
  const owner = createOwner(host.signal);
  let active: Awaited<ReturnType<typeof makeRoom>>;
  let pending: typeof active | undefined;
  let files: NativeGameFileSession | undefined;
  let operation: Promise<void> | undefined;
  let resetRequested = false;
  const report = (frame: EngineNumbers) => {
    const current = active?.runtime.dataScene;
    if (!current) return;
    host.report({ ...frame, extra: [
      { label: words.key, value: current.variables.get("hasKey") ? words.held : words.none },
      { label: words.door, value: current.variables.get("doorOpen") ? words.open : words.closed },
      { label: words.restored, value: files?.epoch() ?? 0 },
    ] });
  };
  try {
    active = await makeRoom(host, host.canvas, report);
    const initial = active;
    owner.own(initial.dispose);
    const engine = await createEngine(initial.callbacks["frame.onFrame"], undefined, initial.assets,
      initial.callbacks["frame.viewportProvider"]);
    owner.own(() => engine.destroy());
    await initial.connect(engine, true);
    const session = await createNativeGameFileSession(engine, {
      initialCleanup() { initial.dispose(); engine.destroy(); },
      async preparePlatform() {
        const canvas = document.createElement("canvas");
        canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;visibility:hidden";
        host.overlay.append(canvas);
        let next: typeof active;
        try { next = await makeRoom(host, canvas, report); }
        catch (error) { canvas.remove(); throw error; }
        pending = next;
        return {
          assetHost: next.assets, callbacks: next.callbacks,
          configure: target => next.connect(target),
          validate() {
            const restored = next.runtime.reconnectDataScene();
            if (restored.document().sceneComposition.initialFragment !== "key-room"
              || !restored.variables.has("hasKey") || !restored.variables.has("doorOpen")
              || !restored.result.entityHandles.key || !restored.result.entityHandles.gate)
              throw Error("Expected the key room");
          },
          assertCurrent() { host.signal.throwIfAborted(); },
          dispose() { next.dispose(); if (pending === next) pending = undefined; },
        };
      },
    });
    files = session;
    owner.own(() => { void Promise.resolve(operation).then(() => session.dispose()).catch(console.warn); });
    host.signal.throwIfAborted();
    const file = document.createElement("input");
    file.type = "file"; file.accept = ".f2d,application/octet-stream"; file.hidden = true;
    host.overlay.append(file); owner.own(() => file.remove());
    const log = (kind: typeof words.key, detail: typeof words.key) => host.event({ kind, detail });
    const play = (action: string) => {
      if (operation) return;
      const { variables, result } = active.runtime.dataScene!;
      if (action === "pick" && !variables.get("hasKey") && !variables.get("doorOpen")) {
        if (active.runtime.engine.despawnPhysicsEntity(result.entityHandles.key)) variables.set("hasKey", true);
      } else if (action === "unlock" && !variables.get("doorOpen")) {
        if (!variables.get("hasKey")) { log(words.door, words.needKey); return; }
        if (active.runtime.engine.despawnPhysicsEntity(result.entityHandles.gate)) {
          variables.set("doorOpen", true); variables.set("hasKey", false);
        }
      }
    };
    const game = host.controls.choice({ label: words.play, value: "", options: [
      { value: "pick", text: words.pick }, { value: "unlock", text: words.unlock },
    ], onChange: play });
    const reset = () => {
      if (operation) { resetRequested = true; return; }
      active.runtime.dataScene!.reapply();
      game.set(""); actions.set("");
      host.showScene(scene);
    };
    const run = (work: () => Promise<void>) => {
      if (operation) return;
      active.runtime.stop();
      operation = Promise.resolve().then(work).catch(error => {
        if (!host.signal.aborted) { console.warn(error); log(words.file, words.failed); }
      }).finally(() => {
        operation = undefined;
        if (host.signal.aborted) return;
        if (resetRequested) { resetRequested = false; reset(); }
        active.runtime.start();
      });
    };
    const actions = host.controls.choice({ label: words.file, value: "", options: [
      { value: "save", text: words.save }, { value: "open", text: words.load },
    ], onChange(action) {
      if (operation) return;
      if (action === "open") { file.click(); return; }
      run(async () => {
        const bytes = await session.capture();
        host.signal.throwIfAborted();
        const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/octet-stream" }));
        const link = document.createElement("a");
        link.href = url; link.download = "key-room.f2d"; link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        log(words.file, words.saved);
      });
    } });
    file.addEventListener("change", () => {
      const selected = file.files?.[0];
      file.value = "";
      if (!selected) return;
      run(async () => {
        const ready = await session.prepare(selected);
        await session.commit(ready);
        active = pending!; pending = undefined;
        if (host.signal.aborted) return;
        active.canvas.style.visibility = "visible";
        game.set("");
        host.showScene(active.runtime.dataScene!.document());
        log(words.file, words.loaded);
      });
    }, { signal: host.signal });
    host.showScene(scene);
    active.runtime.start();
    return { reset, destroy: owner.destroy };
  } catch (error) { owner.destroy(); throw error; }
}
