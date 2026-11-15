import {describe,expect,it,vi} from "vitest";
import {
  DOT_ANIMATION_FORMAT_EXAMPLE,DOT_ANIMATION_SYSTEM_INSTRUCTION,
  generateDotAliveGeminiAnimation,
} from "../lib/dotAliveGeminiAnimation";
import {validateDotAnimatedAnswerPlan} from "../lib/dotAnimatedAnswerTypes";
import {
  improveDotNeuralNetwork,dotGraphNodePaths,dotGraphConnectionPaths,
  isNeuralNetworkQuestion,
} from "../lib/dotAnimatedAnswerNetworkPrimitives";
import {
  assertGeneratedVisualQuality,
} from "../lib/dotAnimatedAnswerSemanticQuality";
import {
  scoreDotAnimationVisualQuality,
} from "../lib/dotAnimatedAnswerVisualScore";
import {compileDotAnimatedAnswer} from "../lib/dotAnimatedAnswerCompiler";

const question="How do neural networks work?";
const ids=["input-layer","hidden-layer","output-layer"] as const;
const labels=["Input layer","Hidden layer","Output layer"] as const;
const anchors=[
  {x:104,y:180},{x:240,y:180},{x:378,y:180},
];
const fixture=()=>{
  const source=DOT_ANIMATION_FORMAT_EXAMPLE;
  return validateDotAnimatedAnswerPlan({
    ...source,id:"neural-net-test",question,
    answer:"Neurons process input signals through weighted connections to produce an output.",
    objects:source.objects.map((obj,i)=>({
      ...obj,id:ids[i],label:labels[i],anchor:anchors[i],
    })),
    actions:[
      {
        ...source.actions[0],id:"inputs-activate",kind:"flow",
        fromId:ids[0],toId:ids[1],
        caption:"Inputs transmit signals along weighted connections into hidden neurons.",
      },
      {
        ...source.actions[1],id:"hidden-outputs",kind:"flow",
        fromId:ids[1],toId:ids[2],
        caption:"Hidden-layer activations propagate toward the output neurons.",
      },
    ],
  });
};

