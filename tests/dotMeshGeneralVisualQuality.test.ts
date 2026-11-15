import {describe,expect,it,vi} from "vitest";
import {
  DOT_GENERAL_OFFLINE_FAMILIES,buildDotMeshGeneralOffline,
} from "../lib/dotMeshGeneralOffline";
import {DOT_GENERAL_SCENE_ID,type DotMeshGeneralPlan,
  parseDotMeshGeneralPlan} from "../lib/dotMeshGeneralPlan";
import {
  generateDotMeshGeneralPlan,dotMeshGeneralSystemInstruction,
} from "../lib/dotMeshGeneralGemini";
import {
  assertDotMeshGeneralVisualQuality,scoreDotMeshGeneralVisualQuality,
} from "../lib/dotMeshGeneralVisualQuality";
import {classifyDotMeshGeneralFailure,
  DotMeshGeneralSchemaFailure} from "../lib/dotMeshGeneralFailure";
import {locateDotMeshProviderSchemaIssue,
  locateDotMeshProviderObjectIssue,
  normalizeDotMeshProviderShape} from "../lib/dotMeshGeneralProviderShape";
import {handleDotMeshGeneralHttp} from "../lib/dotMeshGeneralHttp";
import {requestDotMeshGeneral} from "../lib/dotMeshGeneralClient";
import {createDotAliveAiGate} from "../lib/dotAliveAiHttp";

const QUESTION="How does photosynthesis work?";
const fixture=buildDotMeshGeneralOffline(QUESTION)!.plan;
const local="http://127.0.0.1:3000/api/ai/mesh/general";
const approved=()=>new Request(local,{
  method:"POST",headers:{
    host:"127.0.0.1:3000",origin:"http://127.0.0.1:3000",
    "content-type":"application/json",
  },body:JSON.stringify({question:QUESTION,confirmCost:true}),
});
const candidate=(text:string)=>Response.json({
  candidates:[{finishReason:"STOP",content:{parts:[{text}]}}],
});
const options=(fetchImpl:typeof fetch)=>({
  apiKey:"fake-local-test-key",model:"gemini-test",fetchImpl,
});

const weakScene=():DotMeshGeneralPlan=>({
  ...fixture,recipe:{
    ...fixture.recipe,objects:[
      ...fixture.recipe.objects,
      {id:"unrepresented-cue",label:"Unrepresented cue",pivot:{x:412,y:312}},
    ],
  },
});

