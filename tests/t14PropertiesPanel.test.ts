import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DotWorkspace from "@/components/DotWorkspace";
import ObjectPropertiesPanel from "@/components/ObjectPropertiesPanel";
import type { PreviewObjectProperties } from "@/lib/objectProperties";
import { parsePropertyInput } from "@/lib/propertyInput";

const EARTH: PreviewObjectProperties = {
  id: "earth",
  label: "Earth",
  x: 0.72,
  y: 0.53,
  scale: 0.3,
  rotationDegrees: 0,
};

const SUN: PreviewObjectProperties = {
  id: "sun",
  label: "Sun",
  x: 0.28,
  y: 0.47,
  scale: 0.55,
  rotationDegrees: 90,
};

function renderPanel(properties: PreviewObjectProperties | null) {
  return renderToStaticMarkup(
    createElement(ObjectPropertiesPanel, {
      properties,
      onChange: vi.fn(),
    })
  );
}

describe("T14 editable object Properties panel", () => {
  it("shows an accessible empty state before selecting an object", () => {
    const html = renderPanel(null);

    expect(html).toContain('aria-label="Object properties"');
    expect(html).toContain("Select an object");
    expect(html).not.toContain('aria-label="Position X"');
  });

  it("shows the selected object name and four labeled numeric controls", () => {
    const html = renderPanel(EARTH);

    expect(html).toContain("Earth");
    expect(html).toContain('aria-label="Position X"');
    expect(html).toContain('aria-label="Position Y"');
    expect(html).toContain('aria-label="Scale"');
    expect(html).toContain('aria-label="Rotation (degrees)"');
    expect(html.match(/type="number"/g)).toHaveLength(4);
    for (const expected of [
      'value="0.72"',
      'value="0.53"',
      'value="0.3"',
      'value="0"',
    ]) {
      expect(html).toContain(expected);
    }
  });

  it("renders current Sun values rather than Earth defaults or stale values", () => {
    const sun = renderPanel(SUN);
    const movedSun = renderPanel({ ...SUN, x: 0.6, scale: 0.8 });

    expect(sun).toContain("Sun");
    expect(sun).toContain('value="0.28"');
    expect(sun).toContain('value="90"');
    expect(movedSun).toContain('value="0.6"');
    expect(movedSun).toContain('value="0.8"');
    expect(movedSun).not.toContain('value="0.28"');
  });

  it("exposes normalized X/Y bounds and accessible field instructions", () => {
    const html = renderPanel(EARTH);

    expect(html).toContain('min="0"');
    expect(html).toContain('max="1"');
    expect(html).toContain("0–1");
  });

  it("marks Scale as positive and Rotation as signed degrees", () => {
    const html = renderPanel(EARTH);

    expect(html).toContain('aria-label="Scale"');
    expect(html).toContain('aria-label="Rotation (degrees)"');
    expect(html).toContain('step="0.01"');
    expect(html).toContain("degrees");
  });

  it("parses valid normalized positions including zero and one", () => {
    expect(parsePropertyInput("x", "0")).toEqual({ x: 0 });
    expect(parsePropertyInput("y", "1")).toEqual({ y: 1 });
    expect(parsePropertyInput("x", "0.375")).toEqual({ x: 0.375 });
  });

  it("rejects positions beyond the normalized canvas", () => {
    expect(parsePropertyInput("x", "-0.01")).toBeNull();
    expect(parsePropertyInput("x", "1.01")).toBeNull();
    expect(parsePropertyInput("y", "2")).toBeNull();
  });

  it("accepts finite positive fractional scale values", () => {
    expect(parsePropertyInput("scale", "0.05")).toEqual({ scale: 0.05 });
    expect(parsePropertyInput("scale", "1.25")).toEqual({ scale: 1.25 });
  });

  it("rejects zero or negative scale", () => {
    expect(parsePropertyInput("scale", "0")).toBeNull();
    expect(parsePropertyInput("scale", "-1")).toBeNull();
  });

  it("accepts finite signed angles in degrees without wrapping", () => {
    expect(parsePropertyInput("rotationDegrees", "-45"))
      .toEqual({ rotationDegrees: -45 });
    expect(parsePropertyInput("rotationDegrees", "720"))
      .toEqual({ rotationDegrees: 720 });
  });

  it("never treats a blank, incomplete, or non-finite input as zero", () => {
    for (const input of ["", " ", "  ", "-", ".", "abc", "NaN", "Infinity", "0,5", "1e999"]) {
      expect(parsePropertyInput("x", input)).toBeNull();
      expect(parsePropertyInput("rotationDegrees", input)).toBeNull();
    }
  });

  it("preserves the legacy Shape Morph demo as the initial workspace mode", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));

    expect(html).toContain("Shape Morph Demo");
    expect(html).toContain('aria-label="Start playback"');
    expect(html).toContain("Sun &amp; Earth");
    expect(html).not.toContain('aria-label="Object properties"');
  });
});
