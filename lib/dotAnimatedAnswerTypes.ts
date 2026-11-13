/**
 * DOT Alive C8B: provider-independent, animation-first learning contract.
 *
 * Model output will only become a DOT scene after strict validation. This
 * milestone is OFFLINE: the only trusted input is a curated, local fixture.
 * Data describes semantic DOT objects and motion, never HTML, SVG or code.
 */
export interface DotAnswerPoint {
  readonly x: number;
  readonly y: number;
}
export type DotAnswerObjectKind =
  | "organism" | "source" | "material" | "product" | "environment";
export type DotAnswerObjectMotion = "still" | "sway" | "glow";
export type DotAnswerPathRole = "contour" | "structure" | "detail";
export type DotAnswerActionKind =
  | "flow" | "release" | "pulse" | "transform" | "move" | "rotate";

export interface DotAnswerPath {
  readonly id: string;
  readonly role: DotAnswerPathRole;
  readonly closed: boolean;
  readonly points: readonly DotAnswerPoint[];
}
export interface DotAnswerObject {
  readonly id: string;
  readonly label: string;
  readonly kind: DotAnswerObjectKind;
  readonly motion: DotAnswerObjectMotion;
  readonly color: string;
  readonly anchor: DotAnswerPoint;
  readonly paths: readonly DotAnswerPath[];
}
export interface DotAnswerAction {
  readonly id: string;
  readonly kind: DotAnswerActionKind;
  readonly fromId: string;
  readonly toId: string;
  readonly startMs: number;
  readonly durationMs: number;
  readonly particleCount: number;
  readonly color: string;
  readonly caption: string;
  /** Exactly four bounded Bézier points: start, control, control, end. */
  readonly curve: readonly [
    DotAnswerPoint, DotAnswerPoint, DotAnswerPoint, DotAnswerPoint,
  ];
}
export interface DotAnimatedAnswerPlanV1 {
  readonly format: "dot-animated-answer";
  readonly version: 1;
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly viewport: { readonly width: 480; readonly height: 360 };
  readonly durationMs: number;
  readonly objects: readonly DotAnswerObject[];
  readonly actions: readonly DotAnswerAction[];
}

const ID = /^[a-z][a-z0-9-]{0,47}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const PLAIN = /[<>{}\u0000-\u001f\u007f]/;
const KINDS: readonly DotAnswerObjectKind[] = [
  "organism", "source", "material", "product", "environment",
];
const MOTIONS: readonly DotAnswerObjectMotion[] = ["still", "sway", "glow"];
const ROLES: readonly DotAnswerPathRole[] = ["contour", "structure", "detail"];
const ACTIONS: readonly DotAnswerActionKind[] = [
  "flow", "release", "pulse", "transform", "move", "rotate",
];

function record(raw: unknown, required: readonly string[]): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
      Object.getPrototypeOf(raw) !== Object.prototype) {
    throw new RangeError("DOT animation requires a plain object");
  }
  const value = raw as Record<string, unknown>;
  const keys = Object.keys(value);
  if (keys.length !== required.length ||
      keys.some(key => !required.includes(key)) ||
      required.some(key => !Object.hasOwn(value, key))) {
    throw new RangeError("DOT animation has unknown or missing fields");
  }
  return value;
}
function boundedText(raw: unknown, min: number, max: number): string {
  if (typeof raw !== "string" || raw !== raw.trim() ||
      raw.length < min || raw.length > max || PLAIN.test(raw)) {
    throw new RangeError("DOT animation has invalid educational text");
  }
  return raw;
}
function id(raw: unknown): string {
  if (typeof raw !== "string" || !ID.test(raw)) {
    throw new RangeError("DOT animation has invalid semantic ID");
  }
  return raw;
}
function color(raw: unknown): string {
  if (typeof raw !== "string" || !COLOR.test(raw)) {
    throw new RangeError("DOT animation needs six-digit hexadecimal colors");
  }
  return raw;
}
function finite(raw: unknown, min: number, max: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw) ||
      raw < min || raw > max) {
    throw new RangeError("DOT animation has invalid bounded number");
  }
  return raw;
}
function point(raw: unknown): DotAnswerPoint {
  const p = record(raw, ["x", "y"]);
  return {
    x: finite(p.x, 0, 480),
    y: finite(p.y, 0, 360),
  };
}
function dense(raw: unknown, min: number, max: number): readonly unknown[] {
  if (!Array.isArray(raw) || Object.getPrototypeOf(raw) !== Array.prototype ||
      raw.length < min || raw.length > max) {
    throw new RangeError("DOT animation exceeds collection budget");
  }
  for (let i = 0; i < raw.length; i++) {
    if (!Object.hasOwn(raw, i)) {
      throw new RangeError("DOT animation contains a sparse collection");
    }
  }
  return raw;
}
function oneOf<T extends string>(value: unknown, choices: readonly T[]): T {
  if (typeof value !== "string" || !choices.includes(value as T)) {
    throw new RangeError("DOT animation uses unsupported object or action kind");
  }
  return value as T;
}

