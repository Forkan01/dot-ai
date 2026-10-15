import {
  buildInfographicPresentation,
  type InfographicPresentation,
} from "@/lib/infographicPresentation";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
} from "@/lib/infographicScene";
import {
  createMultiObjectScene,
  type MultiObjectScene,
} from "@/lib/multiObjectScenes";

/**
 * T24-R — deterministic guided teaching on top of an existing infographic.
 * This module only filters semantic objects and projects them onto a supplied
 * DOT scene sample. It never plays or mutates a T17/T18 particle timeline.
 * See docs/t24-r-guided-explanations-spec.md.
 */
export interface InfographicGuideStepV1 {
  readonly id: string;
  readonly title: string;
  readonly narration: string;
  readonly durationMs: number;
  readonly visibleNodeIds: readonly string[];
  readonly visibleLinkIds: readonly string[];
  readonly focusNodeIds: readonly string[];
}

export interface InfographicGuideV1 {
  readonly format: "dot-infographic-guide";
  readonly version: 1;
  readonly steps: readonly InfographicGuideStepV1[];
}

export interface InfographicGuideFrame {
  readonly stepIndex: number;
  readonly stepCount: number;
  readonly step: InfographicGuideStepV1;
  readonly visibleLayer: DotInfographicLayerV1;
  readonly presentation: InfographicPresentation;
  readonly focusNodeIds: readonly string[];
}

export type InfographicGuideNavigation = "first" | "previous" | "next" | "last";

const MAX_STEPS = 12;
const MAX_TOTAL_DURATION_MS = 300_000;
const MAX_STEP_DURATION_MS = 60_000;
const MIN_STEP_DURATION_MS = 100;
const MAX_TITLE_LENGTH = 120;
const MAX_NARRATION_LENGTH = 500;
const MAX_NODES = 128;
const MAX_LINKS = 256;
const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;
const EXTERNAL_URL = /(?:https?:\/\/|javascript:|data:)/i;

type GuideContext = {
  readonly nodeIds: ReadonlySet<string>;
  readonly links: ReadonlyMap<string, { readonly from: string; readonly to: string }>;
};

function object(value: unknown, name: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new RangeError(name + " must be a plain object");
  }
  return value as Record<string, unknown>;
}

function exactFields(
  value: Record<string, unknown>,
  fields: readonly string[],
  name: string
): void {
  const keys = Object.keys(value);
  if (keys.length !== fields.length ||
      fields.some((field) => !Object.prototype.hasOwnProperty.call(value, field))) {
    throw new RangeError("Invalid " + name + ": missing or unknown fields");
  }
}

function safeId(input: unknown, name: string): string {
  if (typeof input !== "string" || !SAFE_ID.test(input)) {
    throw new RangeError("Invalid " + name + " ID");
  }
  return input;
}

function plainText(input: unknown, name: string, maxLength: number): string {
  if (typeof input !== "string" || !input.trim() ||
      input.length > maxLength || CONTROL_CHARS.test(input) ||
      EXTERNAL_URL.test(input)) {
    throw new RangeError("Invalid " + name + " text or length");
  }
  return input.trim();
}

function uniqueIds(
  input: unknown,
  name: string,
  maximum: number,
  nonempty: boolean
): string[] {
  if (!Array.isArray(input) ||
      input.length > maximum || (nonempty && input.length === 0)) {
    throw new RangeError("Invalid " + name + " list");
  }
  const ids = new Set<string>();
  const result: string[] = [];
  for (const rawId of input as unknown[]) {
    const id = safeId(rawId, name);
    if (ids.has(id)) {
      throw new RangeError("Duplicate " + name + " ID");
    }
    ids.add(id);
    result.push(id);
  }
  return result;
}

function cleanStep(
  input: unknown,
  context?: GuideContext
): InfographicGuideStepV1 {
  const step = object(input, "guide step");
  exactFields(step, [
    "id", "title", "narration", "durationMs",
    "visibleNodeIds", "visibleLinkIds", "focusNodeIds",
  ], "guide step");
  const id = safeId(step.id, "step");
  const title = plainText(step.title, "step title", MAX_TITLE_LENGTH);
  const narration = plainText(step.narration, "step narration", MAX_NARRATION_LENGTH);
  const durationMs = step.durationMs;
  if (typeof durationMs !== "number" ||
      !Number.isInteger(durationMs) ||
      durationMs < MIN_STEP_DURATION_MS ||
      durationMs > MAX_STEP_DURATION_MS) {
    throw new RangeError("Invalid guide step duration");
  }

  const visibleNodeIds = uniqueIds(
    step.visibleNodeIds, "visible node", MAX_NODES, true
  );
  const visibleLinkIds = uniqueIds(
    step.visibleLinkIds, "visible link", MAX_LINKS, false
  );
  const focusNodeIds = uniqueIds(
    step.focusNodeIds, "focus node", MAX_NODES, false
  );

  const visible = new Set(visibleNodeIds);
  for (const focusId of focusNodeIds) {
    if (!visible.has(focusId)) {
      throw new RangeError("A focus node must be visible in its guide step");
    }
  }
  if (context) {
    for (const nodeId of visibleNodeIds) {
      if (!context.nodeIds.has(nodeId)) {
        throw new RangeError("Unknown infographic guide node ID");
      }
    }
    for (const linkId of visibleLinkIds) {
      const link = context.links.get(linkId);
      if (!link || !visible.has(link.from) || !visible.has(link.to)) {
        throw new RangeError("A guide link needs two visible endpoints");
      }
    }
  }

  return {
    id, title, narration, durationMs,
    visibleNodeIds, visibleLinkIds, focusNodeIds,
  };
}

