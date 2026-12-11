import { dataSceneVariableStoreForEngine } from "./dataSceneVariables.js";
import type { FerrumEngine } from "./engineTypes.js";
import { currentNativeFileApplyState } from "./nativeFileAuthoringResolvers.js";
import { resolveSceneAuthoringDocument, type SceneAuthoringDocumentSpec } from "./sceneAuthoringDocument.js";
import type { ApplyDataSceneAuthoringDocumentResult } from "./dataSceneRuntimeTarget.js";

/** Reconstruct the authored lookup tables without touching the installed native world. */
export function readDataSceneReconnectState(engine: FerrumEngine) {
  const { source, textureId } = currentNativeFileApplyState(engine);
  const variables = dataSceneVariableStoreForEngine(engine);
  if (!variables) throw new Error("Data Scene variable bindings are missing.");

  const document = structuredClone(source.document) as SceneAuthoringDocumentSpec;
  const savedTemplates = source.templates as NonNullable<SceneAuthoringDocumentSpec["componentTemplates"]>;
  const componentTemplates = Object.keys(savedTemplates).length ? structuredClone(savedTemplates) : undefined;
  const resolved = resolveSceneAuthoringDocument(document, { componentTemplates, validateBindings: true, validateComponents: true });
  const plan = resolved.bindingPlan!;
  const entityHandles = Object.fromEntries(source.handles.map(({ instanceId, handle }) => [instanceId, { ...handle }]));
  if (source.handles.length !== plan.instances.length || plan.instances.some(({ id }) => !Object.prototype.hasOwnProperty.call(entityHandles, id)))
    throw new Error("Data Scene handles do not match the authored instances.");

  // Nothing was spawned and no recipe commands were executed by this attachment.
  const result: ApplyDataSceneAuthoringDocumentResult = {
    document: resolved, variables, plan, entityHandles, spawnResults: [], behaviorApplyResult: { commands: [], results: [] },
  };
  return { document, textureId, componentTemplates, result };
}
