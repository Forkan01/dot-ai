"use client";

import { useState, type ChangeEvent } from "react";

export interface ScenePersistencePanelProps {
  readonly onSave: () => void;
  readonly onOpen: () => void;
  readonly onExport: () => void;
  /** Imported text is validated before the live scene can be replaced. */
  readonly onImport: (json: string) => void;
  readonly hasSavedScene: boolean;
  readonly status: string | null;
}

const MAX_FILE_BYTES = 2_000_000;

/**
 * Explicit browser-only save/open and JSON import/export controls.
 * No automatic persistence or network calls.
 */
export default function ScenePersistencePanel({
  onSave,
  onOpen,
  onExport,
  onImport,
  hasSavedScene,
  status,
}: ScenePersistencePanelProps) {
  const [fileError, setFileError] = useState<string | null>(null);

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    // Allow choosing the same file again after a failed import.
    event.currentTarget.value = "";
    if (!file) return;

    setFileError(null);
    if (file.size > MAX_FILE_BYTES) {
      setFileError("JSON file is too large (maximum 2 MB).");
      return;
    }

    try {
      const json = await file.text();
      // The live canvas validates the text before replacing anything.
      onImport(json);
    } catch {
      setFileError("Unable to read the selected JSON file.");
    }
  }

  const controlClass = "rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm text-white/85 transition-colors hover:border-blue-400/50 hover:bg-blue-500/15 focus-visible:outline-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <section aria-label="Scene persistence" className="rounded-xl">
      <h2 className="mb-3 text-sm font-semibold text-white/90">
        Scene files
      </h2>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-label="Save Scene"
          onClick={onSave}
          className={controlClass}
        >
          Save Scene
        </button>
        <button
          type="button"
          aria-label="Open Scene"
          disabled={!hasSavedScene}
          onClick={onOpen}
          className={controlClass}
        >
          Open Scene
        </button>
        <button
          type="button"
          aria-label="Export JSON"
          onClick={onExport}
          className={controlClass}
        >
          Export JSON
        </button>
        <label className={`flex cursor-pointer items-center justify-center ${controlClass}`}>
          <span>Import JSON</span>
          <input
            type="file"
            aria-label="Import JSON file"
            accept=".json,application/json"
            onChange={handleImport}
            className="sr-only"
          />
        </label>
      </div>
      <p className="mt-3 text-xs text-white/50">
        Save and open scenes, keyframes, and choreography in this browser.
        Export a DOT project v2 JSON backup. T16 scenes and T17 projects
        remain importable. Nothing is saved automatically.
      </p>
      {fileError && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {fileError}
        </p>
      )}
      {status && (
        <p role="status" aria-live="polite" className="mt-2 text-xs text-blue-200">
          {status}
        </p>
      )}
    </section>
  );
}
