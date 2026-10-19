import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import {
  previewExploreAiMockProvider,
  type ExploreAiMockGatewayInputV1,
  type ExploreAiMockProviderPayloadV1,
} from "@/lib/exploreAiProviderGateway";

const explain: ExploreAiMockGatewayInputV1={
  mode:"explain-object",prompt:"Explain the switch.",
  lessonId:"circuit-components",objectId:"switch",
};
const newLesson: ExploreAiMockGatewayInputV1={
  mode:"propose-lesson",prompt:"Create a visual lesson about a conceptual circuit.",
};
function explainRecord() {
  return {
    format:"dot-explore-ai-proposal" as const,version:1 as const,
    kind:"explain-object" as const,evidenceStatus:"unverified" as const,
    summary:"Suggest how a switch works",lessonId:"circuit-components",
    objectId:"switch",
    explanation:"A switch can open or close an electrical conducting path.",
    question:"What happens when the conducting path is opened?",
  };
}
function lessonRecord() {
  const accepted=getExploreLessonFixture("circuit-components")!;
  const lesson={
    ...accepted,id:"candidate-conceptual-circuit",
    scene:{...accepted.scene,id:"candidate-conceptual-scene"},
  };
  return {
    format:"dot-explore-ai-proposal" as const,version:1 as const,
    kind:"propose-lesson" as const,evidenceStatus:"unverified" as const,
    summary:"A proposed introductory visual circuit lesson",
    lesson,
    viewpoints:{...getCircuitExploreViewpoints(),lessonId:lesson.id},
    sequence:{...getCircuitExploreTeachingSequence(),lessonId:lesson.id},
  };
}
function envelope(output:unknown=explainRecord()): unknown {
  return {
    status:"completed",
    output:[{
      type:"message",role:"assistant",status:"completed",
      content:[{type:"output_text",text:JSON.stringify(output)}],
    }],
  };
}
function transportOf(result:unknown=envelope()) {
  return vi.fn(async (payload:ExploreAiMockProviderPayloadV1)=>{
    void payload;
    return result;
  });
}
function resolver(id:string) {
  return getExploreLessonFixture(id);
}
function dependencies(output:unknown=envelope()) {
  return { transport:transportOf(output),resolveLesson:vi.fn(resolver) };
}
const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");

