import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import ExplorePage from "@/app/explore/page";
import { AkClassicExplore, AkExplorePageSelector } from "@/components/AkExplorePageSelector";
import AkStudentAdaptiveExplore from "@/components/AkStudentAdaptiveExplore";
import { ahRecipeById, AH_SEMANTIC_RECIPE_CATALOG } from "@/lib/semanticDotRecipeCatalog";
import {
  prepareAjDotSource, compileAjDotProfile,
  AJ_DEVICE_PRESETS, type AjDeviceProfile,
} from "@/lib/optimizedDotDensity";
import {
  prepareAiFidelityBundle, aiCameraForFocus, aiChangeFocus,
  aiInitialFocus, aiModeForFocus,
} from "@/lib/cameraAwareDotFidelity";

const source = (path: string): string =>
  readFileSync(resolve(process.cwd(), path), "utf8");
const profiles: readonly AjDeviceProfile[] = ["desktop","balanced","mobile"];
const fixtures = AH_SEMANTIC_RECIPE_CATALOG.map(x=>x.id);
const adaptive = () => createElement(AkStudentAdaptiveExplore);

describe("E4-B3C-AK — opt-in adaptive fidelity inside student Explore", () => {
  it("preserves the original StudentExplore as a synchronous classic default", () => {
    const page=ExplorePage({});
    expect(page.type).toBe(AkClassicExplore);
    expect(source("components/AkExplorePageSelector.tsx")).toContain("<StudentExplore />");
    expect(source("app/explore/page.tsx")).toContain("<AkClassicExplore />");
  });

  it("regression: old tests can render the full Classic Explore synchronously", () => {
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect((html.match(/<canvas\b/g)||[])).toHaveLength(1);
    expect(html).toContain('aria-label="Object inspector"');
    expect(html).toContain('aria-label="Move Earth"');
    expect(html).toContain('aria-label="Explore scene relationships"');
  });

  it("preserves classic URL choices including existing topic query parameters", async () => {
    for(const experience of [undefined,"classic","unknown",["adaptive","classic"]]) {
      const page=await AkExplorePageSelector({
        searchParams:Promise.resolve({experience}),
      });
      expect(page.type).toBe(AkClassicExplore);
    }
  });

  it("only the exact opt-in experience token activates the adaptive server route", async () => {
    const page=await AkExplorePageSelector({
      searchParams:Promise.resolve({experience:"adaptive"}),
    });
    expect(page.type).toBe(AkStudentAdaptiveExplore);
    const wrapper=ExplorePage({
      searchParams:Promise.resolve({experience:"adaptive"}),
    });
    expect(wrapper.type).toBe(AkExplorePageSelector);
  });

  it("includes a discoverable internal opt-in link with a route back", () => {
    const route=source("components/AkExplorePageSelector.tsx");
    const experience=source("components/AkStudentAdaptiveExplore.tsx");
    expect(route).toContain('href="/explore?experience=adaptive"');
    expect(experience).toContain('href="/explore"');
    expect(experience).toContain("Classic Explore lessons");
  });

  it("mounts actual existing learner navigation rather than a laboratory navbar", () => {
    const html=renderToStaticMarkup(adaptive());
    expect(html).toContain("DOT adaptive Explore learning experience");
    expect(html).toContain("DOT learning navigation");
    expect(html).toContain("Explore · Adaptive DOT illustration");
    expect(html).not.toContain("E4-B3C-AK");
  });

  it("offers four carefully authored semantic topics rather than open-ended AI prompts", () => {
    const html=renderToStaticMarkup(adaptive());
    for(const name of ["Rocket","Ringed planet","Flower","Neural network"]) {
      expect(html).toContain(name);
    }
    expect(html).toContain("Choose learning object");
    expect(html).not.toContain("<form");
  });

  it("begins with an object construction overview without selecting a part", () => {
    const html=renderToStaticMarkup(adaptive());
    expect(html).toContain("Whole-object overview");
    expect(html).toContain("Choose a part");
    expect(html).toContain('data-ak-camera="overview"');
    expect(html).toContain('data-ak-tier="skeleton"');
  });

  it("uses real AJ dots and semantic source paths, not a remote illustrative image", () => {
    const html=renderToStaticMarkup(adaptive());
    expect(html).toContain("<svg");
    expect(html).toContain("<circle");
    expect(html).toContain("<rect");
    expect(html).toContain("Interactive DOT illustration: Rocket");
    expect(html).not.toContain("<img");
  });

  it("defaults to a stable SSR balanced preset and maintains an explicit budget", () => {
    const html=renderToStaticMarkup(adaptive());
    expect(html).toContain("Balanced");
    expect(html).toContain("2000");
    expect(html).toContain("Display detail");
    expect(html).toContain('aria-pressed="true"');
  });

  it("offers all three depth actions and an explicit return-to-overview path", () => {
    const code=source("components/AkStudentAdaptiveExplore.tsx");
    expect(code).toContain('label:"Overview"');
    expect(code).toContain('label:"Object focus"');
    expect(code).toContain('label:"Look closer"');
    expect(code).toContain("Return to overview");
    expect(code).toContain('type:"overview"');
  });

  it("camera focus and fidelity are calculated from the accepted AH/AI/AJ models", () => {
    const code=source("components/AkStudentAdaptiveExplore.tsx");
    for(const required of [
      "prepareAjDotSource(","compileAjDotProfile(","prepareAiFidelityBundle(",
      "aiModeForFocus(","aiCameraForFocus(","aiChangeFocus(",
    ]) expect(code).toContain(required);
  });

  it("all four topics preserve part identities across profile changes", () => {
    for(const id of fixtures) {
      const recipe=ahRecipeById(id);
      const source=prepareAjDotSource(recipe);
      for(const profile of profiles) {
        const compiled=compileAjDotProfile(source,profile);
        for(const layer of Object.values(compiled.views)) {
          expect(layer.parts.map(x=>x.id)).toEqual(recipe.parts.map(x=>x.id));
          expect(layer.parts.map(x=>x.meaning)).toEqual(recipe.parts.map(x=>x.meaning));
        }
      }
    }
  });

  it("all modes remain within the actual device budget for each topic", () => {
    for(const id of fixtures) {
      const result=prepareAjDotSource(ahRecipeById(id));
      for(const profile of profiles) {
        const compiled=compileAjDotProfile(result,profile);
        const cap=AJ_DEVICE_PRESETS[profile].budget;
        expect(Object.values(compiled.views).every(v=>v.dotCount<=cap))
          .toBe(true);
      }
    }
  });

  it("focus and deeper inspection keep a selected part and increase camera zoom", () => {
    for(const id of fixtures) {
      const bundle=prepareAiFidelityBundle(ahRecipeById(id));
      for(const part of bundle.recipe.parts) {
        const focus=aiChangeFocus(bundle,aiInitialFocus(),{
          type:"select",partId:part.id,
        });
        const deep=aiChangeFocus(bundle,focus,{type:"deepen"});
        expect(aiModeForFocus(focus)).toBe("dot-stroke");
        expect(aiModeForFocus(deep)).toBe("dot-illustration");
        expect(aiCameraForFocus(bundle,deep).zoom)
          .toBeGreaterThan(aiCameraForFocus(bundle,focus).zoom);
      }
    }
  });

  it("changing the selected topic resets camera/part locally rather than mutating a scene", () => {
    const c=source("components/AkStudentAdaptiveExplore.tsx");
    expect(c).toContain("setRecipeId(next)");
    expect(c).toContain("setFocus(aiInitialFocus())");
    expect(c).toContain("AH_SEMANTIC_RECIPE_CATALOG.some");
    expect(c).not.toContain("saveScene");
    expect(c).not.toContain("applyScene");
  });

  it("uses real contour geometry for selected outlines instead of a persistent box", () => {
    const c=source("components/AkStudentAdaptiveExplore.tsx");
    expect(c).toContain('filter(p=>p.role==="contour")');
    expect(c).toContain("ak-contour-focus");
    expect(c).toContain('stroke="transparent" fill="transparent"');
    expect(c).not.toContain('stroke={active ? "#6ee7b7"');
  });

  it("supports keyboard activation of SVG parts and labeled HTML alternatives", () => {
    const html=renderToStaticMarkup(adaptive());
    const code=source("components/AkStudentAdaptiveExplore.tsx");
    expect(code).toContain('event.key==="Enter"||event.key===" "');
    expect(code).toContain("tabIndex={0}");
    expect(html).toContain("Focus Rocket hull");
    expect(html).toContain("Select a part by name");
    expect(html).toContain("Rocket hull");
    expect(html).toContain("Viewing window");
  });

  it("preserves learner-readable meaning on the inspector and politely announces changes", () => {
    const html=renderToStaticMarkup(adaptive());
    expect(html).toContain("DOT object inspector");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Nothing is saved or sent to Gemini");
  });

  it("stacks at narrow widths and retains navigation controls and depth buttons", () => {
    const code=source("components/AkStudentAdaptiveExplore.tsx");
    expect(code).toContain("lg:grid-cols-");
    expect(code).toContain("grid-cols-3");
    expect(code).toContain("flex flex-wrap");
    expect(code).toContain("min-w-0");
    expect(code).toContain("StudentNavigation");
  });

  it("switches auto profiles using a hydration-safe responsive viewport subscription", () => {
    const code=source("components/AkStudentAdaptiveExplore.tsx");
    expect(code).toContain("useSyncExternalStore(");
    expect(code).toContain('window.matchMedia("(max-width: 620px)")');
    expect(code).toContain('window.matchMedia("(min-width: 1150px)")');
    expect(code).toContain("serverProfile");
    expect(code).toContain("Auto");
  });

  it("respects reduced motion and keeps keyboard focus visibly styled", () => {
    const css=source("app/explore/ak-explore.css");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("transition: none !important");
    expect(css).toContain("animation: none !important");
    expect(css).toContain(":focus-visible");
  });

  it("adds no live Gemini API, vault access, persistence, executable SVG or external requests", () => {
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const bundle=prepareAiFidelityBundle(ahRecipeById("learning-rocket"));
      aiCameraForFocus(bundle,aiInitialFocus());
      expect(spy).not.toHaveBeenCalled();
      for(const path of [
        "app/explore/page.tsx",
        "components/AkExplorePageSelector.tsx",
        "components/AkStudentAdaptiveExplore.tsx",
        "app/explore/ak-explore.css",
      ]){
        const content=source(path);
        expect(content).not.toContain("LiveOnce");
        expect(content).not.toContain("process.env");
        expect(content).not.toContain("fetch(");
        expect(content).not.toContain("localStorage");
        expect(content).not.toContain("dangerouslySetInnerHTML");
        expect(content).not.toContain("gemini-");
      }
    } finally {
      spy.mockRestore();
    }
  });

  it("does not rewrite the original StudentExplore or the frozen providers", () => {
    const classic=source("components/StudentExplore.tsx");
    expect(classic).not.toContain("AkStudentAdaptiveExplore");
    expect(classic).not.toContain("compileAjDotProfile");
    const provider=source("app/api/ai/explore/route.ts");
    expect(provider).not.toContain("AkStudentAdaptiveExplore");
    const native=source("scripts/dot-gemini-ab-windows-once.ps1");
    expect(native).not.toContain("AkStudentAdaptiveExplore");
  });
});
