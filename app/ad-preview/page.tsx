import type { Metadata } from "next";
import Link from "next/link";
import {
  acSyntheticPhotosynthesisEnvelope,
  previewGeminiAsDotLessons,
} from "@/lib/geminiDotOfflineBridge";
import { buildPhotosynthesisVisualStory } from "@/lib/photosynthesisDotVisuals";
import AdPhotosynthesisExperience from "@/components/AdPhotosynthesisExperience";
import "./ad-preview.css";

/**
 * E4-B3C-AD separate localhost-friendly learning quality pilot.
 * Both AI words and dot geometry are deterministic offline fixtures.
 * NO Google request, credential read, scene edit or persisted changes.
 */
export const metadata: Metadata = {
  title: "DOT AI — Photosynthesis Visual Learning (Offline AD)",
  description: "Explore sunlight, leaves, water, carbon dioxide, sugar and oxygen in a dot-based, interactive photosynthesis illustration.",
};

export default function AdVisualLearningPreviewPage() {
  const source = previewGeminiAsDotLessons(
    acSyntheticPhotosynthesisEnvelope()
  );
  const story = buildPhotosynthesisVisualStory(source.steps);
  return (
    <main className="ad-view min-h-screen bg-[#071013] px-4 py-7 text-white sm:px-6 sm:py-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
              DOT AI · E4-B3C-AD · Offline concept illustration
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Photosynthesis, built from dots.
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
              Sunlight reaches leaves. Roots absorb water. Leaves take in carbon
              dioxide. The plant uses this energy and these materials to make
              sugars and release oxygen. Explore each stage visually.
            </p>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-900/60 px-4 py-2 text-xs font-semibold text-slate-300">
            Synthetic · 0 provider requests
          </span>
        </header>

        <AdPhotosynthesisExperience story={story}/>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>
            Scientific-concept illustration only · No live Gemini connection ·
            No auto-approval · No persistence
          </span>
          <Link href="/ac-preview"
            className="rounded-lg border border-slate-700 px-3 py-2 text-slate-300 hover:text-emerald-200">
            View previous AC prototype
          </Link>
        </footer>
      </div>
    </main>
  );
}