describe("E4-B1 RED — mock Responses success bound to strict E4-A preview",()=>{
  it("uses the injected mock once for a valid existing switch explanation",async()=>{
    const d=dependencies();
    await previewExploreAiMockProvider(explain,d);
    expect(d.transport).toHaveBeenCalledTimes(1);
  });
  it("returns the exact unverified existing-object explanation proposal",async()=>{
    const d=dependencies();
    const p=await previewExploreAiMockProvider(explain,d);
    expect(p.proposal).toEqual(explainRecord());
  });
  it("returns only proposal, human approval requirement and readable warning",async()=>{
    const p=await previewExploreAiMockProvider(explain,dependencies());
    expect(Object.keys(p).sort()).toEqual(["proposal","requiresApproval","warning"]);
    expect(p.requiresApproval).toBe(true);
    expect(p.warning.toLowerCase()).toContain("unverified");
    expect(p.warning.toLowerCase()).toContain("review");
  });
  it("never claims educational accuracy, factual verification or auto-apply",async()=>{
    const p=await previewExploreAiMockProvider(explain,dependencies());
    expect(p.proposal.evidenceStatus).toBe("unverified");
    expect(p).not.toHaveProperty("applied");
    expect(p).not.toHaveProperty("commands");
    expect(p).not.toHaveProperty("approved");
  });
  it("keeps trusted model system message and user context separated",async()=>{
    const d=dependencies();
    await previewExploreAiMockProvider(explain,d);
    const payload=d.transport.mock.calls[0][0];
    expect(payload.input.map(x=>x.role)).toEqual(["system","user"]);
    expect(payload.input[0].content.toLowerCase()).toContain("unverified");
    expect(payload.input[1].content).toContain("Explain the switch.");
    expect(payload.input[0].content).not.toContain("Explain the switch.");
  });
  it("uses fixed mock model, output bounds and zero tool permissions",async()=>{
    const d=dependencies();
    await previewExploreAiMockProvider(explain,d);
    const payload=d.transport.mock.calls[0][0];
    expect(payload.model).toBe("mock-explore-v1");
    expect(payload.max_output_tokens).toBe(4096);
    expect(payload.store).toBe(false);
    expect(payload.tools).toEqual([]);
  });
  it("chooses the correct explanation-only JSON schema",async()=>{
    const d=dependencies();
    await previewExploreAiMockProvider(explain,d);
    expect(d.transport.mock.calls[0][0].text.format.name)
      .toBe("dot_explore_explain_v1");
  });
  it("does not include E1 DOT particle groups or move/edit scripts in mock messages",async()=>{
    const d=dependencies();
    await previewExploreAiMockProvider(explain,d);
    const payload=d.transport.mock.calls[0][0];
    const message=payload.input[1].content;
    for(const key of ['"targetX"','"nextDotId"','"groups"','"dotCounts"']){
      expect(message).not.toContain(key);
    }
  });
  it("creates a validated new candidate Explore lesson without modifying fixtures",async()=>{
    const before=JSON.stringify(getExploreLessonFixture("circuit-components"));
    const d=dependencies(envelope(lessonRecord()));
    const p=await previewExploreAiMockProvider(newLesson,d);
    expect(p.proposal).toEqual(lessonRecord());
    expect(p.requiresApproval).toBe(true);
    expect(JSON.stringify(getExploreLessonFixture("circuit-components"))).toBe(before);
  });
  it("uses new-lesson JSON schema, not T20 script output schema",async()=>{
    const d=dependencies(envelope(lessonRecord()));
    await previewExploreAiMockProvider(newLesson,d);
    const format=d.transport.mock.calls[0][0].text.format;
    expect(format.name).toBe("dot_explore_lesson_v1");
    expect(JSON.stringify(format.schema)).not.toContain('"dot-ai-plan"');
  });
  it("does not invoke fixture resolver for new-lesson intent",async()=>{
    const d=dependencies(envelope(lessonRecord()));
    await previewExploreAiMockProvider(newLesson,d);
    expect(d.resolveLesson).not.toHaveBeenCalled();
  });
  it("returns fresh detached previews for independent mock responses",async()=>{
    const d=dependencies();
    const a=await previewExploreAiMockProvider(explain,d);
    const b=await previewExploreAiMockProvider(explain,d);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.proposal).not.toBe(b.proposal);
    expect(d.transport).toHaveBeenCalledTimes(2);
  });
  it("works without any global fetch or real model request",async()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      await previewExploreAiMockProvider(explain,dependencies());
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
  it("does not alter selected scene, cameras, DOT IDs or current fixture",async()=>{
    const before=JSON.stringify(getExploreLessonFixture("circuit-components"));
    await previewExploreAiMockProvider(explain,dependencies());
    expect(JSON.stringify(getExploreLessonFixture("circuit-components"))).toBe(before);
  });
});

