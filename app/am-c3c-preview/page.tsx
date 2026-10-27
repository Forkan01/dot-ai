import type { Metadata } from "next";
import Link from "next/link";
import AmC3CBrakeComparison from "@/components/AmC3CBrakeComparison";

/** C3C read-only, offline review route; existing AM-A/AM-B and C3B remain unchanged. */
export const metadata: Metadata = {
  title: "DOT AI — C3C Mechanical Geometry Comparison (Offline)",
  description: "Compare preserved and revised hand-authored DOT rim-brake geometry with explicit pad-to-rim clearance checks.",
};

export default function AmC3CPreviewPage() {
  return (
    <main className="min-h-screen bg-[#061114] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
            DOT AI · E4-B3C-AM-C3C · Offline mechanical geometry
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Can the parts communicate the mechanism?
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            Compare the unchanged C3B reference against a revised 2D rim-brake geometry
            with aligned pads and wheel-rim sidewalls. Inspect unlabeled DOT silhouettes,
            then reveal parts. The brake detail is a frontal schematic; the lever is
            deliberately shown separately and not to scale.
          </p>
        </header>
        <AmC3CBrakeComparison/>
        <footer className="mt-7 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>Offline curated paths · No Gemini calls · No saved scene writes · Visual acceptance pending</span>
          <Link href="/am-c3-preview" className="rounded-xl border border-slate-700 px-4 py-2 text-slate-200 hover:text-emerald-200">
            Original C3B standalone review
          </Link>
        </footer>
      </div>
    </main>
  );
}
