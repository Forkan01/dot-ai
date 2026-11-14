import type {
  DotAnswerActionKind, DotAnswerObjectKind, DotAnswerObjectMotion,
  DotAnswerPathRole, DotAnswerPoint,
} from "@/lib/dotAnimatedAnswerTypes";

/**
 * DOT Hybrid Engine H1: small, API-friendly semantic grammar.
 *
 * A model asks for known templates and/or bounded procedural primitives;
 * DOT Engine owns all vertices, particle sampling and animation curves.
 * No arbitrary JS, HTML, SVG, shaders or model-authored source code.
 *
 * The format is separate from the legacy dot-animated-answer contract:
 * H1 assembles it into that existing, already-validated render format.
 */
export const DOT_HYBRID_TEMPLATES = [
  "wheel", "gear", "leaf", "sun", "brake-lever", "brake-pad", "cable",
] as const;
export type DotHybridTemplate = typeof DOT_HYBRID_TEMPLATES[number];
export const DOT_HYBRID_PRIMITIVES = [
  "ellipse", "box", "segment", "arc",
] as const;
export type DotHybridPrimitive = typeof DOT_HYBRID_PRIMITIVES[number];

export interface DotHybridProceduralPart {
  readonly id: string;
  readonly shape: DotHybridPrimitive;
  readonly role: DotAnswerPathRole;
  /** Offsets from the parent semantic object's anchor, in canvas units. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly angle: number;
}
export type DotHybridGeometry =
  | {
      readonly mode: "template";
      readonly template: DotHybridTemplate;
      readonly scale: number;
      /** For the cable template only: named endpoints, never freehand paths. */
      readonly sourceId: string | null;
      readonly targetId: string | null;
    }
  | {
      readonly mode: "procedural";
      readonly parts: readonly DotHybridProceduralPart[];
    };
export interface DotHybridObject {
  readonly id: string;
  readonly label: string;
  readonly kind: DotAnswerObjectKind;
  readonly motion: DotAnswerObjectMotion;
  readonly color: string;
  readonly anchor: DotAnswerPoint;
  readonly geometry: DotHybridGeometry;
}
export interface DotHybridAction {
  readonly id: string;
  readonly kind: DotAnswerActionKind;
  readonly fromId: string;
  readonly toId: string;
  readonly startMs: number;
  readonly durationMs: number;
  /** Bounded 0..1 intensity; converted to particle count / move distance. */
  readonly strength: number;
  readonly caption: string;
}
export interface DotHybridPlanV1 {
  readonly format: "dot-hybrid-plan";
  readonly version: 1;
  readonly id: string;
  readonly question: string;
  readonly answer: string;
  readonly durationMs: number;
  readonly objects: readonly DotHybridObject[];
  readonly actions: readonly DotHybridAction[];
}

const ID = /^[a-z][a-z0-9-]{0,47}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const UNSAFE = /[<>{}\u0000-\u001f\u007f]/;
const KINDS: readonly DotAnswerObjectKind[] = [
  "organism", "source", "material", "product", "environment",
];
const MOTIONS: readonly DotAnswerObjectMotion[] = ["still", "sway", "glow"];
const ROLES: readonly DotAnswerPathRole[] = ["contour", "structure", "detail"];
const ACTIONS: readonly DotAnswerActionKind[] = [
  "flow", "release", "pulse", "transform", "move", "rotate",
];