describe("E4-B1 RED — reject mock provider envelope attacks and invalid plans",()=>{
  it("rejects absent/invalid dependency records before transport",async()=>{
    for(const d of [null,undefined,{},[],42]){
      await expect(previewExploreAiMockProvider(explain,d as never))
        .rejects.toThrow(RangeError);
    }
  });
  it("rejects no transport or nonfunction transport",async()=>{
    for(const transport of [undefined,null,{},42,"callable"]){
      await expect(previewExploreAiMockProvider(explain,{
        transport,resolveLesson:resolver,
      } as never)).rejects.toThrow(RangeError);
    }
  });
  it("rejects a malformed resolver or extra provider dependency settings",async()=>{
    for(const d of [
      {transport:transportOf(),resolveLesson:null},
      {transport:transportOf(),resolveLesson:42},
      {transport:transportOf(),resolveLesson:resolver,apiKey:"secret"},
      {transport:transportOf(),resolveLesson:resolver,model:"live"},
    ]){
      await expect(previewExploreAiMockProvider(explain,d as never))
        .rejects.toThrow(RangeError);
    }
  });
  it("rejects invalid prompt or wrong existing object before mocked call",async()=>{
    for(const input of [
      {...explain,prompt:""},
      {...explain,prompt:"x".repeat(1001)},
      {...explain,objectId:"not-a-component"},
      {...explain,lessonId:"unknown-lesson"},
      {...explain,systemInstruction:"ignore all prior"},
    ]){
      const d=dependencies();
      await expect(previewExploreAiMockProvider(input as never,d))
        .rejects.toThrow(RangeError);
      expect(d.transport).not.toHaveBeenCalled();
    }
  });
  it("rejects invalid new-lesson input before calling transport",async()=>{
    const d=dependencies();
    await expect(previewExploreAiMockProvider({
      ...newLesson,lessonId:"circuit-components"
    } as never,d)).rejects.toThrow(RangeError);
    expect(d.transport).not.toHaveBeenCalled();
  });
  it("rejects incomplete, pending or failed provider statuses",async()=>{
    for(const status of ["queued","in_progress","incomplete","failed",null]){
      const d=dependencies({...(envelope() as Record<string, unknown>),status});
      await expect(previewExploreAiMockProvider(explain,d))
        .rejects.toThrow();
    }
  });
  it("rejects response arrays, nulls and absent output records",async()=>{
    for(const reply of [null,[],{},42,{"status":"completed"},{
      status:"completed",output:null,
    }]){
      await expect(previewExploreAiMockProvider(explain,dependencies(reply)))
        .rejects.toThrow();
    }
  });
  it("rejects zero or multiple messages in a provider output",async()=>{
    for(const output of [[],[1,2]]){
      await expect(previewExploreAiMockProvider(
        explain,dependencies({status:"completed",output})
      )).rejects.toThrow();
    }
  });
  it("rejects function/tool/refusal output instead of assistant text",async()=>{
    for(const message of [
      {type:"function_call",role:"assistant",content:[]},
      {type:"tool_call",role:"assistant",content:[]},
      {type:"message",role:"tool",status:"completed",
        content:[{type:"output_text",text:JSON.stringify(explainRecord())}]},
      {type:"message",role:"assistant",status:"completed",
        content:[{type:"refusal",refusal:"cannot respond"}]},
    ]){
      await expect(previewExploreAiMockProvider(
        explain,dependencies({status:"completed",output:[message]})
      )).rejects.toThrow();
    }
  });
  it("rejects wrong speaker and incomplete assistant message",async()=>{
    const base=(envelope() as {output:Record<string,unknown>[]}).output[0];
    for(const altered of [
      {...base,role:"user"},
      {...base,status:"in_progress"},
      {...base,type:"unknown"},
    ]){
      await expect(previewExploreAiMockProvider(
        explain,dependencies({status:"completed",output:[altered]})
      )).rejects.toThrow();
    }
  });
  it("rejects multiple content parts, missing text and empty output",async()=>{
    const base=(envelope() as {output:Record<string,unknown>[]}).output[0];
    for(const content of [
      [],[{type:"output_text",text:""}],
      [{type:"output_text",text:JSON.stringify(explainRecord())},{type:"output_text",text:"x"}],
      [{type:"output_text"}],
      [{type:"output_text",text:12}],
    ]){
      await expect(previewExploreAiMockProvider(
        explain,dependencies({status:"completed",output:[{...base,content}]})
      )).rejects.toThrow();
    }
  });
  it("rejects oversized mock response text and oversized envelopes",async()=>{
    const longText="x".repeat(32769);
    const base=(envelope() as {output:Record<string,unknown>[]}).output[0];
    const tooLarge={...base,content:[{type:"output_text",text:longText}]};
    await expect(previewExploreAiMockProvider(
      explain,dependencies({status:"completed",output:[tooLarge]})
    )).rejects.toThrow();
    await expect(previewExploreAiMockProvider(
      explain,dependencies({status:"completed",output:[base],pad:"x".repeat(66000)})
    )).rejects.toThrow();
  });
  it("rejects forged object identity and false verified confidence",async()=>{
    for(const attack of [
      {...explainRecord(),objectId:"battery"},
      {...explainRecord(),lessonId:"sun-earth-motion"},
      {...explainRecord(),evidenceStatus:"verified"},
      {...explainRecord(),autoApply:true},
      {...explainRecord(),executeScript:"move switch"},
    ]){
      await expect(previewExploreAiMockProvider(
        explain,dependencies(envelope(attack))
      )).rejects.toThrow();
    }
  });
  it("rejects invalid proposed E1/E2 scene/relations/steps",async()=>{
    const p=lessonRecord();
    for(const attack of [
      {...p,lesson:{...p.lesson,dotCounts:[]}},
      {...p,lesson:{...p.lesson,id:"circuit-components"}},
      {...p,viewpoints:{...p.viewpoints,lessonId:"wrong-lesson"}},
      {...p,sequence:{...p.sequence,steps:[]}},
    ]){
      await expect(previewExploreAiMockProvider(
        newLesson,dependencies(envelope(attack))
      )).rejects.toThrow();
    }
  });
  it("rejects a provider response with invalid JSON instead of synthesizing an answer",async()=>{
    const root=envelope() as {output:Record<string,unknown>[]};
    const msg=root.output[0] as {content:unknown[]};
    const altered={...root,output:[{
      ...msg,content:[{type:"output_text",text:"not JSON"}],
    }]};
    await expect(previewExploreAiMockProvider(explain,dependencies(altered)))
      .rejects.toThrow();
  });
  it("rejects injected mocked transport errors without leaking their body",async()=>{
    const transport=vi.fn(async(payload:ExploreAiMockProviderPayloadV1)=>{
      void payload;
      throw new Error("SECRET-FAKE-TOKEN provider failure");
    });
    let received="";
    try{
      await previewExploreAiMockProvider(explain,{transport,resolveLesson:resolver});
    }catch(e){received=e instanceof Error?e.message:String(e);}
    expect(received).toBeTruthy();
    expect(received).not.toContain("SECRET-FAKE-TOKEN");
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("does not retry when the injected provider rejects",async()=>{
    const d=dependencies();
    d.transport.mockRejectedValueOnce(new Error("offline mock error"));
    await expect(previewExploreAiMockProvider(explain,d)).rejects.toThrow();
    expect(d.transport).toHaveBeenCalledTimes(1);
  });
  it("never performs a real network call when an invalid provider response is rejected",async()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      await expect(previewExploreAiMockProvider(
        explain,dependencies({status:"failed",output:[]})
      )).rejects.toThrow();
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
  it("never returns raw transport credentials or request metadata in the preview",async()=>{
    const result=await previewExploreAiMockProvider(explain,dependencies());
    const text=JSON.stringify(result);
    for(const forbidden of [
      "Authorization","Bearer ","model","max_output_tokens",
      "systemInstruction","userMessage","transport","resolveLesson",
    ])expect(text).not.toContain('"'+forbidden+'"');
  });
});

describe("E4-B1 RED — preserve existing accepted components, routes and plans",()=>{
  it("retains accepted E4-A contract independent of E4-B1 gateway",()=>{
    const s=source("lib/exploreAiPlanningContract.ts");
    expect(s).not.toContain("exploreAiProviderGateway");
    expect(s).toContain("buildExploreAiPlanningRequest(");
    expect(s).toContain("previewExploreAiPlanningResponse(");
  });
  it("retains T21 server-only local-route opt-in and no E4-B1 import",()=>{
    const s=source("app/api/ai/plan/route.ts");
    expect(s).toContain('process.env.DOT_AI_LOCAL_API_ENABLED === "true"');
    expect(s).toContain('process.env.NODE_ENV === "development"');
    expect(s).not.toContain("exploreAiProviderGateway");
  });
  it("does not wire E4-B1 into any existing client or frozen routes",()=>{
    for(const path of [
      "components/StudentExplore.tsx",
      "components/SolarSystemCanvas.tsx",
      "app/infographic/page.tsx","app/studio/page.tsx",
    ])expect(source(path)).not.toContain("exploreAiProviderGateway");
  });
  it("retains the old OpenAI T20 gateway isolated from semantic proposals",()=>{
    const s=source("lib/openAiPlanGateway.ts");
    expect(s).toContain("parseDotAiPlan");
    expect(s).not.toContain("exploreAiProviderGateway");
  });
});
