import {describe,expect,it,vi} from "vitest";
import {layoutDotMeshGeneralLabels} from "../lib/dotMeshGeneralLabels";
import {handleDotMeshGeneralHttp} from "../lib/dotMeshGeneralHttp";
import {requestDotMeshGeneral} from "../lib/dotMeshGeneralClient";
import {createDotAliveAiGate} from "../lib/dotAliveAiHttp";
import {buildDotMeshGeneralOffline} from "../lib/dotMeshGeneralOffline";

const measure=(s:string)=>s.length*6;
const QUESTION="How does photosynthesis work?";
const plan=buildDotMeshGeneralOffline(QUESTION)!.plan;
const PATH="/api/ai/mesh/general";
const url="http://127.0.0.1:3000"+PATH;
function req():Request{
  return new Request(url,{
    method:"POST",headers:{
      host:"127.0.0.1:3000",origin:"http://127.0.0.1:3000",
      "content-type":"application/json",
    },
    body:JSON.stringify({question:QUESTION,confirmCost:true}),
  });
}

describe("DOT Mesh canvas labels and unpaid cooldown UX",()=>{
  it("wraps four long diagram labels without neighboring box collisions",()=>{
    const labels=layoutDotMeshGeneralLabels([
      {id:"hydrogen",label:"Hydrogen gas molecules",
        x:80,y:180,bottom:208},
      {id:"oxygen",label:"Oxygen gas molecules",
        x:187,y:180,bottom:208},
      {id:"reaction",label:"Chemical reaction",
        x:293,y:180,bottom:208},
      {id:"product",label:"Water molecules",
        x:400,y:180,bottom:208},
      {id:"dot-signal",label:"Signal cue",
        x:130,y:180,bottom:185},
    ],measure);
    expect(labels).toHaveLength(4);
    expect(labels.some(l=>l.id==="dot-signal")).toBe(false);
    for(const item of labels){
      expect(item.lines.length).toBeGreaterThanOrEqual(1);
      expect(item.lines.length).toBeLessThanOrEqual(3);
      expect(item.maxWidth).toBeLessThanOrEqual(92);
      expect(item.baselineY).toBeGreaterThanOrEqual(222);
      for(const line of item.lines){
        expect(measure(line)).toBeLessThanOrEqual(item.maxWidth);
      }
    }
    for(let i=0;i<labels.length-1;i++){
      const left=labels[i],right=labels[i+1];
      expect(left.x+left.maxWidth/2)
        .toBeLessThan(right.x-right.maxWidth/2);
    }
  });

  it("does not shrink differently positioned rows into one shared column",()=>{
    const labels=layoutDotMeshGeneralLabels([
      {id:"first",label:"First input neuron group",
        x:90,y:120,bottom:182},
      {id:"second",label:"Second group",
        x:240,y:120,bottom:182},
      {id:"third",label:"Third group",
        x:160,y:255,bottom:284},
    ],measure);
    expect(labels).toHaveLength(3);
    expect(labels[2].maxWidth).toBe(130);
    expect(labels[2].baselineY).toBe(299);
    expect(labels[0].lines.length).toBeLessThanOrEqual(3);
  });

  it("returns exact server-side cooldown duration without a second provider call",async()=>{
    const gate=createDotAliveAiGate();
    const generator=vi.fn(async()=>plan);
    const d={
      enabled:true,development:true,apiKey:"test-key",model:"gemini-test",
      gate,generate:generator,
    };
    const first=await handleDotMeshGeneralHttp(req(),{
      ...d,now:()=>1000,
    });
    expect(first.status).toBe(200);
    const second=await handleDotMeshGeneralHttp(req(),{
      ...d,now:()=>61000,
    });
    expect(second.status).toBe(429);
    expect(await second.json()).toMatchObject({
      code:"cooldown",retryAfterSeconds:60,
    });
    expect(generator).toHaveBeenCalledTimes(1);
  });

  it("shows cooldown as an unpaid safety guard, not failed Gemini planning",async()=>{
    const request=vi.fn(async()=>Response.json({
      code:"cooldown",retryAfterSeconds:83,
    },{status:429}));
    await expect(requestDotMeshGeneral(QUESTION,request as typeof fetch))
      .rejects.toThrow("Try again in about 83 seconds");
    expect(request).toHaveBeenCalledTimes(1);
    const inflight=vi.fn(async()=>Response.json({
      code:"request-in-progress",
    },{status:429}));
    await expect(requestDotMeshGeneral(QUESTION,inflight as typeof fetch))
      .rejects.toThrow("Another local Mesh request is currently running");
  });
});
