import type { Metadata } from "next";
import Link from "next/link";
import AjDotPerformanceLab from "@/components/AjDotPerformanceLab";
import "./aj-preview.css";

/**
 * AJ isolated offline density and performance experiment.
 * Does not change existing Explore / Infographic engines or Gemini transport.
 */
export const metadata: Metadata = {
  title: "DOT AI — Adaptive DOT Density Lab (Offline AJ)",
  description: "Compare curvature-aware, point-budgeted DOT illustrations across mobile and desktop profiles with stable camera transitions.",
};

export default function AjDotPerformancePage() {
  return (
    <main className="aj-preview min-h-screen bg-[#061114] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
            DOT AI · E4-B3C-AJ · Density and Performance
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Sharper contours. Fewer unnecessary dots.
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            Explore four authored learning objects with nested DOT detail,
            curvature-aware sampling, device budgets, and more precise object
            highlighting. This experiment remains offline and read-only.
          </p>
        </header>
        <AjDotPerformanceLab/>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>
            No new Gemini requests · No saves · No modification to the
            existing DOT student workspace
          </span>
          <Link href="/ai-preview"
            className="rounded-xl border border-slate-700 px-4 py-2 hover:text-emerald-200">
            Previous AI camera-aware prototype
          </Link>
        </footer>
      </div>
    </main>
  );
}
