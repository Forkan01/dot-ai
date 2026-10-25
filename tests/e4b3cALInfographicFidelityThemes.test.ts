import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,expect,it,vi} from "vitest";
import InfographicPage from "@/app/infographic/page";
import {
  AlClassicInfographic,AlInfographicPageSelector,
} from "@/components/AlInfographicPageSelector";
import AlStudentSemanticInfographic from "@/components/AlStudentSemanticInfographic";
import StudentInfographic from "@/components/StudentInfographic";
import {
  AL_TOUR_IDS,compileAlInfographicTour,
} from "@/lib/semanticInfographicTours";
import {AH_SEMANTIC_RECIPE_CATALOG} from "@/lib/semanticDotRecipeCatalog";
import {validateDotInfographicLayerV1} from "@/lib/infographicScene";
import {
  AJ_DEVICE_PRESETS,prepareAjDotSource,compileAjDotProfile,
  type AjDeviceProfile,
} from "@/lib/optimizedDotDensity";
import {
  infographicContrastRatio,resolveInfographicTheme,
  type InfographicThemeId,
} from "@/lib/infographicThemes";
import {resolveInfographicTypography} from "@/lib/infographicTypography";

const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const profiles:readonly AjDeviceProfile[]=["desktop","balanced","mobile"];
const themes:readonly InfographicThemeId[]=[
  "midnight","paper","high-contrast",
];

