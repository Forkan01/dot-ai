import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  AH_SEMANTIC_RECIPE_CATALOG, ahRecipeById,
} from "@/lib/semanticDotRecipeCatalog";
import {
  AI_FIDELITY_PHASES, aiCameraForFocus, aiChangeFocus,
  aiInitialFocus, aiModeForFocus, aiPartBounds, aiPartHitBox,
  aiSelectedPart, prepareAiFidelityBundle,
} from "@/lib/cameraAwareDotFidelity";
import AiCameraAwareFidelityExperience from "@/components/AiCameraAwareFidelityExperience";

const ids = AH_SEMANTIC_RECIPE_CATALOG.map(x => x.id);
const bundle = (id = "learning-rocket") =>
  prepareAiFidelityBundle(ahRecipeById(id));
const file = (path: string): string =>
  readFileSync(resolve(process.cwd(), path), "utf8");

describe("E4-B3C-AI — camera-aware adaptive semantic DOT fidelity", () => {
  it("maps Overview, Object Focus and Deep Inspect to exact AG tiers", () => {
    expect([
      AI_FIDELITY_PHASES.overview.mode,
      AI_FIDELITY_PHASES.focus.mode,
      AI_FIDELITY_PHASES.deep.mode,
    ]).toEqual(["skeleton", "dot-stroke", "dot-illustration"]);
  });

  it("starts in an unselected, unzoomed, fully readable overview", () => {
    const b = bundle(), state = aiInitialFocus();
    expect(state).toEqual({phase:"overview",selectedPartId:null});
    expect(aiModeForFocus(state)).toBe("skeleton");
    expect(aiCameraForFocus(b,state)).toEqual({
      x:0,y:0,zoom:1,durationMs:650,
    });
  });

  it("compiles all four AH recipes as three independent deterministic views", () => {
    for (const id of ids) {
      const b=bundle(id);
      expect(b.recipe.id).toBe(id);
      expect(Object.keys(b.views)).toEqual([
        "skeleton","dot-stroke","dot-illustration",
      ]);
      expect(b.views.skeleton.dotCount)
        .toBeLessThan(b.views["dot-stroke"].dotCount);
      expect(b.views["dot-stroke"].dotCount)
        .toBeLessThan(b.views["dot-illustration"].dotCount);
    }
  });

  it("keeps semantic part IDs identical in every fidelity tier", () => {
    for(const id of ids) {
      const b=bundle(id), original=b.recipe.parts.map(p=>p.id);
      for (const view of Object.values(b.views)) {
        expect(view.parts.map(p=>p.id)).toEqual(original);
        expect(view.recipeId).toBe(id);
      }
    }
  });

  it("selecting the rocket viewing window switches automatically to Dot Stroke", () => {
    const b=bundle();
    const s=aiChangeFocus(b,aiInitialFocus(),{
      type:"select",partId:"window",
    });
    expect(s).toEqual({phase:"focus",selectedPartId:"window"});
    expect(aiModeForFocus(s)).toBe("dot-stroke");
    expect(aiSelectedPart(b,s)?.label).toBe("Viewing window");
  });

  it("deep inspection automatically uses detailed DOT illustration", () => {
    const b=bundle(),focus=aiChangeFocus(b,aiInitialFocus(),{
      type:"select",partId:"fins",
    });
    const deep=aiChangeFocus(b,focus,{type:"deepen"});
    expect(deep).toEqual({phase:"deep",selectedPartId:"fins"});
    expect(aiModeForFocus(deep)).toBe("dot-illustration");
    expect(aiSelectedPart(b,deep)?.meaning).toContain("Fins");
  });

  it("deep never zooms out even for very wide network connection parts", () => {
    for(const id of ids) {
      const b=bundle(id);
      for(const part of b.recipe.parts) {
        const focus=aiChangeFocus(b,aiInitialFocus(),{
          type:"select",partId:part.id,
        });
        const deep=aiChangeFocus(b,focus,{type:"deepen"});
        const a=aiCameraForFocus(b,focus);
        const z=aiCameraForFocus(b,deep);
        expect(z.zoom).toBeGreaterThan(a.zoom);
        expect(z.zoom).toBeLessThanOrEqual(3.15);
      }
    }
  });

  it("centers camera on selected DOT geometry, not on hardcoded coordinates", () => {
    for(const id of ids) {
      const b=bundle(id);
      for(const part of b.recipe.parts) {
        const focus=aiChangeFocus(b,aiInitialFocus(),{
          type:"select",partId:part.id,
        });
        const camera=aiCameraForFocus(b,focus);
        const compiled=b.views["dot-illustration"].parts.find(
          p=>p.id===part.id
        )!;
        const bounds=aiPartBounds(compiled);
        expect(camera.x+bounds.centerX*camera.zoom)
          .toBeCloseTo(b.recipe.viewport.width/2);
        expect(camera.y+bounds.centerY*camera.zoom)
          .toBeCloseTo(b.recipe.viewport.height/2);
      }
    }
  });

  it("uses highest-detail point bounds for stable crossfade camera framing", () => {
    const b=bundle("flower-anatomy");
    const focus=aiChangeFocus(b,aiInitialFocus(),{
      type:"select",partId:"petals",
    });
    const deep=aiChangeFocus(b,focus,{type:"deepen"});
    const f=aiCameraForFocus(b,focus),d=aiCameraForFocus(b,deep);
    const center=aiPartBounds(b.views["dot-illustration"].parts[0]);
    expect(f.x+center.centerX*f.zoom).toBeCloseTo(240);
    expect(d.x+center.centerX*d.zoom).toBeCloseTo(240);
  });

  it("supports returning from Deep Inspect to Object Focus", () => {
    const b=bundle();
    const f=aiChangeFocus(b,aiInitialFocus(),{
      type:"select",partId:"engine",
    });
    const deep=aiChangeFocus(b,f,{type:"deepen"});
    expect(aiChangeFocus(b,deep,{type:"focus"})).toEqual(f);
  });

  it("returns to full original overview and clears selected part", () => {
    const b=bundle(),s=aiChangeFocus(b,aiInitialFocus(),{
      type:"select",partId:"hull",
    });
    expect(aiChangeFocus(b,s,{type:"overview"}))
      .toEqual(aiInitialFocus());
  });

  it("selecting a different object closes Deep Inspect cleanly", () => {
    const b=bundle();
    const focus=aiChangeFocus(b,aiInitialFocus(),{
      type:"select",partId:"hull",
    });
    const deep=aiChangeFocus(b,focus,{type:"deepen"});
    expect(aiChangeFocus(b,deep,{type:"select",partId:"window"}))
      .toEqual({phase:"focus",selectedPartId:"window"});
  });

  it("rejects Deep Inspect and Focus with no selected object", () => {
    const b=bundle();
    for(const type of ["deepen","focus"] as const) {
      expect(()=>aiChangeFocus(b,aiInitialFocus(),{type})).toThrow();
    }
  });

  it("rejects nonexistent or inherited object IDs", () => {
    const b=bundle();
    for(const partId of ["unknown","toString","__proto__"]) {
      expect(()=>aiChangeFocus(b,aiInitialFocus(),{
        type:"select",partId,
      })).toThrow();
    }
  });

  it("rejects inconsistent fidelity and camera focus states", () => {
    expect(()=>aiModeForFocus({
      phase:"overview",selectedPartId:"hull",
    })).toThrow();
    expect(()=>aiModeForFocus({
      phase:"deep",selectedPartId:null,
    })).toThrow();
  });

  it("derives clickable hitbox bounds from actual detailed part dots", () => {
    for(const id of ids) {
      const b=bundle(id);
      for(const part of b.views["dot-illustration"].parts) {
        const hit=aiPartHitBox(part);
        expect(hit.width).toBeGreaterThan(24);
        expect(hit.height).toBeGreaterThan(24);
        for(const dot of part.dots) {
          expect(dot.x).toBeGreaterThanOrEqual(hit.x);
          expect(dot.x).toBeLessThanOrEqual(hit.x+hit.width);
          expect(dot.y).toBeGreaterThanOrEqual(hit.y);
          expect(dot.y).toBeLessThanOrEqual(hit.y+hit.height);
        }
      }
    }
  });

  it("rejects degenerate or nonfinite selected DOT point geometry", () => {
    const part=bundle().views["dot-illustration"].parts[0];
    expect(()=>aiPartBounds({...part,dots:[]})).toThrow();
    const damaged=part.dots.map((dot,i)=>i===1
      ? {...dot,x:NaN}:dot);
    expect(()=>aiPartBounds({...part,dots:damaged})).toThrow();
  });

  it("caps zoom and preserves finite camera translations", () => {
    for(const id of ids) {
      const b=bundle(id);
      for(const part of b.recipe.parts) {
        for(const phase of ["focus","deep"] as const) {
          const camera=aiCameraForFocus(b,{
            phase,selectedPartId:part.id,
          });
          expect(camera.zoom).toBeGreaterThanOrEqual(1);
          expect(camera.zoom).toBeLessThanOrEqual(3.15);
          expect(Number.isFinite(camera.x)).toBe(true);
          expect(Number.isFinite(camera.y)).toBe(true);
          expect(camera.durationMs).toBe(650);
        }
      }
    }
  });

  it("retains the educational meaning and semantic part identity in all modes", () => {
    const b=bundle("neural-network");
    const initial=aiInitialFocus();
    for(const part of b.recipe.parts) {
      const s=aiChangeFocus(b,initial,{
        type:"select",partId:part.id,
      });
      const deep=aiChangeFocus(b,s,{type:"deepen"});
      expect(aiSelectedPart(b,s)).toEqual(part);
      expect(aiSelectedPart(b,deep)).toEqual(part);
    }
    expect(aiSelectedPart(b,initial)).toBeNull();
  });

  it("does not mutate the source recipe during a complete camera tour", () => {
    const input=ahRecipeById("ringed-planet");
    const before=JSON.stringify(input);
    const b=prepareAiFidelityBundle(input);
    for(const part of b.recipe.parts) {
      const focus=aiChangeFocus(b,aiInitialFocus(),{
        type:"select",partId:part.id,
      });
      aiCameraForFocus(b,focus);
      aiCameraForFocus(b,aiChangeFocus(b,focus,{type:"deepen"}));
    }
    expect(JSON.stringify(input)).toBe(before);
    expect(b.providerRequests).toBe(0);
    expect(b.sceneMutations).toBe(0);
  });

  it("server-renders visible DOT SVG circles with three fidelity layers", () => {
    const html=renderToStaticMarkup(
      createElement(AiCameraAwareFidelityExperience)
    );
    expect(html).toContain("<svg");
    expect(html).toContain("<circle");
    expect(html).toContain('data-ai-tier="skeleton"');
    expect(html).toContain('data-ai-tier="dot-stroke"');
    expect(html).toContain('data-ai-tier="dot-illustration"');
    expect(html).toContain('data-ai-camera="overview"');
  });

  it("renders part buttons with keyboard fallback and readable inspector text", () => {
    const html=renderToStaticMarkup(
      createElement(AiCameraAwareFidelityExperience)
    );
    expect((html.match(/data-ai-hit=/g)||[]).length).toBe(4);
    expect(html).toContain("Semantic parts");
    expect(html).toContain("Select named object parts");
    expect(html).toContain("Focus Rocket hull");
    expect(html).toContain("Camera-aware learning");
    expect(html).toContain('aria-live="polite"');
  });

  it("includes accessible native controls and focusable SVG hit targets", () => {
    const source=file("components/AiCameraAwareFidelityExperience.tsx");
    expect(source).toContain('e.key === "Enter" || e.key === " "');
    expect(source).toContain("tabIndex={0}");
    expect(source).toContain("onKeyDown={event => onObjectKey(event, part.id)}");
    expect(source).toContain("aria-pressed={active}");
    expect(source).toContain("disabled={disabled}");
    expect(source).toContain("lg:grid-cols-");
    expect(source).toContain("sm:grid-cols-2");
  });

  it("honors reduced-motion preferences for both camera and density crossfade", () => {
    const css=file("app/ai-preview/ai-preview.css");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain(".ai-camera-world");
    expect(css).toContain(".ai-fidelity-layer");
    expect(css).toContain("transition: none !important");
    expect(css).toContain("focus-visible");
  });

  it("does not call Gemini, access credentials, persist scenes, or alter frozen routes", () => {
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      const b=bundle();
      aiChangeFocus(b,aiInitialFocus(),{
        type:"select",partId:"window",
      });
      expect(spy).not.toHaveBeenCalled();
      const newFiles=[
        "lib/cameraAwareDotFidelity.ts",
        "components/AiCameraAwareFidelityExperience.tsx",
        "app/ai-preview/page.tsx",
      ];
      for(const path of newFiles) {
        const contents=file(path);
        expect(contents).not.toContain("LiveOnce");
        expect(contents).not.toContain("fetch(");
        expect(contents).not.toContain("localStorage");
        expect(contents).not.toContain("process.env");
        expect(contents).not.toContain("dangerouslySetInnerHTML");
      }
      for(const previous of [
        "app/af-preview/page.tsx",
        "app/ag-preview/page.tsx",
        "app/ah-preview/page.tsx",
        "app/api/ai/explore/route.ts",
        "scripts/dot-gemini-ab-windows-once.ps1",
      ]) {
        const contents=file(previous);
        expect(contents).not.toContain("AiCameraAwareFidelityExperience");
        expect(contents).not.toContain("cameraAwareDotFidelity");
      }
    } finally {
      spy.mockRestore();
    }
  });
});
