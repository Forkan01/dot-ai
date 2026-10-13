"use client";

import { useState, type ChangeEvent, type JSX } from "react";

/**
 * T24-G — explicit offline browser file transfer, never implicit persistence.
 * Download and file-reading APIs are only accessed after user interaction.
 * Parent callbacks perform the strict complete-document validation.
 */
export interface InfographicFileControlsProps {
  readonly exportJson: () => string;
  readonly importJson: (json: string) => void;
  readonly status: string;
}

const MAX_IMPORT_BYTES = 2_000_000;

export default function InfographicFileControls({
  exportJson, importJson, status,
}: InfographicFileControlsProps): JSX.Element {
  const [feedback, setFeedback] = useState("");

  const exportFile = () => {
    let objectUrl: string | null = null;
    try {
      const json = exportJson();
      const blob = new Blob([json], { type: "application/json" });
      objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "dot-infographic-demo.json";
      document.body.appendChild(anchor);
      try {
        anchor.click();
      } finally {
        anchor.remove();
      }
      setFeedback("Infographic JSON download started.");
    } catch (error) {
      setFeedback("Export failed: " +
        (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      if (objectUrl !== null) URL.revokeObjectURL(objectUrl);
    }
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > MAX_IMPORT_BYTES) {
        throw new RangeError("Infographic JSON file exceeds the 2 MB import limit");
      }
      const json = await file.text();
      if (json.length > MAX_IMPORT_BYTES) {
        throw new RangeError("Infographic JSON document exceeds the 2 MB limit");
      }
      // Import is atomic: parent replaces its editing state only when strict
      // project and semantic validation both succeed.
      importJson(json);
      setFeedback("Infographic JSON imported successfully.");
    } catch (error) {
      setFeedback("Import failed: " +
        (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      // Re-selecting the same filename must fire onChange again.
      input.value = "";
    }
  };

  return (
    <section aria-label="Infographic file controls"
      className="flex flex-wrap items-center gap-2">
      <button type="button" aria-label="Export infographic JSON"
        onClick={exportFile}
        className="rounded-lg border border-white/25 px-3 py-2 text-xs hover:bg-white/10">
        Export JSON
      </button>
      <label className="flex items-center gap-2 text-xs text-white/85">
        <span>Import JSON</span>
        <input type="file" accept=".json,application/json"
          aria-label="Import infographic JSON"
          onChange={importFile}
          className="w-[min(55vw,180px)] text-xs text-white/70 file:mr-2 file:rounded file:border-0 file:bg-blue-600 file:px-2 file:py-1 file:text-white" />
      </label>
      <p role="status" aria-live="polite"
        className="w-full text-xs text-white/70">
        {feedback || status}
      </p>
    </section>
  );
}
