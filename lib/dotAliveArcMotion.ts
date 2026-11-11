import type { DotTransition } from "./dotTransition";

/**
 * Renders a small, deterministic curved drift on top of DOT's existing eased
 * target transition. Call AFTER updateDotTransition: its absolute sampling
 * replaces the offset on every frame, so no offset accumulation is possible.
 * The arc is exactly zero at start and completion.
 */
export function applyDotAliveArcMotion(
  transition: DotTransition,
  nowMs: number,
  amplitudePx: number,
): void {
  if (!Number.isFinite(nowMs) || !Number.isFinite(amplitudePx) ||
      amplitudePx < 0 || amplitudePx > 32) {
    throw new RangeError("Invalid DOT Alive motion parameters");
  }
  const elapsed = nowMs - transition.startTimeMs;
  const t = transition.durationMs > 0
    ? Math.max(0, Math.min(1, elapsed / transition.durationMs))
    : 1;
  if (t <= 0 || t >= 1 || amplitudePx === 0) return;
  // Zero offset AND zero velocity at the ends; no snap at the phase change.
  const envelope = Math.sin(Math.PI * t) ** 2;
  for (let i = 0; i < transition.dots.length; i++) {
    const start = transition.starts[i];
    const target = transition.targets[i];
    const dx = target.x - start.x;
    const dy = target.y - start.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1) continue;
    const direction = i % 2 === 0 ? 1 : -1;
    const offset = amplitudePx * envelope * direction *
      Math.min(1, distance / 160) * (0.6 + (i % 5) * 0.09);
    transition.dots[i].x += (-dy / distance) * offset;
    transition.dots[i].y += (dx / distance) * offset;
  }
}
