import {
  deserializeDotInfographicDocument,
  serializeDotInfographicDocument,
  type DotInfographicDocumentV1,
  type DotInfographicLayerV1,
} from "@/lib/infographicScene";
import { createInfographicDemoProject } from "@/lib/infographicLiveDemo";
import { serializeSceneProject } from "@/lib/sceneProjectSerialization";

/**
 * T24-G — complete, offline save/load for the opt-in Sun/Earth teaching demo.
 * The base T17 scene is NOT replaceable in this fixed demonstration; imports
 * must match every serialized source object, particle, counter and keyframe.
 * Arbitrary DOT scene import belongs to the general workspace milestone.
 */
const MAX_DOCUMENT_LENGTH = 2_000_000;
const MAX_SOURCE_VIEWPORT = 16_384;

function originalProjectJson(width: number, height: number): string {
  const { editor, timeline } = createInfographicDemoProject(width, height);
  return serializeSceneProject(editor, timeline, width, height);
}

/** Export the exact complete T17 source project plus the latest semantic layer. */
export function exportInfographicDemoJson(
  layer: DotInfographicLayerV1,
  width: number,
  height: number
): string {
  return serializeDotInfographicDocument(
    originalProjectJson(width, height), layer, width, height
  );
}

/**
 * Validate the complete imported envelope before yielding edited semantics.
 * The saved source viewport can differ from the current browser window.
 * Comparing raw canonical base projects protects all particles/keyframes
 * against silent replacement with another valid, but unrelated, project.
 */
export function importInfographicDemoJson(
  json: string,
  width: number,
  height: number
): DotInfographicLayerV1 {
  if (typeof json !== "string" || json.length === 0 ||
      json.length > MAX_DOCUMENT_LENGTH) {
    throw new RangeError("Invalid infographic JSON document size");
  }

  // The existing T24 strict loader validates all nested v1 scene/timeline,
  // references and node/link limits, and scales the DOT source on import.
  const restored = deserializeDotInfographicDocument(json, width, height);
  const parsed = JSON.parse(json) as DotInfographicDocumentV1;
  const source = parsed.baseProject;
  if (source.format !== "dot-project" || source.version !== 1) {
    throw new RangeError("Incompatible infographic demo source project format");
  }

  const originalViewport = source.scene.viewport;
  const sourceWidth = originalViewport.width;
  const sourceHeight = originalViewport.height;
  if (!Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) ||
      sourceWidth <= 0 || sourceHeight <= 0 ||
      sourceWidth > MAX_SOURCE_VIEWPORT ||
      sourceHeight > MAX_SOURCE_VIEWPORT) {
    throw new RangeError("Incompatible infographic demo source viewport");
  }

  const expected = JSON.parse(
    originalProjectJson(sourceWidth, sourceHeight)
  ) as DotInfographicDocumentV1["baseProject"];
  if (JSON.stringify(source) !== JSON.stringify(expected)) {
    throw new RangeError("Incompatible infographic demo source project or timeline");
  }

  return restored.layer;
}
