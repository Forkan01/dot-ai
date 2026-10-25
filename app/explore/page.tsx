import Link from "next/link";
import StudentExplore from "@/components/StudentExplore";
import AkStudentAdaptiveExplore from "@/components/AkStudentAdaptiveExplore";
import "./ak-explore.css";

/**
 * AK is opt-in and lives on the real /explore route. Classic mode remains
 * the exact accepted StudentExplore component, untouched.
 * A literal allowlisted parameter selects the curated offline renderer.
 */
interface ExplorePageProps {
  readonly searchParams: Promise<{ readonly experience?: string | string[] }>;
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const params = await searchParams;
  if (params.experience === "adaptive") {
    return <AkStudentAdaptiveExplore />;
  }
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
