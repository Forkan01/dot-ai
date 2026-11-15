import {describe,expect,it} from "vitest";
import {
  DOT_SEMANTIC_VISUALS,composeDotSemanticObject,
  composeDotSemanticArrow,dotSemanticDefaultVisual,
} from "../lib/dotMeshSemanticVisualGrammar";
import {
  DOT_MESH_SEMANTIC_FORMAT,parseDotMeshSemanticPlan,
  compileDotMeshSemanticPlan,type DotMeshSemanticPlanV1,
} from "../lib/dotMeshSemanticV1";
import {parseDotMeshGeneralPlan} from "../lib/dotMeshGeneralPlan";
import {buildDotMeshSemanticPreview} from "../lib/dotMeshSemanticPreviews";
import {parseDotMeshGeneralRecipe} from "../lib/dotMeshG5PlanValidation";
import {DOT_GENERAL_SCENE_ID} from "../lib/dotMeshGeneralPlan";
import {scoreDotMeshGeneralVisualQuality} from "../lib/dotMeshGeneralVisualQuality";

const QUESTION="How do concepts connect in a process?";
const plan:DotMeshSemanticPlanV1={
  format:DOT_MESH_SEMANTIC_FORMAT,version:1,question:QUESTION,
  concepts:[
    {id:"input",label:"Input source",role:"source"},
    {id:"process",label:"Processing stage",role:"process"},
    {id:"output",label:"Final result",role:"result"},
    {id:"environment",label:"Context",role:"context"},
  ],
  relations:[
    {from:"input",to:"process",kind:"flow"},
    {from:"process",to:"output",kind:"sequence"},
    {from:"environment",to:"output",kind:"influence"},
  ],
  summary:"An input passes through a process to produce an output within a surrounding context.",
  limitation:"The geometry is schematic and does not simulate a physical mechanism.",
};

