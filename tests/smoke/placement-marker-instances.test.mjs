import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { studioSourceModule } from "./placement-physics-summary-source.mjs";

const { resolveSceneAuthoringDocument, placementMarkerInstanceIds, placementRuntimeSceneDocument, resolvePlacementSceneDocument } = await studioSourceModule(`
  export { resolveSceneAuthoringDocument } from '@ferrum2d/ferrum-web/authoring';
  export { placementMarkerInstanceIds, placementRuntimeSceneDocument, resolvePlacementSceneDocument } from './apps/studio/src/placementMarkerInstances.ts';
`);
const options = { validateBindings: true, missingBehavior: "ignore" };
const rect = { collider: { type: "aabb", enabled: true, isTrigger: true, halfWidth: 8, halfHeight: 4 }, layer: "wall", visual: { kind: "primitive", shape: "rect", color: "#7ddc9d", width: 16, height: 8 } };
const scene = instances => ({
  format: "ferrum2d.consumer.scene-authoring", version: 1,
  sceneComposition: { initialFragment: "main", prefabs: { object: { props: {} } }, fragments: { main: { instances } } },
  behaviorRecipes: { entities: {} },
});

test("create-game templates open with their built-in runtime entities as markers", async () => {
  for (const template of ["breakout", "minimal", "platformer", "topdown"]) {
    const document = JSON.parse(await readFile(new URL(`../../packages/create-game/templates/${template}/public/scene-authoring.json`, import.meta.url), "utf8"));
    assert.throws(() => resolveSceneAuthoringDocument(document, { ...options, validateComponents: true }), /props\.components' detail='must be an object'/);
    const markers = [...placementMarkerInstanceIds(document)];
    const resolved = resolvePlacementSceneDocument(document, options);
    assert.deepEqual(resolved.bindingPlan.instances.map(instance => instance.id), markers, template);
    const runtime = placementRuntimeSceneDocument(document);
    assert.deepEqual(runtime.sceneComposition.fragments[document.sceneComposition.initialFragment].instances, [], template);
    assert.equal(resolvePlacementSceneDocument(runtime, options).bindingPlan.instances.length, 0);
  }
});

test("an empty Prefab object stays in the document and leaves only the runtime", () => {
  const document = scene([
    { id: "rect_1", prefab: "object", x: 1, y: 2, props: { components: rect } },
    { id: "object_1", prefab: "object", x: 3, y: 4 },
  ]);
  const before = structuredClone(document);
  assert.deepEqual([...placementMarkerInstanceIds(document)], ["object_1"]);
  assert.deepEqual(resolvePlacementSceneDocument(document, options).bindingPlan.instances.map(instance => instance.id), ["rect_1", "object_1"]);
  assert.deepEqual(placementRuntimeSceneDocument(document).sceneComposition.fragments.main.instances.map(instance => instance.id), ["rect_1"]);
  assert.deepEqual(document, before, "the edited document is not changed");
});

test("components that exist are still validated", () => {
  const broken = scene([
    { id: "rect_1", prefab: "object", props: { components: { ...rect, collider: undefined } } },
    { id: "object_1", prefab: "object" },
  ]);
  assert.throws(() => resolvePlacementSceneDocument(broken, options), /collider/);
});

test("documents without markers keep the same object and full validation", () => {
  const document = scene([{ id: "rect_1", prefab: "object", props: { components: rect } }]);
  assert.equal(placementMarkerInstanceIds(document).size, 0);
  assert.equal(placementRuntimeSceneDocument(document), document);
  assert.equal(resolvePlacementSceneDocument(document, options).bindingPlan.instances.length, 1);
});

test("physics, spatial and catalog documents still require components", () => {
  const document = { ...scene([{ id: "object_1", prefab: "object" }]), componentTemplates: { box: rect } };
  assert.equal(placementMarkerInstanceIds(document).size, 0);
  assert.throws(() => resolvePlacementSceneDocument(document, options), /props\.components' detail='must be an object'/);
  for (const key of ["physics", "spatial"]) assert.equal(placementMarkerInstanceIds({ ...scene([{ id: "object_1", prefab: "object" }]), [key]: {} }).size, 0);
});
