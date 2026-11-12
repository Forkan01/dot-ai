import type { AliveFish, AlivePoint } from "./dotAliveScene";

/**
 * Deterministic, gently articulated fish swimming. The underlying DOT target
 * graph never moves; only its rendered school pose changes. This keeps
 * fish↔wordmark transitions and responsive rebasing deterministic.
 */
export function dotAliveSwimOffset(
  point: AlivePoint,
  fish: AliveFish,
  elapsedMs: number,
  strength = 1,
): { x: number; y: number } {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 ||
      !Number.isFinite(strength) || strength < 0 || strength > 1 ||
      !Number.isFinite(fish.length) || fish.length <= 0) {
    throw new RangeError("Invalid DOT Alive swimming parameters");
  }
  if (strength === 0) return { x: 0, y: 0 };

  const id = point.fish;
  const t = elapsedMs / 1000;
  const base = t * 0.85 + id * 1.73;
  // Different fish cruise gently at different speeds.
  const swayX = Math.sin(base) * Math.min(7, fish.length * 0.032);
  const swayY = Math.sin(t * (0.57 + 0.09 * id) + id * 2.2) *
    Math.min(5, fish.length * 0.023);

  // Distance from the shoulder toward the tail: a natural flexible hinge.
  const rear = Math.min(1, Math.max(
    0, (fish.x - point.x) * fish.direction / fish.length + 0.09,
  ));
  const bend = Math.pow(rear, 1.55) *
    Math.sin(t * (3.1 + id * 0.14) + rear * 2.1 + id) *
    Math.min(17, fish.length * 0.095);
  // Dorsal and ventral fins flutter with slightly separated phases,
  // rather than opening and closing in perfect mechanical synchrony.
  const fin = point.part === "fin"
    ? Math.sin(
      t * (3.5 + id * 0.13) + id * 2.5 +
      (point.y < fish.y ? 0 : 1.35),
    ) * Math.min(3.8, fish.length * 0.023)
    : 0;
  // A smaller traveling wave joins the shoulder to the caudal tail.
  const bodyWave = rear * Math.sin(
    t * (2.4 + id * 0.12) - rear * 2.8 + id * 0.4,
  ) * Math.min(2.2, fish.length * 0.011);
  const tail = point.part === "tail" ? 1.25 : 1;
  const eye = point.part === "eye" || point.part === "pupil" ? 0.5 : 1;

  return {
    x: strength * (swayX + 0.15 * rear * bend * fish.direction),
    y: strength * (swayY + bend * tail * eye + bodyWave + fin),
  };
}

/**
 * Smoothly fade motion in at the beginning and OUT before the gather starts.
 * The DOT target transition therefore starts from an almost motionless,
 * recognizable fish rather than a suddenly jumping tail.
 */
export function dotAliveSwimEnvelope(
  schoolElapsedMs: number, schoolDurationMs: number,
): number {
  if (!Number.isFinite(schoolElapsedMs) ||
      !Number.isFinite(schoolDurationMs) || schoolDurationMs <= 0) {
    throw new RangeError("Invalid DOT Alive swim envelope");
  }
  const smooth = (v: number) => {
    const t = Math.max(0, Math.min(1, v));
    return t * t * (3 - 2 * t);
  };
  const enter = smooth(schoolElapsedMs / 500);
  const leave = smooth((schoolDurationMs - schoolElapsedMs) / 750);
  return enter * leave;
}