describe("DOT Mesh reusable shape grammar V1",()=>{
  it("exposes eight safe silhouettes without depending on the topic",()=>{
    expect(DOT_SEMANTIC_VISUALS).toEqual([
      "ellipse","hexagon","box","diamond",
      "triangle","capsule","ring","gear",
    ]);
    expect(dotSemanticDefaultVisual("source")).toBe("ellipse");
    expect(dotSemanticDefaultVisual("process")).toBe("hexagon");
    expect(dotSemanticDefaultVisual("result")).toBe("box");
    expect(dotSemanticDefaultVisual("context")).toBe("diamond");
    for(const shape of DOT_SEMANTIC_VISUALS){
      const parts=composeDotSemanticObject("any-object","process",0,shape);
      expect(parts).toHaveLength(2);
      expect(parts.every(part=>part.ownerId==="any-object")).toBe(true);
      expect(parts[0].shape.kind).not.toBe("bar");
      expect(parts.map(p=>p.id)).toEqual(["shape-0","detail-0"]);
    }
  });

  it("builds diverse, composed meshes and real triangle arrowheads by default",()=>{
    const compiled=compileDotMeshSemanticPlan(plan);
    const kinds=compiled.plan.recipe.parts.map(p=>p.shape.kind);
    expect(kinds).toContain("ellipse");
    expect(kinds).toContain("polygon");
    expect(kinds).toContain("box");
    expect(kinds.filter(kind=>kind==="bar")).toHaveLength(3);
    expect(kinds.filter(kind=>kind==="polygon").length).toBeGreaterThanOrEqual(5);
    expect(compiled.plan.recipe.parts.filter(p=>p.id.startsWith("arrow-")))
      .toHaveLength(3);
    expect(compiled.plan.recipe.parts.length).toBeLessThanOrEqual(24);
    expect(compiled.plan.recipe.objects).toHaveLength(5);
    expect(compiled.mesh.scene.particleCount).toBe(0);
    expect(compiled.mesh.scene.providerRequests).toBe(0);
    expect(scoreDotMeshGeneralVisualQuality(compiled).accepted).toBe(true);
    expect(compiled.envelope.minX).toBeGreaterThanOrEqual(0);
    expect(compiled.envelope.maxX).toBeLessThanOrEqual(480);
    expect(compiled.envelope.minY).toBeGreaterThanOrEqual(0);
    expect(compiled.envelope.maxY).toBeLessThanOrEqual(360);
    expect(parseDotMeshGeneralPlan(compiled.plan,QUESTION).plan)
      .toEqual(compiled.plan);
  });

  it("lets semantic plans choose only vetted shapes without authoring geometry",()=>{
    for(const shape of DOT_SEMANTIC_VISUALS){
      const compact:DotMeshSemanticPlanV1={
        ...plan,
        concepts:[
          {id:"first",label:"First component",role:"source",visual:shape},
          {id:"second",label:"Second component",role:"result"},
        ],
        relations:[],
      };
      const parsed=parseDotMeshSemanticPlan(compact,QUESTION);
      expect(parsed.concepts[0].visual).toBe(shape);
      const compiled=compileDotMeshSemanticPlan(parsed);
      expect(compiled.plan.recipe.objects).toHaveLength(2);
      expect(compiled.plan.recipe.parts).toHaveLength(4);
      expect(compiled.mesh.scene.particleCount).toBe(0);
      expect(scoreDotMeshGeneralVisualQuality(compiled).accepted).toBe(true);
    }
  });

  it("uses a triangle primitive for an arrow but never accepts unknown topology",()=>{
    const arrow=composeDotSemanticArrow(0,"target",
      {x:80,y:150},{x:200,y:150},"flow");
    expect(arrow?.shape.kind).toBe("polygon");
    if(arrow?.shape.kind==="polygon"){
      expect(arrow.shape.points).toHaveLength(3);
    }
    expect(composeDotSemanticArrow(0,"target",
      {x:80,y:150},{x:200,y:150},"link")).toBeNull();
    expect(()=>composeDotSemanticArrow(0,"target",
      {x:100,y:100},{x:120,y:100},"flow")).toThrow();

    const extra={...plan,concepts:plan.concepts.map((c,i)=>
      i===0?{...c,visual:"user-script"}:c)};
    expect(()=>parseDotMeshSemanticPlan(extra,QUESTION)).toThrow(
      "unsupported visual hint");
    const injected={...plan,concepts:plan.concepts.map((c,i)=>
      i===0?{...c,visual:"ellipse",shader:"ignored"}:c)};
    expect(()=>parseDotMeshSemanticPlan(injected,QUESTION)).toThrow(
      "unexpected or missing fields");
  });

  it("enforces strict polygon, ellipse and capsule geometry at G5/G4 boundary",()=>{
    const valid=compileDotMeshSemanticPlan(plan).plan;
    const badPolygon={
      ...valid.recipe,parts:valid.recipe.parts.map((p,i)=>
        i===0?{...p,shape:{kind:"polygon",points:[
          {x:-20,y:-20},{x:20,y:20},
          {x:-20,y:20},{x:20,y:-20},
        ]}}:p),
    };
    expect(()=>parseDotMeshGeneralRecipe(
      badPolygon,DOT_GENERAL_SCENE_ID)).toThrow();
    const badEllipse={
      ...valid.recipe,parts:valid.recipe.parts.map((p,i)=>
        i===0?{...p,shape:{
          kind:"ellipse",center:{x:0,y:0},radiusX:900,radiusY:10,
        }}:p),
    };
    expect(()=>parseDotMeshGeneralRecipe(
      badEllipse,DOT_GENERAL_SCENE_ID)).toThrow("numeric dimension");
    const badCapsule={
      ...valid.recipe,parts:valid.recipe.parts.map((p,i)=>
        i===0?{...p,shape:{
          kind:"capsule",from:{x:0,y:0},to:{x:0,y:0},thickness:5,
        }}:p),
    };
    expect(()=>parseDotMeshGeneralRecipe(
      badCapsule,DOT_GENERAL_SCENE_ID)).toThrow();
  });

  it("shows five varied primitives in a free local browser preview",()=>{
    const scene=buildDotMeshSemanticPreview("Show DOT basic shapes");
    expect(scene).not.toBeNull();
    expect(scene!.plan.recipe.objects).toHaveLength(5);
    const kinds=new Set(scene!.plan.recipe.parts.map(p=>p.shape.kind));
    for(const kind of ["ellipse","polygon","capsule","gear"]){
      expect(kinds.has(kind),kind).toBe(true);
    }
    expect(scene!.plan.recipe.parts.length).toBe(10);
    expect(scene!.mesh.scene.particleCount).toBe(0);
    expect(scene!.mesh.scene.providerRequests).toBe(0);
    expect(scoreDotMeshGeneralVisualQuality(scene!).accepted).toBe(true);
  });

  it("preserves zero-charge previews and independent specialist scenes",()=>{
    const generic=compileDotMeshSemanticPlan(plan);
    expect(generic.mesh.scene.providerRequests).toBe(0);
    expect(generic.plan.recipe.parts.some(p=>p.shape.kind==="ellipse"))
      .toBe(true);
    expect(generic.plan.recipe.parts.some(p=>p.shape.kind==="polygon"))
      .toBe(true);
  });
});