function record(raw: unknown, fields: readonly string[]): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) ||
      Object.getPrototypeOf(raw) !== Object.prototype) {
    throw new RangeError("DOT Hybrid requires a plain JSON object");
  }
  const r = raw as Record<string, unknown>;
  const keys = Object.keys(r);
  if (keys.length !== fields.length ||
      keys.some(k => !fields.includes(k)) ||
      fields.some(k => !Object.hasOwn(r, k))) {
    throw new RangeError("DOT Hybrid has unknown or missing fields");
  }
  return r;
}
function text(raw: unknown, min: number, max: number): string {
  if (typeof raw !== "string" || raw !== raw.trim() ||
      raw.length < min || raw.length > max || UNSAFE.test(raw)) {
    throw new RangeError("DOT Hybrid has invalid label or narration");
  }
  return raw;
}
function id(raw: unknown): string {
  if (typeof raw !== "string" || !ID.test(raw)) {
    throw new RangeError("DOT Hybrid has invalid semantic ID");
  }
  return raw;
}
function finite(raw: unknown, lo: number, hi: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw) ||
      raw < lo || raw > hi) {
    throw new RangeError("DOT Hybrid exceeds bounded geometry/timeline");
  }
  return raw;
}
function integer(raw: unknown, lo: number, hi: number): number {
  const n = finite(raw, lo, hi);
  if (!Number.isSafeInteger(n)) {
    throw new RangeError("DOT Hybrid requires integer timing");
  }
  return n;
}
function pick<T extends string>(
  raw: unknown, allowed: readonly T[],
): T {
  if (typeof raw !== "string" || !allowed.includes(raw as T)) {
    throw new RangeError("DOT Hybrid uses an unknown capability");
  }
  return raw as T;
}
function array(raw: unknown, min: number, max: number): readonly unknown[] {
  if (!Array.isArray(raw) ||
      Object.getPrototypeOf(raw) !== Array.prototype ||
      raw.length < min || raw.length > max) {
    throw new RangeError("DOT Hybrid collection exceeds budget");
  }
  for (let i = 0; i < raw.length; i++) {
    if (!Object.hasOwn(raw, i)) {
      throw new RangeError("DOT Hybrid forbids sparse arrays");
    }
  }
  return raw;
}
function point(raw: unknown): DotAnswerPoint {
  const q = record(raw, ["x", "y"]);
  return { x: finite(q.x, 0, 480), y: finite(q.y, 0, 360) };
}

