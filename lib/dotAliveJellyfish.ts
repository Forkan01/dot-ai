/**
 * DOT Alive C5B — authored bioluminescent jellyfish, made entirely of DOTs.
 *
 * Jellyfish are decorative, independent animals. They NEVER enter the C4B
 * fish-to-wordmark morph pool and never allocate dots inside a frame callback.
 */
export type DotAliveJellyPart =
  | "bell" | "outline" | "rim" | "oral-arm" | "tentacle" | "glint";

export interface DotAliveJellyPoint {
  readonly x: number;
  readonly y: number;
  readonly part: DotAliveJellyPart;
  readonly strand: number;
}
export interface DotAliveJellyPlan {
  readonly id: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly size: number;
  readonly points: readonly DotAliveJellyPoint[];
}
export interface DotAliveJellyPose {
  readonly x: number;
  readonly y: number;
  /** 0 at the start/end of SCHOOL, nonzero only while swimming. */
  readonly opacity: number;
}
export const DOT_ALIVE_JELLY_EXTENTS = Object.freeze({
  minX: -0.49, maxX: 0.49, minY: -0.38, maxY: 0.96,
});

const GOLD = 0.6180339887498949;
const PLASTIC = 0.7548776662466927;
const fract = (n: number) => n - Math.floor(n);
const clamp = (n: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, n));
const smooth = (n: number) => {
  const t = clamp(n, 0, 1);
  return t * t * (3 - 2 * t);
};

export function dotAliveJellyLocalPoint(
  index: number, count: number,
): DotAliveJellyPoint {
  if (!Number.isSafeInteger(index) || !Number.isSafeInteger(count) ||
      index < 0 || count < 1 || index >= count) {
    throw new RangeError("Invalid DOT Alive jellyfish sample");
  }
  const share = index / count;
  const u = fract((index + 1) * GOLD);
  const v = fract((index + 1) * PLASTIC);
  const angle = Math.PI * u;
  if (share < 0.34) {
    const x = (2 * u - 1) * 0.455;
    const domeY = -0.34 * Math.sqrt(Math.max(
      0, 1 - (x / 0.47) ** 2,
    ));
    return {
      x, y: domeY + (-0.016 - domeY) * v,
      part: "bell", strand: -1,
    };
  }
  if (share < 0.52) {
    return {
      x: 0.463 * Math.cos(angle),
      y: -0.335 * Math.sin(angle),
      part: "outline", strand: -1,
    };
  }
  if (share < 0.62) {
    const x = (u * 2 - 1) * 0.455;
    return {
      x, y: 0.012 + 0.021 * Math.cos(u * Math.PI * 8),
      part: "rim", strand: -1,
    };
  }
  if (share < 0.75) {
    const arm = index % 4;
    const start = (arm - 1.5) * 0.046;
    const depth = v;
    return {
      x: start + Math.sin(depth * 9.4 + arm) * (0.018 + 0.045 * depth),
      y: 0.024 + depth * (0.40 + arm * 0.035),
      part: "oral-arm", strand: arm,
    };
  }
  if (share < 0.97) {
    const strand = index % 7;
    const depth = v;
    const reach = 0.62 + (strand % 3) * 0.125;
    return {
      x: (strand - 3) * 0.115 +
        0.044 * depth * Math.sin(depth * 8 + strand * 0.84),
      y: 0.027 + depth * reach,
      part: "tentacle", strand,
    };
  }
  return {
    x: (u - 0.5) * 0.36,
    y: -0.17 - v * 0.07,
    part: "glint", strand: -1,
  };
}

export function createDotAliveJellyfish(
  width: number, height: number,
): DotAliveJellyPlan[] {
  if (![width, height].every(Number.isFinite) ||
      width < 240 || height < 360 || width > 6000 || height > 6000) {
    throw new RangeError("Unsupported DOT Alive jellyfish viewport");
  }
  const mobile = width < 640;
  const size = Math.min(
    width * (mobile ? 0.165 : 0.125),
    height * (mobile ? 0.16 : 0.22),
    mobile ? 82 : 174,
  );
  const locations = mobile
    ? [{ x: 0.145, y: 0.455, scale: 1 }]
    : [
      { x: 0.105, y: 0.455, scale: 1 },
      { x: 0.91, y: 0.415, scale: 0.68 },
    ];
  return locations.map((location, id) => {
    const localSize = size * location.scale;
    const count = mobile ? 156 : id === 0 ? 346 : 212;
    const centerX = width * location.x;
    const centerY = height * location.y;
    const points = Array.from({ length: count }, (_, i) => {
      const p = dotAliveJellyLocalPoint(i, count);
      return {
        x: centerX + p.x * localSize,
        y: centerY + p.y * localSize,
        part: p.part,
        strand: p.strand,
      };
    });
    return { id, centerX, centerY, size: localSize, points };
  });
}

