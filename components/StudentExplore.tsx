"use client";

import { useState, type JSX } from "react";
import Link from "next/link";
import StudentNavigation from "@/components/StudentNavigation";
import SolarSystemCanvas, {
  type SceneEditorCommand,
} from "@/components/SolarSystemCanvas";
import {
  createStudentExploreLessonState,
} from "@/lib/studentExploreLearning";
import type { PreviewObjectProperties } from "@/lib/objectProperties";
import type { VisualObject } from "@/lib/visualObjects";

type InspectorView = "understand" | "properties";

/**
 * T25-A2 — scene-first learner UI. The T12/T15 canvas owns the scene,
 * selection, live properties and particle transitions. No copies of DOT
 * physics/geometry or new DOM-driven scene representation are created.
 */
export default function StudentExplore(): JSX.Element {
  const [earthMoved, setEarthMoved] = useState(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [selectedProperties, setSelectedProperties] =
    useState<PreviewObjectProperties | null>(null);
  const [objects, setObjects] = useState<readonly VisualObject[]>([]);
  const [view, setView] = useState<InspectorView>("understand");
  const [sceneCommand, setSceneCommand] = useState<SceneEditorCommand | null>(null);

  // The canvas publishes selection and properties in the same event. Ignore
  // transitional old snapshots rather than presenting one object's numeric
  // properties under another object's name.
  const liveProperties = selectedProperties?.id === selectedObjectId
    ? selectedProperties : null;
  const lesson = createStudentExploreLessonState(
    objects, selectedObjectId, liveProperties
  );

  const selectObject = (objectId: string) => {
    if (!lesson.objects.some((object) => object.id === objectId)) return;
    setSceneCommand((previous) => ({
      type: "select",
      objectId,
      revision: (previous?.revision ?? 0) + 1,
    }));
  };

  const tabClass = (active: boolean) =>
    "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
    (active ? "bg-blue-500/25 text-blue-100" : "text-slate-400 hover:bg-white/[0.08] hover:text-white");

  return (
    <main aria-label="DOT Explore learning workspace"
      className="relative h-[100dvh] min-h-[570px] w-full overflow-hidden bg-[#070f1d] text-white">
      <div className="absolute inset-0 z-0">
        <SolarSystemCanvas
          earthPosition={earthMoved ? { x: 0.56, y: 0.35 } : { x: 0.72, y: 0.53 }}
          onSelectionChange={setSelectedObjectId}
          onSceneChange={setObjects}
          onPropertiesChange={setSelectedProperties}
          sceneCommand={sceneCommand}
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
        className="pointer-events-auto absolute bottom-4 left-4 z-20 max-h-[min(69dvh,610px)] w-[min(92vw,355px)] overflow-y-auto overscroll-contain rounded-[24px] border border-white/15 bg-[#0d192b]/95 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:bottom-6 sm:left-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-300">Object inspector</p>
          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/[0.07] px-2 py-1 text-[10px] text-emerald-200">Interactive</span>
        </div>

        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white" aria-live="polite">
          {lesson.heading}
        </h1>
        <p className="mt-1.5 text-xs text-slate-400">
          {lesson.selected?.role ?? "Select a DOT scene component"}
        </p>

        <div role="group" aria-label="Explore scene objects"
          className="mt-4 grid grid-cols-2 gap-2">
          {lesson.objects.map((object) => (
            <button key={object.id} type="button"
              aria-pressed={object.selected}
              onClick={() => selectObject(object.id)}
              className={"min-w-0 rounded-xl border px-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
                (object.selected
                  ? "border-blue-300/65 bg-blue-400/15"
                  : "border-white/10 bg-white/[0.03] hover:border-blue-300/40 hover:bg-white/[0.06]")}>
              <span aria-hidden="true"
                className={"mr-2 " + (object.id === "sun" ? "text-amber-300" : "text-blue-300")}>●</span>
              <span className="break-words text-sm font-medium text-slate-100">{object.label}</span>
            </button>
          ))}
        </div>

        <div role="group" aria-label="Explore inspector view"
          className="mt-5 flex gap-1 rounded-xl border border-white/10 bg-[#061121]/85 p-1">
          <button type="button" aria-pressed={view === "understand"}
            onClick={() => setView("understand")} className={tabClass(view === "understand")}>Understand</button>
          <button type="button" aria-pressed={view === "properties"}
            onClick={() => setView("properties")} className={tabClass(view === "properties")}>Properties</button>
        </div>

        {view === "understand" ? (
          <section aria-label="Understand selected object" className="mt-4 space-y-3">
            <p className="min-h-14 text-sm leading-6 text-slate-300">
              {lesson.selected?.explanation ??
                "Select Sun or Earth on the canvas or use an object button to learn how the visual scene is constructed."}
            </p>
            {lesson.selected && (
              <div className="rounded-xl border border-cyan-300/10 bg-cyan-400/[0.05] p-3">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.13em] text-cyan-300">Think about it</p>
                <p className="text-sm leading-5 text-slate-200">{lesson.selected.question}</p>
              </div>
            )}
          </section>
        ) : (
          <section aria-label="Selected object properties" className="mt-4">
            {lesson.properties ? (
              <dl className="grid grid-cols-2 gap-2 text-sm">
                {[
                  ["X (normalized)", lesson.properties.x.toFixed(3)],
                  ["Y (normalized)", lesson.properties.y.toFixed(3)],
                  ["Scale", lesson.properties.scale.toFixed(3)],
                  ["Rotation (°)", lesson.properties.rotationDegrees.toFixed(1)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <dt className="text-xs text-slate-400">{label}</dt>
                    <dd className="mt-1 font-semibold tabular-nums text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm leading-6 text-slate-400">
                {lesson.selected
                  ? "Waiting for current object properties from the DOT canvas."
                  : "Select an object to inspect its real position, scale and rotation."}
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Coordinates are normalized to this DOT canvas (0–1), not astronomical distances.
            </p>
          </section>
        )}

        <button type="button"
          aria-label={earthMoved ? "Return Earth to start" : "Move Earth"}
          onClick={() => setEarthMoved((value) => !value)}
          className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          {earthMoved ? "Return Earth" : "Move Earth"} <span aria-hidden="true">↗</span>
        </button>

        <p className="mt-3 text-xs leading-5 text-slate-500">
          Local Sun &amp; Earth keyframe illustration — not an orbital physics simulation.
          {objects.length > 0 ? " " + objects.length + " scene objects loaded." : ""}
        </p>
        <Link href="/infographic?topic=sun-earth-motion"
          className="mt-3 inline-block rounded-md text-sm font-medium text-blue-200 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300 sm:hidden">
          Learn step by step <span aria-hidden="true">↗</span>
        </Link>
      </aside>

      <div className="pointer-events-auto absolute bottom-5 right-4 z-20 hidden max-w-[240px] rounded-2xl border border-white/10 bg-[#0d192b]/90 px-4 py-3 text-xs text-slate-300 backdrop-blur-lg sm:bottom-6 sm:right-6">
        <Link href="/infographic?topic=sun-earth-motion"
          className="font-medium text-blue-200 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
          Learn step by step <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </main>
  );
}
