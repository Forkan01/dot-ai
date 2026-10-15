import type { JSX } from "react";

export interface StudentNavigationProps {
  readonly active: "home" | "explore" | "infographic";
}

/** T25-A1 RED: navigation DOM placeholder; existing DOT navigation is untouched. */
export default function StudentNavigation({ active }: StudentNavigationProps): JSX.Element | null {
  void active;
  return null;
}
