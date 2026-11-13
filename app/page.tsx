import StudentHome from "@/components/StudentHome";
import DotAlivePreview from "@/components/DotAlivePreview";
import { dotAliveHomeMode } from "@/lib/dotAliveHomeRelease";

/**
 * C6 rollout: exercise the verified aquarium as the local homepage, while
 * retaining StudentHome as the default production fallback.
 *
 * Production launch requires explicit DOT_ALIVE_HOME_ENABLED=true at build.
 * Use DOT_ALIVE_HOME_ENABLED=false to roll back without removing any routes.
 * This is a homepage view switch, not authorization for remote model calls.
 */
export default function Home() {
  const mode = dotAliveHomeMode(
    process.env.NODE_ENV ?? "",
    process.env.DOT_ALIVE_HOME_ENABLED,
  );
  return mode === "alive"
    ? <DotAlivePreview mode="home" />
    : <StudentHome />;
}
