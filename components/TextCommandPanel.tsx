"use client";

import { useState, type FormEvent } from "react";

export interface TextCommandPanelProps {
  readonly onRun: (script: string) => void;
  readonly status: string | null;
}

/**
 * Commands are executed only after explicit form submission.
 * No text is sent to a network service or executed as JavaScript.
 */
export default function TextCommandPanel({
  onRun,
  status,
}: TextCommandPanelProps) {
  const [script, setScript] = useState("");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!script.trim()) return;
    onRun(script);
  };

  return (
    <section
      aria-label="Text-to-DOT commands"
      className="rounded-xl"
    >
      <h2 className="mb-2 text-sm font-semibold text-white/90">
        Text-to-DOT
      </h2>
      <p className="mb-3 text-xs text-white/60">
        Type one command per line. Use positions from 0 to 1. Scripts
        run locally without an AI API.
      </p>
      <form onSubmit={handleSubmit}>
        <label htmlFor="dot-command-script" className="sr-only">
          DOT command script
        </label>
        <textarea
          id="dot-command-script"
          aria-label="DOT command script"
          value={script}
          onChange={(event) => setScript(event.target.value)}
          placeholder={"add circle at 0.5 0.5\nmove sun to 0.3 0.4"}
          maxLength={8192}
          rows={4}
          spellCheck={false}
          className="w-full resize-y rounded-lg border border-white/20 bg-white/5 p-2 font-mono text-xs text-white outline-none placeholder:text-white/40 focus-visible:border-blue-400"
        />
        <button
          type="submit"
          disabled={!script.trim()}
          className="mt-2 w-full rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:opacity-35"
        >
          Run commands
        </button>
      </form>
      <p className="mt-2 text-xs text-white/50">
        Example: <code>add circle at 0.5 0.5</code>
      </p>
      <p className="mt-2 text-xs text-white/50" role="status" aria-live="polite">
        {status ?? "Commands are applied only when you press Run commands."}
      </p>
    </section>
  );
}
