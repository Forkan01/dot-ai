import {
  compileAhSemanticRecipe,
  validateAhSemanticRecipe,
  type AhCompiledPart,
  type AhCompiledRecipe,
  type AhSemanticRecipeV1,
} from "@/lib/semanticDotRecipes";
import type { DotFidelityMode } from "@/lib/dotVisualFidelity";

/**
 * E4-B3C-AI: camera-aware visual fidelity, independent of the actual
 * Explore editor, providers, persistence, and accepted AF/AG/AH source.
 *
 * Overview -> original sparse DOTs
 * Focus    -> connected DOT contours
 * Deep     -> detailed DOT illustration
 *
 * Identity is stable across all tiers; each transition changes only the
 * visual presentation, never the semantic recipe or the user's project.
 */
export type AiFocusPhase = "overview" | "focus" | "deep";

export interface AiFocusState {
  readonly phase: AiFocusPhase;
  readonly selectedPartId: string | null;
}

export type AiFocusAction =
  | { readonly type: "select"; readonly partId: string }
  | { readonly type: "deepen" }
  | { readonly type: "focus" }
  | { readonly type: "overview" };

export interface AiCameraTransform {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
  readonly durationMs: 650;
}

export interface AiGeometryBounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly width: number;
  readonly height: number;
}

export interface AiFidelityBundle {
  readonly recipe: AhSemanticRecipeV1;
  readonly views: Readonly<Record<DotFidelityMode, AhCompiledRecipe>>;
  readonly sourceRevision: 1;
  readonly readOnly: true;
  readonly providerRequests: 0;
  readonly sceneMutations: 0;
}

export const AI_FIDELITY_PHASES: Readonly<Record<AiFocusPhase, {
  readonly mode: DotFidelityMode;
  readonly title: string;
  readonly educationalIntent: string;
}>> = {
  overview: {
    mode: "skeleton",
    title: "Overview · Dot Skeleton",
    educationalIntent: "See the whole concept and how its basic points form a recognizable outline.",
  },
  focus: {
    mode: "dot-stroke",
    title: "Focus · Dot Stroke",
    educationalIntent: "Center an object part, clarify its contours, and preserve surrounding context.",
  },
  deep: {
    mode: "dot-illustration",
    title: "Deep Inspect · Dot Illustration",
    educationalIntent: "Reveal denser dots and authored internal structure without inventing hidden anatomy.",
  },
};

const MODES: readonly DotFidelityMode[] = [
  "skeleton", "dot-stroke", "dot-illustration",
];

export function prepareAiFidelityBundle(input: unknown): AiFidelityBundle {
  const recipe = validateAhSemanticRecipe(input);
  const compiled = MODES.map(mode => compileAhSemanticRecipe(recipe, mode));
  const expected = recipe.parts.map(p => p.id);
  for (const view of compiled) {
    if (view.providerRequests !== 0 || view.sceneMutations !== 0 ||
        !view.readOnly || view.recipeId !== recipe.id ||
        view.parts.map(part => part.id).join("|") !== expected.join("|")) {
      throw new RangeError("AI semantic identity drift between fidelity tiers");
    }
  }
  return {
    recipe,
    views: {
      skeleton: compiled[0],
      "dot-stroke": compiled[1],
      "dot-illustration": compiled[2],
    },
    sourceRevision: 1,
    readOnly: true,
    providerRequests: 0,
    sceneMutations: 0,
  };
}

export function aiInitialFocus(): AiFocusState {
  return { phase: "overview", selectedPartId: null };
}

function assertPart(bundle: AiFidelityBundle, partId: string): void {
  if (!bundle || !Array.isArray(bundle.recipe?.parts) ||
      typeof partId !== "string" ||
      !bundle.recipe.parts.some(p => p.id === partId)) {
    throw new RangeError("AI unknown semantic object part");
  }
}

