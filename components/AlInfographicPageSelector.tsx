import Link from "next/link";
import StudentInfographic from "@/components/StudentInfographic";
import AlStudentSemanticInfographic from "@/components/AlStudentSemanticInfographic";

/**
 * Preserve the original T24/T25 infographic canvas and controls unchanged.
 * Older SSR tests may directly render InfographicPage synchronously.
 * Resolve the Next.js 16 request-specific searchParams only in the
 * async child, exactly as AK's corrected Explore compatibility boundary.
 */
export interface AlInfographicSelectorProps {
  readonly searchParams: Promise<{
    readonly experience?: string | string[];
  }>;
}

export function AlClassicInfographic() {
  return (
    <>
      <StudentInfographic />
      <Link href="/infographic?experience=semantic"
        aria-label="Try semantic DOT infographics"
        className="fixed bottom-5 left-4 z-50 rounded-full border border-cyan-400/50 bg-[#0c2536]/95 px-4 py-2.5 text-xs font-semibold text-cyan-100 shadow-lg shadow-black/30 hover:border-cyan-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
        Try semantic DOT infographics
      </Link>
    </>
  );
}

export async function AlInfographicPageSelector({
  searchParams,
}: AlInfographicSelectorProps) {
  const query = await searchParams;
  return query.experience === "semantic"
    ? <AlStudentSemanticInfographic />
    : <AlClassicInfographic />;
}