/** Strict finite and detached copy; does not trust any upstream scene object. */
export function validateDotAnimatedAnswerPlan(
  raw: unknown,
): DotAnimatedAnswerPlanV1 {
  const root = record(raw, [
    "format", "version", "id", "question", "answer", "viewport",
    "durationMs", "objects", "actions",
  ]);
  if (root.format !== "dot-animated-answer" || root.version !== 1) {
    throw new RangeError("Unsupported DOT animated-answer contract");
  }
  const vp = record(root.viewport, ["width", "height"]);
  if (vp.width !== 480 || vp.height !== 360) {
    throw new RangeError("DOT animated answer must fit the V1 stage");
  }
  const durationMs = finite(root.durationMs, 6000, 24000);
  if (!Number.isInteger(durationMs)) {
    throw new RangeError("DOT animation clock must use integer milliseconds");
  }
  const used = new Set<string>();
  let pathBudget = 0;
  let vertexBudget = 0;
  const objects = dense(root.objects, 3, 10).map(rawObject => {
    const obj = record(rawObject, [
      "id", "label", "kind", "motion", "color", "anchor", "paths",
    ]);
    const objectId = id(obj.id);
    if (used.has(objectId)) throw new RangeError("Duplicate DOT object ID");
    used.add(objectId);
    const ids = new Set<string>();
    const paths = dense(obj.paths, 1, 18).map(rawPath => {
      const q = record(rawPath, ["id", "role", "closed", "points"]);
      const pathId = id(q.id);
      if (ids.has(pathId)) throw new RangeError("Duplicate DOT object path ID");
      ids.add(pathId);
      if (typeof q.closed !== "boolean") {
        throw new RangeError("DOT path closure must be boolean");
      }
      const points = dense(q.points, q.closed ? 3 : 2, 128).map(point);
      pathBudget += 1;
      vertexBudget += points.length;
      return {
        id: pathId,
        role: oneOf(q.role, ROLES),
        closed: q.closed,
        points,
      };
    });
    return {
      id: objectId,
      label: boundedText(obj.label, 2, 64),
      kind: oneOf(obj.kind, KINDS),
      motion: oneOf(obj.motion, MOTIONS),
      color: color(obj.color),
      anchor: point(obj.anchor),
      paths,
    };
  });
  if (pathBudget > 45 || vertexBudget > 2200) {
    throw new RangeError("DOT animated object geometry is too complex");
  }
  const seenActions = new Set<string>();
  const actions = dense(root.actions, 2, 12).map(rawAction => {
    const a = record(rawAction, [
      "id", "kind", "fromId", "toId", "startMs", "durationMs",
      "particleCount", "color", "caption", "curve",
    ]);
    const actionId = id(a.id);
    const fromId = id(a.fromId);
    const toId = id(a.toId);
    if (seenActions.has(actionId) || !used.has(fromId) || !used.has(toId)) {
      throw new RangeError("DOT action references unknown or repeated identity");
    }
    seenActions.add(actionId);
    const kind = oneOf(a.kind, ACTIONS);
    if (fromId === toId && kind !== "pulse" && kind !== "rotate") {
      throw new RangeError("DOT directed action needs different objects");
    }
    if (kind === "rotate" && fromId !== toId) {
      throw new RangeError("DOT rotation must reference the same object");
    }
    const startMs = finite(a.startMs, 0, durationMs);
    const actionMs = finite(a.durationMs, 500, 6000);
    const particleCount = finite(a.particleCount, 3, 32);
    if (![startMs, actionMs, particleCount].every(Number.isInteger) ||
        startMs + actionMs > durationMs) {
      throw new RangeError("DOT animation action exceeds timeline");
    }
    const pts = dense(a.curve, 4, 4).map(point);
    return {
      id: actionId,
      kind,
      fromId, toId, startMs,
      durationMs: actionMs,
      particleCount,
      color: color(a.color),
      caption: boundedText(a.caption, 8, 140),
      curve: pts as unknown as DotAnswerAction["curve"],
    };
  }).sort((a, b) => a.startMs - b.startMs);
  // Bound overall dynamic particle load even in overlapping segments.
  for (const at of [0, ...actions.map(q => q.startMs)]) {
    const active = actions.filter(q =>
      at >= q.startMs && at < q.startMs + q.durationMs);
    if (active.reduce((n, q) => n + q.particleCount, 0) > 80) {
      throw new RangeError("DOT animation flow density exceeds budget");
    }
  }
  return {
    format: "dot-animated-answer",
    version: 1,
    id: id(root.id),
    question: boundedText(root.question, 4, 120),
    answer: boundedText(root.answer, 12, 240),
    viewport: { width: 480, height: 360 },
    durationMs,
    objects,
    actions,
  };
}

/** Optional future network boundary: model text is never executable code. */
export function parseDotAnimatedAnswerJson(text: string): DotAnimatedAnswerPlanV1 {
  if (typeof text !== "string" || text.length < 64 ||
      text.length > 32000 || !text.trimStart().startsWith("{") ||
      !text.trimEnd().endsWith("}")) {
    throw new RangeError("DOT animation requires bounded plain JSON");
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text) as unknown;
  } catch {
    throw new RangeError("DOT animation JSON is malformed");
  }
  return validateDotAnimatedAnswerPlan(raw);
}
