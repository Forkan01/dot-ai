import type { Metadata } from "next";
import Link from "next/link";
import {
  acSyntheticPhotosynthesisEnvelope, previewGeminiAsDotLessons,
} from "@/lib/geminiDotOfflineBridge";
import { buildPhotosynthesisVisualStory } from "@/lib/photosynthesisDotVisuals";
import AgDotFidelityGallery from "@/components/AgDotFidelityGallery";

/**
 * AG separate offline fidelity laboratory. No edits to the actual Explore
 * renderer, saved scenes, educational text, AI adapters or native transport.
 */
export const metadata: Metadata = {
  title: "DOT AI — Adaptive Dot Fidelity (Offline AG)",
  description: "Compare topology-safe DOT skeleton, stroke and illustration renderings of one semantic learning object.",
};

export default function AgDotFidelityPreviewPage() {
  const review=previewGeminiAsDotLessons(
    acSyntheticPhotosynthesisEnvelope()
  );
  const story=buildPhotosynthesisVisualStory(review.steps);
  return (
    <main className="min-h-screen bg-[#061114] px-4 py-9 text-white sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
            DOT AI · E4-B3C-AG · Object Fidelity Lab
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            A clearer shape. Still made from dots.
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            Explore the evolution from sparse points to refined 2D educational
            illustrations. Each rendition uses explicit, editable-in-principle
            geometry—not a generated image.
          </p>
        </header>
        <AgDotFidelityGallery story={story}/>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>
            Deterministic offline rendering · Synthetic first-trial educational text ·
            No new Gemini request, saved project changes, or live AI
          </span>
          <Link href="/af-preview"
            className="rounded-xl border border-slate-700 px-4 py-2 text-slate-300 hover:text-emerald-200">
            Return to AF Explore prototype
          </Link>
        </footer>
      </div>
    </main>
  );
}
