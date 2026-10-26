import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import AmC3BrakeVisualReview from "../components/AmC3BrakeVisualReview";
import { rimBrakeReference, sampleReferenceDots } from "../lib/rimBrakeReference";
import { diagnoseVisualPlan } from "../lib/visualQualityDiagnostics";

const componentSource = () =>
  readFileSync(resolve(process.cwd(), "components/AmC3BrakeVisualReview.tsx"), "utf8");
const pageSource = () =>
  readFileSync(resolve(process.cwd(), "app/am-c3-preview/page.tsx"), "utf8");

describe("E4-B3C-AM-C3B read-only visual quality review", () => {
  it("renders actual DOT circles and authored independent path contours", () => {
    const html = renderToStaticMarkup(createElement(AmC3BrakeVisualReview));
    expect(html).toContain("<svg");
    expect(html).toContain("<circle");
    expect(html).toContain("<polyline");
    expect(html).toContain("Read-only dot-built");
    expect(html).not.toContain("<img");
  });
  it("begins in blind uncaptioned mode rather than claiming visual acceptance", () => {
    const html = renderToStaticMarkup(createElement(AmC3BrakeVisualReview));
    expect(html).toContain("Blind silhouette inspection");
    expect(html).toContain("Reveal parts for inspection");
    expect(html).not.toContain(">Brake lever</text>");
    expect(html).toContain("not accepted");
    expect(html).toContain("human QA pending");
  });
  it("includes accessible switching and optional part inspection controls", () => {
    const html = renderToStaticMarkup(createElement(AmC3BrakeVisualReview));
    expect(html).toContain('aria-label="Rendering treatment"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain('aria-pressed="true"');
    expect(componentSource()).toContain('aria-label="Choose a semantic component"');
  });
  it("uses unique path ownership with finite scene coordinates", () => {
    const keys = rimBrakeReference.parts.flatMap(part=>part.paths.map(path=>part.id + "/" + path.id));
    expect(new Set(keys).size).toBe(keys.length);
    expect(diagnoseVisualPlan(rimBrakeReference)).toEqual([]);
  });
  it("keeps density inside curated fixture budget and preserves all semantic IDs", () => {
    const dots = sampleReferenceDots(rimBrakeReference,3.8);
    expect(dots.length).toBeGreaterThan(120);
    expect(dots.length).toBeLessThanOrEqual(rimBrakeReference.dotBudget!);
    expect(new Set(dots.map(dot=>dot.partId))).toEqual(new Set(rimBrakeReference.parts.map(p=>p.id)));
  });
  it("does not invoke provider network transport during server rendering", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      renderToStaticMarkup(createElement(AmC3BrakeVisualReview));
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
  it("keeps source and route offline, read-only and isolated from approved flow", () => {
    for (const src of [componentSource(),pageSource()]) {
      expect(src).not.toContain("fetch(");
      expect(src).not.toContain("process.env");
      expect(src).not.toContain("localStorage");
      expect(src).not.toContain("LiveOnce");
      expect(src).not.toContain("api/ai/");
      expect(src).not.toContain("dangerouslySetInnerHTML");
    }
    expect(pageSource()).toContain("AmC3BrakeVisualReview");
    expect(pageSource()).toContain("offline");
  });
  it("keeps responsive layout and explicit manual quality checkpoint", () => {
    expect(componentSource()).toContain("lg:grid-cols-");
    expect(componentSource()).toContain("sm:p-6");
    expect(componentSource()).toContain("pad–rim contact");
    expect(componentSource()).toContain("not yet visually approved");
  });
});
