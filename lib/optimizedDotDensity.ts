import {
  validateAhSemanticRecipe,
  compileAhSemanticRecipe,
  type AhCompiledPath,
  type AhCompiledPart,
  type AhCompiledRecipe,
  type AhSemanticRecipeV1,
} from "@/lib/semanticDotRecipes";
import type {
  DotFidelityDot, DotFidelityMode, Point,
} from "@/lib/dotVisualFidelity";

/**
 * E4-B3C-AJ, offline and read-only.
 * A deterministic curvature-weighted master point lattice is decimated
 * into nested sets. The same coordinates survive fidelity changes.
 * Input topology comes only from validated AH semantic paths.
 */
export type AjDeviceProfile = "desktop" | "balanced" | "mobile";

interface AjMasterDot extends DotFidelityDot {
  readonly mandatory: boolean;
}
interface AjMasterPath {
  readonly id: string;
  readonly role: AhCompiledPath["role"];
  readonly points: readonly AjMasterDot[];
}
interface AjMasterPart {
  readonly id: string;
  readonly label: string;
  readonly meaning: string;
  readonly color: string;
  readonly paths: readonly AjMasterPath[];
  readonly filledDots: readonly DotFidelityDot[];
  readonly original: AhCompiledPart;
}
export interface AjDotSource {
  readonly recipe: AhSemanticRecipeV1;
  readonly masterParts: readonly AjMasterPart[];
  readonly sourceAHDotCount: number;
  readonly readOnly: true;
  readonly providerRequests: 0;
  readonly sceneMutations: 0;
}
export interface AjDotView extends AhCompiledRecipe {
  readonly profile: AjDeviceProfile;
  readonly budget: number;
  readonly masterStride: number;
  readonly curvatureAware: true;
  readonly alignedAcrossFidelity: true;
}
export interface AjDotProfile {
  readonly profile: AjDeviceProfile;
  readonly views: Readonly<Record<DotFidelityMode, AjDotView>>;
  readonly maximumDots: number;
  readonly sourceAHDotCount: number;
  readonly renderPolicy: "bounded-semantic-svg";
  readonly readOnly: true;
  readonly providerRequests: 0;
  readonly sceneMutations: 0;
}
export const AJ_DEVICE_PRESETS: Readonly<Record<AjDeviceProfile, {
  readonly label: string;
  readonly description: string;
  readonly stride: number;
  readonly budget: number;
}>> = {
  desktop: { label: "Desktop", description: "Higher-detail dot rendering", stride: 1, budget: 3600 },
  balanced: { label: "Balanced", description: "Moderate dot count for everyday laptops", stride: 2, budget: 2000 },
  mobile: { label: "Mobile", description: "Conservative dots for compact devices", stride: 4, budget: 1100 },
};

const TIERS: readonly DotFidelityMode[] = [
  "skeleton", "dot-stroke", "dot-illustration",
];
const TIER_STEP: Readonly<Record<DotFidelityMode, number>> = {
  skeleton: 4,
  "dot-stroke": 2,
  "dot-illustration": 1,
};
const MESH_SPACING = 3.4;
const MAX_MASTER_POINTS_PER_PATH = 950;
const MAX_MASTER_POINTS_SCENE = 12000;

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
function bend(a: Point, b: Point, c: Point): number {
  const ux = b.x - a.x, uy = b.y - a.y;
  const vx = c.x - b.x, vy = c.y - b.y;
  const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  if (len < 1e-9) return 0;
  const cos = Math.min(1, Math.max(-1, (ux * vx + uy * vy) / len));
  return Math.acos(cos);
}

interface ParameterizedDot {
  readonly distance: number;
  readonly x: number;
  readonly y: number;
  readonly mandatory: boolean;
}

