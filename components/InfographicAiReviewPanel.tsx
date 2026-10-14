"use client";

import { useState, type JSX } from "react";
import type { InfographicAiPreview } from "@/lib/infographicAiPlanning";

/**
 * T24-L — explicitly reviewed, offline JSON proposal workflow. Pasting never
 * calls a provider or inserts a diagram. Only Approve can commit a preview.
 */
export interface InfographicAiReviewPanelProps {
  readonly pending: InfographicAiPreview | null;
  readonly status: string;
  readonly onPreview: (json: string) => void;
  readonly onApprove: () => void;
  readonly onDiscard: () => void;
  /** T24-M: optional localhost-only Generate UI; absent means offline mode. */
  readonly onGenerate?: (prompt: string) => void;
  readonly onCancel?: () => void;
  readonly generating?: boolean;
}

export default function InfographicAiReviewPanel({
  pending, status, onPreview, onApprove, onDiscard,
}: InfographicAiReviewPanelProps): JSX.Element {
  const [json, setJson] = useState("");
  const [localError, setLocalError] = useState("");

  const preview = () => {
    setLocalError("");
    try {
      onPreview(json);
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : "Invalid AI plan JSON");
    }
  };

  const approve = () => {
    setLocalError("");
    try {
      onApprove();
    } catch (error) {
      setLocalError(error instanceof Error ? error.message : "AI approval rejected");
    }
  };

  return (
    <section aria-label="Infographic AI plan review"
      className="space-y-2 border-t border-white/15 pt-3 text-white">
      <h3 className="text-sm font-semibold">Review AI infographic proposal</h3>
      <p className="text-xs text-white/70">
        Offline JSON review, not connected to a model. No paid API call is made.
        Paste a structured plan, Preview it, then give explicit approval or discard.
      </p>
      <label className="block text-xs">
        AI plan JSON
        <textarea aria-label="Infographic AI plan JSON"
          value={json}
          maxLength={8192}
          rows={5}
          onChange={(event) => {
            setJson(event.currentTarget.value);
            setLocalError("");
            if (pending) onDiscard();
          }}
          placeholder='{"format":"dot-infographic-ai-plan","version":1,"summary":"...","diagram":{"kind":"process-flow","title":"...","steps":["One","Two"]}}'
          className="mt-1 block w-full rounded border border-white/25 bg-neutral-900 p-2 font-mono text-xs text-white"
        />
      </label>
      <button type="button" aria-label="Preview infographic AI plan"
        onClick={preview}
        className="rounded border border-blue-400/60 px-3 py-2 text-xs hover:bg-blue-500/20">
        Preview
      </button>
      {pending && (
        <div role="group" aria-label="Pending infographic proposal"
          className="space-y-1 rounded border border-cyan-300/40 bg-cyan-950/30 p-3 text-xs">
          <p className="font-semibold">Proposed: {pending.plan.summary}</p>
          <p>Diagram: {pending.plan.diagram.title}</p>
          <p>{pending.addedNodeIds.length} {pending.addedNodeIds.length === 1 ? "node" : "nodes"}, {pending.addedLinkIds.length} {pending.addedLinkIds.length === 1 ? "link" : "links"}</p>
          <p>Preview only — the editor history is unchanged until approval.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-label="Approve infographic AI plan"
          disabled={!pending} onClick={approve}
          className="rounded border border-emerald-300/70 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">
          Approve
        </button>
        <button type="button" aria-label="Discard infographic AI plan"
          disabled={!pending}
          onClick={() => { setLocalError(""); onDiscard(); }}
          className="rounded border border-white/35 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">
          Discard
        </button>
      </div>
      <p role="status" aria-live="polite" className="text-xs text-white/75">
        {localError || status}
      </p>
    </section>
  );
}