describe("E4-B3C-AL — opt-in semantic infographic fidelity and teaching themes",()=>{
  it("preserves default InfographicPage as a synchronous classic component",()=>{
    const result=InfographicPage();
    expect(result.type).toBe(StudentInfographic);
    expect(source("components/AlInfographicPageSelector.tsx"))
      .toContain("<StudentInfographic />");
    expect(source("app/infographic/page.tsx"))
      .toContain("export default function InfographicPage");
    expect(source("app/infographic/page.tsx"))
      .toContain("return <StudentInfographic />");
  });

  it("keeps legacy canvas rendered in direct synchronous SSR",()=>{
    const html=renderToStaticMarkup(createElement(InfographicPage));
    expect(html).toContain("DOT student infographic page");
    expect(html).toContain("<canvas");
  });

  it("preserves exact classic route for unknown, absent and repeated token",async()=>{
    for(const experience of [
      undefined,"","normal","Semantic",["semantic","normal"],
    ]){
      const result=await AlInfographicPageSelector({
        searchParams:Promise.resolve({experience}),
      });
      expect(result.type).toBe(AlClassicInfographic);
    }
  });

  it("only the exact semantic opt-in activates the new student experience",async()=>{
    const result=await AlInfographicPageSelector({
      searchParams:Promise.resolve({experience:"semantic"}),
    });
    expect(result.type).toBe(AlStudentSemanticInfographic);
    const wrapper=InfographicPage({
      searchParams:Promise.resolve({experience:"semantic"}),
    });
    expect(wrapper.type).toBe(AlInfographicPageSelector);
  });

  it("provides reversible links between legacy and semantic infographic",()=>{
    expect(source("components/AlInfographicPageSelector.tsx"))
      .toContain('href="/infographic?experience=semantic"');
    expect(source("components/AlStudentSemanticInfographic.tsx"))
      .toContain('href="/infographic"');
    const rendered=renderToStaticMarkup(createElement(AlStudentSemanticInfographic));
    expect(rendered).toContain("Classic Infographic");
  });

  it("offers exactly the four existing curated AH semantic topics",()=>{
    expect(AL_TOUR_IDS).toEqual(
      AH_SEMANTIC_RECIPE_CATALOG.map(x=>x.id)
    );
    expect(AL_TOUR_IDS).toHaveLength(4);
  });

  it("builds one teaching step per genuine named semantic part",()=>{
    for(const id of AL_TOUR_IDS){
      const tour=compileAlInfographicTour(id);
      expect(tour.recipe.id).toBe(id);
      expect(new Set(tour.steps.map(s=>s.objectPartId))).toEqual(
        new Set(tour.recipe.parts.map(p=>p.id))
      );
      expect(tour.steps.length).toBe(tour.recipe.parts.length);
      expect(tour.steps.every((s,i)=>s.number===i+1)).toBe(true);
    }
  });

  it("derives educational descriptions from authored AH meanings",()=>{
    for(const id of AL_TOUR_IDS){
      const tour=compileAlInfographicTour(id);
      for(const step of tour.steps){
        expect(step.description).toBe(
          tour.recipe.parts.find(p=>p.id===step.objectPartId)?.meaning
        );
        expect(step.prompt.length).toBeGreaterThan(15);
      }
    }
  });

  it("uses T24 existing infographic schema and strict validator",()=>{
    for(const id of AL_TOUR_IDS){
      const tour=compileAlInfographicTour(id);
      expect(validateDotInfographicLayerV1(
        tour.overlay,new Set(tour.recipe.parts.map(p=>p.id))
      )).toEqual(tour.overlay);
    }
  });

  it("creates no broken primitive references or self-links",()=>{
    for(const id of AL_TOUR_IDS){
      const {overlay,steps}=compileAlInfographicTour(id);
      const ids=new Set(overlay.nodes.map(n=>n.id));
      const refs=overlay.nodes.filter(n=>n.kind==="primitive-ref");
      expect(refs).toHaveLength(steps.length);
      for(const link of overlay.links){
        expect(ids.has(link.from)).toBe(true);
        expect(ids.has(link.to)).toBe(true);
        expect(link.to).not.toBe(link.from);
      }
    }
  });

  it("records tour steps as explanation links and ordered learning flow",()=>{
    for(const id of AL_TOUR_IDS){
      const {overlay,steps}=compileAlInfographicTour(id);
      expect(overlay.links.filter(l=>l.relation==="explains"))
        .toHaveLength(steps.length);
      expect(overlay.links.filter(l=>l.relation==="flows-to"))
        .toHaveLength(steps.length-1);
      expect(overlay.links.length).toBe(2*steps.length-1);
    }
  });

  it("uses valid normalized panel layouts inside the T24 viewport",()=>{
    for(const id of AL_TOUR_IDS){
      const {overlay,steps}=compileAlInfographicTour(id);
      const panels=overlay.nodes.filter(n=>n.kind==="panel");
      expect(panels).toHaveLength(steps.length);
      for(const panel of panels){
        if(panel.kind!=="panel")throw Error("unexpected panel kind");
        expect(panel.box.x+panel.box.width).toBeLessThanOrEqual(1);
        expect(panel.box.y+panel.box.height).toBeLessThanOrEqual(1);
      }
    }
  });

  it("does not repurpose a physical-causation claim as a learning step",()=>{
    const ui=source("components/AlStudentSemanticInfographic.tsx");
    expect(ui).toContain("not a physical cause-and-effect process");
    expect(ui).toContain("Guided learning path");
    expect(ui).not.toContain("photosynthesis chemical simulation");
  });

  it("returns deterministic copies without mutating shared AH recipes",()=>{
    for(const id of AL_TOUR_IDS){
      const a=compileAlInfographicTour(id);
      const before=JSON.stringify(a);
      const b=compileAlInfographicTour(id);
      expect(a).toEqual(b);
      expect(a).not.toBe(b);
      expect(a.recipe).not.toBe(b.recipe);
      expect(JSON.stringify(a)).toBe(before);
    }
  });

  it("rejects missing and inherited tour identifiers",()=>{
    for(const invalid of ["missing","toString","__proto__",""]){
      expect(()=>compileAlInfographicTour(invalid)).toThrow();
    }
  });

  it("uses explicit offline and no-scene-write contract flags",()=>{
    for(const id of AL_TOUR_IDS){
      const t=compileAlInfographicTour(id);
      expect(t.format).toBe("dot-semantic-infographic-tour");
      expect(t.version).toBe(1);
      expect(t.readOnly).toBe(true);
      expect(t.synthetic).toBe(true);
      expect(t.providerRequests).toBe(0);
      expect(t.sceneMutations).toBe(0);
    }
  });

  it("has three actual validated T24 infographic themes",()=>{
    expect(themes.map(t=>resolveInfographicTheme(t).label))
      .toEqual(["Midnight","Paper","High contrast"]);
    for(const id of themes){
      const t=resolveInfographicTheme(id);
      expect(t.id).toBe(id);
      expect(infographicContrastRatio(t.body,t.panelFill))
        .toBeGreaterThanOrEqual(4.5);
      expect(infographicContrastRatio(t.heading,t.surface))
        .toBeGreaterThanOrEqual(4.5);
      expect(infographicContrastRatio(t.linkStroke,t.surface))
        .toBeGreaterThanOrEqual(3);
    }
  });

  it("uses CSS pixel line heights for real infographic headings and body text",()=>{
    const html=renderToStaticMarkup(createElement(AlStudentSemanticInfographic));
    // React treats a numeric lineHeight as a unitless multiplier, so using
    // 31.7 instead of 31.7px produces enormous vertical blank spaces.
    const code=source("components/AlStudentSemanticInfographic.tsx");
    expect(code).toContain('lineHeight:`${titleType.lineHeightPx}px`');
    expect(code).toContain('lineHeight:`${bodyType.lineHeightPx}px`');
    expect(html).toMatch(/line-height:[0-9.]+px/);
    expect((html.match(/line-height:[0-9.]+px/g)||[]).length)
      .toBeGreaterThanOrEqual(2);
    expect(html).not.toMatch(/line-height:(?:20|21|22|23|24|25|26|27|28|29|30|31|32)(?:;|")/);
  });

  it("uses T24 responsive typography roles rather than fixed illegible SVG labels",()=>{
    const h=resolveInfographicTypography("heading",390,780);
    const b=resolveInfographicTypography("body",390,780);
    const caption=resolveInfographicTypography("caption",390,780);
    expect(h.fontSizePx).toBeGreaterThan(b.fontSizePx);
    expect(b.fontSizePx).toBeGreaterThanOrEqual(caption.fontSizePx);
    expect(b.fontSizePx).toBeGreaterThanOrEqual(14);
    const ui=source("components/AlStudentSemanticInfographic.tsx");
    expect(ui).toContain('resolveInfographicTypography("heading"');
    expect(ui).toContain('resolveInfographicTypography("body"');
  });

  it("compiles real bounded DOT point illustrations for all topics",()=>{
    for(const id of AL_TOUR_IDS){
      const {recipe}=compileAlInfographicTour(id);
      const prepared=prepareAjDotSource(recipe);
      for(const profile of profiles){
        const b=compileAjDotProfile(prepared,profile);
        const cap=AJ_DEVICE_PRESETS[profile].budget;
        expect(b.views["dot-illustration"].dotCount).toBeGreaterThan(0);
        expect(b.views["dot-illustration"].dotCount)
          .toBeLessThanOrEqual(cap);
        expect(b.views["dot-stroke"].dotCount)
          .toBeLessThanOrEqual(cap);
      }
    }
  });

  it("keeps selected part labels and IDs intact at every density",()=>{
    for(const id of AL_TOUR_IDS){
      const tour=compileAlInfographicTour(id);
      const prepared=prepareAjDotSource(tour.recipe);
      for(const profile of profiles){
        const b=compileAjDotProfile(prepared,profile);
        const expected=tour.recipe.parts.map(p=>p.id);
        expect(b.views["dot-stroke"].parts.map(p=>p.id)).toEqual(expected);
        expect(b.views["dot-illustration"].parts.map(p=>p.id)).toEqual(expected);
      }
    }
  });

  it("server-renders an actual SVG DOT infographic at 100% default fidelity",()=>{
    const html=renderToStaticMarkup(createElement(AlStudentSemanticInfographic));
    expect(html).toContain("DOT semantic infographic experience");
    expect(html).toContain("<svg");
    expect(html).toContain("<circle");
    expect(html).toContain('data-al-part="hull"');
    expect(html).toContain("Rocket");
    expect(html).toContain("Guided learning path");
    expect(html).not.toContain("<img");
  });

  it("server-renders four accessible ordered teaching steps and changing selection",()=>{
    const html=renderToStaticMarkup(createElement(AlStudentSemanticInfographic));
    expect(html).toContain("<ol");
    expect(html).toContain('aria-label="Infographic tour steps"');
    expect(html).toContain('aria-current="step"');
    for(const name of ["Start with the hull","Find the viewing window",
      "Notice the fins","Inspect the exhaust"]){
      expect(html).toContain(name);
    }
    expect(html).toContain("Next part");
    expect(html).toContain("Previous");
  });

  it("offers native theme/detail switches and responsive preset controls",()=>{
    const html=renderToStaticMarkup(createElement(AlStudentSemanticInfographic));
    for(const label of [
      "Midnight","Paper","High contrast","Outline","Detailed",
      "Auto","Desktop","Balanced","Mobile",
    ])expect(html).toContain(label);
    expect(html).toContain('aria-label="Infographic theme"');
    expect(html).toContain('aria-label="DOT illustration detail"');
    expect(html).toContain('aria-label="Display quality preset"');
  });

  it("mobile layout separates readable HTML text from fixed-ratio DOT canvas",()=>{
    const src=source("components/AlStudentSemanticInfographic.tsx");
    expect(src).toContain("lg:grid-cols-");
    expect(src).toContain("min-w-0");
    expect(src).toContain("aspect-[4/3]");
    expect(src).toContain('className="mt-5 flex flex-wrap');
    expect(src).toContain("text-sm leading-6");
    expect(src).toContain("useSyncExternalStore(");
  });

  it("uses keyboard focus affordances and reduced motion CSS",()=>{
    const css=source("app/infographic/al-infographic.css");
    expect(css).toContain(".al-focus:focus-visible");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain("transition: none !important");
    const src=source("components/AlStudentSemanticInfographic.tsx");
    expect(src).toContain('role="group" aria-label="Infographic theme"');
    expect(src).toContain('aria-pressed={themeId===id}');
  });

  it("does not call provider, access OS vault, or write project state",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      compileAlInfographicTour(AL_TOUR_IDS[0]);
      expect(spy).not.toHaveBeenCalled();
      for(const path of [
        "app/infographic/page.tsx",
        "components/AlInfographicPageSelector.tsx",
        "components/AlStudentSemanticInfographic.tsx",
        "lib/semanticInfographicTours.ts",
      ]){
        const text=source(path);
        expect(text).not.toContain("LiveOnce");
        expect(text).not.toContain("process.env");
        expect(text).not.toContain("fetch(");
        expect(text).not.toContain("localStorage");
        expect(text).not.toContain("dangerouslySetInnerHTML");
      }
    }finally{spy.mockRestore();}
  });

  it("keeps prior student infographic, T24 editor, accepted Explore and transport frozen",()=>{
    for(const path of [
      "components/StudentInfographic.tsx",
      "components/InfographicLivePreview.tsx",
      "app/explore/page.tsx",
      "lib/infographicScene.ts",
      "app/api/ai/infographic/route.ts",
      "scripts/dot-gemini-ab-windows-once.ps1",
    ]){
      const text=source(path);
      expect(text).not.toContain("AlStudentSemanticInfographic");
      expect(text).not.toContain("semanticInfographicTours");
    }
  });
});
