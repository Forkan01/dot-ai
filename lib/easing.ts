/**
 * Easing curves transform normalized elapsed time into normalized progress.
 * All curves stay within [0, 1] and preserve the start and end positions.
 */
export type EasingType = "linear" | "ease-in" | "ease-out" | "ease-in-out";

/**
 * Map elapsed progress to eased progress.
 * Valid finite inputs are clamped to [0, 1]; invalid inputs throw RangeError.
 * Defaults to linear to preserve the T06 transition behavior.
 */
export function applyEasing(
  progress: number,
  easing: EasingType = "linear"
): number {
  if (!Number.isFinite(progress)) {
    throw new RangeError("Easing progress must be finite");
  }

  const t = Math.max(0, Math.min(1, progress));

  switch (easing) {
    case "linear":
      return t;

    case "ease-in":
      return t * t;

    case "ease-out":
      return 1 - (1 - t) * (1 - t);

    case "ease-in-out":
      return t < 0.5
        ? 2 * t * t
        : 1 - 2 * (1 - t) * (1 - t);
  }
}
