/**
 * C5 Signature Whale — deterministic semantic DOT geometry.
 *
 * The whale is a scenic, independent particle creature behind the four main
 * morphing fish. It NEVER joins the fish→wordmark target pool: doing so would
 * compromise C4B's exact handoff and increase the critical mobile DOT budget.
 */
export type DotAliveWhalePart =
  | "body" | "outline" | "fluke" | "dorsal" | "pectoral"
  | "belly" | "eye" | "blowhole";

export interface DotAliveWhalePoint {
  readonly x: number;
  readonly y: number;
  readonly part: DotAliveWhalePart;
}
export interface DotAliveWhalePlan {
  readonly centerX: number;
  readonly centerY: number;
  readonly length: number;
  readonly points: readonly DotAliveWhalePoint[];
}
export interface DotAliveWhaleVisual {
  readonly x: number;
  readonly y: number;
  readonly opacity: number;
}

export const DOT_ALIVE_WHALE_BOUNDS = Object.freeze({
  minX: -0.70, maxX: 0.51,
  minY: -0.30, maxY: 0.32,
});

const GOLDEN = 0.6180339887498949;
const FRACTAL = 0.7548776662466927;
const fract = (n: number) => n - Math.floor(n);
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const smooth = (n: number) => {
  const t = clamp(n, 0, 1);
  return t * t * (3 - 2 * t);
};
const tri = (
  u: number, v: number,
  a: readonly [number, number],
  b: readonly [number, number],
  c: readonly [number, number],
): readonly [number, number] => {
  const r = Math.sqrt(u);
  return [
    (1 - r) * a[0] + r * (1 - v) * b[0] + r * v * c[0],
    (1 - r) * a[1] + r * (1 - v) * b[1] + r * v * c[1],
  ];
};

// Broad shoulder and rounded head (forward = +X), narrow caudal peduncle.
const whaleHalfThickness = (x: number) => {
  const rear = Math.min(1, Math.sqrt(clamp((x + 0.46) / 0.20, 0, 1)));
  const head = Math.min(1, Math.sqrt(clamp((0.50 - x) / 0.18, 0, 1)));
  return 0.176 * rear * head;
};

export function dotAliveWhaleLocalPoint(
  index: number, count: number,
): DotAliveWhalePoint {
  if (!Number.isSafeInteger(index) || !Number.isSafeInteger(count) ||
      count < 1 || index < 0 || index >= count) {
    throw new RangeError("Invalid DOT Alive whale sample index");
  }
  const share = index / count;
  const u = fract((index + 1) * GOLDEN);
  const v = fract((index + 1) * FRACTAL);
  if (share < 0.54) {
    const x = -0.46 + 0.96 * u;
    return { x, y: (2 * v - 1) * whaleHalfThickness(x), part: "body" };
  }
  if (share < 0.72) {
    const x = -0.46 + 0.96 * u;
    const sign = index % 2 === 0 ? -1 : 1;
    return { x, y: sign * whaleHalfThickness(x), part: "outline" };
  }
  if (share < 0.82) {
    // Horizontal caudal stem with separate up/down fluke lobes.
    const upper = index % 2 === 0;
    const p = upper
      ? tri(u, v, [-0.42, 0], [-0.70, -0.24], [-0.57, -0.022])
      : tri(u, v, [-0.42, 0], [-0.70, 0.24], [-0.57, 0.022]);
    return { x: p[0], y: p[1], part: "fluke" };
  }
  if (share < 0.88) {
    const p = tri(u, v, [-0.19, -0.145], [-0.12, -0.29], [-0.005, -0.15]);
    return { x: p[0], y: p[1], part: "dorsal" };
  }
  if (share < 0.935) {
    const p = tri(u, v, [0.035, 0.105], [-0.11, 0.31], [0.18, 0.165]);
    return { x: p[0], y: p[1], part: "pectoral" };
  }
  if (share < 0.971) {
    const x = -0.12 + u * 0.47;
    return { x, y: 0.068 + 0.045 * v, part: "belly" };
  }
  if (share < 0.992) {
    const angle = u * Math.PI * 2;
    return {
      x: 0.34 + 0.016 * Math.cos(angle),
      y: -0.042 + 0.016 * Math.sin(angle),
      part: "eye",
    };
  }
  return {
    x: 0.235 + (u - 0.5) * 0.028,
    y: -0.179 - v * 0.014,
    part: "blowhole",
  };
}