/** A structural check is also used by navigation, which has no scene input. */
function cleanGuide(input: unknown, context?: GuideContext): InfographicGuideV1 {
  const guide = object(input, "infographic guide");
  exactFields(guide, ["format", "version", "steps"], "infographic guide");
  if (guide.format !== "dot-infographic-guide" || guide.version !== 1) {
    throw new RangeError("Unsupported infographic guide format or version");
  }
  if (!Array.isArray(guide.steps) ||
      guide.steps.length < 1 || guide.steps.length > MAX_STEPS) {
    throw new RangeError("Infographic guide must have 1 to 12 steps");
  }

  const ids = new Set<string>();
  let totalDurationMs = 0;
  const steps = guide.steps.map((raw: unknown) => {
    const step = cleanStep(raw, context);
    if (ids.has(step.id)) {
      throw new RangeError("Duplicate infographic guide step ID");
    }
    ids.add(step.id);
    totalDurationMs += step.durationMs;
    if (totalDurationMs > MAX_TOTAL_DURATION_MS) {
      throw new RangeError("Infographic guide exceeds five minutes");
    }
    return step;
  });
  return { format: "dot-infographic-guide", version: 1, steps };
}

function validViewport(width: number, height: number): void {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Invalid infographic guide viewport");
  }
}

function validIndex(index: number, stepCount: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= stepCount) {
    throw new RangeError("Invalid infographic guide step index");
  }
}

/**
 * Strictly validate and deep-detach the guide against the existing source.
 * The source scene and layer are validated using T24's own contracts.
 */
export function validateInfographicGuideV1(
  input: unknown,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene
): InfographicGuideV1 {
  const sampled = createMultiObjectScene(scene);
  const validated = validateDotInfographicLayerV1(
    layer, new Set(sampled.objects.map((object) => object.id))
  );
  const context: GuideContext = {
    nodeIds: new Set(validated.nodes.map((node) => node.id)),
    links: new Map(validated.links.map((link) => [
      link.id, { from: link.from, to: link.to },
    ] as const)),
  };
  return cleanGuide(input, context);
}

function projectStep(
  guide: InfographicGuideV1,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  stepIndex: number
): InfographicGuideFrame {
  validIndex(stepIndex, guide.steps.length);
  const step = guide.steps[stepIndex];
  const nodes = new Set(step.visibleNodeIds);
  const links = new Set(step.visibleLinkIds);
  // Keep authored semantic reading order rather than reference-array order.
  const visibleLayer: DotInfographicLayerV1 = {
    nodes: layer.nodes.filter((node) => nodes.has(node.id)),
    links: layer.links.filter((link) => links.has(link.id)),
  };
  const presentation = buildInfographicPresentation(
    visibleLayer, scene, width, height
  );
  return {
    stepIndex,
    stepCount: guide.steps.length,
    step,
    visibleLayer,
    presentation,
    focusNodeIds: [...step.focusNodeIds],
  };
}

/** Project a single guide step over a caller-supplied, already sampled scene. */
export function sampleInfographicGuidedStep(
  guide: InfographicGuideV1,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  stepIndex: number
): InfographicGuideFrame {
  validViewport(width, height);
  const validatedGuide = validateInfographicGuideV1(guide, layer, scene);
  validIndex(stepIndex, validatedGuide.steps.length);
  const sampled = createMultiObjectScene(scene);
  const validatedLayer = validateDotInfographicLayerV1(
    layer, new Set(sampled.objects.map((object) => object.id))
  );
  return projectStep(
    validatedGuide, validatedLayer, sampled, width, height, stepIndex
  );
}

/**
 * Resolve teaching-clock time into a step. The final boundary is inclusive.
 * This does not sample, seek or alter the existing T17/T18 DOT timeline.
 */
export function sampleInfographicGuidedAtTime(
  guide: InfographicGuideV1,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  timeMs: number
): InfographicGuideFrame {
  validViewport(width, height);
  const validated = validateInfographicGuideV1(guide, layer, scene);
  const duration = validated.steps.reduce(
    (sum, step) => sum + step.durationMs, 0
  );
  if (!Number.isInteger(timeMs) || timeMs < 0 || timeMs > duration) {
    throw new RangeError("Invalid infographic guide time");
  }
  let elapsed = 0;
  let index = validated.steps.length - 1;
  for (let i = 0; i < validated.steps.length; i += 1) {
    elapsed += validated.steps[i].durationMs;
    if (timeMs < elapsed) {
      index = i;
      break;
    }
  }
  const sampled = createMultiObjectScene(scene);
  const validatedLayer = validateDotInfographicLayerV1(
    layer, new Set(sampled.objects.map((object) => object.id))
  );
  return projectStep(validated, validatedLayer, sampled, width, height, index);
}

/** Pure, nonwrapping learner step navigation with no clock or UI effects. */
export function navigateInfographicGuide(
  guide: InfographicGuideV1,
  stepIndex: number,
  action: InfographicGuideNavigation
): number {
  const validated = cleanGuide(guide);
  validIndex(stepIndex, validated.steps.length);
  const last = validated.steps.length - 1;
  switch (action) {
    case "first": return 0;
    case "previous": return Math.max(0, stepIndex - 1);
    case "next": return Math.min(last, stepIndex + 1);
    case "last": return last;
    default: throw new RangeError("Unsupported infographic guide navigation");
  }
}