describe("DOT general Mesh first-request visual quality — offline",()=>{
  it("preserves all four curated mesh families and zero-particle rendering",()=>{
    for(const sample of DOT_GENERAL_OFFLINE_FAMILIES){
      const compiled=buildDotMeshGeneralOffline(sample.prompt)!;
      const report=scoreDotMeshGeneralVisualQuality(compiled);
      expect(report.accepted,sample.family).toBe(true);
      expect(report.score).toBeGreaterThanOrEqual(60);
      expect(report.triangleCount).toBeGreaterThan(0);
      expect(assertDotMeshGeneralVisualQuality(compiled)).toBe(compiled);
      expect(compiled.mesh.scene.particleCount).toBe(0);
      expect(compiled.mesh.scene.providerRequests).toBe(0);
    }
  });

  it("provides a visual first-request checklist and exact recipe/beat contracts",()=>{
    const prompt=dotMeshGeneralSystemInstruction();
    expect(prompt).toContain("FIRST-REQUEST VISUAL PLANNING");
    expect(prompt).toContain("SELF-CHECK BEFORE RETURNING");
    expect(prompt).toContain("ONE final JSON object in ONE Gemini request");
    expect(prompt).toContain("Recipe keys exactly");
    expect(prompt).toContain("Always include ports:[], constraints:[], rotations:[]");
    expect(prompt).toContain("Each object must own at least one visible mesh part");
    expect(prompt).toContain("Four beats EXACTLY");
    expect(prompt).toContain("general-explanation");
    expect(prompt).toContain('"format":"dot-mesh-general-experience"');
  });

  it("rejects compiled but unrepresented geometry without inventing a subject",()=>{
    const compiled=parseDotMeshGeneralPlan(weakScene(),QUESTION);
    expect(compiled.plan.recipe.id).toBe(DOT_GENERAL_SCENE_ID);
    const report=scoreDotMeshGeneralVisualQuality(compiled);
    expect(report.accepted).toBe(false);
    expect(report.issues).toContain("unrepresented-object");
    expect(()=>assertDotMeshGeneralVisualQuality(compiled))
      .toThrow("fails deterministic visual checks");
  });

  it("normalizes only omitted empty arrays, preserving strict full-plan validation",()=>{
    const {ports:_ports,constraints:_constraints,rotations:_rotations,
      ...withoutEmpty}=fixture.recipe;
    const omitted={...fixture,recipe:withoutEmpty};
    expect(()=>parseDotMeshGeneralPlan(omitted,QUESTION)).toThrow(
      "unsupported or missing JSON field");
    const repaired=normalizeDotMeshProviderShape(omitted);
    expect(parseDotMeshGeneralPlan(repaired,QUESTION).plan).toEqual(fixture);
    expect(locateDotMeshProviderSchemaIssue(omitted)).toBe("recipe");
    expect(locateDotMeshProviderSchemaIssue(repaired)).toBe("unknown");

    const unknown={...omitted,recipe:{...withoutEmpty,
      extraInstruction:"ignored but not removed",
    }};
    expect(normalizeDotMeshProviderShape(unknown)).toBe(unknown);
    expect(()=>parseDotMeshGeneralPlan(unknown,QUESTION)).toThrow();
    const invalid={...omitted,recipe:{...withoutEmpty,ports:null}};
    expect(normalizeDotMeshProviderShape(invalid)).not.toEqual(fixture);
    expect(()=>parseDotMeshGeneralPlan(
      normalizeDotMeshProviderShape(invalid),QUESTION)).toThrow();

    const brokenPart={...fixture,recipe:{
      ...fixture.recipe,parts:fixture.recipe.parts.map((part,i)=>i===0
        ?{...part,addedUnknownField:true}:part),
    }};
    expect(locateDotMeshProviderSchemaIssue(brokenPart)).toBe("part");
    expect(normalizeDotMeshProviderShape(brokenPart)).toBe(brokenPart);
    expect(()=>parseDotMeshGeneralPlan(brokenPart,QUESTION)).toThrow();
  });

  it("accepts one mocked Gemini plan with omitted empty recipe arrays",async()=>{
    const {ports:_ports,constraints:_constraints,rotations:_rotations,
      ...withoutEmpty}=fixture.recipe;
    const abbreviated={...fixture,recipe:withoutEmpty};
    const upstream=vi.fn(async()=>candidate(JSON.stringify(abbreviated)));
    const result=await generateDotMeshGeneralPlan(QUESTION,
      options(upstream as typeof fetch));
    expect(result).toEqual(fixture);
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("identifies the malformed schema section using a fixed safe label",async()=>{
    const altered={...fixture,recipe:{
      ...fixture.recipe,parts:fixture.recipe.parts.map((part,i)=>i===0
        ?{...part,shape:{...part.shape,unknownParameter:123}}:part),
    }};
    const upstream=vi.fn(async()=>candidate(JSON.stringify(altered)));
    await expect(generateDotMeshGeneralPlan(QUESTION,
      options(upstream as typeof fetch))).rejects.toMatchObject({
        code:"dot-mesh-schema-rejected",schemaSection:"shape",
      });
    expect(upstream).toHaveBeenCalledTimes(1);

    const fail=async()=>{
      throw new DotMeshGeneralSchemaFailure("part");
    };
    const server=await handleDotMeshGeneralHttp(approved(),{
      enabled:true,development:true,apiKey:"PRIVATE_VALUE",
      model:"gemini-test",gate:createDotAliveAiGate(),
      now:()=>1000,generate:fail as typeof generateDotMeshGeneralPlan,
    });
    expect(server.status).toBe(502);
    const payload=await server.json();
    expect(payload).toMatchObject({
      code:"dot-mesh-schema-rejected",schemaSection:"part",
    });
    expect(JSON.stringify(payload)).not.toContain("PRIVATE_VALUE");
    const client=vi.fn(async()=>Response.json(payload,{status:502}));
    await expect(requestDotMeshGeneral(QUESTION,client as typeof fetch))
      .rejects.toThrow("Problem section: part");
    expect(client).toHaveBeenCalledTimes(1);
  });

  it("localizes schema identity errors without a provider call",()=>{
    expect(locateDotMeshProviderSchemaIssue({
      ...fixture,question:"An unrelated question",
    },QUESTION)).toBe("top-level");
    expect(locateDotMeshProviderSchemaIssue({
      ...fixture,recipe:{...fixture.recipe,id:"wrong-recipe-id"},
    },QUESTION)).toBe("recipe");
    expect(locateDotMeshProviderSchemaIssue({
      ...fixture,recipe:{...fixture.recipe,objects:
        fixture.recipe.objects.map((obj,i)=>i===0
          ?{...obj,id:"Bad ID"}:obj),
      },
    },QUESTION)).toBe("object");
  });

  it("exposes readiness diagnostic version for no-cost local deployment checks",async()=>{
    const generator=vi.fn(async()=>fixture);
    const response=await handleDotMeshGeneralHttp(new Request(
      "http://127.0.0.1:3000/api/ai/mesh/general",{
        headers:{host:"127.0.0.1:3000"},
      }),{
        enabled:true,development:true,
        apiKey:"fake-local-test-key",model:"gemini-test",
        generate:generator,
      });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      diagnosticsVersion:"mesh-schema-v3",
      enabled:true,
      modelVerified:false,
    });
    expect(generator).not.toHaveBeenCalled();
  });

  it("repairs only unambiguous object aliases and canonicalizes referenced IDs",()=>{
    const rawId="Water_Source", normalizedId="water-source";
    const modified={
      ...fixture,
      recipe:{
        ...fixture.recipe,
        objects:fixture.recipe.objects.map(obj=>obj.id==="water"
          ?{id:rawId,name:obj.label,position:obj.pivot}:obj),
        parts:fixture.recipe.parts.map(part=>part.ownerId==="water"
          ?{...part,ownerId:rawId}:part),
      },
      motions:fixture.motions.map(m=>m.objectId==="water"
        ?{...m,objectId:rawId}:m),
    };
    expect(()=>parseDotMeshGeneralPlan(modified,QUESTION)).toThrow();
    const normalized=normalizeDotMeshProviderShape(modified);
    const compiled=parseDotMeshGeneralPlan(normalized,QUESTION);
    expect(compiled.plan.recipe.objects.some(obj=>obj.id===normalizedId))
      .toBe(true);
    expect(compiled.plan.recipe.parts.some(part=>part.ownerId===normalizedId))
      .toBe(true);
    expect(compiled.plan.motions.some(m=>m.objectId===normalizedId))
      .toBe(true);
    expect(compiled.mesh.scene.particleCount).toBe(0);
    expect(compiled.mesh.scene.providerRequests).toBe(0);
  });

  it("rejects object metadata, alias conflicts and canonical ID collisions",()=>{
    const extra={...fixture,recipe:{...fixture.recipe,
      objects:fixture.recipe.objects.map((obj,i)=>i===0
        ?{...obj,remoteCode:"never accepted"}:obj),
    }};
    expect(normalizeDotMeshProviderShape(extra)).toBe(extra);
    expect(()=>parseDotMeshGeneralPlan(extra,QUESTION)).toThrow();

    const ambiguous={...fixture,recipe:{...fixture.recipe,
      objects:fixture.recipe.objects.map((obj,i)=>i===0
        ?{...obj,name:"conflicting label"}:obj),
    }};
    expect(normalizeDotMeshProviderShape(ambiguous)).toBe(ambiguous);
    expect(()=>parseDotMeshGeneralPlan(ambiguous,QUESTION)).toThrow();

    const collision={...fixture,recipe:{...fixture.recipe,
      objects:fixture.recipe.objects.map((obj,i)=>
        i===0?{...obj,id:"Input Layer"}:
        i===1?{...obj,id:"input_layer"}:obj),
    }};
    expect(normalizeDotMeshProviderShape(collision)).toBe(collision);
    expect(()=>parseDotMeshGeneralPlan(collision,QUESTION)).toThrow();
  });

  it("normalizes one mocked Gemini object-variant response with no retry",async()=>{
    const rawId="Leaf_Part";
    const proposal={...fixture,recipe:{...fixture.recipe,
      objects:fixture.recipe.objects.map(obj=>obj.id==="leaf"
        ?{id:rawId,name:obj.label,position:obj.pivot}:obj),
      parts:fixture.recipe.parts.map(part=>part.ownerId==="leaf"
        ?{...part,ownerId:rawId}:part),
    }};
    const upstream=vi.fn(async()=>candidate(JSON.stringify(proposal)));
    const plan=await generateDotMeshGeneralPlan(QUESTION,
      options(upstream as typeof fetch));
    expect(plan.recipe.objects.some(obj=>obj.id==="leaf-part")).toBe(true);
    expect(plan.recipe.parts.some(part=>part.ownerId==="leaf-part")).toBe(true);
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("pinpoints unknown object fields, invalid IDs and invalid pivots offline",()=>{
    const cases:ReadonlyArray<readonly [string,unknown]>=[
      ["fields",{...fixture,recipe:{...fixture.recipe,
        objects:fixture.recipe.objects.map((obj,i)=>i===0
          ?{...obj,unapprovedKind:"extra"}:obj),
      }}],
      ["id",{...fixture,recipe:{...fixture.recipe,
        objects:fixture.recipe.objects.map((obj,i)=>i===0
          ?{...obj,id:"!invalid"}:obj),
      }}],
      ["pivot",{...fixture,recipe:{...fixture.recipe,
        objects:fixture.recipe.objects.map((obj,i)=>i===0
          ?{...obj,pivot:{...obj.pivot,z:3}}:obj),
      }}],
    ];
    for(const [detail,payload] of cases){
      expect(locateDotMeshProviderSchemaIssue(payload,QUESTION)).toBe("object");
      expect(locateDotMeshProviderObjectIssue(payload)).toBe(detail);
      expect(()=>parseDotMeshGeneralPlan(payload,QUESTION)).toThrow();
    }
  });

  it("returns only safe object error subtype after one mocked Gemini call",async()=>{
    const malformed={...fixture,recipe:{...fixture.recipe,
      objects:fixture.recipe.objects.map((obj,i)=>i===0
        ?{...obj,extra:"NO_PRIVATE_DATA"}:obj),
    }};
    const upstream=vi.fn(async()=>candidate(JSON.stringify(malformed)));
    await expect(generateDotMeshGeneralPlan(QUESTION,
      options(upstream as typeof fetch))).rejects.toMatchObject({
        code:"dot-mesh-schema-rejected",
        schemaSection:"object",
        objectIssue:"fields",
    });
    expect(upstream).toHaveBeenCalledTimes(1);
    const response=await handleDotMeshGeneralHttp(approved(),{
      enabled:true,development:true,apiKey:"SECRET_PRIVATE_KEY",
      model:"gemini-test",gate:createDotAliveAiGate(),now:()=>1000,
      generate:async()=>{
        throw new DotMeshGeneralSchemaFailure("object","fields");
      },
    });
    const body=await response.json();
    expect(body).toMatchObject({
      code:"dot-mesh-schema-rejected",schemaSection:"object",
      objectIssue:"fields",
    });
    expect(JSON.stringify(body)).not.toContain("SECRET_PRIVATE_KEY");
    const client=vi.fn(async()=>Response.json(body,{status:502}));
    await expect(requestDotMeshGeneral(QUESTION,client as typeof fetch))
      .rejects.toThrow("Object detail: an object has missing or extra fields");
    expect(client).toHaveBeenCalledTimes(1);
  });

  it("diagnoses the normalized schema, not an object alias already repaired",async()=>{
    const rawId="SUN_Object";
    const payload={...fixture,recipe:{...fixture.recipe,
      objects:fixture.recipe.objects.map(obj=>obj.id==="sun"
        ?{id:rawId,name:obj.label,position:obj.pivot}:obj),
      parts:fixture.recipe.parts.map((part,i)=>({
        ...part,
        ownerId:part.ownerId==="sun"?rawId:part.ownerId,
        ...(i===0?{unrecognizedPartField:"invalid"}:{}),
      })),
    }};
    const upstream=vi.fn(async()=>candidate(JSON.stringify(payload)));
    await expect(generateDotMeshGeneralPlan(QUESTION,
      options(upstream as typeof fetch))).rejects.toMatchObject({
        code:"dot-mesh-schema-rejected",schemaSection:"part",
    });
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("performs one mock Gemini request and validates quality before success",async()=>{
    const upstream=vi.fn(async()=>candidate(JSON.stringify(fixture)));
    const proposed=await generateDotMeshGeneralPlan(QUESTION,
      options(upstream as typeof fetch));
    expect(proposed).toEqual(fixture);
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(scoreDotMeshGeneralVisualQuality(
      parseDotMeshGeneralPlan(proposed,QUESTION)).accepted).toBe(true);
  });

  it("reports finite, redacted categories for malformed model plans without retry",async()=>{
    const cases:ReadonlyArray<readonly [string,unknown]>=[
      ["dot-mesh-json-rejected",
        '{ "format":"dot-mesh-general-experience", "version":1, invalid-key:true }'],
      ["dot-mesh-schema-rejected",{
        ...fixture,recipe:{...fixture.recipe,id:"wrong-recipe-id"},
      }],
      ["dot-mesh-text-rejected",{
        ...fixture,beats:fixture.beats.map((beat,i)=>
          i===0?{...beat,caption:"bad"}:beat),
      }],
      ["dot-mesh-geometry-rejected",{
        ...fixture,recipe:{...fixture.recipe,parts:
          fixture.recipe.parts.map((part,i)=>i===0?
            {...part,shape:{kind:"unsupported-primitive"}}:part),
        },
      }],
      ["dot-mesh-links-rejected",{
        ...fixture,recipe:{...fixture.recipe,parts:
          fixture.recipe.parts.map((part,i)=>i===0?
            {...part,shape:{kind:"bar",fromPort:"missing-start",
              toPort:"missing-end",thickness:2}}:part),
        },
      }],
      ["dot-mesh-motion-rejected",{
        ...fixture,motions:fixture.motions.map((motion,i)=>
          i===0?{...motion,dx:90}:motion),
      }],
      ["dot-mesh-bounds-rejected",{
        ...fixture,recipe:{...fixture.recipe,objects:
          fixture.recipe.objects.map((obj,i)=>i===0?
            {...obj,pivot:{x:900,y:80}}:obj),
        },
      }],
      ["dot-mesh-budget-rejected",{
        ...fixture,recipe:{...fixture.recipe,objects:[
          ...fixture.recipe.objects,
          ...Array.from({length:5},(_,i)=>({
            id:"extra-"+i,label:"Extra "+i,pivot:{x:250,y:160},
          })),
        ]},
      }],
      ["dot-mesh-quality-rejected",weakScene()],
    ];
    for(const [code,bad] of cases){
      const raw=typeof bad==="string"?bad:JSON.stringify(bad);
      expect(raw.length).toBeLessThan(24000);
      const upstream=vi.fn(async()=>candidate(raw));
      await expect(generateDotMeshGeneralPlan(QUESTION,
        options(upstream as typeof fetch)))
        .rejects.toMatchObject({code});
      expect(upstream).toHaveBeenCalledTimes(1);
    }
    expect(classifyDotMeshGeneralFailure(
      new Error("API_KEY_SUPER_SECRET"))).toBe("dot-plan-rejected");
    expect(classifyDotMeshGeneralFailure(
      new RangeError("unknown detail"))).toBe("dot-plan-rejected");
  });

  it("rechecks injected plans at server boundary and never exposes raw errors",async()=>{
    const generate=vi.fn(async()=>weakScene());
    const response=await handleDotMeshGeneralHttp(approved(),{
      enabled:true,development:true,apiKey:"SECRET_KEY_DO_NOT_EXPOSE",
      model:"gemini-test",gate:createDotAliveAiGate(),now:()=>1000,
      generate:generate as typeof generateDotMeshGeneralPlan,
    });
    expect(response.status).toBe(502);
    const raw=await response.text();
    expect(JSON.parse(raw).code).toBe("dot-mesh-quality-rejected");
    expect(raw).not.toContain("SECRET_KEY_DO_NOT_EXPOSE");
    expect(raw).not.toContain("Unrepresented cue");
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("shows safe browser rejection reason without generating or retrying",async()=>{
    const mock=vi.fn(async()=>Response.json({
      code:"dot-mesh-links-rejected",
      error:"do not show arbitrary provider content",
    },{status:502}));
    await expect(requestDotMeshGeneral(QUESTION,mock as typeof fetch))
      .rejects.toThrow("Mesh parts, ports or constraints do not connect correctly");
    expect(mock).toHaveBeenCalledTimes(1);
  });

  it("independently rejects a fake mesh success payload in the browser",async()=>{
    const mock=vi.fn(async()=>Response.json({
      mode:"dot-mesh-general-experience",source:"gemini",
      engineValidated:true,meshOnly:true,plan:weakScene(),
    }));
    await expect(requestDotMeshGeneral(QUESTION,mock as typeof fetch))
      .rejects.toThrow("fails deterministic visual checks");
    expect(mock).toHaveBeenCalledTimes(1);
  });
});