export function createDotAliveSignatureWhale(
  width: number, height: number,
): DotAliveWhalePlan {
  if (![width, height].every(Number.isFinite) ||
      width < 240 || height < 360 || width > 6000 || height > 6000) {
    throw new RangeError("Unsupported DOT Alive signature whale viewport");
  }
  const mobile = width < 640;
  const length = mobile
    ? Math.min(width * 0.57, height * 0.37, 265)
    : Math.min(width * 0.29, height * 0.56, 520);
  const centerX = width * (mobile ? 0.50 : 0.52);
  const centerY = height * (mobile ? 0.207 : 0.205);
  const count = mobile
    ? Math.round(clamp(width * 0.82, 230, 310))
    : Math.round(clamp(width * 0.48, 480, 760));
  const points = Array.from({ length: count }, (_, i) => {
    const p = dotAliveWhaleLocalPoint(i, count);
    return {
      x: centerX + p.x * length,
      y: centerY + p.y * length,
      part: p.part,
    };
  });
  return { centerX, centerY, length, points };
}

/**
 * One shared whale motion frame per animation frame. The old per-point
 * formula remains numerically equivalent, but its clock and sine terms
 * are calculated once, not hundreds of times.
 */
export interface DotAliveWhaleMotionFrame {
  readonly opacity: number;
  readonly motionEnvelope: number;
  readonly tailClock: number;
  readonly flipper: number;
  readonly cruiseX: number;
  readonly cruiseY: number;
  readonly maxTail: number;
  readonly active: boolean;
}
export function dotAliveWhaleMotionFrame(
  plan: Pick<DotAliveWhalePlan, "centerX" | "centerY" | "length">,
  schoolElapsedMs: number,
  schoolDurationMs: number,
  motionEnergy = 1,
): DotAliveWhaleMotionFrame {
  if (![plan.centerX, plan.centerY, plan.length,
        schoolElapsedMs, schoolDurationMs, motionEnergy]
      .every(Number.isFinite) ||
      plan.length <= 0 || schoolElapsedMs < 0 ||
      schoolDurationMs <= 0 || motionEnergy < 0 || motionEnergy > 1) {
    throw new RangeError("Invalid DOT Alive whale animation parameters");
  }
  if (schoolElapsedMs >= schoolDurationMs) {
    return {
      opacity: 0, motionEnvelope: 0, tailClock: 0, flipper: 0,
      cruiseX: 0, cruiseY: 0, maxTail: 0, active: false,
    };
  }
  const fraction = schoolElapsedMs / schoolDurationMs;
  const opacity = smooth(schoolElapsedMs / 900) *
    smooth((schoolDurationMs - schoolElapsedMs) / 1000);
  const period = Math.sin(Math.PI * fraction) ** 2;
  const motionEnvelope = period * motionEnergy;
  return {
    opacity,
    motionEnvelope,
    tailClock: schoolElapsedMs / 730,
    flipper: Math.sin(schoolElapsedMs / 580) *
      Math.min(2.8, plan.length * 0.009) * motionEnvelope,
    cruiseX: period * Math.min(22, plan.length * 0.048) * motionEnergy,
    cruiseY: Math.sin(2 * Math.PI * fraction) *
      Math.min(3.8, plan.length * 0.008) * motionEnvelope,
    maxTail: Math.min(11, plan.length * 0.024),
    active: true,
  };
}

/** Sample one original DOT position using an already computed whale frame. */
export function dotAliveWhalePoseFromFrame(
  point: DotAliveWhalePoint,
  plan: Pick<DotAliveWhalePlan, "centerX" | "centerY" | "length">,
  frame: DotAliveWhaleMotionFrame,
): DotAliveWhaleVisual {
  if (![point.x, point.y, plan.centerX, plan.centerY, plan.length]
      .every(Number.isFinite) || plan.length <= 0) {
    throw new RangeError("Invalid DOT Alive whale point");
  }
  if (!frame.active) return { x: point.x, y: point.y, opacity: 0 };
  const rear = clamp((plan.centerX - point.x) / plan.length + 0.1, 0, 1);
  const fluke = point.part === "fluke" ? 1.4 : 1;
  const tailWave = Math.pow(rear, 1.4) * fluke *
    Math.sin(frame.tailClock + rear * 2.5) *
    frame.maxTail * frame.motionEnvelope;
  return {
    x: point.x + frame.cruiseX,
    y: point.y + tailWave +
      (point.part === "pectoral" ? frame.flipper : 0) + frame.cruiseY,
    opacity: frame.opacity,
  };
}

/** Public compatibility API for existing DOT whale geometry and tests. */
export function dotAliveWhalePose(
  point: DotAliveWhalePoint,
  plan: Pick<DotAliveWhalePlan, "centerX" | "centerY" | "length">,
  schoolElapsedMs: number,
  schoolDurationMs: number,
  motionEnergy = 1,
): DotAliveWhaleVisual {
  return dotAliveWhalePoseFromFrame(
    point, plan, dotAliveWhaleMotionFrame(
      plan, schoolElapsedMs, schoolDurationMs, motionEnergy,
    ),
  );
}
