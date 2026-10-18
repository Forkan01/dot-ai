import { describe, expect, it, vi } from "vitest";
import { resolveExploreTopicQuery } from "@/lib/exploreTopicRouting";
import { resolveStudentLearningPrompt } from "@/lib/studentLearningRoutes";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";

const defaultTopic = { topicId:"sun-earth-motion", warning:null } as const;
const circuitTopic = { topicId:"circuit-components", warning:null } as const;

describe("E1-B RED — safe local Explore topic and prompt routing",()=>{
  it("defaults an empty URL query to the original Sun/Earth scene",()=>{
    expect(resolveExploreTopicQuery("")).toEqual(defaultTopic);
  });
  it("keeps the original explicit Sun/Earth URL and no warning",()=>{
    expect(resolveExploreTopicQuery("?topic=sun-earth-motion")).toEqual(defaultTopic);
  });
  it("resolves the exact authored circuit-components topic",()=>{
    expect(resolveExploreTopicQuery("?topic=circuit-components")).toEqual(circuitTopic);
  });
  it("accepts an exact circuit topic alongside benign extra query parameters",()=>{
    expect(resolveExploreTopicQuery("?topic=circuit-components&ref=lesson"))
      .toEqual(circuitTopic);
  });
  it("treats a missing topic parameter as the original lesson",()=>{
    expect(resolveExploreTopicQuery("?hello=world")).toEqual(defaultTopic);
  });
  it("warns about a nonexistent topic instead of pretending it was loaded",()=>{
    const result=resolveExploreTopicQuery("?topic=photosynthesis");
    expect(result.topicId).toBe("sun-earth-motion");
    expect(result.warning?.length).toBeGreaterThan(0);
  });
  it("rejects an unsafe traversal-like topic identity with a visible warning",()=>{
    const result=resolveExploreTopicQuery("?topic=../circuit-components");
    expect(result.topicId).toBe("sun-earth-motion");
    expect(result.warning?.length).toBeGreaterThan(0);
  });
  it("never treats differently cased topic names as curated aliases",()=>{
    expect(resolveExploreTopicQuery("?topic=Circuit-Components").warning)
      .not.toBeNull();
  });
  it("does not silently honor first or last among duplicate topic params",()=>{
    for(const query of [
      "?topic=circuit-components&topic=sun-earth-motion",
      "?topic=circuit-components&topic=circuit-components",
    ]){
      const result=resolveExploreTopicQuery(query);
      expect(result.topicId).toBe("sun-earth-motion");
      expect(result.warning?.length).toBeGreaterThan(0);
    }
  });
  it("does not accept control or markup as an arbitrary authored lesson",()=>{
    for(const query of [
      "?topic=%3Cscript%3Ealert(1)%3C%2Fscript%3E",
      "?topic=%00circuit-components",
    ]){
      const result=resolveExploreTopicQuery(query);
      expect(result.topicId).toBe("sun-earth-motion");
      expect(result.warning?.length).toBeGreaterThan(0);
    }
  });
  it("warns and falls back for an oversized URL query",()=>{
    const r=resolveExploreTopicQuery("?topic=circuit-components&x="+"a".repeat(400));
    expect(r.topicId).toBe("sun-earth-motion");
    expect(r.warning?.length).toBeGreaterThan(0);
  });
  it("fails safely for unknown non-string values",()=>{
    for(const value of [null,42,{},[],undefined]){
      const r=resolveExploreTopicQuery(value as never);
      expect(r.topicId).toBe("sun-earth-motion");
      expect(r.warning?.length).toBeGreaterThan(0);
    }
  });
  it("returns independent deterministic results without mutating the input",()=>{
    const input="?topic=circuit-components";
    const a=resolveExploreTopicQuery(input);
    const b=resolveExploreTopicQuery(input);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(input).toBe("?topic=circuit-components");
  });
  it("can load the genuinely different circuit objects through existing E1-A fixtures",()=>{
    const selected=resolveExploreTopicQuery("?topic=circuit-components");
    const lesson=getExploreLessonFixture(selected.topicId);
    expect(lesson?.scene.objects.map(x=>x.id))
      .toEqual(["battery","switch","bulb"]);
  });
  it("routes the explicit circuit topic to Explore, not an arbitrary URL",()=>{
    expect(resolveStudentLearningPrompt("Explain a simple circuit","explore"))
      .toBe("/explore?topic=circuit-components");
  });
  it("routes battery and switch requests to the authored circuit Explore scene",()=>{
    for(const q of ["What is a battery?", "Show me a switch"]){
      expect(resolveStudentLearningPrompt(q,"explore"))
        .toBe("/explore?topic=circuit-components");
    }
  });
  it("routes a light bulb request to the offline circuit Explore scene",()=>{
    expect(resolveStudentLearningPrompt("What does a light bulb do?", "explore"))
      .toBe("/explore?topic=circuit-components");
  });
  it("preserves the existing solar/motion Explore mappings",()=>{
    for(const q of ["How does EARTH move?", "Solar system", "Visualize motion"]){
      expect(resolveStudentLearningPrompt(q,"explore"))
        .toBe("/explore?topic=sun-earth-motion");
    }
  });
  it("preserves the real Sun/Earth Infographic and rejects circuit-only Infographic",()=>{
    expect(resolveStudentLearningPrompt("Show Earth", "infographic"))
      .toBe("/infographic?topic=sun-earth-motion");
    expect(resolveStudentLearningPrompt("Explain a battery", "infographic"))
      .toBeNull();
  });
  it("does not match fragments like circuitous or bulbsous",()=>{
    for(const q of ["circuitous reasoning","bulbsous"]){
      expect(resolveStudentLearningPrompt(q,"explore")).toBeNull();
    }
  });
  it("resolves mixed Sun and battery requests conservatively to the existing Sun scene",()=>{
    expect(resolveStudentLearningPrompt("Compare the Sun and a battery","explore"))
      .toBe("/explore?topic=sun-earth-motion");
  });
  it("rejects unsupported prompts and never claims generated lesson coverage",()=>{
    for(const q of ["Explain DNA","Explain photosynthesis",""]){
      expect(resolveStudentLearningPrompt(q,"explore")).toBeNull();
    }
  });
  it("never interpolates raw user text into the known circuit route",()=>{
    const r=resolveStudentLearningPrompt(
      "explain a circuit & <script>alert(1)</script>?key=secret", "explore");
    expect(r).toBe("/explore?topic=circuit-components");
    expect(r).not.toContain("secret");
  });
  it("never fetches model output or writes browser storage to resolve topics",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      resolveExploreTopicQuery("?topic=circuit-components");
      resolveStudentLearningPrompt("battery","explore");
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
