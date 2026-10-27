import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AH_SEMANTIC_RECIPE_CATALOG } from "../lib/semanticDotRecipeCatalog";
import { validateAhSemanticRecipe } from "../lib/semanticDotRecipes";
import {
  validateC4SemanticPlan, parseC4SemanticPlanJson, previewC4SemanticPlan,
} from "../lib/c4SemanticObjectPlanning";

const mock = (recipeId = "learning-rocket") => {
  const recipe = AH_SEMANTIC_RECIPE_CATALOG.find(r => r.id === recipeId)!;
  const order = recipe.parts.map(p => p.id);
  return {
    format: "dot-semantic-object-intent",
    version: 1,
    topic: "Learn the parts of " + recipe.label,
    recipeId,
    view: "symbolic-overview",
    focusPartId: order[0],
    learningOrder: order,
    relationships: [
      { from: order[0], to: order[1], relation:"associated-with" },
    ],
  };
};
const clone = (x: unknown): Record<string,unknown> =>
  JSON.parse(JSON.stringify(x)) as Record<string,unknown>;

describe("E4-B3C-AM-C4A — reusable offline semantic-object intent", () => {
  it("resolves all four existing curated AH subjects without making geometry", () => {
    for (const r of AH_SEMANTIC_RECIPE_CATALOG) {
      const v = validateC4SemanticPlan(mock(r.id));
      expect(v.recipe).toEqual(validateAhSemanticRecipe(r));
      expect(v.plan.recipeId).toBe(r.id);
      expect(v.provenance).toBe("curated-ah");
      expect(v.status).toBe("review-required");
    }
  });
  it("does not auto-approve scientific correctness, scenes or a provider request", () => {
    const p = validateC4SemanticPlan(mock());
    expect(p.humanVisualReviewRequired).toBe(true);
    expect(p.scienceVerified).toBe(false);
    expect(p.providerVerified).toBe(false);
    expect(p.readOnly).toBe(true);
    expect(p.providerRequests).toBe(0);
    expect(p.sceneMutations).toBe(0);
  });
  it("preserves stable part identity, ordering and standalone semantic focus", () => {
    const a = mock(), b = {...a,view:"semantic-focus",focusPartId:a.learningOrder[1]};
    expect(validateC4SemanticPlan(b).plan.focusPartId).toBe(a.learningOrder[1]);
    expect(validateC4SemanticPlan(b).plan.learningOrder).toEqual(a.learningOrder);
  });
  it("provides reproducible finite DOT geometry only through existing AH/AJ", () => {
    const p = validateC4SemanticPlan(mock("flower-anatomy"));
    const a = previewC4SemanticPlan(p,"mobile");
    const b = previewC4SemanticPlan(p,"mobile");
    expect(a).toEqual(b);
    expect(a.readOnly).toBe(true);
    expect(a.providerRequests).toBe(0);
    expect(a.sceneMutations).toBe(0);
    expect(a.views["dot-illustration"].parts.map(x=>x.id))
      .toEqual(p.recipe.parts.map(x=>x.id));
    expect(a.views["dot-illustration"].dotCount).toBeLessThanOrEqual(1100);
  });
  it("rejects invented recipe IDs rather than inventing bicycle shapes", () => {
    expect(()=>validateC4SemanticPlan({...mock(),recipeId:"bicycle-rim-brake"})).toThrow();
  });
  it("rejects v2 and any new executable field", () => {
    expect(()=>validateC4SemanticPlan({...mock(),version:2})).toThrow();
    expect(()=>validateC4SemanticPlan({...mock(),javascript:"alert(1)"})).toThrow();
    expect(()=>validateC4SemanticPlan({...mock(),geometry:{kind:"svg"}})).toThrow();
  });
  it("rejects unsupported views, identities and teaching targets", () => {
    expect(()=>validateC4SemanticPlan({...mock(),view:"3d"})).toThrow();
    expect(()=>validateC4SemanticPlan({...mock(),focusPartId:"engine-unknown"})).toThrow();
    expect(()=>validateC4SemanticPlan({...mock(),focusPartId:"window<script>"})).toThrow();
  });
  it("rejects missing, duplicate or invented learning order IDs", () => {
    const m=mock();
    expect(()=>validateC4SemanticPlan({...m,learningOrder:m.learningOrder.slice(1)})).toThrow();
    expect(()=>validateC4SemanticPlan({...m,learningOrder:m.learningOrder.map(()=>m.learningOrder[0])})).toThrow();
    expect(()=>validateC4SemanticPlan({...m,learningOrder:m.learningOrder.map((id,i)=>i===0?"ghost":id)})).toThrow();
  });
  it("rejects physical claims and broken relationships from untrusted intent", () => {
    expect(()=>validateC4SemanticPlan({...mock(),relationships:[{from:"hull",to:"engine",relation:"physically-causes"}]})).toThrow();
    expect(()=>validateC4SemanticPlan({...mock(),relationships:[{from:"hull",to:"unknown",relation:"associated-with"}]})).toThrow();
    expect(()=>validateC4SemanticPlan({...mock(),relationships:[{from:"hull",to:"hull",relation:"associated-with"}]})).toThrow();
    const relationship={from:"hull",to:"fins",relation:"associated-with"};
    expect(()=>validateC4SemanticPlan({...mock(),relationships:[relationship,relationship]})).toThrow();
  });
  it("rejects unsafe topic text", () => {
    for(const text of ["","hi","<script>hello</script>","hello\nthere","x".repeat(121)])
      expect(()=>validateC4SemanticPlan({...mock(),topic:text})).toThrow();
  });
  it("rejects sparse arrays, inherited objects and accessor-backed records", () => {
    const m=mock();
    const inherited=Object.assign(Object.create({x:1}) as object,m);
    expect(()=>validateC4SemanticPlan(inherited)).toThrow();
    const getter=Object.defineProperty({...m},"topic",{get(){return "bad"}}); 
    expect(()=>validateC4SemanticPlan(getter)).toThrow();
    const holes=new Array(4) as string[];
    holes[0]="hull";holes[2]="fins";holes[3]="engine";
    expect(()=>validateC4SemanticPlan({...m,learningOrder:holes})).toThrow();
  });
  it("enforces bounded strict JSON input and rejects prose-wrapped content",()=>{
    const m=mock();
    expect(parseC4SemanticPlanJson(JSON.stringify(m)).plan.topic).toBe(m.topic);
    for(const raw of ["{}", "Here is JSON "+JSON.stringify(m), JSON.stringify(m)+" ".repeat(13000), "[]"])
      expect(()=>parseC4SemanticPlanJson(raw)).toThrow();
  });
  it("is deterministic and leaves caller input unchanged", () => {
    const p=mock(),before=JSON.stringify(p);
    expect(validateC4SemanticPlan(p)).toEqual(validateC4SemanticPlan(p));
    expect(JSON.stringify(p)).toBe(before);
    const first=validateC4SemanticPlan(p),second=validateC4SemanticPlan(p);
    expect(first.recipe).not.toBe(second.recipe);
  });
  it("refuses forged preview records and unsupported profiles", () => {
    const proposal=validateC4SemanticPlan(mock());
    expect(()=>previewC4SemanticPlan({...proposal,scienceVerified:true} as never)).not.toThrow();
    expect(()=>previewC4SemanticPlan({...proposal,status:"approved"} as never)).toThrow();
    expect(()=>previewC4SemanticPlan({...proposal,recipe:{...proposal.recipe,id:"other"}} as never)).toThrow();
    expect(()=>previewC4SemanticPlan(proposal,"unlimited" as never)).toThrow();
  });
  it("remains source-isolated from APIs, provider scripts and app persistence", () => {
    const file=readFileSync(resolve(process.cwd(),"lib/c4SemanticObjectPlanning.ts"),"utf8");
    for(const forbidden of ["fetch(","process.env","localStorage","LiveOnce","dangerouslySetInnerHTML","writeFile"]) {
      expect(file).not.toContain(forbidden);
    }
    const spy=vi.spyOn(globalThis,"fetch");
    try {validateC4SemanticPlan(mock());expect(spy).not.toHaveBeenCalled();}
    finally {spy.mockRestore();}
  });
  it("does not misrepresent C3D as an accepted reusable AH asset", () => {
    const p=validateC4SemanticPlan(mock());
    expect(p.recipe.id).toBe("learning-rocket");
    expect(AH_SEMANTIC_RECIPE_CATALOG.some(r=>r.id==="rim-brake")).toBe(false);
  });
});
