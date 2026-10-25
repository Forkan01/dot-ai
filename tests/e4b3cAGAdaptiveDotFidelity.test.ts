import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  acSyntheticPhotosynthesisEnvelope, previewGeminiAsDotLessons,
} from "@/lib/geminiDotOfflineBridge";
import {
  buildPhotosynthesisVisualStory,
  type PhotosynthesisConcept,
} from "@/lib/photosynthesisDotVisuals";
import {
  DOT_FIDELITY_LEVELS, buildDotFidelityView,
  dotFidelityPaths, dotFidelityScenePreview, resampleDotStroke,
} from "@/lib/dotVisualFidelity";
import AgDotFidelityGallery from "@/components/AgDotFidelityGallery";

const original = () => buildPhotosynthesisVisualStory(
  previewGeminiAsDotLessons(acSyntheticPhotosynthesisEnvelope()).steps
);
const allIds: PhotosynthesisConcept[] = [
  "sunlight","leaf","roots","carbon-dioxide","water","sugar","oxygen",
];
const gallerySource = () => readFileSync(resolve(process.cwd(),
  "components/AgDotFidelityGallery.tsx"),"utf8");
const scenePreview = (id: PhotosynthesisConcept = "leaf") =>
  dotFidelityScenePreview(original(),id);

describe("E4-B3C-AG — reusable adaptive dot fidelity, offline by design", () => {
  it("names the three approved rendering tiers in increasing detail", () => {
    expect(DOT_FIDELITY_LEVELS.map(x=>x.mode)).toEqual([
      "skeleton","dot-stroke","dot-illustration",
    ]);
    expect(DOT_FIDELITY_LEVELS.map(x=>x.title)).toEqual([
      "Dot Skeleton","Dot Stroke","Dot Illustration",
    ]);
  });

  it("supports every original AD semantic object, not only the leaf", () => {
    const story=original();
    for(const id of allIds) {
      const views=dotFidelityScenePreview(story,id);
      expect(views).toHaveLength(3);
      expect(views.every(v=>v.glyphId===id)).toBe(true);
      expect(views.every(v=>v.label===story.glyphs.find(g=>g.id===id)?.label))
        .toBe(true);
    }
  });

  it("preserves visible original DOT points in skeleton without invented strokes", () => {
    const story=original(), glyph=story.glyphs.find(g=>g.id==="leaf")!;
    const skeleton=buildDotFidelityView(glyph,"skeleton");
    expect(skeleton.strokes).toHaveLength(0);
    expect(skeleton.fillRegions).toHaveLength(0);
    expect(skeleton.dots.length).toBeLessThan(glyph.dots.length);
    expect(skeleton.dots[0]).toEqual({
      ...glyph.dots[0],role:"outline",
    });
  });

  it("strengthens the real leaf silhouette progressively and stays visibly point-based", () => {
    const [skeleton,stroke,illustration]=scenePreview();
    expect(stroke.dots.length).toBeGreaterThan(skeleton.dots.length);
    expect(illustration.dots.length).toBeGreaterThan(stroke.dots.length);
    expect(illustration.dotRadius).toBeLessThan(stroke.dotRadius);
    expect(stroke.strokes.length).toBeGreaterThan(0);
    expect(illustration.strokes.length).toBeGreaterThan(stroke.strokes.length);
  });

  it("keeps each 2D leaf blade as a separately authored CLOSED contour", () => {
    const leaf=dotFidelityPaths("leaf");
    const blades=leaf.filter(x=>x.id.startsWith("blade-"));
    expect(blades.map(x=>x.id)).toEqual(["blade-upper","blade-lower"]);
    expect(blades.every(x=>x.role==="contour"&&x.closed)).toBe(true);
    expect(blades.every(x=>x.points.length>90)).toBe(true);
  });

  it("preserves stem/vein identity instead of linking unrelated source samples", () => {
    const leaf=dotFidelityPaths("leaf");
    expect(leaf.some(x=>x.id==="stem"&&x.role==="structure")).toBe(true);
    expect(leaf.some(x=>x.id==="vein-upper")).toBe(true);
    expect(leaf.some(x=>x.id==="vein-lower")).toBe(true);
    expect(leaf.filter(x=>x.role==="detail").length).toBeGreaterThanOrEqual(3);
    expect(new Set(leaf.map(x=>x.id)).size).toBe(leaf.length);
  });

  it("adds restrained leaf stippling only at high-detail tier", () => {
    const [skeleton,stroke,illustration]=scenePreview();
    expect(skeleton.fillRegions).toHaveLength(0);
    expect(stroke.fillRegions).toHaveLength(0);
    expect(illustration.fillRegions).toHaveLength(2);
    expect(illustration.dots.filter(d=>d.role==="fill").length)
      .toBeGreaterThan(0);
    expect(illustration.dots.filter(d=>d.role==="fill").length)
      .toBeLessThanOrEqual(260);
  });

  it("does not turn molecular bonds into accidental cross-concept connections", () => {
    for(const id of ["carbon-dioxide","oxygen"] as const) {
      const paths=dotFidelityPaths(id);
      expect(paths.filter(p=>p.closed).length)
        .toBe(id==="carbon-dioxide"?3:2);
      expect(paths.filter(p=>p.id.includes("bond")).length).toBeGreaterThan(0);
    }
    expect(dotFidelityPaths("roots").every(x=>!x.closed)).toBe(true);
  });

  it("uses explicit sun circle and independently authored ray strokes", () => {
    const paths=dotFidelityPaths("sunlight");
    expect(paths.filter(x=>x.id.startsWith("ray-"))).toHaveLength(10);
    expect(paths.filter(x=>x.closed).length).toBe(2);
  });

  it("retains semantic sugar symbol disclaimer and does not pretend to render glucose", () => {
    const paths=dotFidelityPaths("sugar");
    expect(paths.find(x=>x.id==="symbolic-sugar-ring")?.closed).toBe(true);
    expect(paths.length).toBeGreaterThanOrEqual(3);
  });

  it("resamples open lines at endpoints without crossing absent topology", () => {
    const dots=resampleDotStroke({
      id:"one-line",role:"structure",closed:false,
      points:[{x:0,y:0},{x:20,y:0}],
    },5);
    expect(dots[0]).toEqual({x:0,y:0});
    expect(dots[dots.length-1]).toEqual({x:20,y:0});
    expect(dots.every(q=>q.y===0&&q.x>=0&&q.x<=20)).toBe(true);
  });

  it("samples closed contours without a duplicated seam point", () => {
    const dots=resampleDotStroke({
      id:"square",role:"contour",closed:true,
      points:[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}],
    },3);
    expect(dots.length).toBeGreaterThan(8);
    expect(dots[0]).not.toEqual(dots[dots.length-1]);
  });

  it("fails closed on invalid spacing and nonfinite coordinates", () => {
    const valid={
      id:"test",role:"contour" as const,closed:false,
      points:[{x:0,y:0},{x:30,y:20}],
    };
    for(const invalid of [NaN,-1,0,31,Infinity]) {
      expect(()=>resampleDotStroke(valid,invalid)).toThrow();
    }
    expect(()=>resampleDotStroke({
      ...valid,points:[{x:0,y:0},{x:NaN,y:20}],
    },5)).toThrow();
  });

  it("enforces strict per-object dot budgets and finite positions", () => {
    for(const id of allIds) {
      for(const v of scenePreview(id)) {
        expect(v.dots.length).toBeGreaterThan(12);
        expect(v.dots.length).toBeLessThanOrEqual(1800);
        expect(v.dots.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))
          .toBe(true);
      }
    }
  });

  it("all illustrations remain read-only, synthetic and free from API activity", () => {
    for(const mode of scenePreview()) {
      expect(mode.readOnly).toBe(true);
      expect(mode.synthetic).toBe(true);
      expect(mode.providerRequests).toBe(0);
    }
  });

  it("rejects unsupported glyph IDs and unknown fidelity modes", () => {
    const glyph=original().glyphs[0];
    expect(()=>buildDotFidelityView(glyph,"glossy" as never)).toThrow();
    expect(()=>buildDotFidelityView({...glyph,id:"fake" as never},"dot-stroke"))
      .toThrow();
    expect(()=>dotFidelityScenePreview(original(),"invented" as never)).toThrow();
  });

  it("rejects a source story that is not explicitly accepted as offline", () => {
    const s=original();
    expect(()=>dotFidelityScenePreview({...s,providerRequests:1 as never},"leaf"))
      .toThrow();
    expect(()=>dotFidelityScenePreview({...s,sceneMutations:2 as never},"leaf"))
      .toThrow();
  });

  it("never modifies accepted AD glyph dots or the story graph", () => {
    const s=original(),snapshot=JSON.stringify(s);
    for(const id of allIds)dotFidelityScenePreview(s,id);
    expect(JSON.stringify(s)).toBe(snapshot);
  });

  it("returns independent deterministic geometry on every preview run", () => {
    const a=scenePreview("leaf"),b=scenePreview("leaf");
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a[2].dots).not.toBe(b[2].dots);
  });

  it("server-renders real DOT marks rather than raster or remote images", () => {
    const html=renderToStaticMarkup(createElement(AgDotFidelityGallery,{
      story:original(),
    }));
    expect(html).toContain("<svg");
    expect(html).toContain("<circle");
    expect(html).toContain("<path");
    expect(html).toContain("Dot Illustration");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("https://");
  });

  it("renders accessible controls to choose seven objects and all three levels", () => {
    const html=renderToStaticMarkup(createElement(AgDotFidelityGallery,{
      story:original(),
    }));
    for(const label of ["Green leaves","Sunlight","Roots","CO₂","H₂O","Sugar","O₂"]) {
      expect(html).toContain(label);
    }
    expect((html.match(/Use for focus/g)||[]).length).toBe(2);
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
  });

  it("keeps the comparison responsive and explicitly notes main-engine integration is future", () => {
    const c=gallerySource();
    expect(c).toContain("lg:grid-cols-3");
    expect(c).toContain("sm:p-7");
    expect(c).toContain("future integration");
    expect(c).not.toContain("localStorage");
    expect(c).not.toContain("fetch(");
  });

  it("never reads keys, calls Google, changes AF camera or modifies established routes", () => {
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      scenePreview("leaf");
      expect(spy).not.toHaveBeenCalled();
      const files=[
        "lib/dotVisualFidelity.ts",
        "components/AgDotFidelityGallery.tsx",
        "app/ag-preview/page.tsx",
      ];
      for(const file of files) {
        const content=readFileSync(resolve(process.cwd(),file),"utf8");
        expect(content).not.toContain("LiveOnce");
        expect(content).not.toContain("process.env");
        expect(content).not.toContain("fetch(");
      }
      for(const frozen of [
        "app/af-preview/page.tsx","components/AfGuidedObjectFocus.tsx",
        "app/api/ai/explore/route.ts",
        "scripts/dot-gemini-ab-windows-once.ps1",
      ]) {
        const content=readFileSync(resolve(process.cwd(),frozen),"utf8");
        expect(content).not.toContain("AgDotFidelityGallery");
        expect(content).not.toContain("dotVisualFidelity");
      }
    }finally{
      spy.mockRestore();
    }
  });
});
