import type { Metadata } from "next";
import Link from "next/link";
import AmC3BrakeVisualReview from "@/components/AmC3BrakeVisualReview";

/** Isolated read-only C3 visual review. Never mounts Gemini or modifies saved scenes. */
export const metadata: Metadata = {
  title: "DOT AI — C3 Rim-Brake Visual Review (Offline)",
  description: "Inspect hand-authored DOT semantic brake geometry, isolated from AI generation and production lessons.",
};

export default function AmC3PreviewPage() {
  return (
    <main className="min-h-screen bg-[#061114] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
            DOT AI · E4-B3C-AM-C3 · Offline geometry review
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Recognizable brake or just a set of shapes?
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            Assess the authored reference without labels first; then reveal and inspect the
            individual DOT parts. This is a simplified cable-actuated bicycle rim-brake
            schematic with an inset lever, not a mechanically validated illustration.
          </p>
        </header>
        <AmC3BrakeVisualReview />
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>Read-only offline authored DOT paths · No Gemini requests · No saved scene changes</span>
          <Link href="/am-preview" className="rounded-xl border border-slate-700 px-4 py-2 text-slate-200 hover:text-emerald-200">
            Return to original AM preview
          </Link>
        </footer>
      </div>
    </main>
  );
}
