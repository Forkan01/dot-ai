import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  AH_SEMANTIC_RECIPE_CATALOG, ahRecipeById,
} from "@/lib/semanticDotRecipeCatalog";
import {
  aiCameraForFocus, aiChangeFocus, aiInitialFocus,
  prepareAiFidelityBundle,
} from "@/lib/cameraAwareDotFidelity";
import {
  AJ_DEVICE_PRESETS, ajSampleSemanticPath,
  prepareAjDotSource, compileAjDotProfile,
  type AjDeviceProfile,
} from "@/lib/optimizedDotDensity";
import type { AhCompiledPath } from "@/lib/semanticDotRecipes";
import AjDotPerformanceLab from "@/components/AjDotPerformanceLab";

const ids = AH_SEMANTIC_RECIPE_CATALOG.map(r => r.id);
const source = (id = "learning-rocket") =>
  prepareAjDotSource(ahRecipeById(id));
const profiles: AjDeviceProfile[] = ["desktop", "balanced", "mobile"];
const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const key = (p: {x: number; y: number}) =>
  p.x.toFixed(6) + "," + p.y.toFixed(6);

describe("E4-B3C-AJ — curvature-aware, nested budgeted DOT scenes", () => {
  it("defines explicit conservative desktop, balanced and mobile budgets", () => {
    expect(Object.keys(AJ_DEVICE_PRESETS)).toEqual(profiles);
    expect(AJ_DEVICE_PRESETS.desktop.budget).toBe(3600);
    expect(AJ_DEVICE_PRESETS.balanced.budget).toBe(2000);
    expect(AJ_DEVICE_PRESETS.mobile.budget).toBe(1100);
  });

  it("prepares deterministic pure geometry for four accepted semantic recipes", () => {
    for (const id of ids) {
      const recipe = ahRecipeById(id);
      const before = JSON.stringify(recipe);
      const first = prepareAjDotSource(recipe);
      const second = prepareAjDotSource(recipe);
      expect(first).toEqual(second);
      expect(first).not.toBe(second);
      expect(JSON.stringify(recipe)).toBe(before);
      expect(first.recipe.id).toBe(id);
      expect(first.sourceAHDotCount).toBeGreaterThan(100);
    }
  });

  it("keeps all semantic part IDs and teaching explanations unchanged", () => {
    for (const id of ids) {
      const s = source(id);
      for (const profile of profiles) {
        const output = compileAjDotProfile(s, profile);
        for (const view of Object.values(output.views)) {
          expect(view.parts.map(p => p.id))
            .toEqual(s.recipe.parts.map(p => p.id));
          expect(view.parts.map(p => p.meaning))
            .toEqual(s.recipe.parts.map(p => p.meaning));
        }
      }
    }
  });

  it("never exceeds per-profile active DOT budgets across all four recipes", () => {
    for (const id of ids) {
      const s = source(id);
      for (const profile of profiles) {
        const result = compileAjDotProfile(s, profile);
        const cap = AJ_DEVICE_PRESETS[profile].budget;
        for (const view of Object.values(result.views)) {
          expect(view.dotCount).toBeLessThanOrEqual(cap);
          expect(view.dotCount).toBeGreaterThan(0);
          expect(view.budget).toBe(cap);
          expect(view.profile).toBe(profile);
        }
      }
    }
  });

  it("reduces high-detail density from desktop to balanced to mobile", () => {
    for (const id of ids) {
      const s = source(id);
      const counts = profiles.map(p =>
        compileAjDotProfile(s, p).views["dot-illustration"].dotCount);
      expect(counts[0]).toBeGreaterThan(counts[1]);
      expect(counts[1]).toBeGreaterThan(counts[2]);
    }
  });

  it("increases density from Skeleton to Stroke to Illustration in each profile", () => {
    for (const id of ids) {
      for (const p of profiles) {
        const b = compileAjDotProfile(source(id), p);
        expect(b.views.skeleton.dotCount)
          .toBeLessThan(b.views["dot-stroke"].dotCount);
        expect(b.views["dot-stroke"].dotCount)
          .toBeLessThan(b.views["dot-illustration"].dotCount);
      }
    }
  });

  it("makes Skeleton coordinates a subset of Stroke and Illustration", () => {
    for (const id of ids) {
      for (const profile of profiles) {
        const v = compileAjDotProfile(source(id), profile).views;
        const compact = v.skeleton.parts;
        for (let j = 0; j < compact.length; j++) {
          const strokeDots = new Set(v["dot-stroke"].parts[j].dots.map(key));
          const detailedDots = new Set(v["dot-illustration"].parts[j].dots.map(key));
          for (const dot of compact[j].dots) {
            expect(strokeDots.has(key(dot))).toBe(true);
            expect(detailedDots.has(key(dot))).toBe(true);
          }
        }
      }
    }
  });

  it("keeps Stroke dot coordinates present in the detailed illustration", () => {
    for (const id of ids) {
      for (const profile of profiles) {
        const views = compileAjDotProfile(source(id), profile).views;
        for (let j = 0; j < views["dot-stroke"].parts.length; j++) {
          const detailed = new Set(views["dot-illustration"].parts[j].dots.map(key));
          for (const dot of views["dot-stroke"].parts[j].dots) {
            expect(detailed.has(key(dot))).toBe(true);
          }
        }
      }
    }
  });

  it("retains open endpoints and high-curvature corners in all quality tiers", () => {
    const s = source();
    const hull = s.masterParts.find(p => p.id === "hull")!;
    const outline = hull.paths.find(p => p.id === "main-hull")!;
    expect(outline.points.some(p => p.mandatory)).toBe(true);
    for (const profile of profiles) {
      const b = compileAjDotProfile(s, profile);
      for (const mode of ["skeleton","dot-stroke","dot-illustration"] as const) {
        const positions = new Set(b.views[mode].parts
          .find(p => p.id === "hull")!.dots.map(key));
        for (const pt of outline.points.filter(p => p.mandatory)) {
          expect(positions.has(key(pt))).toBe(true);
        }
      }
    }
  });

  it("adds more samples around sharp corners than equally long straight lines", () => {
    const base = {
      id: "edge", role: "contour" as const,
      closed: false, color: "#00ffff", fillHint: false,
    };
    const straight: AhCompiledPath = {
      ...base, points: [{x:0,y:0},{x:80,y:0}],
    };
    const corner: AhCompiledPath = {
      ...base, points: [{x:0,y:0},{x:40,y:0},{x:40,y:40}],
    };
    const linear = ajSampleSemanticPath(straight);
    const curved = ajSampleSemanticPath(corner);
    expect(curved.length).toBeGreaterThan(linear.length);
    expect(curved.some(p => p.mandatory && p.x === 40 && p.y === 0))
      .toBe(true);
  });

  it("retains exact start/end on open strokes without artificial connecting paths", () => {
    const points = ajSampleSemanticPath({
      id: "stem", role: "structure", color: "#00ff00",
      closed: false, fillHint: false,
      points: [{x:7,y:18},{x:7,y:80}],
    });
    expect(points[0].x).toBe(7);
    expect(points[0].y).toBe(18);
    expect(points[points.length - 1].x).toBe(7);
    expect(points[points.length - 1].y).toBe(80);
    expect(points.every(p => p.x === 7)).toBe(true);
  });

  it("does not double-join closed ellipses or create a seam duplicate", () => {
    const globe = source("ringed-planet").masterParts
      .find(p => p.id === "globe")!.paths
      .find(p => p.id === "globe-rim")!;
    expect(globe.points.length).toBeGreaterThan(20);
    expect(key(globe.points[0]))
      .not.toBe(key(globe.points[globe.points.length - 1]));
  });

  it("rejects untrusted and nonfinite path geometries", () => {
    const base = {
      id: "bad", role: "contour" as const, color: "#123456",
      closed: false, fillHint: false,
    };
    expect(() => ajSampleSemanticPath({...base,points:[]})).toThrow();
    expect(() => ajSampleSemanticPath({
      ...base,points:[{x:0,y:0},{x:NaN,y:40}],
    })).toThrow();
    expect(() => ajSampleSemanticPath({
      ...base,points:[{x:1,y:1},{x:1,y:1}],
    })).toThrow();
  });

  it("rejects invalid profile keys including inherited property names", () => {
    const src = source();
    for (const invalid of ["auto","toString","__proto__","oversized"]) {
      expect(() => compileAjDotProfile(src, invalid as AjDeviceProfile))
        .toThrow();
    }
  });

  it("rejects corrupted source flags rather than pretending safe compilation", () => {
    const src = source();
    expect(() => compileAjDotProfile({
      ...src, providerRequests: 1 as never,
    }, "mobile")).toThrow();
    expect(() => compileAjDotProfile({
      ...src, sceneMutations: 1 as never,
    }, "desktop")).toThrow();
  });

  it("changing device budgets never changes named semantic path topology", () => {
    for (const id of ids) {
      const s = source(id);
      const baseline = compileAjDotProfile(s,"desktop");
      for (const profile of profiles) {
        const other = compileAjDotProfile(s,profile);
        for (const mode of ["dot-stroke","dot-illustration"] as const) {
          expect(other.views[mode].parts.map(p =>
            p.strokes.map(stroke => stroke.id)
          )).toEqual(baseline.views[mode].parts.map(p =>
            p.strokes.map(stroke => stroke.id)
          ));
        }
      }
    }
  });

  it("keeps science content and previously accepted AH source immutable", () => {
    const s = source("flower-anatomy");
    const before = JSON.stringify(s);
    for (const profile of profiles) compileAjDotProfile(s, profile);
    expect(JSON.stringify(s)).toBe(before);
  });

  it("produces no NaN, Infinity or missing semantic part coordinates", () => {
    for (const id of ids) {
      for (const profile of profiles) {
        const s = compileAjDotProfile(source(id), profile);
        for (const view of Object.values(s.views)) {
          for (const p of view.parts) {
            expect(p.dots.length).toBeGreaterThan(0);
            for (const dot of p.dots) {
              expect(Number.isFinite(dot.x) && Number.isFinite(dot.y))
                .toBe(true);
            }
          }
        }
      }
    }
  });

  it("uses exactly one master lattice with three derivative fidelity levels", () => {
    const s = source("neural-network");
    const profile = compileAjDotProfile(s,"mobile");
    expect(Object.keys(profile.views)).toEqual([
      "skeleton","dot-stroke","dot-illustration",
    ]);
    expect(profile.views.skeleton.masterStride)
      .toBeGreaterThan(profile.views["dot-stroke"].masterStride);
    expect(profile.views["dot-stroke"].masterStride)
      .toBeGreaterThan(profile.views["dot-illustration"].masterStride);
    expect(profile.views["dot-illustration"].curvatureAware).toBe(true);
    expect(profile.views.skeleton.alignedAcrossFidelity).toBe(true);
  });

  it("preserves camera selection and numeric framing from accepted AI", () => {
    const r = ahRecipeById("learning-rocket");
    const b = prepareAiFidelityBundle(r);
    const focus = aiChangeFocus(b, aiInitialFocus(), {
      type:"select",partId:"hull",
    });
    const zoom = aiCameraForFocus(b, focus);
    const aj = compileAjDotProfile(prepareAjDotSource(r),"balanced");
    expect(zoom.zoom).toBeGreaterThanOrEqual(1);
    expect(aj.views["dot-stroke"].parts.find(p=>p.id==="hull")?.id).toBe("hull");
  });

  it("keeps selected contour segments as separate authentic authored geometry", () => {
    const r=compileAjDotProfile(source(),"balanced");
    const hull=r.views["dot-illustration"].parts.find(p=>p.id==="hull")!;
    expect(hull.strokes.some(s=>s.id==="main-hull"&&s.role==="contour"))
      .toBe(true);
    expect(hull.strokes.some(s=>s.id==="body-seam"&&s.role==="structure"))
      .toBe(true);
  });

  it("server-renders bounded DOT objects with real SVG circles", () => {
    const html=renderToStaticMarkup(createElement(AjDotPerformanceLab));
    expect(html).toContain("<svg");
    expect(html).toContain("<circle");
    expect(html).toContain('aria-label="Curvature-aware DOT scene: Rocket"');
    expect(html).toContain('data-aj-camera="overview"');
    expect(html).toContain('data-aj-tier="skeleton"');
    expect(html).toContain('data-aj-count=');
  });

  it("renders four object presets, responsive native controls and semantic inspection", () => {
    const html=renderToStaticMarkup(createElement(AjDotPerformanceLab));
    for(const label of ["Rocket","Ringed planet","Flower","Neural network"]) {
      expect(html).toContain(label);
    }
    expect(html).toContain("Auto viewport");
    expect(html).toContain("Balanced");
    expect(html).toContain("Mobile");
    expect(html).toContain("Semantic object inspector");
    expect(html).toContain("Deep Inspect");
    expect(html).toContain('aria-live="polite"');
  });

  it("uses a genuine responsive viewport profile rather than pretending to benchmark FPS", () => {
    const code=read("components/AjDotPerformanceLab.tsx");
    expect(code).toContain('window.matchMedia("(max-width: 620px)")');
    expect(code).toContain('window.matchMedia("(min-width: 1150px)")');
    expect(code).toContain('addEventListener("change", onChange)');
    expect(code).toContain("useSyncExternalStore(");
    expect(code).toContain("optimized.maximumDots");
    expect(code).toContain("not measured frame rates");
    expect(code).toContain("lg:grid-cols-");
  });

  it("eliminates persistent three-layer SVG mounting and rectangular selected highlights", () => {
    const code=read("components/AjDotPerformanceLab.tsx");
    expect(code).toContain("const outgoing =");
    expect(code).toContain("{outgoing && (");
    expect(code).not.toContain("MODE_ORDER.map(");
    expect(code).toContain("aj-contour-focus");
    expect(code).toContain('stroke="transparent"');
    expect(code).not.toContain('stroke={active ? "#6ee7b7"');
  });

  it("supports keyboard, visible focus rings and reduced-motion transitions", () => {
    const code=read("components/AjDotPerformanceLab.tsx");
    const css=read("app/aj-preview/aj-preview.css");
    expect(code).toContain('event.key === "Enter" || event.key === " "');
    expect(code).toContain("tabIndex={0}");
    expect(code).toContain("onKeyDown={event => onHitKey(event, part.id)}");
    expect(code).toContain("focus-visible");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("transition: none !important");
    expect(css).toContain("animation: none !important");
  });

  it("remains strictly offline, readonly, and confined to AJ new files", () => {
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const s=source();
      compileAjDotProfile(s,"mobile");
      expect(spy).not.toHaveBeenCalled();
      for(const path of [
        "lib/optimizedDotDensity.ts",
        "components/AjDotPerformanceLab.tsx",
        "app/aj-preview/page.tsx",
      ]) {
        const code=read(path);
        expect(code).not.toContain("LiveOnce");
        expect(code).not.toContain("fetch(");
        expect(code).not.toContain("process.env");
        expect(code).not.toContain("localStorage");
        expect(code).not.toContain("dangerouslySetInnerHTML");
      }
      for(const frozen of [
        "lib/semanticDotRecipes.ts",
        "lib/cameraAwareDotFidelity.ts",
        "app/ai-preview/page.tsx",
        "app/api/ai/explore/route.ts",
        "scripts/dot-gemini-ab-windows-once.ps1",
      ]) {
        const code=read(frozen);
        expect(code).not.toContain("AjDotPerformanceLab");
        expect(code).not.toContain("optimizedDotDensity");
      }
    } finally {
      spy.mockRestore();
    }
  });
});
