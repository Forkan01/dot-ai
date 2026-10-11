import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DotWorkspace from "@/components/DotWorkspace";
import ScenePersistencePanel from "@/components/ScenePersistencePanel";
import {
  DOT_SCENE_STORAGE_KEY,
  hasLocalScene,
  loadSceneFromLocalStorage,
  saveSceneToLocalStorage,
  type SceneStorage,
} from "@/lib/sceneLocalStorage";
import {
  addEditableObject,
  createEmptyEditableScene,
} from "@/lib/sceneEditor";
import { serializeEditableScene } from "@/lib/sceneSerialization";

const W = 800;
const H = 600;

function panel(available = false, status: string | null = null): string {
  return renderToStaticMarkup(createElement(ScenePersistencePanel, {
    onSave: vi.fn(),
    onOpen: vi.fn(),
    onExport: vi.fn(),
    onImport: vi.fn(),
    hasSavedScene: available,
    status,
  }));
}

function fixture() {
  let editor = createEmptyEditableScene();
  editor = addEditableObject(editor, { shape: "dot" }, W, H);
  editor = addEditableObject(editor, { shape: "triangle", dotCount: 9 }, W, H);
  return editor;
}

function memoryStorage(initial?: string) {
  const values = new Map<string, string>();
  if (initial !== undefined) values.set(DOT_SCENE_STORAGE_KEY, initial);
  const storage: SceneStorage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { values.set(key, value); }),
  };
  return { storage, values };
}

describe("T16 scene save/open and import/export UI contract", () => {
  it("renders an accessible Scene persistence section with four explicit controls", () => {
    const html = panel();
    expect(html).toContain('aria-label="Scene persistence"');
    expect(html).toContain('aria-label="Save Scene"');
    expect(html).toContain('aria-label="Open Scene"');
    expect(html).toContain('aria-label="Export JSON"');
    expect(html).toContain("Import JSON");
  });

  it("never uses submit controls for save/open/export actions", () => {
    const html = panel();
    expect(html.match(/type="button"/g)).toHaveLength(3);
  });

  it("includes an accessible, JSON-only file picker for explicit imports", () => {
    const html = panel();
    expect(html).toContain('type="file"');
    expect(html).toContain('aria-label="Import JSON file"');
    expect(html).toContain('accept=".json,application/json"');
  });

  it("disables Open Scene when there is no browser-local scene", () => {
    const html = panel(false);
    const button = html.match(/<button\\b[^>]*aria-label="Open Scene"[^>]*>/)?.[0];
    expect(button).toBeDefined();
    // Check the real HTML boolean attribute, not Tailwind's "disabled:"
    // variant inside a className.
    expect(button).toMatch(/\\sdisabled(?:\\s|>|=)/);
  });

  it("enables Open Scene when a local snapshot exists", () => {
    const html = panel(true);
    const button = html.match(/<button\\b[^>]*aria-label="Open Scene"[^>]*>/)?.[0];
    expect(button).toBeDefined();
    expect(button).not.toMatch(/\\sdisabled(?:\\s|>|=)/);
  });

  it("reports explicit success or validation messages accessibly", () => {
    const html = panel(true, "Scene saved in this browser");
    expect(html).toContain('role="status"');
    expect(html).toContain("Scene saved in this browser");
  });

  it("does not imply automatic cloud syncing or automatic saves", () => {
    const html = panel(false);
    expect(html).toContain("this browser");
    expect(html).not.toContain("Auto-save");
    expect(html).not.toContain("Cloud");
  });

  it("keeps the original Shape Morph controls as the initial workspace view", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain('aria-label="Start playback"');
    expect(html).not.toContain('aria-label="Scene persistence"');
  });
});

describe("T16 explicit browser-local scene storage", () => {
  it("uses a stable versioned namespace rather than a generic storage key", () => {
    expect(DOT_SCENE_STORAGE_KEY).toBe("dot-ai:scene:v1");
  });

  it("discovers whether a prior scene is saved without modifying storage", () => {
    const { storage } = memoryStorage();
    expect(hasLocalScene(storage)).toBe(false);
    const saved = memoryStorage("{}");
    expect(hasLocalScene(saved.storage)).toBe(true);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(saved.storage.setItem).not.toHaveBeenCalled();
  });

  it("saves a validated document only when the explicit save helper is invoked", () => {
    const json = serializeEditableScene(fixture(), W, H);
    const { storage, values } = memoryStorage();
    expect(values.size).toBe(0);
    saveSceneToLocalStorage(storage, json, W, H);
    expect(storage.setItem).toHaveBeenCalledExactlyOnceWith(
      DOT_SCENE_STORAGE_KEY, json
    );
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe(json);
  });

  it("does not overwrite a previous good save with malformed JSON", () => {
    const good = serializeEditableScene(fixture(), W, H);
    const { storage, values } = memoryStorage(good);
    expect(() => saveSceneToLocalStorage(storage, "{broken", W, H))
      .toThrow(RangeError);
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe(good);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("rejects a valid JSON value that is not a DOT document before saving", () => {
    const { storage } = memoryStorage();
    expect(() => saveSceneToLocalStorage(storage, "{}", W, H))
      .toThrow(RangeError);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("loads a saved scene with the correct objects, layers, and counters", () => {
    const original = fixture();
    const json = serializeEditableScene(original, W, H);
    const { storage } = memoryStorage(json);
    const loaded = loadSceneFromLocalStorage(storage, W, H);
    expect(loaded).toEqual(original);
    expect(loaded).not.toBe(original);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("returns null when the browser has no saved scene", () => {
    const { storage } = memoryStorage();
    expect(loadSceneFromLocalStorage(storage, W, H)).toBeNull();
  });

  it("refuses corrupted local snapshots without mutating storage", () => {
    const { storage, values } = memoryStorage("{invalid");
    expect(() => loadSceneFromLocalStorage(storage, W, H))
      .toThrow(RangeError);
    expect(values.get(DOT_SCENE_STORAGE_KEY)).toBe("{invalid");
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("reopens a local snapshot responsively at a new canvas size", () => {
    const json = serializeEditableScene(fixture(), W, H);
    const { storage } = memoryStorage(json);
    const loaded = loadSceneFromLocalStorage(storage, 400, 300);
    expect(loaded).not.toBeNull();
    expect(loaded!.groups.map(group => group.dots.length)).toEqual([1, 9]);
    expect(loaded!.groups[0].dots[0]).toMatchObject({
      id: 0, x: 200, y: 150, targetX: 200, targetY: 150,
    });
  });
});
