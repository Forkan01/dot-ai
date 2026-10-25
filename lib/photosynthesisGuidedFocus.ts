import type {
  PhotosynthesisConcept, PhotosynthesisGlyph,
  PhotosynthesisStage, PhotosynthesisVisualStory,
} from "@/lib/photosynthesisDotVisuals";
import {
  choosePhotosynthesisObject, choosePhotosynthesisStage,
  inspectPhotosynthesisObject,
} from "@/lib/photosynthesisObjectInspection";

/**
 * E4-B3C-AF: focused, read-only camera/inspection model for the accepted
 * seven-object photosynthesis DOT scene. Pure functions; no browser, clock,
 * provider, storage, scene edit, or network behavior.
 */
export interface AfFocusState {
  readonly stage: PhotosynthesisStage;
  readonly selectedId: PhotosynthesisConcept | null;
  readonly trail: readonly PhotosynthesisConcept[];
  readonly deepView: boolean;
}

export type AfFocusAction =
  | { readonly type: "select"; readonly id: PhotosynthesisConcept }
  | { readonly type: "follow"; readonly id: PhotosynthesisConcept }
  | { readonly type: "stage"; readonly stage: PhotosynthesisStage }
  | { readonly type: "back" }
  | { readonly type: "reset" }
  | { readonly type: "toggle-deep" };

export interface AfCamera {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
  readonly durationMs: 600;
}

export interface AfDotBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly width: number;
  readonly height: number;
}

interface FocusKnowledge {
  readonly deeperTitle: string;
  readonly observations: readonly [string, string];
  readonly keyFact: string;
}

export const AF_KNOWLEDGE: Readonly<Record<PhotosynthesisConcept, FocusKnowledge>> = {
  sunlight: {
    deeperTitle: "How leaves capture energy",
    observations: [
      "Chlorophyll pigments absorb some wavelengths of incoming sunlight.",
      "Captured light energy helps drive reactions that store energy in chemical compounds.",
    ],
    keyFact: "Light is an energy input; it is not part of the plant's raw material mass.",
  },
  leaf: {
    deeperTitle: "Inside a leaf",
    observations: [
      "Chloroplasts in many leaf cells contain the machinery for photosynthesis.",
      "Small pores called stomata help carbon dioxide diffuse into the leaf.",
    ],
    keyFact: "The leaf is a useful teaching focus, but not a literal cross-section in this diagram.",
  },
  roots: {
    deeperTitle: "From soil to stem",
    observations: [
      "Roots absorb water, which can travel upward through xylem tissue.",
      "Water reaches photosynthetic tissues in leaves through the plant's vascular system.",
    ],
    keyFact: "The water-to-roots connection is drawn; transport to the leaf is described but not a new visual edge.",
  },
  "carbon-dioxide": {
    deeperTitle: "Where sugar's carbon begins",
    observations: [
      "CO₂ from air enters leaves and provides carbon for producing organic molecules.",
      "The carbon-fixation steps make carbon available for subsequent sugar synthesis.",
    ],
    keyFact: "The CO₂ drawing is symbolic, not a scale model of molecules in air.",
  },
  water: {
    deeperTitle: "Why water matters",
    observations: [
      "Water is absorbed through roots and moves toward leaves through xylem.",
      "In the light-dependent reactions, water supplies electrons and oxygen is released.",
    ],
    keyFact: "The oxygen released by photosynthesis originates from water.",
  },
  sugar: {
    deeperTitle: "How chemical energy is stored",
    observations: [
      "Photosynthetic products provide chemical energy and carbon building blocks.",
      "Plants can transport sucrose, produce starch, and use sugars during respiration.",
    ],
    keyFact: "The hexagon is a visual shorthand; it is not a complete glucose molecule drawing.",
  },
  oxygen: {
    deeperTitle: "Where the oxygen goes",
    observations: [
      "Oxygen gas is produced during the splitting of water in photosynthesis.",
      "Some oxygen can diffuse out of leaves into the atmosphere.",
    ],
    keyFact: "This O₂ symbol represents a product, not a simulation of gas movement.",
  },
};

export function afStartingFocus(): AfFocusState {
  return { stage: 0, selectedId: null, trail: [], deepView: false };
}