/** Curvature-weighted distance sampling; critical polyline corners remain pinned. */
export function ajSampleSemanticPath(path: AhCompiledPath): readonly AjMasterDot[] {
  if (!path || !Array.isArray(path.points) ||
      path.points.length < 2 || path.points.length > 512) {
    throw new RangeError("AJ invalid source semantic path");
  }
  const vertices = path.closed
    ? [...path.points, path.points[0]] : [...path.points];
  if (vertices.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
    throw new RangeError("AJ nonfinite source coordinate");
  }
  const n = vertices.length;
  const cumulative = [0];
  const weights: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const seg = distance(vertices[i], vertices[i + 1]);
    const prev = i === 0
      ? (path.closed ? vertices[n - 2] : vertices[0]) : vertices[i - 1];
    const next = i + 2 >= n
      ? (path.closed ? vertices[1] : vertices[n - 1]) : vertices[i + 2];
    const before = bend(prev, vertices[i], vertices[i + 1]);
    const after = bend(vertices[i], vertices[i + 1], next);
    const weight = 1 + Math.min(1.8, 0.75 * (before + after));
    weights.push(seg * weight);
    cumulative.push(cumulative[i] + seg * weight);
  }
  const total = cumulative[n - 1];
  if (!Number.isFinite(total) || total < .01 || total > 10000) {
    throw new RangeError("AJ degenerate or oversized semantic path");
  }
  const samples = Math.max(path.closed ? 4 : 2,
    Math.ceil(total / MESH_SPACING) + (path.closed ? 0 : 1));
  if (samples > MAX_MASTER_POINTS_PER_PATH) {
    throw new RangeError("AJ path master point budget exceeded");
  }
  const candidates: ParameterizedDot[] = [];
  let cursor = 1;
  for (let i = 0; i < samples; i++) {
    const at = path.closed ? total * i / samples : total * i / (samples - 1);
    while (cursor < n - 1 && cumulative[cursor] < at) cursor++;
    const left = vertices[cursor - 1], right = vertices[cursor];
    const span = cumulative[cursor] - cumulative[cursor - 1];
    const t = span < 1e-12 ? 0 : (at - cumulative[cursor - 1]) / span;
    candidates.push({
      distance: at,
      x: left.x + t * (right.x - left.x),
      y: left.y + t * (right.y - left.y),
      mandatory: i === 0 || (!path.closed && i === samples - 1),
    });
  }
  // Pin actual sharp corners, rather than approximating their position.
  for (let i = 0; i < n - (path.closed ? 1 : 0); i++) {
    const corner = i > 0 && i < n - 1 &&
      bend(vertices[i - 1], vertices[i], vertices[i + 1]) > .52;
    if (!corner) continue;
    candidates.push({
      distance: cumulative[i],
      x: vertices[i].x, y: vertices[i].y, mandatory: true,
    });
  }
  candidates.sort((a, b) => a.distance - b.distance ||
    Number(b.mandatory) - Number(a.mandatory));
  const dedup: ParameterizedDot[] = [];
  for (const item of candidates) {
    const prev = dedup[dedup.length - 1];
    if (prev && distance(prev, item) < .12) {
      if (item.mandatory && !prev.mandatory) {
        dedup[dedup.length - 1] = item;
      }
      continue;
    }
    dedup.push(item);
  }
  if (dedup.length > MAX_MASTER_POINTS_PER_PATH) {
    throw new RangeError("AJ path exceeds master budget after corners");
  }
  const role = path.role === "contour" ? "outline" : path.role;
  return dedup.map(q => ({
    x: q.x, y: q.y, role, mandatory: q.mandatory,
  }));
}

/**
 * Full AH semantics are validated first. No style or scene state is stored,
 * and the prior AI/AG/AH geometry models are not altered.
 */
export function prepareAjDotSource(input: unknown): AjDotSource {
  const recipe = validateAhSemanticRecipe(input);
  const high = compileAhSemanticRecipe(recipe, "dot-illustration");
  let generated = 0;
  const masterParts = high.parts.map(part => {
    const paths = part.strokes.map(stroke => {
      const points = ajSampleSemanticPath(stroke);
      generated += points.length;
      if (generated > MAX_MASTER_POINTS_SCENE) {
        throw new RangeError("AJ scene master point budget exceeded");
      }
      return { id: stroke.id, role: stroke.role, points };
    });
    return {
      id: part.id,
      label: part.label,
      meaning: part.meaning,
      color: part.color,
      paths,
      filledDots: part.dots.filter(p => p.role === "fill"),
      original: part,
    };
  });
  return {
    recipe, masterParts, sourceAHDotCount: high.dotCount,
    readOnly: true, providerRequests: 0, sceneMutations: 0,
  };
}

