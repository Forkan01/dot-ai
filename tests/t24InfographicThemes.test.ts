import { describe, expect, it, vi } from "vitest";
import {
  infographicContrastRatio,
  infographicThemeRenderStyle,
  resolveInfographicTheme,
  type InfographicThemeId,
} from "@/lib/infographicThemes";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createAuthoredInfographicFrame } from "@/lib/infographicAuthoringDemo";
import { exportInfographicDemoJson } from "@/lib/infographicPortableDemo";

const ids: readonly InfographicThemeId[] = [
  "midnight", "paper", "high-contrast",
];
const get = (id: InfographicThemeId = "midnight") =>
  resolveInfographicTheme(id);
const semantic = () => createEditableInfographicDemoLayer();

describe("T24-K RED — named accessible infographic presentation themes", () => {
  it("resolves the three stable named presets", () => {
    for (const id of ids) {
      const theme = get(id);
      expect(theme.id).toBe(id);
      expect(theme.label.trim().length).toBeGreaterThan(3);
    }
  });

  it("preserves the existing midnight canvas background and connector defaults", () => {
    const theme = get("midnight");
    expect(theme.surface).toBe("#000000");
    expect(theme.panelFill).toBe("#26344A");
    expect(theme.linkStroke).toBe("#9DB4D7");
    expect(theme.opacity).toBe(0.8);
  });

  it("provides visually different backgrounds for paper and high contrast", () => {
    expect(new Set(ids.map((id) => get(id).surface)).size).toBe(3);
    expect(get("paper").surface).not.toBe(get("midnight").surface);
  });

  it("uses only explicit opaque six-digit hex colors and bounded opacity", () => {
    const fields = [
      "surface", "heading", "body", "caption",
      "objectLabel", "panelFill", "linkStroke",
    ] as const;
    for (const id of ids) {
      const t = get(id);
      for (const field of fields) {
        expect(t[field]).toMatch(/^#[0-9A-Fa-f]{6}$/);
      }
      expect(t.opacity).toBeGreaterThanOrEqual(0);
      expect(t.opacity).toBeLessThanOrEqual(1);
    }
  });

  it("meets WCAG AA 4.5:1 contrast for all semantic text on each surface", () => {
    for (const id of ids) {
      const t = get(id);
      for (const foreground of [
        t.heading, t.body, t.caption, t.objectLabel,
      ]) {
        expect(infographicContrastRatio(foreground, t.surface))
          .toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps body and caption text legible on filled semantic panels", () => {
    for (const id of ids) {
      const t = get(id);
      expect(infographicContrastRatio(t.body, t.panelFill))
        .toBeGreaterThanOrEqual(4.5);
      expect(infographicContrastRatio(t.caption, t.panelFill))
        .toBeGreaterThanOrEqual(4.5);
    }
  });

  it("keeps connector strokes distinguishable at a 3:1 graphic contrast ratio", () => {
    for (const id of ids) {
      const t = get(id);
      expect(infographicContrastRatio(t.linkStroke, t.surface))
        .toBeGreaterThanOrEqual(3);
    }
  });

  it("computes WCAG relative-luminance ratios for black/white and identical colors", () => {
    expect(infographicContrastRatio("#000000", "#FFFFFF"))
      .toBeCloseTo(21, 8);
    expect(infographicContrastRatio("#FFFFFF", "#000000"))
      .toBeCloseTo(21, 8);
    expect(infographicContrastRatio("#123456", "#123456"))
      .toBeCloseTo(1, 8);
  });

  it("rejects nonopaque, malformed, or non-hex contrast inputs", () => {
    for (const bad of ["red", "#abc", "#00000080", "", "#xyzxyz", "#FFFFFFFF"]) {
      expect(() => infographicContrastRatio(bad, "#FFFFFF"))
        .toThrow(/hex|color|format|invalid/i);
    }
  });

  it("rejects unknown theme IDs rather than silently accepting arbitrary CSS", () => {
    expect(() => get("javascript:alert(1)" as InfographicThemeId))
      .toThrow(/theme|unknown|unsupported|invalid/i);
  });

  it("returns a detached and deterministic token object each time", () => {
    const a = get("paper");
    const b = get("paper");
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.label).toBe(b.label);
  });

  it("translates theme tokens into existing Canvas2D style without new painter fields", () => {
    for (const id of ids) {
      const t = get(id);
      expect(infographicThemeRenderStyle(t)).toEqual({
        panelFill: t.panelFill,
        linkStroke: t.linkStroke,
        opacity: t.opacity,
      });
    }
  });

  it("rejects malformed theme tokens rather than forwarding arbitrary style strings", () => {
    const bad = { ...get("midnight"), linkStroke: "url(javascript:danger)" };
    expect(() => infographicThemeRenderStyle(bad))
      .toThrow(/hex|color|theme|invalid/i);
  });

  it("has no effect on editable semantic structure or the 100-particle T17 motion", () => {
    const source = semantic();
    const snapshot = JSON.stringify(source);
    const original = createAuthoredInfographicFrame(2000, 800, 600, source);
    for (const id of ids) {
      const t = get(id);
      infographicThemeRenderStyle(t);
    }
    const again = createAuthoredInfographicFrame(2000, 800, 600, source);
    expect(again.scene).toEqual(original.scene);
    expect(again.groups).toEqual(original.groups);
    expect(again.presentation).toEqual(original.presentation);
    expect(JSON.stringify(source)).toBe(snapshot);
  });

  it("does not alter the strict v1 JSON envelope or contact an AI endpoint", () => {
    const source = semantic();
    const json = exportInfographicDemoJson(source, 800, 600);
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      for (const id of ids) {
        infographicThemeRenderStyle(get(id));
      }
      expect(exportInfographicDemoJson(source, 800, 600)).toBe(json);
      expect(json).not.toMatch(/"themeId"|"theme":|"palette":/);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
