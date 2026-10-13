import { describe, expect, it, vi } from "vitest";
import { resolveInfographicTypography } from "@/lib/infographicTypography";

const roles = ["heading", "body", "caption"] as const;
const type = (role: typeof roles[number], w = 800, h = 600) =>
  resolveInfographicTypography(role, w, h);

describe("T24-I RED — accessible role-based visual type scale", () => {
  it("makes headings clearly larger than body and captions", () => {
    const sizes = roles.map((role) => type(role).fontSizePx);
    expect(sizes[0]).toBeGreaterThan(sizes[1]);
    expect(sizes[1]).toBeGreaterThan(sizes[2]);
  });

  it("uses stronger heading weight than supporting text", () => {
    expect(type("heading").fontWeight).toBeGreaterThan(type("body").fontWeight);
    expect(type("body").fontWeight).toBeGreaterThanOrEqual(type("caption").fontWeight);
  });

  it("maintains legible minimum text sizing on small mobile viewports", () => {
    expect(type("heading", 320, 240).fontSizePx).toBeGreaterThanOrEqual(17);
    expect(type("body", 320, 240).fontSizePx).toBeGreaterThanOrEqual(13);
    expect(type("caption", 320, 240).fontSizePx).toBeGreaterThanOrEqual(11);
  });

  it("scales moderately on large screens without giant font sizes", () => {
    for (const role of roles) {
      const mobile = type(role, 320, 600).fontSizePx;
      const desktop = type(role, 1440, 900).fontSizePx;
      expect(desktop).toBeGreaterThanOrEqual(mobile);
      expect(desktop).toBeLessThanOrEqual(40);
    }
  });

  it("provides a positive line-height above font size for every text role", () => {
    for (const role of roles) {
      const style = type(role);
      expect(Number.isFinite(style.fontSizePx)).toBe(true);
      expect(style.lineHeightPx).toBeGreaterThan(style.fontSizePx);
      expect(style.fontWeight).toBeGreaterThanOrEqual(400);
    }
  });

  it("rejects invalid viewports without using browser state", () => {
    for (const width of [-1, 0, NaN, Infinity]) {
      expect(() => type("body", width, 600))
        .toThrow(/viewport|dimension|positive|finite/i);
    }
  });

  it("is deterministic and never downloads fonts or calls AI", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      for (const role of roles) {
        expect(type(role)).toEqual(type(role));
      }
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
