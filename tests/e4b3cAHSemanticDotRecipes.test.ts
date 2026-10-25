import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  validateAhSemanticRecipe, compileAhSemanticRecipe,
  type AhSemanticRecipeV1,
} from "@/lib/semanticDotRecipes";
import {
  AH_SEMANTIC_RECIPE_CATALOG, ahRecipeById,
} from "@/lib/semanticDotRecipeCatalog";
import AhSemanticDotGallery from "@/components/AhSemanticDotGallery";

const files = () => readFileSync(resolve(process.cwd(),
  "components/AhSemanticDotGallery.tsx"), "utf8");
const fixture = (id = "learning-rocket") => ahRecipeById(id);
const all = AH_SEMANTIC_RECIPE_CATALOG;
const copy = (data:unknown) => structuredClone(data);
const modes = ["skeleton","dot-stroke","dot-illustration"] as const;

describe("E4-B3C-AH — validated, reusable semantic DOT rendering recipes", () => {
  it("offers rocket, planet, flower and neural network from one schema", () => {
    expect(all.map(r=>r.id)).toEqual([
      "learning-rocket","ringed-planet","flower-anatomy","neural-network",
    ]);
    expect(all.map(r=>r.category)).toEqual([
      "space","space","biology","computing",
    ]);
  });

  it("validates every curated fixture as versioned read-only semantic data", () => {
    for(const recipe of all) {
      const result=validateAhSemanticRecipe(recipe);
      expect(result.format).toBe("dot-semantic-visual-recipe");
      expect(result.version).toBe(1);
      expect(result.parts.length).toBeGreaterThanOrEqual(3);
      expect(result.viewport).toEqual({width:480,height:360});
      expect(result).toEqual(recipe);
      expect(result).not.toBe(recipe);
    }
  });

  it("keeps meaningful named part IDs and educational explanations", () => {
    for(const recipe of all) {
      expect(new Set(recipe.parts.map(p=>p.id)).size).toBe(recipe.parts.length);
      for(const part of recipe.parts) {
        expect(part.meaning.length).toBeGreaterThan(20);
        expect(part.paths.length).toBeGreaterThan(0);
        expect(new Set(part.paths.map(s=>s.id)).size).toBe(part.paths.length);
      }
    }
  });

  it("compiles every recipe in all three AG fidelity modes", () => {
    for(const recipe of all) {
      for(const mode of modes) {
        const out=compileAhSemanticRecipe(recipe,mode);
        expect(out.recipeId).toBe(recipe.id);
        expect(out.mode).toBe(mode);
        expect(out.parts.map(p=>p.id))
          .toEqual(recipe.parts.map(p=>p.id));
        expect(out.readOnly).toBe(true);
        expect(out.synthetic).toBe(true);
        expect(out.providerRequests).toBe(0);
        expect(out.sceneMutations).toBe(0);
      }
    }
  });

  it("adds meaningful density from skeleton to illustration on every object", () => {
    for(const recipe of all) {
      const counts=modes.map(m=>compileAhSemanticRecipe(recipe,m).dotCount);
      expect(counts[0]).toBeGreaterThan(35);
      expect(counts[1]).toBeGreaterThan(counts[0]);
      expect(counts[2]).toBeGreaterThan(counts[1]);
      expect(counts[2]).toBeLessThanOrEqual(3600);
    }
  });

  it("renders zero connecting strokes in Skeleton mode", () => {
    for(const recipe of all) {
      const compiled=compileAhSemanticRecipe(recipe,"skeleton");
      expect(compiled.parts.every(p=>p.strokes.length===0)).toBe(true);
      expect(compiled.parts.every(p=>p.fillRegions.length===0)).toBe(true);
      expect(compiled.strokeOpacity).toBe(0);
    }
  });

  it("preserves explicit topology: contours, structures and details remain distinct", () => {
    const rocket=compileAhSemanticRecipe(fixture(),"dot-illustration");
    const hull=rocket.parts.find(p=>p.id==="hull")!;
    expect(hull.strokes.map(p=>p.id)).toContain("main-hull");
    expect(hull.strokes.some(p=>p.role==="detail")).toBe(true);
    expect(rocket.parts.find(p=>p.id==="window")?.strokes
      .some(s=>s.id==="porthole-outer"&&s.closed)).toBe(true);
    expect(rocket.parts.find(p=>p.id==="fins")?.strokes
      .filter(s=>s.closed).length).toBe(2);
  });

  it("supports cubic Bézier flames and curves without evaluating markup", () => {
    const recipe=fixture();
    const paths=recipe.parts.flatMap(p=>p.paths);
    expect(paths.filter(p=>p.geometry.kind==="bezier").length)
      .toBeGreaterThanOrEqual(3);
    const compiled=compileAhSemanticRecipe(recipe,"dot-illustration");
    const engine=compiled.parts.find(p=>p.id==="engine")!;
    expect(engine.strokes.find(p=>p.id==="flame-left")?.points.length)
      .toBe(49);
    expect(engine.dots.length).toBeGreaterThan(30);
  });

  it("keeps planet rings, moon and planet globe separate semantic parts", () => {
    const planet=fixture("ringed-planet");
    expect(planet.parts.map(p=>p.id)).toEqual(["globe","ring","moon"]);
    const compiled=compileAhSemanticRecipe(planet,"dot-illustration");
    expect(compiled.parts.find(p=>p.id==="ring")?.strokes
      .filter(p=>p.closed).length).toBe(2);
    expect(compiled.parts.find(p=>p.id==="moon")?.dots.length)
      .toBeGreaterThan(10);
  });

  it("creates petals and leaves with individually owned paths", () => {
    const flower=fixture("flower-anatomy");
    const petals=flower.parts.find(p=>p.id==="petals")!;
    expect(petals.paths).toHaveLength(7);
    expect(petals.paths.every(p=>p.fillHint===true)).toBe(true);
    expect(flower.parts.find(p=>p.id==="leaves")?.paths.length).toBe(4);
  });

  it("uses actual layer-node and edge topology for the neural network", () => {
    const nn=fixture("neural-network");
    expect(nn.parts.map(p=>p.id))
      .toEqual(["connections","inputs","hidden","outputs"]);
    expect(nn.parts.find(p=>p.id==="connections")?.paths.length).toBe(20);
    expect(nn.parts.find(p=>p.id==="inputs")?.paths.length).toBe(3);
    expect(nn.parts.find(p=>p.id==="hidden")?.paths.length).toBe(4);
    expect(nn.parts.find(p=>p.id==="outputs")?.paths.length).toBe(2);
  });

  it("populates fill regions only for closed, explicitly authorized contours", () => {
    for(const recipe of all) {
      const mid=compileAhSemanticRecipe(recipe,"dot-stroke");
      const high=compileAhSemanticRecipe(recipe,"dot-illustration");
      expect(mid.parts.every(p=>p.fillRegions.length===0)).toBe(true);
      expect(high.parts.some(p=>p.fillRegions.length>0)).toBe(true);
      for(const part of high.parts) {
        expect(part.fillRegions.every(region=>region.length>=3)).toBe(true);
      }
    }
  });

  it("does not produce nonfinite or escaped-viewbox DOT geometry", () => {
    for(const recipe of all)for(const mode of modes) {
      const out=compileAhSemanticRecipe(recipe,mode);
      for(const part of out.parts)for(const dot of part.dots) {
        expect(Number.isFinite(dot.x)&&Number.isFinite(dot.y)).toBe(true);
        expect(dot.x).toBeGreaterThanOrEqual(0);
        expect(dot.x).toBeLessThanOrEqual(recipe.viewport.width);
        expect(dot.y).toBeGreaterThanOrEqual(0);
        expect(dot.y).toBeLessThanOrEqual(recipe.viewport.height);
      }
    }
  });

  it("returns detached deterministic previews while preserving source recipes", () => {
    const original=fixture("flower-anatomy"),snapshot=JSON.stringify(original);
    const a=compileAhSemanticRecipe(original,"dot-illustration");
    const b=compileAhSemanticRecipe(original,"dot-illustration");
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.parts[0]).not.toBe(b.parts[0]);
    expect(JSON.stringify(original)).toBe(snapshot);
    expect(ahRecipeById(original.id)).toEqual(original);
  });

  it("rejects invalid version, arbitrary executable fields or unsupported category", () => {
    const r=fixture();
    expect(()=>validateAhSemanticRecipe({...r,version:2})).toThrow();
    expect(()=>validateAhSemanticRecipe({...r,script:"alert(1)"})).toThrow();
    expect(()=>validateAhSemanticRecipe({...r,category:"admin"})).toThrow();
    expect(()=>validateAhSemanticRecipe({
      ...r,format:"raw-svg",
    })).toThrow();
  });

  it("rejects markup and malformed identifiers or hex colors", () => {
    const r=fixture();
    expect(()=>validateAhSemanticRecipe({...r,
      label:"<svg onload=alert(1)>",
    })).toThrow();
    expect(()=>validateAhSemanticRecipe({...r,id:"Rocket 01"})).toThrow();
    expect(()=>validateAhSemanticRecipe({...r,parts:[
      {...r.parts[0],color:"url(javascript:1)"},...r.parts.slice(1),
    ]})).toThrow();
  });

  it("rejects duplicate part IDs and duplicate path IDs within parts", () => {
    const r=fixture();
    expect(()=>validateAhSemanticRecipe({...r,parts:[
      r.parts[0],{...r.parts[1],id:r.parts[0].id},
    ]})).toThrow();
    const first=r.parts[0];
    expect(()=>validateAhSemanticRecipe({...r,parts:[
      {...first,paths:[first.paths[0],first.paths[0]]},
      ...r.parts.slice(1),
    ]})).toThrow();
  });

  it("rejects nonfinite, out-of-bounds and nonclosed fill geometry", () => {
    const r=fixture(),part=r.parts[0];
    const invalid=[
      {kind:"ellipse",cx:250,cy:200,rx:Infinity,ry:20},
      {kind:"ellipse",cx:2,cy:200,rx:40,ry:20},
      {kind:"polyline",points:[{x:10,y:10},{x:NaN,y:30}],closed:false},
      {kind:"unsupported",points:[]},
    ];
    for(const geometry of invalid) {
      expect(()=>validateAhSemanticRecipe({...r,parts:[
        {...part,paths:[{id:"bad",role:"contour",geometry}]},
        ...r.parts.slice(1),
      ]})).toThrow();
    }
    expect(()=>validateAhSemanticRecipe({...r,parts:[
      {...part,paths:[{
        id:"invalid-fill",role:"contour",fillHint:true,
        geometry:{kind:"polyline",closed:false,
          points:[{x:10,y:10},{x:40,y:40}]},
      }]},...r.parts.slice(1),
    ]})).toThrow();
  });

  it("rejects getter-backed provider objects without running accessors", () => {
    const getter=vi.fn(()=>{throw Error("UNTRUSTED GETTER");});
    const object=Object.defineProperty({}, "parts", {get:getter});
    expect(()=>validateAhSemanticRecipe(object)).toThrow();
    expect(getter).not.toHaveBeenCalled();
    const r=fixture();
    const malicious=Object.defineProperty({...r}, "privateKey", {get:getter});
    expect(()=>validateAhSemanticRecipe(malicious)).toThrow();
    expect(getter).not.toHaveBeenCalled();
  });

  it("rejects sparse arrays, prototype tricks and invalid input mode", () => {
    const r=fixture();
    const sparse=Array(3);
    sparse[0]=r.parts[0];
    expect(()=>validateAhSemanticRecipe({...r,parts:sparse})).toThrow();
    expect(()=>validateAhSemanticRecipe(Object.create(null))).toThrow();
    expect(()=>compileAhSemanticRecipe(r,"photo" as never)).toThrow();
  });

  it("enforces recipe path and output-dot budgets", () => {
    const r=fixture();
    const ellipse={kind:"ellipse",cx:240,cy:180,rx:120,ry:120};
    const parts=Array.from({length:4},(_,i)=>({
      id:"heavy-"+i,label:"Heavy component "+i,
      meaning:"Budget stress test component with many very large ellipses.",
      color:"#10b981",
      paths:Array.from({length:8},(_,j)=>({
        id:"large-"+j,role:"contour",geometry:ellipse,
      })),
    }));
    expect(()=>compileAhSemanticRecipe({...r,parts},"dot-illustration"))
      .toThrow();
  });

  it("server-renders meaningful DOT geometry rather than images or scripts", () => {
    const html=renderToStaticMarkup(createElement(AhSemanticDotGallery));
    expect(html).toContain("Rocket");
    expect(html).toContain("Ringed planet");
    expect(html).toContain("Flower");
    expect(html).toContain("Neural network");
    expect(html).toContain("<svg");
    expect(html).toContain("<circle");
    expect(html).toContain("<path");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script");
  });

  it("renders accessible controls for all domain objects and three fidelity levels", () => {
    const html=renderToStaticMarkup(createElement(AhSemanticDotGallery));
    expect((html.match(/aria-pressed=/g)||[]).length).toBeGreaterThan(6);
    expect(html).toContain("Dot Skeleton");
    expect(html).toContain("Dot Stroke");
    expect(html).toContain("Dot Illustration");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Inspect semantic parts");
  });

  it("keeps mobile layout and semantic selection while preserving older routes", () => {
    const src=files();
    expect(src).toContain("lg:grid-cols-");
    expect(src).toContain("sm:grid-cols-2");
    expect(src).toContain("onKeyDown={e=>");
    expect(src).toContain('aria-label={"Inspect "+part.label}');
    expect(src).toContain("Show all parts");
    expect(src).not.toContain("localStorage");
    expect(src).not.toContain("fetch(");
  });

  it("uses no new Gemini, vault access, persistence, app route or raw SVG injection", () => {
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      compileAhSemanticRecipe(fixture(),"dot-illustration");
      expect(spy).not.toHaveBeenCalled();
      for(const path of [
        "lib/semanticDotRecipes.ts",
        "lib/semanticDotRecipeCatalog.ts",
        "components/AhSemanticDotGallery.tsx",
        "app/ah-preview/page.tsx",
      ]) {
        const src=readFileSync(resolve(process.cwd(),path),"utf8");
        expect(src).not.toContain("LiveOnce");
        expect(src).not.toContain("process.env");
        expect(src).not.toContain("fetch(");
        expect(src).not.toContain("dangerouslySetInnerHTML");
      }
      for(const frozen of [
        "app/af-preview/page.tsx",
        "app/ag-preview/page.tsx",
        "app/api/ai/explore/route.ts",
        "scripts/dot-gemini-ab-windows-once.ps1",
      ]) {
        const src=readFileSync(resolve(process.cwd(),frozen),"utf8");
        expect(src).not.toContain("AhSemanticDotGallery");
        expect(src).not.toContain("semanticDotRecipes");
      }
    } finally {
      spy.mockRestore();
    }
  });
});