export function afDotBounds(glyph: PhotosynthesisGlyph): AfDotBounds {
  if (!glyph || !Array.isArray(glyph.dots) ||
      glyph.dots.length < 24 || glyph.dots.length > 1000) {
    throw new RangeError("AF invalid DOT glyph");
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const dot of glyph.dots) {
    if (!Number.isFinite(dot.x) || !Number.isFinite(dot.y)) {
      throw new RangeError("AF nonfinite DOT coordinate");
    }
    minX = Math.min(minX, dot.x);
    maxX = Math.max(maxX, dot.x);
    minY = Math.min(minY, dot.y);
    maxY = Math.max(maxY, dot.y);
  }
  const width = maxX - minX, height = maxY - minY;
  if (width <= 0 || height <= 0 || width > 960 || height > 560) {
    throw new RangeError("AF degenerate or oversized DOT glyph");
  }
  return {
    minX, maxX, minY, maxY, width, height,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function afCameraForSelection(
  story: PhotosynthesisVisualStory,
  selection: AfFocusState
): AfCamera {
  if (selection.selectedId === null) {
    choosePhotosynthesisStage(story, selection.stage);
    return { x: 0, y: 0, zoom: 1, durationMs: 600 };
  }
  const id = selection.selectedId;
  choosePhotosynthesisObject(story, id);
  const target = story.glyphs.find(g => g.id === id);
  if (!target) throw new RangeError("AF unknown visual object");
  const bounds = afDotBounds(target);
  // Zoom is capped to retain the surrounding scene for orientation.
  const zoom = id === "leaf" ? 1.82 : 2.12;
  const x = story.width / 2 - bounds.centerX * zoom;
  const y = story.height / 2 - bounds.centerY * zoom;
  return { x, y, zoom, durationMs: 600 };
}

/** Keeps selectable hit areas aligned with DOT coordinates during camera zoom. */
export function afObjectHitBox(glyph: PhotosynthesisGlyph): {
  readonly x: number; readonly y: number;
  readonly width: number; readonly height: number;
} {
  const b = afDotBounds(glyph);
  const padding = 16;
  return {
    x: b.minX - padding,
    y: b.minY - padding,
    width: b.width + padding * 2,
    height: b.height + padding * 2,
  };
}

export function afChangeFocus(
  story: PhotosynthesisVisualStory,
  current: AfFocusState,
  action: AfFocusAction
): AfFocusState {
  if (!current || !action) throw new RangeError("AF missing focus state/action");
  if (action.type === "reset") {
    choosePhotosynthesisStage(story, 0);
    return afStartingFocus();
  }
  if (action.type === "stage") {
    const next = choosePhotosynthesisStage(story, action.stage);
    return { stage: next.stage, selectedId: null, trail: [], deepView: false };
  }
  if (action.type === "select") {
    const next = choosePhotosynthesisObject(story, action.id);
    return {
      stage: next.stage, selectedId: next.selectedId,
      trail: [action.id], deepView: false,
    };
  }
  if (action.type === "follow") {
    if (current.selectedId === null) {
      throw new RangeError("AF must select an object before following an edge");
    }
    const details = inspectPhotosynthesisObject(story, current.selectedId);
    if (!details?.connections.some(link => link.otherId === action.id)) {
      throw new RangeError("AF attempted navigation to an unconnected object");
    }
    const next = choosePhotosynthesisObject(story, action.id);
    const trail = [...current.trail, action.id].slice(-12);
    return {
      stage: next.stage, selectedId: next.selectedId,
      trail, deepView: false,
    };
  }
  if (action.type === "back") {
    if (current.selectedId === null) return afStartingFocus();
    if (current.trail.length <= 1) {
      return { stage: current.stage, selectedId: null, trail: [], deepView: false };
    }
    const trail = current.trail.slice(0, -1);
    const previous = trail[trail.length - 1];
    const next = choosePhotosynthesisObject(story, previous);
    return {
      stage: next.stage, selectedId: next.selectedId,
      trail, deepView: false,
    };
  }
  if (action.type === "toggle-deep") {
    if (!current.selectedId) return { ...current, deepView: false };
    choosePhotosynthesisObject(story, current.selectedId);
    return { ...current, deepView: !current.deepView };
  }
  throw new RangeError("AF unsupported focus command");
}

export function afSelectedKnowledge(
  story: PhotosynthesisVisualStory,
  id: PhotosynthesisConcept | null
): FocusKnowledge | null {
  if (id === null) return null;
  choosePhotosynthesisObject(story, id);
  return AF_KNOWLEDGE[id];
}
