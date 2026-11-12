import type { AliveFish } from "./dotAliveScene";
import { DOT_ALIVE_FISH_EXTENTS } from "./dotAliveFishAnatomy";
import { dotAliveSwimEnvelope } from "./dotAliveFishMotion";

export interface DotAliveCruiseOffset {
  readonly x: number;
  readonly y: number;
}

const finitePositive = (n: number): boolean => Number.isFinite(n) && n > 0;

/**
 * Deterministic forward cruise during SCHOOL. The four larger fish move
 * together with their own particle bodies, instead of staying anchored.
 *
 * The path has zero displacement AND zero velocity at both ends. Thus the
 * fish→letter and letter→fish transitions still begin/end at the canonical
 * DOT targets. Nothing is written back to the DOT engine or its target graph.
 */
export function dotAliveCruiseOffset(
  fish: AliveFish,
  index: number,
  elapsedMs: number,
  schoolDurationMs: number,
  viewportWidth: number,
  viewportHeight: number,
  energy = 1,
): DotAliveCruiseOffset {
  if (![elapsedMs, schoolDurationMs, viewportWidth, viewportHeight, energy]
      .every(Number.isFinite) || elapsedMs < 0 ||
      !finitePositive(schoolDurationMs) ||
      !finitePositive(viewportWidth) || !finitePositive(viewportHeight) ||
      !Number.isSafeInteger(index) || index < 0 ||
      energy < 0 || energy > 1 ||
      !finitePositive(fish.length) ||
      !Number.isFinite(fish.x) || !Number.isFinite(fish.y) ||
      (fish.direction !== 1 && fish.direction !== -1)) {
    throw new RangeError("Invalid DOT Alive cruise geometry or time");
  }
  if (energy === 0 || elapsedMs === 0 || elapsedMs >= schoolDurationMs) {
    return { x: 0, y: 0 };
  }

  const fraction = elapsedMs / schoolDurationMs;
  const ease = Math.sin(Math.PI * fraction) ** 2;
  const envelope = dotAliveSwimEnvelope(elapsedMs, schoolDurationMs);
  const amount = energy * ease * envelope;

  // Center margins are calculated from semantic fish bounding coordinates,
  // not just the head. All four fish must remain inside the canvas.
  const minX = fish.x + (fish.direction > 0
    ? DOT_ALIVE_FISH_EXTENTS.minX : -DOT_ALIVE_FISH_EXTENTS.maxX) * fish.length;
  const maxX = fish.x + (fish.direction > 0
    ? DOT_ALIVE_FISH_EXTENTS.maxX : -DOT_ALIVE_FISH_EXTENTS.minX) * fish.length;
  const roomForward = fish.direction > 0
    ? viewportWidth - maxX : minX;
  const maxXTravel = Math.min(
    viewportWidth < 640 ? 26 : 52,
    fish.length * 0.23,
    Math.max(0, roomForward - 9),
  );

  const minY = fish.y + DOT_ALIVE_FISH_EXTENTS.minY * fish.length;
  const maxY = fish.y + DOT_ALIVE_FISH_EXTENTS.maxY * fish.length;
  // Avoid top chrome and, especially, the lower prompt overlay.
  const yRoom = Math.max(0, Math.min(
    minY - viewportHeight * 0.12,
    viewportHeight * 0.75 - maxY,
  ));
  const yTravel = Math.min(viewportWidth < 640 ? 7 : 12, yRoom * 0.65);

  return {
    x: fish.direction * maxXTravel * amount *
      (0.83 + 0.17 * Math.sin(fraction * Math.PI * 2 + index * 1.31)),
    y: yTravel * amount *
      Math.sin(fraction * Math.PI * 1.65 + index * 1.89),
  };
}
