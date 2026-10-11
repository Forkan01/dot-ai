"use client";

export interface ScenePersistencePanelProps {
  readonly onSave: () => void;
  readonly onOpen: () => void;
  readonly onExport: () => void;
  /** Imported text is validated before the live scene can be replaced. */
  readonly onImport: (json: string) => void;
  readonly hasSavedScene: boolean;
  readonly status: string | null;
}

/**
 * Explicit, browser-only save/open and JSON import/export controls.
 * Actions are opt-in; nothing persists automatically.
 */
export default function ScenePersistencePanel({
  onSave,
  onOpen,
  onExport,
  onImport,
  hasSavedScene,
  status,
}: ScenePersistencePanelProps) {
  void onSave;
  void onOpen;
  void onExport;
  void onImport;
  void hasSavedScene;
  return (
    <section aria-label="Scene persistence" className="rounded-xl">
      <h2>Scene files</h2>
      <p>Scene persistence controls pending</p>
      {status && <p role="status">{status}</p>}
    </section>
  );
}
