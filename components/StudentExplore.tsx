"use client";

import { useState, type JSX } from "react";
import StudentNavigation from "@/components/StudentNavigation";
import SolarSystemCanvas from "@/components/SolarSystemCanvas";
import type { VisualObject } from "@/lib/visualObjects";

const explanations: Readonly<Record<string, { title: string; description: string }>> = {
  sun: {
    title: "Sun",
    description: "This warm-colored object is the reference point in DOT's local two-object motion scene.",
  },
  earth: {
    title: "Earth",
    description: "This blue object can be selected and dragged. The Move Earth control animates its dots toward another position.",
  },
};

/** Reuse the real T12–T18 DOT scene, never a flattened screenshot. */
export default function StudentExplore(): JSX.Element {
  const [earthMoved, setEarthMoved] = useState(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [objects, setObjects] = useState<readonly VisualObject[]>([]);
  const selected = selectedObjectId
    ? explanations[selectedObjectId] ?? {
        title: selectedObjectId,
        description: "A selectable object in this DOT scene.",
      }
    : null;

  return (
    <main aria-label="DOT Explore learning workspace"
      className="relative h-[100dvh] min-h-[570px] w-full overflow-hidden bg-[#070f1d] text-white">
      <div className="absolute inset-0 z-0">
        <SolarSystemCanvas
          earthPosition={earthMoved ? { x: 0.56, y: 0.35 } : { x: 0.72, y: 0.53 }}
          onSelectionChange={setSelectedObjectId}
          onSceneChange={setObjects}
        />
      </div>
      <StudentNavigation active="explore" />

      <div className="pointer-events-none absolute inset-x-0 top-24 z-10 flex justify-center px-4">
        <div className="max-w-xl rounded-full border border-blue-300/15 bg-[#0a1729]/85 px-5 py-2.5 text-center text-sm text-slate-200 backdrop-blur-xl">
          <span className="font-medium text-cyan-200">Live DOT scene</span>
          <span className="mx-2 text-slate-500">•</span>
          Select or drag Sun and Earth to explore
        </div>
      </div>

      <aside aria-label="Object inspector"
        className="pointer-events-auto absolute bottom-5 left-4 z-20 w-[min(92vw,335px)] rounded-[24px] border border-white/15 bg-[#0d192b]/95 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:bottom-6 sm:left-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-300">Object inspector</p>
          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/[0.07] px-2 py-1 text-[10px] text-emerald-200">Interactive</span>
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">
          {selected ? selected.title : "Explore the scene"}
        </h1>
        <p aria-live="polite" className="mt-2 min-h-16 text-sm leading-6 text-slate-400">
          {selected
            ? selected.description
            : "Choose Sun or Earth on the canvas to see details. You can move either object with a pointer."}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className={"rounded-xl border p-3 " +
            (selectedObjectId === "sun" ? "border-amber-300/60 bg-amber-400/10" : "border-amber-300/15 bg-amber-400/[0.04]")}>
            <span aria-hidden="true" className="mr-2 text-amber-300">●</span>
            <span className="text-sm font-medium text-slate-200">Sun</span>
          </div>
          <div className={"rounded-xl border p-3 " +
            (selectedObjectId === "earth" ? "border-blue-300/60 bg-blue-400/10" : "border-blue-300/15 bg-blue-400/[0.04]")}>
            <span aria-hidden="true" className="mr-2 text-blue-300">●</span>
            <span className="text-sm font-medium text-slate-200">Earth</span>
          </div>
        </div>
        <button type="button"
          aria-label={earthMoved ? "Return Earth to start" : "Move Earth"}
          onClick={() => setEarthMoved((value) => !value)}
          className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          {earthMoved ? "Return Earth" : "Move Earth"} <span aria-hidden="true">↗</span>
        </button>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          Local Sun &amp; Earth keyframe illustration — not an orbital physics simulation.
          {objects.length > 0 ? " " + objects.length + " scene objects loaded." : ""}
        </p>
      </aside>

      <div className="pointer-events-auto absolute bottom-5 right-4 z-20 hidden max-w-[240px] sm:block rounded-2xl border border-white/10 bg-[#0d192b]/90 px-4 py-3 text-xs text-slate-300 backdrop-blur-lg sm:bottom-6 sm:right-6">
        <a href="/infographic?topic=sun-earth-motion"
          className="font-medium text-blue-200 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
          Learn step by step <span aria-hidden="true">↗</span>
        </a>
      </div>
    </main>
  );
}
