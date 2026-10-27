import type { Plan, Point, Segment } from "./visualQualityDiagnostics";

/**
 * E4-B3C-AM-C3C: hand-authored, OFFLINE conceptual frontal rim-brake reference.
 *
 * RIGHT region: the brake caliper, pads and narrow wheel-rim section share ONE
 * frontal cross-sectional schematic coordinate system. The left lever is a
 * deliberately separate, not-to-scale schematic inset linked by the cable.
 *
 * This deliberately does not assert manufactured dimensions, brake type-specific
 * leverage, exact tire bead profiles, force quantities, or scientific acceptance.
 * No Gemini, persistence, SVG markup strings, or changes to existing C3B data.
 */
export type BrakePhase = "released" | "engaged";
export type BrakeSide = "left" | "right";
const p = (x: number, y: number): Point => ({ x, y });
const poly = (id: string, ...xy: number[]): Segment => {
  if (xy.length < 4 || xy.length % 2 !== 0) throw new Error("Invalid polyline");
  const points: Point[] = [];
  for (let i = 0; i < xy.length; i += 2) points.push(p(xy[i], xy[i + 1]));
  return { id, points };
};
const curved = (id: string, a: Point, b: Point, c: Point, d: Point, segments = 36): Segment => ({
  id,
  points: Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments, s = 1 - t;
    return p(
      s ** 3 * a.x + 3 * s * s * t * b.x + 3 * s * t * t * c.x + t ** 3 * d.x,
      s ** 3 * a.y + 3 * s * s * t * b.y + 3 * s * t * t * c.y + t ** 3 * d.y,
    );
  }),
});
const ring = (id: string, x: number, y: number, radius: number): Segment => ({
  id,
  points: Array.from({ length: 33 }, (_, i) => {
    const a = i * Math.PI * 2 / 32;
    return p(x + radius * Math.cos(a), y + radius * Math.sin(a));
  }),
});

/** Face positions equal the two declared braking sidewalls when engaged. */
export const C3C_CONTACT = {
  leftRimX: 312,
  rightRimX: 338,
  padTop: 216,
  padBottom: 240,
} as const;

