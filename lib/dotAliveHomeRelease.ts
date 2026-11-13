/**
 * C6: reversible, server-only homepage switch.
 *
 * The aquarium is enabled for local development QA by default.
 * Production and test builds preserve StudentHome unless explicitly opted in.
 * This flag does not authenticate anyone, permit AI routes or bypass the
 * production ban on /alive-preview.
 */
export type DotAliveHomeMode = "alive" | "student";

export function dotAliveHomeMode(
  environment: string,
  enabled: string | undefined,
): DotAliveHomeMode {
  if (enabled === "false") return "student";
  if (enabled === "true") return "alive";
  // Do not mistake an unrecognized deployment flag for launch approval.
  return environment === "development" ? "alive" : "student";
}
