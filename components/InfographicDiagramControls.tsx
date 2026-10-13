"use client";

import { useState, type JSX } from "react";
import type { InfographicDiagramSpec } from "@/lib/infographicDiagramRecipes";

/**
 * T24-J — explicit local semantic diagram insertion. Forms never transmit
 * content to any provider, create DOT particle objects or write to storage.
 */
export interface InfographicDiagramControlsProps {
  readonly onInsert: (spec: InfographicDiagramSpec) => void;
}

export default function InfographicDiagramControls({
  onInsert,
}: InfographicDiagramControlsProps): JSX.Element {
  const [kind, setKind] =
    useState<InfographicDiagramSpec["kind"]>("process-flow");
  const [title, setTitle] = useState("How a signal travels");
  const [steps, setSteps] = useState("Sense\nProcess\nRespond");
  const [left, setLeft] = useState("Analog input");
  const [right, setRight] = useState("Digital input");
  const [feedback, setFeedback] = useState("");

  const insert = () => {
    const spec: InfographicDiagramSpec = kind === "process-flow"
      ? {
          kind,
          title,
          steps: steps.split(/\r?\n/).map((step) => step.trim()),
        }
      : { kind, title, left, right };
    try {
      onInsert(spec);
      setFeedback("Diagram inserted. Use Undo to restore the previous scene.");
    } catch (error) {
      setFeedback("Diagram not inserted: " +
        (error instanceof Error ? error.message : "Invalid diagram"));
    }
  };

  return (
    <section aria-label="Infographic diagram templates"
      className="space-y-2 border-t border-white/15 pt-3 text-white">
      <h3 className="text-sm font-semibold">Diagram templates</h3>
      <p className="text-xs text-white/65">
        Insert editable concepts and links in one step. Undo reverses the insertion.
      </p>
      <label className="block text-xs">
        Diagram kind
        <select aria-label="Infographic diagram kind"
          value={kind}
          onChange={(event) => {
            setKind(event.currentTarget.value as InfographicDiagramSpec["kind"]);
            setFeedback("");
          }}
          className="mt-1 w-full rounded border border-white/25 bg-neutral-900 p-2">
          <option value="process-flow">Process flow</option>
          <option value="comparison">Comparison</option>
        </select>
      </label>
      <label className="block text-xs">
        Title
        <input type="text" aria-label="Infographic diagram title"
          value={title} maxLength={200}
          onChange={(event) => setTitle(event.currentTarget.value)}
          className="mt-1 w-full rounded border border-white/25 bg-neutral-900 p-2"/>
      </label>
      <div hidden={kind !== "process-flow"} className="space-y-1">
        <label className="block text-xs">
          Steps (one per line, 2–6)
          <textarea aria-label="Infographic diagram steps"
            value={steps} rows={4}
            onChange={(event) => setSteps(event.currentTarget.value)}
            className="mt-1 w-full rounded border border-white/25 bg-neutral-900 p-2"/>
        </label>
      </div>
      <div hidden={kind !== "comparison"} className="space-y-2">
        <label className="block text-xs">
          Left concept
          <input type="text" aria-label="Infographic comparison left"
            value={left} maxLength={200}
            onChange={(event) => setLeft(event.currentTarget.value)}
            className="mt-1 w-full rounded border border-white/25 bg-neutral-900 p-2"/>
        </label>
        <label className="block text-xs">
          Right concept
          <input type="text" aria-label="Infographic comparison right"
            value={right} maxLength={200}
            onChange={(event) => setRight(event.currentTarget.value)}
            className="mt-1 w-full rounded border border-white/25 bg-neutral-900 p-2"/>
        </label>
      </div>
      <button type="button" aria-label="Insert infographic diagram"
        onClick={insert}
        className="rounded border border-blue-300/70 bg-blue-700 px-3 py-2 text-xs font-semibold hover:bg-blue-600">
        Insert diagram
      </button>
      <p role="status" aria-live="polite" className="text-xs text-white/70">
        {feedback}
      </p>
    </section>
  );
}
