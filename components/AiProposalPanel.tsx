"use client";

import { useState, type FormEvent } from "react";
import type { DotAiPreview } from "@/lib/aiCommandAdapter";

export interface AiPlanReview {
  readonly summary: string;
  readonly script: string;
  readonly changes: DotAiPreview["changes"];
}

export interface AiProposalPanelProps {
  readonly onPreview: (response: string) => void;
  readonly onApprove: () => void;
  readonly onDiscard: () => void;
  readonly proposal: AiPlanReview | null;
  readonly status: string | null;
}

const SAMPLE_AI_RESPONSE = JSON.stringify({
  format: "dot-ai-plan",
  version: 1,
  summary: "Add a dot and reposition Sun",
  script: "add dot at 0.2 0.3\nmove sun to 0.3 0.4",
}, null, 2);

/**
 * T20 review UI: users paste a simulated/model-produced plan to validate
 * and inspect the proposed edits. There is intentionally no AI API or
 * automatic execution; the canvas changes only on an explicit approval.
 */
export default function AiProposalPanel({
  onPreview,
  onApprove,
  onDiscard,
  proposal,
  status,
}: AiProposalPanelProps) {
  const [response, setResponse] = useState("");

  const submitPreview = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (response.trim()) onPreview(response);
  };

  const loadExample = () => {
    if (proposal) onDiscard();
    setResponse(SAMPLE_AI_RESPONSE);
  };

  return (
    <section aria-label="AI plan review" className="rounded-xl">
      <h2 className="mb-2 text-sm font-semibold text-white/90">
        AI plan review
      </h2>
      <p className="mb-3 text-xs text-white/60">
        No AI API connected. Paste a DOT AI plan in JSON format, or load
        the sample. Previewing only lists proposed changes; it does not
        change the canvas.
      </p>
      <form onSubmit={submitPreview}>
        <label htmlFor="dot-ai-plan-json" className="sr-only">
          AI plan JSON
        </label>
        <textarea
          id="dot-ai-plan-json"
          aria-label="AI plan JSON"
          rows={6}
          maxLength={16384}
          spellCheck={false}
          value={response}
          onChange={(event) => {
            if (proposal) onDiscard();
            setResponse(event.target.value);
          }}
          placeholder='{"format":"dot-ai-plan","version":1,"summary":"...","script":"add dot at 0.5 0.5"}'
          className="w-full resize-y rounded-lg border border-white/20 bg-white/5 p-2 font-mono text-xs text-white outline-none placeholder:text-white/40 focus-visible:border-blue-400"
        />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={loadExample}
            className="rounded-lg border border-white/20 px-3 py-2 text-xs text-white/80 hover:bg-white/10"
          >
            Use sample plan
          </button>
          <button
            type="submit"
            disabled={!response.trim()}
            className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-35"
          >
            Preview plan
          </button>
        </div>
      </form>

      {proposal && (
        <div className="mt-3 space-y-2 rounded-lg border border-blue-400/30 bg-blue-400/5 p-3">
          <h3 className="text-xs font-semibold text-blue-200">
            Proposed changes — not applied
          </h3>
          <p className="text-xs text-white/70">No changes applied. Approve to update the canvas.</p>
          <p className="text-xs text-white/80">{proposal.summary}</p>
          <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-black/40 p-2 font-mono text-xs text-white/70">
            {proposal.script}
          </pre>
          <p className="text-xs text-white/70">
            Added: {proposal.changes.addedObjectIds.length}
            {" · "} Changed: {proposal.changes.changedObjectIds.length}
            {" · "} Removed: {proposal.changes.removedObjectIds.length}
          </p>
          <p className="break-words text-xs text-white/60">
            {[
              ...proposal.changes.addedObjectIds.map((id) => "+ " + id),
              ...proposal.changes.changedObjectIds.map((id) => "~ " + id),
              ...proposal.changes.removedObjectIds.map((id) => "- " + id),
            ].join(" · ")}
          </p>
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-label="Approve AI plan"
          onClick={onApprove}
          disabled={!proposal}
          className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-35"
        >
          Approve &amp; apply
        </button>
        <button
          type="button"
          aria-label="Discard AI plan"
          onClick={onDiscard}
          disabled={!proposal}
          className="rounded-lg border border-white/20 px-3 py-2 text-xs text-white/80 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
        >
          Discard plan
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 text-xs text-white/60">
        {status ?? "No proposal pending. No changes applied."}
      </p>
    </section>
  );
}
