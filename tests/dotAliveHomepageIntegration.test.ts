import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "../app/page";
import AlivePreviewPage from "../app/alive-preview/page";
import DotAlivePreview from "../components/DotAlivePreview";
import { dotAliveHomeMode } from "../lib/dotAliveHomeRelease";
import {
  denyDotPreviewInProduction, DOT_INTERNAL_PREVIEW_ROUTES,
  BYOK_PRIVATE_HOST_AUTH_LIVE,
} from "../lib/v1PrivateHostRoutePolicy";
import { BYOK_HTTP_ROUTES_INSTALLED } from "../lib/byokHttpContract";

const source = (file: string) =>
  readFileSync(resolve(process.cwd(), file), "utf8");
const render = (element: ReturnType<typeof createElement>) =>
  renderToStaticMarkup(element);

afterEach(() => vi.unstubAllEnvs());

describe("DOT Alive C6 — reversible homepage integration", () => {
  it("defaults to Alive only in local development, not in test or production", () => {
    expect(dotAliveHomeMode("development", undefined)).toBe("alive");
    expect(dotAliveHomeMode("test", undefined)).toBe("student");
    expect(dotAliveHomeMode("production", undefined)).toBe("student");
    expect(dotAliveHomeMode("", undefined)).toBe("student");
  });

  it("supports exact server-side opt-in and an explicit rollback override", () => {
    for (const env of ["development", "production", "test", ""]) {
      expect(dotAliveHomeMode(env, "true")).toBe("alive");
      expect(dotAliveHomeMode(env, "false")).toBe("student");
      for (const invalid of ["1", "yes", "TRUE", "enabled", ""]) {
        expect(dotAliveHomeMode(env, invalid)).toBe(
          env === "development" ? "alive" : "student",
        );
      }
    }
  });

  it("renders the shared DOT aquarium as the actual root page when opted in", () => {
    vi.stubEnv("DOT_ALIVE_HOME_ENABLED", "true");
    const html = render(createElement(Home));
    expect(html).toContain('data-dot-alive-mode="home"');
    expect(html).toContain('aria-label="DOT AI living aquarium homepage"');
    expect(html).toContain('aria-label="Learn a concept with DOT"');
    expect(html).toContain("LEARN VISUALLY");
    expect(html).toContain('aria-label="Options"');
    expect(html).toContain('aria-label="Visualize selected learning topic"');
    expect((html.match(/<canvas\b/g) ?? [])).toHaveLength(1);
    expect((html.match(/<h1\b/g) ?? [])).toHaveLength(1);
    expect(html).not.toContain("What would you like to understand?");
  });

  it("rolls root back to the original student home without deleting it", () => {
    vi.stubEnv("DOT_ALIVE_HOME_ENABLED", "false");
    const html = render(createElement(Home));
    expect(html).toContain("What would you like to understand?");
    expect(html).toContain('aria-label="DOT learning navigation"');
    expect(html).toContain('aria-label="Learn a concept with DOT"');
    expect(html).not.toContain('data-dot-alive-mode="home"');
    expect(html).not.toContain('aria-label="DOT AI living aquarium homepage"');
  });

  it("keeps the isolated preview unchanged when the homepage is activated", () => {
    vi.stubEnv("DOT_ALIVE_HOME_ENABLED", "true");
    const preview = render(createElement(AlivePreviewPage));
    const direct = render(createElement(DotAlivePreview));
    expect(preview).toBe(direct);
    expect(preview).toContain('data-dot-alive-mode="preview"');
    expect(preview).toContain('aria-label="DOT Alive aquarium homepage preview"');
    expect((preview.match(/<canvas\b/g) ?? [])).toHaveLength(1);
  });

  it("keeps curated Explore samples but prioritizes a single animated answer", () => {
    const src = source("components/DotAlivePreview.tsx");
    for (const route of [
      "/explore?topic=sun-earth-motion",
      "/explore?topic=circuit-components",
      "/explore?experience=adaptive",
    ]) expect(src).toContain(route);
    expect(src).toContain("resolveOfflineDotAnimatedAnswer(topic)");
    expect(src).toContain("setAnimatedAnswer(animation)");
    expect(src).toContain("resolveStudentLearningPrompt(prompt, intent)");
    expect(src).toContain("setLesson(dotAliveLessonFromRoute(route))");
    expect(src).not.toContain("window.location.assign(route)");
    const html = render(createElement(DotAlivePreview, { mode:"home" }));
    expect(html).toContain("Offline photosynthesis demo");
    expect(html).not.toContain('name="learning-view"');
    expect(html).not.toContain('value="infographic"');
    expect(html).toContain('role="status"');
  });

  it("removes redundant workspace links from Options in both shared homepage modes", () => {
    const src = source("components/DotAlivePreview.tsx");
    expect(src).not.toContain("Explore workspace");
    expect(src).not.toContain("Infographic workspace");
    expect(src).not.toContain(">Workspaces</p>");
    expect(src).not.toContain('<Link href="/explore"');
    expect(src).not.toContain('<Link href="/infographic"');
    expect(src).toContain(">Samples</p>");
    expect(src).toContain("samples.map((item)");
    expect(src).not.toContain("Engine Lab");
    expect(src).not.toContain('href="/studio"');
    expect(src).toContain("<DotLocalAccountMenu />");
    expect(src).toContain("localAuthEnabled &&");
    expect(src).toContain('aria-label="DOT Alive options"');
    const home = render(createElement(DotAlivePreview, { mode: "home" }));
    const preview = render(createElement(DotAlivePreview));
    expect(home).toContain('data-dot-alive-mode="home"');
    expect(preview).toContain('data-dot-alive-mode="preview"');
    expect(home).toContain('aria-label="Options"');
    expect(preview).toContain('aria-label="Options"');
  });

  it("preserves both learning destinations and the unlinked Studio implementation", () => {
    const explore = source("app/explore/page.tsx");
    const infographic = source("app/infographic/page.tsx");
    const studio = source("app/studio/page.tsx");
    const ui = source("components/DotAlivePreview.tsx");
    expect(studio).toContain("DotWorkspace");
    expect(studio).toContain("StudioPage");
    expect(explore).toContain("AkExplorePageSelector");
    expect(explore).toContain("AkClassicExplore");
    expect(infographic).toContain("AlInfographicPageSelector");
    expect(infographic).toContain("StudentInfographic");
    expect(ui).not.toContain('name="learning-view"');
    expect(ui).not.toContain('value="infographic"');
    expect(ui).toContain("resolveOfflineDotAnimatedAnswer(topic)");
    expect(ui).toContain("resolveStudentLearningPrompt(prompt, intent)");
  });

  it("preserves production preview isolation and disabled BYOK host setup", () => {
    expect(DOT_INTERNAL_PREVIEW_ROUTES).toContain("/alive-preview");
    expect(denyDotPreviewInProduction("/alive-preview", "production")).toBe(true);
    expect(denyDotPreviewInProduction("/alive-preview/sub", "production"))
      .toBe(true);
    expect(denyDotPreviewInProduction("/", "production")).toBe(false);
    expect(BYOK_PRIVATE_HOST_AUTH_LIVE).toBe(false);
    expect(BYOK_HTTP_ROUTES_INSTALLED).toBe(false);
  });

  it("does not trigger model requests, network fetch or navigation on SSR", () => {
    vi.stubEnv("DOT_ALIVE_HOME_ENABLED", "true");
    const spy = vi.spyOn(globalThis, "fetch");
    try {
      render(createElement(Home));
      render(createElement(AlivePreviewPage));
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
    const src = source("app/page.tsx");
    const aquarium = source("components/DotAlivePreview.tsx");
    expect(src).not.toContain("/api/ai/");
    expect(src).not.toContain("GEMINI_API_KEY");
    expect(aquarium).not.toContain("fetch(");
    expect(aquarium).not.toContain("localStorage");
    expect(aquarium).toContain("Arbitrary AI generation isn't enabled yet.");
  });

  it("uses one existing aquarium, not a copied or additional animation loop", () => {
    const root = source("app/page.tsx");
    const preview = source("app/alive-preview/page.tsx");
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(root).toContain('<DotAlivePreview mode="home" />');
    expect(preview).toContain("<DotAlivePreview />");
    expect(canvas).toContain("applyDotAliveVisibleHandoff(dots, lastPaintedSchoolPose)");
    expect(canvas).toContain("rebaseDotAliveDots(");
    expect(canvas).toContain('prefers-reduced-motion: reduce');
    expect(canvas).toContain("renderDotAliveSignatureWhale(");
    expect(canvas).toContain("renderDotAliveJellyfish(");
    expect(canvas).not.toContain("fetch(");
    expect(root).not.toContain("requestAnimationFrame(");
  });

  it("keeps release opt-in server-side, without exposing toggles in the client", () => {
    const root = source("app/page.tsx");
    const switcher = source("lib/dotAliveHomeRelease.ts");
    const client = source("components/DotAlivePreview.tsx");
    expect(root).toContain("process.env.DOT_ALIVE_HOME_ENABLED");
    expect(root).toContain("process.env.NODE_ENV");
    expect(switcher).toContain('environment === "development"');
    expect(client).not.toContain("DOT_ALIVE_HOME_ENABLED");
    expect(client).not.toContain("process.env");
    expect(root).toContain("<StudentHome />");
  });
});
