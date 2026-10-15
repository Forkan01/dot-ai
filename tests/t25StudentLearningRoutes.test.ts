import { describe, expect, it, vi } from "vitest";
import {
  resolveStudentLearningPrompt,
  type StudentLearningIntent,
} from "@/lib/studentLearningRoutes";

describe("T25-A1 RED — deterministic, safe local-learning prompt routing", () => {
  it("routes an explicit Sun topic to the real Explore demonstration", () => {
    expect(resolveStudentLearningPrompt("Explain the Sun", "explore"))
      .toBe("/explore?topic=sun-earth-motion");
  });

  it("routes an Earth question to the Infographic learning demonstration", () => {
    expect(resolveStudentLearningPrompt("How does EARTH move?", "infographic"))
      .toBe("/infographic?topic=sun-earth-motion");
  });

  it("recognizes the authored solar system lesson regardless of case", () => {
    expect(resolveStudentLearningPrompt("  SOLAR system   ", "explore"))
      .toBe("/explore?topic=sun-earth-motion");
  });

  it("recognizes an orbital illustration request, not a claimed simulation", () => {
    expect(resolveStudentLearningPrompt("Show me an orbit", "explore"))
      .toBe("/explore?topic=sun-earth-motion");
    expect(resolveStudentLearningPrompt("Why do planets move?", "infographic"))
      .toBe("/infographic?topic=sun-earth-motion");
  });

  it("accepts a simple movement explanation using the curated local example", () => {
    expect(resolveStudentLearningPrompt("Visualize motion", "explore"))
      .toBe("/explore?topic=sun-earth-motion");
  });

  it("rejects unsupported prompts instead of pretending an AI model responded", () => {
    expect(resolveStudentLearningPrompt("Explain photosynthesis", "explore"))
      .toBeNull();
    expect(resolveStudentLearningPrompt("What is quantum tunneling?", "infographic"))
      .toBeNull();
  });

  it("rejects blank, whitespace-only, and overly long prompts", () => {
    expect(resolveStudentLearningPrompt("", "explore")).toBeNull();
    expect(resolveStudentLearningPrompt("   ", "infographic")).toBeNull();
    expect(resolveStudentLearningPrompt("earth".repeat(110), "explore")).toBeNull();
  });

  it("does not use substring fragments like birthday or sunny as topic matches", () => {
    expect(resolveStudentLearningPrompt("birthday party", "explore")).toBeNull();
    expect(resolveStudentLearningPrompt("sunny weather forecast", "infographic"))
      .toBeNull();
  });

  it("rejects unknown routing modes with RangeError", () => {
    expect(() => resolveStudentLearningPrompt("Sun", "editor" as StudentLearningIntent))
      .toThrow(RangeError);
  });

  it("does not interpolate raw user text into the route URL", () => {
    const a = resolveStudentLearningPrompt(
      "sun & <script>alert(1)</script> ?token=secret", "explore"
    );
    expect(a).toBe("/explore?topic=sun-earth-motion");
    expect(a).not.toContain("secret");
    expect(a).not.toContain("script");
  });

  it("returns an identical curated route for repeated inputs", () => {
    const first = resolveStudentLearningPrompt("Earth", "infographic");
    const second = resolveStudentLearningPrompt("Earth", "infographic");
    expect(first).toBe(second);
    expect(first).toBe("/infographic?topic=sun-earth-motion");
  });

  it("never uses a paid API or mutates input", () => {
    const input = "Show Earth motion";
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      resolveStudentLearningPrompt(input, "explore");
      resolveStudentLearningPrompt(input, "infographic");
      expect(input).toBe("Show Earth motion");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