export function aiChangeFocus(
  bundle: AiFidelityBundle,
  state: AiFocusState,
  action: AiFocusAction
): AiFocusState {
  if (!bundle || !state || !action) {
    throw new RangeError("AI missing selection input");
  }
  if (action.type === "overview") {
    return aiInitialFocus();
  }
  if (action.type === "select") {
    assertPart(bundle, action.partId);
    return { phase: "focus", selectedPartId: action.partId };
  }
  if (action.type === "deepen") {
    if (state.selectedPartId === null) {
      throw new RangeError("AI deep view needs an object selection");
    }
    assertPart(bundle, state.selectedPartId);
    return { phase: "deep", selectedPartId: state.selectedPartId };
  }
  if (action.type === "focus") {
    if (state.selectedPartId === null) {
      throw new RangeError("AI cannot focus without selected part");
    }
    assertPart(bundle, state.selectedPartId);
    return { phase: "focus", selectedPartId: state.selectedPartId };
  }
  throw new RangeError("AI unsupported camera command");
}

export function aiModeForFocus(
  state: AiFocusState
): DotFidelityMode {
  if (state.phase === "overview" && state.selectedPartId === null) {
    return AI_FIDELITY_PHASES.overview.mode;
  }
  if (state.phase !== "overview" && state.selectedPartId !== null) {
    return AI_FIDELITY_PHASES[state.phase].mode;
  }
  throw new RangeError("AI inconsistent camera and fidelity state");
}

export function aiPartBounds(part: AhCompiledPart): AiGeometryBounds {
  const points = part?.dots;
  if (!Array.isArray(points) || points.length < 2 ||
      points.length > 3600) {
    throw new RangeError("AI invalid compiled part point set");
  }
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  for (const point of points) {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new RangeError("AI nonfinite object geometry");
    }
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minY = Math.min(minY, point.y);
    maxY = Math.max(maxY, point.y);
  }
  const width = maxX - minX;
  const height = maxY - minY;
  if (width < 1 || height < 1) {
    throw new RangeError("AI degenerate semantic part bounds");
  }
  return {
    minX, minY, maxX, maxY, width, height,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function aiPartHitBox(part: AhCompiledPart): {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
} {
  const bounds = aiPartBounds(part);
  const padding = 12;
  return {
    x: bounds.minX - padding,
    y: bounds.minY - padding,
    width: bounds.width + 2 * padding,
    height: bounds.height + 2 * padding,
  };
}

export function aiCameraForFocus(
  bundle: AiFidelityBundle,
  state: AiFocusState
): AiCameraTransform {
  const mode = aiModeForFocus(state);
  if (mode === "skeleton") {
    return { x: 0, y: 0, zoom: 1, durationMs: 650 };
  }
  const part = bundle.views["dot-illustration"].parts.find(
    p => p.id === state.selectedPartId
  );
  if (!part) throw new RangeError("AI target is missing");
  // Use highest-detail bounds for the same camera center across tiers.
  const b = aiPartBounds(part);
  const { width, height } = bundle.recipe.viewport;
  const focusZoom = Math.max(1, Math.min(
    2.05, width * 0.82 / b.width, height * 0.82 / b.height
  ));
  // Deep Inspection must never zoom OUT from Object Focus, including for
  // wide parts such as an entire neural-network connections layer.
  const deepTarget = Math.min(
    3.15, width * 0.70 / b.width, height * 0.70 / b.height
  );
  const zoom = state.phase === "deep"
    ? Math.min(3.15, Math.max(focusZoom * 1.2, deepTarget))
    : focusZoom;
  return {
    x: width / 2 - b.centerX * zoom,
    y: height / 2 - b.centerY * zoom,
    zoom,
    durationMs: 650,
  };
}

/**
 * Gives object labels a semantic fallback regardless of fidelity mode.
 * Changing style never erases inspection metadata.
 */
export function aiSelectedPart(
  bundle: AiFidelityBundle,
  state: AiFocusState
): AhSemanticRecipeV1["parts"][number] | null {
  aiModeForFocus(state);
  if (!state.selectedPartId) return null;
  assertPart(bundle, state.selectedPartId);
  return bundle.recipe.parts.find(p => p.id === state.selectedPartId) ?? null;
}
