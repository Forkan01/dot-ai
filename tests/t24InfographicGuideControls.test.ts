import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicGuideControls from "@/components/InfographicGuideControls";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";

function guide(): InfographicGuideV1 {
  return {
    format: "dot-infographic-guide", version: 1,
    steps: [
      {
        id: "intro", title: "Introduce the idea",
        narration: "Start with the main DOT concept.", durationMs: 1200,
        visibleNodeIds: ["lesson-heading"], visibleLinkIds: [],
        focusNodeIds: ["lesson-heading"],
      },
      {
        id: "motion", title: "Watch the explanation",
        narration: "Follow the moving reference.", durationMs: 1800,
        visibleNodeIds: ["lesson-heading", "motion-note"],
        visibleLinkIds: [], focusNodeIds: ["motion-note"],
      },
      {
        id: "recap", title: "Review what you learned",
        narration: "The DOT object identity stayed unchanged.", durationMs: 1000,
        visibleNodeIds: ["lesson-heading", "motion-note"],
        visibleLinkIds: [], focusNodeIds: [],
      },
    ],
  };
}

function markup(options: {
  stepIndex?: number;
  disabled?: boolean;
  guide?: InfographicGuideV1;
} = {}) {
  const onNavigate = vi.fn(), onExit = vi.fn();
  const html = renderToStaticMarkup(createElement(InfographicGuideControls, {
    guide: options.guide ?? guide(),
    stepIndex: options.stepIndex ?? 0,
    onNavigate, onExit, disabled: options.disabled,
  }));
  return { html, onNavigate, onExit };
}

function button(html: string, label: string): string | undefined {
  return html.match(new RegExp('<button[^>]*aria-label="' + label + '"[^>]*>'))?.[0];
}
function disabled(element: string | undefined): boolean {
  return Boolean(element && /\sdisabled(?:=|(?=\s|>))/.test(element));
}

describe("T24-R2 RED — accessible explicit guided lesson controls", () => {
  it("renders a dedicated labeled guide region", () => {
    expect(markup().html).toContain('aria-label="Guided infographic explanation"');
  });

  it("displays current step title as readable text", () => {
    const html = markup({ stepIndex: 1 }).html;
    expect(html).toContain("Watch the explanation");
    expect(html).not.toContain("Introduce the idea");
  });

  it("displays current narration without substituting the other step", () => {
    const html = markup({ stepIndex: 2 }).html;
    expect(html).toContain("The DOT object identity stayed unchanged.");
    expect(html).not.toContain("Follow the moving reference.");
  });

  it("shows accessible numeric progress in step order", () => {
    expect(markup({ stepIndex: 0 }).html).toContain("Step 1 of 3");
    expect(markup({ stepIndex: 1 }).html).toContain("Step 2 of 3");
    expect(markup({ stepIndex: 2 }).html).toContain("Step 3 of 3");
  });

  it("renders all five explicit navigation and exit actions", () => {
    const html = markup({ stepIndex: 1 }).html;
    for (const label of [
      "First guided step", "Previous guided step", "Next guided step",
      "Last guided step", "Exit guided explanation",
    ]) {
      expect(button(html, label)).toBeDefined();
    }
  });

  it("uses actual button elements with type=button instead of submit", () => {
    const html = markup({ stepIndex: 1 }).html;
    const labels = [
      "First guided step", "Previous guided step", "Next guided step",
      "Last guided step", "Exit guided explanation",
    ];
    for (const label of labels) {
      expect(button(html, label)).toContain('type="button"');
    }
    expect(html).not.toContain('type="submit"');
  });

  it("disables First and Previous on the initial step", () => {
    const html = markup().html;
    expect(disabled(button(html, "First guided step"))).toBe(true);
    expect(disabled(button(html, "Previous guided step"))).toBe(true);
    expect(disabled(button(html, "Next guided step"))).toBe(false);
    expect(disabled(button(html, "Last guided step"))).toBe(false);
  });

  it("disables Next and Last on the final step", () => {
    const html = markup({ stepIndex: 2 }).html;
    expect(disabled(button(html, "Next guided step"))).toBe(true);
    expect(disabled(button(html, "Last guided step"))).toBe(true);
    expect(disabled(button(html, "Previous guided step"))).toBe(false);
    expect(disabled(button(html, "First guided step"))).toBe(false);
  });

  it("enables all navigation actions for an internal step", () => {
    const html = markup({ stepIndex: 1 }).html;
    for (const label of [
      "First guided step", "Previous guided step",
      "Next guided step", "Last guided step",
    ]) {
      expect(disabled(button(html, label))).toBe(false);
    }
  });

  it("supports temporarily disabling navigation without trapping Exit", () => {
    const html = markup({ stepIndex: 1, disabled: true }).html;
    for (const label of [
      "First guided step", "Previous guided step",
      "Next guided step", "Last guided step",
    ]) {
      expect(disabled(button(html, label))).toBe(true);
    }
    expect(disabled(button(html, "Exit guided explanation"))).toBe(false);
  });

  it("never invokes navigation or exit callbacks during render", () => {
    const result = markup({ stepIndex: 1 });
    expect(result.onNavigate).not.toHaveBeenCalled();
    expect(result.onExit).not.toHaveBeenCalled();
  });

  it("renders untrusted guide text as escaped content, never markup", () => {
    const data = guide();
    const changed = {
      ...data, steps: data.steps.map((step, i) => i === 1
        ? { ...step, title: "<img src=x onerror=alert(1)>", narration: "<script>alert(1)</script>" }
        : step),
    };
    const html = markup({ stepIndex: 1, guide: changed }).html;
    expect(html).toContain("&lt;img");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script>");
  });

  it("does not create a new particle or relationship canvas", () => {
    expect(markup().html).not.toContain("<canvas");
  });

  it("does not render model endpoints, executable payloads or hidden approval", () => {
    const html = markup({ stepIndex: 1 }).html;
    expect(html).not.toContain("api.openai.com");
    expect(html).not.toContain("OPENAI_API_KEY");
    expect(html).not.toContain("dangerouslySetInnerHTML");
    expect(html).not.toContain('aria-label="Approve infographic AI plan"');
  });

  it("renders deterministically and does not request network access", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      const first = markup({ stepIndex: 1 }).html;
      const second = markup({ stepIndex: 1 }).html;
      expect(first).toBe(second);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
