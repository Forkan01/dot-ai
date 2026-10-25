import type { Metadata } from "next";
import Link from "next/link";
import {
  acSyntheticPhotosynthesisEnvelope,
  previewGeminiAsDotLessons,
} from "@/lib/geminiDotOfflineBridge";
import { buildPhotosynthesisVisualStory } from "@/lib/photosynthesisDotVisuals";
import AeObjectLearningExperience from "@/components/AeObjectLearningExperience";
import "./ae-preview.css";

/**
 * E4-B3C-AE isolated Explore object-inspection pilot.
 * The only data input is the accepted synthetic AC Gemini fixture.
 * No live-provider execution, credential access, fetch, project mutation,
 * new scene schema or app-route rewrite.
 */
export const metadata: Metadata = {
  title: "DOT AI — Inspect Photosynthesis Objects (Offline AE)",
  description: "Select dots representing leaves, roots, water, sunlight, CO2, sugar and oxygen to explore their roles.",
};

export default function AeOfflineObjectInspectionPreviewPage() {
  const review = previewGeminiAsDotLessons(
    acSyntheticPhotosynthesisEnvelope()
  );
  const story = buildPhotosynthesisVisualStory(review.steps);
  return (
    <main className="ae-view min-h-screen bg-[#071013] px-4 py-8 text-white sm:px-6 sm:py-10">
      <div className="mx-auto max-w-[1540px]">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
              DOT AI · E4-B3C-AE · Object-based Explore
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Explore photosynthesis, one object at a time.
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
              Inspect individual DOT objects, learn what each contributes,
              and follow the relationships that connect the whole process.
            </p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-900/60 px-4 py-2 text-xs font-semibold text-slate-300">
            Offline fixture · 0 new API requests
          </span>
        </header>

        <AeObjectLearningExperience story={story}/>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>
            Conceptual student illustration, not a physics or biochemistry simulation.
            No live AI, no saves, no scene writes.
          </span>
          <div className="flex flex-wrap gap-2">
            <Link href="/ad-preview"
              className="rounded-xl border border-slate-700 px-3 py-2 hover:text-emerald-200">
              Previous AD guided preview
            </Link>
            <Link href="/ac-preview"
              className="rounded-xl border border-slate-700 px-3 py-2 hover:text-emerald-200">
              Earlier AC prototype
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
