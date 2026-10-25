/**
 * C2 offline-only diagnostic prototype. Not wired into AM-A/AM-B acceptance.
 * Inputs are synthetic/curated semantic plans, NEVER directly trusted as approved scenes.
 */
export type Point = Readonly<{ x: number; y: number }>;
export type Segment = Readonly<{ id: string; points: readonly Point[]; critical?: boolean }>;
export type Part = Readonly<{ id: string; paths: readonly Segment[]; visible?: boolean; dots?: number }>;
export type Relation = Readonly<{
  from: string; to: string; kind: "connected_to" | "contacts" | "transmits_force_to" | "adjacent_to";
  fromAnchor?: Point; toAnchor?: Point; maxGap?: number;
}>;
export type Plan = Readonly<{
  parts: readonly Part[]; relations: readonly Relation[];
  steps?: readonly { partId: string }[];
  bounds: Readonly<{ width: number; height: number }>;
  dotBudget?: number;
}>;
export type Diagnostic = Readonly<{ code: string; severity: "error" | "warning"; message: string }>;
const finitePoint = (p: Point): boolean => Number.isFinite(p.x) && Number.isFinite(p.y);
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Pure, deterministic checks; no fetch, filesystem, mutation, or rendering. */
export function diagnoseVisualPlan(plan: Plan): readonly Diagnostic[] {
  const findings: Diagnostic[] = [];
  const emit = (code: string, severity: Diagnostic["severity"], message: string) => {
    findings.push({ code, severity, message });
  };
  if (!Number.isFinite(plan.bounds.width) || !Number.isFinite(plan.bounds.height) ||
      plan.bounds.width <= 0 || plan.bounds.height <= 0) {
    emit("Q02", "error", "Scene bounds must be positive and finite");
    return findings;
  }
  const known = new Set<string>();
  let dots = 0;
  for (const part of plan.parts) {
    if (!part.id.trim() || known.has(part.id)) emit("Q01", "error", "Missing or repeated part ID");
    known.add(part.id);
    if (part.dots !== undefined) {
      if (!Number.isSafeInteger(part.dots) || part.dots < 0) emit("Q08", "error", "Invalid dot count");
      else dots += part.dots;
    }
    let hasExtent = false;
    for (const path of part.paths) {
      if (path.points.length < 2) {
        emit("Q03", path.critical === false ? "warning" : "error", "Path has fewer than two points");
        continue;
      }
      for (const p of path.points) {
        if (!finitePoint(p) || p.x < 0 || p.y < 0 ||
            p.x > plan.bounds.width || p.y > plan.bounds.height)
          emit("Q02", "error", "Nonfinite or out-of-bounds geometry");
      }
      const start = path.points[0], end = path.points[path.points.length - 1];
      const extent = path.points.some(p => finitePoint(p) && finitePoint(start) && dist(p, start) > 1e-9);
      hasExtent ||= extent;
      if (!extent) emit("Q03", path.critical === false ? "warning" : "error", "Degenerate path");
      if (start && end && !finitePoint(start)) emit("Q02", "error", "Invalid path origin");
    }
    if (part.visible !== false && !hasExtent) emit("Q06", "warning", "Visible part has no extended geometry");
  }
  if (plan.dotBudget !== undefined && (!Number.isSafeInteger(plan.dotBudget) ||
       plan.dotBudget < 0 || dots > plan.dotBudget))
    emit("Q08", "error", "Dot count exceeds budget or budget is invalid");

  for (const rel of plan.relations) {
    if (!known.has(rel.from) || !known.has(rel.to))
      emit("Q01", "error", "Relation references an unknown part");
    if (rel.fromAnchor || rel.toAnchor || rel.maxGap !== undefined) {
      if (!rel.fromAnchor || !rel.toAnchor || !Number.isFinite(rel.maxGap) || (rel.maxGap ?? -1) < 0 ||
          !finitePoint(rel.fromAnchor) || !finitePoint(rel.toAnchor)) {
        emit("Q04", "warning", "Incomplete or nonfinite relation anchors/tolerance");
      } else if (dist(rel.fromAnchor, rel.toAnchor) > (rel.maxGap as number)) {
        emit("Q04", "warning", "Relation anchors exceed declared tolerance");
      }
    }
  }
  for (const step of plan.steps ?? [])
    if (!known.has(step.partId) || plan.parts.find(p => p.id === step.partId)?.visible === false)
      emit("Q07", "error", "Teaching step references missing or hidden part");

  return findings;
}
