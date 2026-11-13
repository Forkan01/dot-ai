import type { JSX } from "react";
import StudentNavigation from "@/components/StudentNavigation";
import InfographicLivePreview from "@/components/InfographicLivePreview";

/** T25 student learning surface reuses all T24 guides and two canvas layers. */
export default function StudentInfographic({
  embedded = false,
}: { readonly embedded?: boolean } = {}): JSX.Element {
  return (
    <main aria-label="DOT student infographic page"
      className="relative h-[100dvh] min-h-[570px] w-full overflow-hidden bg-[#07101e] text-white">
      <div className="absolute inset-0">
        <InfographicLivePreview variant="student" />
      </div>
      {!embedded && <StudentNavigation active="infographic" />}
    </main>
  );
}
