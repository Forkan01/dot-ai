import type { Dot } from "@/lib/dotEngine";

export interface ParticleTarget {
  x: number;
  y: number;
}

/**
 * Return a one-to-one assignment of targets to dots in their existing order.
 * Minimizes the sum of squared Euclidean distances using the Hungarian
 * assignment algorithm (O(n^3)); suitable for the current 100-dot demo.
 *
 * The result is a new array; neither dots nor input targets are modified.
 * Equal-length, finite-coordinate inputs are required.
 */
export function matchDotsToTargets(
  dots: readonly Dot[],
  targets: readonly ParticleTarget[]
): ParticleTarget[] {
  const count = dots.length;

  if (count !== targets.length) {
    throw new RangeError("Dot and target counts must match");
  }

  for (const dot of dots) {
    if (!Number.isFinite(dot.x) || !Number.isFinite(dot.y)) {
      throw new RangeError("Dot positions must be finite");
    }
  }

  for (const target of targets) {
    if (!Number.isFinite(target.x) || !Number.isFinite(target.y)) {
      throw new RangeError("Target positions must be finite");
    }
  }

  if (count === 0) {
    return [];
  }

  const costs = dots.map((dot) =>
    targets.map((target) => {
      const dx = dot.x - target.x;
      const dy = dot.y - target.y;
      const cost = dx * dx + dy * dy;

      if (!Number.isFinite(cost)) {
        throw new RangeError("Squared travel distance must be finite");
      }

      return cost;
    })
  );

  // Hungarian algorithm with one-based indices and deterministic tie-breaking.
  // p[j] is the dot assigned to target column j; column 0 is a sentinel.
  const rowPotential = Array<number>(count + 1).fill(0);
  const columnPotential = Array<number>(count + 1).fill(0);
  const p = Array<number>(count + 1).fill(0);
  const previousColumn = Array<number>(count + 1).fill(0);

  for (let row = 1; row <= count; row++) {
    p[0] = row;
    let column = 0;

    const minReducedCost = Array<number>(count + 1).fill(Infinity);
    const visited = Array<boolean>(count + 1).fill(false);

    do {
      visited[column] = true;
      const currentRow = p[column];
      let bestDelta = Infinity;
      let nextColumn = 0;

      for (let candidate = 1; candidate <= count; candidate++) {
        if (visited[candidate]) continue;

        const reducedCost =
          costs[currentRow - 1][candidate - 1] -
          rowPotential[currentRow] -
          columnPotential[candidate];

        if (reducedCost < minReducedCost[candidate]) {
          minReducedCost[candidate] = reducedCost;
          previousColumn[candidate] = column;
        }

        // Strict comparisons preserve stable first-index tie-breaking.
        if (minReducedCost[candidate] < bestDelta) {
          bestDelta = minReducedCost[candidate];
          nextColumn = candidate;
        }
      }

      for (let candidate = 0; candidate <= count; candidate++) {
        if (visited[candidate]) {
          rowPotential[p[candidate]] += bestDelta;
          columnPotential[candidate] -= bestDelta;
        } else {
          minReducedCost[candidate] -= bestDelta;
        }
      }

      column = nextColumn;
    } while (p[column] !== 0);

    // Reverse the augmenting path to complete the one-to-one assignment.
    do {
      const candidate = previousColumn[column];
      p[column] = p[candidate];
      column = candidate;
    } while (column !== 0);
  }

  const matched: ParticleTarget[] = new Array(count);

  for (let column = 1; column <= count; column++) {
    const target = targets[column - 1];
    matched[p[column] - 1] = { x: target.x, y: target.y };
  }

  return matched;
}