/** Strict, detached plan: unknown templates/operations fail closed. */
export function validateDotHybridPlan(raw: unknown): DotHybridPlanV1 {
  const q = record(raw, [
    "format", "version", "id", "question", "answer", "durationMs",
    "objects", "actions",
  ]);
  if (q.format !== "dot-hybrid-plan" || q.version !== 1) {
    throw new RangeError("Unsupported DOT Hybrid plan version");
  }
  const durationMs = integer(q.durationMs, 6000, 24000);
  const ids = new Set<string>();
  const objects = array(q.objects, 3, 8).map(rawObject => {
    const o = record(rawObject, [
      "id", "label", "kind", "motion", "color", "anchor", "geometry",
    ]);
    const objectId = id(o.id);
    if (ids.has(objectId)) throw new RangeError("Duplicate DOT Hybrid object");
    ids.add(objectId);
    if (typeof o.color !== "string" || !COLOR.test(o.color)) {
      throw new RangeError("DOT Hybrid color must be literal #RRGGBB");
    }
    const g = o.geometry;
    if (!g || typeof g !== "object" || Array.isArray(g)) {
      throw new RangeError("DOT Hybrid geometry missing");
    }
    let geometry: DotHybridGeometry;
    if ("mode" in g && g.mode === "template") {
      const t = record(g, [
        "mode", "template", "scale", "sourceId", "targetId",
      ]);
      const template = pick(t.template, DOT_HYBRID_TEMPLATES);
      const scale = finite(t.scale, .65, 1.25);
      if (template === "cable") {
        if (t.sourceId === null || t.targetId === null ||
            id(t.sourceId) === id(t.targetId)) {
          throw new RangeError("Cable needs distinct semantic endpoints");
        }
        if (scale !== 1) {
          throw new RangeError("Connected cable cannot scale away from endpoints");
        }
      } else if (t.sourceId !== null || t.targetId !== null) {
        throw new RangeError("Only connectors accept named endpoints");
      }
      geometry = {
        mode: "template", template, scale,
        sourceId: t.sourceId === null ? null : id(t.sourceId),
        targetId: t.targetId === null ? null : id(t.targetId),
      };
    } else {
      const g2 = record(g, ["mode", "parts"]);
      if (g2.mode !== "procedural") {
        throw new RangeError("Unknown DOT Hybrid geometry mode");
      }
      const partIds = new Set<string>();
      const parts = array(g2.parts, 1, 8).map(rawPart => {
        const part = record(rawPart, [
          "id", "shape", "role", "x", "y", "width", "height", "angle",
        ]);
        const partId = id(part.id);
        if (partIds.has(partId)) {
          throw new RangeError("Duplicate procedural part");
        }
        partIds.add(partId);
        return {
          id: partId,
          shape: pick(part.shape, DOT_HYBRID_PRIMITIVES),
          role: pick(part.role, ROLES),
          x: finite(part.x, -100, 100),
          y: finite(part.y, -100, 100),
          width: finite(part.width, 4, 160),
          height: finite(part.height, 4, 160),
          angle: finite(part.angle, -180, 180),
        };
      });
      geometry = { mode: "procedural", parts };
    }
    return {
      id: objectId,
      label: text(o.label, 2, 64),
      kind: pick(o.kind, KINDS),
      motion: pick(o.motion, MOTIONS),
      color: o.color,
      anchor: point(o.anchor),
      geometry,
    };
  });
  const byId = new Map(objects.map(o => [o.id, o]));
  for (const obj of objects) {
    if (obj.geometry.mode !== "template" ||
        obj.geometry.template !== "cable") continue;
    const a = obj.geometry.sourceId;
    const b = obj.geometry.targetId;
    if (!a || !b || !byId.has(a) || !byId.has(b) ||
        a === obj.id || b === obj.id) {
      throw new RangeError("Connector references unknown or self object");
    }
  }
  const actionIds = new Set<string>();
  const actions = array(q.actions, 2, 10).map(rawAction => {
    const a = record(rawAction, [
      "id", "kind", "fromId", "toId", "startMs", "durationMs",
      "strength", "caption",
    ]);
    const actionId = id(a.id);
    const fromId = id(a.fromId), toId = id(a.toId);
    const kind = pick(a.kind, ACTIONS);
    if (actionIds.has(actionId) || !byId.has(fromId) || !byId.has(toId)) {
      throw new RangeError("DOT Hybrid action has missing/duplicate identity");
    }
    actionIds.add(actionId);
    if ((kind === "rotate") !== (fromId === toId) && kind !== "pulse") {
      throw new RangeError("DOT Hybrid action has incompatible identities");
    }
    if ((kind === "release" || kind === "transform") &&
        byId.get(toId)?.kind !== "product") {
      throw new RangeError("DOT Hybrid production requires a product target");
    }
    const startMs = integer(a.startMs, 0, durationMs);
    const actionMs = integer(a.durationMs, 500, 6000);
    if (startMs + actionMs > durationMs) {
      throw new RangeError("DOT Hybrid action exceeds timeline");
    }
    return {
      id: actionId, kind, fromId, toId,
      startMs, durationMs: actionMs,
      strength: finite(a.strength, 0, 1),
      caption: text(a.caption, 8, 140),
    };
  });
  return {
    format: "dot-hybrid-plan", version: 1,
    id: id(q.id), question: text(q.question, 4, 120),
    answer: text(q.answer, 12, 240),
    durationMs, objects, actions,
  };
}

/** Future provider boundary: checks the small semantic *request*, not JSX. */
export function parseDotHybridPlanJson(input: string): DotHybridPlanV1 {
  if (typeof input !== "string" || input.length < 80 ||
      input.length > 15_000 ||
      !input.trimStart().startsWith("{") ||
      !input.trimEnd().endsWith("}")) {
    throw new RangeError("DOT Hybrid requires compact JSON");
  }
  let raw: unknown;
  try { raw = JSON.parse(input) as unknown; }
  catch { throw new RangeError("Malformed DOT Hybrid JSON"); }
  return validateDotHybridPlan(raw);
}
