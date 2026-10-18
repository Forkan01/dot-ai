import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";

export interface ExploreLessonFixtureInfo {
  readonly id: string;
  readonly title: string;
}

/** Intentionally RED: future offline curated fixtures must be validated. */
export function getExploreLessonFixture(id: string): ExploreLessonV1 | null {
  void id;
  return null;
}

/** Intentionally RED: the offline topic catalog is not implemented. */
export function listExploreLessonFixtures(): readonly ExploreLessonFixtureInfo[] {
  return [];
}
