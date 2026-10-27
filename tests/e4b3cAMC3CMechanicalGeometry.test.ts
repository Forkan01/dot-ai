import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { rimBrakeReference, sampleReferenceDots } from "../lib/rimBrakeReference";
import {
  createRimBrakeC3CReference, inspectC3CPadRimContacts,
  rimBrakeC3CEngaged, rimBrakeC3CReleased,
} from "../lib/rimBrakeC3CReference";
import { diagnoseVisualPlan, type Plan } from "../lib/visualQualityDiagnostics";
import AmC3CBrakeComparison from "../components/AmC3CBrakeComparison";

const source = (name: string) => readFileSync(resolve(process.cwd(), name), "utf8");
const componentPath = "components/AmC3CBrakeComparison.tsx";
const pagePath = "app/am-c3c-preview/page.tsx";

describe("E4-B3C-AM-C3C — offline mechanically coherent geometry candidate", () => {
  it("keeps old C3B immutable while creating independent reviewed candidate parts", () => {
    const old = JSON.stringify(rimBrakeReference);
    const revised = JSON.stringify(rimBrakeC3CEngaged);
    expect(rimBrakeReference.parts.map(p => p.id)).toEqual([
      "lever", "cable", "caliper", "left-pad", "right-pad", "wheel-rim"
    ]);
    expect(rimBrakeC3CEngaged.parts.map(p => p.id)).toEqual([
      "lever", "cable", "caliper", "left-pad", "right-pad", "wheel-rim", "tire"
    ]);
    expect(JSON.stringify(rimBrakeReference)).toBe(old);
    expect(JSON.stringify(rimBrakeC3CEngaged)).toBe(revised);
  });

  it("uses stable part IDs across released and engaged states", () => {
    expect(rimBrakeC3CEngaged.parts.map(p => p.id))
      .toEqual(rimBrakeC3CReleased.parts.map(p => p.id));
    expect(rimBrakeC3CEngaged.parts.flatMap(p => p.paths.map(x => p.id + "/" + x.id)))
      .toEqual(rimBrakeC3CReleased.parts.flatMap(p => p.paths.map(x => p.id + "/" + x.id)));
  });

  it("passes existing C2 geometry diagnostics in both states", () => {
    expect(diagnoseVisualPlan(rimBrakeC3CEngaged)).toEqual([]);
    expect(diagnoseVisualPlan(rimBrakeC3CReleased)).toEqual([]);
  });

  it("engaged pads meet the actual rim lines, not merely declared relation anchors", () => {
    for (const contact of inspectC3CPadRimContacts(rimBrakeC3CEngaged)) {
      expect(contact.horizontalGap).toBe(0);
      expect(contact.verticalOverlap).toBeGreaterThanOrEqual(20);
    }
  });

  it("released pads have meaningful clearance and do NOT claim contact", () => {
    const gaps = inspectC3CPadRimContacts(rimBrakeC3CReleased);
    expect(gaps.map(g => g.horizontalGap)).toEqual([12,12]);
    expect(gaps.every(g => g.verticalOverlap >= 20)).toBe(true);
    expect(rimBrakeC3CReleased.relations.every(r => r.kind !== "contacts")).toBe(true);
    expect(rimBrakeC3CEngaged.relations.filter(r => r.kind === "contacts")).toHaveLength(2);
  });

  it("detects artificially displaced pad-face geometry even if relation claims remain", () => {
    const parts = rimBrakeC3CEngaged.parts.map(part => part.id === "left-pad"
      ? { ...part, paths: part.paths.map(path => path.id === "pad-face"
        ? { ...path, points: path.points.map(q => ({...q, x:q.x-9})) } : path) }
      : part);
    const corrupt: Plan = { ...rimBrakeC3CEngaged, parts };
    expect(inspectC3CPadRimContacts(corrupt)[0].horizontalGap).toBe(9);
    expect(corrupt.relations.some(r => r.kind === "contacts")).toBe(true);
  });

  it("fails closed on nonexistent contact geometry", () => {
    const broken: Plan = { ...rimBrakeC3CEngaged, parts: rimBrakeC3CEngaged.parts.filter(p => p.id !== "wheel-rim") };
    expect(() => inspectC3CPadRimContacts(broken)).toThrow();
  });

  it("rejects undeclared stage", () => {
    expect(() => createRimBrakeC3CReference("mystery" as never)).toThrow();
  });

  it("retains path-owned deterministic DOT dots within scene bounds and budget", () => {
    for (const plan of [rimBrakeC3CEngaged,rimBrakeC3CReleased]) {
      const dots = sampleReferenceDots(plan,3.8);
      expect(dots).toEqual(sampleReferenceDots(plan,3.8));
      expect(dots.length).toBeGreaterThan(180);
      expect(dots.length).toBeLessThanOrEqual(plan.dotBudget!);
      expect(dots.every(q => q.x >= 0 && q.x <= 480 && q.y >= 0 && q.y <= 340)).toBe(true);
      expect(new Set(dots.map(q => q.partId)))
        .toEqual(new Set(plan.parts.map(p => p.id)));
    }
  });

  it("renders a clear offline side-by-side before/after using actual DOT marks", () => {
    const markup = renderToStaticMarkup(createElement(AmC3CBrakeComparison));
    expect((markup.match(/<svg/g) ?? []).length).toBe(2);
    expect(markup).toContain("<circle");
    expect(markup).toContain("<polyline");
    expect(markup).toContain("Previous geometry");
    expect(markup).toContain("Revised geometry");
    expect(markup).toContain("Pads engaged");
    expect(markup).toContain("0.0");
    expect(markup).toContain("drawing units");
    expect(markup).not.toContain("<img");
  });

  it("initially hides diagram part labels while retaining accessible controls", () => {
    const markup = renderToStaticMarkup(createElement(AmC3CBrakeComparison));
    expect(markup).toContain("Reveal labels and inspect");
    expect(markup).not.toContain('aria-label="Highlight a semantic component"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('aria-pressed="false"');
    expect(markup).not.toContain(">Cable / housing</text>");
    expect(source(componentPath)).toContain("aria-label=\"Highlight a semantic component\"");
  });

  it("does not make network requests during comparison rendering", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      renderToStaticMarkup(createElement(AmC3CBrakeComparison));
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });

  it("leaves existing production routes untouched and keeps C3C explicitly offline", () => {
    for (const file of [componentPath, pagePath, "lib/rimBrakeC3CReference.ts"]) {
      const code = source(file);
      expect(code).not.toContain("fetch(");
      expect(code).not.toContain("process.env");
      expect(code).not.toContain("localStorage");
      expect(code).not.toContain("LiveOnce");
      expect(code).not.toContain("dangerouslySetInnerHTML");
    }
    expect(source(pagePath)).toContain("AmC3CBrakeComparison");
    expect(source(pagePath)).toContain("offline");
  });

  it("maintains mobile-stacked comparison, no invented physical simulation", () => {
    const code = source(componentPath);
    expect(code).toContain("xl:grid-cols-2");
    expect(code).toContain("order-1 xl:order-2");
    expect(code).toContain("Switching states is not a physics simulation");
    expect(code).toContain("human review");
  });
});