function chooseDots(
  master: AjMasterPart,
  mode: DotFidelityMode, stride: number
): readonly DotFidelityDot[] {
  const paths = master.paths.filter(path =>
    mode === "dot-illustration" || path.role !== "detail");
  const dots: DotFidelityDot[] = paths.flatMap(path => path.points.filter((p, i) =>
    p.mandatory || i % stride === 0
  ).map(p => ({x: p.x, y: p.y, role: p.role})));
  if (mode === "dot-illustration") {
    for (let i = 0; i < master.filledDots.length; i += stride) {
      dots.push(master.filledDots[i]);
    }
  }
  return dots;
}

function buildView(
  source: AjDotSource, profile: AjDeviceProfile,
  mode: DotFidelityMode, extraStride: number
): AjDotView {
  const settings = AJ_DEVICE_PRESETS[profile];
  const stride = settings.stride * TIER_STEP[mode] * extraStride;
  const parts = source.masterParts.map(master => ({
    id: master.id,
    label: master.label,
    meaning: master.meaning,
    color: master.color,
    strokes: mode === "skeleton" ? [] :
      master.original.strokes.filter(stroke =>
        mode === "dot-illustration" || stroke.role !== "detail"),
    fillRegions: mode === "dot-illustration"
      ? master.original.fillRegions : [],
    dots: chooseDots(master, mode, stride),
  }));
  const dotCount = parts.reduce((sum, part) => sum + part.dots.length, 0);
  return {
    format: "dot-semantic-visual-preview", version: 1,
    recipeId: source.recipe.id, label: source.recipe.label,
    description: source.recipe.description,
    category: source.recipe.category,
    mode, viewport: source.recipe.viewport, parts, dotCount,
    strokeOpacity: mode === "skeleton" ? 0
      : mode === "dot-stroke" ? .13 : .27,
    dotRadius: mode === "skeleton" ? 2.5
      : mode === "dot-stroke" ? 2.0 : 1.55,
    profile, budget: settings.budget, masterStride: stride,
    curvatureAware: true, alignedAcrossFidelity: true,
    synthetic: true, readOnly: true, providerRequests: 0, sceneMutations: 0,
  };
}

/** Budget selected using the highest detail tier, shared by all three views. */
export function compileAjDotProfile(
  source: AjDotSource, profile: AjDeviceProfile
): AjDotProfile {
  if (!source || !Object.hasOwn(AJ_DEVICE_PRESETS, profile) ||
      source.providerRequests !== 0 || source.sceneMutations !== 0 ||
      !source.readOnly) {
    throw new RangeError("AJ unknown profile or untrusted DOT source");
  }
  const budget = AJ_DEVICE_PRESETS[profile].budget;
  let extra = 1;
  let high = buildView(source, profile, "dot-illustration", extra);
  while (high.dotCount > budget && extra < 128) {
    extra *= 2;
    high = buildView(source, profile, "dot-illustration", extra);
  }
  if (high.dotCount > budget) {
    throw new RangeError("AJ mandatory semantic anchors exceed device dot budget");
  }
  const skeleton = buildView(source, profile, "skeleton", extra);
  const stroke = buildView(source, profile, "dot-stroke", extra);
  if (skeleton.dotCount > budget || stroke.dotCount > budget) {
    throw new RangeError("AJ nonmonotonic density budget");
  }
  for (const v of [skeleton, stroke, high]) {
    if (v.parts.map(p => p.id).join("|") !==
        source.recipe.parts.map(p => p.id).join("|")) {
      throw new RangeError("AJ object identity drift");
    }
  }
  return {
    profile,
    views: { skeleton, "dot-stroke": stroke, "dot-illustration": high },
    maximumDots: budget, sourceAHDotCount: source.sourceAHDotCount,
    renderPolicy: "bounded-semantic-svg", readOnly: true,
    providerRequests: 0, sceneMutations: 0,
  };
}