export function createRimBrakeC3CReference(phase: BrakePhase): Plan {
  if (phase !== "released" && phase !== "engaged") throw new Error("Unknown brake phase");
  const inset = phase === "engaged" ? 0 : 12;
  const leftFace = C3C_CONTACT.leftRimX - inset;
  const rightFace = C3C_CONTACT.rightRimX + inset;
  const leftOuter = leftFace - 15;
  const rightOuter = rightFace + 15;
  const leverTipY = phase === "engaged" ? 109 : 120;

  return {
    bounds: { width: 480, height: 340 }, dotBudget: 2000,
    parts: [
      { id: "lever", paths: [
        poly("handlebar-grip", 26, 52, 113, 52),
        poly("lever-bracket", 107, 46, 128, 58, 133, 73),
        curved("lever-blade", p(129, 69), p(140, 81), p(158, 108), p(148, leverTipY)),
        ring("lever-pivot", 128, 69, 5),
        poly("handlebar-end", 33, 47, 33, 57),
      ] },
      { id: "cable", paths: [
        poly("cable-centerline", 148, leverTipY, 179, 94, 261, 94, 324, 129),
        poly("housing-top", 154, 110, 183, 86, 261, 86, 317, 117),
        poly("housing-end", 317, 117, 324, 129),
      ] },
      { id: "caliper", paths: [
        poly("cable-clamp", 324, 129, 320, 140, 319, 150),
        poly("left-arm", 319, 150, 296, 150, 272, 184, leftOuter, 228),
        poly("right-arm", 319, 150, 352, 150, 376, 184, rightOuter, 228),
        poly("spring-link", 296, 150, 320, 173, 352, 150),
        ring("left-arm-pivot", 296, 150, 5.5),
        ring("right-arm-pivot", 352, 150, 5.5),
        poly("left-pad-bolt", leftOuter, 228, leftFace - 7.5, 228),
        poly("right-pad-bolt", rightOuter, 228, rightFace + 7.5, 228),
      ] },
      { id: "left-pad", paths: [
        poly("pad-outline", leftOuter, 214, leftFace, 214, leftFace, 242, leftOuter, 242, leftOuter, 214),
        poly("pad-face", leftFace, C3C_CONTACT.padTop, leftFace, C3C_CONTACT.padBottom),
      ] },
      { id: "right-pad", paths: [
        poly("pad-outline", rightFace, 214, rightOuter, 214, rightOuter, 242, rightFace, 242, rightFace, 214),
        poly("pad-face", rightFace, C3C_CONTACT.padTop, rightFace, C3C_CONTACT.padBottom),
      ] },
      { id: "wheel-rim", paths: [
        poly("rim-left-sidewall", C3C_CONTACT.leftRimX, 213, C3C_CONTACT.leftRimX, 330),
        poly("rim-right-sidewall", C3C_CONTACT.rightRimX, 213, C3C_CONTACT.rightRimX, 330),
        poly("rim-upper-bridge", 312, 249, 338, 249),
        poly("rim-lower-bridge", 312, 315, 338, 315),
        poly("rim-well", 318, 257, 325, 262, 332, 257),
        poly("spoke-center", 325, 265, 325, 329),
      ] },
      { id: "tire", paths: [
        curved("tire-tread-cap", p(304, 205), p(299, 161), p(350, 161), p(346, 205)),
        poly("tire-bead-left", 304, 205, 315, 213, 315, 219),
        poly("tire-bead-right", 346, 205, 335, 213, 335, 219),
        curved("tread-highlight", p(313, 183), p(319, 178), p(332, 178), p(338, 183), 20),
      ] },
    ],
    relations: [
      { from: "lever", to: "cable", kind: "connected_to", fromAnchor: p(148, leverTipY), toAnchor: p(148, leverTipY), maxGap: 0.01 },
      { from: "cable", to: "caliper", kind: "transmits_force_to", fromAnchor: p(324, 129), toAnchor: p(324, 129), maxGap: 0.01 },
      { from: "caliper", to: "left-pad", kind: "connected_to", fromAnchor: p(leftOuter, 228), toAnchor: p(leftOuter, 228), maxGap: 0.01 },
      { from: "caliper", to: "right-pad", kind: "connected_to", fromAnchor: p(rightOuter, 228), toAnchor: p(rightOuter, 228), maxGap: 0.01 },
      ...(phase === "engaged" ? [
        { from: "left-pad", to: "wheel-rim", kind: "contacts" as const, fromAnchor: p(leftFace, 228), toAnchor: p(312, 228), maxGap: 0.01 },
        { from: "right-pad", to: "wheel-rim", kind: "contacts" as const, fromAnchor: p(rightFace, 228), toAnchor: p(338, 228), maxGap: 0.01 },
      ] : []),
    ],
    steps: [
      { partId: "lever" }, { partId: "cable" }, { partId: "caliper" },
      { partId: "left-pad" }, { partId: "right-pad" }, { partId: "wheel-rim" },
    ],
  };
}

/**
 * Check actual geometry, not just the relation anchors supplied by a planner.
 * Calibrated solely for this curated frontal benchmark, not generic AI approval.
 */
export function inspectC3CPadRimContacts(plan: Plan): ReadonlyArray<{
  side: BrakeSide; horizontalGap: number; verticalOverlap: number;
}> {
  const path = (partId: string, segmentId: string): readonly Point[] => {
    const segment = plan.parts.find(part => part.id === partId)
      ?.paths.find(s => s.id === segmentId);
    if (!segment || segment.points.length !== 2 ||
        segment.points.some(q => !Number.isFinite(q.x) || !Number.isFinite(q.y))) {
      throw new Error("Missing or invalid curated contact segment");
    }
    return segment.points;
  };
  return (["left", "right"] as const).map(side => {
    const face = path(`${side}-pad`, "pad-face");
    const wall = path("wheel-rim", `rim-${side}-sidewall`);
    if (Math.abs(face[0].x-face[1].x)>1e-9 || Math.abs(wall[0].x-wall[1].x)>1e-9) {
      throw new Error("Contact reference needs vertical surfaces");
    }
    const minY = Math.max(Math.min(face[0].y, face[1].y), Math.min(wall[0].y, wall[1].y));
    const maxY = Math.min(Math.max(face[0].y, face[1].y), Math.max(wall[0].y, wall[1].y));
    return { side, horizontalGap: Math.abs(face[0].x-wall[0].x), verticalOverlap: Math.max(0,maxY-minY) };
  });
}

export const rimBrakeC3CReleased = createRimBrakeC3CReference("released");
export const rimBrakeC3CEngaged = createRimBrakeC3CReference("engaged");
