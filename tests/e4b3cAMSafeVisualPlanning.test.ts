import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,expect,it,vi} from "vitest";
import {
  buildAmPlannerRequest,buildAmReviewInfographic,
  parseAmVisualPlanJson,validateAmVisualPlan,
} from "@/lib/safeVisualPlanning";
import {amSyntheticPlan,AM_SAMPLE_IDS} from "@/lib/syntheticVisualPlans";
import {validateAhSemanticRecipe,compileAhSemanticRecipe}
  from "@/lib/semanticDotRecipes";
import {validateDotInfographicLayerV1} from "@/lib/infographicScene";
import {prepareAjDotSource,compileAjDotProfile,AJ_DEVICE_PRESETS}
  from "@/lib/optimizedDotDensity";
import AmPreviewPage from "@/app/am-preview/page";

const read=(path:string):string=>
  readFileSync(resolve(process.cwd(),path),"utf8");
const sample=()=>amSyntheticPlan("water-cycle");
const json=(x:unknown)=>JSON.stringify(x);
const mutable=():Record<string,unknown>=>JSON.parse(json(sample())) as Record<string,unknown>;
const list=(value:unknown)=>value as Array<Record<string,unknown>>;
const object=(value:unknown)=>value as Record<string,unknown>;

describe("E4-B3C-AM — safe untrusted visual planning proposal gate",()=>{
  it("provides two new synthetic AI-shaped proposals with fresh copies",()=>{
    expect(AM_SAMPLE_IDS).toEqual(["water-cycle","basic-circuit"]);
    for(const id of AM_SAMPLE_IDS){
      const a=amSyntheticPlan(id),b=amSyntheticPlan(id);
      expect(a).toEqual(b);
      expect(a).not.toBe(b);
      expect(a.recipe).not.toBe(b.recipe);
    }
  });

  it("validates both new synthetic topics under the same strict schema",()=>{
    for(const id of AM_SAMPLE_IDS){
      const p=parseAmVisualPlanJson(json(amSyntheticPlan(id)));
      expect(p.plan.recipe.id).toBe(id);
      expect(p.status).toBe("review-required");
      expect(p.readOnly).toBe(true);
      expect(p.providerVerified).toBe(false);
      expect(p.scienceVerified).toBe(false);
      expect(p.providerRequests).toBe(0);
      expect(p.sceneMutations).toBe(0);
    }
  });

  it("delegates all object geometry to the already accepted AH validator",()=>{
    for(const id of AM_SAMPLE_IDS){
      const raw=amSyntheticPlan(id),p=validateAmVisualPlan(raw);
      expect(p.plan.recipe).toEqual(validateAhSemanticRecipe(raw.recipe));
      expect(compileAhSemanticRecipe(p.plan.recipe,"dot-stroke").parts)
        .toHaveLength(p.plan.recipe.parts.length);
    }
  });

  it("delegates constructed overlays to the real T24 semantic validator",()=>{
    for(const id of AM_SAMPLE_IDS){
      const p=validateAmVisualPlan(amSyntheticPlan(id));
      const ids=new Set(p.plan.recipe.parts.map(part=>part.id));
      expect(validateDotInfographicLayerV1(p.infographic,ids))
        .toEqual(p.infographic);
      expect(buildAmReviewInfographic(p.plan)).toEqual(p.infographic);
    }
  });

  it("never mislabels learning order as scientific causation",()=>{
    const p=validateAmVisualPlan(sample());
    expect(p.infographic.links.some(x=>x.relation==="causes")).toBe(false);
    expect(p.infographic.links.filter(x=>x.relation==="explains"))
      .toHaveLength(p.plan.steps.length);
    expect(p.infographic.links.filter(x=>x.relation==="flows-to"))
      .toHaveLength(p.plan.steps.length-1);
  });

  it("requires a one-to-one reference for every known semantic part",()=>{
    for(const id of AM_SAMPLE_IDS){
      const p=validateAmVisualPlan(amSyntheticPlan(id));
      expect(new Set(p.plan.steps.map(s=>s.partId))).toEqual(
        new Set(p.plan.recipe.parts.map(x=>x.id))
      );
    }
  });

  it("rejects invented and duplicate part references",()=>{
    const unknown=mutable();
    list(unknown.steps)[0].partId="not-real";
    expect(()=>validateAmVisualPlan(unknown)).toThrow();
    const duplicate=mutable();
    list(duplicate.steps)[0].partId=list(duplicate.steps)[1].partId;
    expect(()=>validateAmVisualPlan(duplicate)).toThrow();
  });

  it("rejects unsupported version, format and unexpected fields",()=>{
    expect(()=>validateAmVisualPlan({...sample(),version:2})).toThrow();
    expect(()=>validateAmVisualPlan({...sample(),format:"dot-js"})).toThrow();
    expect(()=>validateAmVisualPlan({...sample(),runCode:true})).toThrow();
    const invalid=mutable();
    delete invalid.summary;
    expect(()=>validateAmVisualPlan(invalid)).toThrow();
  });

  it("rejects nonplain objects, arrays, getter and inherited fields",()=>{
    expect(()=>validateAmVisualPlan([sample()])).toThrow();
    expect(()=>validateAmVisualPlan(
      Object.assign(Object.create({x:1}) as object,sample())
    )).toThrow();
    const getter=Object.defineProperty({...sample()},"topic",{
      get(){return "unsafe"},enumerable:true,
    });
    expect(()=>validateAmVisualPlan(getter)).toThrow();
  });

  it("rejects malformed, fenced or prose-wrapped JSON",()=>{
    const ticks=String.fromCharCode(96).repeat(3);
    for(const text of ["","not JSON","[]","{broken",
      ticks+"json\n"+json(sample())+"\n"+ticks,
      "Here is a plan: "+json(sample()),
    ])expect(()=>parseAmVisualPlanJson(text)).toThrow();
  });

  it("enforces bounded AI response length without stripping arbitrary text",()=>{
    expect(()=>parseAmVisualPlanJson(json(sample())+" ".repeat(24000)))
      .toThrow();
  });

  it("blocks markup, controls and long educational content",()=>{
    for(const topic of ["<script>bad</script>","line\nbreak","x".repeat(121)]){
      expect(()=>validateAmVisualPlan({...sample(),topic})).toThrow();
    }
    const p=mutable();
    list(p.steps)[0].explanation="<svg onload=bad/>";
    expect(()=>validateAmVisualPlan(p)).toThrow();
  });

  it("rejects fake color and role properties",()=>{
    const color=mutable();
    const first=list(object(color.recipe).parts)[0];
    first.color="red";
    expect(()=>validateAmVisualPlan(color)).toThrow();
    const role=mutable();
    list(list(object(role.recipe).parts)[0].paths)[0].role="script";
    expect(()=>validateAmVisualPlan(role)).toThrow();
  });

  it("rejects unsafe geometry leaving the bounded illustration viewport",()=>{
    const p=mutable();
    const part=list(object(p.recipe).parts)[0];
    const geom=object(list(part.paths)[0].geometry);
    geom.cx=-200;
    expect(()=>validateAmVisualPlan(p)).toThrow();
  });

  it("rejects nonfinite and malformed curve data",()=>{
    const p=mutable();
    const paths=list(list(object(p.recipe).parts)[0].paths);
    const geom=object(paths[1].geometry);
    object(geom.to).x=Infinity;
    expect(()=>validateAmVisualPlan(p)).toThrow();
  });

  it("requires between 2 and 6 parts with complete matching explanations",()=>{
    const few=mutable();
    object(few.recipe).parts=list(object(few.recipe).parts).slice(0,1);
    few.steps=list(few.steps).slice(0,1);
    expect(()=>validateAmVisualPlan(few)).toThrow();
    const missing=mutable();
    missing.steps=list(missing.steps).slice(0,2);
    expect(()=>validateAmVisualPlan(missing)).toThrow();
  });

  it("rejects extra executable fields hidden inside a teaching step",()=>{
    const p=mutable();
    list(p.steps)[0].javascript="alert(1)";
    expect(()=>validateAmVisualPlan(p)).toThrow();
  });

  it("keeps real DOT render counts under the accepted AJ profile caps",()=>{
    for(const id of AM_SAMPLE_IDS){
      const p=validateAmVisualPlan(amSyntheticPlan(id));
      const prepared=prepareAjDotSource(p.plan.recipe);
      for(const profile of ["desktop","balanced","mobile"] as const){
        const views=compileAjDotProfile(prepared,profile).views;
        for(const view of Object.values(views)){
          expect(view.dotCount).toBeGreaterThan(0);
          expect(view.dotCount)
            .toBeLessThanOrEqual(AJ_DEVICE_PRESETS[profile].budget);
        }
      }
    }
  });

  it("preserves all original part IDs across three DOT fidelity layers",()=>{
    const p=validateAmVisualPlan(sample());
    const ids=p.plan.recipe.parts.map(x=>x.id);
    for(const view of Object.values(p.illustration.views)){
      expect(view.parts.map(x=>x.id)).toEqual(ids);
    }
  });

  it("keeps every T24 text/panel box inside normalized bounds",()=>{
    const p=validateAmVisualPlan(sample());
    for(const node of p.infographic.nodes){
      if(node.kind==="primitive-ref"){
        expect(p.plan.recipe.parts.some(x=>x.id===node.objectId)).toBe(true);
      }else{
        expect(node.box.x+node.box.width).toBeLessThanOrEqual(1);
        expect(node.box.y+node.box.height).toBeLessThanOrEqual(1);
      }
    }
  });

  it("pure validation never mutates the AI candidate",()=>{
    const plan=sample(),before=json(plan);
    expect(validateAmVisualPlan(plan)).toEqual(validateAmVisualPlan(plan));
    expect(json(plan)).toBe(before);
  });

  it("builds a provider-independent Gemini-compatible instruction only",()=>{
    const request=buildAmPlannerRequest("Explain bicycle brakes");
    expect(request.userMessage).toContain("Explain bicycle brakes");
    expect(request.systemInstruction).toContain("JSON object");
    expect(request.systemInstruction).toContain("geometry");
    expect(request.systemInstruction).toContain("UNTRUSTED PROPOSAL");
    expect(request.systemInstruction).not.toContain("API_KEY");
  });

  it("fails closed on malformed topic prompts",()=>{
    for(const topic of ["a","","<svg/>","Bad\nTopic","x".repeat(121)]){
      expect(()=>buildAmPlannerRequest(topic)).toThrow();
    }
  });

  it("SSR review lab renders native form controls without an unapproved SVG",()=>{
    const html=renderToStaticMarkup(createElement(AmPreviewPage));
    expect(html).toContain("Safe AI visual proposal laboratory");
    expect(html).toContain("Water cycle example");
    expect(html).toContain("Electric circuit example");
    expect(html).toContain("Validate proposal");
    expect(html).toContain("No validated proposal yet");
    expect(html).not.toContain('aria-label="Reviewed DOT preview:');
  });

  it("requires separate validation and explicit preview approval",()=>{
    const source=read("components/AmVisualPlanningLab.tsx");
    for(const statement of [
      "parseAmVisualPlanJson(draft)","setProposal(null)",
      "setApproved(false)","setApproved(true)",
      "{approved&&proposal&&view&&step&&(",
      "Revoke preview","Approve temporary preview",
    ])expect(source).toContain(statement);
  });

  it("draws real bounded SVG paths, circles and sequential semantic labels",()=>{
    const source=read("components/AmVisualPlanningLab.tsx");
    for(const fragment of [
      "<svg role=\"img\"","<circle","view.parts.map","view.dotCount",
      "data-am-part={part.id}","aria-current={stepIndex===i?",
      "Next","Previous",
    ])expect(source).toContain(fragment);
  });

  it("has interactive topic, draft, theme, profile and fidelity controls",()=>{
    const source=read("components/AmVisualPlanningLab.tsx");
    for(const fragment of [
      "amSyntheticPlan(","buildAmPlannerRequest(","maxLength={24000}",
      "midnight","paper","high-contrast","dot-stroke","dot-illustration",
      "desktop","balanced","mobile",
    ])expect(source).toContain(fragment);
  });

  it("clearly distinguishes a synthetic fixture from real provider output",()=>{
    const code=read("components/AmVisualPlanningLab.tsx");
    expect(code).toContain("Synthetic example, not Gemini output");
    expect(code).toContain("Externally supplied JSON, untrusted");
    expect(code).toContain("NOT been verified");
  });

  it("introduces no provider dispatch, credential access or saved scene writes",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      validateAmVisualPlan(sample());
      expect(spy).not.toHaveBeenCalled();
      for(const path of [
        "lib/safeVisualPlanning.ts","lib/syntheticVisualPlans.ts",
        "components/AmVisualPlanningLab.tsx","app/am-preview/page.tsx",
      ]){
        const source=read(path);
        for(const banned of [
          "process.env","LiveOnce","fetch(","localStorage",
          "dangerouslySetInnerHTML",
        ])expect(source).not.toContain(banned);
      }
    }finally{spy.mockRestore();}
  });

  it("does not rewrite any accepted student route, API or native script",()=>{
    for(const path of [
      "components/StudentExplore.tsx","components/StudentInfographic.tsx",
      "components/AlStudentSemanticInfographic.tsx",
      "app/explore/page.tsx","app/infographic/page.tsx",
      "app/api/ai/explore/route.ts","app/api/ai/infographic/route.ts",
      "scripts/dot-gemini-ab-windows-once.ps1",
    ]){
      expect(read(path)).not.toContain("AmVisualPlanningLab");
      expect(read(path)).not.toContain("safeVisualPlanning");
    }
  });
});
