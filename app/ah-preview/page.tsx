import type { Metadata } from "next";
import Link from "next/link";
import AhSemanticDotGallery from "@/components/AhSemanticDotGallery";

/**
 * AH static, offline-only recipe demonstration. Does not modify saved DOT
 * scenes or main Explore/Infographic routes, nor read API credentials.
 */
export const metadata: Metadata = {
  title: "DOT AI — Semantic Rendering Recipes (Offline AH)",
  description: "Explore reusable dot-built rocket, ringed planet, flower and neural network illustrations from one validated semantic recipe format.",
};

export default function AhSemanticDotRecipePreviewPage() {
  return (
    <main className="min-h-screen bg-[#061114] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
            DOT AI · E4-B3C-AH · Semantic Recipe Lab
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            From meaningful geometry to real learning objects.
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            The same DOT recipe schema constructs rocket, planet, flower, and
            neural-network illustrations. Select their individual parts to see
            how structured curves, outlines, dots and details stay connected
            to educational meaning.
          </p>
        </header>
        <AhSemanticDotGallery/>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>
            Offline curated fixtures · No Gemini calls · No scene or project writes ·
            No automatic AI-generated content
          </span>
          <Link href="/ag-preview"
            className="rounded-xl border border-slate-700 px-4 py-2 text-slate-200 hover:text-emerald-200">
            Compare earlier AG leaf styles
          </Link>
        </footer>
      </div>
    </main>
  );
}
