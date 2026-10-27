import type { Metadata } from "next";
import Link from "next/link";
import AmC3DWheelContextReview from "@/components/AmC3DWheelContextReview";

/** E4-B3C-AM-C3D offline learning-visual reference, independent of real provider. */
export const metadata: Metadata = {
  title: "DOT AI — C3D Wheel Context & Rim-Brake Geometry",
  description: "Compare a DOT-built side-view bicycle wheel with a separately verified frontal brake contact diagram.",
};

export default function AmC3DPreviewPage() {
  return (
    <main className="min-h-screen bg-[#061114] px-4 py-8 text-white sm:px-6 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-emerald-300">
            DOT AI · E4-B3C-AM-C3D · Offline reference
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Recognizable first. Precise contact second.
          </h1>
          <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-300 sm:text-base">
            Inspect a fuller wheel-and-brake illustration alongside its separate
            frontal pad-to-rim contact geometry. Each contour is an owned DOT path,
            not an image. The views are different schematic perspectives and
            must not be mistaken for one accurate physical projection.
          </p>
        </header>
        <AmC3DWheelContextReview/>
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs leading-5 text-slate-400">
          <span>Curated offline DOT geometry · No Gemini dispatch · No saved scene writes · Human visual QA pending</span>
          <Link href="/am-c3c-preview"
            className="rounded-xl border border-slate-600 px-4 py-2 text-slate-200 hover:text-emerald-200">
            Compare previous C3C geometry
          </Link>
        </footer>
      </div>
    </main>
  );
}
