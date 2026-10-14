"use client";

import { useState, type JSX } from "react";
import type { InfographicAiPreview } from "@/lib/infographicAiPlanning";

/**
 * T24-M — explicit offline paste-JSON review plus optional local Generate UI.
 * Nothing is sent or applied on mount, render, or textarea changes.
 */
export interface InfographicAiReviewPanelProps {
  readonly pending: InfographicAiPreview | null;
  readonly status: string;
  readonly onPreview: (json: string) => void;
  readonly onApprove: () => void;
  readonly onDiscard: () => void;
  readonly onGenerate?: (prompt: string) => void;
  readonly onCancel?: () => void;
  readonly generating?: boolean;
}

export default function InfographicAiReviewPanel({
  pending, status, onPreview, onApprove, onDiscard,
  onGenerate, onCancel, generating = false,
}: InfographicAiReviewPanelProps): JSX.Element {
  const [json, setJson] = useState("");
  const [prompt, setPrompt] = useState("");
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

  const generate = () => {
    if (!onGenerate || generating || !prompt.trim()) return;
    setLocalError("");
    try {
      onGenerate(prompt);
    } catch {
      // Never show provider or request-specific secrets in browser error UI.
      setLocalError("Infographic generation could not be started.");
    }
  };

  return (
    <section aria-label="Infographic AI plan review"
      className="space-y-2 border-t border-white/15 pt-3 text-white">
      <h3 className="text-sm font-semibold">Review AI infographic proposal</h3>
      <p className="text-xs text-white/70">
        {onGenerate
          ? "Local AI generation is opt-in. If unavailable, use offline JSON review. Preview each proposal and give explicit approval or discard."
          : "Offline JSON review, not connected to a model. No paid API call is made. Paste a structured plan, Preview it, then give explicit approval or discard."}
      </p>
      {onGenerate && (
        <div className="space-y-2 rounded border border-blue-300/30 p-2">
          <label className="block text-xs">
            Describe an infographic
            <textarea aria-label="Describe infographic to generate"
              value={prompt} rows={3} maxLength={1000}
              disabled={generating}
              onChange={(event) => setPrompt(event.currentTarget.value)}
              placeholder="Explain a feedback control loop in four steps"
              className="mt-1 block w-full rounded border border-white/25 bg-neutral-900 p-2 text-xs text-white"/>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-label="Generate AI infographic proposal"
              disabled={!prompt.trim() || generating}
              onClick={generate}
              className="rounded border border-blue-300/70 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">
              {generating ? "Generating…" : "Generate infographic"}
            </button>
            {generating && (
              <button type="button" aria-label="Cancel infographic AI generation"
                onClick={onCancel}
                className="rounded border border-white/35 px-3 py-2 text-xs">
                Cancel generation
              </button>
            )}
          </div>
          <p className="text-xs text-white/65">
            Server disabled by default. Generating can use your configured
            model API; no generated diagram is applied before approval.
          </p>
        </div>
      )}
      <label className="block text-xs">
        AI plan JSON
        <textarea aria-label="Infographic AI plan JSON"
          value={json} maxLength={8192} rows={5}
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
        disabled={generating}
        onClick={preview}
        className="rounded border border-blue-400/60 px-3 py-2 text-xs hover:bg-blue-500/20 disabled:opacity-40">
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
          disabled={!pending || generating} onClick={approve}
          className="rounded border border-emerald-300/70 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40">
          Approve
        </button>
        <button type="button" aria-label="Discard infographic AI plan"
          disabled={!pending} onClick={() => { setLocalError(""); onDiscard(); }}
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