describe("DOT Particle first-request visual fidelity — offline only",()=>{
  it("guides one-shot Gemini planning and self-checking without extra provider calls",()=>{
    expect(DOT_ANIMATION_SYSTEM_INSTRUCTION)
      .toContain("VISUAL SELF-CHECK BEFORE RETURNING");
    expect(DOT_ANIMATION_SYSTEM_INSTRUCTION)
      .toContain("IDs input-layer, hidden-layer and output-layer");
    expect(DOT_ANIMATION_SYSTEM_INSTRUCTION)
      .toContain("at least two ordered FLOW actions");
    expect(DOT_ANIMATION_SYSTEM_INSTRUCTION)
      .toContain("return ONLY the final JSON");
  });

  it("builds valid, reusable graph nodes and real connecting paths",()=>{
    const from=[{x:100,y:125},{x:100,y:180}];
    const to=[{x:240,y:100},{x:240,y:150},{x:240,y:200}];
    const nodes=dotGraphNodePaths(from);
    const links=dotGraphConnectionPaths(from,to);
    expect(nodes).toHaveLength(2);
    expect(links).toHaveLength(6);
    expect(nodes.every(p=>p.closed&&p.points.length===18)).toBe(true);
    expect(links.every(p=>!p.closed&&p.points.length===2)).toBe(true);
    expect(new Set([...nodes,...links].map(p=>p.id)).size).toBe(8);
    expect(()=>dotGraphConnectionPaths(from,Array(9).fill(to[0]))).toThrow();
  });

  it("replaces neural-network boxes with 3/4/2 connected neurons before rendering",()=>{
    const original=fixture();
    expect(isNeuralNetworkQuestion(original.question)).toBe(true);
    const rawScore=scoreDotAnimationVisualQuality(original);
    expect(rawScore.accepted).toBe(false);
    expect(rawScore.issues).toContain("weak-network-connections");
    const improved=assertGeneratedVisualQuality(original);
    expect(improved.question).toBe(question);
    expect(improved.objects.map(o=>o.id)).toEqual([...ids]);
    expect(improved.objects.map(o=>
      o.paths.filter(p=>p.id.startsWith("node-")).length))
      .toEqual([3,4,2]);
    expect(improved.objects.flatMap(o=>o.paths)
      .filter(p=>p.id.startsWith("link-"))).toHaveLength(20);
    expect(improved.actions.map(a=>[a.fromId,a.toId])).toEqual([
      [ids[0],ids[1]],[ids[1],ids[2]],
    ]);
    const report=scoreDotAnimationVisualQuality(improved);
    expect(report.score).toBeGreaterThanOrEqual(70);
    expect(report.accepted).toBe(true);
    expect(report.connectionStrokes).toBe(20);
    const compiled=compileDotAnimatedAnswer(improved);
    expect(compiled.dotCount).toBeGreaterThan(120);
    expect(compiled.dotCount).toBeLessThanOrEqual(3600);
  });

  it("turns ONE mocked Gemini JSON response into locally validated neural geometry",async()=>{
    const upstream=vi.fn(async()=>Response.json({
      candidates:[{
        finishReason:"STOP",
        content:{parts:[{text:JSON.stringify(fixture())}]},
      }],
    }));
    const result=await generateDotAliveGeminiAnimation(question,{
      apiKey:"mock-only",model:"mock-model",
      fetchImpl:upstream as unknown as typeof fetch,
    });
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(result.objects.flatMap(o=>o.paths)
      .filter(p=>p.id.startsWith("link-"))).toHaveLength(20);
    expect(scoreDotAnimationVisualQuality(result).accepted).toBe(true);
  });

  it("rejects a missing hidden layer or absent causal signal link",()=>{
    const original=fixture();
    const missing={
      ...original,
      objects:original.objects.map((obj,i)=>i===1?
        {...obj,id:"middle-circles",label:"Circles"}:obj),
      actions:original.actions.map(a=>({
        ...a,
        fromId:a.fromId===ids[1]?"middle-circles":a.fromId,
        toId:a.toId===ids[1]?"middle-circles":a.toId,
      })),
    };
    expect(()=>assertGeneratedVisualQuality(
      validateDotAnimatedAnswerPlan(missing)))
      .toThrow("input, hidden and output");
    const disconnected={
      ...original,
      actions:original.actions.map(a=>a.id==="hidden-outputs"
        ?{...a,fromId:ids[0]}:a),
    };
    expect(()=>assertGeneratedVisualQuality(
      validateDotAnimatedAnswerPlan(disconnected)))
      .toThrow("connected forward signal flow");
  });

  it("scores obviously crowded scenes lower without changing unknown topics",()=>{
    expect(improveDotNeuralNetwork(DOT_ANIMATION_FORMAT_EXAMPLE))
      .toBe(DOT_ANIMATION_FORMAT_EXAMPLE);
    const valid=scoreDotAnimationVisualQuality(DOT_ANIMATION_FORMAT_EXAMPLE);
    expect(valid.accepted).toBe(true);
    expect(valid.score).toBeLessThanOrEqual(100);
    const crowded=validateDotAnimatedAnswerPlan({
      ...DOT_ANIMATION_FORMAT_EXAMPLE,
      objects:DOT_ANIMATION_FORMAT_EXAMPLE.objects.map(obj=>({
        ...obj,anchor:{x:240,y:180},
      })),
    });
    const result=scoreDotAnimationVisualQuality(crowded);
    expect(result.accepted).toBe(false);
    expect(result.issues).toContain("crowded-objects");
    expect(result.issues).toContain("compressed-layout");
    expect(()=>assertGeneratedVisualQuality(crowded))
      .toThrow("deterministic visual quality checks");
  });
});
