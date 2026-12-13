import { validatePlacementAssetPatch } from "./placementAssetPatch";
import { pixelNormalFrames } from "./placementPixelNormals";
import type { UiContent } from "./placementLocale";
import {
  formatUi,
  installPlacementLanguage,
  registerUiRoot,
  setUiAttribute,
  setUiText,
  translateUi,
  uiContent,
  uiMessage,
  uiText,
} from "./placementLocale";
import { bindUiControl } from "./placementLocaleControls";

import { createPlacementGrid } from "./placementGrid";
import {
  configureVillageActor,
  ensureVillageAssets,
  isVillageScene,
  villageAtlasFrames,
  villageModelUrl,
  villageTextures,
  villageTextureMetadata,
} from "./placementVillage";
import { PlacementGridRenderer } from "./placementGridRenderer";
import { placementDocumentTextures } from "./placementDocumentTextures";
import { placementFlatTextureOptions, placementFlatTextureRoles } from "./placementFlatLighting";
import { createPlacementScenePresentation } from "./placementScenePresentation";
import { ensureGardenAssets, isGardenScene, gardenTextures, gardenAtlasFrames, gardenTextureMetadata, configureGardenActor, createGardenPreview } from "./placementGarden";
import {
  createDesktopTileProjectHost,
  createPlacementTileAssets,
  readPlacementTileProject,
} from "./placementTileProject";
import { tileProviderAsset } from "./placementTileAssets";
import { createPlacementTileTool } from "./placementTileTool";
import type { tileEvidence } from "./placementTileAssets";
import { createPlacementViewportToolbar } from "./placementViewportToolbar";
import { createPlacementDocumentTabs, type PlacementWorkspaceNotice } from "./placementDocumentTabs";
import { assertPlacementWorkspaceFileSize, assertPlacementWorkspaceCanOpen } from "./placementWorkspaceDocumentLimits";
import { assertPlacementAssetCleanupAllowed } from "./placementAssetCleanupGuard";
import { PLACEMENT_SAMPLE_TEXTURES, placeablePlacementSpriteAssets } from "./placementSampleSprites";
import { showPlacementThumbnail } from "./placementFrameThumbnail";
import { placementShapeIcon, type PlacementShapeIconName } from "./placementShapeIcons";
import { createPlacementShapeDiagram, type PlacementShapeDiagramSpec } from "./placementShapeDiagram";
import { BLANK_SCENE_SOURCE, defaultPlacementSceneUrl, exampleById, placementBlankSceneDocument, resolvePlacementStartupScene, studioBuild } from "./placementStartupScene";
import { installPlacementWorkspaceLayout } from "./placementWorkspaceLayout";
import { createPlacementInspectorContext } from "./placementInspectorContext";
import { createPlacementInspectorProperties, inspectorPropertyKey, type InspectorPropertyControl } from "./placementInspectorProperties";
import { placementComponentOverridePaths } from "./placementComponentOverrideFields";
import { createPlacementInspectorOriginals, type InspectorResetPlan } from "./placementInspectorOriginals";
import { readPlacementAuthoredComponents, readPlacementAuthoredDefinitionComponents, preservePlacementComponentMetadata } from "./placementComponentEdits";
import { installPlacementWorkspaceChrome } from "./placementWorkspaceChrome";
import { createPlacementCommandPalette, type PlacementCommand } from "./placementCommandPalette";
import { installPlacementMenuBar } from "./placementMenuBar";
import { decorateViewportAction } from "./placementViewportChrome";
import { placementWorkspaceCommands } from "./placementWorkspaceCommands";
import { createPlacementUpdates } from "./placementUpdates";
import { createPlacementLighting } from "./placementLighting";
import { createPlacementPanelTabs } from "./placementPanelTabs";
import { createPlacementBottomDock } from "./placementBottomDock";
import { createPlacementAssetLoading } from "./placementAssetLoading";
import { placementDisplayPath } from "./placementHostPath";
import { placementRuntimeSceneDocument, resolvePlacementSceneDocument } from "./placementMarkerInstances";
import { createPlacementPixelTool, PIXEL_TAB } from "./placementPixelTool";
import { createPixelAssets } from "./placementPixelAssets";
import { createDesktopPixelProjectHost, readPixelProject } from "./placementPixelProject";
import { createPlacementPerformance } from "./placementPerformance";
import { createPlacementSceneNavigator } from "./placementSceneNavigator";
import { createPlacementSceneExplorer } from "./placementSceneExplorer";
import { canUsePlacementAsset } from "./placementAssetScope";
import { folderSceneCatalog, hostedSceneCatalog, safeSceneRelativePath, fetchSceneJson, readSceneScanDiagnostics, scenesUsingSharedPrefab, type PlacementSceneCatalog, type PlacementSceneEntry } from "./placementSceneCatalog";
import { createPlacementLayers, type PlacementLayerAction } from "./placementLayers";
import { placementRenderLayer, placementSoloPolicy, type PlacementLayerViewState } from "./placementLayerState";
import { installPlacementDocumentSession } from "./placementDocumentSession";
import {
  installPlacementViewportNavigation,
  type PlacementEditCamera,
} from "./placementViewportNavigation";
import {
  hasLockedSelection,
  installPlacementSelectionTools,
  movePlacementSelectionTo,
  togglePlacementSelection,
} from "./placementSelection";
import {
  installPlacementTransformGizmo,
  transformPlacementSelection,
} from "./placementTransformGizmo";
import { installPlacementSpatialWorkspace, placementRuntimeAppliesDraft } from "./placementSpatialWorkspace";
import { installPlacementDiagnostics } from "./placementDiagnostics";
import { createPlacementPreviewSession } from "./placementPreviewSession";
import { createPlacementNormalTool } from "./placementNormalTool";
import {
  createPlacementAsepriteTool,
  type PlacementAsepriteImportEvidence,
} from "./placementAsepriteTool";
import {
  createPlacementAsepriteAssets,
  asepriteProviderAsset,
} from "./placementAsepriteAssets";
import {
  createDesktopAsepriteProjectHost,
  readPlacementAsepriteProject,
} from "./placementAsepriteProject";
import { placementNormalHash, type PlacementNormalAssetHost } from "./placementNormalAssets";
import {
  createDesktopNormalProjectHost,
  createPlacementNormalProjectAssets,
} from "./placementNormalProject";
import {
  createPlacementAssetBrowser,
  type PlacementBrowserAsset,
} from "./placementAssetBrowser";
import { createPlacementAssetUsagePanel } from "./placementAssetUsagePanel";
import { createPlacementAssetCleanupPanel } from "./placementAssetCleanupPanel";
import {
  createPlacementAssetChanges,
  type PlacementAssetRevision,
} from "./placementAssetChanges";
import {
  createFerrumRuntime,
  loadSpatialGlb,
  type SpatialModelAsset,
  type FerrumRuntime,
  type FerrumRuntimeFrame,
} from "@ferrum2d/ferrum-web/core";
import { diagnosticReport } from "@ferrum2d/ferrum-web/quality";
import {
  appendStudioKitCheckboxControl,
  appendStudioKitKeyValueRow as appendRawRow,
  appendStudioKitNumberControl,
  appendStudioKitSelectControl,
  appendStudioKitTextControl,
  appendStudioKitTextareaControl,
  createStudioKitAppChrome,
  createStudioKitDisclosureSection,
  formatStudioKitNumber as formatNumber,
  formatStudioKitBehaviorProfiles,
  readStudioKitNumberInput as numberInputValue,
  setStudioKitNumberInputValue as setNumberInputValue,
} from "@ferrum2d/studio-kit";
import {
  DATA_SCENE_MAX_CONVEX_POLYGON_VERTICES,
  DATA_SCENE_PRIMITIVE_TEXTURES,
  applySceneBehaviorRecipes,
  applyDataSceneAuthoringDocument,
  createDataSceneRuntimeTarget,
  createScenePlacementAgentHandoff,
  createScenePlacementAssetProvider,
  createScenePlacementAssetProviderFromProjectAssets,
  createSceneInstanceHandleRegistry,
  createScenePlacementViewer,
  dataSceneObjectVisualBounds,
  previewScenePlacementBindingMigration,
  resolveDataSceneInstanceComponents,
  resolveSceneAuthoringDocument,
  saveScenePlacementPatch,
  mergeScenePlacementPatch,
  mergeScenePrefabLibraries,
  splitScenePrefabLibraries,
  loadSceneAuthoringDocument as loadSceneAuthoringDocumentWithLibraries,
  resolveScenePrefabLibraryUrl,
  validateScenePrefabLibraryPath,
  SCENE_PLACEMENT_PATCH_FORMAT,
  SCENE_PLACEMENT_PATCH_PREFAB_VERSION,
  type ScenePrefabLibrarySpec,
  scenePlacementVisualGeometry,
  snapSceneWorldPoint,
  worldToSceneScreen,
  type DataSceneCollisionLayerName,
  type DataScenePrimitiveVisualShape,
  type ResolvedDataSceneColliderComponent,
  type ResolvedDataSceneObjectVisual,
  type ResolvedDataSceneSpriteFrame,
  type ResolvedSceneAuthoringDocument,
  type SceneAuthoringDocumentSpec,
  type ScenePlacementBehaviorBindingPatch,
  type ScenePlacementBehaviorBindingTarget,
  type ScenePlacementBindingMigrationPreview,
  type ScenePlacementAgentHandoff,
  type SceneSpriteNormalBindingEvidence,
  type ScenePlacementAgentHandoffAssetFile,
  type ScenePlacementAgentHandoffAssetFolder,
  type ScenePlacementAgentHandoffAssetFolderDiagnostic,
  type ScenePlacementAssetDiagnostic,
  type ScenePlacementPatch,
  type ScenePlacementPatchSaveResult,
  type ScenePlacementSaveAdapter,
  type ScenePlacementAssetProvider,
  type ScenePlacementPoint,
  type ScenePlacementProjectTextureMetadata,
  type ScenePlacementSpriteFrameAsset,
  type DataSceneVariableStore,
  type ScenePlacementTransform,
  type ScenePlacementViewer,
  type ScenePlacementViewerInstance,
  type ScenePlacementViewerState,
} from "@ferrum2d/ferrum-web/authoring";

import {
  createRuntimeDemoShell,
  renderRuntimeDemoError,
} from "../../../examples/shared/runtimeDemoShell";
import "./runtimeDemoShell.css";
import "./styles.css";

// Minimal documents exist only in isolated regression builds, never in public assets.
const SCENE_DOCUMENT_URL = defaultPlacementSceneUrl();
let documentSession:
  | ReturnType<typeof installPlacementDocumentSession>
  | undefined;
let placementWorkspaceEvidence: ScenePlacementAgentHandoff["authoringEvidence"];
let openWorkspaceDocument: ((path?: string) => Promise<void>) | undefined;
const SCENE_DOCUMENT_SAVE_ENDPOINT = "/__ferrum-placement-save";
const DESKTOP_INSPECT_ASSET_FOLDER_COMMAND = "inspect_placement_asset_folder";
const DESKTOP_LOAD_PROJECT_FOLDER_COMMAND = "load_placement_project_folder";
const DESKTOP_LOAD_SCENE_DOCUMENT_COMMAND = "load_placement_scene_document";
const DESKTOP_READ_PREFAB_LIBRARY_COMMAND = "read_placement_prefab_library";
/** Offered when a scene has no shared prefab file yet. */
const PLACEMENT_DEFAULT_PREFAB_LIBRARY = "prefabs/shared.prefab-library.json";
const PLACEMENT_POSITION_MARKER_PICK_RADIUS = 10;
const DESKTOP_SAVE_AGENT_HANDOFF_COMMAND = "save_placement_agent_handoff";
const DESKTOP_SAVE_SCENE_DOCUMENT_COMMAND = "save_placement_scene_document";
const DESKTOP_PROJECT_QUERY_PARAMS = ["projectPath"] as const;
const DESKTOP_SCENE_DOCUMENT_QUERY_PARAMS = [
  "sceneDocumentPath",
  "documentPath",
] as const;
const DESKTOP_HANDOFF_SYNC_DEBOUNCE_MS = 500;
const DESKTOP_ASSET_METADATA_BATCH_SIZE = 4;
const DEFAULT_SNAP_GRID_SIZE = 16;
const PLACEMENT_ASSET_DRAG_TYPE = "application/x-ferrum-placement-asset";
let placementAssetDrag:
  | { token: string; source: HTMLElement; options: PlacementDraftOptions }
  | undefined;
const KEYBOARD_NUDGE_STEP = 1;
const KEYBOARD_FAST_MULTIPLIER = 10;
const PLACEMENT_RESIZE_MIN_SIZE = 4;
const MASS_AUTHORING_INSTANCE_COUNT = 1024;
const MASS_AUTHORING_COLUMNS = 32;
const MASS_AUTHORING_START_X = 500;
const MASS_AUTHORING_START_Y = 304;
const MASS_AUTHORING_STEP_X = 19;
const MASS_AUTHORING_STEP_Y = 11;
const DEFAULT_PRIMITIVE_COLOR = "#7ddc9d";
/** The runtime draws a visual without a color or tint white; the inspector shows it so. */
const UNCOLORED_VISUAL_COLOR = "#ffffff";
const PLACEMENT_PRIMITIVE_ADD_SHAPES = { "add-rect": "rect", "add-circle": "circle", "add-point": "point" } as const;
const PLACEMENT_COLLISION_LAYERS = [
  "player",
  "enemy",
  "bullet",
  "wall",
  "pickup",
] as const satisfies readonly DataSceneCollisionLayerName[];
const PLACEMENT_TEXTURE_METADATA = {
  crate: { label: "Crate", width: 40, height: 40 },
  turret: { label: "Turret", width: 34, height: 42 },
  agent: { label: "Agent", width: 28, height: 28 },
  floor: { label: "Floor", width: 96, height: 64 },
} as const;
const PLACEMENT_ATLAS = {
  frames: {
    full: {
      texture: "crate",
      uv: { u0: 0, v0: 0, u1: 1, v1: 1 },
      size: { width: 40, height: 40 },
    },
    base: {
      texture: "turret",
      uv: { u0: 0, v0: 0, u1: 0.5, v1: 1 },
      size: { width: 34, height: 42 },
    },
    barrel: {
      texture: "turret",
      uv: { u0: 0.5, v0: 0, u1: 1, v1: 1 },
      size: { width: 34, height: 42 },
    },
  },
} as const;
// The runtime multiplies these by the primitive's color, so they are white; the circle is a disc.
const WHITE_PIXEL_TEXTURE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mP4DwQACfsD/Wj6HMwAAAAASUVORK5CYII=";
const VIEWER_TEXTURES = {
  ...PLACEMENT_SAMPLE_TEXTURES,
  [DATA_SCENE_PRIMITIVE_TEXTURES.rect]: WHITE_PIXEL_TEXTURE,
  [DATA_SCENE_PRIMITIVE_TEXTURES.circle]:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQAAAAEACAYAAABccqhmAAAJB0lEQVR42u3da5XiShQG0JaABCQgIRKQgIRIwAESIiESIgEJSEACd1g33Mv0omkgr6o6e69VP3umu+B89Ugl+bpcLl9a9q3qW/2n7fvW/mndXTtfXnf+9rPt3b9b3/1/+j7zphPyaZs/bfutuFNxHxLb/nf1mQkAbcCIfh1pmz/teMnXsf8bajMGAaA9bqt+1DwkNqpPOVs49H/zyucvAKKO8IfMR/cxZwkHMwQBUPoov+vXyWc1/3Tzse37yuxAAGTd1v3at1PXg5YLdd+XvlMCIKuRnnGZGQiApNf0jRqdTWPPQACkMNpfp6cn9biYU/8ZmBUIgFkP5Bjt05wVOIAkACad5tvQy2Pj0PJAAIzWdqb52S4Pdr6/AkDhCwJBIAAUviAQBALAGt8egT0CAXD5+8Sewo8ZBGsBEPs6/kEdhHe4BD5HEHmd76Ycbs5R9wdM9yHwsiBS8e99v3nRXgCUdXTXgzd41/ES4GixUR8CzwZKXusb9RlzNrAWAHb4iavIKwWlXddvfE+ZWHMp6NyAjT4IvEFYQvFvTflZaEmwFQB2+YltLwCWWe978i6paHPdF8i1+K33SXFfYCUApt/ss94n5X2BjQCY7oEdip8cQqASAOMf7oGc7ASA4kcICADFjxAQAO82j+uiFAcB8F5rfGcoTCMAjPyYCQgAa37sCQgAxY8QEACKHyEQOQAq3wWCqqIHgLP9RLb4vQNL39Wn+BECC95F6JZeWN5itxIvFQAe5gF/a6MEgMd4wWP70gNg6zOGp7alBoAdf/jdrFcGbPpBembbFHR3H6SpKSUAHPOFz+xyD4C1dT8M2g9Y5xwA1v0wfD8gywBwvR/Gsc8tADY+MxjVJqcAMPWHDJYCpv4QeCkwxa4/MJ11ygHQ+XxgUl2qAeDAD8xjl1oAeLoPzGe0pwh5mQfk6ZBKANj4g2WsUwiAzucAi+iWDgDP9IdlVUsGgNEfMp4FuOwH+dstEQAn/Q5JOM0dAEZ/KGAWYPSHwLMAoz8EngUY/SHwLMB1fyhLNWUAdPoXktZNFQCe8wd52EwRAI1+hSw0YwfASp9CVlZjBkCtPyEr9ZgBcNKfkJXTWAHg0h/kqRojABr9CFlqhgaAzT/I22pIADj3D3nbDQmAVv9B1tpPA8DTfqEM608CwLV/KEP9SQB0+g2K0L0bAHb/oSyrdwLA7j+UZfdOANj9h7K07wSAN/1CWc6vBoCz/1Cm6pUA8KpvKNPhlQA46ico0vG3AHD5D8q2ehYAW/0DRds+CwDrfwi0D+D4L8TSPQsAoHwPA8D1f4ihehQAbv+FGOpHAdDoFwiheRQADgBBDMdHAQDE8VcAePMvxLK5DwAnACGW7X0A7PUHhLK/DwBPAIJY2vsA6PQHhNLdBwAQjwCA6AHgHgCIqRIAEDwA3AQEMdXOAEBcewEAwQPAISCIqXUICOLqBAAIACBqAHgTMMR0dgwYAhMAIAAAAQAIAEAAAAIAEACAAAAEAFBIADgKDDGd3QwEcbkbEAQAEDYAPBIMYmo9FBTi8lRgiB4AXgwCMdVeDQZxeTcgRA8Ax4Ehpi8BAALAYSAIprsPAIeBIJb2PgCcBYBY9vcBsNUfEMr2PgA2+gNC2dwHgCsBEMvX9wA46hMI4fgoABr9AiE0jwLATUEQQ/0oANwTADFUjwLARiDE8PVTAHT6BorWPQuAg/6Boh2eBYATgVC27bMAWOkfKNrqWQA4EATlOn6v90cBYB8AAqz/fwoA5wGgTNUrAeCNwVCe86Na/ykAPCEIytK+EwA7/QVF2b0TAC4HQllW7wSAY8FQju6nOn8WAG4PhjLUnwTAWr9BEdafBICrAZC/9lmN/xYArgZA3nZDAsDVAMjbakgAeFgo5Kv5rb5fCQD3BkCeqjEC4NpO+hKycnqltl8NAGcCIC/1mAFgMxDyshozAGwGQj6aV+v6nQDwBmHIw2aKAHCDEKSve6em3w0AlwQhbdWUAeCSIKTr9G49fxIA7g+ANO3mCACzAChg9B8SAGYBkPnoPyQAzAIg89F/aACYBUDGo//QAHAuAJbXDanhoQHgXAAsq1oyAMwCINPRf6wA8PRgWMY6hQDwSnGY32GM2h0rAK73HnujMMzjfHnxfv+5AsBlQZjPbqy6HTMAbAjC9Loxa3bsALAhCNNapxwA17b3GcEk9mPX6xQBcG1HnxWM6jhFrU4VAJ4fCOPa5BQAlgKQ8NR/jgCwFIBEp/5zBcB1x9IBIfjM+TLyrv/cAeCAEHxuN3V9zhEA3ioE72vmqM25AmBlPwDeWvevSgqA26VB+wHw+7p/M1ddzhkA17b1+cJT2zlrcu4AcD4Afrafux6XCIBra33W8Jd2iVpcKgBsCsL/Ztv0SyUAPEUI/nVeqviXDgBXBlD8M+74pxgA3i1AZNXS9ZdCADguTES7FGovlQAQAij+4AEgBFD8wQPAS0Yo2SG1eksxANw9SImaFGst1QAwE8DIHzwA7AlgzR88AIQAij94AAgBFH/wALidGHRsmNSdLwmc8CsxANw7QA7Fv8mppnILALcSk6rFbumNFgC3EPBQEVLR5lj8OQeAx4uRin3ONZR7ANweNGpfgCXW+9vc66eEALhtDtoXYM71/qaE2iklAG77Ao3vJhNrcl3vlx4A94eGLAmYYsq/K61eSgyA21uJLQkYc8q/LrFWSg0AVwkYy77kGik9AGwQEn6jL3oAmA1g1BcA/+0NdL7f/KArda0vAFwpINgOvwD4/dyAx45xuBR0XV8AWBZgui8APmiVIAhT+JXvuwB4tj9wUifFOUVd5wsAQaDwfZ8FgCBQ+JoAsEdgja8JgEFHixt1lpzmEuDorgBI6xxBbXmw+DS/vgS+ji8A0lkemBXMO9qb5guAJGcF140nTyweX9v3rdFeAGRzwrC2cTh4Q6++OLEnAAqaGbgJ6WdnI70AiLJncL0JxYNK/u2DgzW9AIg8O9j2RRBhudD1f+vWKC8AtJ9nCHW/233MfHRv+r/FCC8AtAFt04+a+36d3CU2qrf977a9OJAjALTZZwy3WcP+W0jc2jubj+dvP9ve/bv13f+n7zNv/wBmmoIY8WZBtAAAAABJRU5ErkJggg==",
  [DATA_SCENE_PRIMITIVE_TEXTURES.point]: WHITE_PIXEL_TEXTURE,
} as const;
const PLACEMENT_ASSET_PROVIDER =
  createScenePlacementAssetProviderFromProjectAssets({
    textures: PLACEMENT_SAMPLE_TEXTURES,
    atlas: PLACEMENT_ATLAS,
    textureMetadata: PLACEMENT_TEXTURE_METADATA,
    frameLabel: ({ frameName }) =>
      ({
        full: "Full",
        base: "Base",
        barrel: "Barrel",
      })[frameName],
    path: "placementViewer.spriteAssets",
  });

type SceneCompositionFragmentInstanceSpec = Parameters<
  ScenePlacementViewer["addInstance"]
>[1];

interface PlacementViewerWindow extends Window {
  ferrumPlacementNormalAssetHost?: PlacementNormalAssetHost;
  __TAURI__?: PlacementViewerDesktopBridge;
  __ferrumPlacementViewer?: ScenePlacementViewer;
  ferrumPlacementViewerState?: ScenePlacementViewerState;
  ferrumPlacementViewerDesktop?: PlacementViewerDesktopState;
  ferrumPlacementViewerRuntimeAssets?: PlacementViewerRuntimeAssetSnapshot;
  ferrumPlacementViewerRuntimeFrame?: {
    entityCount: number;
    renderCommandCount: number;
    drawCalls: number;
    rustUpdateTimeMs: number;
    spatial?: {
      terrainVertices: number;
      billboardVertices: number;
      modelDraws: number;
      debugVertices: number;
    };
  };
  ferrumPlacementViewerAgentHandoff?: PlacementViewerAgentHandoff;
  ferrumPlacementViewerSelect?: (
    instanceId?: string,
  ) => ScenePlacementViewerState;
  ferrumPlacementViewerUpdateTransform?: (
    instanceId: string,
    transform: Partial<ScenePlacementTransform>,
  ) => ScenePlacementViewerState;
  ferrumPlacementViewerUpdateComponents?: (
    instanceId: string,
    components: Parameters<ScenePlacementViewer["updateInstanceComponents"]>[1],
  ) => ScenePlacementViewerState;
  ferrumPlacementViewerUpdateBehaviorBinding?: (
    target: ScenePlacementBehaviorBindingTarget,
    behaviorRecipes: ScenePlacementBehaviorBindingPatch,
  ) => ScenePlacementViewerState;
  ferrumPlacementViewerRenameInstance?: (
    instanceId: string,
    nextInstanceId: string,
  ) => ScenePlacementViewerState;
  ferrumPlacementViewerAddInstance?: (
    fragment: string,
    instance: SceneCompositionFragmentInstanceSpec,
  ) => ScenePlacementViewerState;
  ferrumPlacementViewerAddObjectDefinition?: (
    definitionId: string,
    definition: Parameters<ScenePlacementViewer["addObjectDefinition"]>[1],
  ) => ScenePlacementViewerState;
  ferrumPlacementViewerRemoveInstance?: (
    instanceId: string,
  ) => ScenePlacementViewerState;
  ferrumPlacementViewerClearDraft?: () => ScenePlacementViewerState;
  ferrumPlacementViewerExportPatch?: () => ScenePlacementPatch | undefined;
  ferrumPlacementViewerMigrationPreview?: ScenePlacementBindingMigrationPreview;
  ferrumPlacementViewerSaveDraft?: () => Promise<
    ScenePlacementPatchSaveResult | undefined
  >;
  ferrumPlacementViewerOpenSceneDocument?: (sceneDocumentPath?: string) => void;
  ferrumPlacementViewerBrowseSceneDocument?: () => Promise<string | undefined>;
  ferrumPlacementViewerBrowseProjectFolder?: () => Promise<string | undefined>;
  ferrumPlacementViewerOpenAssetFolder?: (
    assetFolderPath: string,
  ) => Promise<string | undefined>;
  ferrumPlacementViewerBrowseAssetFolder?: () => Promise<string | undefined>;
  ferrumPlacementViewerSaveHandoff?: () => Promise<string | undefined>;
  ferrumPlacementViewerRefreshHandoff?: () => void;
  /** Looks for scene files changed outside Studio, as the window does when it regains focus. */
  ferrumPlacementViewerCheckDisk?: () => Promise<void>;
  ferrumPlacementViewerSaveEnabled?: boolean;
  ferrumPlacementViewerSavedDocument?: SceneAuthoringDocumentSpec;
  ferrumPlacementViewerLastSave?: ScenePlacementPatchSaveResult;
  ferrumPlacementViewerLastSaveError?: string;
  ferrumPlacementViewerNudgeSelected?: (
    delta: Partial<ScenePlacementPoint>,
  ) => ScenePlacementViewerState | undefined;
  ferrumPlacementViewerSetSnap?: (
    options: Partial<PlacementSnapOptions>,
  ) => PlacementInteractionSnapshot;
  ferrumPlacementViewerInteraction?: PlacementInteractionSnapshot;
}

interface PlacementViewerRuntimeAssetSnapshot {
  textures: Record<string, string>;
  textureIds: Record<string, number>;
}

interface PlacementViewerDesktopBridge {
  core?: {
    invoke<T>(command: string, args?: Record<string, unknown>): Promise<T>;
  };
  dialog?: {
    open(options: PlacementDesktopOpenDialogOptions): Promise<unknown>;
  };
}

interface PlacementViewerDesktopState {
  enabled: boolean;
  requestedProjectPath?: string;
  requestedSceneDocumentPath?: string;
  projectPath?: string;
  sceneDocumentPath?: string;
  handoffPath?: string;
  assetFolderPath?: string;
  assetFolderExists?: boolean;
  assetFolderImageCount?: number;
  assetFolderTextureAtlasInputPath?: string;
  assetFolderImages?: readonly ScenePlacementAgentHandoffAssetFile[];
  assetFolderModels?: readonly ScenePlacementAgentHandoffAssetFile[];
  assetFolderDiagnostics?: readonly ScenePlacementAgentHandoffAssetFolderDiagnostic[];
  assetFolderRuntimeStatus?: "loading" | "ready" | "error";
  assetFolderRuntimeTextureCount?: number;
  lastAssetFolderError?: string;
  lastAssetFolderRuntimeError?: string;
  handoffSyncStatus?: "idle" | "pending" | "saved" | "error";
  lastSavePath?: string;
  lastHandoffPath?: string;
  lastHandoffError?: string;
}

interface PlacementDesktopSceneDocumentResponse {
  path: string;
  document: SceneAuthoringDocumentSpec;
  /** The prefab library files the scene lists, keyed by the path it lists them under. */
  prefabLibraries?: Readonly<Record<string, unknown>>;
}

interface PlacementDesktopProjectDocumentResponse {
  projectPath: string;
  sceneDocumentPath: string;
  handoffPath: string;
  assetFolder: PlacementDesktopAssetFolderResponse;
  document: SceneAuthoringDocumentSpec;
  prefabLibraries?: Readonly<Record<string, unknown>>;
}

interface PlacementDesktopAssetFolderResponse {
  assetFolderPath: string;
  exists: boolean;
  imageCount: number;
  textureAtlasInputPath?: string;
  images: readonly ScenePlacementAgentHandoffAssetFile[];
  models?: readonly ScenePlacementAgentHandoffAssetFile[];
  diagnostics: readonly ScenePlacementAgentHandoffAssetFolderDiagnostic[];
}

interface PlacementDesktopHandoffResponse {
  path: string;
  handoff: PlacementViewerAgentHandoff;
}

interface PlacementDesktopOpenDialogOptions {
  multiple: boolean;
  directory: boolean;
  title?: string;
  filters?: readonly {
    name: string;
    extensions: readonly string[];
  }[];
}

interface PlacementInstanceBounds {
  width: number;
  height: number;
}

interface PlacementSnapOptions {
  enabled: boolean;
  gridSize: number;
}

interface PlacementInteractionSnapshot extends PlacementSnapOptions {
  dragging: boolean;
  pendingAdd?: PlacementAddAction;
  pendingAddPreview?: PlacementPendingAddPreview;
}

interface PlacementInteractionState extends PlacementSnapOptions {
  dragging: boolean;
  pendingAdd?: PlacementAddAction;
  pendingAddPreview?: PlacementPendingAddPreview;
  /** The prefab Properties edits instead of an object. See placementPrefabEditDefinition. */
  prefabEdit?: string;
  /** With prefabEdit: the variant of that prefab Properties edits; absent for the prefab itself. */
  prefabVariantEdit?: string;
}

interface PlacementPendingAddPreview extends PlacementInstanceBounds {
  rotationRadians?: number;
  action: PlacementAddAction;
  label: string;
  assetId?: string;
  frameId?: string;
  thumbnailUrl?: string;
  uv?: { u0: number; v0: number; u1: number; v1: number };
}

/**
 * The prefab Properties is editing on its own. No object is selected then, so this is how the
 * handoff says what the user is looking at.
 */
interface PlacementEditingObjectDefinition {
  id: string;
  /** Where the prefab is written, as in authoringEvidence.selectedSourcePaths. */
  sourcePath: string;
  hasComponents: boolean;
  componentTemplate?: string;
  instanceCount: number;
  ownComponentsCount: number;
  overriddenComponentsCount: number;
  /** The variant of the prefab being edited, when Properties edits a variant rather than the prefab. */
  variant?: {
    id: string;
    sourcePath: string;
    extends?: string;
    instanceCount: number;
    ownsComponents: boolean;
    overriddenComponentPaths?: readonly string[];
  };
}

type PlacementViewerAgentHandoff = ScenePlacementAgentHandoff & {
  asepriteImports?: readonly PlacementAsepriteImportEvidence[];
  tileImports?: readonly ReturnType<typeof tileEvidence>[];
  editingObjectDefinition?: PlacementEditingObjectDefinition;
};

interface PlacementInspector {
  element: HTMLElement;
  assetMount: HTMLElement;
  layerView(): PlacementLayerViewState;
  review(): void;
  properties(): void;
  hasPendingEdits(): boolean;
  setState(
    state: ScenePlacementViewerState,
    migrationPreview?: ScenePlacementBindingMigrationPreview,
    context?: { mode?: string; target?: { kind: string; id: string } },
  ): void;
}

interface PlacementAppChrome {
  setState(
    state: ScenePlacementViewerState,
    migrationPreview?: ScenePlacementBindingMigrationPreview,
  ): void;
  setSaveResult(result: ScenePlacementPatchSaveResult): void;
  setSaveError(error: unknown): void;
}

interface PlacementHandoffControls {
  element: HTMLElement;
  setState(
    state: ScenePlacementViewerState,
    migrationPreview?: ScenePlacementBindingMigrationPreview,
  ): void;
}

interface PlacementOverlay {
  element: HTMLElement;
  /** The selection box; transform handles ride on it. */
  selection: HTMLElement;
  selectionBounds(): DOMRect | undefined;
  setState(
    state: ScenePlacementViewerState,
    interaction: PlacementInteractionState,
  ): void;
}

interface PlacementSaveControls {
  saveDraft(): Promise<void>;
}

interface PlacementInspectorOptions {
  signal?: AbortSignal;
  saveEnabled: boolean;
  assetProvider: PlacementAssetProviderGetter;
  sourceDocument: string;
  layerView?: PlacementLayerViewState;
  baselineDocument: SceneAuthoringDocumentSpec;
  document(): SceneAuthoringDocumentSpec;
  restoreProperty(control: InspectorPropertyControl, prepare: () => InspectorResetPlan): void;
  interaction(): Pick<PlacementInteractionState, "prefabEdit" | "prefabVariantEdit">;
}

type PlacementObjectDefinition = ScenePlacementViewerState["objectDefinitions"][number];
type PlacementObjectDefinitionVariant = PlacementObjectDefinition["variantDetails"][number];
/** What Properties edits while a prefab is edited: the prefab, or one of its variants as it resolves. */
type PlacementPrefabEditTarget = PlacementObjectDefinition & { editVariant?: PlacementObjectDefinitionVariant };
/** An error whose message is a Studio UI string, so it is shown in the user's language. */
/** An error the user can act on: its content is shown in the user's language. */
class PlacementUiError extends Error {
  constructor(readonly content: UiContent) {
    super(formatUi(content, "en"));
  }
}
/** What the prefab controls need from the open document to work with shared prefab files. */
interface PlacementPrefabLibraryHooks {
  /** The shared file a prefab is saved in; a move made in this draft has not reached the disk yet. */
  sharedFile(prefabId: string): string | undefined;
  /** Other scenes of the project that place this prefab from its shared file. */
  otherScenesUsing(prefabId: string): Promise<string[]>;
  /** Linking and unlinking a shared file save the scene right away. */
  link(path: string): Promise<void>;
  unlink(path: string): Promise<void>;
}
/** What the Visual and Collider controls read: a selected object or the prefab being edited. */
type PlacementComponentTarget = Pick<ScenePlacementViewerInstance, "visual" | "collider" | "componentLayer" | "body">;
type PlacementAssetProviderGetter = () => ScenePlacementAssetProvider;
type PlacementComponentSource = (id: string) => ReturnType<typeof readPlacementAuthoredComponents>;
type PlacementVariantComponentSource = (id: string, variantId: string) => ReturnType<typeof readPlacementAuthoredComponents>;

type PlacementAddAction =
  | "add-rect"
  | "add-circle"
  | "add-point"
  | "add-sprite"
  | "add-prefab";

type PlacementComponentVisualKind = "primitive" | "sprite";
type PlacementComponentColliderType =
  | "none"
  | "aabb"
  | "circle"
  | "capsule"
  | "orientedBox"
  | "convexPolygon";
type PlacementJsonValue =
  | string
  | number
  | boolean
  | null
  | readonly PlacementJsonValue[]
  | { readonly [key: string]: PlacementJsonValue };
type PlacementJsonObject = { readonly [key: string]: PlacementJsonValue };

const STUDIO_TITLE = "Ferrum2D Studio";

async function bootstrap(): Promise<void> {
  const shell = createRuntimeDemoShell({
    title: STUDIO_TITLE,
    frameProperty: "ferrumPlacementViewerFrame",
    gameStateLabel: placementGameStateLabel,
    controls: false,
  });
  const toolbar = shell.stage
    .closest(".demo-shell")
    ?.querySelector<HTMLElement>(".demo-toolbar");
  if (toolbar) {
    const disposeLanguage = installPlacementLanguage(toolbar);
    window.addEventListener("pagehide", (event) => {
      if (!event.persisted) disposeLanguage();
    });
  }
  for (const label of shell.stage
    .closest(".demo-shell")
    ?.querySelectorAll(".demo-metric dt") ?? []) {
    setUiText(label, label.textContent ?? "");
  }
  const metrics = shell.stage
    .closest(".demo-shell")
    ?.querySelector<HTMLElement>(".demo-metrics");
  if (!metrics) throw new Error("Missing runtime metrics");
  const bottomDock = createPlacementBottomDock(metrics);
  const assetLoading = createPlacementAssetLoading();
  let performancePanel: ReturnType<typeof createPlacementPerformance> | undefined;
  window.addEventListener("pagehide",event=>{if(!event.persisted) {assetLoading.destroy(); spatialModels.clear();}});
  let runtime: FerrumRuntime | undefined;
  let gridRenderer: PlacementGridRenderer | undefined;
  let scenePresentation: ReturnType<typeof createPlacementScenePresentation> | undefined;
  let viewportNavigation:
    | ReturnType<typeof installPlacementViewportNavigation>
    | undefined;
  let selectionTools:
    | ReturnType<typeof installPlacementSelectionTools>
    | undefined;
  let transformGizmo:
    | ReturnType<typeof installPlacementTransformGizmo>
    | undefined;
  let spatialWorkspace:
    | ReturnType<typeof installPlacementSpatialWorkspace>
    | undefined;
  let lightingControls: ReturnType<typeof createPlacementLighting> | undefined;
  let workspaceCommandById: (id: string) => PlacementCommand | undefined = () => undefined;
  let gardenPreview: ReturnType<typeof createGardenPreview> | undefined;
  let showColliderBounds = false;
  let workspaceDiagnostics:
    | ReturnType<typeof installPlacementDiagnostics>
    | undefined;
  const spatialModels = new Map<string, SpatialModelAsset>();
  try {
    const sceneDocumentUrl = placementSceneDocumentUrl();
    const requestedDesktopProjectPath = placementDesktopProjectPath();
    const requestedDesktopSceneDocumentPath =
      placementDesktopSceneDocumentPath();
    // The product build opens a new, unsaved 2D scene unless a desktop project or file was requested.
    const blankStart = sceneDocumentUrl === BLANK_SCENE_SOURCE && (placementDesktopInvoke() === undefined
      || (requestedDesktopSceneDocumentPath === undefined && requestedDesktopProjectPath === undefined));
    const loadedDocument = blankStart
      ? placementBlankSceneDocument()
      : await loadSceneAuthoringDocument(
        sceneDocumentUrl,
        requestedDesktopSceneDocumentPath,
        requestedDesktopProjectPath,
      );
    const document = placementMassAuthoringEnabled()
      ? createPlacementMassAuthoringDocument(loadedDocument)
      : loadedDocument;
    await ensureBundledExampleAssets(document);
    const desktopSceneDocumentPath = (window as PlacementViewerWindow)
      .ferrumPlacementViewerDesktop?.sceneDocumentPath;
    const initialKey = desktopSceneDocumentPath ?? "sample";
    const asepriteProjectPath = (window as PlacementViewerWindow)
      .ferrumPlacementViewerDesktop?.projectPath;
    const asepriteInvoke = placementDesktopInvoke();
    const asepriteProjectHost =
      asepriteProjectPath && asepriteInvoke
        ? createDesktopAsepriteProjectHost(asepriteInvoke, asepriteProjectPath)
        : undefined;
    const nativeNormalHost =
      asepriteProjectPath && asepriteInvoke
        ? createDesktopNormalProjectHost(asepriteInvoke, asepriteProjectPath)
        : undefined;
    const tileProjectHost =
      asepriteProjectPath && asepriteInvoke
        ? createDesktopTileProjectHost(asepriteInvoke, asepriteProjectPath)
        : undefined;
    const pixelProjectHost = asepriteProjectPath && asepriteInvoke
      ? createDesktopPixelProjectHost(asepriteInvoke, asepriteProjectPath) : undefined;
    let pixelAssets: ReturnType<typeof createPixelAssets> | undefined;
    let tileAssets: ReturnType<typeof createPlacementTileAssets> | undefined;
    let assetDocumentKey = initialKey;
    function currentAssetProject(): string | undefined {
      const desktop = (window as PlacementViewerWindow).ferrumPlacementViewerDesktop;
      return desktop?.enabled ? desktop.projectPath : undefined;
    }
    let normalProjectAssets:
      | ReturnType<typeof createPlacementNormalProjectAssets>
      | undefined;
    let sourceDocument = placementMassAuthoringEnabled()
      ? `${desktopSceneDocumentPath ?? requestedDesktopSceneDocumentPath ?? sceneDocumentUrl}?massAuthoring=true`
      : (desktopSceneDocumentPath ??
        requestedDesktopSceneDocumentPath ??
        sceneDocumentUrl);
    const resolved = resolvePlacementWorkspaceDocument(document);
    const boundsById = placementBoundsById(resolved);
    const selectedInstanceId =
      document.gameplay?.primaryActor ??
      firstActorInstance(resolved) ?? resolved.bindingPlan?.instances[0]?.id;
    // A new scene has no file to save to. It is kept with Export; opening a project replaces it.
    let saveEnabled = !blankStart && placementViewerSaveEnabled();
    let normalTool: ReturnType<typeof createPlacementNormalTool> | undefined;
    let asepriteTool:
      | ReturnType<typeof createPlacementAsepriteTool>
      | undefined;
    let asepriteAssets:
      | ReturnType<typeof createPlacementAsepriteAssets>
      | undefined;
    let tileTool: ReturnType<typeof createPlacementTileTool> | undefined;
    let pixelTool: ReturnType<typeof createPlacementPixelTool> | undefined;
    let assetBatchEditing = false;
    let previewAssetProvider = createPlacementPreviewAssetProvider();
    let previewAssetSignature = placementPreviewAssetSignature();
    let generatedProvider: ScenePlacementAssetProvider | undefined,
      generatedSignature = "";
    const currentAssetProvider = (): ScenePlacementAssetProvider => {
      const imported = [
        ...(pixelTool?.providerAssets() ?? pixelAssets?.providerAssets(assetDocumentKey, currentAssetProject()) ?? []),
        ...(asepriteTool?.providerAssets() ??
          asepriteAssets
            ?.entries()
            .filter((a) => canUsePlacementAsset(a, assetDocumentKey, currentAssetProject()) && a.uploaded)
            .map(asepriteProviderAsset) ??
          []),
        ...(tileTool?.providerAssets() ??
          tileAssets
            ?.entries()
            .filter((a) => canUsePlacementAsset(a, assetDocumentKey, currentAssetProject()) && a.uploaded)
            .map(tileProviderAsset) ??
          []),
      ];
      const used = new Set(imported.map((a) => a.id));
      const entries = [
        ...(normalTool?.browserEntries() ?? []),
        ...(normalProjectAssets?.browserEntries(assetDocumentKey, currentAssetProject()) ?? []),
      ].filter((entry) => {
        if (used.has(entry.id)) return false;
        used.add(entry.id);
        return true;
      });
      if (!entries.length && !imported.length) return previewAssetProvider;
      const signature = JSON.stringify([
        previewAssetSignature,
        entries,
        imported,
      ]);
      if (!generatedProvider || signature !== generatedSignature) {
        generatedSignature = signature;
        generatedProvider = createScenePlacementAssetProvider([
          ...previewAssetProvider.listSpriteAssets(),
          ...entries.map((asset) => ({
            id: asset.id,
            label: asset.id,
            width: asset.width,
            height: asset.height,
            thumbnailUrl: asset.url,
          })),
          ...imported,
        ]);
      }
      return generatedProvider;
    };
    const overlay = createPlacementOverlay(
      shell.stage,
      boundsById,
      currentAssetProvider,
      () => showColliderBounds,
    );
    const initialInspectorLifetime = new AbortController();
    let inspector = createPlacementInspector(resolved, {
      signal: initialInspectorLifetime.signal,
      saveEnabled,
      assetProvider: currentAssetProvider,
      sourceDocument,
      baselineDocument: document,
      document: () => viewer.exportPatch() ? mergeScenePlacementPatch(savedDocument, viewer.exportPatch()!).document : savedDocument,
      restoreProperty: restoreInspectorProperty,
      interaction: () => interaction,
    });
    const chromeOptions = { saveEnabled, sourceDocument };
    const appChrome = createPlacementAppChrome(shell, chromeOptions);
    const interaction = createPlacementInteractionState();
    let savedDocument = document;
    const currentComponentSource: PlacementComponentSource = (id) => {
      const patch = viewer.exportPatch();
      return readPlacementAuthoredComponents(
        patch ? mergeScenePlacementPatch(savedDocument, patch).document : savedDocument,
        viewer.state().fragment,
        id,
      );
    };
    const currentDefinitionSource: PlacementComponentSource = (id) => {
      const patch = viewer.exportPatch();
      return readPlacementAuthoredDefinitionComponents(
        patch ? mergeScenePlacementPatch(savedDocument, patch).document : savedDocument,
        id,
      );
    };
    const currentVariantSource: PlacementVariantComponentSource = (id, variantId) => {
      const patch = viewer.exportPatch();
      return readPlacementAuthoredDefinitionComponents(
        patch ? mergeScenePlacementPatch(savedDocument, patch).document : savedDocument,
        id,
        variantId,
      );
    };
    let acknowledgedDocument: SceneAuthoringDocumentSpec | undefined;
    /** Shared prefab files the save in progress links: on disk already, not yet in the saved scene. */
    let attachedPrefabLibraries: Record<string, ScenePrefabLibrarySpec> | undefined;
    const saveAdapter: ScenePlacementSaveAdapter = {
      id: "studio-memory",
      async saveScenePlacementPatch(request) {
        const result = await savePlacementSceneDocument(
          request.mergedDocument,
          request.sourceDocument,
          attachedPrefabLibraries,
        );
        if (result.document !== undefined) {
          // Publish the new baseline together with its clean viewer in activateDocument.
          // Add-definition/add-instance patches cannot be reapplied to an acknowledged baseline.
          acknowledgedDocument = result.document;
        }
        return result;
      },
    };

    shell.debugRoot.before(inspector.element);
    gridRenderer = new PlacementGridRenderer(shell.canvas);
    // The host supplies this model-preparation capability; the generic runtime
    // renderer contract also permits renderers that only draw flat commands.
    const spatialModelPreparer = gridRenderer;
    runtime = await createFerrumRuntime({
      renderer: gridRenderer,
      canvas: shell.canvas,
      debugParent: shell.debugRoot,
      debug:
        new URLSearchParams(window.location.search).get("debug") === "true",
      environment: "development",
      lighting: frame => frame.renderCommandBuffer.spatial ? false : viewportNavigation?.lighting(lightingControls?.flatLighting(), frame),
      inputTransform: (snapshot) => {
        const input = shell.inputTransform(snapshot);
        const mode = spatialWorkspace?.mode() ?? "2d";
        return pixelTool?.isOpen() || (mode === "2d" && viewportNavigation?.isNavigating()) ||
          mode === "spatial"
          ? {
              ...input,
              w: false,
              a: false,
              s: false,
              d: false,
              space: false,
              enter: false,
              mouseLeft: false,
            }
          : input;
      },
      onFrame: (frame) => {
        shell.updateFrame(frame);
        publishFrameStats(frame);
        spatialWorkspace?.frame(frame);
        lightingControls?.frame(frame);
        workspaceDiagnostics?.frame(frame);
        performancePanel?.frame(frame);
      },
    });
    shell.attachRuntime(runtime);
    performancePanel = createPlacementPerformance({ runtime, canvas: shell.canvas, models: spatialModels, visible: () => bottomDock.tabs.active() === "runtime" && metrics.getClientRects().length > 0, measureGpu: enabled => { if (gridRenderer) gridRenderer.measureGpuTiming = enabled; } });
    metrics.after(performancePanel.element);
    window.addEventListener("pagehide", (event) => {
      if (!event.persisted) gridRenderer?.destroy();
    });
    const runtimeEngine = runtime.engine;
    scenePresentation = createPlacementScenePresentation({
      runtime,
      canvas: shell.canvas,
      camera: () => viewportNavigation?.snapshot() ?? { x: runtimeEngine.cameraX(), y: runtimeEngine.cameraY(), zoom: 1 },
      restore: camera => viewportNavigation?.restorePresentation(camera),
      applyFit: camera => viewportNavigation?.applyPresentation(camera),
      setZoom: zoom => viewportNavigation?.setPresentationZoom(zoom),
    });
    const runtimeTextures = placementRuntimeTextureManifest();
    let runtimeTextureRoles = placementFlatTextureRoles([document]);
    const runtimeTextureOptions = placementFlatTextureOptions(Object.keys(runtimeTextures), runtimeTextureRoles);
    let runtimeAssetAttemptSignature =
      placementRuntimeAssetSignature(runtimeTextures);
    let runtimeAssetReadySignature = runtimeAssetAttemptSignature;
    let runtimeAssetReloadInFlight = false;
    let runtimeAssetReloadAbort: AbortController | undefined;
    const runtimeLoadedTextures = new Map(Object.entries(runtimeTextures));
    let runtimeTextureUpload = Promise.resolve();
    function serializeRuntimeTextures(upload: () => Promise<void>): Promise<void> {
      const pending = runtimeTextureUpload.then(upload);
      runtimeTextureUpload = pending.catch(() => {});
      return pending;
    }
    const initialRuntimeAssets = await assetLoading.run("Loading Textures",(signal,progress)=>runtimeEngine.loadAssets({ textures: runtimeTextures, textureOptions: Object.fromEntries(Object.entries(runtimeTextureOptions).map(([id,options])=>[id,{...options,signal}])) },progress));
    await prepareFlatDocumentTextures([document]);
    asepriteAssets = createPlacementAsepriteAssets(
      runtimeEngine,
      (id) =>
        previewAssetProvider.resolveSpriteAsset(id) !== undefined ||
        (normalProjectAssets?.has(id) ?? false) ||
        (tileAssets?.entries().some((a) => a.id === id) ?? false) ||
        (normalTool?.browserEntries().some((a) => a.id === id) ?? false),
    );
    tileAssets = createPlacementTileAssets(
      runtimeEngine,
      (id) =>
        previewAssetProvider.resolveSpriteAsset(id) !== undefined ||
        (asepriteAssets?.entries().some((a) => a.id === id) ?? false) ||
        (normalProjectAssets?.has(id) ?? false) ||
        (normalTool?.browserEntries().some((a) => a.id === id) ?? false),
    );
    pixelAssets = createPixelAssets({
      engine: runtimeEngine,
      taken: id => id in runtimeTextures || previewAssetProvider.resolveSpriteAsset(id) !== undefined ||
        (asepriteAssets?.entries().some(a => a.id === id) ?? false) || (tileAssets?.entries().some(a => a.id === id) ?? false) ||
        (normalProjectAssets?.has(id) ?? false) || (normalTool?.browserEntries().some(a => a.id === id) ?? false),
      retains: id => retainsImportedAsset(id) || currentPlacementTool()?.id === id || (pixelTool?.retainsColor(id)??false),
    });
    if (asepriteProjectHost) {
      const signal = new AbortController().signal;
      try {
        const catalog = await asepriteProjectHost.load(signal);
        const restored = await readPlacementAsepriteProject(
          catalog,
          initialKey,
          asepriteProjectHost.project,
          signal,
        );
        for (const asset of restored)
          await asepriteAssets.upload(asepriteAssets.adopt(asset), signal);
        const tiles = tileProjectHost
          ? await readPlacementTileProject(
              await tileProjectHost.load(signal),
              initialKey,
              tileProjectHost.project,
              signal,
            )
          : [];
        for (const asset of tiles)
          await tileAssets.upload(tileAssets.adopt(asset), signal);
        const pixels = pixelProjectHost
          ? await readPixelProject(await pixelProjectHost.load(signal), initialKey, pixelProjectHost.project, signal) : [];
        await pixelAssets.restore(pixels, signal);
        if (nativeNormalHost) {
          normalProjectAssets = createPlacementNormalProjectAssets(
            runtimeEngine,
            initialKey,
            asepriteProjectPath,
          );
          const shared=new Map<string,{sha256:string;colorSpace:"srgb"|"none";sourceJsonSha256?:string;frameRects?:ReturnType<typeof pixelNormalFrames>}>(
            [...restored,...tiles].map(asset=>[asset.id,{sha256:asset.pngSha256,colorSpace:"srgb"}]));
          for(const asset of pixels)shared.set(asset.id,{sha256:asset.sha256,colorSpace:"srgb",sourceJsonSha256:await placementNormalHash(asset.sourceJson),frameRects:pixelNormalFrames(asset.source)});
          await normalProjectAssets.load(
            await nativeNormalHost.load(signal),
            shared,
            (id) =>
              id in runtimeTextures ||
              previewAssetProvider.resolveSpriteAsset(id) !== undefined,
            signal,
          );
        }
      } catch (error) {
        normalProjectAssets?.destroy();
        pixelAssets.destroy();
        asepriteAssets.destroy();
        tileAssets.destroy();
        throw error;
      }
    }
    publishPlacementRuntimeAssets(runtimeTextures, runtime.engine);
    publishPlacementRuntimeAssetStatus("ready");
    const loadModels = (scene: SceneAuthoringDocumentSpec, files = (window as PlacementViewerWindow).ferrumPlacementViewerDesktop?.assetFolderModels) =>
      assetLoading.run("Loading Models",(signal,progress)=>loadPlacementSpatialModels(runtimeEngine,scene,spatialModels,files,{signal,progress}),undefined,
        error=> error instanceof TypeError || /HTTP \d+|network|fetch/i.test(error instanceof Error ? error.message : String(error)));
    await loadModels(document);

    const instanceHandleRegistry = createSceneInstanceHandleRegistry({
      entityExists: (handle) =>
        runtime?.engine.gameplayEntityExists(handle) ?? false,
    });
    const target = createDataSceneRuntimeTarget(runtime.engine);
    let appliedRuntimeVariables: DataSceneVariableStore | undefined;
    let runtimeApplyRevision = 0;
    if (document.componentTemplates !== undefined || document.physics || document.lighting?.profile === "lit" || document.spatial || document.gameplay || document.variables?.length) {
      appliedRuntimeVariables = applyDataSceneAuthoringDocument(
        runtimeEngine,
        document.spatial ? placementSpatialRuntimeDocument(document) : placementRuntimeSceneDocument(document),
        {
          instanceHandleRegistry,
          missingBehavior: "ignore",
          spatialModelPreparer,
          flatLightingPreparer: gridRenderer,
        },
      ).variables;
      configureVillageActor(runtimeEngine, document);
      configureGardenActor(runtimeEngine, document);
    } else {
      // A new, empty scene spawns nothing, so activate the Data Scene here as reapply does.
      const runtimeDocument = placementRuntimeSceneDocument(document);
      const runtimeScene = runtimeDocument === document ? resolved : resolvePlacementWorkspaceDocument(runtimeDocument);
      const initialFragment = runtimeScene.sceneComposition.initialFragment;
      if (!runtimeScene.sceneComposition.fragments[initialFragment]?.instances.length) runtime.engine.useDataScene();
      applySceneBehaviorRecipes(
        runtime.engine,
        target,
        runtimeScene.sceneComposition,
        runtimeScene.behaviorRecipes,
        {
          instanceHandleRegistry,
          requireExplicitInstanceIds: true,
          missingBehavior: "ignore",
          path: "placementViewer.apply",
        },
      );
    }

    const workspacePreview = createPlacementPreviewSession({
      document,
      registry: instanceHandleRegistry,
      apply: applyNativeWorkspacePreview,
    });
    let currentViewer = createScenePlacementViewer({
      document,
      viewport: viewportForCanvas(shell.canvas, runtime.engine),
      selectedInstanceId,
      instanceHandleRegistry,
      validateDraft: (state) => {
        if (!assetBatchEditing) {
          spatialWorkspace?.sync(state);
          lightingControls?.sync(state);
        }
      },
    });
    if (isGardenScene(document)) currentViewer.setInstancesLocked(currentViewer.state().instances.filter(instance => instance.instanceId.startsWith("ground.")).map(instance => instance.instanceId), true);
    // Stable input bindings delegate cold authoring calls to the active document.
    const viewer: ScenePlacementViewer = {
      historyState: () => currentViewer.historyState(),
      retainsAssetReference: (id, textureId) => currentViewer.retainsAssetReference(id, textureId),
      beginEdit: (label) => currentViewer.beginEdit(label),
      commitEdit: () => currentViewer.commitEdit(),
      cancelEdit: () => currentViewer.cancelEdit(),
      undo: () => currentViewer.undo(),
      redo: () => currentViewer.redo(),
      state: () => currentViewer.state(),
      selectInstance: (id) => currentViewer.selectInstance(id),
      selectInstances: (ids) => currentViewer.selectInstances(ids),
      setInstancesLocked: (ids, locked) =>
        currentViewer.setInstancesLocked(ids, locked),
      setLayerEditing: options => currentViewer.setLayerEditing(options),
      updateInstanceRenderLayers: updates => currentViewer.updateInstanceRenderLayers(updates),
      selectInstanceAtScreen: (point) =>
        currentViewer.selectInstanceAtScreen(point),
      hoverInstance: (id) => currentViewer.hoverInstance(id),
      hoverInstanceAtScreen: (point) =>
        currentViewer.hoverInstanceAtScreen(point),
      pointerAtScreen: (point) => currentViewer.pointerAtScreen(point),
      pickInstanceAtScreen: (point) =>
        currentViewer.pickInstanceAtScreen(point),
      updateInstanceTransform: (id, transform) =>
        currentViewer.updateInstanceTransform(id, transform),
      updateInstanceTransforms: (updates) =>
        currentViewer.updateInstanceTransforms(updates),
      updateSpatial: (operations) => currentViewer.updateSpatial(operations),
      updateLighting: (lighting) => currentViewer.updateLighting(lighting),
      updateInstanceComponents: (id, components) =>
        currentViewer.updateInstanceComponents(id, components),
      updateBehaviorBinding: (target, recipes) =>
        currentViewer.updateBehaviorBinding(target, recipes),
      renameInstance: (id, next) => currentViewer.renameInstance(id, next),
      addInstance: (fragment, instance, spatial) =>
        currentViewer.addInstance(fragment, instance, spatial),
      addInstances: (fragment, instances) => currentViewer.addInstances(fragment, instances),
      addObjectDefinition: (id, definition, options) =>
        currentViewer.addObjectDefinition(id, definition, options),
      updateObjectDefinition: (id, components) =>
        currentViewer.updateObjectDefinition(id, components),
      renameObjectDefinition: (id, next) => currentViewer.renameObjectDefinition(id, next),
      moveObjectDefinition: (id, library) => currentViewer.moveObjectDefinition(id, library),
      removeObjectDefinition: (id) => currentViewer.removeObjectDefinition(id),
      resetInstanceComponents: (id) => currentViewer.resetInstanceComponents(id),
      resetInstanceComponentOverride: (id, path) => currentViewer.resetInstanceComponentOverride(id, path),
      addObjectDefinitionVariant: (id, variantId, variant) => currentViewer.addObjectDefinitionVariant(id, variantId, variant),
      updateObjectDefinitionVariant: (id, variantId, components) => currentViewer.updateObjectDefinitionVariant(id, variantId, components),
      resetObjectDefinitionVariantOverride: (id, variantId, path) => currentViewer.resetObjectDefinitionVariantOverride(id, variantId, path),
      renameObjectDefinitionVariant: (id, variantId, next) => currentViewer.renameObjectDefinitionVariant(id, variantId, next),
      removeObjectDefinitionVariant: (id, variantId) => currentViewer.removeObjectDefinitionVariant(id, variantId),
      updateInstanceVariant: (id, variant) => currentViewer.updateInstanceVariant(id, variant),
      updateInstancePrefab: (id, prefab) => currentViewer.updateInstancePrefab(id, prefab),
      addObjectDefinitionChild: (id, child) => currentViewer.addObjectDefinitionChild(id, child),
      updateObjectDefinitionChild: (id, childId, changes) => currentViewer.updateObjectDefinitionChild(id, childId, changes),
      removeObjectDefinitionChild: (id, childId) => currentViewer.removeObjectDefinitionChild(id, childId),
      removeInstance: (id) => currentViewer.removeInstance(id),
      removeInstances: (ids) => currentViewer.removeInstances(ids),
      duplicateInstances: (ids, offset) =>
        currentViewer.duplicateInstances(ids, offset),
      clearDraftPatch: () => currentViewer.clearDraftPatch(),
      updateViewport: (viewport) => currentViewer.updateViewport(viewport),
      exportPatch: () => currentViewer.exportPatch(),
    };
    interface WorkspaceDocument {
      key: string;
      source: string;
      document: SceneAuthoringDocumentSpec;
      resolved: ResolvedSceneAuthoringDocument;
      viewer: ScenePlacementViewer;
      registry: ReturnType<typeof createSceneInstanceHandleRegistry>;
      inspector: PlacementInspector;
      lifetime: AbortController;
      saveEnabled: boolean;
      dirty: boolean;
      desktop?: PlacementViewerDesktopState;
      snap: { enabled: boolean; gridSize: number };
      camera?: PlacementEditCamera;
      suspendedLayerEditing?: ScenePlacementViewerState["layerEditing"];
    }
    const documents = new Map<string, WorkspaceDocument>();
    let activeDocument: WorkspaceDocument = {
      key: initialKey,
      source: sourceDocument,
      document,
      resolved,
      viewer: currentViewer,
      registry: instanceHandleRegistry,
      inspector,
      lifetime: initialInspectorLifetime,
      saveEnabled,
      dirty: false,
      desktop: structuredClone(
        (window as PlacementViewerWindow).ferrumPlacementViewerDesktop,
      ),
      snap: { enabled: interaction.enabled, gridSize: interaction.gridSize },
    };
    documents.set(initialKey, activeDocument);
    let tabs: ReturnType<typeof createPlacementDocumentTabs> | undefined;
    let viewportToolbar:
      | ReturnType<typeof createPlacementViewportToolbar>
      | undefined;
    let assetBrowser:
      | ReturnType<typeof createPlacementAssetBrowser>
      | undefined;
    let assetChanges:
      | ReturnType<
          typeof createPlacementAssetChanges<PlacementDesktopAssetFolderResponse>
        >
      | undefined;
    let switching = false;
    let sceneExplorer: ReturnType<typeof createPlacementSceneExplorer> | undefined;
    let assetUsage: ReturnType<typeof createPlacementAssetUsagePanel> | undefined;
    let assetCleanup: ReturnType<typeof createPlacementAssetCleanupPanel> | undefined;
    let refreshWorkspaceAvailability: (() => void) | undefined;
    /** Drops what the outside-change check remembers about a closed document. */
    let forgetDiskDocument: ((key: string) => void) | undefined;
    /** Runs after the user puts another document on screen. */
    let documentShown: (() => void) | undefined;
    let dismissBottomDrawer: (() => void) | undefined;
    let lastWorkspaceMode: "2d" | "spatial" | "game" | undefined;
    let layerVisibilitySignature = "";
    const syncTabs = () => {
      const entries = [...documents.values()].map((entry) => ({
          key: entry.key,
          label: entry.source.split(/[\\/]/u).pop() ?? entry.source,
          source: entry.source,
          dirty: entry.dirty,
          closable: documents.size > 1,
        }));
      const pixelTab = pixelTool?.tab();
      tabs?.setState(pixelTab ? [...entries, pixelTab] : entries,
        pixelTool?.isOpen() ? PIXEL_TAB : activeDocument.key);
      const dock = inspector.element.querySelector<HTMLElement>(".placement-scene-dock");
      if (dock) sceneExplorer?.sync(entries, activeDocument.key, dock);
      refreshWorkspaceAvailability?.();
    };
    const publishCurrentAgentHandoff = (
      state: ScenePlacementViewerState,
      migrationPreview: ScenePlacementBindingMigrationPreview | undefined,
    ): void => {
      let currentDocument = savedDocument;
      if (state.draftPatch) {
        try {
          currentDocument = mergeScenePlacementPatch(savedDocument, state.draftPatch).document;
        } catch (error) {
          // A draft that cannot be written is reported, not left to break every panel update after
          // it; the handoff describes the saved document until it is undone, and Save refuses it.
          window.dispatchEvent(new CustomEvent("ferrum-placement-document-error", { detail: placementErrorMessage(error) }));
        }
      }
      publishPlacementAgentHandoff(
        savedDocument,
        state,
        migrationPreview,
        currentAssetProvider(),
        sourceDocument,
        [
          ...(normalTool?.bindings() ?? []),
          ...(asepriteTool?.normalBindings() ?? []),
          ...(pixelTool?.normalBindings() ?? []),
          ...(normalProjectAssets?.bindings(
            activeDocument.key,
            currentDocument,
            state,
            currentAssetProject(),
          ) ?? []),
        ],
        asepriteTool?.evidence(currentDocument),
        tileTool?.evidence(currentDocument),
        placementPrefabEditTarget(interaction, state),
      );
    };
    // Manual visibility actions replace Solo; the panel updates its view state
    // after the synchronous action succeeds, so do not reapply old isolation here.
    let applyingLayerPolicy = false;
    const setState = (
      state: ScenePlacementViewerState,
    ): ScenePlacementViewerState => {
      scenePresentation?.capture(activeDocument.key, spatialWorkspace?.mode(), activeDocument.document);
      state = spatialWorkspace?.sync(state) ?? state;
      if (scenePresentation?.sync(activeDocument.key, spatialWorkspace?.mode(), activeDocument.document, runtimeApplyRevision))
        state = viewportNavigation?.refresh(false) ?? state;
      lightingControls?.sync(state);
      gardenPreview?.sync();
      const mode = spatialWorkspace?.mode();
      if (mode !== "2d" && mode !== undefined) {
        if (state.layerEditing && (state.layerEditing.hiddenLayers.length || state.layerEditing.lockedLayers.length)) {
          activeDocument.suspendedLayerEditing = state.layerEditing;
          state = viewer.setLayerEditing({ hiddenLayers: [], lockedLayers: [] });
        }
      } else if (activeDocument.suspendedLayerEditing) {
        state = viewer.setLayerEditing(activeDocument.suspendedLayerEditing);
        activeDocument.suspendedLayerEditing = undefined;
      }
      if (mode === "2d" || mode === undefined) {
        if (!applyingLayerPolicy && !viewer.historyState().transactionLabel) {
          const policy = placementSoloPolicy(state, inspector.layerView());
          if (policy) state = viewer.setLayerEditing(policy);
        }
        const hidden = new Set(state.layerEditing?.hiddenLayers ?? []);
        const hiddenEntities = state.instances.filter(instance => hidden.has(placementRenderLayer(instance))).flatMap(instance => instance.entity ? [instance.entity] : []);
        // Unless edits rebuild it from the draft, the runtime draws the saved scene: a deleted
        // object leaves it now rather than on save, and a moved or edited one is drawn by its
        // draft marker alone, unless the marker can only outline it.
        if (!placementRuntimeAppliesDraft(savedDocument, state)) {
          for (const operation of state.draftPatch?.operations ?? []) {
            if (operation.kind !== "removeInstance") continue;
            const entity = activeDocument.registry.get(operation.instanceId);
            if (entity) hiddenEntities.push(entity);
          }
          const drafts = placementDraftVisibleInstanceIds(state);
          if (drafts.size > 0) {
            const provider = currentAssetProvider();
            for (const instance of state.instances)
              if (instance.entity && drafts.has(instance.instanceId) && placementDraftMarkerDrawsVisual(instance.visual, provider))
                hiddenEntities.push(instance.entity);
          }
        }
        const signature = JSON.stringify([activeDocument.key, runtimeApplyRevision, hiddenEntities]);
        if (signature !== layerVisibilitySignature) {
          if (!runtimeEngine.setDataSceneSpatialPreviewFilter({ hiddenEntities, hiddenSurfaces: [] }))
            throw new Error("Layer preview visibility rejected");
          layerVisibilitySignature = signature;
        }
      } else layerVisibilitySignature = "";
      // Native apply can reject a mode change. Clear the shared 2D tool only
      // after spatial sync accepts it, so a failed transition retains its tool.
      if (mode !== lastWorkspaceMode) {
        resetPlacementAdd(interaction);
        lastWorkspaceMode = mode;
      }
      const migrationPreview = placementMigrationPreview(
        savedDocument,
        state.draftPatch,
      );
      overlay.setState(state, interaction);
      inspector.setState(state, migrationPreview, {
        mode,
        target: spatialWorkspace?.target(),
      });
      appChrome.setState(state, migrationPreview);
      publishPlacementState(state);
      publishPlacementMigrationPreview(migrationPreview);
      publishPlacementInteraction(interaction);
      documentSession?.sync();
      activeDocument.dirty = state.draftPatch !== undefined;
      syncTabs();
      viewportNavigation?.syncSelection(state);
      selectionTools?.sync(state);
      viewportToolbar?.syncSelection(state.selectedInstanceIds.length, hasLockedSelection(state));
      transformGizmo?.sync(state);
      const assetMount = inspector.assetMount;
      bottomDock.mountAssets(assetMount);
      for (const [id, panel] of [
        ["browse", assetBrowser?.element],
        ["pixel", pixelTool?.element],
        ["usage", assetUsage?.element],
        ["cleanup", assetCleanup?.element],
        ["changes", assetChanges?.element],
        ["normal", normalTool?.element],
        ["aseprite", asepriteTool?.element],
        ["tile", tileTool?.element],
      ] as const) {
        if (!panel) continue;
        if (panel.parentElement !== assetMount) assetMount.append(panel);
        bottomDock.assetPanels.register(id, panel);
      }
      const modelImport = assetMount.querySelector<HTMLElement>(":scope > .placement-model-import");
      if (modelImport) bottomDock.assetPanels.register("model", modelImport);
      pixelTool?.sync();
      syncToolState();
      assetChanges?.sync();
      normalTool?.sync();
      asepriteTool?.sync();
      tileTool?.sync();
      placementWorkspaceEvidence = workspaceDiagnostics?.sync(
        state,
        savedDocument,
        sourceDocument,
        placementAssetDiagnosticsForState(state, currentAssetProvider(), savedDocument),
      );
      publishCurrentAgentHandoff(state, migrationPreview);
      return state;
    };
    (window as PlacementViewerWindow).ferrumPlacementViewerRefreshHandoff =
      () => {
        const state = viewer.state();
        publishCurrentAgentHandoff(
          state,
          placementMigrationPreview(savedDocument, state.draftPatch),
        );
      };
    const reloadPlacementRuntimeAssets = async (): Promise<void> => {
      if (runtimeAssetReloadInFlight) {
        return;
      }
      runtimeAssetReloadInFlight = true;
      let attempted = false;
      try {
        // Serialize uploads: an older folder load must not overwrite a newer texture.
        while (true) {
          const nextRuntimeTextures = placementRuntimeTextureManifest();
          const nextRuntimeAssetSignature =
            placementRuntimeAssetSignature(nextRuntimeTextures);
          if (nextRuntimeAssetSignature === runtimeAssetAttemptSignature) {
            if (nextRuntimeAssetSignature === runtimeAssetReadySignature) {
              publishPlacementRuntimeAssets(nextRuntimeTextures, runtimeEngine);
              publishPlacementRuntimeAssetStatus("ready");
              return;
            }
            if (attempted) return;
          }
          attempted = true;
          runtimeAssetAttemptSignature = nextRuntimeAssetSignature;
          const legacy =
            (
              window as PlacementViewerWindow
            ).ferrumPlacementViewerDesktop?.assetFolderImages?.some(
              (image) => !image.contentRevision,
            ) ?? false;
          const changedTextures = Object.fromEntries(
            Object.entries(nextRuntimeTextures).filter(
              ([id, url]) => legacy || runtimeLoadedTextures.get(id) !== url,
            ),
          );
          const controller = new AbortController();
          runtimeAssetReloadAbort = controller;
          publishPlacementRuntimeAssetStatus("loading");
          try {
            await serializeRuntimeTextures(async () => {
              // Reserve only new names before deciding numeric authored roles. The
              // loader reuses these IDs; existing texture metadata stays unchanged.
              for (const [name, url] of Object.entries(changedTextures))
                if (initialRuntimeAssets.textures.tryTextureId(name) === undefined)
                  initialRuntimeAssets.textures.reserve(name, url);
              if (Object.keys(changedTextures).length)
                await assetLoading.run("Loading Textures",(signal,progress)=>runtimeEngine.loadAssets({
                  textures: changedTextures,
                  textureOptions: placementFlatTextureOptions(Object.keys(changedTextures), runtimeTextureRoles, signal, name => runtimeEngine.textureId(name)),
                },progress),controller.signal);
              if (
                !controller.signal.aborted &&
                nextRuntimeAssetSignature ===
                  placementRuntimeAssetSignature(
                    placementRuntimeTextureManifest(),
                  )
              ) {
                for (const [id, url] of Object.entries(changedTextures))
                  runtimeLoadedTextures.set(id, url);
                Object.assign(runtimeTextureOptions, placementFlatTextureOptions(Object.keys(changedTextures), runtimeTextureRoles, undefined, name => runtimeEngine.textureId(name)));
                runtimeAssetReadySignature = nextRuntimeAssetSignature;
                publishPlacementRuntimeAssets(nextRuntimeTextures, runtimeEngine);
                publishPlacementRuntimeAssetStatus("ready");
              }
            });
          } catch (error: unknown) {
            if (
              !controller.signal.aborted &&
              nextRuntimeAssetSignature ===
                placementRuntimeAssetSignature(
                  placementRuntimeTextureManifest(),
                )
            ) {
              publishPlacementRuntimeAssetStatus(
                "error",
                placementErrorMessage(error),
              );
            }
          }
          setState(viewer.state());
        }
      } finally {
        runtimeAssetReloadInFlight = false;
        refreshWorkspaceAvailability?.();
      }
    };
    window.addEventListener("ferrum-placement-desktop-statechange", () => {
      if (
        runtimeAssetAttemptSignature !==
        placementRuntimeAssetSignature(placementRuntimeTextureManifest())
      )
        runtimeAssetReloadAbort?.abort();
      const nextAssetSignature = placementPreviewAssetSignature();
      if (nextAssetSignature !== previewAssetSignature) {
        previewAssetSignature = nextAssetSignature;
        previewAssetProvider = createPlacementPreviewAssetProvider();
        setState(viewer.state());
      }
      void reloadPlacementRuntimeAssets();
    });
    installPlacementHooks(viewer, interaction, setState, {
      saveEnabled,
      saveDraft: async () => {
        if (!saveEnabled || switching || documentSession?.isSaving()) return undefined;
        if (
          documentSession?.hasPointerGesture() ||
          spatialWorkspace?.ownsGesture() || lightingControls?.ownsGesture()
        )
          return undefined;
        documentSession?.finishEdit();
        if (spatialWorkspace?.flushCameraInput() === false) return undefined;
        if (spatialWorkspace?.flushPropertyInput() === false) return undefined;
        if (lightingControls?.flushInput() === false) return undefined;
        const patch = viewer.exportPatch();
        if (patch === undefined) {
          return undefined;
        }
        if (
          pixelTool?.blocksSave(
            mergeScenePlacementPatch(savedDocument, patch).document,
          ) ||
          normalTool?.blocksSave(
            mergeScenePlacementPatch(savedDocument, patch).document,
          ) ||
          asepriteTool?.blocksSave(
            mergeScenePlacementPatch(savedDocument, patch).document,
          ) ||
          tileTool?.blocksSave(
            mergeScenePlacementPatch(savedDocument, patch).document,
          )
        ) {
          const error = new Error(
            pixelTool?.blocksSave(mergeScenePlacementPatch(savedDocument, patch).document)
              ? "Export pixel assets and install their PNGs and manifest before saving the scene."
              : tileTool?.blocksSave(
              mergeScenePlacementPatch(savedDocument, patch).document,
            )
              ? "Save tile sources with Import Tile Frames → Save Project first, or Export Assets for project installation."
              : "Save or register generated assets and imported atlases before saving the scene. Export Assets preserves the bundle for your agent.",
          );
          publishPlacementSaveError(error);
          appChrome.setSaveError(error);
          return undefined;
        }
        const migrationPreview = placementMigrationPreview(
          savedDocument,
          patch,
        );
        if ((migrationPreview?.references.length ?? 0) > 0) {
          publishPlacementMigrationPreview(migrationPreview);
          publishCurrentAgentHandoff(viewer.state(), migrationPreview);
          return undefined;
        }
        documentSession?.setSaving(true);
        acknowledgedDocument = undefined;
        try {
          const result = await saveScenePlacementPatch(savedDocument, patch, {
            allowSave: saveEnabled,
            adapter: saveAdapter,
            allowedAdapterIds: ["studio-memory"],
            path: "placementViewer.save",
          });
          publishPlacementSaveResult(result);
          appChrome.setSaveResult(result);
          if (result.saved) {
            rebaseDocument(activeDocument, acknowledgedDocument ?? result.document);
          }
          return result;
        } catch (error) {
          publishPlacementSaveError(error);
          appChrome.setSaveError(error);
          return undefined;
        } finally {
          documentSession?.setSaving(false);
          refreshWorkspaceAvailability?.();
          lightingControls?.sync(viewer.state());
        }
      },
    });
    /** Where a prefab is on disk: a rename or move made in this draft has not been saved yet. */
    const savedSharedPrefab = (id: string): { id: string; library: string } | undefined => {
      const renamed = viewer.exportPatch()?.operations.find(
        (operation) => operation.kind === "renameObjectDefinition" && operation.nextId === id,
      );
      const savedId = renamed?.kind === "renameObjectDefinition" ? renamed.id : id;
      const library = savedDocument.sceneComposition.prefabs?.[savedId]?.library;
      return library === undefined ? undefined : { id: savedId, library };
    };
    const changePrefabLibraryList = async (kind: "addPrefabLibrary" | "removePrefabLibrary", path: string) => {
      const clean = () => {
        if (!saveEnabled) throw new PlacementUiError("This scene cannot be saved here, so its shared prefab files cannot change.");
        if (switching || documentSession?.isSaving() || documentSession?.hasPointerGesture())
          throw new PlacementUiError("Finish the current edit first.");
        documentSession?.finishEdit();
        if (viewer.exportPatch() !== undefined)
          throw new PlacementUiError("Save your changes first. Linking or unlinking a shared prefab file saves the scene right away.");
      };
      clean();
      const library = kind === "addPrefabLibrary" ? await readPlacementPrefabLibrary(path) : undefined;
      clean();
      documentSession?.setSaving(true);
      acknowledgedDocument = undefined;
      attachedPrefabLibraries = library === undefined ? undefined : { [path]: library };
      try {
        const result = await saveScenePlacementPatch(
          savedDocument,
          { format: SCENE_PLACEMENT_PATCH_FORMAT, version: SCENE_PLACEMENT_PATCH_PREFAB_VERSION, operations: [{ kind, path }] },
          {
            allowSave: saveEnabled,
            adapter: saveAdapter,
            allowedAdapterIds: ["studio-memory"],
            path: "placementViewer.save",
            prefabLibraries: attachedPrefabLibraries,
          },
        );
        publishPlacementSaveResult(result);
        appChrome.setSaveResult(result);
        if (result.saved) rebaseDocument(activeDocument, acknowledgedDocument ?? result.document);
      } finally {
        attachedPrefabLibraries = undefined;
        documentSession?.setSaving(false);
        refreshWorkspaceAvailability?.();
        lightingControls?.sync(viewer.state());
      }
    };
    const prefabLibraryHooks: PlacementPrefabLibraryHooks = {
      sharedFile: (id) => savedSharedPrefab(id)?.library,
      async otherScenesUsing(id) {
        const shared = savedSharedPrefab(id);
        if (shared === undefined) return [];
        // Unchecked, a rename, move or delete could leave another scene naming a prefab that is gone,
        // so a scene list that cannot be read, or that does not hold this scene, stops the change.
        let catalog: PlacementSceneCatalog | undefined;
        try {
          catalog = await loadProjectSceneCatalog();
        } catch (error) {
          console.warn("[ferrum-placement] scene list for a shared prefab check failed", error);
          throw new PlacementUiError("Studio could not read the project's scene list, so it cannot check which scenes use this shared prefab.");
        }
        const scene = catalog?.scenes.find((entry) => sceneMatches(entry, activeDocument));
        if (!catalog || !scene)
          throw new PlacementUiError("This scene is not in the project's scene list, so Studio cannot check which scenes use this shared prefab. Open the project that holds it.");
        return scenesUsingSharedPrefab({ catalog, scene: scene.relativePath, library: shared.library, prefab: shared.id });
      },
      link: (path) => changePrefabLibraryList("addPrefabLibrary", path),
      unlink: (path) => changePrefabLibraryList("removePrefabLibrary", path),
    };
    installPlacementSelection(inspector.element, viewer, setState);
    installPlacementTransformControls(
      inspector.element,
      viewer,
      interaction,
      setState,
      {
        saveDraft: async () => {
          await (
            window as PlacementViewerWindow
          ).ferrumPlacementViewerSaveDraft?.();
        },
      },
    );
    installPlacementEditControls(
      inspector.element,
      viewer,
      interaction,
      currentAssetProvider,
      setState,
      currentComponentSource,
      prefabLibraryHooks,
    );
    installPlacementComponentControls(inspector.element, viewer, interaction, setState, currentComponentSource, currentDefinitionSource, currentVariantSource, currentAssetProvider);
    const cancelPlacementTool = () => {
      if (spatialWorkspace?.mode() === "spatial")
        spatialWorkspace.assetPalette.cancel();
      resetPlacementAdd(interaction);
      publishPlacementInteraction(interaction);
      setState(viewer.state());
      shell.canvas.focus({ preventScroll: true });
    };
    viewportToolbar = createPlacementViewportToolbar(
      shell.stage,
      cancelPlacementTool,
      enabled => { showColliderBounds = enabled; setState(viewer.state()); },
    );
    window.addEventListener("keydown", (event) => {
      if (
        event.code !== "Escape" ||
        event.defaultPrevented ||
        spatialWorkspace?.mode() !== "2d" ||
        (!interaction.pendingAdd && !placementAssetDrag) ||
        documentSession?.isSaving() ||
        viewer.historyState().transactionLabel ||
        (event.target instanceof Element &&
          event.target.closest(
            "input, textarea, select, [contenteditable=true]",
          ))
      )
        return;
      event.preventDefault();
      cancelPlacementTool();
    });
    window.addEventListener("ferrum-placement-toolchange", syncToolState);
    viewportNavigation = installPlacementViewportNavigation({
      runtime,
      canvas: shell.canvas,
      stage: shell.stage,
      toolbar: viewportToolbar.navigation,
      navigationSettings: viewportToolbar.flatNavigation,
      viewer,
      onChange: setState,
      resizePresentation: () => scenePresentation?.resize(),
      isEditing: () =>
        (spatialWorkspace?.mode() ?? "2d") !== "2d" ||
        interaction.dragging ||
        documentSession?.isSaving() === true ||
        viewer.historyState().transactionLabel !== undefined,
    });
    selectionTools = installPlacementSelectionTools({
      canvas: shell.canvas,
      stage: shell.stage,
      viewer,
      onChange: setState,
      isAdding: () =>
        interaction.pendingAdd !== undefined ||
        (spatialWorkspace?.mode() ?? "2d") !== "2d",
      isEditing: () =>
        viewer.historyState().transactionLabel !== undefined ||
        documentSession?.isSaving() === true,
      finishEdit: () => documentSession?.finishEdit(),
      hitsPositionMarker: (point) =>
        placementPositionMarkerAtScreen(viewer.state(), point) !== undefined,
    });
    installPlacementPointer(
      shell.canvas,
      () => inspector.element,
      viewer,
      interaction,
      currentAssetProvider,
      setState,
    );
    installPlacementAssetDrop(
      shell.canvas,
      () => inspector.element,
      viewer,
      interaction,
      currentAssetProvider,
      setState,
    );
    installPlacementResizeHandle(
      overlay.element,
      shell.canvas,
      viewer,
      interaction,
      setState,
      currentComponentSource,
    );
    installPlacementColliderOffsetHandle(
      overlay.element,
      shell.canvas,
      viewer,
      interaction,
      setState,
      currentComponentSource,
    );
    installPlacementKeyboard(shell.canvas, viewer, interaction, setState);
    transformGizmo = installPlacementTransformGizmo({
      canvas: shell.canvas,
      stage: shell.stage,
      selection: overlay.selection,
      viewer,
      onChange: setState,
      isAdding: () =>
        interaction.pendingAdd !== undefined ||
        (spatialWorkspace?.mode() ?? "2d") !== "2d",
      snapEnabled: () => interaction.enabled,
      finishEdit: () => documentSession?.finishEdit(),
      selectionBounds: () => overlay.selectionBounds(),
    });
    documentSession = installPlacementDocumentSession({
      canvas: shell.canvas,
      viewer,
      onChange: setState,
      hasUnsavedChanges: () =>
        pixelTool?.dirty() || [...documents.values()].some(
          (entry) => entry.viewer.exportPatch() !== undefined,
        ),
      canEdit: () => !pixelTool?.isOpen() && spatialWorkspace?.mode() !== "game",
      canSave: () => activeDocument.saveEnabled,
      hasExternalGesture: () => !!pixelTool?.isOpen() || (spatialWorkspace?.ownsGesture() || lightingControls?.ownsGesture()) === true,
      isNavigationGesture: (event) =>
        (spatialWorkspace?.mode() !== undefined &&
          spatialWorkspace.mode() !== "2d") ||
        (viewportNavigation?.isNavigationGesture(event) ?? false),
    });
    spatialWorkspace = installPlacementSpatialWorkspace({
      runtime,
      canvas: shell.canvas,
      stage: shell.stage,
      cameraToolbar: viewportToolbar.camera,
      navigationSettings: viewportToolbar.spatialNavigation,
      viewSettings: viewportToolbar.spatialSettings,
      gridChanged: (state) =>
        gridRenderer?.grid?.sync({
          mode: spatialWorkspace?.mode() ?? "2d",
          viewport: state.viewport,
          size: interaction.gridSize,
          ...(spatialWorkspace?.gridSurfaceState() ?? {
            surfaces: [],
            referencePlane: false,
          }),
        }),
      toolChange: syncToolState,
      viewer,
      models: spatialModels,
      assets: currentAssetProvider,
      assetMount: () => inspector.assetMount,
      document: () => savedDocument,
      apply: (next) => applyWorkspacePreview(next, activeDocument.registry),
      onChange: setState,
      finishEdit: () => documentSession?.finishEdit(),
      snap: () => ({
        enabled: interaction.enabled,
        gridSize: interaction.gridSize,
      }),
      setSnap: (value) => {
        Object.assign(interaction, value);
        publishPlacementInteraction(interaction);
        setState(viewer.state());
      },
      flushSceneSettings: () => lightingControls?.flushInput() ?? true,
      components: (id) => {
        const selected = viewer
          .state()
          .instances.find((instance) => instance.instanceId === id);
        if (!selected) throw new Error("Unknown proxy instance");
        return placementObjectDefinitionFromSelected(selected, currentComponentSource(id)).props!
          .components;
      },
    });
    lightingControls = createPlacementLighting({
      viewer, engine: runtimeEngine, canvas:shell.canvas,stage:shell.stage,
      clearSelection:()=>{if(spatialWorkspace?.target())spatialWorkspace.clearSelection();else if(viewer.state().selectedInstanceIds.length)setState(viewer.selectInstance());},
      hasObjectSelection:()=>spatialWorkspace?.target()!==undefined,
      inspectSun:()=>workspaceCommandById("lighting")?.run(),
      key: () => activeDocument.key,
      mode: () => spatialWorkspace?.mode() ?? "2d",
      runtimeRevision: () => runtimeApplyRevision,
      busy: () => switching || documentSession?.isSaving() === true || interaction.dragging || viewer.historyState().transactionLabel !== undefined,
      finishEdit: () => documentSession?.finishEdit(),
      onChange: setState,
      mount: () => window.document.querySelector<HTMLElement>(".placement-panel:not([hidden]) [data-placement-lighting-mount]"),
    });
    const lightingEntry = window.document.createElement("button");
    lightingEntry.type = "button";
    lightingEntry.dataset.placementLightingOpen = "true";
    decorateViewportAction(lightingEntry, "sun", "Lighting");
    lightingEntry.addEventListener("click", () => workspaceCommandById("lighting")?.run());
    viewportToolbar.lightingSettings.append(lightingEntry);
    gardenPreview = createGardenPreview({
      canvas: shell.canvas, stage: shell.stage, engine: runtimeEngine,
      document: () => savedDocument,
      mode: () => spatialWorkspace?.mode() ?? "2d",
      revision: () => runtimeApplyRevision,
      pointerToWorld: point => viewportNavigation!.pointerToWorld(point),
      contains: point => scenePresentation?.contains(point) ?? true,
    });
    gardenPreview.sync();
    gridRenderer.grid = createPlacementGrid(
      viewportToolbar.gridSettings,
      (gridSize) => {
        interaction.gridSize = gridSize;
        publishPlacementInteraction(interaction);
        setState(viewer.state());
      },
    );
    spatialWorkspace.activate(activeDocument.key, inspector.element);
    const root = shell.stage.closest<HTMLElement>(".demo-shell");
    if (!root) throw new Error("Missing workspace shell");
    function currentPlacementTool() {
      const mode = spatialWorkspace?.mode() ?? "2d";
      if (mode === "spatial") return spatialWorkspace?.assetPalette.toolState();
      if (mode !== "2d") return;
      if (placementAssetDrag) {
        const opts = placementAssetDrag.options;
        return {
          kind: "sprite",
          id: opts.spriteAsset,
          label: opts.spriteAsset,
          frameId: opts.spriteFrame,
          dragging: true,
        };
      }
      const preview = interaction.pendingAddPreview;
      if (interaction.pendingAdd)
        return {
          kind:
            interaction.pendingAdd === "add-sprite" ? "sprite" : "primitive",
          id: preview?.assetId,
          frameId: preview?.frameId,
          label: preview?.label ?? placementAddLabel(interaction.pendingAdd),
          dragging: false,
        };
    }
    function syncToolState() {
      const tool = currentPlacementTool();
      viewportToolbar?.sync(
        spatialWorkspace?.mode() ?? "2d",
        tool?.label,
        tool?.dragging,
      );
      assetBrowser?.sync();
      refreshWorkspaceAvailability?.();
    }
    const chooseBrowserSprite = (asset: PlacementBrowserAsset, arm = true) => {
      const control = inspector.element.querySelector<HTMLSelectElement>(
        "[data-placement-add-sprite]",
      );
      const frame = inspector.element.querySelector<HTMLSelectElement>(
        "[data-placement-add-sprite-frame]",
      );
      if (!control || !frame) return;
      control.value = asset.id;
      control.dispatchEvent(new Event("change"));
      frame.value = asset.frameId ?? "";
      frame.dispatchEvent(new Event("change"));
      if (arm)
        inspector.element
          .querySelector<HTMLButtonElement>(
            "[data-placement-action=add-sprite]",
          )
          ?.click();
    };
    const browserModels = (): PlacementBrowserAsset[] => {
      const registered = spatialWorkspace?.assetPalette.browserEntries() ?? [],
        files =
          (window as PlacementViewerWindow).ferrumPlacementViewerDesktop
            ?.assetFolderModels ?? [];
      const refs = Object.values(viewer.state().spatial?.models ?? {}).flatMap(
        (model) => [model, ...(model.lods ?? [])],
      );
      return [
        ...files.map((file) => {
          const ref = refs.find((ref) => ref.asset === file.id),
            loaded = ref
              ? registered.find((asset) => asset.contentId === ref.contentId)
              : [...registered].reverse().find((asset) => asset.id === file.id);
          return {
            ...loaded,
            key: "model-file:" + file.path,
            id: file.id,
            kind: "model" as const,
            label: file.fileName,
          };
        }),
        ...registered.filter(
          (asset) => !files.some((file) => file.id === asset.id),
        ),
      ];
    };
    const loadBrowserModel = async (asset: PlacementBrowserAsset) => {
      if (
        switching ||
        documentSession?.isSaving() ||
        !spatialWorkspace ||
        spatialWorkspace.mode() !== "spatial"
      )
        return;
      const file = (
          window as PlacementViewerWindow
        ).ferrumPlacementViewerDesktop?.assetFolderModels?.find(
          (file) => file.id === asset.id,
        ),
        url = file && placementAssetRuntimeUrl(file);
      if (!url) return;
      const key = activeDocument.key;
      switching = true;
      root.inert = true;
      try {
        const model = await loadSpatialGlb(url, { materialProfile: "diffuse" });
        if (key !== activeDocument.key) return;
        spatialWorkspace.registerModel(asset.id, model);
        spatialWorkspace.assetPalette.choose({
          ...asset,
          contentId: model.contentId,
        });
        setState(viewer.state());
      } catch (error) {
        root.dispatchEvent(
          new CustomEvent("ferrum-placement-document-error", {
            detail: error,
            bubbles: true,
          }),
        );
      } finally {
        switching = false;
        root.inert = false; refreshWorkspaceAvailability?.();
      }
    };
    const browserAssets = () => [
        ...placeablePlacementSpriteAssets(currentAssetProvider())
          .flatMap((asset) => [
            {
              key: "sprite:" + asset.id,
              kind: "sprite" as const,
              id: asset.id,
              label: asset.label ?? asset.id,
              thumbnail: asset.thumbnailUrl,
            },
            ...currentAssetProvider()
              .listSpriteFrames(asset.id)
              .map((frame) => {
                // Atlas frames carry the whole atlas as their thumbnail; only a frame's own
                // image needs no crop.
                const own =
                  frame.thumbnailUrl !== undefined &&
                  frame.thumbnailUrl !== asset.thumbnailUrl;
                return {
                  key: "sprite:" + asset.id + "/" + frame.id,
                  kind: "sprite" as const,
                  id: asset.id,
                  frameId: frame.id,
                  label:
                    (asset.label ?? asset.id) + " / " + (frame.label ?? frame.id),
                  caption: frame.label ?? frame.id,
                  thumbnail: own ? frame.thumbnailUrl : asset.thumbnailUrl,
                  ...(own || frame.frame === undefined ? {} : { uv: frame.frame }),
                  ...(frame.width && frame.height
                    ? { aspect: frame.width / frame.height }
                    : {}),
                };
              }),
          ]),
        ...browserModels(),
      ];
    assetBrowser = createPlacementAssetBrowser({
      entries: browserAssets,
      dragging: () => currentPlacementTool()?.dragging === true,
      selected: (asset) => {
        const tool = currentPlacementTool();
        return (
          !!tool &&
          tool.kind === asset.kind &&
          tool.id === asset.id &&
          (tool.frameId ?? "") === (asset.frameId ?? "") &&
          (!("contentId" in tool) ||
            !tool.contentId ||
            tool.contentId === asset.contentId)
        );
      },
      // While an image waits for its canvas click, clicking another image switches to it
      // and returns to the canvas, as a picker would.
      activate: (asset) => {
        const tool = currentPlacementTool();
        if (
          (spatialWorkspace?.mode() ?? "2d") !== "2d" ||
          asset.kind !== "sprite" ||
          tool?.kind !== "sprite" ||
          tool.dragging
        )
          return;
        dismissBottomDrawer?.();
        chooseBrowserSprite(asset);
      },
      choose: (asset) => {
        if (asset.kind === "model" && !asset.contentId) {
          void loadBrowserModel(asset);
          return;
        }
        dismissBottomDrawer?.();
        if (spatialWorkspace?.mode() === "spatial")
          spatialWorkspace.assetPalette.choose(asset);
        else chooseBrowserSprite(asset);
      },
      drag: (event, asset) => {
        if (asset.kind === "model" && !asset.contentId) {
          event.preventDefault();
          void loadBrowserModel(asset);
          return;
        }
        if (spatialWorkspace?.mode() === "spatial") {
          spatialWorkspace.assetPalette.dragAsset(event, asset);
          return;
        }
        if (
          asset.kind !== "sprite" ||
          spatialWorkspace?.mode() === "game" ||
          !event.dataTransfer
        ) {
          event.preventDefault();
          return;
        }
        chooseBrowserSprite(asset, false);
        placementAssetDrag = {
          token: crypto.randomUUID(),
          source: inspector.element,
          options: placementDraftOptionsFromControls(
            inspector.element,
            "add-sprite",
          ),
        };
        syncToolState();
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData(
          PLACEMENT_ASSET_DRAG_TYPE,
          placementAssetDrag.token,
        );
      },
      canUse: (asset) =>
        spatialWorkspace?.mode() !== "game" &&
        (asset.kind === "sprite" || spatialWorkspace?.mode() === "spatial"),
      projectKey: () => activeDocument.desktop?.projectPath ?? sourceDocument,
      target: () => viewer.state().selectedInstanceId,
      unavailable: asset => spatialWorkspace?.mode() === "game" ? "Stop game preview to place or edit assets" : asset.kind === "model" ? "Models require HD-2D editing" : "Placement is unavailable in the current view",
      usage: asset => assetUsage?.showAsset(asset.id, asset.kind),
      normal: (asset) => {
        if (asset.thumbnail)
          void normalTool?.openAsset(asset.id, asset.thumbnail);
      },
      editPixels: asset => {
        const image = currentAssetProvider().resolveSpriteAsset(asset.id)?.thumbnailUrl ?? asset.thumbnail;
        if (image) pixelTool?.openAsset(asset.label, image, asset.id, asset.frameId, {
          texture: asset.id, frames: currentAssetProvider().listSpriteFrames(asset.id).map(frame => ({ id: frame.id, frame: frame.frame! })),
        });
      },
    });
    function currentNormalHost(): PlacementNormalAssetHost | undefined {
      return (
        (window as PlacementViewerWindow).ferrumPlacementNormalAssetHost ??
        (activeDocument.key === initialKey &&
        activeDocument.desktop?.projectPath === asepriteProjectPath
          ? nativeNormalHost
          : undefined)
      );
    }
    normalTool = createPlacementNormalTool({
      engine: runtimeEngine,
      viewer,
      context: () => ({
        key: activeDocument.key,
        project: currentAssetProject(),
        source: sourceDocument,
        document: viewer.exportPatch()
          ? mergeScenePlacementPatch(savedDocument, viewer.exportPatch()!)
              .document
          : savedDocument,
        mode: spatialWorkspace?.mode() ?? "2d",
        canEdit:
          !switching &&
          !documentSession?.isSaving() &&
          !runtimeAssetReloadInFlight &&
          spatialWorkspace?.mode() !== "game" &&
          !spatialWorkspace?.ownsGesture() &&
          viewer.historyState().transactionLabel === undefined,
      }),
      host: currentNormalHost,
      taken: (id) =>
        previewAssetProvider.resolveSpriteAsset(id) !== undefined ||
        (normalProjectAssets?.has(id) ?? false) ||
        (tileTool?.has(id) ?? false),
      changed: () => setState(viewer.state()),
      apply: (patch) => applyAssetPatch(patch, "Apply Normal"),
    });
    function applyAssetPatch(patch: ScenePlacementPatch, label: string) {
      if (viewer.historyState().transactionLabel !== undefined)
        throw new Error("Finish the current edit before applying assets");
      validatePlacementAssetPatch(
        viewer.exportPatch() ? mergeScenePlacementPatch(savedDocument, viewer.exportPatch()!).document : savedDocument,
        patch,viewer.state().fragment,
      );
      viewer.beginEdit(label);
      try {
        assetBatchEditing = true;
        for (let index = 0; index < patch.operations.length; index++) {
          const operation = patch.operations[index];
          switch (operation.kind) {
            case "updateComponents": viewer.updateInstanceComponents(operation.instanceId, operation.components); break;
            case "addObjectDefinition": viewer.addObjectDefinition(operation.id, operation.definition); break;
            case "addInstance": {
              if (viewer.state().spatial) {
                viewer.addInstance(operation.fragment, operation.instance);
                break;
              }
              const instances = [operation.instance];
              while (index + 1 < patch.operations.length && instances.length < 2048) {
                const next = patch.operations[index + 1];
                if (next.kind !== "addInstance" || next.fragment !== operation.fragment) break;
                instances.push(next.instance); index++;
              }
              viewer.addInstances(operation.fragment, instances);
              break;
            }
            case "removeInstance": {
              const ids = [operation.instanceId];
              while (index + 1 < patch.operations.length) {
                const next = patch.operations[index + 1];
                if (next.kind !== "removeInstance") break;
                ids.push(next.instanceId); index++;
              }
              viewer.removeInstances(ids);
              break;
            }
            case "updateBehaviorBinding": viewer.updateBehaviorBinding(operation.target, operation.behaviorRecipes); break;
            default: throw new Error("Unsupported asset component operation");
          }
        }
        if (patch.spatial) viewer.updateSpatial(patch.spatial.operations);
        if (patch.lighting !== undefined) viewer.updateLighting(patch.lighting);
        assetBatchEditing = false;
        spatialWorkspace?.sync(viewer.state());
        viewer.commitEdit();
      } catch (error) {
        assetBatchEditing = false;
        viewer.cancelEdit();
        throw error;
      } finally {
        assetBatchEditing = false;
      }
    }
    const importedAssetContext = () => {
      // Scope/capability queries are frequent during catalog rendering. Capture
      // the immutable draft now, but only validate/merge when a tool reads it.
      const patch = viewer.exportPatch(), source = savedDocument;
      let document: SceneAuthoringDocumentSpec | undefined;
      return {
        key: activeDocument.key,
        project: currentAssetProject(),
        recoveryKey: activeDocument.desktop?.enabled ? activeDocument.key : activeDocument.source,
        get document() {
          return document ??= patch ? mergeScenePlacementPatch(source, patch).document : source;
        },
        mode: spatialWorkspace?.mode() ?? "2d",
        canEdit:
          !switching &&
          !documentSession?.isSaving() &&
          !runtimeAssetReloadInFlight &&
          spatialWorkspace?.mode() !== "game" &&
          !spatialWorkspace?.ownsGesture() &&
          viewer.historyState().transactionLabel === undefined,
      };
    };
    const retainsImportedAsset = (id: string) => {
      let textureId: number | undefined;
      try { textureId = runtimeEngine.textureId(id); }
      catch { /* Staged revisions may not yet have a runtime texture alias. */ }
      return [...documents.values()].some(entry =>
        entry.viewer.retainsAssetReference(id, textureId) || JSON.stringify(entry.document).includes(JSON.stringify(id)));
    };
    tileTool = createPlacementTileTool({
      engine: runtimeEngine,
      assets: tileAssets,
      projectHost: () =>
        activeDocument.key === initialKey &&
        (window as PlacementViewerWindow).ferrumPlacementViewerDesktop
          ?.projectPath === tileProjectHost?.project
          ? tileProjectHost
          : undefined,
      saveScene: async () => {
        if (!viewer.exportPatch()) return;
        const result = await (
          window as PlacementViewerWindow
        ).ferrumPlacementViewerSaveDraft?.();
        if (!result?.saved)
          throw Error(
            (window as PlacementViewerWindow)
              .ferrumPlacementViewerLastSaveError ??
              "Assets saved. Resolve scene diagnostics and save again.",
          );
      },
      viewer,
      context: importedAssetContext,
      retainsAsset: retainsImportedAsset,
      taken: (id) =>
        previewAssetProvider.resolveSpriteAsset(id) !== undefined ||
        (asepriteAssets?.entries().some((a) => a.id === id) ?? false) ||
        (normalTool?.browserEntries().some((a) => a.id === id) ?? false) ||
        (normalProjectAssets?.has(id) ?? false),
      changed: () => setState(viewer.state()),
      apply: applyAssetPatch,
    });
    asepriteTool = createPlacementAsepriteTool({
      engine: runtimeEngine,
      viewer,
      context: importedAssetContext,
      retainsAsset: retainsImportedAsset,
      taken: (id) =>
        previewAssetProvider.resolveSpriteAsset(id) !== undefined ||
        (normalTool?.browserEntries().some((a) => a.id === id) ?? false) ||
        (tileTool?.has(id) ?? false),
      changed: () => setState(viewer.state()),
      apply: applyAssetPatch,
      normalHost: currentNormalHost,
      normalBundles: () =>
        normalProjectAssets?.bundles(
          activeDocument.key,
          viewer.exportPatch()
            ? mergeScenePlacementPatch(savedDocument, viewer.exportPatch()!)
                .document
            : savedDocument,
          currentAssetProject(),
        ) ?? [],
      normalEvidence: () =>
        normalProjectAssets?.bindings(
          activeDocument.key,
          viewer.exportPatch()
            ? mergeScenePlacementPatch(savedDocument, viewer.exportPatch()!)
                .document
            : savedDocument,
          viewer.state(),
          currentAssetProject(),
        ) ?? [],
      normalSettings: () => normalTool!.generationSettings(),
      assets: asepriteAssets,
      projectHost: () =>
        activeDocument.key === initialKey &&
        (window as PlacementViewerWindow).ferrumPlacementViewerDesktop
          ?.projectPath === asepriteProjectHost?.project
          ? asepriteProjectHost
          : undefined,
      saveScene: async () => {
        if (!viewer.exportPatch()) return;
        const result = await (
          window as PlacementViewerWindow
        ).ferrumPlacementViewerSaveDraft?.();
        if (!result?.saved)
          throw new Error(
            (window as PlacementViewerWindow)
              .ferrumPlacementViewerLastSaveError ??
              "Assets saved, but scene save was not completed. Resolve the scene diagnostics and save again.",
          );
      },
    });
    pixelTool = createPlacementPixelTool({
      engine: runtimeEngine, viewer, stage: shell.stage, context: importedAssetContext,
      assets: pixelAssets,
      normalHost:currentNormalHost,
      normalSettings:()=>normalTool!.generationSettings(),
      normalBundles:()=>normalProjectAssets?.bundles(activeDocument.key,undefined,currentAssetProject())??[],
      normalClaims:()=>normalProjectAssets?.claims(activeDocument.key,currentAssetProject())??[],
      projectHost: () => currentAssetProject() === pixelProjectHost?.project ? pixelProjectHost : undefined,
      saveScene: async () => {
        if (!viewer.exportPatch()) return;
        const result = await (window as PlacementViewerWindow).ferrumPlacementViewerSaveDraft?.();
        if (!result?.saved) throw Error((window as PlacementViewerWindow).ferrumPlacementViewerLastSaveError ?? "Assets saved, but scene save was not completed. Resolve the scene diagnostics and save again.");
      },
      taken: id => previewAssetProvider.resolveSpriteAsset(id) !== undefined ||
        (asepriteAssets?.entries().some(asset => asset.id === id) ?? false) ||
        (tileTool?.has(id) ?? false) ||
        (normalTool?.browserEntries().some(asset => asset.id === id) ?? false),
      retains: id => retainsImportedAsset(id) || currentPlacementTool()?.id === id || (pixelTool?.retainsColor(id)??false),
      apply: applyAssetPatch,
      changed: () => setState(viewer.state()),
      tabsChanged: () => { syncTabs(); documentSession?.sync(); },
      beforeOpen: () => { documentSession?.finishEdit(); cancelPlacementTool(); bottomDock.assetPanels.show("browse"); dismissBottomDrawer?.(); },
      recoveryChanged: count => bottomDock.assetPanels.attention("pixel", count > 0),
    });
    const assetRevisions = (
      images: readonly ScenePlacementAgentHandoffAssetFile[],
      models: readonly ScenePlacementAgentHandoffAssetFile[],
    ): PlacementAssetRevision[] => [
      ...images.map((file) => ({
        id: file.id,
        kind: "sprite" as const,
        revision: file.contentRevision ?? "",
      })),
      ...models.map((file) => ({
        id: file.id,
        kind: "model" as const,
        revision: file.contentRevision ?? "",
      })),
    ];
    assetBrowser.element.querySelector(".placement-asset-toolbar")!.append(bottomDock.assetPanels.actions);
    assetChanges = createPlacementAssetChanges({
      path: () =>
        (window as PlacementViewerWindow).ferrumPlacementViewerDesktop
          ?.assetFolderPath,
      baseline: () => {
        const desktop = (window as PlacementViewerWindow)
          .ferrumPlacementViewerDesktop;
        return assetRevisions(
          desktop?.assetFolderImages ?? [],
          desktop?.assetFolderModels ?? [],
        );
      },
      probe: async (path) => {
        const invoke = placementDesktopInvoke();
        if (!invoke) throw new Error("Desktop asset host unavailable");
        const response = await invoke<PlacementDesktopAssetFolderResponse>(
          DESKTOP_INSPECT_ASSET_FOLDER_COMMAND,
          { assetFolderPath: path },
        );
        if (!isPlacementDesktopAssetFolderResponse(response))
          throw new Error("Invalid asset change response");
        return response;
      },
      revisions: (value) => assetRevisions(value.images, value.models ?? []),
      canApply: () =>
        !switching &&
        !documentSession?.isSaving() &&
        !documentSession?.hasPointerGesture() &&
        !spatialWorkspace?.ownsGesture() &&
        spatialWorkspace?.mode() !== "game",
      report: (error) =>
        root.dispatchEvent(
          new CustomEvent("ferrum-placement-document-error", {
            detail: error,
            bubbles: true,
          }),
        ),
      apply: async (value) => {
        documentSession?.finishEdit();
        if (!spatialWorkspace?.cancel())
          throw new Error("Finish the current spatial edit before reimport");
        cancelPlacementTool();
        switching = true;
        root.inert = true;
        const context = activeDocument.key;
        const oldDesktop = (window as PlacementViewerWindow)
          .ferrumPlacementViewerDesktop!;
        const previousFolder: PlacementDesktopAssetFolderResponse = {
          assetFolderPath: oldDesktop.assetFolderPath!,
          exists: oldDesktop.assetFolderExists ?? true,
          imageCount: oldDesktop.assetFolderImageCount ?? 0,
          images: oldDesktop.assetFolderImages ?? [],
          models: oldDesktop.assetFolderModels,
          diagnostics: oldDesktop.assetFolderDiagnostics ?? [],
          textureAtlasInputPath: oldDesktop.assetFolderTextureAtlasInputPath,
        };
        let editing = false,
          published = false;
        try {
          const next =
            await resolvePlacementDesktopAssetFolderImageDimensions(value);
          const previousFiles =
            (window as PlacementViewerWindow).ferrumPlacementViewerDesktop
              ?.assetFolderModels ?? [];
          const doc = viewer.state(),
            operations: Parameters<
              ScenePlacementViewer["updateSpatial"]
            >[0][number][] = [];
          for (const [id, model] of Object.entries(doc.spatial?.models ?? {})) {
            for (const ref of [model, ...(model.lods ?? [])]) {
              const file = next.models?.find((file) => file.id === ref.asset);
              if (!file)
                throw new Error("Referenced GLB is missing: " + ref.asset);
              if (
                file.contentRevision &&
                previousFiles.find((previous) => previous.id === file.id)
                  ?.contentRevision === file.contentRevision
              )
                continue;
              const url = placementAssetRuntimeUrl(file);
              if (!url)
                throw new Error("Model has no runtime URL: " + ref.asset);
              const asset = await loadSpatialGlb(url, {
                materialProfile: "diffuse",
              });
              if (asset.contentId === ref.contentId) continue;
              if (context !== activeDocument.key)
                throw new Error("Document changed during reimport");
              spatialWorkspace.registerModel(ref.asset, asset);
              if (
                !operations.some(
                  (op) =>
                    op.kind === "replaceModelAsset" &&
                    op.id === id &&
                    op.changes.asset === ref.asset,
                )
              )
                operations.push({
                  kind: "replaceModelAsset",
                  id,
                  changes: { asset: ref.asset, contentId: asset.contentId },
                });
            }
          }
          if (context !== activeDocument.key)
            throw new Error("Document changed during reimport");
          viewer.beginEdit("Reimport Assets");
          editing = true;
          if (operations.length) setState(viewer.updateSpatial(operations));
          published = true;
          publishPlacementDesktopAssetFolder(next);
          await reloadPlacementRuntimeAssets();
          const start = performance.now();
          while (
            runtimeAssetReadySignature !==
            placementRuntimeAssetSignature(placementRuntimeTextureManifest())
          ) {
            const status = (window as PlacementViewerWindow)
              .ferrumPlacementViewerDesktop;
            if (status?.assetFolderRuntimeStatus === "error")
              throw new Error(
                status.lastAssetFolderRuntimeError ?? "Texture reimport failed",
              );
            if (performance.now() - start > 30000)
              throw new Error("Asset upload timed out");
            await new Promise((resolve) => window.setTimeout(resolve, 20));
          }
          setState(viewer.commitEdit());
          editing = false;
        } catch (error) {
          if (editing) setState(viewer.cancelEdit());
          if (published) {
            runtimeAssetReadySignature = "";
            runtimeAssetAttemptSignature = "";
            runtimeLoadedTextures.clear();
            publishPlacementDesktopAssetFolder(previousFolder);
            await reloadPlacementRuntimeAssets();
          }
          throw error;
        } finally {
          switching = false;
          root.inert = false; refreshWorkspaceAvailability?.();
        }
      },
    });
    setState(viewer.state());
    const runtimeDock = bottomDock.element;
    const reviewSummary = shell.canvas.ownerDocument.createElement("output");
    reviewSummary.dataset.placementReviewSummary = "true";
    // Header entry to the agent handoff review; shown only while there is something to review.
    const reviewHeader = shell.canvas.ownerDocument.createElement("button"),
      reviewChanges = shell.canvas.ownerDocument.createElement("span"),
      reviewProblems = shell.canvas.ownerDocument.createElement("span");
    reviewHeader.type = "button";
    reviewHeader.hidden = true;
    reviewHeader.dataset.placementReviewHeader = "true";
    reviewProblems.dataset.placementReviewProblems = "true";
    reviewHeader.append(reviewChanges, reviewProblems);
    setUiAttribute(reviewHeader, "title", "Review my changes");
    workspaceDiagnostics = installPlacementDiagnostics({
      root: runtimeDock,
      visible: () =>
        bottomDock.tabs.active() === "runtime" &&
        (root.dataset.compact === "true"
          ? root.dataset.compactPanel === "runtime"
          : root.dataset.runtimeDockHidden !== "true" && root.dataset.runtimeDrawer !== "closed"),
      counts: (changes, problems) => {
        bottomDock.counts(changes, problems);
        reviewHeader.hidden = !changes && !problems;
        setUiText(reviewChanges, uiMessage("Changes {0}", changes));
        setUiText(reviewProblems, uiMessage("Problems {0}", problems));
        reviewProblems.hidden = !problems;
        setUiAttribute(reviewHeader, "aria-label", uiMessage("Review my changes: {0} changes · {1} problems", changes, problems));
        setUiText(
          reviewSummary,
          uiMessage("{0} changes · {1} problems", changes, problems),
        );
      },
      runtime,
      select: (id) => setState(viewer.selectInstance(id)),
      handle: (id) => activeDocument.registry.get(id, { validateLive: true }),
      canReloadAssets: () =>
        !!(window as PlacementViewerWindow).ferrumPlacementViewerDesktop
          ?.assetFolderPath,
      spatialTarget: () => spatialWorkspace?.target(),
      prefabEdit: (state) => placementPrefabEditDefinition(interaction, state)?.id,
      variables: () => appliedRuntimeVariables,
      context: () =>
        activeDocument.key +
        "|" +
        spatialWorkspace?.mode() +
        "|" +
        runtimeApplyRevision,
      mode: () => spatialWorkspace?.mode() ?? "2d",
      reloadAssets: async () => {
        const path = (window as PlacementViewerWindow)
          .ferrumPlacementViewerDesktop?.assetFolderPath;
        if (path) await inspectPlacementAssetFolder(path);
      },
    });
    bottomDock.mountDiagnostics(
      workspaceDiagnostics.panels,
      workspaceDiagnostics.reload,
    );
    shell.stage.id = "placement-viewport";
    shell.stage.setAttribute("role", "tabpanel");
    tabs = createPlacementDocumentTabs({
      activate: (key) => {
        try {
          if (key === PIXEL_TAB) { pixelTool?.activate(); return; }
          pixelTool?.suspend();
          if (activateDocument(key)) documentShown?.();
        } catch (error) {
          tabs?.report(error);
        }
      },
      close: (key) => {
        if (key === PIXEL_TAB) { void pixelTool?.close(); return; }
        if (switching || documentSession?.isSaving() || documents.size === 1)
          return;
        const entry = documents.get(key);
        if (!entry) return;
        if (
          entry.viewer.exportPatch() &&
          !window.confirm(
            translateUi(
              uiMessage(
                "Unsaved changes in {0}. Discard and close?",
                entry.source,
              ),
            ),
          )
        )
          return;
        const shown = entry === activeDocument;
        if (shown) {
          const next = [...documents.values()].find(
            (candidate) => candidate !== entry,
          );
          try {
            if (next && !activateDocument(next.key)) return;
          } catch (error) {
            tabs?.report(error);
            return;
          }
        }
        documents.delete(key);
        forgetDiskDocument?.(key);
        scenePresentation?.forget(key);
        normalTool?.close(key);
        asepriteTool?.close(key);
        tileTool?.close(key);
        pixelTool?.closeScene(key);
        normalProjectAssets?.close(key);
        entry.lifetime.abort();
        entry.inspector.element.remove();
        entry.registry.clear();
        syncTabs();
        if (shown) documentShown?.();
      },
      open: async (file) => {
        if (switching || documentSession?.isSaving()) return;
        assertPlacementWorkspaceFileSize(file.size);
        switching = true;
        root.inert = true;
        try {
          await openDocument(
            `file:${crypto.randomUUID()}`,
            file.name,
            JSON.parse(await file.text()) as unknown,
            false,
          );
        } finally {
          switching = false;
          root.inert = false; refreshWorkspaceAvailability?.();
        }
      },
    });
    const canChangeWorkspace = () => !root.inert && !switching && !assetCleanup?.writing() && !documentSession?.isSaving() && !documentSession?.isFinishingPointerEdit() && !runtimeAssetReloadInFlight &&
      !interaction.dragging && !interaction.pendingAdd && !placementAssetDrag && !viewportNavigation?.ownsGesture() &&
      !spatialWorkspace?.ownsGesture() && !pixelTool?.isBusy() && viewer.historyState().transactionLabel === undefined;
    const layout = installPlacementWorkspaceLayout(
      root,
      (window as PlacementViewerWindow).ferrumPlacementViewerDesktop
        ?.projectPath ??
        desktopSceneDocumentPath ??
        "browser",
      { canChange: canChangeWorkspace },
    );
    refreshWorkspaceAvailability = () => { layout.refreshAvailability(); assetUsage?.sync(); assetCleanup?.sync(); };
    dismissBottomDrawer = layout.dismissDrawer;
    bottomDock.assetPanels.bindReveal(() => layout.reveal("runtime"));
    // The Placement tab browses images in the Assets panel rather than a list of its own.
    root.addEventListener("ferrum-placement-browse-assets", (event) => {
      const key = (event as CustomEvent<{ key?: string }>).detail?.key;
      bottomDock.assetPanels.show("browse");
      bottomDock.tabs.select("assets");
      layout.reveal("runtime");
      if (key) assetBrowser?.reveal(key);
    });
    // This context belongs to the explicitly opened project, independent of the active tab.
    let sceneProject = structuredClone(activeDocument.desktop);
    const sceneProjectPath = sceneProject?.projectPath;
    // Discovery may run independently of the explorer; keep provenance on each entry.
    const nativeSceneEntries = new WeakSet<PlacementSceneEntry>();
    window.addEventListener("ferrum-placement-desktop-statechange", () => {
      const current = (window as PlacementViewerWindow).ferrumPlacementViewerDesktop;
      if (sceneProjectPath && current?.projectPath === sceneProjectPath) sceneProject = structuredClone(current);
    });
    let selectedFolder = false;
    let selectedFolderCatalog: PlacementSceneCatalog | undefined;
    let sceneCatalogRevision = 0;
    async function chooseSceneFolder(): Promise<PlacementSceneCatalog | undefined> {
      if (placementDesktopInvoke()) {
        if (!placementDesktopOpenDialog()) throw new Error("Open Project using File before browsing project scenes");
        await browsePlacementProjectFolder();
        return undefined;
      }
      const input = window.document.createElement("input");
      input.type = "file"; input.multiple = true; input.setAttribute("webkitdirectory", "");
      input.hidden = true; shell.canvas.ownerDocument.body.append(input);
      try {
        const files = await new Promise<File[] | undefined>(resolve => {
          input.addEventListener("change", () => resolve(input.files?.length ? [...input.files] : undefined), { once: true });
          input.addEventListener("cancel", () => resolve(undefined), { once: true });
          input.click();
        });
        if (!files) return undefined;
        const catalog = await folderSceneCatalog(files, crypto.randomUUID(), mergeListedPrefabLibraries);
        selectedFolder = true;
        selectedFolderCatalog = catalog;
        sceneCatalogRevision++;
        refreshWorkspaceAvailability?.();
        return catalog;
      } finally { input.remove(); }
    }
    function sceneMatches(entry: PlacementSceneEntry, doc: { key: string; source: string }) {
      if (entry.id.startsWith("folder:")) return doc.key === entry.id;
      if (nativeSceneEntries.has(entry)) return doc.key === entry.id;
      if (doc.key.startsWith("file:") || doc.key.startsWith("folder:") || documents.get(doc.key)?.desktop?.enabled) return false;
      try { return new URL(doc.source, window.document.baseURI).href === entry.source; }
      catch { return false; }
    }
    async function loadProjectSceneCatalog(refreshFolder = false, signal?: AbortSignal): Promise<PlacementSceneCatalog | undefined> {
      if (selectedFolder) return refreshFolder ? chooseSceneFolder() : selectedFolderCatalog;
      const invoke = placementDesktopInvoke();
      if (!invoke) return hostedSceneCatalog(new URL("./", window.document.baseURI), signal, mergeListedPrefabLibraries);
      if (!sceneProject?.projectPath) throw new Error("Open Project using File before browsing project scenes");
      const projectPath = sceneProject.projectPath;
      const response = await invoke<{ scenes: { path: string; relativePath: string; mode: PlacementSceneEntry["mode"]; diagnostic?: string }[]; truncated: boolean; diagnostics?: unknown }>("list_placement_project_scenes", { projectPath });
      if (!response || !Array.isArray(response.scenes) || response.scenes.length > 256) throw new Error("Invalid scene catalog");
      const scenes = response.scenes.map(item => {
        if (!item || typeof item.path !== "string" || !safeSceneRelativePath(item.relativePath) || !["2d", "hd2d", "invalid"].includes(item.mode)) throw new Error("Invalid scene catalog entry");
        const entry: PlacementSceneEntry = { id: item.path, source: item.path, relativePath: item.relativePath, mode: item.mode, diagnostic: item.diagnostic,
          inspect: async (maxBytes?: number) => {
            const result = await invoke<PlacementDesktopSceneDocumentResponse & { bytes: number }>("inspect_placement_project_scene", { projectPath, sceneDocumentPath: item.path, maxBytes });
            if (!isPlacementDesktopSceneDocumentResponse(result) || result.path !== item.path) throw new Error("Invalid scene document response");
            return { document: sceneWithPrefabLibraries(result), bytes: result.bytes };
          },
          read: async () => {
            const result = await invoke<PlacementDesktopSceneDocumentResponse>(DESKTOP_LOAD_SCENE_DOCUMENT_COMMAND, { sceneDocumentPath: item.path });
            if (!isPlacementDesktopSceneDocumentResponse(result) || result.path !== item.path) throw new Error("Invalid scene document response");
            return sceneWithPrefabLibraries(result);
          },
        };
        nativeSceneEntries.add(entry);
        return entry;
      });
      return { label: projectPath, scenes, truncated: response.truncated === true, diagnostics: readSceneScanDiagnostics(response.diagnostics) };
    }
    sceneExplorer = createPlacementSceneExplorer({
      load: () => loadProjectSceneCatalog(true),
      chooseFolder: chooseSceneFolder,
      match: sceneMatches,
      async open(entry, run) {
        if (switching || documentSession?.isSaving() || documentSession?.isFinishingPointerEdit())
          throw new Error("Finish the current edit or save before opening a scene");
        const existing = [...documents.values()].find(doc => sceneMatches(entry, doc));
        switching = true; root.inert = true;
        try {
          const native = nativeSceneEntries.has(entry) ? sceneProject : undefined;
          const key = existing?.key ?? entry.id;
          await openDocument(key, entry.source, existing?.document ?? await entry.read(), !!native,
            native ? { ...native, requestedSceneDocumentPath: entry.id, sceneDocumentPath: entry.id,
              lastSavePath: undefined, lastHandoffPath: undefined, lastHandoffError: undefined, handoffSyncStatus: "idle" } : undefined);
          if (activeDocument.key !== key) throw new Error("Scene activation was not completed");
          switching = false; root.inert = false; refreshWorkspaceAvailability?.();
          if (run && !spatialWorkspace?.runScene()) throw new Error("Scene playback could not start; finish the current edit first");
          shell.canvas.focus({ preventScroll: true });
        } finally { switching = false; root.inert = false; refreshWorkspaceAvailability?.(); }
      },
    });
    assetUsage = createPlacementAssetUsagePanel({
      load: signal => loadProjectSceneCatalog(false, signal),
      assets: () => browserAssets().filter(asset => !("frameId" in asset) || !asset.frameId).map(({kind, id}) => ({kind, id})),
      *documents() {
        for (const entry of documents.values()) {
          yield { scene: entry.source, source: "saved" as const, document: entry.document };
          const patch = entry.viewer.exportPatch();
          if (patch) yield { scene: entry.source, source: "draft" as const, document: mergeScenePlacementPatch(entry.document, patch).document };
        }
      },
      context: () => JSON.stringify([sceneProjectPath, sceneCatalogRevision, activeDocument.key, runtimeApplyRevision, [...documents.keys()]]),
      canScan: canChangeWorkspace,
    });
    assetCleanup = createPlacementAssetCleanupPanel({
      host() {
        const invoke = placementDesktopInvoke();
        return sceneProjectPath && invoke ? { project: sceneProjectPath, invoke } : undefined;
      },
      context: () => JSON.stringify([sceneProjectPath, sceneCatalogRevision, activeDocument.key, runtimeApplyRevision,
        [...documents.values()].map(entry => {
          const history = entry.viewer.historyState();
          return [entry.key, entry.dirty, history.undoCount, history.redoCount, history.transactionLabel];
        })]),
      *documents() {
        for (const entry of documents.values()) {
          yield { scene: entry.source, document: entry.document };
          const patch = entry.viewer.exportPatch();
          if (patch) yield { scene: entry.source, document: mergeScenePlacementPatch(entry.document, patch).document };
        }
      },
      guard(write) {
        assertPlacementAssetCleanupAllowed({
          workspaceBusy: () => !canChangeWorkspace() || !!lightingControls?.ownsGesture() || spatialWorkspace?.mode() === "game",
          documents: () => [...documents.values()].map(entry => ({
            hasDraft: () => !!entry.viewer.exportPatch(),
            history: () => entry.viewer.historyState(),
            hasPendingEdits: () => entry.inspector.hasPendingEdits(),
          })),
          assetToolsBusy: () => !!(pixelTool?.isOpen() || pixelTool?.blocksReload() || normalTool?.blocksReload()
            || asepriteTool?.blocksReload() || tileTool?.blocksReload()),
        }, write);
      },
      reopen(project) {
        if (project !== sceneProjectPath) throw Error("Project changed. Reopen the original project manually.");
        openPlacementProjectFolder(project);
      },
    });
    window.addEventListener("pagehide", event => { if (!event.persisted) assetCleanup?.destroy(); });
    const review = shell.canvas.ownerDocument.createElement("button"),
      exportButton = shell.canvas.ownerDocument.createElement("button");
    review.type = exportButton.type = "button";
    setUiText(review, "Review");
    setUiText(exportButton, "Export");
    review.dataset.placementReview = "true";
    exportButton.dataset.placementExport = "true";
    const openReview = () => {
      bottomDock.tabs.select("changes");
      layout.reveal("runtime");
    };
    review.addEventListener("click", openReview);
    reviewHeader.addEventListener("click", openReview);
    root.querySelector(".demo-actions")?.prepend(reviewHeader);
    exportButton.addEventListener("click", () => {
      layout.reveal("inspector");
      inspector.review();
    });
    root
      .querySelector(".placement-status-bar")
      ?.append(reviewSummary, review, exportButton);
    if (blankStart && placementExampleSceneUnavailable()) {
      const notice = shell.canvas.ownerDocument.createElement("output");
      notice.dataset.placementExamplesUnavailable = "true";
      notice.setAttribute("role", "status");
      setUiText(notice, "This build has no examples. Started a new 2D scene.");
      root.querySelector(".placement-status-bar")?.prepend(notice);
    }
    root.addEventListener("placement-scene-frame", () => {
      root
        .querySelector<HTMLButtonElement>(
          spatialWorkspace?.mode() === "spatial"
            ? "[data-placement-spatial-frame=true]"
            : "[data-placement-view-action=frame-selection]",
        )
        ?.click();
    });
    root.addEventListener("placement-layer-action", event => {
      if (!(event instanceof CustomEvent)) return;
      const detail = event.detail as { action: PlacementLayerAction; report(error?: string): void };
      const before = viewer.state();
      try {
        if (switching || documentSession?.isSaving() || (spatialWorkspace?.mode() ?? "2d") !== "2d" || viewer.historyState().transactionLabel)
          throw new Error("Finish the current edit before changing layers.");
        const action = detail.action;
        if (action.kind === "policy") { applyingLayerPolicy = true; viewer.setLayerEditing(action); }
        else if (action.kind === "select") viewer.selectInstances(action.ids);
        else {
          const ids = new Set(before.selectedInstanceIds);
          const updates = before.instances.flatMap(instance => {
            const layer = placementRenderLayer(instance);
            if (action.kind === "move") return ids.has(instance.instanceId) ? [{ instanceId: instance.instanceId, layer: action.layer }] : [];
            return layer === action.from || layer === action.to ? [{ instanceId: instance.instanceId, layer: layer === action.from ? action.to : action.from }] : [];
          });
          viewer.updateInstanceRenderLayers(updates);
        }
        setState(viewer.state()); detail.report();
      } catch (error) {
        if (detail.action.kind === "policy" && before.layerEditing && !viewer.historyState().transactionLabel) {
          viewer.setLayerEditing(before.layerEditing);
          viewer.selectInstances(before.selectedInstanceIds);
          viewer.hoverInstance(before.hoveredInstanceId);
          setState(viewer.state());
        }
        detail.report(error instanceof Error ? error.message : String(error));
      } finally { applyingLayerPolicy = false; }
    });
    root.addEventListener("placement-scene-surface", (event) => {
      if (event instanceof CustomEvent)
        spatialWorkspace?.selectSurface(String(event.detail));
    });
    root.addEventListener("placement-show-properties", () => {
      inspector.properties();
      layout.reveal("inspector");
    });
    tabs.element.append(layout.controls);
    root.append(tabs.element);
    const updates = createPlacementUpdates({
      root,
      invoke: placementDesktopInvoke,
      projectPath: () => (window as PlacementViewerWindow).ferrumPlacementViewerDesktop?.projectPath,
      guard() {
        if (pixelTool?.isBusy() || pixelTool?.ownsGesture())
          throw new Error("Finish the pixel edit before updating");
        if (pixelTool?.dirty()) throw new Error("Export pixel changes before updating");
        if (switching || documentSession?.isSaving() || documentSession?.isFinishingPointerEdit() || runtimeAssetReloadInFlight || spatialWorkspace?.ownsGesture() || viewer.historyState().transactionLabel !== undefined)
          throw new Error("Finish the current edit or save before updating");
        if (spatialWorkspace?.mode() === "game") throw new Error("Stop the running scene before updating");
        if ([...documents.values()].some(entry => entry.viewer.exportPatch())) throw new Error("Save or export unsaved scene changes before updating");
      },
    });
    // The product build bundles no examples, so its File menu has no Examples entry.
    installPlacementWorkspaceChrome(root, viewportToolbar, !studioBuild.examples ? undefined : name => {
      void (async () => {
        if (switching || documentSession?.isSaving()) return;
        switching = true;
        root.inert = true;
        try {
          const url = new URL(exampleById(name).url, window.document.baseURI);
          const existing = [...documents.values()].find(doc => !doc.desktop?.enabled && !doc.key.startsWith("folder:") && !doc.key.startsWith("file:") && new URL(doc.source, window.document.baseURI).href === url.href);
          await openDocument(existing?.key ?? url.href, url.href, existing?.document ?? await fetchSceneJson(url), false);
        } catch (error) { tabs?.report(error); }
        finally { switching = false; root.inert = false; refreshWorkspaceAvailability?.(); }
      })();
    }, () => { layout.reveal("scene"); sceneExplorer?.show(); }, () => updates.show());
    const workspaceCommands = () => {
      layout.refreshAvailability();
      return placementWorkspaceCommands({ root, documentRoot: () => inspector.element, mode: () => spatialWorkspace?.mode() ?? "2d", pixelOpen: () => pixelTool?.isOpen() ?? false, projectPicker: () => placementDesktopOpenDialog() !== undefined, reveal: dock => layout.reveal(dock), showPixelLauncher: () => bottomDock.assetPanels.show("pixel") });
    };
    workspaceCommandById = id => workspaceCommands().find(command => command.id === id);
    const canUseCommands = () => canChangeWorkspace() && !layout.ownsGesture();
    // Ctrl/Cmd+S runs File → Save; the pixel editor keeps its own save key.
    window.addEventListener("keydown", (event) => {
      if (event.code !== "KeyS" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || pixelTool?.isOpen()) return;
      event.preventDefault();
      const save = workspaceCommandById("save");
      if (!event.repeat && canUseCommands() && save?.enabled()) save.run();
    }, true);
    const commandPalette = createPlacementCommandPalette({
      root,
      commands: workspaceCommands,
      canOpen: canUseCommands,
      context: () => JSON.stringify([activeDocument.key, spatialWorkspace?.mode(), pixelTool?.isOpen()]),
    });
    root.querySelector(".placement-app-menu")?.append(commandPalette.button);
    const menuBar = root.querySelector<HTMLElement>(".placement-menu-bar");
    if (menuBar) installPlacementMenuBar(menuBar, { commands: workspaceCommands, canOpen: canUseCommands });
    if (isGardenScene(savedDocument)) requestAnimationFrame(() => viewportNavigation?.fitScene());
    window.addEventListener("ferrum-placement-document-error", (event) => {
      if (event instanceof CustomEvent) tabs?.report(event.detail);
    });
    syncTabs();
    openWorkspaceDocument = async (path) => {
      const invoke = placementDesktopInvoke();
      if (!invoke || switching || documentSession?.isSaving()) return;
      switching = true;
      root.inert = true;
      try {
        const response = await invoke<PlacementDesktopSceneDocumentResponse>(
          DESKTOP_LOAD_SCENE_DOCUMENT_COMMAND,
          path === undefined ? undefined : { sceneDocumentPath: path },
        );
        if (!isPlacementDesktopSceneDocumentResponse(response))
          throw new Error("Invalid scene document response");
        await openDocument(
          response.path,
          response.path,
          sceneWithPrefabLibraries(response),
          true,
          {
            enabled: true,
            requestedSceneDocumentPath: path,
            sceneDocumentPath: response.path,
          },
        );
      } finally {
        switching = false;
        root.inert = false; refreshWorkspaceAvailability?.();
      }
    };

    // A scene file can change while it is open here: an AI agent or another editor wrote it. Studio
    // looks at the file of the document on screen whenever its window comes back or its tab is
    // chosen, and reads it again unless that would throw away unsaved work. A document in a
    // background tab waits until it is shown: only then can its preview prove the file opens.
    /** Key order is not content: the desktop host and Studio may write the same scene in different orders. */
    const diskSignature = placementJsonSignature;
    const diskLabel = (entry: WorkspaceDocument) => entry.source.split(/[\\/]/u).pop() ?? entry.source;
    /** Disk contents the user chose to leave alone, so the same change does not ask twice. */
    const postponedDiskChanges = new Map<string, string>();
    /** Disk states already reported as unreadable or unopenable, so each is reported once. */
    const reportedDiskFailures = new Map<string, string>();
    let checkingDisk = false;
    /** Looks taken while Studio was briefly busy, such as loading the images of a tab just shown. */
    let busyDiskChecks = 0;
    const dismissDiskNotice = { id: "dismiss", label: "Dismiss", run: () => tabs?.notice() };
    const readDiskDocument = async (path: string): Promise<SceneAuthoringDocumentSpec> => {
      const response = await placementDesktopInvoke()!<PlacementDesktopSceneDocumentResponse>(
        DESKTOP_LOAD_SCENE_DOCUMENT_COMMAND,
        { sceneDocumentPath: path },
      );
      if (!isPlacementDesktopSceneDocumentResponse(response)) throw new Error("Invalid scene document response");
      return sceneWithPrefabLibraries(response);
    };
    /** Reading again replaces the document, so it waits for anything the user is in the middle of. */
    const canReloadFromDisk = () => canUseCommands() && !lightingControls?.ownsGesture() &&
      !pixelTool?.isOpen() && spatialWorkspace?.mode() !== "game";
    /**
     * Work a reload would throw away: the draft, and values typed but not applied. Inputs are
     * flushed first, as before a save, so a typed value counts.
     */
    const hasUnsavedWork = () => {
      if (canReloadFromDisk()) {
        documentSession?.finishEdit();
        if (
          spatialWorkspace?.flushCameraInput() === false || spatialWorkspace?.flushPropertyInput() === false ||
          lightingControls?.flushInput() === false
        ) return true;
      }
      return viewer.exportPatch() !== undefined || inspector.hasPendingEdits();
    };
    /** Replaces the document on screen with its file. Throws, with the open document as it was, when the file cannot be shown. */
    const reloadDocumentFromDisk = async (entry: WorkspaceDocument, value: SceneAuthoringDocumentSpec): Promise<void> => {
      const baseline = entry.document;
      switching = true;
      root.inert = true;
      try {
        // What can be checked without touching the open document is checked first. Applying the
        // scene to the preview can still fail; rebaseDocument puts the open document back then.
        resolvePlacementWorkspaceDocument(value);
        await prepareFlatDocumentTextures([
          ...[...documents.values()].filter((other) => other !== entry).map((other) => {
            const patch = other.viewer.exportPatch();
            return patch ? mergeScenePlacementPatch(other.document, patch).document : other.document;
          }),
          value,
        ]);
        const desktop = (window as PlacementViewerWindow).ferrumPlacementViewerDesktop;
        await loadModels(value, desktop ? (desktop.assetFolderModels ?? []) : undefined);
        await spatialWorkspace?.ensureModels(value);
        if (entry !== activeDocument || entry.document !== baseline)
          throw new Error("The document changed while its file was being read");
        const prefab = interaction.prefabEdit;
        const prefabVariant = interaction.prefabVariantEdit;
        switching = false;
        rebaseDocument(entry, value, true);
        // Someone editing a prefab asked an agent to change it; keep them on that prefab and variant.
        if (prefab !== undefined && viewer.state().selectedInstanceIds.length === 0 && placementPrefabEditable(viewer.state(), prefab)) {
          interaction.prefabEdit = prefab;
          interaction.prefabVariantEdit = prefabVariant;
        }
        postponedDiskChanges.delete(entry.key);
        reportedDiskFailures.delete(entry.key);
        setState(viewer.state());
      } finally {
        switching = false;
        root.inert = false;
        refreshWorkspaceAvailability?.();
      }
    };
    const checkDocumentsOnDisk = async (): Promise<void> => {
      if (!placementDesktopInvoke() || checkingDisk) return;
      const entry = activeDocument;
      const path = (window as PlacementViewerWindow).ferrumPlacementViewerDesktop?.sceneDocumentPath;
      if (path === undefined || !entry.saveEnabled || documentSession?.isSaving()) return;
      checkingDisk = true;
      const label = diskLabel(entry);
      /** Reports a failure once per disk state; the open document stays as it is. */
      const reportFailure = (state: string, text: PlacementWorkspaceNotice["text"]) => {
        if (reportedDiskFailures.get(entry.key) === state) return;
        reportedDiskFailures.set(entry.key, state);
        tabs?.notice({ kind: "warning", text, actions: [dismissDiskNotice] });
      };
      const reload = async (onDisk: SceneAuthoringDocumentSpec, state: string) => {
        try {
          await reloadDocumentFromDisk(entry, onDisk);
          tabs?.notice({
            kind: "info",
            text: uiMessage("{0} changed outside Studio and was read again.", label),
            actions: [dismissDiskNotice],
          });
        } catch (error) {
          if (entry === activeDocument)
            reportFailure(state, uiMessage("{0} changed outside Studio but cannot be opened: {1}", label, placementErrorMessage(error)));
        }
      };
      try {
        const baseline = entry.document;
        let onDisk: SceneAuthoringDocumentSpec;
        try {
          onDisk = await readDiskDocument(path);
        } catch (error) {
          // Half written, or no longer a scene: the next look retries.
          if (entry === activeDocument)
            reportFailure(`unreadable:${placementErrorMessage(error)}`,
              uiMessage("{0} on disk cannot be read: {1}", label, placementErrorMessage(error)));
          return;
        }
        // A save, a tab change or a close that finished during the read makes this answer stale.
        if (entry !== activeDocument || entry.document !== baseline || documentSession?.isSaving()) return;
        const json = diskSignature(onDisk);
        if (json === diskSignature(entry.document)) {
          postponedDiskChanges.delete(entry.key);
          reportedDiskFailures.delete(entry.key);
          return;
        }
        if (postponedDiskChanges.get(entry.key) === json || reportedDiskFailures.get(entry.key) === json) return;
        const unsaved = hasUnsavedWork();
        if (!unsaved && canReloadFromDisk()) {
          busyDiskChecks = 0;
          await reload(onDisk, json);
          return;
        }
        // Nothing to lose, only busy: most of that passes in a moment, so look again before asking.
        if (!unsaved && busyDiskChecks < 20) {
          busyDiskChecks += 1;
          window.setTimeout(() => void checkDocumentsOnDisk(), 250);
          return;
        }
        busyDiskChecks = 0;
        tabs?.notice({
          kind: "warning",
          text: unsaved
            ? uiMessage("{0} changed outside Studio. Reading it again discards your unsaved changes; until then it cannot be saved.", label)
            : uiMessage("{0} changed outside Studio.", label),
          actions: [
            {
              id: "reload",
              label: "Read Again",
              run: () => {
                if (entry !== activeDocument || !canReloadFromDisk()) return;
                tabs?.notice();
                // The file as it is now, not as it was when the notice was drawn.
                void readDiskDocument(path).then(
                  (current) => reload(current, diskSignature(current)),
                  (error: unknown) => reportFailure(`unreadable:${placementErrorMessage(error)}`,
                    uiMessage("{0} on disk cannot be read: {1}", label, placementErrorMessage(error))),
                );
              },
            },
            {
              id: "later",
              label: "Later",
              run: () => {
                postponedDiskChanges.set(entry.key, json);
                tabs?.notice();
              },
            },
          ],
        });
      } finally {
        checkingDisk = false;
      }
    };
    // The notice is about the document on screen: another tab gets its own look, a closed one is forgotten.
    documentShown = () => {
      tabs?.notice();
      busyDiskChecks = 0;
      void checkDocumentsOnDisk();
    };
    forgetDiskDocument = (key) => {
      postponedDiskChanges.delete(key);
      reportedDiskFailures.delete(key);
    };
    window.addEventListener("focus", () => void checkDocumentsOnDisk());
    window.document.addEventListener("visibilitychange", () => {
      if (window.document.visibilityState === "visible") void checkDocumentsOnDisk();
    });
    (window as PlacementViewerWindow).ferrumPlacementViewerCheckDisk = checkDocumentsOnDisk;

    function restoreInspectorProperty(control: InspectorPropertyControl, prepare: () => InspectorResetPlan) {
      if (!root || root.inert || switching || documentSession?.isSaving() || pixelTool?.isOpen() || spatialWorkspace?.mode() === "game" || spatialWorkspace?.ownsGesture() || lightingControls?.ownsGesture() || currentPlacementTool()?.dragging || viewer.historyState().transactionLabel !== undefined || control.disabled || !inspector.element.contains(control))
        throw new Error("Finish the current edit before restoring properties");
      documentSession?.finishEdit();
      const plan = prepare();
      if (plan.kind === "transform") setState(viewer.updateInstanceTransforms(plan.updates));
      else if (plan.kind === "layers") setState(viewer.updateInstanceRenderLayers(plan.updates));
      else if (plan.kind === "components") setState(viewer.updateInstanceComponents(plan.id, plan.components));
      else control.dispatchEvent(new Event("change", {bubbles:true}));
    }
    function createDocumentInspector(
      entry: WorkspaceDocument,
      layerView?: PlacementLayerViewState,
    ): PlacementInspector {
      const next = createPlacementInspector(entry.resolved, {
        saveEnabled: entry.saveEnabled,
        assetProvider: currentAssetProvider,
        sourceDocument: entry.source,
        baselineDocument: entry.document,
        signal: entry.lifetime.signal,
        layerView,
        document: () => entry.viewer.exportPatch() ? mergeScenePlacementPatch(entry.document, entry.viewer.exportPatch()!).document : entry.document,
        restoreProperty: restoreInspectorProperty,
        interaction: () => interaction,
      });
      next.element.hidden = true;
      shell.debugRoot.before(next.element);
      installPlacementSelection(next.element, viewer, setState);
      installPlacementTransformControls(
        next.element,
        viewer,
        interaction,
        setState,
        {
          saveDraft: async () => {
            await (
              window as PlacementViewerWindow
            ).ferrumPlacementViewerSaveDraft?.();
          },
        },
      );
      installPlacementEditControls(
        next.element,
        viewer,
        interaction,
        currentAssetProvider,
        setState,
        currentComponentSource,
        prefabLibraryHooks,
      );
      installPlacementComponentControls(next.element, viewer, interaction, setState, currentComponentSource, currentDefinitionSource, currentVariantSource, currentAssetProvider);
      return next;
    }
    function applyDocumentPreview(entry: WorkspaceDocument) {
      const patch = entry.viewer.exportPatch();
      const next =
        patch
          ? mergeScenePlacementPatch(entry.document, patch).document
          : entry.document;
      applyWorkspacePreview(next, entry.registry);
    }
    function applyWorkspacePreview(
      next: SceneAuthoringDocumentSpec,
      registry: ReturnType<typeof createSceneInstanceHandleRegistry>,
    ) {
      workspacePreview.apply(next, registry);
    }
    async function prepareFlatDocumentTextures(scenes: SceneAuthoringDocumentSpec[]) {
      return serializeRuntimeTextures(async () => {
        const roles = placementFlatTextureRoles(scenes);
        const nextOptions = placementFlatTextureOptions([...runtimeLoadedTextures.keys()], roles, undefined, name => runtimeEngine.textureId(name));
        const changed = Object.fromEntries([...runtimeLoadedTextures].filter(([name]) => nextOptions[name]?.colorSpace !== runtimeTextureOptions[name]?.colorSpace));
        if (Object.keys(changed).length)
          await assetLoading.run("Loading Lighting Textures", (signal, progress) => runtimeEngine.loadAssets({
            textures: changed,
            textureOptions: placementFlatTextureOptions(Object.keys(changed), roles, signal, name => runtimeEngine.textureId(name)),
          }, progress));
        Object.assign(runtimeTextureOptions, nextOptions);
        runtimeTextureRoles = roles;
      });
    }
    function applyNativeWorkspacePreview(
      next: SceneAuthoringDocumentSpec,
      registry: ReturnType<typeof createSceneInstanceHandleRegistry>,
    ) {
      runtimeApplyRevision++;
      appliedRuntimeVariables = undefined;
      if (next.componentTemplates !== undefined || next.physics || next.lighting?.profile === "lit" || next.spatial || next.gameplay || next.variables?.length) {
        appliedRuntimeVariables = applyDataSceneAuthoringDocument(
          runtimeEngine,
          next.spatial
            ? placementSpatialRuntimeDocument(next, spatialWorkspace?.mode() === "game")
            : placementRuntimeSceneDocument(next),
          {
            instanceHandleRegistry: registry,
            missingBehavior: "ignore",
            spatialModelPreparer,
            flatLightingPreparer: gridRenderer,
          },
        ).variables;
        configureVillageActor(runtimeEngine, next);
        configureGardenActor(runtimeEngine, next);
        return;
      }
      const nextResolved = resolvePlacementWorkspaceDocument(placementRuntimeSceneDocument(next));
      const target = createDataSceneRuntimeTarget(runtimeEngine, {
        activateDataScene: false,
      });
      // Empty documents must also reset the native scene.
      runtimeEngine.useDataScene();
      registry.clear();
      applySceneBehaviorRecipes(
        runtimeEngine,
        target,
        nextResolved.sceneComposition,
        nextResolved.behaviorRecipes,
        {
          instanceHandleRegistry: registry,
          requireExplicitInstanceIds: true,
          missingBehavior: "ignore",
          path: "placementViewer.workspace.apply",
        },
      );
    }
    function activateDocument(key: string, refresh = false, revert?: () => void) {
      const next = documents.get(key);
      if (
        !next ||
        (!refresh &&
          (documentSession?.isSaving() || switching || next === activeDocument))
      )
        return false;
      if (documentSession?.isFinishingPointerEdit()) return false;
      if (spatialWorkspace?.cancel() === false)
        throw new Error(
          "Finish or cancel the current spatial edit before switching documents",
        );
      documentSession?.finishEdit();
      if (viewer.historyState().transactionLabel !== undefined)
        throw new Error(
          "Finish or cancel the current edit before switching documents",
        );
      if (lightingControls?.flushInput() === false) return false;
      selectionTools?.cancel();
      transformGizmo?.cancel();
      if (spatialWorkspace?.suspend() === false)
        throw new Error(
          "Finish or cancel the current spatial edit before switching documents",
        );
      viewportNavigation?.cancelGesture();
      activeDocument.camera = scenePresentation?.editingCamera(activeDocument.key) ?? viewportNavigation?.snapshot();
      activeDocument.snap = {
        enabled: interaction.enabled,
        gridSize: interaction.gridSize,
      };
      activeDocument.desktop = structuredClone(
        (window as PlacementViewerWindow).ferrumPlacementViewerDesktop,
      );
      const previous = activeDocument;
      try {
        applyDocumentPreview(next);
      } catch (error) {
        // A rebase put new content on this same entry; it goes back before the old preview does.
        revert?.();
        applyDocumentPreview(previous);
        viewportNavigation?.restore(previous.camera);
        spatialWorkspace?.activate(previous.key, previous.inspector.element);
        throw error;
      }
      cancelPlacementPendingHandoff();
      previous.inspector.element.hidden = true;
      activeDocument = next;
      // A prefab id means nothing in another scene, even when both scenes use the same name.
      interaction.prefabEdit = undefined;
      assetDocumentKey = next.key;
      currentViewer = next.viewer;
      inspector = next.inspector;
      sourceDocument = next.source;
      savedDocument = next.document;
      saveEnabled = next.saveEnabled;
      chromeOptions.sourceDocument = sourceDocument;
      chromeOptions.saveEnabled = saveEnabled;
      (window as PlacementViewerWindow).ferrumPlacementViewerDesktop =
        structuredClone(next.desktop);
      (window as PlacementViewerWindow).ferrumPlacementViewerSaveEnabled =
        saveEnabled;
      previewAssetProvider = createPlacementPreviewAssetProvider();
      previewAssetSignature = placementPreviewAssetSignature();
      boundsById.clear();
      for (const [id, bounds] of placementBoundsById(next.resolved))
        boundsById.set(id, bounds);
      Object.assign(interaction, next.snap, {
        dragging: false,
        pendingAdd: undefined,
        pendingAddPreview: undefined,
      });
      inspector.element.hidden = false;
      layout.sync();
      tabs?.report();
      window.dispatchEvent(new Event("ferrum-placement-desktop-statechange"));
      publishPlacementSavedDocument(savedDocument);
      viewportNavigation?.restore(next.camera);
      spatialWorkspace?.activate(next.key, inspector.element);
      if (isGardenScene(next.document) && !next.camera) viewportNavigation?.fitScene();
      return true;
    }
    /**
     * Puts an open document on a new saved baseline: after its own save, or after its file changed
     * outside Studio. The draft and Undo history end here; selection, locks, layer view and camera
     * carry over for whatever still exists.
     *
     * After a save the preview already shows this content, so the swap cannot fail. A file from
     * outside can name a texture Studio has not loaded; `revertOnFailure` then puts the open document
     * back as it was and throws.
     */
    function rebaseDocument(entry: WorkspaceDocument, committedDocument: SceneAuthoringDocumentSpec, revertOnFailure = false) {
      const resolvedDocument = resolvePlacementWorkspaceDocument(committedDocument);
      const editState = entry.viewer.state();
      const nextViewer = createScenePlacementViewer({
        document: committedDocument,
        viewport: editState.viewport,
        instanceHandleRegistry: entry.registry,
        validateDraft: (state) => {
          if (!assetBatchEditing) {
            spatialWorkspace?.sync(state);
            lightingControls?.sync(state);
          }
        },
      });
      const present = new Set(nextViewer.state().instances.map((instance) => instance.instanceId));
      nextViewer.selectInstances(editState.selectedInstanceIds.filter((id) => present.has(id)));
      nextViewer.setInstancesLocked(
        (editState.individuallyLockedInstanceIds ?? editState.lockedInstanceIds).filter((id) => present.has(id)),
        true,
      );
      if (editState.layerEditing) nextViewer.setLayerEditing(editState.layerEditing);
      const previous = {
        document: entry.document,
        resolved: entry.resolved,
        viewer: entry.viewer,
        inspector: entry.inspector,
        lifetime: entry.lifetime,
      };
      const retire = () => {
        previous.lifetime.abort();
        previous.inspector.element.remove();
      };
      const keepPrevious = revertOnFailure && entry === activeDocument;
      entry.document = committedDocument;
      entry.resolved = resolvedDocument;
      if (!keepPrevious) retire();
      entry.lifetime = new AbortController();
      entry.viewer = nextViewer;
      entry.inspector = createDocumentInspector(entry, previous.inspector.layerView());
      if (entry !== activeDocument) {
        syncTabs();
        return;
      }
      if (!keepPrevious) {
        activateDocument(entry.key, true);
        return;
      }
      let reverted = false;
      const revert = () => {
        if (reverted) return;
        reverted = true;
        entry.lifetime.abort();
        entry.inspector.element.remove();
        Object.assign(entry, previous);
      };
      let activated = false;
      try {
        activated = activateDocument(entry.key, true, revert);
      } catch (error) {
        revert();
        throw error;
      }
      if (!activated) {
        revert();
        throw new Error("Finish or cancel the current edit before reading the file again");
      }
      retire();
    }
    async function openDocument(
      key: string,
      source: string,
      value: unknown,
      canSave: boolean,
      desktop?: PlacementViewerDesktopState,
    ) {
      if (documents.has(key)) {
        switching = false;
        if (!activateDocument(key) && key !== activeDocument.key)
          throw new Error(
            "Wait for the current pointer edit before opening a document",
          );
        return;
      }
      assertPlacementWorkspaceCanOpen(documents.size);
      normalTool?.assertDocumentAssets(
        value as SceneAuthoringDocumentSpec,
        key,
        desktop?.enabled ? desktop.projectPath : undefined,
      );
      asepriteTool?.assertDocumentAssets(
        value as SceneAuthoringDocumentSpec,
        key,
        desktop?.enabled ? desktop.projectPath : undefined,
      );
      tileTool?.assertDocumentAssets(value as SceneAuthoringDocumentSpec, key, desktop?.enabled ? desktop.projectPath : undefined);
      pixelTool?.assertDocumentAssets(value as SceneAuthoringDocumentSpec, key, desktop?.enabled ? desktop.projectPath : undefined);
      normalProjectAssets?.assertDocumentAssets(
        value as SceneAuthoringDocumentSpec,
        key,
        desktop?.enabled ? desktop.projectPath : undefined,
      );
      const nextResolved = resolvePlacementWorkspaceDocument(value);
      if (await ensureBundledExampleAssets(value as SceneAuthoringDocumentSpec)) {
        await reloadPlacementRuntimeAssets();
        if (
          runtimeAssetReadySignature !==
          placementRuntimeAssetSignature(placementRuntimeTextureManifest())
        )
          throw new Error("Example textures are not ready; retry opening the document");
        previewAssetProvider = createPlacementPreviewAssetProvider();
        previewAssetSignature = placementPreviewAssetSignature();
      }
      await prepareFlatDocumentTextures([
        ...[...documents.values()].map(entry => {
          const patch = entry.viewer.exportPatch();
          return patch ? mergeScenePlacementPatch(entry.document, patch).document : entry.document;
        }),
        value as SceneAuthoringDocumentSpec,
      ]);
      await loadModels(
        value as SceneAuthoringDocumentSpec,
        desktop ? (desktop.assetFolderModels ?? []) : undefined,
      );
      await spatialWorkspace?.ensureModels(value as SceneAuthoringDocumentSpec);
      const nextRegistry = createSceneInstanceHandleRegistry({
        entityExists: (handle) => runtimeEngine.gameplayEntityExists(handle),
      });
      const nextViewer = createScenePlacementViewer({
        document: value as SceneAuthoringDocumentSpec,
        viewport: viewer.state().viewport,
        selectedInstanceId:
          (value as SceneAuthoringDocumentSpec).gameplay?.primaryActor ??
          firstActorInstance(nextResolved) ??
          nextResolved.bindingPlan?.instances[0]?.id,
        instanceHandleRegistry: nextRegistry,
        validateDraft: (state) => {
          if (!assetBatchEditing) {
            spatialWorkspace?.sync(state);
            lightingControls?.sync(state);
          }
        },
      });
      // Validation above guarantees this is the original scene-authoring envelope.
      const next: WorkspaceDocument = {
        key,
        source,
        document: value as SceneAuthoringDocumentSpec,
        resolved: nextResolved,
        viewer: nextViewer,
        registry: nextRegistry,
        inspector,
        lifetime: new AbortController(),
        saveEnabled: canSave,
        dirty: false,
        desktop,
        snap: { enabled: false, gridSize: DEFAULT_SNAP_GRID_SIZE },
      };
      if (isGardenScene(value as SceneAuthoringDocumentSpec)) nextViewer.setInstancesLocked(nextViewer.state().instances.filter(instance => instance.instanceId.startsWith("ground.")).map(instance => instance.instanceId), true);
      next.inspector = createDocumentInspector(next);
      documents.set(key, next);
      try {
        switching = false;
        if (!activateDocument(key))
          throw new Error(
            "Wait for the current pointer edit before opening a document",
          );
      } catch (error) {
        documents.delete(key);
        scenePresentation?.forget(key);
        next.lifetime.abort();
        next.inspector.element.remove();
        syncTabs();
        throw error;
      }
    }
    setState(viewer.state());

    runtime.start();
  } catch (error) {
    assetLoading.destroy();
    shell.destroy();
    gridRenderer?.destroy();
    renderRuntimeDemoError(error, {
      title: STUDIO_TITLE,
      diagnosticReport,
    });
    appendPlacementStartupRecovery(error);
  }
}

/** A failed or cancelled start keeps a way out: retry the same address or start without it. */
function appendPlacementStartupRecovery(error: unknown): void {
  const page = document.querySelector<HTMLElement>(".demo-error-shell");
  if (!page) return;
  const recovery = document.createElement("div");
  recovery.className = "placement-startup-recovery";
  if (error instanceof DOMException && error.name === "AbortError") {
    const note = document.createElement("p");
    setUiText(note, "Opening was cancelled while loading assets.");
    page.insertBefore(note, page.querySelector(":scope > dl"));
  }
  const retry = document.createElement("button");
  retry.type = "button";
  retry.dataset.placementStartupAction = "retry";
  setUiText(retry, "Try Again");
  retry.addEventListener("click", () => window.location.reload());
  const fresh = document.createElement("button");
  fresh.type = "button";
  fresh.dataset.placementStartupAction = "default-scene";
  setUiText(fresh, studioBuild.examples ? "Open Default Scene" : "Open New Scene");
  fresh.addEventListener("click", () => {
    const url = new URL(window.location.href);
    for (const name of [...DESKTOP_PROJECT_QUERY_PARAMS, ...DESKTOP_SCENE_DOCUMENT_QUERY_PARAMS, "scene"])
      url.searchParams.delete(name);
    window.location.assign(url.toString());
  });
  recovery.append(retry, fresh);
  page.append(recovery);
}

function resolvePlacementWorkspaceDocument(
  value: unknown,
): ResolvedSceneAuthoringDocument {
  return resolvePlacementSceneDocument(value, {
    path: "placementViewer.document",
    validateBindings: true,
    missingBehavior: "ignore",
  });
}

function placementSceneDocumentUrl(): string {
  return resolvePlacementStartupScene(new URLSearchParams(window.location.search).get("scene")).url;
}

/** An example address (`?scene=village`) opened in a build without examples starts a new scene. */
function placementExampleSceneUnavailable(): boolean {
  return resolvePlacementStartupScene(new URLSearchParams(window.location.search).get("scene")).exampleUnavailable;
}

/**
 * Loads the assets of a bundled example document and returns whether it is one. Builds without
 * examples reject such a document up front with the reason, instead of a 404 or a missing-texture
 * error: the example assets ship only with the web Studio demo.
 */
async function ensureBundledExampleAssets(document: SceneAuthoringDocumentSpec): Promise<boolean> {
  const example = isVillageScene(document) || isGardenScene(document);
  if (example && !studioBuild.examples)
    throw new Error("This scene uses a bundled Studio example. Example assets ship only with the web Studio demo.");
  await ensureVillageAssets(document);
  await ensureGardenAssets(document);
  return example;
}

function placementMassAuthoringEnabled(): boolean {
  return (
    new URLSearchParams(window.location.search).get("massAuthoring") === "true"
  );
}

function placementDesktopProjectPath(): string | undefined {
  const params = new URLSearchParams(window.location.search);
  for (const name of DESKTOP_PROJECT_QUERY_PARAMS) {
    const value = params.get(name)?.trim();
    if (value !== undefined && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

function placementDesktopSceneDocumentPath(): string | undefined {
  const params = new URLSearchParams(window.location.search);
  for (const name of DESKTOP_SCENE_DOCUMENT_QUERY_PARAMS) {
    const value = params.get(name)?.trim();
    if (value !== undefined && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

function createPlacementMassAuthoringDocument(
  document: SceneAuthoringDocumentSpec,
): SceneAuthoringDocumentSpec {
  const composition = document.sceneComposition;
  const fragments = composition.fragments ?? {};
  const mainFragment = fragments.main ?? {};
  const instances = [...(mainFragment.instances ?? [])];
  const existingIds = new Set(instances.map((instance) => instance.id));
  for (let index = 0; index < MASS_AUTHORING_INSTANCE_COUNT; index += 1) {
    const id = `mass_crate_${index.toString().padStart(4, "0")}`;
    if (existingIds.has(id)) {
      continue;
    }
    const column = index % MASS_AUTHORING_COLUMNS;
    const row = Math.floor(index / MASS_AUTHORING_COLUMNS);
    instances.push({
      id,
      prefab: "crate",
      x: MASS_AUTHORING_START_X + column * MASS_AUTHORING_STEP_X,
      y: MASS_AUTHORING_START_Y + row * MASS_AUTHORING_STEP_Y,
    });
  }
  return {
    ...document,
    sceneComposition: {
      ...composition,
      fragments: {
        ...fragments,
        main: {
          ...mainFragment,
          instances,
        },
      },
    },
  };
}

function createPlacementOverlay(
  stage: HTMLElement,
  boundsById: ReadonlyMap<string, PlacementInstanceBounds>,
  assetProvider: PlacementAssetProviderGetter,
  showColliderBounds: () => boolean,
): PlacementOverlay {
  const element = document.createElement("div");
  const positionLayer = document.createElement("div");
  const draftLayer = document.createElement("div");
  const selection = document.createElement("div");
  const colliderOverlay = document.createElement("div");
  const colliderLabel = document.createElement("div");
  const colliderOffsetHandle = document.createElement("button");
  element.className = "placement-overlay";
  positionLayer.className = "placement-position-layer";
  draftLayer.className = "placement-draft-layer";
  selection.className = "placement-selection";
  colliderOverlay.className = "placement-collider-overlay";
  colliderLabel.className = "placement-collider-caption";
  setUiText(colliderLabel, "Collision Bounds");
  // Each edge line and corner resizes; the bottom-right corner stays first in document order.
  const resizeHandles = PLACEMENT_RESIZE_DIRECTIONS.map((direction) => {
    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "placement-resize-handle";
    handle.dataset.placementResizeHandle = direction;
    setUiAttribute(handle, "aria-label", "Resize selected object");
    setUiAttribute(
      handle,
      "title",
      direction.length === 1
        ? "Drag edge to resize visual and collider"
        : "Drag corner to resize visual and collider",
    );
    return handle;
  });
  colliderOffsetHandle.type = "button";
  colliderOffsetHandle.className = "placement-collider-offset-handle";
  colliderOffsetHandle.dataset.placementColliderOffsetHandle = "true";
  setUiAttribute(colliderOffsetHandle, "aria-label", "Move collider offset");
  setUiAttribute(colliderOffsetHandle, "title", "Drag to move collision bounds");
  colliderOffsetHandle.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12M5 5l3-3 3 3M5 11l3 3 3-3M5 5 2 8l3 3M11 5l3 3-3 3"/></svg>';
  colliderOverlay.append(colliderLabel, colliderOffsetHandle);
  selection.append(...resizeHandles);
  element.append(positionLayer, draftLayer, colliderOverlay, selection);
  stage.append(element);

  return {
    element,
    selection,
    selectionBounds: () => selection.dataset.visible === "true" ? selection.getBoundingClientRect() : undefined,
    setState(state, interaction) {
      renderPlacementPositionMarkers(positionLayer, state);
      renderPlacementDraftMarkers(
        draftLayer,
        state,
        boundsById,
        interaction,
        assetProvider(),
      );
      const selected = state.selected;
      if (selected === undefined) {
        selection.dataset.visible = "false";
        selection.dataset.resizable = "false";
        colliderOverlay.dataset.visible = "false";
        return;
      }
      const bounds = placementBoundsForInstance(selected, boundsById);
      if (bounds === undefined) {
        selection.dataset.visible = "false";
        selection.dataset.resizable = "false";
        colliderOverlay.dataset.visible = "false";
        return;
      }
      selection.dataset.visible = "true";
      selection.dataset.locked = String(
        state.lockedInstanceIds.includes(selected.instanceId),
      );
      positionPlacementVisual(selection, selected, state, bounds);
      const resizeKind = placementResizeKindForInstance(selected);
      selection.dataset.resizable = String(
        resizeKind !== undefined &&
          state.selectedInstanceIds.length === 1 &&
          !hasLockedSelection(state),
      );
      if (resizeKind === undefined) {
        delete selection.dataset.resizeKind;
      } else {
        selection.dataset.resizeKind = resizeKind;
      }
      if (showColliderBounds()) updatePlacementColliderOverlay(colliderOverlay, state, selected);
      else { colliderOverlay.dataset.visible = "false"; colliderOverlay.dataset.offsetDraggable = "false"; }
      if (state.selectedInstanceIds.length !== 1 || hasLockedSelection(state))
        colliderOverlay.dataset.offsetDraggable = "false";
    },
  };
}

function positionPlacementVisual(
  element: HTMLElement,
  instance: ScenePlacementViewerInstance,
  state: ScenePlacementViewerState,
  bounds: PlacementInstanceBounds,
): void {
  const geometry =
    instance.visual === undefined
      ? {
          ...instance.transform,
          width: bounds.width * instance.transform.scale,
          height: bounds.height * instance.transform.scale,
        }
      : scenePlacementVisualGeometry(instance.visual, instance.transform);
  const topLeft = worldToSceneScreen(state.viewport, {
    x: geometry.x - geometry.width * 0.5,
    y: geometry.y - geometry.height * 0.5,
  });
  element.style.transformOrigin = "center";
  element.style.transform = `translate(${topLeft.x.toFixed(2)}px, ${topLeft.y.toFixed(2)}px) rotate(${geometry.rotationRadians}rad)`;
  element.style.width = `${(geometry.width * state.viewport.zoom).toFixed(2)}px`;
  element.style.height = `${(geometry.height * state.viewport.zoom).toFixed(2)}px`;
}

function placementResizeKindForInstance(
  selected: ScenePlacementViewerInstance | undefined,
): "rect" | "circle" | undefined {
  const visual = selected?.visual;
  if (visual?.kind !== "primitive") {
    return undefined;
  }
  return visual.shape === "rect" || visual.shape === "circle"
    ? visual.shape
    : undefined;
}

function updatePlacementColliderOverlay(
  element: HTMLElement,
  state: ScenePlacementViewerState,
  selected: ScenePlacementViewerInstance,
): void {
  const collider = selected.collider;
  if (collider === undefined || collider.type === "none") {
    element.dataset.visible = "false";
    element.dataset.offsetDraggable = "false";
    return;
  }
  const bounds = placementColliderOverlayBounds(selected);
  if (bounds === undefined) {
    element.dataset.visible = "false";
    element.dataset.offsetDraggable = "false";
    return;
  }
  const topLeft = worldToSceneScreen(state.viewport, {
    x: bounds.x - bounds.width * 0.5,
    y: bounds.y - bounds.height * 0.5,
  });
  element.dataset.visible = "true";
  element.dataset.colliderType = collider.type;
  element.dataset.offsetDraggable = "true";
  element.style.transform = `translate(${topLeft.x.toFixed(2)}px, ${topLeft.y.toFixed(2)}px)`;
  element.style.width = `${(bounds.width * state.viewport.zoom).toFixed(2)}px`;
  element.style.height = `${(bounds.height * state.viewport.zoom).toFixed(2)}px`;
}

function placementColliderOverlayBounds(
  selected: ScenePlacementViewerInstance,
): { x: number; y: number; width: number; height: number } | undefined {
  const collider = selected.collider;
  if (collider === undefined || collider.type === "none") {
    return undefined;
  }
  const offsetX = collider.offsetX * selected.transform.scale;
  const offsetY = collider.offsetY * selected.transform.scale;
  const x = selected.transform.x + offsetX;
  const y = selected.transform.y + offsetY;
  switch (collider.type) {
    case "aabb":
    case "orientedBox":
      return {
        x,
        y,
        width: collider.halfWidth * 2 * selected.transform.scale,
        height: collider.halfHeight * 2 * selected.transform.scale,
      };
    case "circle":
      return {
        x,
        y,
        width: collider.radius * 2 * selected.transform.scale,
        height: collider.radius * 2 * selected.transform.scale,
      };
    case "capsule": {
      const minX = Math.min(collider.startX, collider.endX) - collider.radius;
      const maxX = Math.max(collider.startX, collider.endX) + collider.radius;
      const minY = Math.min(collider.startY, collider.endY) - collider.radius;
      const maxY = Math.max(collider.startY, collider.endY) + collider.radius;
      return {
        x,
        y,
        width: Math.max(1, maxX - minX) * selected.transform.scale,
        height: Math.max(1, maxY - minY) * selected.transform.scale,
      };
    }
    case "convexPolygon": {
      const xs = collider.vertices.map((vertex) => vertex.x);
      const ys = collider.vertices.map((vertex) => vertex.y);
      return {
        x,
        y,
        width:
          Math.max(1, Math.max(...xs) - Math.min(...xs)) *
          selected.transform.scale,
        height:
          Math.max(1, Math.max(...ys) - Math.min(...ys)) *
          selected.transform.scale,
      };
    }
  }
}

/** Instances without components have no visual: mark the position where the game places them. */
interface PlacementPositionMarkerNode {
  element: HTMLElement;
  transform: string;
  selected: string;
}

const placementPositionMarkerNodes = new WeakMap<HTMLElement, Map<string, PlacementPositionMarkerNode>>();

/**
 * Runs on every state publish, including each hover and drag frame, so it keeps one node per
 * marker and only touches what changed.
 */
function renderPlacementPositionMarkers(
  layer: HTMLElement,
  state: ScenePlacementViewerState,
): void {
  const previous = placementPositionMarkerNodes.get(layer) ?? new Map<string, PlacementPositionMarkerNode>();
  const next = new Map<string, PlacementPositionMarkerNode>();
  const selected = new Set(state.selectedInstanceIds);
  let before: Element | null = layer.firstElementChild;
  for (const instance of placementPositionMarkerInstances(state)) {
    let node = previous.get(instance.instanceId);
    if (node === undefined) {
      const element = document.createElement("div");
      const label = document.createElement("span");
      element.className = "placement-position-marker";
      element.dataset.placementPositionMarker = instance.instanceId;
      label.textContent = instance.instanceId;
      element.append(label);
      node = { element, transform: "", selected: "" };
    }
    const point = worldToSceneScreen(state.viewport, instance.transform);
    const transform = `translate(${point.x.toFixed(2)}px, ${point.y.toFixed(2)}px)`;
    if (node.transform !== transform) {
      node.element.style.transform = transform;
      node.transform = transform;
    }
    const isSelected = String(selected.has(instance.instanceId));
    if (node.selected !== isSelected) {
      node.element.dataset.selected = isSelected;
      node.selected = isSelected;
    }
    if (node.element === before) {
      before = before.nextElementSibling;
    } else {
      layer.insertBefore(node.element, before);
    }
    next.set(instance.instanceId, node);
  }
  for (const [instanceId, node] of previous) {
    if (!next.has(instanceId)) node.element.remove();
  }
  placementPositionMarkerNodes.set(layer, next);
}

function placementPositionMarkerInstances(
  state: ScenePlacementViewerState,
): ScenePlacementViewerInstance[] {
  const hidden = new Set(state.layerEditing?.hiddenLayers ?? []);
  return state.instances.filter(
    (instance) => !instance.hasDataSceneComponents && !hidden.has(instance.transform.layer),
  );
}

/**
 * Picks the topmost unlocked position marker within a few pixels of a canvas point. Locked markers
 * stay visible but, like locked objects, cannot be clicked.
 */
function placementPositionMarkerAtScreen(
  state: ScenePlacementViewerState,
  point: { x: number; y: number },
): { instanceId: string } | undefined {
  const locked = new Set(state.lockedInstanceIds);
  const markers = placementPositionMarkerInstances(state);
  for (let index = markers.length - 1; index >= 0; index -= 1) {
    const marker = markers[index]!;
    if (locked.has(marker.instanceId)) continue;
    const screen = worldToSceneScreen(state.viewport, marker.transform);
    if (Math.hypot(screen.x - point.x, screen.y - point.y) <= PLACEMENT_POSITION_MARKER_PICK_RADIUS)
      return { instanceId: marker.instanceId };
  }
  return undefined;
}

function renderPlacementDraftMarkers(
  layer: HTMLElement,
  state: ScenePlacementViewerState,
  boundsById: ReadonlyMap<string, PlacementInstanceBounds>,
  interaction: PlacementInteractionState,
  assetProvider: ScenePlacementAssetProvider,
): void {
  const draftIds = placementDraftVisibleInstanceIds(state);
  const pendingMarker = createPlacementPendingAddMarker(state, interaction);
  if (draftIds.size === 0 && pendingMarker === undefined) {
    layer.replaceChildren();
    return;
  }
  const markers: HTMLElement[] = [];
  for (const instance of state.instances) {
    if (!draftIds.has(instance.instanceId)) {
      continue;
    }
    const marker = createPlacementDraftMarker(
      instance,
      state,
      boundsById,
      assetProvider,
    );
    if (marker !== undefined) {
      markers.push(marker);
    }
  }
  if (pendingMarker !== undefined) {
    markers.push(pendingMarker);
  }
  layer.replaceChildren(...markers);
}

function placementDraftVisibleInstanceIds(
  state: ScenePlacementViewerState,
): Set<string> {
  const result = new Set<string>();
  for (const operation of state.draftPatch?.operations ?? []) {
    switch (operation.kind) {
      case "updateTransform":
        result.add(operation.instanceId);
        break;
      case "renameInstance":
        result.add(operation.nextInstanceId);
        break;
      case "addInstance":
        result.add(operation.instance.id ?? "");
        break;
      case "updateComponents":
      case "updateComponentOverrides":
      case "updateInstanceVariant":
        result.add(operation.instanceId);
        break;
      case "updateObjectDefinitionVariant": {
        // The operation names saved ids; the objects name the ids they have now.
        const renamed = state.draftPatch?.operations.find(
          (candidate) => candidate.kind === "renameObjectDefinition" && candidate.id === operation.id,
        );
        const id = renamed?.kind === "renameObjectDefinition" ? renamed.nextId : operation.id;
        const renamedVariant = state.draftPatch?.operations.find(
          (candidate) => candidate.kind === "renameObjectDefinitionVariant" && candidate.id === operation.id && candidate.variantId === operation.variantId,
        );
        const variantId = renamedVariant?.kind === "renameObjectDefinitionVariant" ? renamedVariant.nextVariantId : operation.variantId;
        for (const instance of state.instances)
          if (instance.prefab === id && instance.variant === variantId && !instance.ownsComponents) result.add(instance.instanceId);
        break;
      }
      case "updateObjectDefinition": {
        // The operation names the saved id; the objects name the id it has now.
        const renamed = state.draftPatch?.operations.find(
          (candidate) => candidate.kind === "renameObjectDefinition" && candidate.id === operation.id,
        );
        const id = renamed?.kind === "renameObjectDefinition" ? renamed.nextId : operation.id;
        for (const instance of state.instances)
          if (instance.prefab === id && !instance.ownsComponents) result.add(instance.instanceId);
        break;
      }
      case "removeInstance":
        break;
    }
  }
  result.delete("");
  return result;
}

function createPlacementDraftMarker(
  instance: ScenePlacementViewerInstance,
  state: ScenePlacementViewerState,
  boundsById: ReadonlyMap<string, PlacementInstanceBounds>,
  assetProvider: ScenePlacementAssetProvider,
): HTMLElement | undefined {
  const bounds = placementBoundsForInstance(instance, boundsById);
  if (bounds === undefined) {
    return undefined;
  }
  const marker = document.createElement("div");
  const label = document.createElement("div");
  marker.className = "placement-draft-marker";
  label.className = "placement-draft-label";
  setUiText(label, uiMessage("{0} draft", instance.instanceId));
  applyPlacementMarkerAssetPreview(marker, instance.visual, assetProvider);
  positionPlacementVisual(marker, instance, state, bounds);
  marker.append(label);
  return marker;
}

function createPlacementPendingAddMarker(
  state: ScenePlacementViewerState,
  interaction: PlacementInteractionState,
): HTMLElement | undefined {
  if (
    interaction.pendingAdd === undefined ||
    state.pointerWorld === undefined
  ) {
    return undefined;
  }
  const preview =
    interaction.pendingAddPreview?.action === interaction.pendingAdd
      ? interaction.pendingAddPreview
      : placementFallbackPendingAddPreview(interaction.pendingAdd);
  const topLeft = worldToSceneScreen(state.viewport, {
    x: state.pointerWorld.x - preview.width * 0.5,
    y: state.pointerWorld.y - preview.height * 0.5,
  });
  const marker = document.createElement("div");
  const label = document.createElement("div");
  marker.className = "placement-draft-marker placement-pending-add-marker";
  marker.dataset.placementPendingAdd = interaction.pendingAdd;
  applyPlacementPendingMarkerPreview(marker, preview);
  label.className = "placement-draft-label";
  setUiText(label, uiMessage("{0} preview", preview.label));
  marker.style.transform = `translate(${topLeft.x.toFixed(2)}px, ${topLeft.y.toFixed(2)}px) rotate(${preview.rotationRadians ?? 0}rad)`;
  marker.style.width = `${(preview.width * state.viewport.zoom).toFixed(2)}px`;
  marker.style.height = `${(preview.height * state.viewport.zoom).toFixed(2)}px`;
  marker.append(label);
  return marker;
}

/** The image of a sprite visual's asset, when the asset has one to show. */
function placementVisualThumbnailUrl(
  visual: ResolvedDataSceneObjectVisual | undefined,
  assetProvider: ScenePlacementAssetProvider,
): string | undefined {
  if (visual?.kind !== "sprite" || visual.texture.kind !== "asset") return undefined;
  const assetId = visual.texture.name ?? String(visual.texture.value);
  return assetProvider.resolveSpriteAsset(assetId)?.thumbnailUrl;
}

/** Whether a draft marker draws the object itself, not only its outline; see applyPlacementMarkerAssetPreview. */
function placementDraftMarkerDrawsVisual(
  visual: ResolvedDataSceneObjectVisual | undefined,
  assetProvider: ScenePlacementAssetProvider,
): boolean {
  return visual?.kind === "primitive" || placementVisualThumbnailUrl(visual, assetProvider) !== undefined;
}

/** What a visual draws, as a thumbnail: a sprite's frame, a primitive's shape and color, or the prefab icon. */
function showPlacementVisualThumbnail(
  node: HTMLElement,
  visual: ResolvedDataSceneObjectVisual | undefined,
  assetProvider: ScenePlacementAssetProvider,
): void {
  if (
    visual?.kind === "sprite" &&
    showPlacementThumbnail(node, placementVisualThumbnailUrl(visual, assetProvider), {
      uv: visual.frame,
      ...(visual.bounds.width > 0 && visual.bounds.height > 0
        ? { aspect: visual.bounds.width / visual.bounds.height }
        : {}),
    })
  )
    return;
  node.replaceChildren();
  if (visual?.kind === "primitive") {
    const shape = document.createElement("span");
    shape.className = "placement-visual-shape";
    shape.dataset.placementPrimitive = visual.shape;
    shape.style.setProperty("--placement-primitive-color", visual.color ?? "#ffffff");
    node.append(shape);
    return;
  }
  node.append(placementShapeIcon("prefab"));
}

function applyPlacementMarkerAssetPreview(
  marker: HTMLElement,
  visual: ResolvedDataSceneObjectVisual | undefined,
  assetProvider: ScenePlacementAssetProvider,
): void {
  if (visual?.kind === "primitive") {
    // Draft shapes are not in the runtime until saved: draw them with their own shape and color.
    // A primitive without a color renders white, so its draft does too.
    marker.dataset.placementPrimitive = visual.shape;
    marker.style.setProperty("--placement-primitive-color", visual.color ?? "#ffffff");
    return;
  }
  if (visual?.kind !== "sprite" || visual.texture.kind !== "asset") {
    return;
  }
  const assetId = visual.texture.name ?? String(visual.texture.value);
  const asset = assetProvider.resolveSpriteAsset(assetId);
  applyPlacementPendingMarkerPreview(marker, {
    action: "add-sprite",
    label: asset?.label ?? assetId,
    assetId,
    width: visual.bounds.width,
    height: visual.bounds.height,
    thumbnailUrl: asset?.thumbnailUrl,
    uv: visual.frame,
  });
  // The runtime multiplies a sprite's image by its tint (or color), so its draft does too.
  const tint = visual.tint ?? visual.color;
  if (tint !== undefined && asset?.thumbnailUrl !== undefined) {
    marker.dataset.placementTinted = "true";
    marker.style.setProperty("--placement-sprite-tint", normalizedPlacementColor(tint));
  }
}

function applyPlacementPendingMarkerPreview(
  marker: HTMLElement,
  preview: PlacementPendingAddPreview,
): void {
  marker.dataset.placementPreviewWidth = String(preview.width);
  marker.dataset.placementPreviewHeight = String(preview.height);
  const shape = PLACEMENT_PRIMITIVE_ADD_SHAPES[preview.action as keyof typeof PLACEMENT_PRIMITIVE_ADD_SHAPES];
  if (shape !== undefined) marker.dataset.placementPrimitive = shape;
  if (preview.assetId !== undefined) {
    marker.classList.add("placement-sprite-preview-marker");
    marker.dataset.placementAssetId = preview.assetId;
  }
  if (preview.frameId !== undefined) {
    marker.dataset.placementFrameId = preview.frameId;
  }
  if (preview.thumbnailUrl !== undefined) {
    marker.dataset.placementHasThumbnail = "true";
    // The tint layer masks with the same image, size and position as the background.
    const image = `url("${preview.thumbnailUrl}")`;
    marker.style.backgroundImage = image;
    marker.style.setProperty("--placement-sprite-image", image);
    if (preview.uv) {
      const { u0, v0, u1, v1 } = preview.uv,
        du = u1 - u0,
        dv = v1 - v0;
      if (du > 0 && dv > 0) {
        const size = `${100 / du}% ${100 / dv}%`;
        const position = `${du === 1 ? 0 : (100 * u0) / (1 - du)}% ${dv === 1 ? 0 : (100 * v0) / (1 - dv)}%`;
        marker.style.backgroundSize = size;
        marker.style.backgroundPosition = position;
        marker.style.setProperty("--placement-sprite-size", size);
        marker.style.setProperty("--placement-sprite-position", position);
      }
    }
  }
}

function createPlacementInspector(
  resolved: ResolvedSceneAuthoringDocument,
  options: PlacementInspectorOptions,
): PlacementInspector {
  const element = document.createElement("section");
  const title = document.createElement("h2");
  const list = document.createElement("div");
  const documentDetails = createPlacementDetailsList();
  const identityDetails = createPlacementDetailsList();
  const diagnosticDetails = createPlacementDetailsList();
  const visualDetails = createPlacementDetailsList();
  const colliderDetails = createPlacementDetailsList();
  const behaviorDetails = createPlacementDetailsList();
  const handoffDetails = createPlacementDetailsList();
  const controls = createPlacementTransformControls({
    saveEnabled: options.saveEnabled,
  });
  const editControls = createPlacementEditControls(
    resolved,
    options.assetProvider,
    options.signal,
  );
  const behaviorControls = createPlacementBehaviorBindingControls(resolved);
  let prefabDefinition: PlacementPrefabEditTarget | undefined;
  let shownPrefabEdit: string | undefined;
  const prefabPanel = createPlacementPrefabPanel();
  const componentControls = createPlacementComponentControls({
    visualDetails,
    colliderDetails,
    placeableImage: editControls.placeableImage,
    prefabEdit: () => prefabDefinition,
  });
  const documentControls = createPlacementDocumentControls(
    options.sourceDocument,
  );
  const migrationReport = createPlacementMigrationReport();
  const handoffControls = createPlacementHandoffControls({
    document: options.document,
    signal: options.signal,
    saveEnabled: options.saveEnabled,
    assetProvider: options.assetProvider,
  });
  const storageSummary = document.createElement("section"), storageTarget = document.createElement("p"), storageStatus = document.createElement("output"), storageHint = document.createElement("p"), storageReview = document.createElement("button");
  storageSummary.className = "placement-document-summary"; storageSummary.dataset.placementDocumentSummary = "true";
  storageStatus.setAttribute("role", "status"); storageReview.type = "button";
  setUiText(storageReview, "Review and Export");
  storageReview.addEventListener("click", () => revealHandoff());
  storageSummary.append(storageTarget, storageStatus, storageHint, storageReview);
  const rows = {
    source: appendRow(documentDetails, "source"),
    project: appendRow(documentDetails, "project"),
    handoff: appendRow(documentDetails, "handoff"),
    assetFolder: appendRow(documentDetails, "asset folder"),
    saveMode: appendRow(documentDetails, "save"),
    selected: appendRow(identityDetails, "selected"),
    hovered: appendRow(diagnosticDetails, "hovered"),
    identity: appendRow(identityDetails, "identity"),
    role: appendRow(identityDetails, "role"),
    entity: appendRow(diagnosticDetails, "entity"),
    prefab: appendRow(identityDetails, "prefab"),
    transform: appendRow(diagnosticDetails, "transform"),
    pointer: appendRow(diagnosticDetails, "pointer"),
    draft: appendRow(diagnosticDetails, "draft"),
    visual: appendRow(visualDetails, "visual"),
    collider: appendRow(colliderDetails, "collider"),
    behavior: appendRow(behaviorDetails, "behavior"),
    migration: appendRow(handoffDetails, "migration"),
    patch: appendRow(handoffDetails, "patch"),
    blockers: appendRow(handoffDetails, "blockers"),
    assets: appendRow(handoffDetails, "assets"),
  };

  element.className = "placement-panel";
  registerUiRoot(element);
  list.className = "placement-list";
  setUiText(title, "Inspector");

  for (const instance of resolved.bindingPlan?.instances ?? []) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = instance.id;
    button.dataset.instanceId = instance.id;
    list.append(button);
  }

  const detailPanel = document.createElement("section");
  detailPanel.className = "placement-inspector";
  setUiAttribute(detailPanel, "aria-label", "Inspector");
  const inspectorTabs = createPlacementPanelTabs("Inspector sections", [
    ["properties", "Properties"],
    ["placement", "Placement"],
    ["lighting", "Lighting"],
  ] as const);
  inspectorTabs.panels.get("lighting")!.dataset.placementLightingMount = "true";
  const selectionHeader = document.createElement("output");
  const selectionContext = createPlacementInspectorContext();
  selectionHeader.className = "placement-selection-header";
  selectionHeader.dataset.placementSelectionHeader = "true";
  const syncDocumentRows = (): void => {
    rows.source.textContent = placementDocumentSourceLabel(
      options.sourceDocument,
    );
    setUiText(rows.project, placementProjectStatusLabel());
    setUiText(rows.handoff, placementHandoffStatusLabel());
    setUiText(rows.assetFolder, placementAssetFolderStatusLabel());
    setUiText(rows.saveMode, placementSaveStatusLabel(options.saveEnabled));
    documentControls.setState();
    setUiText(storageTarget, uiMessage("Save target: {0}", options.saveEnabled ? placementDocumentSourceLabel(options.sourceDocument) : uiMessage("Export Only")));
    setUiText(storageHint, options.saveEnabled ? "Scene changes are saved separately from generated asset files. Review references and asset readiness before saving."
      : options.sourceDocument === BLANK_SCENE_SOURCE ? "This new scene has no file yet. Use Export to keep it. Opening a project folder replaces it with the project's scene."
      : "File saving is unavailable in this host. Copy Patch or Handoff, or use Export to keep your work.");
  };
  window.addEventListener(
    "ferrum-placement-desktop-statechange",
    syncDocumentRows,
    { signal: options.signal },
  );
  inspectorTabs.panels
    .get("properties")!
    .append(
      selectionContext.element,
      createPlacementInspectorSection(
        "Transform",
        controls.element,
      ),
      componentControls.element,
      createPlacementInspectorSection("Object", editControls.element),
      createPlacementInspectorSection(
        "Behavior Binding",
        createPlacementInspectorSectionBody(
          behaviorDetails,
          behaviorControls.element,
        ),
      ),
      createPlacementInspectorSection("Identity", identityDetails, false),
      createPlacementInspectorSection("Diagnostics", diagnosticDetails, false),
      createPlacementInspectorSection(
        "Document",
        createPlacementInspectorSectionBody(
          storageSummary,
          documentDetails,
          documentControls.element,
        ),
        false,
      ),
      createPlacementInspectorSection(
        "Handoff",
        createPlacementInspectorSectionBody(
          handoffDetails,
          migrationReport.element,
          handoffControls.element,
        ),
      ),
    );
  const spatialMount = document.createElement("div"),
    paletteMount = document.createElement("div");
  spatialMount.dataset.placementSpatialProperties = "true";
  paletteMount.dataset.placementSpatialPlacement = "true";
  selectionContext.element.after(prefabPanel.element, spatialMount);
  inspectorTabs.panels
    .get("placement")!
    .append(editControls.placementElement, paletteMount);
  let propertyState: ScenePlacementViewerState | undefined;
  let propertyTarget: {kind:string;id:string} | undefined;
  const originals = createPlacementInspectorOriginals(resolved, {normalize:normalizedPlacementColor,primitive:UNCOLORED_VISUAL_COLOR,point:UNCOLORED_VISUAL_COLOR}, options.baselineDocument.spatial);
  const propertyFilters = createPlacementInspectorProperties({
    root: inspectorTabs.panels.get("properties")!,
    // A prefab has no saved-value markers yet; the object originals would compare against nothing.
    original: control => propertyState && !prefabDefinition ? originals.read(inspectorPropertyKey(control), propertyState, propertyTarget) : undefined,
    // Fields the object, or the variant being edited, changes on top of what it inherits.
    overridden: control => prefabDefinition?.editVariant
      ? placementComponentOverridePaths(inspectorPropertyKey(control), prefabDefinition.editVariant.overriddenComponentPaths)
      : propertyState && !prefabDefinition && propertyState.selectedInstanceIds.length === 1
        ? placementComponentOverridePaths(inspectorPropertyKey(control), propertyState.selected?.overriddenComponentPaths)
        : [],
    restore: control => options.restoreProperty(control, () => {
      if (!propertyState) throw new Error("Choose an object before restoring properties");
      return originals.plan(inspectorPropertyKey(control),propertyState,propertyTarget,options.document());
    }),
  });
  inspectorTabs.panels.get("properties")!.prepend(propertyFilters.element);
  const inspectorHeader = document.createElement("div");
  inspectorHeader.className = "placement-inspector-header";
  const tablist = inspectorTabs.element.querySelector<HTMLElement>(".placement-panel-tablist")!;
  inspectorHeader.append(selectionHeader, tablist);
  inspectorTabs.element.prepend(inspectorHeader);
  detailPanel.append(title, inspectorTabs.element);
  const sceneDock = document.createElement("section");
  sceneDock.className = "placement-scene-dock";
  const assetMount = document.createElement("div");
  assetMount.dataset.placementAssetMount = "true";
  const navigator = createPlacementSceneNavigator(list, resolved);
  const layers = createPlacementLayers(options.sourceDocument, layer => navigator.filterLayer(layer), options.layerView);
  sceneDock.append(navigator.element, layers.element, list, assetMount);
  element.append(sceneDock, detailPanel);

  function revealHandoff() {
    inspectorTabs.select("properties"); propertyFilters.resetFilters();
    const handoff = detailPanel.querySelector<HTMLDetailsElement>("[data-section=handoff]");
    if (handoff) { handoff.open = true; handoff.scrollIntoView({block:"nearest"}); handoff.querySelector<HTMLElement>("summary")?.focus({preventScroll:true}); }
  }

  return {
    element,
    assetMount,
    layerView: () => layers.view,
    hasPendingEdits: () => componentControls.hasPendingEdits(),
    properties() {
      inspectorTabs.select("properties");
      propertyFilters.resetFilters();
    },
    review() {
      revealHandoff();
    },
    setState(state, migrationPreview, context) {
      propertyState = state; propertyTarget = context?.mode === "spatial" ? context.target : undefined;
      prefabDefinition = placementPrefabEditTarget(options.interaction(), state);
      inspectorTabs.panels.get("properties")!.dataset.prefabEdit = String(prefabDefinition !== undefined);
      if (prefabDefinition !== undefined && shownPrefabEdit === undefined) {
        inspectorTabs.select("properties");
        propertyFilters.resetFilters();
      }
      shownPrefabEdit = prefabDefinition?.id;
      syncPlacementInstanceList(list, state);
      navigator.sync(
        state,
        context?.mode === "spatial" ? context.target : undefined,
      );
      layers.sync(state, context?.mode);
      const layerFilter = navigator.element.querySelector<HTMLSelectElement>("[data-placement-scene-layer-filter]");
      if (layerFilter) layerFilter.hidden = (context?.mode ?? "2d") === "2d";
      for (const button of list.querySelectorAll<HTMLButtonElement>(
        "button[data-instance-id]",
      )) {
        button.dataset.selected = String(
          state.selectedInstanceIds.includes(button.dataset.instanceId ?? ""),
        );
        button.dataset.primary = String(
          button.dataset.instanceId === state.selectedInstanceId,
        );
        button.setAttribute("aria-pressed", button.dataset.selected);
      }
      const selected = state.selected;
      const target = context?.target;
      selectionContext.sync({ mode: context?.mode ?? "2d", count: state.selectedInstanceIds.length,
        target: context?.mode === "spatial" ? target?.kind : undefined,
        locked: context?.mode === "spatial" && target
          ? target.kind !== "surface" && state.lockedInstanceIds.includes(target.id) : hasLockedSelection(state) });
      setUiText(
        selectionHeader,
        state.spatial && target && context?.mode === "spatial"
          ? uiMessage(
              "{0} · {1}",
              target.id,
              target.kind === "surface"
                ? uiMessage("Terrain")
                : target.kind === "model"
                  ? uiMessage("Model")
                  : uiMessage("Sprite"),
            )
          : prefabDefinition?.editVariant
            ? uiMessage("{0} · {1}", `${prefabDefinition.id}:${prefabDefinition.editVariant.id}`, uiMessage("Variant"))
          : prefabDefinition
            ? uiMessage("{0} · {1}", prefabDefinition.id, uiMessage("Prefab"))
          : selected
            ? uiMessage(
                "{0} · {1}{2}",
                selected.instanceId,
                state.spatial?.models?.[selected.instanceId]
                  ? uiMessage("Model")
                  : selected.visual?.kind === "sprite"
                    ? uiMessage("Sprite")
                    : uiMessage("Object"),
                state.selectedInstanceIds.length > 1
                  ? uiMessage(
                      " · {0} selected",
                      state.selectedInstanceIds.length,
                    )
                  : uiMessage(""),
              )
            : "No selection",
      );
      setUiAttribute(selectionHeader, "title", uiContent(selectionHeader));
      syncDocumentRows();
      setUiText(
        rows.selected,
        state.selectedInstanceIds.length > 1
          ? uiMessage(
              "{0} objects · {1}",
              state.selectedInstanceIds.length,
              selected?.instanceId,
            )
          : uiMessage("{0}", selected?.instanceId ?? "-"),
      );
      rows.hovered.textContent = state.hoveredInstanceId ?? "-";
      rows.identity.textContent =
        selected === undefined
          ? "-"
          : `${selected.instanceId} / ${selected.prefab}`;
      setUiText(rows.visual, placementVisualLabel(prefabDefinition ?? selected));
      setUiText(rows.collider, placementColliderLabel(prefabDefinition ?? selected));
      rows.behavior.textContent = formatStudioKitBehaviorProfiles(
        selected?.behaviorProfiles,
      );
      rows.role.textContent = selected?.role ?? "-";
      rows.entity.textContent =
        selected?.entity === undefined
          ? "-"
          : `${selected.entity.entityId}:${selected.entity.entityGeneration}`;
      rows.prefab.textContent =
        selected === undefined
          ? "-"
          : selected.variant === undefined
            ? selected.prefab
            : `${selected.prefab}/${selected.variant}`;
      rows.transform.textContent =
        selected === undefined
          ? "-"
          : `${formatNumber(selected.transform.x)}, ${formatNumber(selected.transform.y)}`;
      rows.pointer.textContent =
        state.pointerWorld === undefined
          ? "-"
          : `${formatNumber(state.pointerWorld.x)}, ${formatNumber(state.pointerWorld.y)}`;
      rows.draft.textContent =
        state.draftPatch === undefined
          ? "-"
          : `${placementPatchOperationCount(state.draftPatch)}`;
      rows.migration.textContent =
        migrationPreview === undefined
          ? "-"
          : `${migrationPreview.references.length}`;
      setUiText(
        rows.patch,
        state.draftPatch === undefined
          ? "clean"
          : uiMessage(
              "{0} operation{1}",
              placementPatchOperationCount(state.draftPatch),
              placementPatchOperationCount(state.draftPatch) === 1
                ? uiMessage("")
                : uiMessage("s"),
            ),
      );
      rows.blockers.textContent = `${migrationPreview?.references.length ?? 0}`;
      rows.assets.textContent = `${placementAssetDiagnosticsForState(state, options.assetProvider(), options.document()).length}`;
      migrationReport.setPreview(migrationPreview);
      controls.setState(state, migrationPreview);
      editControls.setState(state);
      behaviorControls.setState(state);
      componentControls.setState(state);
      prefabPanel.setState(state, prefabDefinition);
      handoffControls.setState(state, migrationPreview);
      setUiText(storageStatus, uiMessage("{0} pending operations · {1} blocked references", placementPatchOperationCount(state.draftPatch), migrationPreview?.references.length ?? 0));
      if (state.selectedInstanceIds.length !== 1 || hasLockedSelection(state)) {
        // While a prefab is edited nothing is selected, and its controls stay as componentControls set them.
        const componentRoot = prefabDefinition === undefined ? componentControls.element : document.createElement("div");
        for (const control of componentRoot.querySelectorAll<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement
        >("input, select, textarea, [data-placement-action=apply-components]"))
          control.disabled = true;
        for (const control of behaviorControls.element.querySelectorAll<
          HTMLInputElement | HTMLSelectElement | HTMLButtonElement
        >("input, select, button"))
          control.disabled = true;
        for (const control of element.querySelectorAll<
          HTMLInputElement | HTMLButtonElement
        >(
          "[data-placement-action=rename-selected], [data-placement-action=create-object-definition], [data-placement-rename-id], [data-placement-definition-id]",
        ))
          control.disabled = true;
      }
      propertyFilters.sync();
    },
  };
}

/** A prefab Studio can edit: one the scene defines, other than the plain shape stand-in, in a flat scene. */
/**
 * The objects of the open fragment that use a prefab, as the ids that select them: a prefab child
 * counts as the object that placed it, since choosing a child chooses that object.
 */
function placementPrefabUserIds(state: ScenePlacementViewerState, id: string): string[] {
  return [...new Set(state.instances
    .filter((instance) => instance.prefab === id)
    .map((instance) => instance.prefabChild?.instanceId ?? instance.instanceId))];
}

function placementPrefabEditable(state: ScenePlacementViewerState, id: string): boolean {
  return state.spatial === undefined && id !== "object" &&
    state.objectDefinitions.some((definition) => definition.id === id);
}

/**
 * The prefab Properties is editing. Selecting an object, or losing the prefab to Undo, a delete
 * or another scene, ends the edit, so this also clears the stale id.
 */
function placementPrefabEditDefinition(
  interaction: Pick<PlacementInteractionState, "prefabEdit" | "prefabVariantEdit">,
  state: ScenePlacementViewerState,
): PlacementObjectDefinition | undefined {
  const id = interaction.prefabEdit;
  if (id === undefined) {
    interaction.prefabVariantEdit = undefined;
    return undefined;
  }
  const definition = state.selectedInstanceIds.length === 0 && placementPrefabEditable(state, id)
    ? state.objectDefinitions.find((candidate) => candidate.id === id)
    : undefined;
  if (definition === undefined) {
    interaction.prefabEdit = undefined;
    interaction.prefabVariantEdit = undefined;
  }
  return definition;
}

/**
 * The prefab, or the variant of it picked in the prefab strip, that Properties is editing. A variant
 * shows the components it resolves to; a variant lost to Undo or a delete falls back to the prefab.
 */
function placementPrefabEditTarget(
  interaction: Pick<PlacementInteractionState, "prefabEdit" | "prefabVariantEdit">,
  state: ScenePlacementViewerState,
): PlacementPrefabEditTarget | undefined {
  const definition = placementPrefabEditDefinition(interaction, state);
  if (definition === undefined) return undefined;
  const id = interaction.prefabVariantEdit;
  const variant = id === undefined ? undefined : definition.variantDetails.find((candidate) => candidate.id === id);
  if (variant === undefined) {
    interaction.prefabVariantEdit = undefined;
    return definition;
  }
  return {
    ...definition,
    hasDataSceneComponents: variant.hasDataSceneComponents,
    visual: variant.visual,
    collider: variant.collider,
    componentLayer: variant.componentLayer,
    body: variant.body,
    editVariant: variant,
  };
}

/**
 * The prefab strip at the top of Properties. While a prefab is edited it names the prefab and
 * holds rename, delete and done; for one selected object it says whether the object follows its
 * prefab or has its own Visual and Collider, and offers the way back.
 */
function createPlacementPrefabPanel(): {
  element: HTMLElement;
  setState(state: ScenePlacementViewerState, editing: PlacementPrefabEditTarget | undefined): void;
} {
  const element = document.createElement("section");
  const title = document.createElement("strong");
  const usage = document.createElement("p");
  const note = document.createElement("p");
  const renameRow = document.createElement("div");
  const actions = document.createElement("div");
  const status = document.createElement("output");
  const name = bindUiControl(
    appendStudioKitTextControl(renameRow, {
      label: "prefab id",
      className: "placement-control",
      dataset: { placementPrefabRenameId: "true" },
    }),
    "prefab id",
    false,
  );
  const button = (action: string, label: string): HTMLButtonElement => {
    const control = document.createElement("button");
    control.type = "button";
    control.dataset.placementAction = action;
    setUiText(control, label);
    return control;
  };
  const rename = button("rename-prefab", "Rename Prefab");
  const remove = button("remove-prefab", "Delete Prefab");
  const done = button("finish-prefab-edit", "Finish Editing");
  const revert = button("reset-to-prefab", "Revert to Prefab");
  const edit = button("edit-selected-prefab", "Edit Prefab");
  const selectUsers = button("select-prefab-users", "Select Objects Using It");
  const copy = button("copy-prefab-reference", "Copy for AI");
  const storage = document.createElement("p");
  const libraryRow = document.createElement("div");
  const libraryPath = bindUiControl(
    appendStudioKitTextControl(libraryRow, {
      label: "shared file",
      className: "placement-control",
      dataset: { placementPrefabLibraryPath: "true" },
    }),
    "shared file",
    false,
  );
  const toLibrary = button("move-prefab-to-library", "Move to Shared File");
  const toScene = button("move-prefab-to-scene", "Bring into This Scene");
  const fields = document.createElement("ul");
  // Variants. While the prefab is edited: which of it Properties edits, and adding, renaming and
  // deleting a variant. For one selected object: the variant it uses.
  const variantRow = document.createElement("div");
  const variantTarget = bindUiControl(
    appendStudioKitSelectControl(variantRow, {
      label: "edits",
      className: "placement-control",
      options: [],
      dataset: { placementPrefabVariantTarget: "true" },
    }),
    "edits",
    false,
  );
  const variantIdRow = document.createElement("div");
  const variantName = bindUiControl(
    appendStudioKitTextControl(variantIdRow, {
      label: "variant id",
      className: "placement-control",
      dataset: { placementPrefabVariantId: "true" },
    }),
    "variant id",
    false,
  );
  const addVariant = button("add-prefab-variant", "Add Variant");
  const renameVariant = button("rename-prefab-variant", "Rename Variant");
  const removeVariant = button("remove-prefab-variant", "Delete Variant");
  const variantFields = document.createElement("ul");
  const instanceVariantRow = document.createElement("div");
  const instanceVariant = bindUiControl(
    appendStudioKitSelectControl(instanceVariantRow, {
      label: "variant",
      className: "placement-control",
      options: [],
      dataset: { placementInstanceVariant: "true" },
    }),
    "variant",
    false,
  );
  // Children: other prefabs placed with this one. Each row moves, turns, scales, layers or changes
  // the variant of one child; the row under the list adds one.
  const children = document.createElement("ul");
  const childAddRow = document.createElement("div");
  const childName = bindUiControl(
    appendStudioKitTextControl(childAddRow, {
      label: "child id",
      className: "placement-control",
      dataset: { placementPrefabChildId: "true" },
    }),
    "child id",
    false,
  );
  const childPrefab = bindUiControl(
    appendStudioKitSelectControl(childAddRow, {
      label: "child prefab",
      className: "placement-control",
      options: [],
      dataset: { placementPrefabChildPrefab: "true" },
    }),
    "child prefab",
    false,
  );
  const addChild = button("add-prefab-child", "Add Child");
  const childrenTitle = document.createElement("p");
  let shownChildren = "";
  let shownChildPrefabs = "";
  let shownVariants = "";
  let shownVariantFields = "";
  let shownFields = "";
  let shown = "";
  let reference: (() => string) | undefined;

  element.className = "placement-prefab-panel";
  element.dataset.placementPrefabPanel = "true";
  element.hidden = true;
  renameRow.className = "placement-control-grid placement-control-grid-definition";
  actions.className = "placement-prefab-panel-actions";
  status.dataset.placementPrefabStatus = "true";
  status.setAttribute("role", "status");
  status.hidden = true;
  name.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    rename.click();
  });
  setUiAttribute(copy, "title", "Copy a one-line reference to this prefab or object, to paste into a request to an AI agent");
  copy.addEventListener("click", () => {
    if (reference === undefined) return;
    const text = reference();
    // Published so the copied line can be checked where the clipboard is not readable.
    element.dataset.prefabReference = text;
    void copyPlacementText(text).then(
      () => setUiText(status, "Reference copied"),
      (error: unknown) => setUiText(status, uiMessage("{0}", placementErrorMessage(error))),
    ).then(() => { status.hidden = false; });
  });
  storage.dataset.placementPrefabStorage = "true";
  fields.className = "placement-prefab-overrides";
  fields.dataset.placementPrefabOverrides = "true";
  fields.hidden = true;
  libraryRow.className = "placement-control-grid placement-control-grid-definition";
  libraryPath.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    toLibrary.click();
  });
  renameRow.append(rename);
  libraryRow.append(toLibrary);
  variantRow.className = "placement-control-grid placement-control-grid-definition";
  variantRow.dataset.placementPrefabVariants = "true";
  variantIdRow.className = "placement-control-grid placement-control-grid-definition placement-prefab-variant-actions";
  variantIdRow.append(addVariant, renameVariant, removeVariant);
  variantFields.className = "placement-prefab-overrides";
  variantFields.dataset.placementPrefabVariantOverrides = "true";
  variantFields.hidden = true;
  instanceVariantRow.className = "placement-control-grid placement-control-grid-definition";
  instanceVariantRow.dataset.placementInstanceVariantRow = "true";
  children.className = "placement-prefab-children";
  children.dataset.placementPrefabChildren = "true";
  childAddRow.className = "placement-control-grid placement-prefab-child-add";
  childAddRow.append(addChild);
  childrenTitle.className = "placement-prefab-children-title";
  setUiText(childrenTitle, "Children: prefabs placed with this one");
  childName.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addChild.click();
  });
  variantName.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addVariant.click();
  });
  actions.append(revert, edit, selectUsers, toScene, remove, copy, done);
  element.append(
    title, usage, note, fields, instanceVariantRow, variantRow, variantFields, variantIdRow,
    childrenTitle, children, childAddRow, renameRow, storage, libraryRow, actions, status,
  );
  /** One row per child: its place relative to the prefab, its variant, and a way to take it out. */
  const childRow = (child: PlacementObjectDefinition["children"][number], variants: readonly string[]): HTMLLIElement => {
    const item = document.createElement("li");
    item.dataset.placementPrefabChild = child.id;
    const label = document.createElement("code");
    label.textContent = `${child.id} · ${child.prefab}`;
    const grid = document.createElement("div");
    grid.className = "placement-prefab-child-fields";
    const degrees = (child.transform.rotationRadians * 180) / Math.PI;
    for (const [field, caption, value] of [
      ["x", "x", child.transform.x],
      ["y", "y", child.transform.y],
      ["rotation", "rotation °", Number(degrees.toFixed(4))],
      ["scale", "scale", child.transform.scale],
      ["layer", "layer", child.transform.layer],
    ] as const) {
      const wrapper = document.createElement("label");
      const text = document.createElement("span");
      setUiText(text, caption);
      const input = document.createElement("input");
      input.type = "number";
      input.step = "any";
      input.value = String(value);
      input.dataset.placementPrefabChildField = field;
      input.dataset.childId = child.id;
      wrapper.append(text, input);
      grid.append(wrapper);
    }
    const variant = document.createElement("select");
    variant.dataset.placementPrefabChildField = "variant";
    variant.dataset.childId = child.id;
    const none = document.createElement("option");
    none.value = "";
    setUiText(none, "No variant");
    variant.append(none, ...variants.map((id) => {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = id;
      return option;
    }));
    variant.value = child.variant ?? "";
    variant.hidden = variants.length === 0;
    setUiAttribute(variant, "aria-label", uiMessage("Variant of child {0}", child.id));
    const remove = button("remove-prefab-child", "Remove Child");
    remove.dataset.childId = child.id;
    item.append(label, grid, variant, remove);
    return item;
  };
  /** Rebuilds a select's options only when they changed, so an open list is not reset by a redraw. */
  const syncOptions = (
    select: HTMLSelectElement,
    first: string,
    variants: readonly PlacementObjectDefinitionVariant[],
    value: string,
    key: string,
    previous: string,
  ): string => {
    if (key !== previous) {
      const none = document.createElement("option");
      none.value = "";
      setUiText(none, first);
      select.replaceChildren(none, ...variants.map((variant) => {
        const option = document.createElement("option");
        option.value = variant.id;
        option.textContent = variant.extends === undefined ? variant.id : `${variant.id} ← ${variant.extends}`;
        return option;
      }));
    }
    select.value = value;
    return key;
  };

  return {
    element,
    setState(state, editing) {
      const selected = editing === undefined && state.selectedInstanceIds.length === 1 ? state.selected : undefined;
      const definition = editing ?? (selected && placementPrefabEditable(state, selected.prefab)
        ? state.objectDefinitions.find((candidate) => candidate.id === selected.prefab)
        : undefined);
      if (definition === undefined) {
        element.hidden = true;
        element.dataset.prefabState = "";
        shown = "";
        reference = undefined;
        return;
      }
      const variant = editing?.editVariant;
      reference = () => placementPrefabReferenceText(definition, selected, variant);
      const editable = definition.hasDataSceneComponents && definition.componentTemplate === undefined;
      const overridden = selected?.overriddenComponentPaths ?? [];
      const prefabState = editing ? "editing" : !editable ? "fixed" : selected?.ownsComponents ? "own"
        : overridden.length > 0 ? "partial" : "follows";
      const key = `${prefabState}:${definition.id}:${selected?.instanceId ?? ""}:${definition.library ?? ""}`;
      if (key !== shown) {
        // A rename or a move redraws the panel; what it just reported stays unless the prefab changed.
        if (!shown.startsWith(`${prefabState}:`) || !editing) status.hidden = true;
        shown = key;
        name.value = definition.id;
        libraryPath.value = definition.library ?? state.prefabLibraries?.[0] ?? PLACEMENT_DEFAULT_PREFAB_LIBRARY;
      } else if (document.activeElement !== name && !editing) {
        name.value = definition.id;
      }
      element.hidden = false;
      element.dataset.prefabState = prefabState;
      element.dataset.prefabId = definition.id;
      setUiText(
        title,
        variant ? uiMessage("Editing variant {0} of prefab {1}", variant.id, definition.id) : uiMessage(
          prefabState === "editing" ? "Editing prefab {0}"
            : prefabState === "own" ? "Own settings · prefab {0}"
              : prefabState === "partial" ? "Follows prefab {0} · {1} own fields"
                : prefabState === "follows" ? "Follows prefab {0}"
                  : "Prefab {0}",
          definition.id,
          overridden.length,
        ),
      );
      // One row per field the object changes itself, each with a way back to the prefab's value.
      const fieldsKey = prefabState === "partial" ? `${selected?.instanceId}:${overridden.join(",")}` : "";
      if (fieldsKey !== shownFields) {
        shownFields = fieldsKey;
        fields.replaceChildren(...(prefabState === "partial" ? overridden : []).map((path) => {
          const item = document.createElement("li");
          const label = document.createElement("code");
          label.textContent = path;
          const back = button("follow-prefab-field", "Prefab Value");
          back.dataset.overridePath = path;
          setUiAttribute(back, "aria-label", uiMessage("Give {0} back to the prefab", path));
          setUiAttribute(back, "title", uiMessage("Give {0} back to the prefab", path));
          item.append(label, back);
          return item;
        }));
      }
      fields.hidden = prefabState !== "partial";
      for (const back of fields.querySelectorAll<HTMLButtonElement>("button"))
        back.disabled = hasLockedSelection(state);
      // Variants: names and use counts redraw the options only when they change.
      const variants = definition.variantDetails;
      const variantsKey = `${definition.id}:${variants.map((candidate) => `${candidate.id}<${candidate.extends ?? ""}`).join(",")}`;
      element.dataset.prefabVariant = variant?.id ?? "";
      variantRow.hidden = !editing || !editable;
      variantIdRow.hidden = !editing || !editable;
      renameVariant.hidden = variant === undefined;
      removeVariant.hidden = variant === undefined;
      if (editing) shownVariants = syncOptions(variantTarget, "Prefab itself", variants, variant?.id ?? "", `edit:${variantsKey}`, shownVariants);
      instanceVariantRow.hidden = editing !== undefined || selected === undefined || variants.length === 0;
      if (!instanceVariantRow.hidden && selected)
        shownVariants = syncOptions(instanceVariant, "No variant", variants, selected.variant ?? "", `use:${variantsKey}`, shownVariants);
      instanceVariant.disabled = hasLockedSelection(state);
      element.dataset.instanceVariant = selected?.variant ?? "";
      // One row per field the variant changes on the prefab, each with a way back to the prefab's value.
      const variantOverrides = variant?.overriddenComponentPaths ?? [];
      const variantFieldsKey = variant === undefined ? "" : `${variant.id}:${variantOverrides.join(",")}`;
      if (variantFieldsKey !== shownVariantFields) {
        shownVariantFields = variantFieldsKey;
        variantFields.replaceChildren(...variantOverrides.map((path) => {
          const item = document.createElement("li");
          const label = document.createElement("code");
          label.textContent = path;
          const back = button("follow-base-field", "Prefab Value");
          back.dataset.overridePath = path;
          setUiAttribute(back, "aria-label", uiMessage("Give {0} back to the prefab", path));
          setUiAttribute(back, "title", uiMessage("Give {0} back to the prefab", path));
          item.append(label, back);
          return item;
        }));
      }
      variantFields.hidden = variantOverrides.length === 0;
      // Children belong to the prefab itself, so they show while the prefab, not a variant, is edited.
      const showChildren = editing !== undefined && variant === undefined;
      childrenTitle.hidden = !showChildren;
      children.hidden = !showChildren;
      childAddRow.hidden = !showChildren;
      if (showChildren) {
        const variantsOf = (id: string) => state.objectDefinitions.find((candidate) => candidate.id === id)?.variants ?? [];
        const childrenKey = JSON.stringify([definition.id, definition.children, definition.children.map((child) => variantsOf(child.prefab))]);
        // A redraw while a child field has focus would drop what is being typed.
        if (childrenKey !== shownChildren && !children.contains(document.activeElement)) {
          shownChildren = childrenKey;
          children.replaceChildren(...definition.children.map((child) => childRow(child, variantsOf(child.prefab))));
        }
        // A child names a prefab the scene has saved, other than this one.
        const unsaved = new Set((state.draftPatch?.operations ?? []).flatMap((operation) =>
          operation.kind === "addObjectDefinition" ? [operation.id] : []));
        const choices = state.objectDefinitions
          .map((candidate) => candidate.id)
          .filter((id) => id !== definition.id && id !== "object" && !unsaved.has(id));
        const choicesKey = `${definition.id}:${choices.join(",")}`;
        if (choicesKey !== shownChildPrefabs) {
          shownChildPrefabs = choicesKey;
          const picked = childPrefab.value;
          childPrefab.replaceChildren(...choices.map((id) => {
            const option = document.createElement("option");
            option.value = id;
            option.textContent = id;
            return option;
          }));
          if (choices.includes(picked)) childPrefab.value = picked;
        }
        addChild.disabled = choices.length === 0;
      }
      usage.hidden = !editing;
      setUiText(
        usage,
        variant ? uiMessage("Objects using this variant: {0}", variant.instanceCount) : uiMessage(
          "Objects using this prefab: {0} ({1} follow it, {2} change some fields, {3} have their own settings)",
          definition.instanceCount,
          definition.instanceCount - definition.ownComponentsCount - definition.overriddenComponentsCount,
          definition.overriddenComponentsCount,
          definition.ownComponentsCount,
        ),
      );
      setUiText(
        note,
        variant
          ? variant.ownsComponents
            ? "This variant has its own Visual and Collider, so prefab changes do not reach it. Changes below reach every object that uses it."
            : "Changes below reach every object that uses this variant. Fields it does not change follow the prefab; Prefab Value gives a field back."
          : prefabState === "editing"
          ? editable
            ? "Visual and Collider changes below reach every object that follows this prefab. Fields an object changed itself stay as they are, and objects with their own settings keep them."
            : definition.componentTemplate !== undefined
              ? "This prefab uses a shared component template, so only its name can change here."
              : "Game code decides how this prefab looks, so only its name can change here."
          : prefabState === "own"
            ? "This object no longer changes with its prefab. Revert to Prefab discards its own Visual and Collider."
            : prefabState === "partial"
              ? "This object changes with its prefab except for the fields below. Prefab Value gives one field back; Revert to Prefab gives back all of them."
              : prefabState === "follows"
                ? "This object changes with its prefab. A Visual or Collider field you edit here stays this object's own; the rest still follows the prefab."
                : "Game code decides how this prefab looks.",
      );
      element.dataset.prefabLibrary = definition.library ?? "";
      storage.hidden = !editing && definition.library === undefined;
      setUiText(
        storage,
        definition.library === undefined
          ? "Kept in this scene's file. Move it to a shared file to use the same prefab in other scenes."
          : uiMessage("Kept in shared file {0}. Every scene linked to that file uses this prefab.", definition.library),
      );
      libraryRow.hidden = !editing;
      toScene.hidden = !editing || definition.library === undefined;
      renameRow.hidden = !editing;
      remove.hidden = !editing;
      done.hidden = !editing;
      edit.hidden = !!editing;
      const users = placementPrefabUserIds(state, definition.id);
      selectUsers.dataset.prefabId = definition.id;
      selectUsers.disabled = users.length === 0;
      setUiText(selectUsers, uiMessage("Select Objects Using It ({0})", users.length));
      revert.hidden = prefabState !== "own" && prefabState !== "partial";
      revert.disabled = hasLockedSelection(state);
    },
  };
}

function createPlacementDetailsList(): HTMLDListElement {
  const details = document.createElement("dl");
  details.className = "placement-details";
  return details;
}

function createPlacementInspectorSection(
  title: string,
  body: HTMLElement,
  open = true,
): HTMLDetailsElement {
  const section = createStudioKitDisclosureSection({
    title,
    body,
    open,
    className: "placement-inspector-section",
    summaryClassName: "placement-inspector-section-title",
    bodyClassName: "placement-inspector-section-body",
  });
  section.dataset.section = title.toLowerCase().replace(/ /g, "-");
  const caption = section.querySelector("summary span");
  if (caption) setUiText(caption, title);
  return section;
}

function createPlacementInspectorSectionBody(
  ...children: readonly HTMLElement[]
): HTMLElement {
  const body = document.createElement("div");
  body.className = "placement-inspector-section-content";
  body.append(...children);
  return body;
}

function createPlacementAppChrome(
  shell: ReturnType<typeof createRuntimeDemoShell>,
  options: Pick<PlacementInspectorOptions, "saveEnabled" | "sourceDocument">,
): PlacementAppChrome {
  const root = shell.stage.closest<HTMLElement>(".demo-shell");
  const toolbar = root?.querySelector<HTMLElement>(".demo-toolbar") ?? null;
  if (root === null || toolbar === null) {
    return {
      setState: () => undefined,
      setSaveResult: () => undefined,
      setSaveError: () => undefined,
    };
  }

  root.dataset.placementEngineShell = "true";
  const chrome = createStudioKitAppChrome({
    root,
    toolbar,
    title: STUDIO_TITLE,
    insertBefore: toolbar.querySelector(".demo-actions"),
    classNames: {
      fileStrip: "placement-file-strip",
      fileMeta: "placement-file-meta",
      fileName: "placement-file-name",
      filePath: "placement-file-path",
      stateBadge: "placement-state-badge",
      stateBadgeMuted: "placement-state-badge-muted",
      statusBar: "placement-status-bar",
      statusItem: "placement-status-item",
      statusLabel: "placement-status-label",
      statusValue: "placement-status-value",
    },
  });
  for (const label of chrome.statusBar.querySelectorAll(
    ".placement-status-label",
  )) {
    setUiText(label, label.textContent ?? "");
  }
  const localizeChrome = (draftCount?: number) => {
    const badges = chrome.fileStrip.querySelectorAll(".placement-state-badge");
    const saveBadge = badges[0];
    if (saveBadge) {
      setUiText(saveBadge, saveBadge.textContent ?? "");
      setUiAttribute(
        saveBadge,
        "title",
        options.saveEnabled
          ? "Save document changes"
          : "File saving unavailable. Copy Patch or Handoff to keep changes.",
      );
    }
    const draftBadge = badges[1];
    if (draftBadge && draftCount !== undefined) {
      setUiText(
        draftBadge,
        draftCount
          ? uiMessage(
              draftCount === 1 ? "{0} Change" : "{0} Changes",
              draftCount,
            )
          : "Clean",
      );
    }
    const statusValues = chrome.statusBar.querySelectorAll(
      ".placement-status-item .placement-status-value",
    );
    const saveTarget = statusValues[statusValues.length - 1];
    if (saveTarget)
      setUiText(saveTarget, placementSaveStatusLabel(options.saveEnabled));
  };
  let lastDraftCount = 0;

  const setSnapshot = (
    state: ScenePlacementViewerState | undefined,
    migrationPreview: ScenePlacementBindingMigrationPreview | undefined,
  ): void => {
    const selected = state?.selected;
    const draftCount = placementPatchOperationCount(state?.draftPatch);
    lastDraftCount = draftCount;
    const referenceCount = migrationPreview?.references.length ?? 0;
    chrome.setSnapshot({
      source: placementDocumentSourceLabel(options.sourceDocument),
      selected: selected?.instanceId,
      prefab:
        selected === undefined
          ? undefined
          : selected.variant === undefined
            ? selected.prefab
            : `${selected.prefab}/${selected.variant}`,
      draftCount,
      referenceCount,
      saveEnabled: options.saveEnabled,
      saveTarget: placementSaveStatusLabel(options.saveEnabled),
    });
    localizeChrome(draftCount);
  };

  setSnapshot(undefined, undefined);

  return {
    setState(state, migrationPreview) {
      setSnapshot(state, migrationPreview);
    },
    setSaveResult(result) {
      chrome.setSaveResult(result);
      localizeChrome(lastDraftCount);
    },
    setSaveError(error) {
      chrome.setSaveError(error);
      localizeChrome(lastDraftCount);
    },
  };
}

function createPlacementMigrationReport(): {
  element: HTMLElement;
  setPreview(preview?: ScenePlacementBindingMigrationPreview): void;
} {
  const element = document.createElement("section");
  const title = document.createElement("h3");
  const list = document.createElement("ul");
  element.className = "placement-migration-report";
  element.dataset.placementMigrationReport = "true";
  setUiText(title, "Binding references");
  list.className = "placement-migration-list";
  element.append(title, list);
  return {
    element,
    setPreview(preview) {
      const references = preview?.references ?? [];
      element.dataset.referenceCount = String(references.length);
      element.dataset.blocking = String(references.length > 0);
      if (references.length === 0) {
        const item = document.createElement("li");
        setUiText(item, "No pending binding references");
        list.replaceChildren(item);
        return;
      }
      list.replaceChildren(
        ...references.map((reference) => {
          const item = document.createElement("li");
          item.dataset.referenceKind = reference.referenceKind;
          item.dataset.operationKind = reference.operationKind;
          setUiText(item, placementMigrationReferenceLabel(reference));
          return item;
        }),
      );
    },
  };
}

function createPlacementHandoffControls(options: {
  document(): SceneAuthoringDocumentSpec;
  signal?: AbortSignal;
  saveEnabled: boolean;
  assetProvider: PlacementAssetProviderGetter;
}): PlacementHandoffControls {
  const element = document.createElement("section");
  const actions = document.createElement("div");
  const copyPatch = document.createElement("button");
  const copyHandoff = document.createElement("button");
  const saveHandoff = document.createElement("button");
  const saveDraft = document.createElement("button");
  const status = document.createElement("p");
  let lastState: ScenePlacementViewerState | undefined;

  element.className = "placement-handoff-controls";
  actions.className = "placement-handoff-actions";
  status.className = "placement-handoff-status";
  status.dataset.status = "idle";
  copyPatch.type = "button";
  setUiText(copyPatch, "Copy Patch");
  copyPatch.dataset.placementAction = "copy-patch";
  copyHandoff.type = "button";
  setUiText(copyHandoff, "Copy Handoff");
  copyHandoff.dataset.placementAction = "copy-handoff";
  saveHandoff.type = "button";
  setUiText(saveHandoff, "Save Handoff");
  saveHandoff.dataset.placementAction = "save-handoff";
  saveDraft.type = "button";
  setUiText(saveDraft, "Save Draft");
  saveDraft.dataset.placementAction = "save-draft";
  actions.append(copyPatch, copyHandoff, saveHandoff, saveDraft);
  element.append(actions, status);

  const setStatus = (
    message: UiContent,
    kind: "idle" | "success" | "blocked" | "error",
  ): void => {
    setUiText(status, message);
    status.dataset.status = kind;
  };
  const syncStatus = (): void => {
    if (lastState === undefined) {
      return;
    }
    const desktop = (window as PlacementViewerWindow)
      .ferrumPlacementViewerDesktop;
    const desktopInvoke = placementDesktopInvoke();
    const autoSyncEnabled = placementDesktopHandoffAutoSyncEnabled();
    const draftCount = placementPatchOperationCount(lastState.draftPatch);
    const blockedCount = lastMigrationPreview?.references.length ?? 0;
    const assetDiagnosticCount = placementAssetDiagnosticsForState(
      lastState,
      options.assetProvider(),
      options.document(),
    ).length;
    copyPatch.disabled = draftCount === 0;
    copyHandoff.disabled = false;
    saveHandoff.disabled =
      desktopInvoke === undefined || desktop?.enabled !== true;
    saveDraft.disabled =
      draftCount === 0 || !options.saveEnabled || blockedCount > 0;
    saveDraft.dataset.blockedByReferences = String(blockedCount > 0);
    element.dataset.draftCount = String(draftCount);
    element.dataset.blockedReferenceCount = String(blockedCount);
    element.dataset.assetDiagnosticCount = String(assetDiagnosticCount);
    element.dataset.autoHandoffSync =
      desktopInvoke === undefined
        ? "unavailable"
        : autoSyncEnabled
          ? (desktop?.handoffSyncStatus ?? "idle")
          : "disabled";
    if (desktop?.lastHandoffError !== undefined) {
      setStatus(
        uiMessage("Handoff sync failed: {0}", desktop.lastHandoffError),
        "error",
      );
    } else if (autoSyncEnabled && desktop?.handoffSyncStatus === "pending") {
      setStatus("Auto saving handoff", "idle");
    } else if (blockedCount > 0) {
      setStatus(
        uiMessage(
          "{0} blocked reference{1}",
          blockedCount,
          blockedCount === 1 ? uiMessage("") : uiMessage("s"),
        ),
        "blocked",
      );
    } else if (draftCount > 0) {
      setStatus(
        uiMessage(
          "{0} patch operation{1} ready",
          draftCount,
          draftCount === 1 ? uiMessage("") : uiMessage("s"),
        ),
        "idle",
      );
    } else if (autoSyncEnabled && desktop?.handoffSyncStatus === "saved") {
      setStatus("Handoff synced", "success");
    } else if (desktop?.enabled === true && !autoSyncEnabled) {
      setStatus("Open Project to auto sync handoff", "idle");
    } else {
      setStatus("No draft patch", "idle");
    }
  };
  let lastMigrationPreview: ScenePlacementBindingMigrationPreview | undefined;
  const copyJson = async (kind: "patch" | "handoff"): Promise<void> => {
    const value =
      kind === "patch"
        ? lastState?.draftPatch
        : (window as PlacementViewerWindow).ferrumPlacementViewerAgentHandoff;
    if (value === undefined) {
      setStatus(
        kind === "patch" ? "No draft patch to copy" : "No handoff payload yet",
        "blocked",
      );
      return;
    }
    try {
      await copyPlacementText(JSON.stringify(value, null, 2));
      setStatus(
        kind === "patch" ? "Patch copied" : "Handoff copied",
        "success",
      );
    } catch (error) {
      setStatus(placementErrorMessage(error), "error");
    }
  };

  copyPatch.addEventListener("click", () => {
    void copyJson("patch");
  });
  copyHandoff.addEventListener("click", () => {
    void copyJson("handoff");
  });
  saveHandoff.addEventListener("click", () => {
    const documentRevision = placementDocumentRevision;
    void savePlacementAgentHandoffToDesktop()
      .then((path) => {
        if (path === undefined) {
          setStatus("No handoff payload yet", "blocked");
          return;
        }
        setStatus(uiMessage("Handoff saved {0}", placementDisplayPath(path)), "success");
      })
      .catch((error: unknown) => {
        if (documentRevision !== placementDocumentRevision) return;
        publishPlacementDesktopState({
          lastHandoffError: placementErrorMessage(error),
        });
        setStatus(placementErrorMessage(error), "error");
      });
  });
  window.addEventListener("ferrum-placement-desktop-statechange", syncStatus, {
    signal: options.signal,
  });

  return {
    element,
    setState(state, migrationPreview) {
      lastState = state;
      lastMigrationPreview = migrationPreview;
      syncStatus();
    },
  };
}

function placementMigrationReferenceLabel(
  reference: ScenePlacementBindingMigrationPreview["references"][number],
): string {
  const next =
    reference.nextInstanceId === undefined
      ? ""
      : ` -> ${reference.nextInstanceId}`;
  return `${reference.operationKind}: ${reference.instanceId}${next} (${reference.referenceKind}) ${reference.path}`;
}

function syncPlacementInstanceList(
  list: HTMLElement,
  state: ScenePlacementViewerState,
): void {
  const currentIds = Array.from(
    list.querySelectorAll<HTMLButtonElement>("button[data-instance-id]"),
  ).map((button) => button.dataset.instanceId ?? "");
  const nextIds = state.instances.map((instance) => instance.instanceId);
  const nextIdSet = new Set(nextIds);
  const childIds = new Set(state.instances.flatMap((instance) => instance.prefabChild ? [instance.instanceId] : []));
  const same =
    currentIds.length === nextIds.length &&
    currentIds.every((id) => nextIdSet.has(id));
  if (!same || !list.querySelector("[data-placement-lock-instance]"))
    list.replaceChildren(
      ...nextIds.map((instanceId) => {
        const row = document.createElement("div");
        row.className = "placement-instance-row";
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = instanceId;
        button.dataset.instanceId = instanceId;
        const lock = document.createElement("button");
        lock.type = "button";
        lock.dataset.placementLockInstance = instanceId;
        row.append(button, lock);
        // A prefab child moves with the object that placed its prefab; choosing it chooses that object.
        if (childIds.has(instanceId)) {
          row.dataset.prefabChild = "true";
          lock.hidden = true;
        }
        return row;
      }),
    );
  const locked = new Set(state.lockedInstanceIds);
  const instances = new Map(state.instances.map(instance => [instance.instanceId, instance]));
  for (const button of list.querySelectorAll<HTMLButtonElement>("[data-instance-id]")) {
    const instance = instances.get(button.dataset.instanceId!);
    if (!instance) continue;
    const hidden = state.layerEditing?.hiddenLayers.includes(placementRenderLayer(instance)) ?? false;
    button.disabled = hidden; button.closest<HTMLElement>(".placement-instance-row")?.setAttribute("data-layer-hidden", String(hidden));
  }
  for (const control of list.querySelectorAll<HTMLButtonElement>(
    "[data-placement-lock-instance]",
  )) {
    const isLocked = locked.has(control.dataset.placementLockInstance ?? "");
    const instance = instances.get(control.dataset.placementLockInstance!);
    control.disabled = !!instance && !!state.layerEditing?.lockedLayers.includes(placementRenderLayer(instance));
    const lockCaption = isLocked ? "Unlock" : "Lock";
    if (control.dataset.caption !== lockCaption) {
      decorateViewportAction(control, isLocked ? "lock" : "unlock", lockCaption, undefined, true);
      control.dataset.caption = lockCaption;
    }
    setUiAttribute(
      control,
      "title",
      uiMessage(
        "{0} object",
        isLocked ? uiMessage("Unlock") : uiMessage("Lock"),
      ),
    );
    setUiAttribute(
      control,
      "aria-label",
      uiMessage(
        "{0} {1}",
        isLocked ? uiMessage("Unlock") : uiMessage("Lock"),
        control.dataset.placementLockInstance,
      ),
    );
    control.setAttribute("aria-pressed", String(isLocked));
    control
      .closest<HTMLElement>(".placement-instance-row")
      ?.setAttribute("data-locked", String(isLocked));
  }
}

function createPlacementDocumentControls(sourceDocument: string): {
  element: HTMLFormElement;
  setState(): void;
} {
  const form = document.createElement("form");
  const projectRow = document.createElement("div");
  const assetRow = document.createElement("div");
  const documentRow = document.createElement("div");
  const projectPath = appendTextControl(projectRow, "project", "projectPath");
  const assetFolderPath = appendTextControl(
    assetRow,
    "assets",
    "assetFolderPath",
  );
  const path = appendTextControl(documentRow, "document", "sceneDocumentPath");
  const openProject = document.createElement("button");
  const chooseProject = document.createElement("button");
  const useAssets = document.createElement("button");
  const chooseAssets = document.createElement("button");
  const browse = document.createElement("button");
  const openPath = document.createElement("button");
  const sample = document.createElement("button");

  form.className = "placement-controls placement-document-controls";
  projectRow.className =
    "placement-control-grid placement-document-project-grid";
  assetRow.className = "placement-control-grid placement-document-asset-grid";
  documentRow.className =
    "placement-control-grid placement-document-scene-grid";
  projectPath.value = placementProjectInputValue();
  setUiAttribute(projectPath, "placeholder", "/absolute/path/to/project");
  assetFolderPath.value = placementAssetFolderInputValue();
  setUiAttribute(
    assetFolderPath,
    "placeholder",
    "/absolute/path/to/project/public/assets",
  );
  path.value = sourceDocument;
  setUiAttribute(
    path,
    "placeholder",
    "/absolute/path/to/placement.scene-authoring.json",
  );
  openProject.type = "button";
  setUiText(openProject, "Open Project");
  openProject.dataset.placementAction = "open-project-path";
  chooseProject.type = "button";
  setUiText(chooseProject, "Choose");
  chooseProject.dataset.placementAction = "browse-project-folder";
  useAssets.type = "button";
  setUiText(useAssets, "Use Assets");
  useAssets.dataset.placementAction = "open-asset-folder";
  chooseAssets.type = "button";
  setUiText(chooseAssets, "Choose");
  chooseAssets.dataset.placementAction = "browse-asset-folder";
  browse.type = "button";
  setUiText(browse, "Browse");
  browse.dataset.placementAction = "browse-scene-document";
  openPath.type = "button";
  setUiText(openPath, "Open Path");
  openPath.dataset.placementAction = "open-scene-document-path";
  sample.type = "button";
  setUiText(sample, "Sample");
  sample.dataset.placementAction = "open-sample-scene-document";
  projectRow.append(openProject, chooseProject);
  assetRow.append(useAssets, chooseAssets);
  // The development sample is a bundled example; builds without examples have none to open.
  documentRow.append(browse, openPath, ...(studioBuild.examples ? [sample] : []));
  form.append(projectRow, assetRow, documentRow);
  const syncControls = () => {
    const currentProject = placementProjectInputValue();
    const currentAssetFolder = placementAssetFolderInputValue();
    const currentSource = placementDocumentSourceLabel(sourceDocument);
    if (document.activeElement !== projectPath) {
      projectPath.value = currentProject;
    }
    if (document.activeElement !== assetFolderPath) {
      assetFolderPath.value = currentAssetFolder;
    }
    if (document.activeElement !== path) {
      path.value = currentSource;
    }
    const desktopEnabled = placementDesktopInvoke() !== undefined;
    const dialogEnabled = placementDesktopOpenDialog() !== undefined;
    projectPath.disabled = !desktopEnabled;
    assetFolderPath.disabled = !desktopEnabled;
    path.disabled = !desktopEnabled;
    openProject.disabled =
      !desktopEnabled || projectPath.value.trim().length === 0;
    chooseProject.disabled = !dialogEnabled;
    useAssets.disabled =
      !desktopEnabled || assetFolderPath.value.trim().length === 0;
    chooseAssets.disabled = !dialogEnabled;
    browse.disabled = !dialogEnabled;
    openPath.disabled = !desktopEnabled || path.value.trim().length === 0;
    sample.disabled = !desktopEnabled;
  };
  form.addEventListener("submit", (event) => event.preventDefault());
  projectPath.addEventListener("input", syncControls);
  assetFolderPath.addEventListener("input", syncControls);
  path.addEventListener("input", syncControls);
  openProject.addEventListener("click", () => {
    const nextProjectPath = projectPath.value.trim();
    if (nextProjectPath.length > 0) {
      openPlacementProjectFolder(nextProjectPath);
    }
  });
  chooseProject.addEventListener("click", () => {
    void browsePlacementProjectFolder();
  });
  useAssets.addEventListener("click", () => {
    const nextAssetFolderPath = assetFolderPath.value.trim();
    if (nextAssetFolderPath.length > 0) {
      void inspectPlacementAssetFolder(nextAssetFolderPath);
    }
  });
  chooseAssets.addEventListener("click", () => {
    void browsePlacementAssetFolder();
  });
  browse.addEventListener("click", () => {
    void browsePlacementSceneDocument();
  });
  openPath.addEventListener("click", () => {
    const nextPath = path.value.trim();
    if (nextPath.length > 0) {
      openPlacementSceneDocument(nextPath);
    }
  });
  sample.addEventListener("click", () => {
    openPlacementSceneDocument();
  });

  return {
    element: form,
    setState: syncControls,
  };
}

function createPlacementTransformControls(
  options: Pick<PlacementInspectorOptions, "saveEnabled">,
): {
  element: HTMLFormElement;
  setState(
    state: ScenePlacementViewerState,
    migrationPreview?: ScenePlacementBindingMigrationPreview,
  ): void;
} {
  const form = document.createElement("form");
  const row = document.createElement("div");
  const snapRow = document.createElement("div");
  const orderRow = document.createElement("div"), orderTitle = document.createElement("strong");
  orderRow.className = "placement-control-grid"; orderTitle.className = "placement-control-subheading";
  setUiText(orderTitle, "Draw Order");
  const fields = {
    x: appendNumberControl(row, "x", "x", "1"),
    y: appendNumberControl(row, "y", "y", "1"),
    scale: appendNumberControl(row, "Scale (×)", "scale", "0.05", "0.01"),
    rotationDegrees: appendNumberControl(row, "Rotation (°)", "rotationDegrees", "1"),
    layer: appendNumberControl(orderRow, "Render Layer", "layer", "1"),
    sortOrder: appendNumberControl(orderRow, "Order in Layer", "sortOrder", "1"),
    depthSort: appendCheckboxControl(orderRow, "Foot Position Sort", "depthSort"),
  };
  fields.depthSort.dataset.placementTransformField = "depthSort";
  setUiAttribute(fields.depthSort, "title", "Sort sprite feet inside this layer");
  setUiAttribute(fields.sortOrder, "title", "Break ties after foot sorting");
  appendCheckboxControl(snapRow, "Snap to Grid", "snap");
  const grid = appendNumberControl(snapRow, "Grid Size", "snapGrid", "1", "1");
  const save = document.createElement("button");
  const clear = document.createElement("button");

  form.className = "placement-controls";
  row.className = "placement-control-grid";
  snapRow.className = "placement-control-grid placement-control-grid-secondary";
  save.type = "button";
  setUiText(save, "Save");
  save.dataset.placementAction = "save-draft";
  clear.type = "button";
  setUiText(clear, "Revert");
  clear.dataset.placementAction = "clear-draft";
  grid.value = String(DEFAULT_SNAP_GRID_SIZE);
  grid.dataset.placementSnapGrid = "true";
  snapRow.append(save, clear);
  form.append(row, orderTitle, orderRow, snapRow);
  form.addEventListener("submit", (event) => event.preventDefault());

  return {
    element: form,
    setState(state, migrationPreview) {
      const selected = state.selected;
      const disabled = selected === undefined || hasLockedSelection(state);
      for (const input of Object.values(fields)) {
        input.disabled = disabled;
      }
      fields.sortOrder.disabled = fields.depthSort.disabled = disabled || state.selectedInstanceIds.length > 1 || state.selected?.visual?.kind !== "sprite";
      const clean = state.draftPatch === undefined;
      const blockedByReferences =
        (migrationPreview?.references.length ?? 0) > 0;
      save.disabled = clean || !options.saveEnabled || blockedByReferences;
      save.dataset.blockedByReferences = String(blockedByReferences);
      clear.disabled = clean;
      if (selected === undefined) {
        fields.depthSort.checked = false;
        for (const input of Object.values(fields)) {
          input.value = "";
        }
        return;
      }
      setNumberInputValue(fields.x, selected.transform.x);
      setNumberInputValue(fields.y, selected.transform.y);
      setNumberInputValue(fields.scale, selected.transform.scale);
      setNumberInputValue(fields.rotationDegrees, placementRotationDegrees(selected.transform.rotationRadians));
      setNumberInputValue(fields.layer, placementRenderLayer(selected));
      setNumberInputValue(fields.sortOrder, selected.visual?.kind === "sprite" ? selected.visual.sortOrder ?? 0 : 0);
      fields.depthSort.checked = selected.visual?.kind === "sprite" && selected.visual.depthSort === "hd2d";
    },
  };
}

type PlacementAddKind = "rect" | "circle" | "point" | "sprite" | "prefab";

/** The Placement tab's kinds, in tile order. Sprites read as images to people placing art. */
const PLACEMENT_ADD_KINDS = [
  { kind: "rect", action: "add-rect", label: "Rect", icon: "rect" },
  { kind: "circle", action: "add-circle", label: "Circle", icon: "circle" },
  { kind: "point", action: "add-point", label: "Point", icon: "point" },
  { kind: "sprite", action: "add-sprite", label: "Image", icon: "image" },
  { kind: "prefab", action: "add-prefab", label: "Prefab", icon: "prefab" },
] as const satisfies readonly {
  kind: PlacementAddKind;
  action: PlacementAddAction;
  label: string;
  icon: PlacementShapeIconName;
}[];

function createPlacementEditControls(
  resolved: ResolvedSceneAuthoringDocument,
  assetProvider: PlacementAssetProviderGetter,
  signal?: AbortSignal,
): {
  element: HTMLFormElement;
  placementElement: HTMLFormElement;
  /** The image the Placement tab would place, or "" when the project has none. */
  placeableImage(): string;
  setState(state: ScenePlacementViewerState): void;
} {
  const form = document.createElement("form");
  const placementForm = document.createElement("form");
  placementForm.className = "placement-controls placement-add-controls";
  placementForm.addEventListener("submit", (event) => event.preventDefault());
  const row = document.createElement("div");
  const definitionRow = document.createElement("div");
  const definitionStatus = document.createElement("p");
  // Pick a kind from the tiles first; only that kind's options show below them.
  const palette = document.createElement("div");
  const imageSection = document.createElement("div");
  const prefabSection = document.createElement("div");
  const addOptions = document.createElement("div");
  const imageCard = document.createElement("div");
  const pickImage = document.createElement("button");
  const prefabGrid = document.createElement("div");
  const spriteEmpty = document.createElement("p");
  const addHint = document.createElement("p");
  const prefabHint = document.createElement("p");
  const prefabEditButton = document.createElement("button");
  const prefabSelectUsersButton = document.createElement("button");
  const librarySection = document.createElement("div");
  const libraryTitle = document.createElement("strong");
  const libraryHint = document.createElement("p");
  const libraryList = document.createElement("ul");
  const libraryRow = document.createElement("div");
  const libraryStatus = document.createElement("output");
  const libraryLink = document.createElement("button");
  const libraryPath = bindUiControl(
    appendStudioKitTextControl(libraryRow, {
      label: "shared file",
      className: "placement-control",
      dataset: { placementLinkLibraryPath: "true" },
    }),
    "shared file",
    false,
  );
  let shownLibraries: string | undefined;
  const rename = appendTextControl(row, "id", "rename");
  const definitionId = appendTextControl(
    definitionRow,
    "prefab id",
    "definitionId",
  );
  const addId = appendTextControl(addOptions, "new id", "addId");
  const sprite = appendSelectControl(
    imageSection,
    "image",
    "addSprite",
    placementSpriteAssetOptions(assetProvider()),
  );
  const spriteFrame = appendSelectControl(
    imageSection,
    "frame",
    "addSpriteFrame",
    [],
  );
  const prefab = appendSelectControl(
    prefabSection,
    "prefab",
    "addPrefab",
    placementPrefabOptions(resolved),
  );
  const spritePreview = createPlacementSpriteAssetPreview();
  const renameButton = document.createElement("button");
  const definitionButton = document.createElement("button");
  const removeButton = document.createElement("button");
  const duplicateButton = document.createElement("button");
  duplicateButton.type = "button";
  setUiText(duplicateButton, "Duplicate");
  duplicateButton.dataset.placementAction = "duplicate-selected";
  form.className = "placement-controls placement-edit-controls";
  row.className = "placement-control-grid placement-control-grid-edit";
  definitionRow.className =
    "placement-control-grid placement-control-grid-definition";
  addOptions.className = "placement-control-grid placement-add-options";
  palette.className = "placement-add-palette";
  imageSection.className = "placement-add-section";
  imageSection.dataset.placementAddSection = "sprite";
  prefabSection.className = "placement-add-section";
  prefabSection.dataset.placementAddSection = "prefab";
  prefabGrid.className = "placement-prefab-grid";
  prefabGrid.dataset.placementPrefabGrid = "true";
  setUiAttribute(prefabGrid, "aria-label", "Prefabs");
  imageCard.className = "placement-image-card";
  pickImage.type = "button";
  pickImage.className = "placement-pick-image";
  pickImage.dataset.placementPickImage = "true";
  setUiText(pickImage, "Choose from Assets");
  setUiAttribute(pickImage, "title", "Open the Assets panel to choose the image to place");
  spriteEmpty.className = "placement-add-empty";
  setUiText(spriteEmpty, "Add images to the project's public/assets folder");
  addHint.className = "placement-add-hint";
  setUiText(addHint, "Pick a kind, then click the canvas. Esc cancels.");
  prefabHint.className = "placement-add-hint";
  setUiText(prefabHint, "To add a prefab, select an object and use Create Prefab in Properties.");
  renameButton.type = "button";
  setUiText(renameButton, "Rename");
  renameButton.dataset.placementAction = "rename-selected";
  definitionButton.type = "button";
  setUiText(definitionButton, "Create Prefab");
  definitionButton.dataset.placementAction = "create-object-definition";
  removeButton.type = "button";
  setUiText(removeButton, "Remove");
  removeButton.dataset.placementAction = "remove-selected";
  setUiAttribute(addId, "placeholder", "auto");
  const addRotation = document.createElement("input"),
    addScale = document.createElement("input"),
    addRepeat = document.createElement("input");
  addRotation.type = addScale.type = "number";
  addRotation.value = "0";
  addScale.value = "1";
  addScale.min = "0.01";
  addScale.max = "100";
  addScale.step = "0.1";
  setUiAttribute(addRotation, "aria-label", "Placement rotation degrees");
  setUiAttribute(addScale, "aria-label", "Placement scale");
  addRotation.dataset.placementAddRotation = "true";
  addScale.dataset.placementAddScale = "true";
  addRepeat.type = "checkbox";
  addRepeat.dataset.placementRepeat = "true";
  const repeatLabel = document.createElement("label");
  repeatLabel.append(addRepeat, uiText(" Keep Placing"));
  for (const [title, input] of [
    ["Rotation (°)", addRotation],
    ["Scale (×)", addScale],
  ] as const) {
    const label = document.createElement("label");
    label.className = "placement-field-label";
    label.append(uiText(title), input);
    addOptions.append(label);
  }
  repeatLabel.className = "placement-inline-checkbox";
  addOptions.append(repeatLabel);
  sprite.value = defaultPlacementSpriteAsset(assetProvider());
  syncPlacementSpriteFrameOptions(spriteFrame, assetProvider(), sprite.value);
  updatePlacementSpriteAssetPreview(
    spritePreview,
    assetProvider(),
    sprite.value,
    spriteFrame.value,
  );
  prefab.value =
    prefab.querySelector<HTMLOptionElement>("option[value='crate']") === null
      ? prefab.value
      : "crate";
  const tiles = PLACEMENT_ADD_KINDS.map(({ kind, action, label, icon }) => {
    const button = document.createElement("button");
    const text = document.createElement("span");
    button.type = "button";
    button.className = "placement-add-tile";
    button.dataset.placementAction = action;
    button.dataset.placementAddKind = kind;
    button.setAttribute("aria-pressed", "false");
    setUiText(text, label);
    button.append(placementShapeIcon(icon), text);
    palette.append(button);
    return button;
  });
  const spriteTile = tiles.find((tile) => tile.dataset.placementAddKind === "sprite")!;
  const prefabTile = tiles.find((tile) => tile.dataset.placementAddKind === "prefab")!;
  // Projects without images start on rectangles rather than an empty image list.
  let addKind: PlacementAddKind = sprite.options.length > 0 ? "sprite" : "rect";
  const showAddKind = (kind: PlacementAddKind) => {
    addKind = kind;
    placementForm.dataset.addKind = kind;
    imageSection.hidden = kind !== "sprite";
    prefabSection.hidden = kind !== "prefab";
    for (const tile of tiles)
      tile.dataset.active = String(tile.dataset.placementAddKind === kind);
    setUiText(
      addHint,
      kind === "sprite"
        ? "Click the canvas to place, or drag an image from the Assets panel. Esc cancels."
        : kind === "prefab"
          ? "Pick a prefab, then click the canvas. Esc cancels."
          : "Pick a kind, then click the canvas. Esc cancels.",
    );
  };
  // A tile is pressed while its placement waits for a canvas click. Arming from
  // elsewhere (the asset browser, a shortcut) shows that kind's options too.
  const syncPendingAdd = () => {
    const pending = (window as PlacementViewerWindow).ferrumPlacementViewerInteraction?.pendingAdd;
    for (const tile of tiles) {
      const armed = tile.dataset.placementAction === pending;
      tile.setAttribute("aria-pressed", String(armed));
      if (armed && addKind !== tile.dataset.placementAddKind)
        showAddKind(tile.dataset.placementAddKind as PlacementAddKind);
    }
  };
  window.addEventListener("ferrum-placement-toolchange", syncPendingAdd, { signal });
  palette.addEventListener("click", (event) => {
    const tile = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>("button[data-placement-add-kind]")
      : null;
    if (tile) showAddKind(tile.dataset.placementAddKind as PlacementAddKind);
  });
  // Images are browsed in the Assets panel; this tab shows the one it will place.
  const syncImageSection = (provider: ScenePlacementAssetProvider) => {
    const none = placeablePlacementSpriteAssets(provider).length === 0;
    imageCard.hidden = none;
    spriteEmpty.hidden = !none;
    pickImage.disabled = none;
  };
  pickImage.addEventListener("click", () => {
    // Choosing from the panel arms the placement, so the chosen image goes straight to the canvas.
    spriteTile.click();
    const frame = spriteFrame.value;
    placementForm.dispatchEvent(
      new CustomEvent("ferrum-placement-browse-assets", {
        bubbles: true,
        detail: { key: "sprite:" + sprite.value + (frame ? "/" + frame : "") },
      }),
    );
  });
  // Prefabs are the scene's own object definitions, not files, so they are listed here
  // rather than in the Assets panel: each tile shows what the prefab draws.
  let prefabGridSignature = "";
  const markPrefab = () => {
    for (const option of prefabGrid.querySelectorAll<HTMLElement>("[data-placement-prefab-option]"))
      option.setAttribute("aria-pressed", String(option.dataset.placementPrefabOption === prefab.value));
  };
  const syncPrefabGrid = (state: ScenePlacementViewerState, provider: ScenePlacementAssetProvider) => {
    const definitions = new Map(state.objectDefinitions.map((definition) => [definition.id, definition]));
    const entries = Array.from(prefab.options, ({ value: id }) => {
      const visual = definitions.get(id)?.visual;
      return { id, visual, url: placementVisualThumbnailUrl(visual, provider) };
    });
    const signature = JSON.stringify(entries.map(({ id, visual, url }) => [id, visual, url?.length, url?.slice(-32)]));
    if (signature !== prefabGridSignature) {
      prefabGridSignature = signature;
      prefabGrid.replaceChildren(
        ...entries.map(({ id, visual }) => {
          const option = document.createElement("button");
          const image = document.createElement("span");
          const name = document.createElement("span");
          option.type = "button";
          option.className = "placement-prefab-option";
          option.dataset.placementPrefabOption = id;
          option.title = id;
          image.className = "placement-prefab-option-image";
          showPlacementVisualThumbnail(image, visual, provider);
          name.append(...placementBreakableName(id));
          option.append(image, name);
          return option;
        }),
      );
    }
    markPrefab();
  };
  prefabGrid.addEventListener("click", (event) => {
    const option = event.target instanceof Element
      ? event.target.closest<HTMLElement>("[data-placement-prefab-option]")
      : null;
    const id = option?.dataset.placementPrefabOption;
    if (!id) return;
    if (prefab.value !== id) {
      prefab.value = id;
      // Any armed placement follows the select, as when it is used directly.
      prefab.dispatchEvent(new Event("change", { bubbles: true }));
    }
    markPrefab();
    // Choosing a prefab arms its placement, like the Prefab tile.
    prefabTile.click();
  });
  const startSpriteDrag = (event: DragEvent) => {
    if (
      !event.dataTransfer ||
      !assetProvider().resolveSpriteAsset(sprite.value)
    ) {
      event.preventDefault();
      return;
    }
    placementAssetDrag = {
      token: crypto.randomUUID(),
      source: placementForm,
      options: placementDraftOptionsFromControls(placementForm, "add-sprite"),
    };
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData(
      PLACEMENT_ASSET_DRAG_TYPE,
      placementAssetDrag.token,
    );
  };
  row.append(renameButton, removeButton, duplicateButton);
  definitionRow.append(definitionButton);
  definitionStatus.className = "placement-add-hint";
  definitionStatus.dataset.placementDefinitionStatus = "true";
  definitionStatus.setAttribute("role", "status");
  definitionStatus.hidden = true;
  imageCard.append(spritePreview, pickImage);
  imageSection.append(
    sprite.closest(".placement-control") ?? sprite,
    imageCard,
    spriteFrame.closest(".placement-control") ?? spriteFrame,
  );
  prefabEditButton.type = "button";
  prefabEditButton.dataset.placementAction = "edit-prefab";
  setUiText(prefabEditButton, "Edit Prefab");
  prefabSelectUsersButton.type = "button";
  prefabSelectUsersButton.dataset.placementAction = "select-prefab-users";
  setUiText(prefabSelectUsersButton, "Select Objects Using It");
  librarySection.className = "placement-prefab-libraries";
  librarySection.dataset.placementPrefabLibraries = "true";
  setUiText(libraryTitle, "Shared prefab files");
  libraryHint.className = "placement-add-hint";
  setUiText(libraryHint, "A shared file holds prefabs that several scenes use. Linking or unlinking one saves this scene right away.");
  libraryRow.className = "placement-control-grid placement-control-grid-definition";
  libraryPath.placeholder = PLACEMENT_DEFAULT_PREFAB_LIBRARY;
  libraryPath.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    libraryLink.click();
  });
  libraryLink.type = "button";
  libraryLink.dataset.placementAction = "link-prefab-library";
  setUiText(libraryLink, "Link Shared File");
  libraryRow.append(libraryLink);
  libraryStatus.dataset.placementLibraryStatus = "true";
  libraryStatus.setAttribute("role", "status");
  libraryStatus.hidden = true;
  librarySection.append(libraryTitle, libraryList, libraryRow, libraryStatus, libraryHint);
  prefabSection.append(prefabGrid, prefabEditButton, prefabSelectUsersButton, prefabHint, librarySection);
  form.append(row, definitionRow, definitionStatus);
  // The empty note sits under the tiles: it explains the disabled Image tile for every kind.
  placementForm.append(palette, spriteEmpty, imageSection, prefabSection, addOptions, addHint);
  showAddKind(addKind);
  // The card and the Assets panel stand in for the image and frame selects, which stay
  // for the placement logic: frames are browsed with their thumbnails there. The prefab
  // tiles stand in for the prefab select the same way.
  for (const select of [sprite, spriteFrame, prefab]) {
    select.tabIndex = -1;
    select.closest(".placement-control")?.setAttribute("aria-hidden", "true");
  }
  spritePreview.draggable = true;
  setUiAttribute(spritePreview, "title", "Drag image into the viewport");
  spritePreview.addEventListener("dragstart", startSpriteDrag);
  form.addEventListener("submit", (event) => event.preventDefault());
  sprite.addEventListener("change", () => {
    syncPlacementSpriteFrameOptions(spriteFrame, assetProvider(), sprite.value);
    updatePlacementSpriteAssetPreview(
      spritePreview,
      assetProvider(),
      sprite.value,
      spriteFrame.value,
    );
    syncImageSection(assetProvider());
  });
  spriteFrame.addEventListener("change", () => {
    updatePlacementSpriteAssetPreview(
      spritePreview,
      assetProvider(),
      sprite.value,
      spriteFrame.value,
    );
  });

  return {
    element: form,
    placementElement: placementForm,
    placeableImage: () => sprite.value,
    setState(state) {
      const currentAssetProvider = assetProvider();
      syncPlacementSpriteAssetOptions(sprite, currentAssetProvider);
      syncPlacementSpriteFrameOptions(
        spriteFrame,
        currentAssetProvider,
        sprite.value,
      );
      updatePlacementSpriteAssetPreview(
        spritePreview,
        currentAssetProvider,
        sprite.value,
        spriteFrame.value,
      );
      syncImageSection(currentAssetProvider);
      const selected = state.selected;
      const disabled = selected === undefined;
      syncPlacementPrefabOptions(prefab, state);
      syncPrefabGrid(state, currentAssetProvider);
      // HD-2D scenes read shared prefab files, but prefabs are not edited there yet.
      librarySection.hidden = state.spatial !== undefined;
      const linked = (state.prefabLibraries ?? []).map((path): [string, number] => [
        path,
        state.objectDefinitions.filter((definition) => definition.library === path).length,
      ]);
      if (JSON.stringify(linked) !== shownLibraries) {
        shownLibraries = JSON.stringify(linked);
        libraryList.hidden = linked.length === 0;
        libraryList.replaceChildren(...linked.map(([path, count]) => {
          const item = document.createElement("li");
          const label = document.createElement("span");
          const unlink = document.createElement("button");
          item.dataset.placementPrefabLibrary = path;
          setUiText(label, uiMessage("{0} · {1} prefabs", path, count));
          unlink.type = "button";
          unlink.dataset.placementAction = "unlink-prefab-library";
          unlink.dataset.libraryPath = path;
          setUiText(unlink, "Unlink");
          item.append(label, unlink);
          return item;
        }));
      }
      prefabEditButton.disabled = !placementPrefabEditable(state, prefab.value);
      // Where the chosen prefab is in this scene: its objects are selected on the canvas.
      const prefabUsers = placementPrefabUserIds(state, prefab.value);
      prefabSelectUsersButton.dataset.prefabId = prefab.value;
      prefabSelectUsersButton.disabled = prefabUsers.length === 0;
      setUiText(prefabSelectUsersButton, uiMessage("Select Objects Using It ({0})", prefabUsers.length));
      setUiAttribute(
        prefabEditButton,
        "title",
        state.spatial ? "Prefabs cannot be edited in an HD-2D scene yet" : "Change, rename or delete the chosen prefab",
      );
      rename.disabled = disabled;
      definitionId.disabled = disabled;
      renameButton.disabled = disabled;
      // The object becomes the new prefab's first user, which a locked object cannot.
      definitionButton.disabled = disabled || selected?.visual === undefined || hasLockedSelection(state);
      setUiAttribute(
        definitionButton,
        "title",
        hasLockedSelection(state)
          ? "Unlock this object to make a prefab from it"
          : "Make a prefab that looks like this object; the object then uses it",
      );
      // What Create Prefab reported belongs to the object it was made from.
      if (!definitionStatus.hidden && selected?.instanceId !== definitionStatus.dataset.instanceId) definitionStatus.hidden = true;
      removeButton.disabled = disabled || hasLockedSelection(state);
      duplicateButton.disabled = disabled || hasLockedSelection(state);
      addId.disabled = false;
      // The installed Studio offers only project images; a project may have none yet.
      const noSprites = sprite.options.length === 0;
      sprite.disabled = noSprites;
      spriteFrame.disabled = noSprites;
      spriteTile.disabled = noSprites;
      pickImage.disabled = noSprites;
      setUiAttribute(
        spriteTile,
        "title",
        noSprites ? "Add images to the project's public/assets folder" : "",
      );
      prefab.disabled = false;
      if (document.activeElement !== rename) {
        rename.value = selected?.instanceId ?? "";
      }
      if (document.activeElement !== definitionId) {
        definitionId.value =
          selected === undefined
            ? ""
            : nextPlacementObjectDefinitionId(state, selected.instanceId);
      }
    },
  };
}

function createPlacementBehaviorBindingControls(
  resolved: ResolvedSceneAuthoringDocument,
): {
  element: HTMLFormElement;
  setState(state: ScenePlacementViewerState): void;
} {
  const form = document.createElement("form");
  const row = document.createElement("div");
  const recipes = Object.keys(resolved.behaviorRecipes.entities);
  const recipe = appendSelectControl(
    row,
    "recipe",
    "behaviorRecipe",
    recipes.length === 0 ? [""] : recipes,
  );
  const attach = document.createElement("button");
  const detach = document.createElement("button");

  form.className = "placement-controls placement-behavior-controls";
  row.className = "placement-control-grid placement-behavior-grid";
  attach.type = "button";
  setUiText(attach, "Attach");
  attach.dataset.placementAction = "attach-behavior-binding";
  detach.type = "button";
  setUiText(detach, "Detach");
  detach.dataset.placementAction = "detach-behavior-binding";
  row.append(attach, detach);
  form.append(row);
  form.addEventListener("submit", (event) => event.preventDefault());

  return {
    element: form,
    setState(state) {
      const selected = state.selected;
      const disabled = selected === undefined || recipes.length === 0;
      recipe.disabled = disabled;
      attach.disabled = disabled;
      detach.disabled =
        selected === undefined || selected.behaviorProfiles.length === 0;
      if (selected === undefined) {
        recipe.value = recipes[0] ?? "";
        return;
      }
      const currentRecipe = selected.behaviorProfiles[0];
      if (currentRecipe !== undefined && recipes.includes(currentRecipe)) {
        recipe.value = currentRecipe;
      } else if (!recipes.includes(recipe.value)) {
        recipe.value = recipes[0] ?? "";
      }
    },
  };
}

function createPlacementSpriteAssetPreview(): HTMLElement {
  const preview = document.createElement("div");
  const image = document.createElement("div");
  const text = document.createElement("div");
  const label = document.createElement("span");
  const meta = document.createElement("span");
  preview.className = "placement-asset-preview";
  preview.dataset.placementSpritePreview = "true";
  image.className = "placement-asset-preview-image";
  text.className = "placement-asset-preview-text";
  label.className = "placement-asset-preview-label";
  meta.className = "placement-asset-preview-meta";
  text.append(label, meta);
  preview.append(image, text);
  return preview;
}

function updatePlacementSpriteAssetPreview(
  preview: HTMLElement,
  assetProvider: ScenePlacementAssetProvider,
  assetId: string,
  frameId?: string,
): void {
  const asset = assetProvider.resolveSpriteAsset(assetId);
  const frame =
    frameId === undefined || frameId.length === 0
      ? undefined
      : assetProvider.resolveSpriteFrame(assetId, frameId);
  const image = preview.querySelector<HTMLElement>(
    ".placement-asset-preview-image",
  );
  const label = preview.querySelector<HTMLElement>(
    ".placement-asset-preview-label",
  );
  const meta = preview.querySelector<HTMLElement>(
    ".placement-asset-preview-meta",
  );
  preview.dataset.assetId = asset?.id ?? "";
  preview.dataset.frameId = frame?.id ?? "";
  const width = frame?.width ?? asset?.width;
  const height = frame?.height ?? asset?.height;
  if (image !== null) {
    // Atlas frames share the atlas image; a frame with an image of its own needs no crop.
    const own =
      frame?.thumbnailUrl !== undefined &&
      frame.thumbnailUrl !== asset?.thumbnailUrl;
    showPlacementThumbnail(
      image,
      own ? frame.thumbnailUrl : asset?.thumbnailUrl,
      own || frame === undefined
        ? undefined
        : {
            uv: frame.frame,
            ...(width && height ? { aspect: width / height } : {}),
          },
    );
  }
  const assetLabel = asset?.label ?? asset?.id ?? "";
  if (label !== null) {
    // A frame reads by its own name; its atlas moves to the second line.
    if (asset === undefined) setUiText(label, "Missing asset");
    else label.textContent = frame === undefined ? assetLabel : (frame.label ?? frame.id);
    label.title = asset === undefined ? "" : frame === undefined ? assetLabel : `${assetLabel} / ${frame.label ?? frame.id}`;
  }
  if (meta !== null) {
    const size = width === undefined || height === undefined ? "" : `${width}×${height}`;
    meta.textContent = [frame === undefined ? "" : assetLabel, size].filter(Boolean).join(" · ");
  }
}

function syncPlacementSpriteFrameOptions(
  select: HTMLSelectElement,
  assetProvider: ScenePlacementAssetProvider,
  assetId: string,
): void {
  const frames = assetProvider.listSpriteFrames(assetId);
  const current = select.value;
  const frameIds = frames.map((frame) => frame.id);
  const previous = Array.from(select.options).map((option) => option.value);
  const next = ["", ...frameIds];
  if (
    previous.length === next.length &&
    previous.every((id, index) => id === next[index])
  ) {
    return;
  }
  const options: HTMLOptionElement[] = [];
  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  setUiText(defaultOption, "default");
  options.push(defaultOption);
  for (const frame of frames) {
    const option = document.createElement("option");
    option.value = frame.id;
    option.textContent = frame.label ?? frame.id;
    options.push(option);
  }
  select.replaceChildren(...options);
  select.value =
    current.length > 0 && frameIds.includes(current)
      ? current
      : (frames[0]?.id ?? "");
}

const PLACEMENT_VISUAL_SHAPES = [
  { value: "rect", label: "Rect", icon: "rect" },
  { value: "circle", label: "Circle", icon: "circle" },
  { value: "point", label: "Point", icon: "point" },
  { value: "sprite", label: "Image", icon: "image" },
] as const satisfies readonly PlacementShapeChoice[];

const PLACEMENT_COLLIDER_SHAPES = [
  { value: "none", label: "None", icon: "none" },
  { value: "aabb", label: "Box", icon: "rect" },
  { value: "circle", label: "Circle", icon: "circle" },
  { value: "capsule", label: "Capsule", icon: "capsule" },
  { value: "orientedBox", label: "Rotated Box", icon: "orientedBox" },
  { value: "convexPolygon", label: "Polygon", icon: "polygon" },
] as const satisfies readonly PlacementShapeChoice[];

interface PlacementShapeChoice {
  value: string;
  label: string;
  icon: PlacementShapeIconName;
}

/** A row of icon buttons that picks one shape, with the current shape's name beside the caption. */
function createPlacementShapePicker(
  caption: string,
  field: "visual" | "collider",
  choices: readonly PlacementShapeChoice[],
) {
  const element = document.createElement("div");
  const head = document.createElement("div");
  const title = document.createElement("span");
  const current = document.createElement("output");
  const group = document.createElement("div");
  element.className = "placement-shape-picker";
  head.className = "placement-shape-picker-head";
  group.className = "placement-shape-picker-options";
  group.setAttribute("role", "group");
  setUiText(title, caption);
  setUiAttribute(group, "aria-label", caption);
  head.append(title, current);
  const buttons = choices.map((choice) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset[field === "visual" ? "placementVisualShape" : "placementColliderShape"] = choice.value;
    button.setAttribute("aria-pressed", "false");
    setUiAttribute(button, "aria-label", choice.label);
    setUiAttribute(button, "title", choice.label);
    button.append(placementShapeIcon(choice.icon));
    group.append(button);
    return button;
  });
  element.append(head, group);
  return {
    element,
    buttons,
    /** Presses `value`; `unavailable` names why another shape cannot be picked right now. */
    select(value: string, disabled: boolean, unavailable: (value: string) => string | undefined = () => undefined) {
      for (const [index, button] of buttons.entries()) {
        const shape = choices[index].value;
        const reason = shape === value ? undefined : unavailable(shape);
        button.setAttribute("aria-pressed", String(shape === value));
        button.disabled = disabled || reason !== undefined;
        setUiAttribute(button, "title", reason ?? choices[index].label);
      }
      const choice = choices.find((item) => item.value === value);
      setUiText(current, choice?.label ?? value);
    },
  };
}

function createPlacementComponentControls(summaries: {
  visualDetails: HTMLDListElement;
  colliderDetails: HTMLDListElement;
  placeableImage(): string;
  prefabEdit(): PlacementPrefabEditTarget | undefined;
}): {
  element: HTMLFormElement;
  setState(state: ScenePlacementViewerState): void;
  hasPendingEdits(): boolean;
} {
  const form = document.createElement("form");
  const visualRow = document.createElement("div");
  const colliderRow = document.createElement("div");
  const actionRow = document.createElement("div");
  const fields = {
    visualKind: appendComponentSelectControl(
      visualRow,
      "visual",
      "visualKind",
      ["primitive", "sprite"],
    ),
    primitiveShape: appendComponentSelectControl(
      visualRow,
      "shape",
      "primitiveShape",
      ["rect", "circle", "point"],
    ),
    visualWidth: appendComponentNumberControl(
      visualRow,
      "width",
      "visualWidth",
      "1",
      "1",
    ),
    visualHeight: appendComponentNumberControl(
      visualRow,
      "height",
      "visualHeight",
      "1",
      "1",
    ),
    visualRadius: appendComponentNumberControl(
      visualRow,
      "radius",
      "visualRadius",
      "1",
      "1",
    ),
    visualColor: appendComponentColorControl(visualRow, "color", "visualColor"),
    colliderType: appendComponentSelectControl(
      colliderRow,
      "collider",
      "colliderType",
      ["none", "aabb", "circle", "capsule", "orientedBox", "convexPolygon"],
    ),
    colliderWidth: appendComponentNumberControl(
      colliderRow,
      "collider w",
      "colliderWidth",
      "1",
      "1",
    ),
    colliderHeight: appendComponentNumberControl(
      colliderRow,
      "collider h",
      "colliderHeight",
      "1",
      "1",
    ),
    colliderRadius: appendComponentNumberControl(
      colliderRow,
      "collider r",
      "colliderRadius",
      "1",
      "1",
    ),
    colliderStartX: appendComponentNumberControl(
      colliderRow,
      "start x",
      "colliderStartX",
      "1",
    ),
    colliderStartY: appendComponentNumberControl(
      colliderRow,
      "start y",
      "colliderStartY",
      "1",
    ),
    colliderEndX: appendComponentNumberControl(
      colliderRow,
      "end x",
      "colliderEndX",
      "1",
    ),
    colliderEndY: appendComponentNumberControl(
      colliderRow,
      "end y",
      "colliderEndY",
      "1",
    ),
    colliderRotation: appendComponentNumberControl(
      colliderRow,
      "Rotation (rad)",
      "colliderRotation",
      "0.01",
    ),
    colliderVertices: appendComponentTextareaControl(
      colliderRow,
      "vertices",
      "colliderVertices",
    ),
    colliderOffsetX: appendComponentNumberControl(
      colliderRow,
      "offset x",
      "colliderOffsetX",
      "1",
    ),
    colliderOffsetY: appendComponentNumberControl(
      colliderRow,
      "offset y",
      "colliderOffsetY",
      "1",
    ),
    colliderEnabled: appendComponentCheckboxControl(
      colliderRow,
      "enabled",
      "colliderEnabled",
    ),
    colliderTrigger: appendComponentCheckboxControl(
      colliderRow,
      "trigger",
      "colliderTrigger",
    ),
    layer: appendComponentSelectControl(
      colliderRow,
      "Collision Group",
      "layer",
      PLACEMENT_COLLISION_LAYERS,
    ),
  };
  // Shapes are picked with icons; the hidden selects stay the fields' source of truth.
  const visualPicker = createPlacementShapePicker("Shape", "visual", PLACEMENT_VISUAL_SHAPES);
  const colliderPicker = createPlacementShapePicker("Collider", "collider", PLACEMENT_COLLIDER_SHAPES);
  const visualDiagram = createPlacementShapeDiagram();
  const colliderDiagram = createPlacementShapeDiagram();
  for (const select of [fields.visualKind, fields.primitiveShape, fields.colliderType]) {
    const wrapper = select.closest("label");
    if (wrapper) wrapper.hidden = true;
  }
  visualRow.prepend(visualPicker.element, visualDiagram.element);
  colliderRow.prepend(colliderPicker.element, colliderDiagram.element);
  visualPicker.element.addEventListener("click", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>("button[data-placement-visual-shape]")
      : null;
    const shape = button?.dataset.placementVisualShape;
    if (!button || button.disabled || shape === undefined) return;
    const wasImage = fields.visualKind.value === "sprite";
    // The pressed shape changes nothing; applying anyway would rewrite components (and a marker).
    if (shape === (wasImage ? "sprite" : fields.primitiveShape.value)) return;
    if (shape === "sprite") {
      // A new image shows its own colors; a former image's shape gets the default fill.
      if (!wasImage) fields.visualColor.value = UNCOLORED_VISUAL_COLOR;
      fields.visualKind.value = "sprite";
    } else {
      if (wasImage && fields.visualColor.value === UNCOLORED_VISUAL_COLOR)
        fields.visualColor.value = DEFAULT_PRIMITIVE_COLOR;
      fields.visualKind.value = "primitive";
      fields.primitiveShape.value = shape;
    }
    fields.visualKind.dispatchEvent(new Event("change", { bubbles: true }));
  });
  colliderPicker.element.addEventListener("click", (event) => {
    const button = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>("button[data-placement-collider-shape]")
      : null;
    const type = button?.dataset.placementColliderShape;
    if (!button || button.disabled || type === undefined || type === fields.colliderType.value) return;
    fields.colliderType.value = type;
    fields.colliderType.dispatchEvent(new Event("change", { bubbles: true }));
  });
  const syncFields = () => {
    syncPlacementComponentFieldState(fields);
    const visualShape = fields.visualKind.value === "sprite" ? "sprite" : fields.primitiveShape.value;
    // A shape becomes an image only when the project has one to show.
    visualPicker.select(visualShape, fields.visualKind.disabled, (shape) =>
      shape === "sprite" && summaries.placeableImage() === ""
        ? "Add images to the project's public/assets folder"
        : undefined,
    );
    colliderPicker.select(fields.colliderType.value, fields.colliderType.disabled);
    for (const [diagram, spec] of [
      [visualDiagram, placementVisualDiagramSpec(fields)],
      [colliderDiagram, placementColliderDiagramSpec(fields)],
    ] as const) {
      if (diagram.update(spec) && spec) setUiAttribute(diagram.element, "aria-label", describePlacementShapeDiagram(spec));
    }
  };
  const apply = document.createElement("button");
  let syncedInstanceId: string | undefined;
  const synchronized = new Map<Element, string | boolean>();
  const currentValue = (field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) =>
    field instanceof HTMLInputElement && field.type === "checkbox" ? field.checked : field.value;
  const capture = () => { for (const field of Object.values(fields)) synchronized.set(field, currentValue(field)); };

  form.className = "placement-controls placement-component-controls";
  visualRow.className = "placement-control-grid placement-component-grid";
  colliderRow.className = "placement-control-grid placement-component-grid";
  actionRow.className = "placement-component-actions";
  apply.type = "button";
  setUiText(apply, "Apply Components");
  apply.dataset.placementAction = "apply-components";
  actionRow.append(apply);
  form.append(
    createPlacementInspectorSection(
      "Visual",
      createPlacementInspectorSectionBody(summaries.visualDetails, visualRow),
    ),
    createPlacementInspectorSection(
      "Collider",
      createPlacementInspectorSectionBody(
        summaries.colliderDetails,
        colliderRow,
      ),
    ),
    actionRow,
  );
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", syncFields);
  form.addEventListener("change", syncFields);

  return {
    element: form,
    hasPendingEdits: () => Object.values(fields).some(field => !field.disabled && synchronized.get(field) !== currentValue(field)),
    setState(state) {
      const definition = summaries.prefabEdit();
      const selected = definition ?? state.selected;
      // A prefab drawn by game code has no components for these controls to change.
      const disabled = selected === undefined || selected.componentTemplate !== undefined ||
        (definition !== undefined && !definition.hasDataSceneComponents);
      const key = definition ? `prefab:${definition.id}:${definition.editVariant?.id ?? ""}` : state.selected?.instanceId;
      form.dataset.componentTemplate = selected?.componentTemplate ?? "";
      setUiText(apply, definition?.editVariant ? "Apply to Variant" : definition ? "Apply to Prefab" : "Apply Components");
      apply.disabled = disabled;
      for (const field of Object.values(fields)) {
        field.disabled = disabled;
      }
      if (selected === undefined) {
        syncedInstanceId = undefined;
        clearPlacementComponentFields(fields);
        capture();
        syncFields();
        return;
      }
      if (
        syncedInstanceId !== key ||
        !form.contains(document.activeElement)
      ) {
        syncedInstanceId = key;
        populatePlacementComponentFields(fields, selected);
        capture();
      }
      syncFields();
    },
  };
}

interface PlacementComponentControlFields {
  visualKind: HTMLSelectElement;
  primitiveShape: HTMLSelectElement;
  visualWidth: HTMLInputElement;
  visualHeight: HTMLInputElement;
  visualRadius: HTMLInputElement;
  visualColor: HTMLInputElement;
  colliderType: HTMLSelectElement;
  colliderWidth: HTMLInputElement;
  colliderHeight: HTMLInputElement;
  colliderRadius: HTMLInputElement;
  colliderStartX: HTMLInputElement;
  colliderStartY: HTMLInputElement;
  colliderEndX: HTMLInputElement;
  colliderEndY: HTMLInputElement;
  colliderRotation: HTMLInputElement;
  colliderVertices: HTMLTextAreaElement;
  colliderOffsetX: HTMLInputElement;
  colliderOffsetY: HTMLInputElement;
  colliderEnabled: HTMLInputElement;
  colliderTrigger: HTMLInputElement;
  layer: HTMLSelectElement;
}

function populatePlacementComponentFields(
  fields: PlacementComponentControlFields,
  selected: PlacementComponentTarget,
): void {
  const visual = selected.visual;
  if (visual?.kind === "sprite") {
    fields.visualKind.value = "sprite";
    fields.primitiveShape.value = "rect";
    setNumberInputValue(fields.visualWidth, visual.width);
    setNumberInputValue(fields.visualHeight, visual.height);
    setNumberInputValue(
      fields.visualRadius,
      Math.max(1, Math.min(visual.width, visual.height) * 0.5),
    );
    fields.visualColor.value = normalizedPlacementColor(
      visual.tint ?? visual.color ?? UNCOLORED_VISUAL_COLOR,
    );
  } else {
    const primitive = visual?.kind === "primitive" ? visual : undefined;
    const shape = primitive?.shape ?? "rect";
    fields.visualKind.value = "primitive";
    fields.primitiveShape.value = shape;
    setNumberInputValue(fields.visualWidth, primitive?.width ?? 48);
    setNumberInputValue(
      fields.visualHeight,
      primitive?.height ?? (shape === "rect" ? 32 : (primitive?.width ?? 48)),
    );
    setNumberInputValue(
      fields.visualRadius,
      primitive?.radius ?? Math.max(1, (primitive?.width ?? 36) * 0.5),
    );
    fields.visualColor.value = normalizedPlacementColor(
      primitive?.color ?? UNCOLORED_VISUAL_COLOR,
    );
  }

  const collider = selected.collider;
  fields.colliderType.value = placementComponentColliderType(collider);
  populatePlacementDefaultColliderFields(fields, visual);
  if (collider?.type === "aabb") {
    setNumberInputValue(fields.colliderWidth, collider.halfWidth * 2);
    setNumberInputValue(fields.colliderHeight, collider.halfHeight * 2);
    setNumberInputValue(
      fields.colliderRadius,
      Math.max(1, Math.min(collider.halfWidth, collider.halfHeight)),
    );
  } else if (collider?.type === "circle") {
    setNumberInputValue(fields.colliderWidth, collider.radius * 2);
    setNumberInputValue(fields.colliderHeight, collider.radius * 2);
    setNumberInputValue(fields.colliderRadius, collider.radius);
  } else if (collider?.type === "capsule") {
    setNumberInputValue(fields.colliderRadius, collider.radius);
    setNumberInputValue(fields.colliderStartX, collider.startX);
    setNumberInputValue(fields.colliderStartY, collider.startY);
    setNumberInputValue(fields.colliderEndX, collider.endX);
    setNumberInputValue(fields.colliderEndY, collider.endY);
  } else if (collider?.type === "orientedBox") {
    setNumberInputValue(fields.colliderWidth, collider.halfWidth * 2);
    setNumberInputValue(fields.colliderHeight, collider.halfHeight * 2);
    setNumberInputValue(
      fields.colliderRadius,
      Math.max(1, Math.min(collider.halfWidth, collider.halfHeight)),
    );
    setNumberInputValue(fields.colliderRotation, collider.rotationRadians);
  } else if (collider?.type === "convexPolygon") {
    setNumberInputValue(fields.colliderRotation, collider.rotationRadians);
    fields.colliderVertices.value = formatPlacementColliderVertices(
      collider.vertices,
    );
  }
  if (collider !== undefined && collider.type !== "none") {
    setNumberInputValue(fields.colliderOffsetX, collider.offsetX);
    setNumberInputValue(fields.colliderOffsetY, collider.offsetY);
    fields.colliderEnabled.checked = collider.enabled;
    fields.colliderTrigger.checked = collider.isTrigger;
  } else {
    setNumberInputValue(fields.colliderOffsetX, 0);
    setNumberInputValue(fields.colliderOffsetY, 0);
    fields.colliderEnabled.checked = true;
    fields.colliderTrigger.checked = false;
  }
  fields.layer.value = selected.componentLayer?.name ?? "wall";
}

function placementComponentColliderType(
  collider: ResolvedDataSceneColliderComponent | undefined,
): PlacementComponentColliderType {
  if (collider === undefined) {
    return "none";
  }
  return collider.type;
}

function populatePlacementDefaultColliderFields(
  fields: PlacementComponentControlFields,
  visual: ResolvedDataSceneObjectVisual | undefined,
): void {
  const width = visual?.bounds.width ?? 32;
  const height = visual?.bounds.height ?? width;
  const halfWidth = width * 0.5;
  const halfHeight = height * 0.5;
  const radius = Math.max(1, Math.min(width, height) * 0.5);
  setNumberInputValue(fields.colliderWidth, width);
  setNumberInputValue(fields.colliderHeight, height);
  setNumberInputValue(fields.colliderRadius, radius);
  setNumberInputValue(fields.colliderStartX, 0);
  setNumberInputValue(fields.colliderStartY, -Math.max(1, height * 0.25));
  setNumberInputValue(fields.colliderEndX, 0);
  setNumberInputValue(fields.colliderEndY, Math.max(1, height * 0.25));
  setNumberInputValue(fields.colliderRotation, 0);
  fields.colliderVertices.value = formatPlacementColliderVertices([
    { x: -halfWidth, y: -halfHeight },
    { x: halfWidth, y: -halfHeight },
    { x: halfWidth, y: halfHeight },
    { x: -halfWidth, y: halfHeight },
  ]);
}

function formatPlacementColliderVertices(
  vertices: readonly { readonly x: number; readonly y: number }[],
): string {
  return JSON.stringify(
    vertices.map((vertex) => ({ x: vertex.x, y: vertex.y })),
  );
}

function clearPlacementComponentFields(
  fields: PlacementComponentControlFields,
): void {
  fields.visualKind.value = "primitive";
  fields.primitiveShape.value = "rect";
  fields.visualWidth.value = "";
  fields.visualHeight.value = "";
  fields.visualRadius.value = "";
  fields.visualColor.value = UNCOLORED_VISUAL_COLOR;
  fields.colliderType.value = "none";
  fields.colliderWidth.value = "";
  fields.colliderHeight.value = "";
  fields.colliderRadius.value = "";
  fields.colliderStartX.value = "";
  fields.colliderStartY.value = "";
  fields.colliderEndX.value = "";
  fields.colliderEndY.value = "";
  fields.colliderRotation.value = "";
  fields.colliderVertices.value = "";
  fields.colliderOffsetX.value = "";
  fields.colliderOffsetY.value = "";
  fields.colliderEnabled.checked = true;
  fields.colliderTrigger.checked = false;
  fields.layer.value = "wall";
}

function syncPlacementComponentFieldState(
  fields: PlacementComponentControlFields,
): void {
  const visualLocked = fields.visualKind.disabled;
  const colliderLocked = fields.colliderType.disabled;
  const primitive =
    (fields.visualKind.value as PlacementComponentVisualKind) === "primitive";
  const shape = fields.primitiveShape.value as DataScenePrimitiveVisualShape;
  const type = fields.colliderType.value as PlacementComponentColliderType;
  const box = type === "aabb" || type === "orientedBox";
  const collides = type !== "none";
  // Only the selected shape's fields show; the rest are disabled so they never apply.
  const visualFields: [HTMLInputElement, boolean][] = [
    [fields.visualWidth, !primitive || shape !== "circle"],
    [fields.visualHeight, !primitive || shape === "rect"],
    [fields.visualRadius, primitive && shape === "circle"],
  ];
  const colliderFields: [HTMLInputElement | HTMLTextAreaElement, boolean][] = [
    [fields.colliderWidth, box],
    [fields.colliderHeight, box],
    [fields.colliderRadius, type === "circle" || type === "capsule"],
    [fields.colliderStartX, type === "capsule"],
    [fields.colliderStartY, type === "capsule"],
    [fields.colliderEndX, type === "capsule"],
    [fields.colliderEndY, type === "capsule"],
    [fields.colliderRotation, type === "orientedBox" || type === "convexPolygon"],
    [fields.colliderVertices, type === "convexPolygon"],
    [fields.colliderOffsetX, collides],
    [fields.colliderOffsetY, collides],
    [fields.colliderEnabled, collides],
    [fields.colliderTrigger, collides],
  ];
  fields.primitiveShape.disabled = visualLocked || !primitive;
  for (const [field, relevant] of visualFields) {
    field.disabled = visualLocked || !relevant;
    const wrapper = field.closest("label");
    if (wrapper) wrapper.hidden = !relevant;
  }
  for (const [field, relevant] of colliderFields) {
    field.disabled = colliderLocked || !relevant;
    const wrapper = field.closest("label");
    if (wrapper) wrapper.hidden = !relevant;
  }
}

function placementVisualDiagramSpec(
  fields: PlacementComponentControlFields,
): PlacementShapeDiagramSpec | undefined {
  const width = fields.visualWidth.valueAsNumber,
    height = fields.visualHeight.valueAsNumber;
  if (fields.visualKind.value === "sprite") return { kind: "box", width, height };
  if (fields.primitiveShape.value === "circle")
    return { kind: "circle", radius: fields.visualRadius.valueAsNumber };
  if (fields.primitiveShape.value === "point") return { kind: "point" };
  return { kind: "box", width, height };
}

function placementColliderDiagramSpec(
  fields: PlacementComponentControlFields,
): PlacementShapeDiagramSpec | undefined {
  const rotationRadians = fields.colliderRotation.valueAsNumber;
  switch (fields.colliderType.value as PlacementComponentColliderType) {
    case "aabb":
      return { kind: "box", width: fields.colliderWidth.valueAsNumber, height: fields.colliderHeight.valueAsNumber };
    case "orientedBox":
      return { kind: "box", width: fields.colliderWidth.valueAsNumber, height: fields.colliderHeight.valueAsNumber, rotationRadians };
    case "circle":
      return { kind: "circle", radius: fields.colliderRadius.valueAsNumber };
    case "capsule":
      return {
        kind: "capsule",
        radius: fields.colliderRadius.valueAsNumber,
        start: { x: fields.colliderStartX.valueAsNumber, y: fields.colliderStartY.valueAsNumber },
        end: { x: fields.colliderEndX.valueAsNumber, y: fields.colliderEndY.valueAsNumber },
      };
    case "convexPolygon": {
      try {
        const vertices: unknown = JSON.parse(fields.colliderVertices.value);
        if (
          Array.isArray(vertices) &&
          vertices.every((vertex) => typeof vertex?.x === "number" && typeof vertex?.y === "number")
        )
          return { kind: "polygon", vertices, rotationRadians };
      } catch {
        // Half-typed vertices draw nothing until they parse.
      }
      return undefined;
    }
    default:
      return undefined;
  }
}

function describePlacementShapeDiagram(spec: PlacementShapeDiagramSpec): UiContent {
  switch (spec.kind) {
    case "box":
      return uiMessage("Width {0}, height {1}", spec.width, spec.height);
    case "circle":
    case "capsule":
      return uiMessage("Radius {0}", spec.radius);
    case "polygon":
      return uiMessage("{0} vertices", spec.vertices.length);
    case "point":
      return uiMessage("Point");
  }
}

function installPlacementSelection(
  root: HTMLElement,
  viewer: ScenePlacementViewer,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): void {
  root.addEventListener("click", (event) => {
    // Icon buttons receive clicks on their SVG, not on the button itself.
    const target = event.target instanceof Element ? event.target.closest("button") : null;
    if (!target) {
      return;
    }
    if (target.dataset.placementLockInstance) {
      documentSession?.finishEdit();
      const id = target.dataset.placementLockInstance;
      setState(
        viewer.setInstancesLocked(
          [id],
          !viewer.state().lockedInstanceIds.includes(id),
        ),
      );
      return;
    }
    const instanceId = target.dataset.instanceId;
    if (instanceId === undefined) {
      return;
    }
    if (event.shiftKey && viewer.state().selectedInstanceId) {
      const state = viewer.state(),
        ids = state.instances.map((instance) => instance.instanceId);
      const from = ids.indexOf(state.selectedInstanceId!),
        to = ids.indexOf(instanceId);
      setState(
        viewer.selectInstances(
          [
            ...state.selectedInstanceIds,
            ...ids.slice(Math.min(from, to), Math.max(from, to) + 1),
          ]
            .filter((id) => id !== instanceId)
            .concat(instanceId),
        ),
      );
    } else if (event.ctrlKey || event.metaKey)
      setState(togglePlacementSelection(viewer, instanceId));
    else setState(viewer.selectInstance(instanceId));
  });
}

function installPlacementTransformControls(
  root: HTMLElement,
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
  save: PlacementSaveControls,
): void {
  root.addEventListener("input", (event) => {
    try {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) {
        return;
      }
      if (target.dataset.placementSnapToggle === "true") {
        interaction.enabled = target.checked;
        publishPlacementInteraction(interaction);
        if (interaction.enabled) {
          snapSelectedInstance(viewer, interaction, setState);
        }
        return;
      }
      if (target.dataset.placementSnapGrid === "true") {
        const value = numberInputValue(target);
        if (value !== undefined && value > 0) {
          interaction.gridSize = value;
          publishPlacementInteraction(interaction);
          if (interaction.enabled) {
            snapSelectedInstance(viewer, interaction, setState);
          } else {
            setState(viewer.state());
          }
        }
        return;
      }
      const field = target.dataset.placementTransformField;
      if (field !== undefined) {
        applyTransformInput(viewer, interaction, field, target, setState);
      }
    } catch (error) {
      reportPlacementEditFailure(viewer, setState, error);
    }
  });

  root.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLButtonElement)) {
      return;
    }
    if (target.dataset.placementAction === "clear-draft") {
      try {
        setState(viewer.clearDraftPatch());
      } catch (error) {
        reportPlacementEditFailure(viewer, setState, error);
      }
      return;
    }
    if (target.dataset.placementAction === "save-draft") {
      void save.saveDraft();
    }
  });
}

function installPlacementEditControls(
  root: HTMLElement,
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  assetProvider: PlacementAssetProviderGetter,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
  componentSource: PlacementComponentSource,
  libraries: PlacementPrefabLibraryHooks,
): void {
  const invalidatePlacementTool = (event: Event) => {
    if (
      !(event.target instanceof Element) ||
      !event.target.matches(
        "[data-placement-add-sprite], [data-placement-add-sprite-frame], [data-placement-add-prefab], [data-placement-add-rotation], [data-placement-add-scale]",
      ) ||
      (!interaction.pendingAdd && !placementAssetDrag)
    )
      return;
    // The ghost and card refer to the captured asset/settings. Require an
    // explicit re-arm rather than committing different live control values.
    resetPlacementAdd(interaction);
    setState(viewer.state());
  };
  root.addEventListener("input", invalidatePlacementTool);
  root.addEventListener("change", invalidatePlacementTool);
  // The prefab strip's fields: which variant Properties edits, which variant an object uses, and
  // the place and variant of a child of the prefab being edited.
  root.addEventListener("change", (event) => {
    const target = event.target;
    const report = (error: unknown) => {
      setState(viewer.state());
      const status = root.querySelector<HTMLElement>("[data-placement-prefab-status]");
      if (status) {
        setUiText(status, uiMessage("{0}", placementErrorMessage(error)));
        status.hidden = false;
      }
    };
    const childField = target instanceof HTMLInputElement || target instanceof HTMLSelectElement
      ? target.dataset.placementPrefabChildField
      : undefined;
    if (childField !== undefined) {
      const field = target as HTMLInputElement | HTMLSelectElement;
      const definition = placementPrefabEditDefinition(interaction, viewer.state());
      const childId = field.dataset.childId;
      if (definition === undefined || childId === undefined) return;
      try {
        if (childField === "variant") {
          setState(viewer.updateObjectDefinitionChild(definition.id, childId, { variant: field.value === "" ? null : field.value }));
          return;
        }
        const value = Number(field.value);
        if (field.value.trim() === "" || !Number.isFinite(value)) throw new PlacementUiError("Enter a number.");
        setState(viewer.updateObjectDefinitionChild(definition.id, childId,
          childField === "rotation" ? { rotationRadians: (value * Math.PI) / 180 } : { [childField]: value }));
      } catch (error) {
        report(error);
      }
      return;
    }
    if (!(target instanceof HTMLSelectElement)) return;
    if (target.dataset.placementPrefabVariantTarget === "true") {
      interaction.prefabVariantEdit = target.value === "" ? undefined : target.value;
      setState(viewer.state());
      return;
    }
    if (target.dataset.placementInstanceVariant !== "true") return;
    const state = viewer.state();
    if (state.selected === undefined || hasLockedSelection(state)) return;
    try {
      setState(viewer.updateInstanceVariant(state.selected.instanceId, target.value === "" ? null : target.value));
    } catch (error) {
      report(error);
    }
  });
  root.addEventListener("click", (event) => {
    try {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) {
        return;
      }
      if (target.dataset.placementAction === "rename-selected") {
        const selected = viewer.state().selected;
        const input = root.querySelector<HTMLInputElement>(
          "input[data-placement-rename-id='true']",
        );
        const nextInstanceId = input?.value.trim();
        if (
          selected !== undefined &&
          nextInstanceId !== undefined &&
          nextInstanceId.length > 0
        ) {
          setState(viewer.renameInstance(selected.instanceId, nextInstanceId));
        }
        return;
      }
      if (target.dataset.placementAction === "create-object-definition") {
        const selected = viewer.state().selected;
        const input = root.querySelector<HTMLInputElement>(
          "input[data-placement-definition-id='true']",
        );
        const definitionId = input?.value.trim();
        if (
          selected === undefined ||
          definitionId === undefined ||
          definitionId.length === 0
        ) {
          return;
        }
        const status = root.querySelector<HTMLElement>("[data-placement-definition-status]");
        if (status) status.hidden = true;
        try {
          clearPlacementDefinitionError(root);
          const definition = placementObjectDefinitionFromSelected(selected, componentSource(selected.instanceId));
          // The object becomes the new prefab's first user. One that would lose what its prefab gives
          // it keeps that prefab, and the new one is made all the same.
          let kept: unknown;
          let state: ScenePlacementViewerState;
          try {
            state = viewer.addObjectDefinition(definitionId, definition, { instanceId: selected.instanceId });
          } catch (error) {
            state = viewer.addObjectDefinition(definitionId, definition);
            kept = error;
          }
          setState(state);
          if (status) {
            status.dataset.instanceId = selected.instanceId;
            setUiText(status, kept === undefined
              ? uiMessage("{0} now uses prefab {1}.", selected.instanceId, definitionId)
              : placementKeptPrefabMessage(selected.instanceId, selected.prefab, definitionId, kept));
            status.hidden = false;
          }
        } catch (error) {
          reportPlacementDefinitionError(root, error);
        }
        return;
      }
      if (
        target.dataset.placementAction === "edit-prefab" ||
        target.dataset.placementAction === "edit-selected-prefab"
      ) {
        const id = target.dataset.placementAction === "edit-prefab"
          ? root.querySelector<HTMLSelectElement>("select[data-placement-add-prefab='true']")?.value
          : viewer.state().selected?.prefab;
        if (id === undefined || !placementPrefabEditable(viewer.state(), id)) return;
        documentSession?.finishEdit();
        // The armed placement and the selection both belong to objects; a prefab is edited alone.
        resetPlacementAdd(interaction);
        publishPlacementInteraction(interaction);
        if (viewer.state().selectedInstanceIds.length > 0) viewer.selectInstances([]);
        interaction.prefabEdit = id;
        interaction.prefabVariantEdit = undefined;
        setState(viewer.state());
        // Properties opens by itself only when no prefab was being edited; asked again, for this
        // prefab or another one, it must open too, or the click looks like it did nothing.
        root.querySelector<HTMLElement>(".placement-inspector-header [role=tablist] [data-placement-panel-tab='properties']:not([aria-selected='true'])")?.click();
        return;
      }
      if (target.dataset.placementAction === "select-prefab-users") {
        const id = target.dataset.prefabId;
        if (!id) return;
        const ids = placementPrefabUserIds(viewer.state(), id);
        documentSession?.finishEdit();
        // Choosing objects ends an armed placement and a prefab edit, like a click on the canvas.
        resetPlacementAdd(interaction);
        interaction.prefabEdit = undefined;
        interaction.prefabVariantEdit = undefined;
        publishPlacementInteraction(interaction);
        setState(viewer.selectInstances(ids));
        return;
      }
      if (target.dataset.placementAction === "finish-prefab-edit") {
        interaction.prefabEdit = undefined;
        interaction.prefabVariantEdit = undefined;
        setState(viewer.state());
        return;
      }
      if (
        target.dataset.placementAction === "link-prefab-library" ||
        target.dataset.placementAction === "unlink-prefab-library"
      ) {
        const link = target.dataset.placementAction === "link-prefab-library";
        const status = root.querySelector<HTMLElement>("[data-placement-library-status]");
        const input = root.querySelector<HTMLInputElement>("input[data-placement-link-library-path='true']");
        const path = link ? input?.value.trim() : target.dataset.libraryPath;
        const report = (content: Parameters<typeof setUiText>[1]) => {
          if (status === null) return;
          setUiText(status, content);
          status.hidden = false;
        };
        if (path === undefined || path.length === 0) {
          // The grey path in the empty field is only an example, so say what to type.
          if (link) {
            report(uiMessage("Type the path of a shared prefab file that exists, such as {0}. To make a new one, edit a prefab and use Move to Shared File.", PLACEMENT_DEFAULT_PREFAB_LIBRARY));
            input?.focus();
          }
          return;
        }
        if (status) status.hidden = true;
        void (link ? libraries.link(path) : libraries.unlink(path)).then(
          () => {
            if (link && input) input.value = "";
            report(uiMessage(link ? "Linked {0}" : "Unlinked {0}", path));
          },
          (error: unknown) => report(error instanceof PlacementUiError ? error.content : uiMessage("{0}", placementErrorMessage(error))),
        );
        return;
      }
      const prefabAction = target.dataset.placementAction;
      if (
        prefabAction === "rename-prefab" ||
        prefabAction === "remove-prefab" ||
        prefabAction === "reset-to-prefab" ||
        prefabAction === "follow-prefab-field" ||
        prefabAction === "move-prefab-to-library" ||
        prefabAction === "move-prefab-to-scene" ||
        prefabAction === "add-prefab-variant" ||
        prefabAction === "rename-prefab-variant" ||
        prefabAction === "remove-prefab-variant" ||
        prefabAction === "follow-base-field" ||
        prefabAction === "add-prefab-child" ||
        prefabAction === "remove-prefab-child"
      ) {
        const status = root.querySelector<HTMLElement>("[data-placement-prefab-status]");
        const report = (content: Parameters<typeof setUiText>[1]) => {
          if (status === null) return;
          setUiText(status, content);
          status.hidden = false;
        };
        const fail = (error: unknown) => {
          setState(viewer.state());
          report(error instanceof PlacementUiError ? error.content : uiMessage("{0}", placementErrorMessage(error)));
        };
        if (status) status.hidden = true;
        try {
          const state = viewer.state();
          if (prefabAction === "reset-to-prefab") {
            if (state.selected !== undefined && !hasLockedSelection(state))
              setState(viewer.resetInstanceComponents(state.selected.instanceId));
            return;
          }
          if (prefabAction === "follow-prefab-field") {
            const path = target.dataset.overridePath;
            if (state.selected !== undefined && path !== undefined && !hasLockedSelection(state))
              setState(viewer.resetInstanceComponentOverride(state.selected.instanceId, path));
            return;
          }
          const definition = placementPrefabEditDefinition(interaction, state);
          if (definition === undefined) return;
          if (prefabAction === "add-prefab-child") {
            const input = root.querySelector<HTMLInputElement>("input[data-placement-prefab-child-id='true']");
            const prefab = root.querySelector<HTMLSelectElement>("select[data-placement-prefab-child-prefab='true']")?.value;
            const childId = input?.value.trim();
            if (!childId || !prefab) return;
            setState(viewer.addObjectDefinitionChild(definition.id, { id: childId, prefab }));
            if (input) input.value = "";
            return;
          }
          if (prefabAction === "remove-prefab-child") {
            const childId = target.dataset.childId;
            if (childId !== undefined) setState(viewer.removeObjectDefinitionChild(definition.id, childId));
            return;
          }
          if (prefabAction === "follow-base-field") {
            const path = target.dataset.overridePath;
            const variantId = interaction.prefabVariantEdit;
            if (path !== undefined && variantId !== undefined)
              setState(viewer.resetObjectDefinitionVariantOverride(definition.id, variantId, path));
            return;
          }
          if (prefabAction === "add-prefab-variant" || prefabAction === "rename-prefab-variant" || prefabAction === "remove-prefab-variant") {
            const input = root.querySelector<HTMLInputElement>("input[data-placement-prefab-variant-id='true']");
            const nextVariant = input?.value.trim();
            if (prefabAction === "add-prefab-variant") {
              if (!nextVariant) return;
              // A new variant starts as the prefab itself; Properties then edits it.
              const added = viewer.addObjectDefinitionVariant(definition.id, nextVariant);
              interaction.prefabVariantEdit = nextVariant;
              if (input) input.value = "";
              setState(added);
              return;
            }
            const variant = definition.variantDetails.find((candidate) => candidate.id === interaction.prefabVariantEdit);
            if (variant === undefined) return;
            if (prefabAction === "rename-prefab-variant" && (!nextVariant || nextVariant === variant.id)) return;
            if (prefabAction === "remove-prefab-variant" && variant.instanceCount > 0) {
              const users = state.instances
                .filter((instance) => instance.prefab === definition.id && instance.variant === variant.id)
                .map((instance) => instance.instanceId);
              const shown = users.slice(0, 5).join(", ");
              const more = variant.instanceCount - Math.min(users.length, 5);
              report(
                users.length === 0
                  ? uiMessage("Used by {0} objects outside this scene. Give those objects another variant first.", variant.instanceCount)
                  : more > 0
                    ? uiMessage("Used by {0} and {1} more. Give those objects another variant first.", shown, more)
                    : uiMessage("Used by {0}. Give those objects another variant first.", shown),
              );
              return;
            }
            const applyVariant = () => {
              if (prefabAction === "rename-prefab-variant") {
                const renamed = viewer.renameObjectDefinitionVariant(definition.id, variant.id, nextVariant!);
                interaction.prefabVariantEdit = nextVariant;
                if (input) input.value = "";
                setState(renamed);
                return;
              }
              const removed = viewer.removeObjectDefinitionVariant(definition.id, variant.id);
              interaction.prefabVariantEdit = undefined;
              setState(removed);
            };
            // Other scenes may name the variant of a shared prefab, so its name stays while they place it.
            if (libraries.sharedFile(definition.id) === undefined) {
              applyVariant();
              return;
            }
            void libraries.otherScenesUsing(definition.id).then((scenes) => {
              if (scenes.length > 0) {
                const shown = scenes.slice(0, 3).join(", ");
                report(
                  scenes.length > 3
                    ? uiMessage("Scenes {0} and {1} more place this prefab from the shared file, so its variants cannot be renamed or deleted here.", shown, scenes.length - 3)
                    : uiMessage("Scene {0} places this prefab from the shared file, so its variants cannot be renamed or deleted here.", shown),
                );
                return;
              }
              if (
                placementPrefabEditDefinition(interaction, viewer.state())?.id === definition.id &&
                interaction.prefabVariantEdit === variant.id
              ) applyVariant();
            }).catch(fail);
            return;
          }
          const next = root
            .querySelector<HTMLInputElement>("input[data-placement-prefab-rename-id='true']")
            ?.value.trim();
          const library = root
            .querySelector<HTMLInputElement>("input[data-placement-prefab-library-path='true']")
            ?.value.trim();
          if (prefabAction === "rename-prefab" && (next === undefined || next.length === 0 || next === definition.id)) return;
          if (prefabAction === "move-prefab-to-library" && (library === undefined || library.length === 0 || library === definition.library)) return;
          if (prefabAction === "move-prefab-to-scene" && definition.library === undefined) return;
          if (prefabAction === "remove-prefab" && definition.instanceCount === 0 && definition.childUseCount > 0) {
            const parents = state.objectDefinitions
              .filter((candidate) => candidate.children.some((child) => child.prefab === definition.id))
              .map((candidate) => candidate.id);
            report(uiMessage("Placed inside prefab {0}. Take it out of that prefab first.", parents.join(", ")));
            return;
          }
          if (prefabAction === "remove-prefab" && definition.instanceCount > 0) {
            const users = state.instances
              .filter((instance) => instance.prefab === definition.id)
              .map((instance) => instance.instanceId);
            const shown = users.slice(0, 5).join(", ");
            const more = definition.instanceCount - Math.min(users.length, 5);
            report(
              users.length === 0
                ? uiMessage("In use by {0} objects outside this scene. Delete those objects first.", definition.instanceCount)
                : more > 0
                  ? uiMessage("In use by {0} and {1} more. Delete those objects first.", shown, more)
                  : uiMessage("In use by {0}. Delete those objects first.", shown),
            );
            return;
          }
          const apply = () => {
            if (prefabAction === "rename-prefab") {
              const picker = root.querySelector<HTMLSelectElement>("select[data-placement-add-prefab='true']");
              const picked = picker?.value === definition.id;
              const renamed = viewer.renameObjectDefinition(definition.id, next!);
              interaction.prefabEdit = next;
              setState(renamed);
              if (picker && picked) {
                // The picker rebuilt its options under the new id; keep it on the same prefab.
                picker.value = next!;
                setState(viewer.state());
              }
              return;
            }
            if (prefabAction === "remove-prefab") {
              const removed = viewer.removeObjectDefinition(definition.id);
              interaction.prefabEdit = undefined;
              setState(removed);
              return;
            }
            setState(viewer.moveObjectDefinition(definition.id, prefabAction === "move-prefab-to-library" ? library! : null));
          };
          // A prefab saved in a shared file may be placed by other scenes. Its values can change;
          // its name and place cannot while they use it, or they would name a prefab that is gone.
          if (libraries.sharedFile(definition.id) === undefined) {
            apply();
            return;
          }
          void libraries.otherScenesUsing(definition.id).then((scenes) => {
            if (scenes.length > 0) {
              const shown = scenes.slice(0, 3).join(", ");
              report(
                scenes.length > 3
                  ? uiMessage("Scenes {0} and {1} more place this prefab from the shared file, so it cannot be renamed, deleted or moved here.", shown, scenes.length - 3)
                  : uiMessage("Scene {0} places this prefab from the shared file, so it cannot be renamed, deleted or moved here.", shown),
              );
              return;
            }
            // The answer took a moment; act only if the same prefab is still being edited.
            if (placementPrefabEditDefinition(interaction, viewer.state())?.id === definition.id) apply();
          }).catch(fail);
        } catch (error) {
          fail(error);
        }
        return;
      }
      if (target.dataset.placementAction === "remove-selected") {
        const state = viewer.state();
        if (!hasLockedSelection(state)) {
          setState(viewer.removeInstances(state.selectedInstanceIds));
        }
        return;
      }
      if (target.dataset.placementAction === "duplicate-selected") {
        documentSession?.finishEdit();
        setState(viewer.duplicateInstances(viewer.state().selectedInstanceIds));
        return;
      }
      if (target.dataset.placementAction === "attach-behavior-binding") {
        const selected = viewer.state().selected;
        const recipe = root
          .querySelector<HTMLSelectElement>(
            "select[data-placement-behavior-recipe='true']",
          )
          ?.value.trim();
        if (
          selected !== undefined &&
          recipe !== undefined &&
          recipe.length > 0
        ) {
          setState(
            viewer.updateBehaviorBinding(
              { kind: "instance", instanceId: selected.instanceId },
              recipe,
            ),
          );
        }
        return;
      }
      if (target.dataset.placementAction === "detach-behavior-binding") {
        const selected = viewer.state().selected;
        if (selected !== undefined) {
          setState(
            viewer.updateBehaviorBinding(
              { kind: "instance", instanceId: selected.instanceId },
              null,
            ),
          );
        }
        return;
      }
      const addAction = target.dataset.placementAction;
      if (
        addAction === "add-rect" ||
        addAction === "add-circle" ||
        addAction === "add-point" ||
        addAction === "add-sprite" ||
        addAction === "add-prefab"
      ) {
        const draftOptions = placementDraftOptionsFromControls(root, addAction);
        interaction.pendingAdd = addAction;
        interaction.pendingAddPreview = placementPendingAddPreview(
          addAction,
          assetProvider(),
          draftOptions,
        );
        publishPlacementInteraction(interaction);
        setState(viewer.state());
      }
    } catch (error) {
      reportPlacementEditFailure(viewer, setState, error);
    }
  });
}

function reportPlacementEditFailure(
  viewer: ScenePlacementViewer,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
  error: unknown,
): void {
  setState(viewer.state());
  window.dispatchEvent(
    new CustomEvent("ferrum-placement-document-error", {
      detail: placementErrorMessage(error),
    }),
  );
}

function installPlacementComponentControls(
  root: HTMLElement,
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
  componentSource: PlacementComponentSource,
  definitionSource: PlacementComponentSource,
  variantSource: PlacementVariantComponentSource,
  assetProvider: PlacementAssetProviderGetter,
): void {
  const applyComponents = () => {
    const state = viewer.state();
    const definition = placementPrefabEditTarget(interaction, state);
    const selected = state.selected;
    try {
      if (definition?.editVariant !== undefined) {
        const variantId = definition.editVariant.id;
        const components = placementComponentsPatchFromControls(root, definition, assetProvider());
        setState(viewer.updateObjectDefinitionVariant(
          definition.id,
          variantId,
          preservePlacementComponentMetadata(variantSource(definition.id, variantId), components),
        ));
        return;
      }
      if (definition !== undefined) {
        const components = placementComponentsPatchFromControls(root, definition, assetProvider());
        setState(
          viewer.updateObjectDefinition(definition.id, preservePlacementComponentMetadata(definitionSource(definition.id), components)),
        );
        return;
      }
      if (selected === undefined) {
        return;
      }
      const components = placementComponentsPatchFromControls(root, selected, assetProvider());
      setState(
        viewer.updateInstanceComponents(selected.instanceId, preservePlacementComponentMetadata(componentSource(selected.instanceId), components)),
      );
    } catch (error) {
      reportPlacementComponentError(root, error);
    }
  };
  root.addEventListener("click", (event) => {
    const target = event.target;
    if (
      target instanceof HTMLButtonElement &&
      target.dataset.placementAction === "apply-components"
    ) {
      applyComponents();
    }
  });
  // A picked color or shape applies at once, like pressing Apply Components; neither picker gives another cue.
  root.addEventListener("change", (event) => {
    const target = event.target;
    const field =
      target instanceof HTMLInputElement || target instanceof HTMLSelectElement
        ? target.dataset.placementComponentField
        : undefined;
    if (
      (field === "visualColor" || field === "visualKind" || field === "colliderType") &&
      !(target as HTMLInputElement | HTMLSelectElement).disabled
    ) {
      applyComponents();
    }
  });
}

function placementComponentsPatchFromControls(
  root: HTMLElement,
  selected: PlacementComponentTarget,
  assetProvider: ScenePlacementAssetProvider,
): Parameters<ScenePlacementViewer["updateInstanceComponents"]>[1] {
  const visual = placementVisualPatchFromControls(root, selected, assetProvider);
  const collider = placementColliderPatchFromControls(root, selected.collider);
  const layer = selectedPlacementComponentLayer(root);
  return {
    visual,
    collider,
    layer,
    ...placementBodyPatch(selected),
  };
}

function placementVisualPatchFromControls(
  root: HTMLElement,
  selected: PlacementComponentTarget,
  assetProvider: ScenePlacementAssetProvider,
): PlacementJsonObject {
  const visualKind = selectedPlacementComponentValue(root, "visualKind") as
    | PlacementComponentVisualKind
    | undefined;
  const width = positivePlacementComponentNumber(
    root,
    "visualWidth",
    "visual width",
  );
  const height = positivePlacementComponentNumber(
    root,
    "visualHeight",
    "visual height",
  );
  const radius = positivePlacementComponentNumber(
    root,
    "visualRadius",
    "visual radius",
  );
  const color =
    selectedPlacementComponentValue(root, "visualColor") ??
    UNCOLORED_VISUAL_COLOR;
  if (visualKind === "sprite") {
    // A shape turned into an image shows the Placement tab's image and frame.
    const image =
      root.querySelector<HTMLSelectElement>("select[data-placement-add-sprite='true']")?.value ?? "";
    const frame = selectedPlacementSpriteFrame(
      assetProvider,
      image,
      root.querySelector<HTMLSelectElement>("select[data-placement-add-sprite-frame='true']")?.value,
    );
    return spriteVisualPatch(selected.visual, width, height, color, image, frame?.frame);
  }
  const shape = selectedPlacementComponentValue(root, "primitiveShape") as
    | DataScenePrimitiveVisualShape
    | undefined;
  const primitiveShape = shape ?? "rect";
  if (primitiveShape === "circle") {
    return {
      kind: "primitive",
      shape: primitiveShape,
      radius,
      ...placementVisualColorPatch(selected.visual, color, false),
    };
  }
  if (primitiveShape === "point") {
    return {
      kind: "primitive",
      shape: primitiveShape,
      width,
      ...placementVisualColorPatch(selected.visual, color, false),
    };
  }
  return {
    kind: "primitive",
    shape: "rect",
    width,
    height,
    ...placementVisualColorPatch(selected.visual, color, false),
  };
}

function spriteVisualPatch(
  currentVisual: ResolvedDataSceneObjectVisual | undefined,
  width: number,
  height: number,
  color: string,
  image: string,
  frame?: ScenePlacementSpriteFrameAsset["frame"],
): PlacementJsonObject {
  if (currentVisual?.kind === "sprite") {
    const texture: PlacementJsonObject =
      currentVisual.texture.kind === "asset"
        ? {
            asset:
              currentVisual.texture.name ?? String(currentVisual.texture.value),
          }
        : { texture: currentVisual.texture.id ?? currentVisual.texture.value };
    return {
      kind: "sprite",
      ...texture,
      width,
      height,
      frame: spriteFramePatch(currentVisual.frame),
      ...(currentVisual.animation === undefined
        ? {}
        : {
            animation: {
              frameCount: currentVisual.animation.frameCount,
              fps: currentVisual.animation.fps,
            },
          }),
      originX: currentVisual.originX,
      originY: currentVisual.originY,
      ...(currentVisual.layer === undefined
        ? {}
        : { layer: currentVisual.layer }),
      ...(currentVisual.sortOrder === undefined
        ? {}
        : { sortOrder: currentVisual.sortOrder }),
      ...(currentVisual.depthSort === undefined
        ? {}
        : { depthSort: currentVisual.depthSort }),
      ...placementVisualColorPatch(currentVisual, color),
    };
  }
  if (image === "") throw new Error(translateUi("Add images to the project's public/assets folder"));
  return {
    kind: "sprite",
    asset: image,
    width,
    height,
    ...(frame === undefined ? {} : { frame: { ...frame } }),
    originX: 0.5,
    originY: 0.5,
    ...placementVisualColorPatch(undefined, color),
  };
}

function placementVisualColorPatch(
  visual: ResolvedDataSceneObjectVisual | undefined,
  color: string,
  preserveTint = true,
): PlacementJsonObject {
  const tint = visual?.kind === "sprite" ? visual.tint : undefined;
  const original = tint ?? visual?.color;
  if (color === normalizedPlacementColor(original ?? UNCOLORED_VISUAL_COLOR)) {
    if (!preserveTint) return original === undefined ? {} : { color: original };
    return {
      ...(tint === undefined ? {} : { tint }),
      ...(visual?.color === undefined ? {} : { color: visual.color }),
    };
  }
  return { color };
}

function spriteFramePatch(
  frame: ResolvedDataSceneSpriteFrame,
): PlacementJsonObject {
  return {
    u0: frame.u0,
    v0: frame.v0,
    u1: frame.u1,
    v1: frame.v1,
  };
}

function placementColliderPatchFromControls(
  root: HTMLElement,
  currentCollider: ResolvedDataSceneColliderComponent | undefined,
): PlacementJsonValue {
  const type = selectedPlacementComponentValue(root, "colliderType") as
    | PlacementComponentColliderType
    | undefined;
  if (type === "none" || type === undefined) {
    return "none";
  }
  const base = placementColliderBasePatch(root, currentCollider);
  if (type === "circle") {
    return {
      type,
      ...base,
      radius: positivePlacementComponentNumber(
        root,
        "colliderRadius",
        "collider radius",
      ),
    };
  }
  switch (type) {
    case "aabb":
      return {
        type,
        ...base,
        halfWidth:
          positivePlacementComponentNumber(
            root,
            "colliderWidth",
            "collider width",
          ) * 0.5,
        halfHeight:
          positivePlacementComponentNumber(
            root,
            "colliderHeight",
            "collider height",
          ) * 0.5,
      };
    case "capsule":
      return {
        type,
        ...base,
        startX: finitePlacementComponentNumber(
          root,
          "colliderStartX",
          "capsule start x",
          0,
        ),
        startY: finitePlacementComponentNumber(
          root,
          "colliderStartY",
          "capsule start y",
          -8,
        ),
        endX: finitePlacementComponentNumber(
          root,
          "colliderEndX",
          "capsule end x",
          0,
        ),
        endY: finitePlacementComponentNumber(
          root,
          "colliderEndY",
          "capsule end y",
          8,
        ),
        radius: positivePlacementComponentNumber(
          root,
          "colliderRadius",
          "capsule radius",
        ),
      };
    case "orientedBox":
      return {
        type,
        ...base,
        halfWidth:
          positivePlacementComponentNumber(
            root,
            "colliderWidth",
            "oriented box width",
          ) * 0.5,
        halfHeight:
          positivePlacementComponentNumber(
            root,
            "colliderHeight",
            "oriented box height",
          ) * 0.5,
        rotationRadians: finitePlacementComponentNumber(
          root,
          "colliderRotation",
          "oriented box rotation",
          0,
        ),
      };
    case "convexPolygon":
      return {
        type,
        ...base,
        vertices: placementColliderVerticesPatchFromControls(root),
        rotationRadians: finitePlacementComponentNumber(
          root,
          "colliderRotation",
          "convex polygon rotation",
          0,
        ),
      };
  }
}

function placementColliderBasePatch(
  root: HTMLElement,
  currentCollider: ResolvedDataSceneColliderComponent | undefined,
): PlacementJsonObject {
  const enabled = checkedPlacementComponentValue(root, "colliderEnabled", true);
  const isTrigger = checkedPlacementComponentValue(
    root,
    "colliderTrigger",
    false,
  );
  return {
    offsetX: finitePlacementComponentNumber(
      root,
      "colliderOffsetX",
      "collider offset x",
      currentCollider !== undefined && currentCollider.type !== "none"
        ? currentCollider.offsetX
        : 0,
    ),
    offsetY: finitePlacementComponentNumber(
      root,
      "colliderOffsetY",
      "collider offset y",
      currentCollider !== undefined && currentCollider.type !== "none"
        ? currentCollider.offsetY
        : 0,
    ),
    enabled,
    isTrigger,
  };
}

function selectedPlacementComponentLayer(
  root: HTMLElement,
): DataSceneCollisionLayerName {
  const layer = selectedPlacementComponentValue(root, "layer");
  return PLACEMENT_COLLISION_LAYERS.includes(
    layer as DataSceneCollisionLayerName,
  )
    ? (layer as DataSceneCollisionLayerName)
    : "wall";
}

function positivePlacementComponentNumber(
  root: HTMLElement,
  field: string,
  label: string,
): number {
  const input = root.querySelector<HTMLInputElement>(
    `input[data-placement-component-field='${field}']`,
  );
  const value = input === null ? undefined : numberInputValue(input);
  if (value !== undefined && value > 0) {
    input?.setCustomValidity("");
    return value;
  }
  const message = `${label} must be a positive number.`;
  input?.setCustomValidity(message);
  input?.reportValidity();
  throw new Error(message);
}

function finitePlacementComponentNumber(
  root: HTMLElement,
  field: string,
  label: string,
  fallback: number,
): number {
  const input = root.querySelector<HTMLInputElement>(
    `input[data-placement-component-field='${field}']`,
  );
  const rawValue = input?.value.trim();
  if (rawValue === undefined || rawValue === "") {
    input?.setCustomValidity("");
    return fallback;
  }
  const value = Number(rawValue);
  if (Number.isFinite(value)) {
    input?.setCustomValidity("");
    return value;
  }
  const message = `${label} must be a finite number.`;
  input?.setCustomValidity(message);
  input?.reportValidity();
  throw new Error(message);
}

function placementColliderVerticesPatchFromControls(
  root: HTMLElement,
): readonly PlacementJsonObject[] {
  const input = root.querySelector<HTMLTextAreaElement>(
    "textarea[data-placement-component-field='colliderVertices']",
  );
  const rawValue = input?.value.trim();
  if (rawValue === undefined || rawValue === "") {
    const message = "convex polygon vertices must be a JSON array.";
    input?.setCustomValidity(message);
    input?.reportValidity();
    throw new Error(message);
  }
  let value: unknown;
  try {
    value = JSON.parse(rawValue);
  } catch {
    const message = "convex polygon vertices must be valid JSON.";
    input?.setCustomValidity(message);
    input?.reportValidity();
    throw new Error(message);
  }
  if (
    !Array.isArray(value) ||
    value.length < 3 ||
    value.length > DATA_SCENE_MAX_CONVEX_POLYGON_VERTICES
  ) {
    const message = `convex polygon vertices must contain 3-${DATA_SCENE_MAX_CONVEX_POLYGON_VERTICES} points.`;
    input?.setCustomValidity(message);
    input?.reportValidity();
    throw new Error(message);
  }
  const vertices = value.map((entry, index) => {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      throw new Error(`convex polygon vertex ${index} must be an object.`);
    }
    const object = entry as Record<string, unknown>;
    const x = Number(object.x);
    const y = Number(object.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(`convex polygon vertex ${index} must have finite x/y.`);
    }
    return { x, y };
  });
  input?.setCustomValidity("");
  return vertices;
}

function selectedPlacementComponentValue(
  root: HTMLElement,
  field: string,
): string | undefined {
  const control = root.querySelector<HTMLInputElement | HTMLSelectElement>(
    `[data-placement-component-field='${field}']`,
  );
  const value = control?.value.trim();
  return value === undefined || value.length === 0 ? undefined : value;
}

function checkedPlacementComponentValue(
  root: HTMLElement,
  field: string,
  fallback: boolean,
): boolean {
  const input = root.querySelector<HTMLInputElement>(
    `input[data-placement-component-field='${field}']`,
  );
  return input?.checked ?? fallback;
}

function reportPlacementComponentError(
  root: HTMLElement,
  error: unknown,
): void {
  const button = root.querySelector<HTMLButtonElement>(
    "button[data-placement-action='apply-components']",
  );
  button?.setCustomValidity(
    error instanceof Error ? error.message : String(error),
  );
  button?.reportValidity();
  window.setTimeout(() => button?.setCustomValidity(""), 0);
}

function installPlacementAssetDrop(
  canvas: HTMLCanvasElement,
  controlsRoot: () => HTMLElement,
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  assetProvider: PlacementAssetProviderGetter,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): void {
  let previewing = false;
  const accepted = (event: DragEvent) =>
    placementAssetDrag !== undefined &&
    controlsRoot().contains(placementAssetDrag.source) &&
    event.dataTransfer?.types.includes(PLACEMENT_ASSET_DRAG_TYPE);
  const clear = () => {
    // Native HTML drag Escape emits dragend without a DOM keydown and can
    // finish before the canvas was entered. It must clear any old armed tool.
    if (!placementAssetDrag && !previewing) return;
    previewing = false;
    resetPlacementAdd(interaction);
    setState(viewer.state());
  };
  canvas.addEventListener("dragover", (event) => {
    if (!accepted(event) || !placementAssetDrag || !event.dataTransfer) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    previewing = true;
    interaction.pendingAdd = "add-sprite";
    interaction.pendingAddPreview = placementPendingAddPreview(
      "add-sprite",
      assetProvider(),
      placementAssetDrag.options,
    );
    const rect = canvas.getBoundingClientRect();
    setState(
      viewer.pointerAtScreen({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      }),
    );
  });
  canvas.addEventListener("drop", (event) => {
    if (
      !accepted(event) ||
      !placementAssetDrag ||
      event.dataTransfer?.getData(PLACEMENT_ASSET_DRAG_TYPE) !==
        placementAssetDrag.token
    )
      return;
    event.preventDefault();
    documentSession?.finishEdit();
    try {
      const rect = canvas.getBoundingClientRect();
      const state = viewer.pointerAtScreen({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
      if (!state.pointerWorld) return;
      const draft = createDraftPlacementInstance(
        state,
        "add-sprite",
        assetProvider(),
        {
          ...placementAssetDrag.options,
          point: snappedPlacementPoint(state.pointerWorld, interaction),
        },
      );
      setState(viewer.addInstance(state.fragment, draft));
      clearPlacementAddError(controlsRoot());
    } catch (error) {
      reportPlacementAddError(controlsRoot(), error);
    } finally {
      clear();
    }
  });
  canvas.addEventListener("dragleave", () => {
    if (!previewing) return;
    interaction.pendingAdd = undefined;
    interaction.pendingAddPreview = undefined;
    setState(viewer.state());
  });
  window.addEventListener("dragend", clear);
}

function installPlacementPointer(
  canvas: HTMLCanvasElement,
  controlsRoot: () => HTMLElement,
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  assetProvider: PlacementAssetProviderGetter,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): void {
  let hoverQueued = false;
  let latestPoint: { x: number; y: number } | undefined;
  let drag:
    | {
        pointerId: number;
        instanceId: string;
        offsetX: number;
        offsetY: number;
        latestPoint: ScenePlacementPoint;
        queued: boolean;
        cancelled?: boolean;
        origins: readonly { instanceId: string; x: number; y: number }[];
        anchor: ScenePlacementPoint;
      }
    | undefined;

  canvas.addEventListener("pointerdown", (event) => {
    if (
      canvas.closest<HTMLElement>(".demo-stage")?.dataset.workspaceMode !== "2d"
    )
      return;
    if (event.button !== 0) {
      return;
    }
    canvas.focus({ preventScroll: true });
    const point = pointerScreenPoint(canvas, event);
    if (interaction.pendingAdd !== undefined) {
      const pointerState = viewer.pointerAtScreen(point);
      if (pointerState.pointerWorld !== undefined) {
        const placementPoint = snappedPlacementPoint(
          pointerState.pointerWorld,
          interaction,
        );
        try {
          const draft = createDraftPlacementInstance(
            pointerState,
            interaction.pendingAdd,
            assetProvider(),
            {
              ...placementDraftOptionsFromControls(
                controlsRoot(),
                interaction.pendingAdd,
              ),
              point: placementPoint,
            },
          );
          if (
            !controlsRoot().querySelector<HTMLInputElement>(
              "[data-placement-repeat]",
            )?.checked
          ) {
            interaction.pendingAdd = undefined;
            interaction.pendingAddPreview = undefined;
          } else {
            const id = controlsRoot().querySelector<HTMLInputElement>(
              "[data-placement-add-id]",
            );
            if (id) id.value = "";
          }
          clearPlacementAddError(controlsRoot());
          publishPlacementInteraction(interaction);
          setState(viewer.addInstance(pointerState.fragment, draft));
        } catch (error) {
          reportPlacementAddError(controlsRoot(), error);
          setState(viewer.state());
        }
      }
      event.preventDefault();
      return;
    }
    // Position markers draw above the scene, so they are picked first.
    const markerPick = placementPositionMarkerAtScreen(viewer.state(), point);
    const picked = markerPick ?? viewer.pickInstanceAtScreen(point);
    if (picked && (event.shiftKey || event.ctrlKey || event.metaKey)) {
      setState(togglePlacementSelection(viewer, picked.instanceId));
      event.preventDefault();
      return;
    }
    const before = viewer.state();
    if (picked && before.selectedInstanceIds.includes(picked.instanceId))
      viewer.selectInstances([
        ...before.selectedInstanceIds.filter((id) => id !== picked.instanceId),
        picked.instanceId,
      ]);
    else if (markerPick) viewer.selectInstance(markerPick.instanceId);
    else viewer.selectInstanceAtScreen(point);
    const state = setState(viewer.pointerAtScreen(point));
    if (
      picked === undefined ||
      state.selected === undefined ||
      state.pointerWorld === undefined
    ) {
      return;
    }
    if (hasLockedSelection(state)) return;
    const selectedIds = new Set(state.selectedInstanceIds);
    drag = {
      pointerId: event.pointerId,
      instanceId: state.selected.instanceId,
      offsetX: state.selected.transform.x - state.pointerWorld.x,
      offsetY: state.selected.transform.y - state.pointerWorld.y,
      latestPoint: point,
      queued: false,
      origins: state.instances
        .filter((instance) => selectedIds.has(instance.instanceId))
        .map((instance) => ({
          instanceId: instance.instanceId,
          x: instance.transform.x,
          y: instance.transform.y,
        })),
      anchor: { x: state.selected.transform.x, y: state.selected.transform.y },
    };
    interaction.dragging = true;
    publishPlacementInteraction(interaction);
    canvas.dataset.dragging = "true";
    canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  });

  canvas.addEventListener("pointermove", (event) => {
    latestPoint = pointerScreenPoint(canvas, event);
    if (drag !== undefined) {
      if ((event.buttons & 1) === 0) {
        finishPlacementDrag(canvas, event.pointerId, interaction);
        drag = undefined;
        return;
      }
      drag.latestPoint = latestPoint;
      queuePlacementDragUpdate(viewer, interaction, drag, setState);
      return;
    }
    if (interaction.pendingAdd !== undefined) {
      setState(viewer.pointerAtScreen(latestPoint));
      return;
    }
    if (hoverQueued) {
      return;
    }
    hoverQueued = true;
    requestAnimationFrame(() => {
      hoverQueued = false;
      if (latestPoint !== undefined) {
        setState(viewer.hoverInstanceAtScreen(latestPoint));
      }
    });
  });

  canvas.addEventListener("pointerup", (event) => {
    if (drag?.pointerId !== event.pointerId) {
      return;
    }
    const point = pointerScreenPoint(canvas, event);
    drag.latestPoint = point;
    queuePlacementDragUpdate(viewer, interaction, drag, setState);
    finishPlacementDrag(canvas, event.pointerId, interaction);
    drag = undefined;
    setState(viewer.hoverInstanceAtScreen(point));
  });

  canvas.addEventListener("pointercancel", (event) => {
    if (drag?.pointerId === event.pointerId) {
      drag.cancelled = true;
      finishPlacementDrag(canvas, event.pointerId, interaction);
      drag = undefined;
    }
  });

  canvas.addEventListener("pointerleave", () => {
    if (drag !== undefined) {
      return;
    }
    latestPoint = undefined;
    setState(viewer.hoverInstanceAtScreen());
  });
}

const PLACEMENT_RESIZE_DIRECTIONS = ["se", "e", "s", "w", "n", "ne", "nw", "sw"] as const;
type PlacementResizeDirection = (typeof PLACEMENT_RESIZE_DIRECTIONS)[number];

function isPlacementResizeDirection(value: string | undefined): value is PlacementResizeDirection {
  return (PLACEMENT_RESIZE_DIRECTIONS as readonly (string | undefined)[]).includes(value);
}

interface PlacementResizeDrag {
  pointerId: number;
  handle: HTMLElement;
  direction: PlacementResizeDirection;
  instance: ScenePlacementViewerInstance;
  components: ReturnType<PlacementComponentSource>;
  latestPoint: ScenePlacementPoint;
  queued: boolean;
  cancelled?: boolean;
}

function installPlacementResizeHandle(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
  componentSource: PlacementComponentSource,
): void {
  let drag: PlacementResizeDrag | undefined;

  root.addEventListener("pointerdown", (event) => {
    const target = event.target;
    const direction =
      target instanceof HTMLElement ? target.dataset.placementResizeHandle : undefined;
    if (
      !(target instanceof HTMLElement) ||
      !isPlacementResizeDirection(direction) ||
      event.button !== 0
    ) {
      return;
    }
    const selected = viewer.state().selected;
    if (
      selected === undefined ||
      placementResizeKindForInstance(selected) === undefined
    ) {
      return;
    }
    canvas.focus({ preventScroll: true });
    drag = {
      pointerId: event.pointerId,
      handle: target,
      direction,
      instance: selected,
      components: componentSource(selected.instanceId),
      latestPoint: pointerScreenPoint(canvas, event),
      queued: false,
    };
    interaction.dragging = true;
    publishPlacementInteraction(interaction);
    root.dataset.resizing = "true";
    target.setPointerCapture(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
  });

  root.addEventListener("pointermove", (event) => {
    if (drag === undefined || drag.pointerId !== event.pointerId) {
      return;
    }
    if ((event.buttons & 1) === 0) {
      finishPlacementResizeDrag(root, drag, interaction);
      drag = undefined;
      return;
    }
    drag.latestPoint = pointerScreenPoint(canvas, event);
    queuePlacementResizeUpdate(viewer, drag, setState);
    event.preventDefault();
    event.stopPropagation();
  });

  root.addEventListener("pointerup", (event) => {
    if (drag === undefined || drag.pointerId !== event.pointerId) {
      return;
    }
    drag.latestPoint = pointerScreenPoint(canvas, event);
    queuePlacementResizeUpdate(viewer, drag, setState);
    finishPlacementResizeDrag(root, drag, interaction);
    drag = undefined;
    event.preventDefault();
    event.stopPropagation();
  });

  root.addEventListener("pointercancel", (event) => {
    if (drag === undefined || drag.pointerId !== event.pointerId) {
      return;
    }
    drag.cancelled = true;
    finishPlacementResizeDrag(root, drag, interaction);
    drag = undefined;
  });
}

function queuePlacementResizeUpdate(
  viewer: ScenePlacementViewer,
  drag: PlacementResizeDrag,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): void {
  if (drag.queued) {
    return;
  }
  drag.queued = true;
  const documentRevision = placementDocumentRevision;
  requestAnimationFrame(() => {
    drag.queued = false;
    if (drag.cancelled || documentRevision !== placementDocumentRevision)
      return;
    const pointerState = viewer.pointerAtScreen(drag.latestPoint);
    if (pointerState.pointerWorld === undefined) {
      return;
    }
    const components = placementComponentsPatchFromResize(
      drag.instance,
      pointerState.pointerWorld,
      drag.direction,
    );
    setState(
      viewer.updateInstanceComponents(drag.instance.instanceId, preservePlacementComponentMetadata(drag.components, components)),
    );
  });
}

function finishPlacementResizeDrag(
  root: HTMLElement,
  drag: PlacementResizeDrag,
  interaction: PlacementInteractionState,
): void {
  if (drag.handle.hasPointerCapture(drag.pointerId)) {
    drag.handle.releasePointerCapture(drag.pointerId);
  }
  interaction.dragging = false;
  publishPlacementInteraction(interaction);
  delete root.dataset.resizing;
}

interface PlacementColliderOffsetDrag {
  pointerId: number;
  handle: HTMLElement;
  instance: ScenePlacementViewerInstance;
  components: ReturnType<PlacementComponentSource>;
  startPointerWorld: ScenePlacementPoint;
  latestPoint: ScenePlacementPoint;
  queued: boolean;
  cancelled?: boolean;
}

function installPlacementColliderOffsetHandle(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
  componentSource: PlacementComponentSource,
): void {
  let drag: PlacementColliderOffsetDrag | undefined;

  root.addEventListener("pointerdown", (event) => {
    const target = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>("[data-placement-collider-offset-handle]") : null;
    if (
      !(target instanceof HTMLButtonElement) ||
      event.button !== 0
    ) {
      return;
    }
    const selected = viewer.state().selected;
    if (!placementColliderOffsetDraggable(selected)) {
      return;
    }
    const point = pointerScreenPoint(canvas, event);
    const pointerState = viewer.pointerAtScreen(point);
    if (pointerState.pointerWorld === undefined) {
      return;
    }
    canvas.focus({ preventScroll: true });
    drag = {
      pointerId: event.pointerId,
      handle: target,
      instance: selected,
      components: componentSource(selected.instanceId),
      startPointerWorld: pointerState.pointerWorld,
      latestPoint: point,
      queued: false,
    };
    interaction.dragging = true;
    publishPlacementInteraction(interaction);
    root.dataset.movingColliderOffset = "true";
    target.setPointerCapture(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
  });

  root.addEventListener("pointermove", (event) => {
    if (drag === undefined || drag.pointerId !== event.pointerId) {
      return;
    }
    if ((event.buttons & 1) === 0) {
      finishPlacementColliderOffsetDrag(root, drag, interaction);
      drag = undefined;
      return;
    }
    drag.latestPoint = pointerScreenPoint(canvas, event);
    queuePlacementColliderOffsetUpdate(viewer, drag, setState);
    event.preventDefault();
    event.stopPropagation();
  });

  root.addEventListener("pointerup", (event) => {
    if (drag === undefined || drag.pointerId !== event.pointerId) {
      return;
    }
    drag.latestPoint = pointerScreenPoint(canvas, event);
    queuePlacementColliderOffsetUpdate(viewer, drag, setState);
    finishPlacementColliderOffsetDrag(root, drag, interaction);
    drag = undefined;
    event.preventDefault();
    event.stopPropagation();
  });

  root.addEventListener("pointercancel", (event) => {
    if (drag === undefined || drag.pointerId !== event.pointerId) {
      return;
    }
    drag.cancelled = true;
    finishPlacementColliderOffsetDrag(root, drag, interaction);
    drag = undefined;
  });
}

function placementColliderOffsetDraggable(
  selected: ScenePlacementViewerInstance | undefined,
): selected is ScenePlacementViewerInstance & {
  visual: ResolvedDataSceneObjectVisual;
  collider: Exclude<ResolvedDataSceneColliderComponent, { type: "none" }>;
} {
  return (
    selected?.visual !== undefined &&
    selected.collider !== undefined &&
    selected.collider.type !== "none"
  );
}

function queuePlacementColliderOffsetUpdate(
  viewer: ScenePlacementViewer,
  drag: PlacementColliderOffsetDrag,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): void {
  if (drag.queued) {
    return;
  }
  drag.queued = true;
  const documentRevision = placementDocumentRevision;
  requestAnimationFrame(() => {
    drag.queued = false;
    if (drag.cancelled || documentRevision !== placementDocumentRevision)
      return;
    const pointerState = viewer.pointerAtScreen(drag.latestPoint);
    if (pointerState.pointerWorld === undefined) {
      return;
    }
    const components = placementComponentsPatchFromColliderOffset(
      drag.instance,
      drag.startPointerWorld,
      pointerState.pointerWorld,
    );
    setState(
      viewer.updateInstanceComponents(drag.instance.instanceId, preservePlacementComponentMetadata(drag.components, components)),
    );
  });
}

function finishPlacementColliderOffsetDrag(
  root: HTMLElement,
  drag: PlacementColliderOffsetDrag,
  interaction: PlacementInteractionState,
): void {
  if (drag.handle.hasPointerCapture(drag.pointerId)) {
    drag.handle.releasePointerCapture(drag.pointerId);
  }
  interaction.dragging = false;
  publishPlacementInteraction(interaction);
  delete root.dataset.movingColliderOffset;
}

function placementComponentsPatchFromColliderOffset(
  selected: ScenePlacementViewerInstance,
  startPointerWorld: ScenePlacementPoint,
  pointerWorld: ScenePlacementPoint,
): Parameters<ScenePlacementViewer["updateInstanceComponents"]>[1] {
  if (!placementColliderOffsetDraggable(selected)) {
    throw new Error(
      "placement collider offset handle requires a selected visual and collider.",
    );
  }
  const scale =
    Math.abs(selected.transform.scale) < 0.0001
      ? 0.0001
      : selected.transform.scale;
  const offset = {
    offsetX: roundPlacementResizeValue(
      selected.collider.offsetX +
        (pointerWorld.x - startPointerWorld.x) / scale,
    ),
    offsetY: roundPlacementResizeValue(
      selected.collider.offsetY +
        (pointerWorld.y - startPointerWorld.y) / scale,
    ),
  };
  return {
    visual: placementVisualPatchFromResolved(selected.visual),
    collider: placementColliderPatchFromResolved(selected.collider, offset),
    layer: selected.componentLayer?.name ?? "wall",
    ...placementBodyPatch(selected),
  };
}

/**
 * Resizes about the object's center, so the dragged edge or corner follows the pointer. An edge
 * changes one axis of a rect; any handle sets a circle's radius.
 */
function placementComponentsPatchFromResize(
  selected: ScenePlacementViewerInstance,
  pointerWorld: ScenePlacementPoint,
  direction: PlacementResizeDirection = "se",
): Parameters<ScenePlacementViewer["updateInstanceComponents"]>[1] {
  const visual = selected.visual;
  if (
    visual?.kind !== "primitive" ||
    (visual.shape !== "rect" && visual.shape !== "circle")
  ) {
    throw new Error(
      "placement resize handle only supports primitive rect and circle visuals.",
    );
  }
  const scale = Math.max(0.0001, Math.abs(selected.transform.scale));
  const dx = pointerWorld.x - selected.transform.x;
  const dy = pointerWorld.y - selected.transform.y;
  const cos = Math.cos(selected.transform.rotationRadians);
  const sin = Math.sin(selected.transform.rotationRadians);
  const localX = (dx * cos + dy * sin) / scale;
  const localY = (-dx * sin + dy * cos) / scale;
  const horizontal = direction.includes("e") || direction.includes("w");
  const vertical = direction.includes("n") || direction.includes("s");
  if (visual.shape === "circle") {
    const radius = roundPlacementResizeValue(
      Math.max(
        PLACEMENT_RESIZE_MIN_SIZE * 0.5,
        Math.max(horizontal ? Math.abs(localX) : 0, vertical ? Math.abs(localY) : 0),
      ),
    );
    return {
      visual: {
        kind: "primitive",
        shape: "circle",
        radius,
        ...(visual.color === undefined ? {} : { color: visual.color }),
      },
      collider: placementColliderPatchForResize(selected.collider, {
        shape: "circle",
        radius,
      }),
      layer: selected.componentLayer?.name ?? "wall",
      ...placementBodyPatch(selected),
    };
  }
  const width = horizontal
    ? roundPlacementResizeValue(Math.max(PLACEMENT_RESIZE_MIN_SIZE, Math.abs(localX) * 2))
    : visual.width;
  const height = vertical
    ? roundPlacementResizeValue(Math.max(PLACEMENT_RESIZE_MIN_SIZE, Math.abs(localY) * 2))
    : visual.height;
  return {
    visual: {
      kind: "primitive",
      shape: "rect",
      width,
      height,
      ...(visual.color === undefined ? {} : { color: visual.color }),
    },
    collider: placementColliderPatchForResize(selected.collider, {
      shape: "rect",
      width,
      height,
    }),
    layer: selected.componentLayer?.name ?? "wall",
    ...placementBodyPatch(selected),
  };
}

function placementColliderPatchForResize(
  collider: ResolvedDataSceneColliderComponent | undefined,
  resize:
    | { shape: "rect"; width: number; height: number }
    | { shape: "circle"; radius: number },
): PlacementJsonValue {
  if (collider === undefined || collider.type === "none") {
    return "none";
  }
  const base = placementColliderBasePatchFromResolved(collider);
  if (resize.shape === "rect" && collider.type === "aabb") {
    return {
      type: "aabb",
      ...base,
      halfWidth: resize.width * 0.5,
      halfHeight: resize.height * 0.5,
    };
  }
  if (resize.shape === "circle" && collider.type === "circle") {
    return {
      type: "circle",
      ...base,
      radius: resize.radius,
    };
  }
  return placementColliderPatchFromResolved(collider);
}

function placementColliderPatchFromResolved(
  collider: ResolvedDataSceneColliderComponent,
  offset?: { offsetX: number; offsetY: number },
): PlacementJsonValue {
  if (collider.type === "none") {
    return "none";
  }
  const base = placementColliderBasePatchFromResolved(collider, offset);
  switch (collider.type) {
    case "aabb":
      return {
        type: "aabb",
        ...base,
        halfWidth: collider.halfWidth,
        halfHeight: collider.halfHeight,
      };
    case "circle":
      return {
        type: "circle",
        ...base,
        radius: collider.radius,
      };
    case "capsule":
      return {
        type: "capsule",
        ...base,
        startX: collider.startX,
        startY: collider.startY,
        endX: collider.endX,
        endY: collider.endY,
        radius: collider.radius,
      };
    case "orientedBox":
      return {
        type: "orientedBox",
        ...base,
        halfWidth: collider.halfWidth,
        halfHeight: collider.halfHeight,
        rotationRadians: collider.rotationRadians,
      };
    case "convexPolygon":
      return {
        type: "convexPolygon",
        ...base,
        vertices: collider.vertices.map((vertex) => ({
          x: vertex.x,
          y: vertex.y,
        })),
        rotationRadians: collider.rotationRadians,
      };
  }
}

function placementColliderBasePatchFromResolved(
  collider: Exclude<ResolvedDataSceneColliderComponent, { type: "none" }>,
  offset?: { offsetX: number; offsetY: number },
): PlacementJsonObject {
  return {
    offsetX: offset?.offsetX ?? collider.offsetX,
    offsetY: offset?.offsetY ?? collider.offsetY,
    enabled: collider.enabled,
    isTrigger: collider.isTrigger,
  };
}

// Preserve runtime body authoring when editing visual/collider fields in the viewer.
function placementBodyPatch(
  selected: Pick<ScenePlacementViewerInstance, "body">,
): PlacementJsonObject {
  const body = selected.body;
  return body === undefined ? {} : { body: JSON.parse(JSON.stringify(body)) as PlacementJsonValue };
}

function placementVisualPatchFromResolved(
  visual: ResolvedDataSceneObjectVisual,
): PlacementJsonObject {
  if (visual.kind === "primitive") {
    const base = {
      kind: "primitive",
      shape: visual.shape,
      ...(visual.color === undefined ? {} : { color: visual.color }),
    };
    if (visual.shape === "circle") {
      return {
        ...base,
        radius: visual.radius ?? visual.width * 0.5,
      };
    }
    if (visual.shape === "point") {
      return {
        ...base,
        width: visual.width,
      };
    }
    return {
      ...base,
      width: visual.width,
      height: visual.height,
    };
  }
  const texture: PlacementJsonObject =
    visual.texture.kind === "asset"
      ? { asset: visual.texture.name ?? String(visual.texture.value) }
      : { texture: visual.texture.id ?? visual.texture.value };
  return {
    kind: "sprite",
    ...texture,
    width: visual.width,
    height: visual.height,
    frame: spriteFramePatch(visual.frame),
    ...(visual.animation === undefined
      ? {}
      : {
          animation: {
            frameCount: visual.animation.frameCount,
            fps: visual.animation.fps,
          },
        }),
    originX: visual.originX,
    originY: visual.originY,
    ...(visual.layer === undefined ? {} : { layer: visual.layer }),
    ...(visual.sortOrder === undefined ? {} : { sortOrder: visual.sortOrder }),
    ...(visual.depthSort === undefined ? {} : { depthSort: visual.depthSort }),
    ...(visual.tint === undefined ? {} : { tint: visual.tint }),
    ...(visual.color === undefined ? {} : { color: visual.color }),
  };
}

function roundPlacementResizeValue(value: number): number {
  return Math.round(value * 10) / 10;
}

function installPlacementKeyboard(
  canvas: HTMLCanvasElement,
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): void {
  canvas.tabIndex = 0;
  canvas.addEventListener("keydown", (event) => {
    if (
      canvas.closest<HTMLElement>(".demo-stage")?.dataset.workspaceMode !== "2d"
    )
      return;
    if (
      canvas.closest<HTMLElement>(".demo-stage")?.dataset.navigationTool !==
      "select"
    )
      return;
    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const delta = keyboardNudgeDelta(event.code);
    if (delta === undefined) {
      return;
    }
    event.preventDefault();
    const base = interaction.enabled
      ? interaction.gridSize
      : KEYBOARD_NUDGE_STEP;
    const multiplier = event.shiftKey ? KEYBOARD_FAST_MULTIPLIER : 1;
    nudgeSelectedInstance(
      viewer,
      interaction,
      {
        x: delta.x * base * multiplier,
        y: delta.y * base * multiplier,
      },
      setState,
    );
  });
}

function placementRotationDegrees(radians: number): number {
  return Number(((radians * 180) / Math.PI).toFixed(4));
}

function applyTransformInput(
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  field: string,
  input: HTMLInputElement,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): void {
  const selected = viewer.state().selected;
  if (selected && (field === "sortOrder" || field === "depthSort")) {
    const value = numberInputValue(input);
    if (hasLockedSelection(viewer.state()) || (field === "sortOrder" && value === undefined)) return;
    setState(viewer.updateInstanceRenderLayers([{ instanceId: selected.instanceId,
      ...(field === "sortOrder" ? { sortOrder: value! } : { depthSort: input.checked ? "hd2d" : "layer" }) }]));
    return;
  }
  const value = numberInputValue(input);
  if (selected === undefined || value === undefined) {
    return;
  }
  if (hasLockedSelection(viewer.state())) return;
  if (field === "x" || field === "y") {
    const point = snappedPlacementPoint(
      {
        x: field === "x" ? value : selected.transform.x,
        y: field === "y" ? value : selected.transform.y,
      },
      interaction,
    );
    setState(movePlacementSelectionTo(viewer, point));
    return;
  }
  if (field === "scale") {
    if (value <= 0) return;
    setState(
      transformPlacementSelection(viewer, viewer.state(), {
        scale: value / selected.transform.scale,
      }),
    );
    return;
  }
  if (field === "rotationDegrees") {
    // Radians stay authoritative: re-submitting the rounded display must not drift them.
    if (value === placementRotationDegrees(selected.transform.rotationRadians)) return;
    setState(
      transformPlacementSelection(viewer, viewer.state(), {
        rotation: (value * Math.PI) / 180 - selected.transform.rotationRadians,
      }),
    );
    return;
  }
  if (field === "layer") {
    setState(
      viewer.updateInstanceRenderLayers(viewer.state().selectedInstanceIds.map(instanceId => ({ instanceId, layer: value }))),
    );
  }
}

function snapSelectedInstance(
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): ScenePlacementViewerState | undefined {
  const selected = viewer.state().selected;
  if (selected === undefined) {
    return undefined;
  }
  const point = snappedPlacementPoint(selected.transform, interaction);
  return setState(movePlacementSelectionTo(viewer, point));
}

function nudgeSelectedInstance(
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  delta: Partial<ScenePlacementPoint>,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): ScenePlacementViewerState | undefined {
  const selected = viewer.state().selected;
  if (selected === undefined) {
    return undefined;
  }
  const point = snappedPlacementPoint(
    {
      x: selected.transform.x + (delta.x ?? 0),
      y: selected.transform.y + (delta.y ?? 0),
    },
    interaction,
  );
  return setState(movePlacementSelectionTo(viewer, point));
}

function createDraftPlacementInstance(
  state: ScenePlacementViewerState,
  action: PlacementAddAction,
  assetProvider: ScenePlacementAssetProvider,
  options: PlacementDraftOptions = {},
): SceneCompositionFragmentInstanceSpec {
  const angle = options.rotationRadians ?? 0,
    scale = options.scale ?? 1;
  if (
    !Number.isFinite(angle) ||
    !Number.isFinite(scale) ||
    scale < 0.01 ||
    scale > 100
  )
    throw new Error("Placement rotation must be finite and scale 0.01–100");
  const placement = createDraftPlacementBase(
    state,
    action,
    assetProvider,
    options,
  );
  return {
    ...placement,
    ...(options.rotationRadians === undefined
      ? {}
      : { rotationRadians: angle }),
    ...(options.scale === undefined ? {} : { scale }),
  };
}

function createDraftPlacementBase(
  state: ScenePlacementViewerState,
  action: PlacementAddAction,
  assetProvider: ScenePlacementAssetProvider,
  options: PlacementDraftOptions,
): SceneCompositionFragmentInstanceSpec {
  switch (action) {
    case "add-rect":
      return createDraftPrimitiveInstance(state, "rect", options);
    case "add-circle":
      return createDraftPrimitiveInstance(state, "circle", options);
    case "add-point":
      return createDraftPrimitiveInstance(state, "point", options);
    case "add-sprite":
      return createDraftSpriteInstance(state, assetProvider, options);
    case "add-prefab":
      return createDraftPrefabInstance(state, options);
  }
}

interface PlacementDraftOptions {
  rotationRadians?: number;
  scale?: number;
  point?: ScenePlacementPoint;
  instanceId?: string;
  spriteAsset?: string;
  spriteFrame?: string;
  prefabId?: string;
}

function createDraftPrefabInstance(
  state: ScenePlacementViewerState,
  options: PlacementDraftOptions,
): SceneCompositionFragmentInstanceSpec {
  const anchor = draftPlacementAnchor(state, options);
  const prefab = options.prefabId ?? "crate";
  return {
    id: options.instanceId ?? nextPlacementInstanceId(state, prefab),
    prefab,
    x: Math.round(anchor.x),
    y: Math.round(anchor.y),
  };
}

function createDraftSpriteInstance(
  state: ScenePlacementViewerState,
  assetProvider: ScenePlacementAssetProvider,
  options: PlacementDraftOptions,
): SceneCompositionFragmentInstanceSpec {
  const anchor = draftPlacementAnchor(state, options);
  const asset = options.spriteAsset ?? "crate";
  const frame = selectedPlacementSpriteFrame(
    assetProvider,
    asset,
    options.spriteFrame,
  );
  const size = placementSpriteAssetSize(assetProvider, asset, frame);
  return {
    id: options.instanceId ?? nextPlacementInstanceId(state, asset),
    prefab: "object",
    x: Math.round(anchor.x),
    y: Math.round(anchor.y),
    props: {
      components: {
        visual: {
          kind: "sprite",
          asset,
          ...size,
          ...(frame?.frame === undefined ? {} : { frame: { ...frame.frame } }),
          originX: 0.5,
          originY: 0.5,
        },
        collider: {
          type: "aabb",
          halfWidth: size.width * 0.5,
          halfHeight: size.height * 0.5,
        },
        layer: "wall",
      },
    },
  };
}

function createDraftPrimitiveInstance(
  state: ScenePlacementViewerState,
  shape: DataScenePrimitiveVisualShape,
  options: PlacementDraftOptions,
): SceneCompositionFragmentInstanceSpec {
  const anchor = draftPlacementAnchor(state, options);
  const base = {
    prefab: "object",
    x: Math.round(anchor.x),
    y: Math.round(anchor.y),
  };
  if (shape === "circle") {
    return {
      ...base,
      id: options.instanceId ?? nextPlacementInstanceId(state, "circle"),
      props: {
        components: {
          visual: {
            kind: "primitive",
            shape,
            radius: 18,
            color: "#7ddc9d",
          },
          collider: {
            type: "circle",
            radius: 18,
          },
          layer: "wall",
        },
      },
    };
  }
  if (shape === "point") {
    return {
      ...base,
      id: options.instanceId ?? nextPlacementInstanceId(state, "point"),
      props: {
        components: {
          visual: {
            kind: "primitive",
            shape,
            width: 12,
            color: "#f2c14e",
          },
          collider: "none",
          layer: "pickup",
        },
      },
    };
  }
  return {
    ...base,
    id: options.instanceId ?? nextPlacementInstanceId(state, "rect"),
    props: {
      components: {
        visual: {
          kind: "primitive",
          shape,
          width: 48,
          height: 32,
          color: "#7ddc9d",
        },
        collider: {
          type: "aabb",
          halfWidth: 24,
          halfHeight: 16,
        },
        layer: "wall",
      },
    },
  };
}

function draftPlacementAnchor(
  state: ScenePlacementViewerState,
  options: PlacementDraftOptions,
): ScenePlacementPoint {
  if (options.point !== undefined) {
    return options.point;
  }
  if (state.pointerWorld !== undefined) {
    return state.pointerWorld;
  }
  const selected = state.selected?.transform;
  if (selected !== undefined) {
    return {
      x: selected.x + DEFAULT_SNAP_GRID_SIZE,
      y: selected.y + DEFAULT_SNAP_GRID_SIZE,
    };
  }
  return {
    x: (state.viewport.worldMinX + state.viewport.worldMaxX) * 0.5,
    y: (state.viewport.worldMinY + state.viewport.worldMaxY) * 0.5,
  };
}

function placementSpriteAssetSize(
  assetProvider: ScenePlacementAssetProvider,
  asset: string,
  frame?: ScenePlacementSpriteFrameAsset,
): PlacementInstanceBounds {
  const sprite = assetProvider.resolveSpriteAsset(asset);
  return {
    width: frame?.width ?? sprite?.width ?? 40,
    height: frame?.height ?? sprite?.height ?? 40,
  };
}

function selectedPlacementSpriteFrame(
  assetProvider: ScenePlacementAssetProvider,
  asset: string,
  frameId: string | undefined,
): ScenePlacementSpriteFrameAsset | undefined {
  return frameId === undefined || frameId.length === 0
    ? undefined
    : assetProvider.resolveSpriteFrame(asset, frameId);
}

function placementSpriteAssetOptions(
  assetProvider: ScenePlacementAssetProvider,
): readonly string[] {
  return placeablePlacementSpriteAssets(assetProvider).map((asset) => asset.id);
}

function defaultPlacementSpriteAsset(
  assetProvider: ScenePlacementAssetProvider,
): string {
  const ids = placementSpriteAssetOptions(assetProvider);
  // Empty when nothing is placeable; the Sprite action is then disabled.
  return ids.includes("crate") ? "crate" : (ids[0] ?? "");
}

function syncPlacementSpriteAssetOptions(
  select: HTMLSelectElement,
  assetProvider: ScenePlacementAssetProvider,
): void {
  const ids = placementSpriteAssetOptions(assetProvider);
  const current = select.value;
  const previous = Array.from(select.options).map((option) => option.value);
  if (
    previous.length === ids.length &&
    previous.every((id, index) => id === ids[index])
  ) {
    return;
  }
  select.replaceChildren(
    ...ids.map((id) => {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = id;
      return option;
    }),
  );
  select.value = ids.includes(current)
    ? current
    : ids.includes("crate")
      ? "crate"
      : (ids[0] ?? "");
}

function placementPrefabOptions(
  resolved: ResolvedSceneAuthoringDocument,
): readonly string[] {
  const ids = Object.keys(resolved.sceneComposition.prefabs).filter(
    (id) => id !== "object",
  );
  return ids.length === 0 ? ["object"] : ids;
}

function syncPlacementPrefabOptions(
  select: HTMLSelectElement,
  state: ScenePlacementViewerState,
): void {
  const ids = placementPrefabOptionsFromState(state);
  const current = select.value;
  const previous = Array.from(select.options).map((option) => option.value);
  if (
    previous.length === ids.length &&
    previous.every((id, index) => id === ids[index])
  ) {
    return;
  }
  select.replaceChildren(
    ...ids.map((id) => {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = id;
      return option;
    }),
  );
  select.value = ids.includes(current)
    ? current
    : ids.includes("crate")
      ? "crate"
      : (ids[0] ?? "object");
}

/** Lets a narrow tile wrap an id between its words: before a capital and after _ - or a dot. */
function placementBreakableName(id: string): (string | HTMLElement)[] {
  return id
    .split(/(?<=[a-z0-9])(?=[A-Z])|(?<=[_.-])/)
    .flatMap((part, index) => index === 0 ? [part] : [document.createElement("wbr"), part]);
}

function placementPrefabOptionsFromState(
  state: ScenePlacementViewerState,
): readonly string[] {
  const ids = state.objectDefinitions
    .map((definition) => definition.id)
    .filter((id) => id !== "object");
  return ids.length === 0 ? ["object"] : ids;
}

function nextPlacementObjectDefinitionId(
  state: ScenePlacementViewerState,
  instanceId: string,
): string {
  const existing = new Set(
    state.objectDefinitions.map((definition) => definition.id),
  );
  // A saved id that the draft renamed or deleted stays reserved until the scene is saved.
  for (const operation of state.draftPatch?.operations ?? [])
    if (operation.kind === "renameObjectDefinition" || operation.kind === "removeObjectDefinition")
      existing.add(operation.id);
  const base = `${instanceId.replace(/[^A-Za-z0-9_.-]+/g, "_")}_definition`;
  if (!existing.has(base)) {
    return base;
  }
  for (let index = 2; index < 10_000; index += 1) {
    const candidate = `${base}_${index}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  return `${base}_${Date.now()}`;
}

function placementObjectDefinitionFromSelected(
  selected: ScenePlacementViewerInstance,
  components?: ReturnType<PlacementComponentSource>,
): Parameters<ScenePlacementViewer["addObjectDefinition"]>[1] {
  if (selected.visual === undefined) {
    throw new Error(
      "object definition creation requires selected visual components.",
    );
  }
  return {
    props: {
      components: components ?? {
        visual: placementVisualPatchFromResolved(selected.visual),
        collider:
          selected.collider === undefined
            ? "none"
            : placementColliderPatchFromResolved(selected.collider),
        layer: selected.componentLayer?.name ?? "wall",
        ...placementBodyPatch(selected),
      },
    },
  };
}

function pendingPlacementBounds(
  action: PlacementAddAction,
): PlacementInstanceBounds {
  switch (action) {
    case "add-rect":
      return { width: 48, height: 32 };
    case "add-circle":
      return { width: 36, height: 36 };
    case "add-point":
      return { width: 12, height: 12 };
    case "add-sprite":
    case "add-prefab":
      return { width: 40, height: 40 };
  }
}

function placementFallbackPendingAddPreview(
  action: PlacementAddAction,
): PlacementPendingAddPreview {
  return {
    action,
    label: placementAddLabel(action),
    ...pendingPlacementBounds(action),
  };
}

function placementPendingAddPreview(
  action: PlacementAddAction,
  assetProvider: ScenePlacementAssetProvider,
  options: Omit<PlacementDraftOptions, "point">,
): PlacementPendingAddPreview {
  const base = placementPendingAddPreviewBase(action, assetProvider, options),
    scale = options.scale ?? 1;
  return {
    ...base,
    width: base.width * scale,
    height: base.height * scale,
    rotationRadians: options.rotationRadians ?? 0,
  };
}

function placementPendingAddPreviewBase(
  action: PlacementAddAction,
  assetProvider: ScenePlacementAssetProvider,
  options: Omit<PlacementDraftOptions, "point">,
): PlacementPendingAddPreview {
  if (action !== "add-sprite") {
    return placementFallbackPendingAddPreview(action);
  }
  const assetId =
    options.spriteAsset ?? defaultPlacementSpriteAsset(assetProvider);
  const frame = selectedPlacementSpriteFrame(
    assetProvider,
    assetId,
    options.spriteFrame,
  );
  const asset = assetProvider.resolveSpriteAsset(assetId);
  const size = placementSpriteAssetSize(assetProvider, assetId, frame);
  const frameLabel = frame === undefined ? "" : ` / ${frame.label ?? frame.id}`;
  const thumbnailUrl = frame?.thumbnailUrl ?? asset?.thumbnailUrl;
  return {
    action,
    label: `${asset?.label ?? assetId}${frameLabel}`,
    assetId,
    ...(frame?.id === undefined ? {} : { frameId: frame.id }),
    width: size.width,
    height: size.height,
    ...(thumbnailUrl === undefined ? {} : { thumbnailUrl }),
    ...(!frame?.thumbnailUrl && frame?.frame ? { uv: frame.frame } : {}),
  };
}

function placementAddLabel(action: PlacementAddAction): string {
  switch (action) {
    case "add-rect":
      return "Rect";
    case "add-circle":
      return "Circle";
    case "add-point":
      return "Point";
    case "add-sprite":
      return "Image";
    case "add-prefab":
      return "Prefab";
  }
}

function placementDraftOptionsFromControls(
  root: HTMLElement,
  action: PlacementAddAction,
): Omit<PlacementDraftOptions, "point"> {
  const options: Omit<PlacementDraftOptions, "point"> = {};
  const rotation = root.querySelector<HTMLInputElement>(
      "[data-placement-add-rotation]",
    ),
    scale = root.querySelector<HTMLInputElement>("[data-placement-add-scale]");
  if (rotation)
    options.rotationRadians = (rotation.valueAsNumber * Math.PI) / 180;
  if (scale) options.scale = scale.valueAsNumber;
  const id = root
    .querySelector<HTMLInputElement>("input[data-placement-add-id='true']")
    ?.value.trim();
  if (id !== undefined && id.length > 0) {
    options.instanceId = id;
  }
  if (action === "add-sprite") {
    const spriteAsset = selectedPlacementOption(root, "placementAddSprite");
    if (spriteAsset !== undefined) {
      options.spriteAsset = spriteAsset;
    }
    const spriteFrame = selectedPlacementOption(
      root,
      "placementAddSpriteFrame",
    );
    if (spriteFrame !== undefined) {
      options.spriteFrame = spriteFrame;
    }
  }
  if (action === "add-prefab") {
    const prefabId = selectedPlacementOption(root, "placementAddPrefab");
    if (prefabId !== undefined) {
      options.prefabId = prefabId;
    }
  }
  return options;
}

function selectedPlacementOption(
  root: HTMLElement,
  key: "placementAddSprite" | "placementAddSpriteFrame" | "placementAddPrefab",
): string | undefined {
  const selector =
    key === "placementAddSprite"
      ? "select[data-placement-add-sprite='true']"
      : key === "placementAddSpriteFrame"
        ? "select[data-placement-add-sprite-frame='true']"
        : "select[data-placement-add-prefab='true']";
  const value = root.querySelector<HTMLSelectElement>(selector)?.value.trim();
  return value === undefined || value.length === 0 ? undefined : value;
}

function reportPlacementAddError(root: HTMLElement, error: unknown): void {
  const input = root.querySelector<HTMLInputElement>(
    "input[data-placement-add-id='true']",
  );
  if (input === null) {
    throw error;
  }
  input.setCustomValidity(
    error instanceof Error ? error.message : String(error),
  );
  input.reportValidity();
}

function clearPlacementAddError(root: HTMLElement): void {
  const input = root.querySelector<HTMLInputElement>(
    "input[data-placement-add-id='true']",
  );
  input?.setCustomValidity("");
}

function reportPlacementDefinitionError(
  root: HTMLElement,
  error: unknown,
): void {
  const input = root.querySelector<HTMLInputElement>(
    "input[data-placement-definition-id='true']",
  );
  if (input === null) {
    throw error;
  }
  input.setCustomValidity(
    error instanceof Error ? error.message : String(error),
  );
  input.reportValidity();
}

/** Why an object Create Prefab was used on keeps its prefab: the new one could not take all it gives. */
function placementKeptPrefabMessage(instanceId: string, prefab: string, created: string, error: unknown): UiContent {
  const detail = placementErrorMessage(error);
  if (detail.includes("which has children"))
    return uiMessage("Made prefab {0}. {1} keeps prefab {2}: a new prefab starts without the children {2} places with it.", created, instanceId, prefab);
  if (detail.includes("a placement patch cannot write"))
    return uiMessage("Made prefab {0}. {1} keeps prefab {2}: {2} gives it game props that Studio cannot copy into a new prefab.", created, instanceId, prefab);
  return uiMessage("Made prefab {0}. {1} keeps prefab {2}: {3}", created, instanceId, prefab, detail);
}

function clearPlacementDefinitionError(root: HTMLElement): void {
  const input = root.querySelector<HTMLInputElement>(
    "input[data-placement-definition-id='true']",
  );
  input?.setCustomValidity("");
}

function nextPlacementInstanceId(
  state: ScenePlacementViewerState,
  prefix: string,
): string {
  const existing = new Set(
    state.instances.map((instance) => instance.instanceId),
  );
  for (const operation of state.draftPatch?.operations ?? [])
    if (
      operation.kind === "removeInstance" ||
      operation.kind === "renameInstance"
    )
      existing.add(operation.instanceId);
  for (let index = 1; index < 10_000; index += 1) {
    const candidate = `${prefix}_${index}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  throw new Error(`Unable to allocate ${prefix} instance id.`);
}

function queuePlacementDragUpdate(
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  drag: {
    instanceId: string;
    offsetX: number;
    offsetY: number;
    latestPoint: ScenePlacementPoint;
    queued: boolean;
    cancelled?: boolean;
    origins: readonly { instanceId: string; x: number; y: number }[];
    anchor: ScenePlacementPoint;
  },
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
): void {
  if (drag.queued) {
    return;
  }
  drag.queued = true;
  const documentRevision = placementDocumentRevision;
  requestAnimationFrame(() => {
    drag.queued = false;
    if (drag.cancelled || documentRevision !== placementDocumentRevision)
      return;
    const pointerState = viewer.pointerAtScreen(drag.latestPoint);
    if (pointerState.pointerWorld === undefined) {
      return;
    }
    const point = snappedPlacementPoint(
      {
        x: pointerState.pointerWorld.x + drag.offsetX,
        y: pointerState.pointerWorld.y + drag.offsetY,
      },
      interaction,
    );
    const dx = point.x - drag.anchor.x,
      dy = point.y - drag.anchor.y;
    setState(
      viewer.updateInstanceTransforms(
        drag.origins.map((origin) => ({
          instanceId: origin.instanceId,
          transform: { x: origin.x + dx, y: origin.y + dy },
        })),
      ),
    );
  });
}

function finishPlacementDrag(
  canvas: HTMLCanvasElement,
  pointerId: number,
  interaction: PlacementInteractionState,
): void {
  interaction.dragging = false;
  publishPlacementInteraction(interaction);
  delete canvas.dataset.dragging;
  if (canvas.hasPointerCapture(pointerId)) {
    canvas.releasePointerCapture(pointerId);
  }
}

function keyboardNudgeDelta(code: string): ScenePlacementPoint | undefined {
  switch (code) {
    case "ArrowLeft":
      return { x: -1, y: 0 };
    case "ArrowRight":
      return { x: 1, y: 0 };
    case "ArrowUp":
      return { x: 0, y: -1 };
    case "ArrowDown":
      return { x: 0, y: 1 };
    default:
      return undefined;
  }
}

function snappedPlacementPoint(
  point: ScenePlacementPoint,
  interaction: PlacementInteractionState,
): ScenePlacementPoint {
  if (!interaction.enabled) {
    return point;
  }
  return snapSceneWorldPoint(point, {
    gridSize: interaction.gridSize,
  });
}

function installPlacementHooks(
  viewer: ScenePlacementViewer,
  interaction: PlacementInteractionState,
  setState: (state: ScenePlacementViewerState) => ScenePlacementViewerState,
  save: {
    saveEnabled: boolean;
    saveDraft(): Promise<ScenePlacementPatchSaveResult | undefined>;
  },
): void {
  const target = window as PlacementViewerWindow;
  target.__ferrumPlacementViewer = viewer;
  target.ferrumPlacementViewerSelect = (instanceId?: string) => {
    return setState(viewer.selectInstance(instanceId));
  };
  target.ferrumPlacementViewerUpdateTransform = (
    instanceId: string,
    transform: Partial<ScenePlacementTransform>,
  ) => {
    return setState(viewer.updateInstanceTransform(instanceId, transform));
  };
  target.ferrumPlacementViewerUpdateComponents = (
    instanceId: string,
    components: Parameters<ScenePlacementViewer["updateInstanceComponents"]>[1],
  ) => {
    return setState(viewer.updateInstanceComponents(instanceId, components));
  };
  target.ferrumPlacementViewerUpdateBehaviorBinding = (
    behaviorTarget: ScenePlacementBehaviorBindingTarget,
    behaviorRecipes: ScenePlacementBehaviorBindingPatch,
  ) => {
    return setState(
      viewer.updateBehaviorBinding(behaviorTarget, behaviorRecipes),
    );
  };
  target.ferrumPlacementViewerRenameInstance = (
    instanceId: string,
    nextInstanceId: string,
  ) => {
    return setState(viewer.renameInstance(instanceId, nextInstanceId));
  };
  target.ferrumPlacementViewerAddInstance = (
    fragment: string,
    instance: SceneCompositionFragmentInstanceSpec,
  ) => {
    return setState(viewer.addInstance(fragment, instance));
  };
  target.ferrumPlacementViewerAddObjectDefinition = (
    definitionId: string,
    definition: Parameters<ScenePlacementViewer["addObjectDefinition"]>[1],
  ) => {
    return setState(viewer.addObjectDefinition(definitionId, definition));
  };
  target.ferrumPlacementViewerRemoveInstance = (instanceId: string) => {
    return setState(viewer.removeInstance(instanceId));
  };
  target.ferrumPlacementViewerClearDraft = () => {
    return setState(viewer.clearDraftPatch());
  };
  target.ferrumPlacementViewerExportPatch = () => viewer.exportPatch();
  target.ferrumPlacementViewerSaveEnabled = save.saveEnabled;
  target.ferrumPlacementViewerSaveDraft = save.saveDraft;
  target.ferrumPlacementViewerOpenSceneDocument = openPlacementSceneDocument;
  target.ferrumPlacementViewerBrowseSceneDocument =
    browsePlacementSceneDocument;
  target.ferrumPlacementViewerBrowseProjectFolder =
    browsePlacementProjectFolder;
  target.ferrumPlacementViewerOpenAssetFolder = inspectPlacementAssetFolder;
  target.ferrumPlacementViewerBrowseAssetFolder = browsePlacementAssetFolder;
  target.ferrumPlacementViewerSaveHandoff = savePlacementAgentHandoffToDesktop;
  target.ferrumPlacementViewerNudgeSelected = (
    delta: Partial<ScenePlacementPoint>,
  ) => {
    return nudgeSelectedInstance(viewer, interaction, delta, setState);
  };
  target.ferrumPlacementViewerSetSnap = (
    options: Partial<PlacementSnapOptions>,
  ) => {
    if (options.enabled !== undefined) {
      interaction.enabled = options.enabled;
    }
    if (
      options.gridSize !== undefined &&
      Number.isFinite(options.gridSize) &&
      options.gridSize > 0
    ) {
      interaction.gridSize = options.gridSize;
    }
    publishPlacementInteraction(interaction);
    return placementInteractionSnapshot(interaction);
  };
  publishPlacementInteraction(interaction);
}

function publishPlacementState(state: ScenePlacementViewerState): void {
  (window as PlacementViewerWindow).ferrumPlacementViewerState = state;
}

let placementAgentHandoffTimer: number | undefined;
let placementDesktopHandoffSyncTimer: number | undefined;
let placementDesktopPendingHandoffJson: string | undefined;
let placementDesktopLastSyncedHandoffJson: string | undefined;
let placementDesktopAssetFolderRevision = 0;
let placementDocumentRevision = 0;
let placementAssetInspectionRevision = 0;
let placementAssetInspectionAbort: AbortController | undefined;
let placementAssetInspectionQueue: Promise<unknown> = Promise.resolve();

function cancelPlacementPendingHandoff(): void {
  placementAssetInspectionRevision++;
  placementAssetInspectionAbort?.abort();
  placementDocumentRevision++;
  if (placementAgentHandoffTimer !== undefined)
    window.clearTimeout(placementAgentHandoffTimer);
  if (placementDesktopHandoffSyncTimer !== undefined)
    window.clearTimeout(placementDesktopHandoffSyncTimer);
  placementAgentHandoffTimer = undefined;
  placementDesktopHandoffSyncTimer = undefined;
  placementDesktopPendingHandoffJson = undefined;
  placementDesktopLastSyncedHandoffJson = undefined;
  placementDesktopAssetFolderRevision++;
}

function publishPlacementAgentHandoff(
  document: SceneAuthoringDocumentSpec,
  state: ScenePlacementViewerState,
  migrationPreview: ScenePlacementBindingMigrationPreview | undefined,
  assetProvider: ScenePlacementAssetProvider,
  sourceDocument: string,
  normalBindings: readonly SceneSpriteNormalBindingEvidence[] = [],
  asepriteImports: readonly PlacementAsepriteImportEvidence[] = [],
  tileImports: readonly ReturnType<typeof tileEvidence>[] = [],
  editing?: PlacementPrefabEditTarget,
): void {
  const handoffOptions = {
    document,
    state,
    sourceDocument,
    assetFolder: placementDesktopAssetFolderHandoff(),
    assetDiagnostics: placementAssetDiagnosticsForState(state, assetProvider, document),
    authoringEvidence: placementWorkspaceEvidence,
    path: "placementViewer.agentHandoff",
  };
  const verifiedBindings = normalBindings.filter((binding) => {
    try {
      createScenePlacementAgentHandoff({
        ...handoffOptions,
        normalBindings: [binding],
      });
      return true;
    } catch {
      return false; /* Undo, rename or a later visual edit can make prior evidence stale. */
    }
  });
  const currentBindings = verifiedBindings.filter(
    (binding, index, all) =>
      all.findIndex((item) => item.instanceId === binding.instanceId) === index,
  );
  const handoff = createScenePlacementAgentHandoff({
    ...handoffOptions,
    ...(currentBindings.length ? { normalBindings: currentBindings } : {}),
  });
  const published = {
    ...handoff,
    ...(migrationPreview === undefined ? {} : { migrationPreview }),
    ...(asepriteImports.length ? { asepriteImports } : {}),
    ...(tileImports.length ? { tileImports } : {}),
    ...(editing === undefined ? {} : { editingObjectDefinition: placementEditingObjectDefinition(editing, sourceDocument) }),
  };
  (window as PlacementViewerWindow).ferrumPlacementViewerAgentHandoff =
    published;
  schedulePlacementDesktopHandoffSync(published);
  if (!import.meta.env.DEV) {
    return;
  }
  if (placementAgentHandoffTimer !== undefined) {
    window.clearTimeout(placementAgentHandoffTimer);
  }
  placementAgentHandoffTimer = window.setTimeout(() => {
    placementAgentHandoffTimer = undefined;
    void fetch("/__ferrum-placement-handoff", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(published),
    }).catch(() => {
      // The handoff endpoint exists only in the official dev host.
    });
  }, 120);
}

/**
 * Where the prefab is written, from the paths the diagnostics panel resolved for the current
 * selection or prefab edit. It owns the path form and says when a prefab exists only in the draft.
 */
function placementPrefabSourcePath(id: string): string | undefined {
  const pointer = id.replaceAll("~", "~0").replaceAll("/", "~1");
  const saved = "#/sceneComposition/prefabs/" + pointer;
  // A prefab of a shared file is written in that file, under its prefabs.
  const shared = "#/prefabs/" + pointer;
  const draft = "#draft.objectDefinitions[" + id + "]";
  const paths = placementWorkspaceEvidence?.selectedSourcePaths ?? [];
  const named = paths.find((path) => path.endsWith(saved) || path.endsWith(shared) || path.endsWith(draft));
  if (named !== undefined) return named;
  // A prefab renamed in the draft is still written under its saved id, so its path does not end in this one.
  const prefabs = paths.filter((path) => /#\/(?:sceneComposition\/)?prefabs\/[^/]+$/u.test(path));
  return prefabs.length === 1 ? prefabs[0] : undefined;
}

/**
 * One line a user can paste into a request to an AI agent: what they are looking at and where it
 * is written. Ids and paths, so it reads the same in every UI language.
 */
function placementPrefabReferenceText(
  definition: PlacementObjectDefinition,
  selected: ScenePlacementViewerInstance | undefined,
  variant?: PlacementObjectDefinitionVariant,
): string {
  const prefabPath = placementPrefabSourcePath(definition.id);
  const prefab = `prefab "${definition.id}"` + (selected?.variant === undefined ? "" : ` variant "${selected.variant}"`) +
    (prefabPath === undefined ? "" : ` (${prefabPath})`);
  if (variant !== undefined) {
    const base = variant.extends === undefined ? "the prefab" : `variant "${variant.extends}"`;
    return `Variant "${variant.id}" of prefab "${definition.id}"` +
      (prefabPath === undefined ? "" : ` at ${prefabPath}/variants/${variant.id}`) +
      ` - used by ${variant.instanceCount} object(s); ` +
      (variant.ownsComponents
        ? "keeps its own Visual and Collider (props.components)."
        : variant.overriddenComponentPaths?.length
          ? `changes ${variant.overriddenComponentPaths.join(", ")} on ${base} (props.componentOverrides).`
          : `changes nothing on ${base} yet.`);
  }
  if (selected === undefined) {
    const own = definition.ownComponentsCount, partial = definition.overriddenComponentsCount;
    return `Prefab "${definition.id}"` + (prefabPath === undefined ? "" : ` at ${prefabPath}`) +
      ` - used by ${definition.instanceCount} object(s): ${definition.instanceCount - own - partial} follow it, ` +
      `${partial} follow it with some fields of their own, ${own} keep their own Visual and Collider.`;
  }
  const objectPath = placementWorkspaceEvidence?.selectedSourcePaths.find(
    (path) => /\/instances\/\d+$/u.test(path) || path.includes("#draft.instances["),
  );
  return `Object "${selected.instanceId}"` + (objectPath === undefined ? "" : ` at ${objectPath}`) +
    (selected.ownsComponents
      ? ` - keeps its own Visual and Collider instead of following ${prefab}.`
      : selected.overriddenComponentPaths?.length
        ? ` - follows ${prefab} except for its own ${selected.overriddenComponentPaths.join(", ")} (props.componentOverrides).`
        : ` - follows ${prefab}.`);
}

function placementEditingObjectDefinition(
  definition: PlacementPrefabEditTarget,
  sourceDocument: string,
): PlacementEditingObjectDefinition {
  const sourcePath = placementPrefabSourcePath(definition.id) ?? sourceDocument + "#draft.objectDefinitions[" + definition.id + "]";
  const variant = definition.editVariant;
  return {
    id: definition.id,
    sourcePath,
    ...(variant === undefined ? {} : {
      variant: {
        id: variant.id,
        sourcePath: sourcePath.includes("#draft.") ? `${sourcePath}.variants[${variant.id}]` : `${sourcePath}/variants/${variant.id}`,
        ...(variant.extends === undefined ? {} : { extends: variant.extends }),
        instanceCount: variant.instanceCount,
        ownsComponents: variant.ownsComponents,
        ...(variant.overriddenComponentPaths === undefined ? {} : { overriddenComponentPaths: variant.overriddenComponentPaths }),
      },
    }),
    hasComponents: definition.hasDataSceneComponents,
    ...(definition.componentTemplate === undefined ? {} : { componentTemplate: definition.componentTemplate }),
    instanceCount: definition.instanceCount,
    ownComponentsCount: definition.ownComponentsCount,
    overriddenComponentsCount: definition.overriddenComponentsCount,
  };
}

function placementDesktopHandoffAutoSyncEnabled(): boolean {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true || placementDesktopInvoke() === undefined) {
    return false;
  }
  return (
    desktop.projectPath !== undefined ||
    desktop.requestedProjectPath !== undefined ||
    desktop.requestedSceneDocumentPath !== undefined
  );
}

function schedulePlacementDesktopHandoffSync(
  handoff: PlacementViewerAgentHandoff,
): void {
  if (!placementDesktopHandoffAutoSyncEnabled()) {
    return;
  }
  const nextHandoffJson = JSON.stringify(handoff);
  if (nextHandoffJson === placementDesktopLastSyncedHandoffJson) {
    return;
  }
  placementDesktopPendingHandoffJson = nextHandoffJson;
  if (placementDesktopHandoffSyncTimer !== undefined) {
    window.clearTimeout(placementDesktopHandoffSyncTimer);
  }
  publishPlacementDesktopState({
    handoffSyncStatus: "pending",
    lastHandoffError: undefined,
  });
  const documentRevision = placementDocumentRevision;
  placementDesktopHandoffSyncTimer = window.setTimeout(() => {
    placementDesktopHandoffSyncTimer = undefined;
    const pendingHandoffJson = placementDesktopPendingHandoffJson;
    void savePlacementAgentHandoffToDesktop()
      .then((path) => {
        if (documentRevision !== placementDocumentRevision) return;
        if (path === undefined || pendingHandoffJson === undefined) {
          publishPlacementDesktopState({ handoffSyncStatus: "idle" });
          return;
        }
        placementDesktopLastSyncedHandoffJson = pendingHandoffJson;
        publishPlacementDesktopState({
          handoffSyncStatus: "saved",
          lastHandoffError: undefined,
        });
      })
      .catch((error: unknown) => {
        if (documentRevision !== placementDocumentRevision) return;
        publishPlacementDesktopState({
          handoffSyncStatus: "error",
          lastHandoffError: placementErrorMessage(error),
        });
      });
  }, DESKTOP_HANDOFF_SYNC_DEBOUNCE_MS);
}

function placementAssetDiagnosticsForState(
  state: ScenePlacementViewerState,
  assetProvider: ScenePlacementAssetProvider,
  document?: SceneAuthoringDocumentSpec,
): readonly ScenePlacementAssetDiagnostic[] {
  const diagnostics: ScenePlacementAssetDiagnostic[] = [];
  for (const instance of state.instances) {
    if (instance.componentTemplate !== undefined && document?.componentTemplates?.[instance.componentTemplate] !== undefined) continue;
    const visual = instance.visual;
    if (visual?.kind !== "sprite" || visual.texture.kind !== "asset") {
      continue;
    }
    diagnostics.push(
      ...assetProvider.diagnoseSpriteAssetReference({
        asset: visual.texture.name ?? String(visual.texture.value),
        path: `placementViewer.instances.${instance.instanceId}.visual.asset`,
      }),
    );
  }
  if (document) {
    for (const ref of placementDocumentTextures(document))
      if (typeof ref.texture === "string") diagnostics.push(...assetProvider.diagnoseSpriteAssetReference({ asset: ref.texture, path: ref.path }));
  }
  return diagnostics;
}

function placementPatchOperationCount(
  patch: ScenePlacementPatch | undefined,
): number {
  return (
    (patch?.operations.length ?? 0) + (patch?.spatial?.operations.length ?? 0) + (patch?.lighting !== undefined ? 1 : 0)
  );
}

function publishPlacementSavedDocument(
  document: SceneAuthoringDocumentSpec,
): void {
  (window as PlacementViewerWindow).ferrumPlacementViewerSavedDocument =
    document;
}

function publishPlacementMigrationPreview(
  preview: ScenePlacementBindingMigrationPreview | undefined,
): void {
  const target = window as PlacementViewerWindow;
  if (preview === undefined) {
    delete target.ferrumPlacementViewerMigrationPreview;
    return;
  }
  target.ferrumPlacementViewerMigrationPreview = preview;
}

function publishPlacementSaveResult(
  result: ScenePlacementPatchSaveResult,
): void {
  const target = window as PlacementViewerWindow;
  target.ferrumPlacementViewerLastSave = result;
  delete target.ferrumPlacementViewerLastSaveError;
}

function publishPlacementSaveError(error: unknown): void {
  const target = window as PlacementViewerWindow;
  target.ferrumPlacementViewerLastSaveError = placementErrorMessage(error);
}

async function copyPlacementText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText !== undefined) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const previousFocus =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : undefined;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.readOnly = true;
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  previousFocus?.focus();
  if (!copied) {
    throw new Error("Clipboard copy failed");
  }
}

function placementErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return placementDisplayPath(error.message);
  }
  if (typeof error === "string") {
    return placementDisplayPath(error);
  }
  return "Unknown placement save error";
}

function placementDocumentSourceLabel(fallback: string): string {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled === true) {
    return placementDisplayPath(
      desktop.sceneDocumentPath ??
      desktop.requestedSceneDocumentPath ??
      fallback,
    );
  }
  return fallback;
}

function placementProjectInputValue(): string {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true) {
    return "";
  }
  return placementDisplayPath(desktop.projectPath ?? desktop.requestedProjectPath ?? "");
}

function placementAssetFolderInputValue(): string {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true) {
    return "";
  }
  return placementDisplayPath(
    desktop.assetFolderPath ??
    placementDefaultAssetFolderPath(
      desktop.projectPath ?? desktop.requestedProjectPath,
    ) ??
    "",
  );
}

function placementProjectStatusLabel(): string {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true) {
    return "browser";
  }
  return placementDisplayPath(desktop.projectPath ?? desktop.requestedProjectPath ?? "-");
}

function placementAssetFolderStatusLabel(): string {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true) {
    return "browser";
  }
  if (desktop.lastAssetFolderError !== undefined) {
    return `error ${desktop.lastAssetFolderError}`;
  }
  const hostPath =
    desktop.assetFolderPath ??
    placementDefaultAssetFolderPath(
      desktop.projectPath ?? desktop.requestedProjectPath,
    );
  if (hostPath === undefined) {
    return "-";
  }
  const path = placementDisplayPath(hostPath);
  if (desktop.assetFolderExists === false) {
    return `missing ${path}`;
  }
  if (desktop.assetFolderExists === true) {
    const count = desktop.assetFolderImageCount ?? 0;
    return `${count} image${count === 1 ? "" : "s"} ${path}${placementAssetFolderRuntimeStatusLabel(desktop)}`;
  }
  return path;
}

function placementAssetFolderRuntimeStatusLabel(
  desktop: PlacementViewerDesktopState,
): string {
  switch (desktop.assetFolderRuntimeStatus) {
    case "loading":
      return " runtime loading";
    case "ready":
      return ` runtime ${desktop.assetFolderRuntimeTextureCount ?? 0}`;
    case "error":
      return desktop.lastAssetFolderRuntimeError === undefined
        ? " runtime error"
        : ` runtime error ${desktop.lastAssetFolderRuntimeError}`;
    default:
      return "";
  }
}

function placementHandoffStatusLabel(): string {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true) {
    return "copy only";
  }
  return placementDisplayPath(desktop.lastHandoffPath ?? desktop.handoffPath ?? "-");
}

function placementSaveStatusLabel(saveEnabled: boolean): string {
  if (!saveEnabled) {
    return "export only";
  }
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled === true) {
    return desktop.lastSavePath === undefined
      ? "desktop file"
      : `saved ${placementDisplayPath(desktop.lastSavePath)}`;
  }
  return import.meta.env.DEV ? "dev endpoint" : "enabled";
}

function placementDefaultAssetFolderPath(
  projectPath: string | undefined,
): string | undefined {
  if (projectPath === undefined || projectPath.length === 0) {
    return undefined;
  }
  return `${projectPath.replace(/\/+$/, "")}/public/assets`;
}

function placementAssetRuntimeUrl(
  asset: ScenePlacementAgentHandoffAssetFile,
): string | undefined {
  if (!asset.runtimeUrl || !asset.contentRevision) return asset.runtimeUrl;
  const url = new URL(asset.runtimeUrl, window.location.href);
  if (url.protocol === "data:" || url.protocol === "blob:")
    return asset.runtimeUrl;
  url.searchParams.set("revision", asset.contentRevision);
  return url.href;
}

/** Runtime-only model keys and presentation. Authored assets and environment stay intact. */
function placementSpatialRuntimeDocument(
  source: SceneAuthoringDocumentSpec,
  gamePreview = false,
): SceneAuthoringDocumentSpec {
  if (!source.spatial) return source;
  const document = structuredClone(source);
  // Pixel presentation belongs to the game preview. Authoring uses the entire canvas
  // so dock changes and camera gestures never crop against an invisible inner frame.
  if (!gamePreview && document.spatial!.environment)
    delete document.spatial!.environment.pixelArt;
  for (const model of Object.values(document.spatial!.models ?? {})) {
    model.asset = "placement:" + model.contentId;
    for (const lod of model.lods ?? [])
      lod.asset = "placement:" + lod.contentId;
  }
  return document;
}

async function loadPlacementSpatialModels(
  engine: FerrumRuntime["engine"],
  document: SceneAuthoringDocumentSpec,
  cache: Map<string, SpatialModelAsset>,
  files = (window as PlacementViewerWindow).ferrumPlacementViewerDesktop
    ?.assetFolderModels,
  load?: { signal: AbortSignal; progress(value: {loaded: number; total: number; name?: string}): void },
): Promise<void> {
  const pending = new Map<string, SpatialModelAsset>();
  const seen = new Set<string>();
  const references = Object.values(document.spatial?.models ?? {}).flatMap(
    (model) => [model, ...(model.lods ?? [])],
  ).filter(ref => {
    if (seen.has(ref.contentId)) return false;
    seen.add(ref.contentId);
    return true;
  });
  let loaded = 0;
  for (const ref of references) {
    load?.signal.throwIfAborted();
    load?.progress({loaded,total:references.length,name:ref.asset});
    let asset = cache.get(ref.contentId) ?? pending.get(ref.contentId);
    if (!asset) {
      const source = files?.find((file) => file.id === ref.asset),
        url = (source && placementAssetRuntimeUrl(source)) ??
          villageModelUrl(ref.asset);
      if (!url)
        throw new Error(
          "Import GLB asset '" + ref.asset + "' before opening this document",
        );
      asset = await loadSpatialGlb(url, { materialProfile: "diffuse", signal: load?.signal });
      load?.signal.throwIfAborted();
      if (asset.contentId !== ref.contentId)
        throw new Error(
          "spatial.models." +
            ref.asset +
            ": model contentId differs from source",
        );
      pending.set(asset.contentId, asset);
      if (
        cache.size + pending.size > 16 ||
        [...cache.values(), ...pending.values()].reduce(
          (bytes, value) => bytes + value.byteLength,
          0,
        ) >
          128 * 1024 * 1024
      )
        throw new Error("Spatial model cache exceeds 16 assets or 128 MiB");
    }
    loaded++;
    load?.progress({loaded,total:references.length,name:ref.asset});
  }
  load?.signal.throwIfAborted();
  for (const [id, asset] of pending) {
    if (!engine.registerDataSceneSpatialModel("placement:" + id, asset))
      throw new Error("Spatial model registration rejected");
    cache.set(id, asset);
  }
}

function placementPreviewAssetSignature(): string {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true || desktop.assetFolderExists !== true) {
    return JSON.stringify(["browser", villageTextures()]);
  }
  return JSON.stringify([
    (desktop.assetFolderImages ?? []).some((image) => !image.contentRevision)
      ? placementDesktopAssetFolderRevision
      : 0,
    (desktop.assetFolderImages ?? []).map((image) => [
      image.id,
      placementAssetRuntimeUrl(image),
      image.width,
      image.height,
    ]),
  ]);
}

function createPlacementPreviewAssetProvider(): ScenePlacementAssetProvider {
  const desktopTextures = placementDesktopPreviewTextures();
  if (
    desktopTextures === undefined && Object.keys(villageTextures()).length === 0 && Object.keys(gardenTextures()).length === 0
  ) {
    return PLACEMENT_ASSET_PROVIDER;
  }
  return createScenePlacementAssetProviderFromProjectAssets({
    textures: {
      ...PLACEMENT_SAMPLE_TEXTURES,
      ...villageTextures(),
      ...gardenTextures(),
      ...desktopTextures?.textures,
    },
    atlas: { frames: { ...PLACEMENT_ATLAS.frames, ...villageAtlasFrames(), ...gardenAtlasFrames() } },
    textureMetadata: {
      ...PLACEMENT_TEXTURE_METADATA,
      ...villageTextureMetadata(),
      ...gardenTextureMetadata(),
      ...desktopTextures?.metadata,
    },
    frameLabel: ({ frameName }) =>
      ({
        full: "Full",
        base: "Base",
        barrel: "Barrel",
      })[frameName],
    path: "placementViewer.previewAssets",
  });
}

function placementDesktopPreviewTextures():
  | {
      textures: Record<string, string>;
      metadata: Record<string, ScenePlacementProjectTextureMetadata>;
    }
  | undefined {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true || desktop.assetFolderExists !== true) {
    return undefined;
  }
  const textures: Record<string, string> = {};
  const metadata: Record<string, ScenePlacementProjectTextureMetadata> = {};
  for (const image of desktop.assetFolderImages ?? []) {
    if (image.runtimeUrl === undefined || image.runtimeUrl.length === 0) {
      continue;
    }
    textures[image.id] = placementAssetRuntimeUrl(image)!;
    metadata[image.id] = {
      label: image.fileName,
      thumbnailUrl: placementAssetRuntimeUrl(image)!,
      ...(image.width === undefined ? {} : { width: image.width }),
      ...(image.height === undefined ? {} : { height: image.height }),
    };
  }
  return Object.keys(textures).length === 0
    ? undefined
    : { textures, metadata };
}

function placementRuntimeTextureManifest(): Record<string, string> {
  const desktopTextures = placementDesktopPreviewTextures();
  return desktopTextures === undefined
    ? { ...VIEWER_TEXTURES, ...villageTextures(), ...gardenTextures() }
    : {
        ...VIEWER_TEXTURES,
        ...villageTextures(),
        ...gardenTextures(),
        ...desktopTextures.textures,
      };
}

function placementRuntimeAssetSignature(
  textures: Record<string, string>,
): string {
  return JSON.stringify([
    (
      window as PlacementViewerWindow
    ).ferrumPlacementViewerDesktop?.assetFolderImages?.some(
      (image) => !image.contentRevision,
    )
      ? placementDesktopAssetFolderRevision
      : 0,
    Object.keys(textures)
      .sort()
      .map((name) => [name, textures[name]]),
  ]);
}

function publishPlacementRuntimeAssetStatus(
  status: NonNullable<PlacementViewerDesktopState["assetFolderRuntimeStatus"]>,
  error?: string,
): void {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true) {
    return;
  }
  const localTextureCount = Object.keys(
    placementDesktopPreviewTextures()?.textures ?? {},
  ).length;
  publishPlacementDesktopState({
    assetFolderRuntimeStatus: status,
    assetFolderRuntimeTextureCount: localTextureCount,
    lastAssetFolderRuntimeError:
      status === "error"
        ? (error ?? "Failed to load runtime textures")
        : undefined,
  });
}

function placementDesktopAssetFolderHandoff():
  | ScenePlacementAgentHandoffAssetFolder
  | undefined {
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true || desktop.assetFolderPath === undefined) {
    return undefined;
  }
  const diagnostics = [...(desktop.assetFolderDiagnostics ?? [])];
  if (desktop.lastAssetFolderRuntimeError !== undefined) {
    diagnostics.push({
      severity: "error",
      code: "runtimeTextureLoadFailed",
      path: "assetFolder.runtimeTextures",
      message: desktop.lastAssetFolderRuntimeError,
    });
  }
  return {
    path: desktop.assetFolderPath,
    status:
      desktop.lastAssetFolderError !== undefined ||
      desktop.lastAssetFolderRuntimeError !== undefined
        ? "error"
        : desktop.assetFolderExists === false
          ? "missing"
          : "ready",
    imageCount: desktop.assetFolderImageCount ?? 0,
    ...(desktop.assetFolderTextureAtlasInputPath === undefined
      ? {}
      : { textureAtlasInputPath: desktop.assetFolderTextureAtlasInputPath }),
    images: desktop.assetFolderImages ?? [],
    diagnostics,
  };
}

async function browsePlacementProjectFolder(): Promise<string | undefined> {
  const openDialog = placementDesktopOpenDialog();
  if (openDialog === undefined) {
    return undefined;
  }
  const selected = await openDialog({
    title: "Open Ferrum2D project folder",
    multiple: false,
    directory: true,
  });
  const projectPath = placementDialogSelectedPath(selected);
  if (projectPath === undefined) {
    return undefined;
  }
  openPlacementProjectFolder(projectPath);
  return projectPath;
}

async function browsePlacementAssetFolder(): Promise<string | undefined> {
  const openDialog = placementDesktopOpenDialog();
  if (openDialog === undefined) {
    return undefined;
  }
  const selected = await openDialog({
    title: "Use Ferrum2D asset folder",
    multiple: false,
    directory: true,
  });
  const assetFolderPath = placementDialogSelectedPath(selected);
  if (assetFolderPath === undefined) {
    return undefined;
  }
  return await inspectPlacementAssetFolder(assetFolderPath);
}

async function browsePlacementSceneDocument(): Promise<string | undefined> {
  const openDialog = placementDesktopOpenDialog();
  if (openDialog === undefined) {
    return undefined;
  }
  const selected = await openDialog({
    title: "Open Ferrum2D scene-authoring JSON",
    multiple: false,
    directory: false,
    filters: [
      {
        name: "Ferrum2D scene authoring",
        extensions: ["json"],
      },
    ],
  });
  const sceneDocumentPath = placementDialogSelectedPath(selected);
  if (sceneDocumentPath === undefined) {
    return undefined;
  }
  openPlacementSceneDocument(sceneDocumentPath);
  return sceneDocumentPath;
}

async function inspectPlacementAssetFolder(
  assetFolderPath: string,
): Promise<string | undefined> {
  const revision = ++placementAssetInspectionRevision;
  const documentRevision = placementDocumentRevision;
  placementAssetInspectionAbort?.abort();
  const controller = new AbortController();
  placementAssetInspectionAbort = controller;
  const current = () =>
    revision === placementAssetInspectionRevision &&
    documentRevision === placementDocumentRevision &&
    !controller.signal.aborted;
  const operation = placementAssetInspectionQueue.then(() =>
    current()
      ? performPlacementAssetFolderInspection(
          assetFolderPath,
          controller.signal,
          current,
        )
      : undefined,
  );
  placementAssetInspectionQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

async function performPlacementAssetFolderInspection(
  assetFolderPath: string,
  signal: AbortSignal,
  current: () => boolean,
): Promise<string | undefined> {
  const desktopInvoke = placementDesktopInvoke();
  if (desktopInvoke === undefined) {
    return undefined;
  }
  try {
    const result = await desktopInvoke<PlacementDesktopAssetFolderResponse>(
      DESKTOP_INSPECT_ASSET_FOLDER_COMMAND,
      { assetFolderPath },
    );
    if (!isPlacementDesktopAssetFolderResponse(result)) {
      throw new Error(
        "Failed to inspect placement asset folder: invalid desktop asset folder response",
      );
    }
    if (!current()) return undefined;
    const resolved = await resolvePlacementDesktopAssetFolderImageDimensions(
      result,
      signal,
    );
    if (!current()) return undefined;
    publishPlacementDesktopAssetFolder(resolved);
    refreshPlacementAgentHandoff();
    return resolved.assetFolderPath;
  } catch (error: unknown) {
    if (!current()) return undefined;
    publishPlacementDesktopState({
      assetFolderPath,
      assetFolderExists: false,
      assetFolderImageCount: 0,
      assetFolderTextureAtlasInputPath: undefined,
      assetFolderImages: [],
      assetFolderModels: [],
      assetFolderDiagnostics: [
        {
          severity: "error",
          code: "notDirectoryAssetFolder",
          path: "assetFolder",
          message: placementErrorMessage(error),
        },
      ],
      lastAssetFolderError: placementErrorMessage(error),
      assetFolderRuntimeStatus: undefined,
      assetFolderRuntimeTextureCount: undefined,
      lastAssetFolderRuntimeError: undefined,
    });
    refreshPlacementAgentHandoff();
    throw error;
  }
}

function openPlacementProjectFolder(projectPath: string): void {
  if (!confirmPlacementDocumentSwitch()) {
    return;
  }
  const url = new URL(window.location.href);
  for (const name of DESKTOP_SCENE_DOCUMENT_QUERY_PARAMS) {
    url.searchParams.delete(name);
  }
  for (const name of DESKTOP_PROJECT_QUERY_PARAMS) {
    url.searchParams.delete(name);
  }
  url.searchParams.set("projectPath", projectPath);
  window.location.assign(url.toString());
}

function openPlacementSceneDocument(sceneDocumentPath?: string): void {
  if (openWorkspaceDocument) {
    void openWorkspaceDocument(sceneDocumentPath).catch((error) => {
      window.dispatchEvent(
        new CustomEvent("ferrum-placement-document-error", {
          detail: placementErrorMessage(error),
        }),
      );
    });
    return;
  }
  if (!confirmPlacementDocumentSwitch()) {
    return;
  }
  const url = new URL(window.location.href);
  for (const name of DESKTOP_SCENE_DOCUMENT_QUERY_PARAMS) {
    url.searchParams.delete(name);
  }
  for (const name of DESKTOP_PROJECT_QUERY_PARAMS) {
    url.searchParams.delete(name);
  }
  if (sceneDocumentPath !== undefined) {
    url.searchParams.set("sceneDocumentPath", sceneDocumentPath);
  }
  window.location.assign(url.toString());
}

function confirmPlacementDocumentSwitch(): boolean {
  if (documentSession) return documentSession.confirmNavigation();
  const state = (window as PlacementViewerWindow).ferrumPlacementViewerState;
  if (state?.draftPatch === undefined) {
    return true;
  }
  return window.confirm(
    translateUi("Unsaved changes will be lost. Open another scene?"),
  );
}

function placementDialogSelectedPath(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.find((entry): entry is string => typeof entry === "string");
  }
  return undefined;
}

async function savePlacementAgentHandoffToDesktop(): Promise<
  string | undefined
> {
  const documentRevision = placementDocumentRevision;
  const desktopInvoke = placementDesktopInvoke();
  if (desktopInvoke === undefined) {
    return undefined;
  }
  const handoff = (window as PlacementViewerWindow)
    .ferrumPlacementViewerAgentHandoff;
  if (handoff === undefined) {
    return undefined;
  }
  const desktop = (window as PlacementViewerWindow)
    .ferrumPlacementViewerDesktop;
  if (desktop?.enabled !== true) return undefined;
  const args: Record<string, unknown> = { handoff };
  if (desktop?.projectPath !== undefined) {
    args.projectPath = desktop.projectPath;
  }
  if (desktop?.sceneDocumentPath !== undefined) {
    args.sceneDocumentPath = desktop.sceneDocumentPath;
  }
  const result = await desktopInvoke<PlacementDesktopHandoffResponse>(
    DESKTOP_SAVE_AGENT_HANDOFF_COMMAND,
    args,
  );
  if (!isPlacementDesktopHandoffResponse(result)) {
    throw new Error(
      "Failed to save placement handoff: invalid desktop handoff response",
    );
  }
  if (documentRevision === placementDocumentRevision) {
    publishPlacementDesktopState({
      lastHandoffPath: result.path,
      handoffPath: result.path,
      lastHandoffError: undefined,
    });
  }
  return result.path;
}

/** Reads a shared prefab file next to the open scene, before the scene lists it. */
async function readPlacementPrefabLibrary(libraryPath: string): Promise<ScenePrefabLibrarySpec> {
  validateScenePrefabLibraryPath(libraryPath, "shared file");
  const desktopInvoke = placementDesktopInvoke();
  if (desktopInvoke !== undefined) {
    const sceneDocumentPath = (window as PlacementViewerWindow)
      .ferrumPlacementViewerDesktop?.sceneDocumentPath;
    if (sceneDocumentPath === undefined) throw new PlacementUiError("Open a scene file before linking a shared prefab file.");
    return (await desktopInvoke<ScenePrefabLibrarySpec>(DESKTOP_READ_PREFAB_LIBRARY_COMMAND, { sceneDocumentPath, libraryPath }))!;
  }
  const response = await fetch(resolveScenePrefabLibraryUrl(placementSceneDocumentUrl(), libraryPath), { cache: "no-store" });
  const missing = () => new PlacementUiError(uiMessage(
    "Shared prefab file {0} was not found or is not JSON. Link Shared File links a file that exists; to make a new one, edit a prefab and use Move to Shared File.",
    libraryPath,
  ));
  if (response.status === 404) throw missing();
  if (!response.ok) throw new Error(`Shared prefab file ${libraryPath} could not be read: ${response.status}`);
  try {
    return (await response.json()) as ScenePrefabLibrarySpec;
  } catch {
    // A development server answers a missing file with its page instead of an error.
    throw missing();
  }
}

async function savePlacementSceneDocument(
  mergedDocument: SceneAuthoringDocumentSpec,
  mergedExpectedDocument: SceneAuthoringDocumentSpec,
  attachedLibraries?: Readonly<Record<string, ScenePrefabLibrarySpec>>,
): Promise<{ saved: true; document: SceneAuthoringDocumentSpec }> {
  const { document, expectedDocument, libraries } = splitPlacementSceneSave(
    mergedDocument,
    mergedExpectedDocument,
    attachedLibraries,
  );
  const desktopInvoke = placementDesktopInvoke();
  if (desktopInvoke !== undefined) {
    const sceneDocumentPath = (window as PlacementViewerWindow)
      .ferrumPlacementViewerDesktop?.sceneDocumentPath;
    const args: Record<string, unknown> = { document, expectedDocument };
    if (libraries.length > 0) args.libraries = libraries;
    if (sceneDocumentPath !== undefined) {
      args.sceneDocumentPath = sceneDocumentPath;
    }
    const result = await desktopInvoke<PlacementDesktopSceneDocumentResponse>(
      DESKTOP_SAVE_SCENE_DOCUMENT_COMMAND,
      args,
    );
    if (!isPlacementDesktopSceneDocumentResponse(result)) {
      throw new Error(
        "Failed to save placement scene document: invalid desktop save response",
      );
    }
    publishPlacementDesktopState({
      lastSavePath: result.path,
      sceneDocumentPath: result.path,
    });
    // The host answers with the scene file; what Studio keeps is the merged document it sent.
    return { saved: true, document: libraries.length > 0 || result.document.sceneComposition?.prefabLibraries !== undefined ? mergedDocument : result.document };
  }

  if (placementSceneDocumentUrl() !== SCENE_DOCUMENT_URL) {
    throw new Error(
      "Sample preview is export-only. Export the scene or patch.",
    );
  }
  const response = await fetch(SCENE_DOCUMENT_SAVE_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(libraries.length > 0 ? { document, expectedDocument, libraries } : { document, expectedDocument }),
  });
  if (!response.ok) {
    throw new Error(
      `Failed to save placement scene document: ${response.status} ${await response.text()}`,
    );
  }
  const json = (await response.json()) as unknown;
  if (!isPlacementSaveResponse(json)) {
    throw new Error(
      "Failed to save placement scene document: invalid save response",
    );
  }
  return json.document.sceneComposition?.prefabLibraries !== undefined ? { saved: true, document: mergedDocument } : json;
}

function isPlacementSaveResponse(
  value: unknown,
): value is { saved: true; document: SceneAuthoringDocumentSpec } {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { saved?: unknown }).saved === true &&
    typeof (value as { document?: { format?: unknown } }).document?.format ===
      "string"
  );
}

function placementDesktopInvoke():
  | (<T>(command: string, args?: Record<string, unknown>) => Promise<T>)
  | undefined {
  const core = (window as PlacementViewerWindow).__TAURI__?.core;
  return typeof core?.invoke === "function"
    ? core.invoke.bind(core)
    : undefined;
}

function placementDesktopOpenDialog():
  | ((options: PlacementDesktopOpenDialogOptions) => Promise<unknown>)
  | undefined {
  const dialog = (window as PlacementViewerWindow).__TAURI__?.dialog;
  return typeof dialog?.open === "function"
    ? dialog.open.bind(dialog)
    : undefined;
}

function publishPlacementDesktopState(
  update: Partial<PlacementViewerDesktopState>,
): void {
  const target = window as PlacementViewerWindow;
  target.ferrumPlacementViewerDesktop = {
    enabled: placementDesktopInvoke() !== undefined,
    ...target.ferrumPlacementViewerDesktop,
    ...update,
  };
  window.dispatchEvent(new CustomEvent("ferrum-placement-desktop-statechange"));
}

function publishPlacementDesktopAssetFolder(
  result: PlacementDesktopAssetFolderResponse,
): void {
  // Native asset URLs are stable by id even when a different folder supplies new bytes.
  // Every explicit inspection must refresh uploads, including retries at the same path.
  placementDesktopAssetFolderRevision += 1;
  publishPlacementDesktopState({
    assetFolderPath: result.assetFolderPath,
    assetFolderExists: result.exists,
    assetFolderImageCount: result.imageCount,
    assetFolderTextureAtlasInputPath: result.textureAtlasInputPath,
    assetFolderImages: result.images,
    assetFolderModels: result.models,
    assetFolderDiagnostics: result.diagnostics,
    lastAssetFolderError: undefined,
    assetFolderRuntimeStatus: undefined,
    assetFolderRuntimeTextureCount: undefined,
    lastAssetFolderRuntimeError: undefined,
  });
}

async function resolvePlacementDesktopAssetFolderImageDimensions(
  result: PlacementDesktopAssetFolderResponse,
  signal?: AbortSignal,
): Promise<PlacementDesktopAssetFolderResponse> {
  const images: ScenePlacementAgentHandoffAssetFile[] = [];
  for (
    let index = 0;
    index < result.images.length;
    index += DESKTOP_ASSET_METADATA_BATCH_SIZE
  ) {
    images.push(
      ...(await Promise.all(
        result.images
          .slice(index, index + DESKTOP_ASSET_METADATA_BATCH_SIZE)
          .map((image) =>
            resolvePlacementDesktopAssetImageDimensions(image, signal),
          ),
      )),
    );
  }
  return { ...result, images };
}

async function resolvePlacementDesktopAssetImageDimensions(
  image: ScenePlacementAgentHandoffAssetFile,
  signal?: AbortSignal,
): Promise<ScenePlacementAgentHandoffAssetFile> {
  if (
    (image.width !== undefined && image.height !== undefined) ||
    image.runtimeUrl === undefined ||
    typeof createImageBitmap !== "function"
  ) {
    return image;
  }

  let bitmap: ImageBitmap | undefined;
  try {
    const response = await fetch(placementAssetRuntimeUrl(image)!, { signal });
    if (!response.ok) {
      return image;
    }
    bitmap = await createImageBitmap(await response.blob());
    if (bitmap.width <= 0 || bitmap.height <= 0) {
      return image;
    }
    return {
      ...image,
      width: image.width ?? bitmap.width,
      height: image.height ?? bitmap.height,
    };
  } catch {
    return image;
  } finally {
    bitmap?.close();
  }
}

function refreshPlacementAgentHandoff(): void {
  (window as PlacementViewerWindow).ferrumPlacementViewerRefreshHandoff?.();
}

function publishPlacementInteraction(
  interaction: PlacementInteractionState,
): void {
  (window as PlacementViewerWindow).ferrumPlacementViewerInteraction =
    placementInteractionSnapshot(interaction);
  window.dispatchEvent(new Event("ferrum-placement-toolchange"));
}

function resetPlacementAdd(interaction: PlacementInteractionState): void {
  interaction.pendingAdd = undefined;
  interaction.pendingAddPreview = undefined;
  placementAssetDrag = undefined;
}

function placementInteractionSnapshot(
  interaction: PlacementInteractionState,
): PlacementInteractionSnapshot {
  return {
    enabled: interaction.enabled,
    gridSize: interaction.gridSize,
    dragging: interaction.dragging,
    ...(interaction.pendingAdd === undefined
      ? {}
      : { pendingAdd: interaction.pendingAdd }),
    ...(interaction.pendingAddPreview === undefined
      ? {}
      : { pendingAddPreview: { ...interaction.pendingAddPreview } }),
  };
}

function placementMigrationPreview(
  document: SceneAuthoringDocumentSpec,
  patch: ScenePlacementPatch | undefined,
): ScenePlacementBindingMigrationPreview | undefined {
  return patch === undefined
    ? undefined
    : previewScenePlacementBindingMigration(document, patch, {
        path: "placementViewer.migration",
      });
}

function publishFrameStats(frame: FerrumRuntimeFrame): void {
  const target = window as PlacementViewerWindow;
  const spatial = frame.frame.renderCommandBuffer.spatial;
  let terrainVertices = spatial?.terrainVertexCount ?? 0;
  if (spatial?.version === 2) {
    terrainVertices = 0;
    for (let i = 1; i < spatial.terrainDrawRanges.length; i += 2)
      terrainVertices += spatial.terrainDrawRanges[i];
  }
  target.ferrumPlacementViewerRuntimeFrame = {
    ...(spatial
      ? {
          spatial: {
            terrainVertices,
            billboardVertices: spatial.billboardVertexCount,
            modelDraws: (spatial.models?.words.length ?? 0) / 20,
            debugVertices: spatial.debug?.vertexCount ?? 0,
          },
        }
      : {}),
    entityCount: frame.frame.entityCount,
    rustUpdateTimeMs: frame.frame.rustUpdateTimeMs,
    renderCommandCount: frame.rendererStats.renderCommandCount,
    drawCalls: frame.rendererStats.drawCalls,
  };
}

function publishPlacementRuntimeAssets(
  textures: Record<string, string>,
  engine: FerrumRuntime["engine"],
): void {
  const textureIds: Record<string, number> = {};
  for (const name of Object.keys(textures)) {
    textureIds[name] = engine.textureId(name);
  }
  (window as PlacementViewerWindow).ferrumPlacementViewerRuntimeAssets = {
    textures: { ...textures },
    textureIds,
  };
}

function createPlacementInteractionState(): PlacementInteractionState {
  return {
    enabled: false,
    gridSize: DEFAULT_SNAP_GRID_SIZE,
    dragging: false,
  };
}

function placementViewerSaveEnabled(): boolean {
  return (
    placementDesktopInvoke() !== undefined ||
    (placementSceneDocumentUrl() === SCENE_DOCUMENT_URL &&
      (import.meta.env.DEV ||
        import.meta.env.VITE_FERRUM_STUDIO_SAVE === "true"))
  );
}

function placementBoundsById(
  resolved: ResolvedSceneAuthoringDocument,
): Map<string, PlacementInstanceBounds> {
  const bounds = new Map<string, PlacementInstanceBounds>();
  for (const instance of resolved.bindingPlan?.instances ?? []) {
    if (instance.props.components === undefined) continue;
    const components = resolveDataSceneInstanceComponents(instance, {
      componentTemplates: resolved.componentTemplates,
      path: `placementViewer.instances.${instance.id}`,
    });
    if (components.mode !== "inline") {
      continue;
    }
    bounds.set(instance.id, dataSceneObjectVisualBounds(components));
  }
  return bounds;
}

function placementBoundsForInstance(
  instance: ScenePlacementViewerInstance,
  boundsById: ReadonlyMap<string, PlacementInstanceBounds>,
): PlacementInstanceBounds | undefined {
  if (instance.visual !== undefined) {
    return {
      width: instance.visual.bounds.width,
      height: instance.visual.bounds.height,
    };
  }
  return (
    boundsById.get(instance.sourceId) ?? boundsById.get(instance.instanceId)
  );
}

function placementVisualLabel(
  instance: Pick<ScenePlacementViewerInstance, "visual"> | undefined,
): string {
  const visual = instance?.visual;
  if (visual === undefined) {
    return "-";
  }
  if (visual.kind === "primitive") {
    return `${visual.shape} ${formatNumber(visual.bounds.width)}x${formatNumber(visual.bounds.height)}`;
  }
  const texture =
    visual.texture.kind === "asset"
      ? (visual.texture.name ?? String(visual.texture.value))
      : `#${visual.texture.id ?? visual.texture.value}`;
  return `${texture} ${formatNumber(visual.bounds.width)}x${formatNumber(visual.bounds.height)}`;
}

function placementColliderLabel(
  instance: Pick<ScenePlacementViewerInstance, "collider"> | undefined,
): string {
  const collider = instance?.collider;
  if (collider === undefined) {
    return "-";
  }
  switch (collider.type) {
    case "none":
      return "none";
    case "aabb":
      return `aabb ${formatNumber(collider.halfWidth * 2)}x${formatNumber(collider.halfHeight * 2)}`;
    case "circle":
      return `circle r${formatNumber(collider.radius)}`;
    case "capsule":
      return `capsule r${formatNumber(collider.radius)}`;
    case "orientedBox":
      return `orientedBox ${formatNumber(collider.halfWidth * 2)}x${formatNumber(collider.halfHeight * 2)}`;
    case "convexPolygon":
      return `convexPolygon ${collider.vertices.length}`;
  }
}

function firstActorInstance(
  resolved: ResolvedSceneAuthoringDocument,
): string | undefined {
  for (const binding of resolved.bindingPlan?.bindings ?? []) {
    return binding.instance.id;
  }
  return undefined;
}

function viewportForCanvas(
  canvas: HTMLCanvasElement,
  engine?: FerrumRuntime["engine"],
) {
  const rect = canvas.getBoundingClientRect();
  const cssWidth = Math.max(
    1,
    rect.width || canvas.clientWidth || canvas.width,
  );
  const cssHeight = Math.max(
    1,
    rect.height || canvas.clientHeight || canvas.height,
  );
  const viewport = {
    cssWidth,
    cssHeight,
    dpr: window.devicePixelRatio || 1,
    backbufferWidth: Math.max(1, canvas.width),
    backbufferHeight: Math.max(1, canvas.height),
  };
  if (engine === undefined) {
    return viewport;
  }
  return {
    ...viewport,
    cameraX: engine.cameraX(),
    cameraY: engine.cameraY(),
  };
}

function pointerScreenPoint(
  canvas: HTMLCanvasElement,
  event: PointerEvent | MouseEvent,
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

async function loadSceneAuthoringDocument(
  url: string,
  sceneDocumentPath?: string,
  projectPath?: string,
): Promise<SceneAuthoringDocumentSpec> {
  const desktopInvoke = placementDesktopInvoke();
  if (desktopInvoke !== undefined) {
    if (projectPath !== undefined) {
      const result =
        await desktopInvoke<PlacementDesktopProjectDocumentResponse>(
          DESKTOP_LOAD_PROJECT_FOLDER_COMMAND,
          { projectPath },
        );
      if (!isPlacementDesktopProjectDocumentResponse(result)) {
        throw new Error(
          "Failed to load placement project folder: invalid desktop project response",
        );
      }
      const assetFolder =
        await resolvePlacementDesktopAssetFolderImageDimensions(
          result.assetFolder,
        );
      publishPlacementDesktopState({
        requestedProjectPath: projectPath,
        projectPath: result.projectPath,
        sceneDocumentPath: result.sceneDocumentPath,
        handoffPath: result.handoffPath,
        assetFolderPath: assetFolder.assetFolderPath,
        assetFolderExists: assetFolder.exists,
        assetFolderImageCount: assetFolder.imageCount,
        assetFolderTextureAtlasInputPath: assetFolder.textureAtlasInputPath,
        assetFolderImages: assetFolder.images,
        assetFolderModels: assetFolder.models,
        assetFolderDiagnostics: assetFolder.diagnostics,
        lastAssetFolderError: undefined,
        assetFolderRuntimeStatus: undefined,
        assetFolderRuntimeTextureCount: undefined,
        lastAssetFolderRuntimeError: undefined,
      });
      return sceneWithPrefabLibraries(result);
    }
    const result = await desktopInvoke<PlacementDesktopSceneDocumentResponse>(
      DESKTOP_LOAD_SCENE_DOCUMENT_COMMAND,
      sceneDocumentPath === undefined ? undefined : { sceneDocumentPath },
    );
    if (!isPlacementDesktopSceneDocumentResponse(result)) {
      throw new Error(
        "Failed to load placement scene document: invalid desktop load response",
      );
    }
    publishPlacementDesktopState({
      requestedSceneDocumentPath: sceneDocumentPath,
      projectPath: undefined,
      sceneDocumentPath: result.path,
      assetFolderPath: undefined,
      assetFolderExists: undefined,
      assetFolderImageCount: undefined,
      assetFolderTextureAtlasInputPath: undefined,
      assetFolderImages: undefined,
      assetFolderModels: undefined,
      assetFolderDiagnostics: undefined,
      lastAssetFolderError: undefined,
      assetFolderRuntimeStatus: undefined,
      assetFolderRuntimeTextureCount: undefined,
      lastAssetFolderRuntimeError: undefined,
    });
    return sceneWithPrefabLibraries(result);
  }

  // The SDK loader also reads the prefab library files the scene lists, next to the scene.
  return loadSceneAuthoringDocumentWithLibraries<SceneAuthoringDocumentSpec>(url, {
    init: {},
    fetch: async (input, init) => {
      const response = await fetch(input, init);
      if (!response.ok) {
        throw new Error(
          `Failed to load ${input}: ${response.status} ${response.statusText}`.trim(),
        );
      }
      return response;
    },
  });
}

/**
 * The scene as Studio works on it: the prefabs of the library files it lists are part of it, each
 * marked with its file. A scene that lists none is the file as read.
 */
function sceneWithPrefabLibraries(response: {
  document: SceneAuthoringDocumentSpec;
  prefabLibraries?: Readonly<Record<string, unknown>>;
}): SceneAuthoringDocumentSpec {
  return mergeListedPrefabLibraries(response.document, response.prefabLibraries ?? {}) as SceneAuthoringDocumentSpec;
}

function mergeListedPrefabLibraries(document: unknown, libraries: Readonly<Record<string, unknown>>): unknown {
  return (document as { sceneComposition?: { prefabLibraries?: unknown } } | null)?.sceneComposition?.prefabLibraries === undefined
    ? document
    : mergeScenePrefabLibraries(document as SceneAuthoringDocumentSpec, libraries);
}

interface PlacementPrefabLibrarySave {
  path: string;
  document: ScenePrefabLibrarySpec;
  /** The file as Studio read it; null when the save creates it. */
  expectedDocument: ScenePrefabLibrarySpec | null;
}

/**
 * Studio edits one merged document; on disk the prefabs of a library live in its own file. A save
 * therefore sends the scene file and only the library files whose prefabs changed, each with the
 * content Studio read, so a file changed outside refuses the whole save. `attached` holds library
 * files being linked by this save: they are on disk already and are not part of `expected` yet.
 */
function splitPlacementSceneSave(
  document: SceneAuthoringDocumentSpec,
  expected: SceneAuthoringDocumentSpec,
  attached: Readonly<Record<string, ScenePrefabLibrarySpec>> = {},
): {
  document: SceneAuthoringDocumentSpec;
  expectedDocument: SceneAuthoringDocumentSpec;
  libraries: PlacementPrefabLibrarySave[];
} {
  const lists = (value: SceneAuthoringDocumentSpec) => value.sceneComposition?.prefabLibraries !== undefined;
  if (!lists(document) && !lists(expected)) return { document, expectedDocument: expected, libraries: [] };
  const next = splitScenePrefabLibraries(document);
  const previous = splitScenePrefabLibraries(expected);
  const libraries: PlacementPrefabLibrarySave[] = [];
  for (const [path, library] of Object.entries(next.libraries)) {
    const known = previous.libraries[path] ?? attached[path] ?? null;
    if (known !== null && placementJsonSignature(known) === placementJsonSignature(library)) continue;
    libraries.push({ path, document: library, expectedDocument: known });
  }
  return { document: next.document, expectedDocument: previous.document, libraries };
}

/** Key order is not content: two writers may put the same JSON in different orders. */
function placementJsonSignature(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) =>
    item !== null && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item).sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)))
      : item);
}

function isPlacementDesktopProjectDocumentResponse(
  value: unknown,
): value is PlacementDesktopProjectDocumentResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { projectPath?: unknown }).projectPath === "string" &&
    typeof (value as { sceneDocumentPath?: unknown }).sceneDocumentPath ===
      "string" &&
    typeof (value as { handoffPath?: unknown }).handoffPath === "string" &&
    isPlacementDesktopAssetFolderResponse(
      (value as { assetFolder?: unknown }).assetFolder,
    ) &&
    typeof (value as { document?: { format?: unknown } }).document?.format ===
      "string"
  );
}

function isPlacementDesktopAssetFolderResponse(
  value: unknown,
): value is PlacementDesktopAssetFolderResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { assetFolderPath?: unknown }).assetFolderPath ===
      "string" &&
    typeof (value as { exists?: unknown }).exists === "boolean" &&
    typeof (value as { imageCount?: unknown }).imageCount === "number" &&
    ((value as { textureAtlasInputPath?: unknown }).textureAtlasInputPath ===
      undefined ||
      typeof (value as { textureAtlasInputPath?: unknown })
        .textureAtlasInputPath === "string") &&
    Array.isArray((value as { images?: unknown }).images) &&
    Array.isArray((value as { diagnostics?: unknown }).diagnostics)
  );
}

function isPlacementDesktopSceneDocumentResponse(
  value: unknown,
): value is PlacementDesktopSceneDocumentResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { path?: unknown }).path === "string" &&
    typeof (value as { document?: { format?: unknown } }).document?.format ===
      "string"
  );
}

function isPlacementDesktopHandoffResponse(
  value: unknown,
): value is PlacementDesktopHandoffResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { path?: unknown }).path === "string" &&
    typeof (value as { handoff?: { format?: unknown } }).handoff?.format ===
      "string"
  );
}

function appendNumberControl(
  parent: HTMLElement,
  label: string,
  field: string,
  step: string,
  min?: string,
): HTMLInputElement {
  return bindUiControl(
    appendStudioKitNumberControl(parent, {
      label,
      className: "placement-control",
      step,
      min,
      dataset:
        field === "snapGrid"
          ? { placementSnapGrid: "true" }
          : { placementTransformField: field },
    }),
    label,
    false,
  );
}

function appendTextControl(
  parent: HTMLElement,
  label: string,
  field: string,
): HTMLInputElement {
  return bindUiControl(
    appendStudioKitTextControl(parent, {
      label,
      className: "placement-control",
      dataset: textControlDataset(field),
    }),
    label,
    false,
  );
}

function appendSelectControl(
  parent: HTMLElement,
  label: string,
  field: string,
  options: readonly string[],
): HTMLSelectElement {
  return bindUiControl(
    appendStudioKitSelectControl(parent, {
      label,
      className: "placement-control",
      options,
      dataset: selectControlDataset(field),
    }),
    label,
    false,
  );
}

function textControlDataset(field: string): Record<string, string> {
  if (field === "rename") {
    return { placementRenameId: "true" };
  }
  if (field === "addId") {
    return { placementAddId: "true" };
  }
  if (field === "definitionId") {
    return { placementDefinitionId: "true" };
  }
  return {};
}

function selectControlDataset(field: string): Record<string, string> {
  if (field === "addSprite") {
    return { placementAddSprite: "true" };
  }
  if (field === "addSpriteFrame") {
    return { placementAddSpriteFrame: "true" };
  }
  if (field === "addPrefab") {
    return { placementAddPrefab: "true" };
  }
  if (field === "behaviorRecipe") {
    return { placementBehaviorRecipe: "true" };
  }
  return {};
}

function appendComponentNumberControl(
  parent: HTMLElement,
  label: string,
  field: string,
  step: string,
  min?: string,
): HTMLInputElement {
  return bindUiControl(
    appendStudioKitNumberControl(parent, {
      label,
      className: "placement-control",
      step,
      min,
      dataset: { placementComponentField: field },
    }),
    label,
    false,
  );
}

function appendComponentColorControl(
  parent: HTMLElement,
  label: string,
  field: string,
): HTMLInputElement {
  const wrapper = document.createElement("label");
  const labelText = document.createElement("span");
  const input = document.createElement("input");
  wrapper.className = "placement-control";
  setUiText(labelText, label);
  input.type = "color";
  input.dataset.placementComponentField = field;
  wrapper.append(labelText, input);
  parent.append(wrapper);
  return input;
}

function appendComponentSelectControl<T extends string>(
  parent: HTMLElement,
  label: string,
  field: string,
  options: readonly T[],
): HTMLSelectElement {
  return bindUiControl(
    appendStudioKitSelectControl(parent, {
      label,
      className: "placement-control",
      options,
      dataset: { placementComponentField: field },
    }),
    label,
    true,
  );
}

function appendComponentTextareaControl(
  parent: HTMLElement,
  label: string,
  field: string,
): HTMLTextAreaElement {
  return bindUiControl(
    appendStudioKitTextareaControl(parent, {
      label,
      className: "placement-control placement-control-textarea",
      rows: 3,
      dataset: { placementComponentField: field },
    }),
    label,
    false,
  );
}

function appendComponentCheckboxControl(
  parent: HTMLElement,
  label: string,
  field: string,
): HTMLInputElement {
  return bindUiControl(
    appendStudioKitCheckboxControl(parent, {
      label,
      className: "placement-control placement-control-checkbox",
      dataset: { placementComponentField: field },
    }),
    label,
    false,
  );
}

function appendCheckboxControl(
  parent: HTMLElement,
  label: string,
  field: string,
): HTMLInputElement {
  return bindUiControl(
    appendStudioKitCheckboxControl(parent, {
      label,
      className: "placement-control placement-control-checkbox",
      dataset: field === "snap" ? { placementSnapToggle: "true" } : {},
    }),
    label,
    false,
  );
}

function normalizedPlacementColor(value: string): string {
  if (/^#[0-9a-fA-F]{3,4}$/.test(value)) {
    return (
      "#" +
      [...value.slice(1, 4)]
        .map((channel) => channel + channel)
        .join("")
        .toLowerCase()
    );
  }
  return /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(value)
    ? value.slice(0, 7).toLowerCase()
    : DEFAULT_PRIMITIVE_COLOR;
}

function placementGameStateLabel(code: number): string {
  if (code === 0) return "Ready";
  if (code === 1) return "Preview";
  if (code === 2) return "Stopped";
  if (code === 3) return "Paused";
  if (code === 4) return "Complete";
  return `State ${code}`;
}

void bootstrap();

function appendRow(
  parent: HTMLElement,
  label: string,
  value = "-",
): HTMLElement {
  const result = appendRawRow(parent, label, value);
  if (result.previousElementSibling)
    setUiText(result.previousElementSibling, label);
  return result;
}
