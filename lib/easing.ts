/**
 * Easing curves transform normalized elapsed time into normalized progress.
 * The functions will be implemented after the T07 tests are verified.
 */
export type EasingType = "linear" | "ease-in" | "ease-out" | "ease-in-out";

/**
 * Map elapsed progress to eased progress.
 * Valid finite inputs are clamped to [0, 1]; invalid inputs throw RangeError.
 */
export function applyEasing(
  progress: number,
  easing: EasingType = "linear"
): number {
  void progress;
  void easing;
  throw new Error("T07 easing implementation pending");
}
