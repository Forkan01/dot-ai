import type { Metadata } from "next";
import Link from "next/link";
import {
  acSyntheticPhotosynthesisEnvelope,
  previewGeminiAsDotLessons,
} from "@/lib/geminiDotOfflineBridge";
import { buildPhotosynthesisVisualStory } from "@/lib/photosynthesisDotVisuals";
import AfGuidedObjectFocus from "@/components/AfGuidedObjectFocus";
import "./af-preview.css";

/**
 * E4-B3C-AF isolated guided object focus prototype. Offline accepted AC
 * synthetic explanation and AD authored DOT geometry only; no network,
 * credential, persistent scene change or new provider authorization.
 */
export const metadata: Metadata = {
  title: "DOT AI — Deep Object Explore (Offline AF)",
  description: "Zoom toward DOT visual objects, examine original particles and navigate their relationships.",
};

export default function AfGuidedObjectFocusPreviewPage() {
  const review = previewGeminiAsDotLessons(
    acSyntheticPhotosynthesisEnvelope()
  );
  const story = buildPhotosynthesisVisualStory(review.steps);
  return (
    <main className="af-view min-h-screen bg-[#061013] px-4 py-8 text-white sm:px-6 sm:py-10">
      <div className="mx-auto max-w-[1540px]">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
              DOT AI · E4-B3C-AF · Offline guided object focus
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Look closer. Follow the dots.
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
              Select a part of the photosynthesis scene, zoom into its
              dot-built shape, inspect deeper scientific concepts, and follow
              connected objects through a guided visual journey.
            </p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs font-semibold text-slate-300">
            Offline fixture · No new API calls
          </span>
        </header>
        <AfGuidedObjectFocus story={story}/>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 text-xs leading-5 text-slate-400">
          <span>
            Educational concept visualization · Not a molecular simulation ·
            No scene writes, persistence, or Gemini traffic
          </span>
          <div className="flex flex-wrap gap-2">
            <Link href="/ae-preview" className="rounded-lg border border-slate-700 px-3 py-2 hover:text-emerald-200">
              Previous AE inspector
            </Link>
            <Link href="/ad-preview" className="rounded-lg border border-slate-700 px-3 py-2 hover:text-emerald-200">
              Guided AD stages
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
