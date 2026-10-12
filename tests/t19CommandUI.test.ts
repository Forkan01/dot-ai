import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import DotWorkspace from "@/components/DotWorkspace";
import TextCommandPanel, {
  type TextCommandPanelProps,
} from "@/components/TextCommandPanel";
import SolarSystemCanvas, {
  type TextCommandRequest,
} from "@/components/SolarSystemCanvas";

function renderPanel(
  overrides: Partial<TextCommandPanelProps> = {}
): string {
  return renderToStaticMarkup(createElement(TextCommandPanel, {
    onRun: vi.fn(),
    status: null,
    ...overrides,
  }));
}

describe("T19 RED — Text-to-DOT command panel and canvas contract", () => {
  it("offers an accessible, explicitly submitted multiline command editor", () => {
    const html = renderPanel();
    expect(html).toContain('aria-label="Text-to-DOT commands"');
    expect(html).toContain('aria-label="DOT command script"');
    expect(html).toContain("<textarea");
    expect(html).toContain('maxLength="8192"');
    expect(html).toContain('type="submit"');
    expect(html).toContain("Run commands");
    expect(html).toContain("add circle at 0.5 0.5");
  });

  it("renders execution status as accessible live feedback", () => {
    const html = renderPanel({ status: "DOT commands failed: Line 2" });
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("DOT commands failed: Line 2");
  });

  it("keeps the original shape-morph startup screen unchanged", () => {
    const html = renderToStaticMarkup(createElement(DotWorkspace));
    expect(html).toContain("Shape Morph Demo");
    expect(html).not.toContain('aria-label="Text-to-DOT commands"');
  });

  it("keeps scene command requests versioned so identical scripts can run twice", () => {
    const request: TextCommandRequest = {
      revision: 2,
      script: "add dot at 0.5 0.5",
    };
    expect(request.revision).toBe(2);
    expect(request.script).toBe("add dot at 0.5 0.5");
    const html = renderToStaticMarkup(createElement(SolarSystemCanvas, {
      earthPosition: { x: 0.72, y: 0.53 },
      textCommandRequest: request,
      onTextCommandStatus: vi.fn(),
    }));
    expect(html).toContain('aria-label="Interactive Sun and Earth canvas"');
  });
});