/**
 * Precompute common sine and envelope terms once per jellyfish per frame.
 * Every DOT still uses the same absolute-time pose equations.
 */
export interface DotAliveJellyMotionFrame {
  readonly opacity: number;
  readonly active: boolean;
  readonly motionEnabled: boolean;
  readonly motionEnvelope: number;
  readonly clock: number;
  readonly pulse: number;
  readonly swayLimit: number;
  readonly rise: number;
  readonly cruiseX: number;
}
export function dotAliveJellyMotionFrame(
  plan: Pick<DotAliveJellyPlan, "id" | "centerX" | "centerY" | "size">,
  schoolTimeMs: number,
  schoolDurationMs: number,
  energy = 1,
): DotAliveJellyMotionFrame {
  if (![plan.centerX, plan.centerY, plan.size,
        schoolTimeMs, schoolDurationMs, energy].every(Number.isFinite) ||
      !Number.isSafeInteger(plan.id) || plan.id < 0 ||
      plan.size <= 0 || schoolTimeMs < 0 || schoolDurationMs <= 0 ||
      energy < 0 || energy > 1) {
    throw new RangeError("Invalid DOT Alive jellyfish motion");
  }
  const active = schoolTimeMs > 0 && schoolTimeMs < schoolDurationMs;
  const progress = active ? schoolTimeMs / schoolDurationMs : 0;
  const opacity = active
    ? smooth(schoolTimeMs / 850) *
      smooth((schoolDurationMs - schoolTimeMs) / 1100)
    : 0;
  const period = active ? Math.sin(Math.PI * progress) ** 2 : 0;
  const motionEnvelope = period * energy;
  return {
    opacity,
    active,
    motionEnabled: active && energy > 0,
    motionEnvelope,
    clock: schoolTimeMs / 1000,
    pulse: active ? Math.sin(schoolTimeMs / 1000 * 2.05 + plan.id * 1.37) : 0,
    swayLimit: Math.min(7.5, plan.size * 0.063),
    rise: -period * Math.min(7.5, plan.size * 0.061) * energy,
    cruiseX: period * (plan.id === 0 ? 5 : -4) * energy,
  };
}

export function dotAliveJellyPoseFromFrame(
  point: DotAliveJellyPoint,
  plan: Pick<DotAliveJellyPlan, "id" | "centerX" | "centerY" | "size">,
  frame: DotAliveJellyMotionFrame,
): DotAliveJellyPose {
  if (![point.x, point.y, plan.centerX, plan.centerY, plan.size]
      .every(Number.isFinite) || plan.size <= 0) {
    throw new RangeError("Invalid DOT Alive jellyfish point");
  }
  if (!frame.motionEnabled) {
    return { x: point.x, y: point.y, opacity: frame.opacity };
  }
  const localX = point.x - plan.centerX;
  const localY = point.y - plan.centerY;
  const isBell = point.part === "bell" ||
    point.part === "outline" || point.part === "rim" ||
    point.part === "glint";
  const depth = clamp(localY / (plan.size * 0.94), 0, 1);
  const expansion = isBell
    ? 1 - 0.058 * frame.pulse * frame.motionEnvelope : 1;
  const sway = isBell ? 0 :
    Math.sin(frame.clock * 1.18 + depth * 5.9 +
      point.strand * 0.76 + plan.id) *
    frame.swayLimit * depth * frame.motionEnvelope;
  return {
    x: plan.centerX + localX * expansion + sway + frame.cruiseX,
    y: point.y + frame.rise +
      (isBell ? localY * 0.028 * frame.pulse * frame.motionEnvelope : 0),
    opacity: frame.opacity,
  };
}

/** Compatibility wrapper for all existing geometry and animation callers. */
export function dotAliveJellyPose(
  point: DotAliveJellyPoint,
  plan: Pick<DotAliveJellyPlan, "id" | "centerX" | "centerY" | "size">,
  schoolTimeMs: number,
  schoolDurationMs: number,
  energy = 1,
): DotAliveJellyPose {
  return dotAliveJellyPoseFromFrame(
    point, plan, dotAliveJellyMotionFrame(
      plan, schoolTimeMs, schoolDurationMs, energy,
    ),
  );
}
