import type { Metadata } from "next";
import Link from "next/link";
import AiCameraAwareFidelityExperience from "@/components/AiCameraAwareFidelityExperience";
import "./ai-preview.css";

/**
 * E4-B3C-AI: separate offline camera-aware fidelity lab.
 * No provider traffic, no credentials, no project writes and no changes
 * to the frozen Explore, AF, AG or AH rendering implementations.
 */
export const metadata: Metadata = {
  title: "DOT AI — Camera-Aware Visual Fidelity (Offline AI)",
  description: "Explore the same semantic DOT object as an overview, stroke focus and detailed illustration with guided camera motion.",
};

export default function AiCameraAwareFidelityPreviewPage() {
  return (
    <main className="ai-preview min-h-screen bg-[#061114] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
            DOT AI · E4-B3C-AI · Camera-Aware Fidelity Lab
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            The closer you explore, the clearer the dots become.
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            Select a semantic object, let DOT move the camera, and explore
            more detailed visual information while the object keeps its identity.
            All geometry is generated offline using previously validated recipes.
          </p>
        </header>
        <AiCameraAwareFidelityExperience/>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>
            Synthetic educational symbols · No Gemini request · No auto-save ·
            No modification to accepted DOT projects
          </span>
          <div className="flex flex-wrap gap-2">
            <Link href="/ah-preview" className="rounded-lg border border-slate-700 px-3 py-2 hover:text-emerald-200">
              Previous AH recipe gallery
            </Link>
            <Link href="/af-preview" className="rounded-lg border border-slate-700 px-3 py-2 hover:text-emerald-200">
              Earlier AF camera demo
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
