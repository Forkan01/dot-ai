import type { Dot } from "@/lib/dotEngine";

export interface ParticleTarget {
  x: number;
  y: number;
}

/**
 * Return a one-to-one assignment of targets to dots in their existing order.
 * The assignment minimizes the total squared Euclidean travel distance.
 *
 * The result is a new array; neither the dots nor input targets are modified.
 * Equal-length, finite-coordinate inputs are required.
 */
export function matchDotsToTargets(
  dots: readonly Dot[],
  targets: readonly ParticleTarget[]
): ParticleTarget[] {
  void dots;
  void targets;
  throw new Error("T09 particle matching implementation pending");
}
