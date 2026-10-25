import Link from "next/link";
import StudentExplore from "@/components/StudentExplore";
import AkStudentAdaptiveExplore from "@/components/AkStudentAdaptiveExplore";

/**
 * AK opt-in Explore selector.
 *
 * Keep the accepted Classic Explore tree synchronous for the older
 * renderToStaticMarkup tests (which call ExplorePage without Next route
 * props). Only the actual request-scoped searchParams resolver is async.
 */
export interface AkExploreSearchParams {
  readonly experience?: string | string[];
}
export interface AkExploreSelectorProps {
  readonly searchParams: Promise<AkExploreSearchParams>;
}

export function AkClassicExplore() {
  return (
    <>
      <StudentExplore />
      <Link href="/explore?experience=adaptive"
        aria-label="Try adaptive DOT object illustrations"
        className="fixed bottom-5 left-4 z-50 rounded-full border border-cyan-400/50 bg-[#0c2536]/95 px-4 py-2.5 text-xs font-semibold text-cyan-100 shadow-lg shadow-black/30 hover:border-cyan-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
        Try adaptive DOT objects
      </Link>
    </>
  );
}

/**
 * Next.js 16 supplies searchParams as a Promise for live route requests.
 * This server component resolves that Promise without making the exported
 * default ExplorePage async. Only the exact literal opt-in is admitted;
 * arrays, unknown variants and absent tokens continue to Classic Explore.
 */
export async function AkExplorePageSelector({searchParams}: AkExploreSelectorProps) {
  const params = await searchParams;
  if (params.experience === "adaptive") {
    return <AkStudentAdaptiveExplore />;
  }
  return <AkClassicExplore />;
}
