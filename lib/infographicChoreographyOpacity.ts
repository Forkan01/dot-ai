import type {
  InfographicChoreographyOpacity,
} from "@/lib/infographicGuideChoreography";

/**
 * T24-R3-B1 — strict, side-effect-free per-ID animation validation shared by
 * semantic DOM and Canvas adapters. A source-ordered presentation is the
 * authority: no extra, missing, repeated or malformed opacity entries.
 */
export function validatedChoreographyOpacityMap(
  input: readonly InfographicChoreographyOpacity[],
  visibleIds: readonly string[],
  label: string
): ReadonlyMap<string, number> {
  if (!Array.isArray(input) || input.length !== visibleIds.length) {
    throw new RangeError("Invalid " + label + " choreography opacity list");
  }
  const expected = new Set(visibleIds);
  if (expected.size !== visibleIds.length) {
    throw new RangeError("Duplicate semantic IDs in " + label + " presentation");
  }
  const result = new Map<string, number>();
  for (const value of input as readonly unknown[]) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new RangeError("Invalid " + label + " choreography opacity");
    }
    const entry = value as Record<string, unknown>;
    const keys = Object.keys(entry);
    if (keys.length !== 2 || !keys.includes("id") ||
        !keys.includes("opacity") ||
        typeof entry.id !== "string" ||
        !expected.has(entry.id) || result.has(entry.id) ||
        typeof entry.opacity !== "number" ||
        !Number.isFinite(entry.opacity) ||
        entry.opacity < 0 || entry.opacity > 1) {
      throw new RangeError("Invalid " + label + " choreography opacity entry");
    }
    result.set(entry.id, entry.opacity);
  }
  return result;
}

/** Undefined means the legacy R2 visual style is unchanged. */
export function validatedChoreographyFocusStrength(
  input: number | undefined
): number | undefined {
  if (input !== undefined &&
      (typeof input !== "number" ||
       !Number.isFinite(input) || input < 0 || input > 1)) {
    throw new RangeError("Invalid infographic guide focus strength");
  }
  return input;
}
