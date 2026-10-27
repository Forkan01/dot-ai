import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import StudentHome from "../components/StudentHome";

const html = () => renderToStaticMarkup(createElement(StudentHome));
const read = (path:string) => readFileSync(resolve(process.cwd(),path),"utf8");

describe("V1 Portfolio Experience Polish — curated demo discoverability and truthfulness", () => {
  it("places adaptive DOT objects first in suggested portfolio lessons", () => {
    const markup=html();
    const featured=markup.indexOf('href="/explore?experience=adaptive"');
    const solar=markup.indexOf('href="/explore?topic=sun-earth-motion"');
    expect(featured).toBeGreaterThan(-1);
    expect(solar).toBeGreaterThan(featured);
    expect(markup).toContain("Explore DOT objects");
    expect(markup).toContain("Featured");
  });

  it("links featured CTAs only to the existing safe curated adaptive route", () => {
    const markup=html();
    expect((markup.match(/href="\/explore\?experience=adaptive"/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(markup).toContain('aria-label="Explore curated adaptive DOT illustrations"');
    expect(markup).not.toContain('href="/api/ai/');
  });

  it("preserves the classic Sun/Earth and Circuit lessons and infographic entry", () => {
    const markup=html();
    expect(markup).toContain('href="/explore?topic=sun-earth-motion"');
    expect(markup).toContain('href="/explore?topic=circuit-components"');
    expect(markup).toContain('href="/infographic?topic=sun-earth-motion"');
    expect(markup).toContain("Sun &amp; Earth");
    expect(markup).toContain("Circuit components");
  });

  it("does not promise AI generation or confuse curated objects with typed prompt support", () => {
    const markup=html();
    expect(markup).toContain("Typed prompts cannot generate arbitrary new objects");
    expect(markup).toContain("curated DOT illustrations");
    expect(markup).toContain("Rocket");
    expect(markup).toContain("Neural Network");
    expect(markup).toContain('name="learning-view"');
  });

  it("maintains keyboard-native home form, feedback and clear navigation", () => {
    const markup=html();
    expect(markup).toContain('aria-label="Learn a concept with DOT"');
    expect(markup).toContain('type="submit"');
    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('aria-label="DOT learning navigation"');
  });

  it("stays readable on narrow widths and offers visible focus on featured link", () => {
    const src=read("components/StudentHome.tsx");
    expect(src).toContain("sm:flex-row");
    expect(src).toContain("focus-visible:outline-2");
    expect(src).toContain("sm:col-span-2");
    expect(src).toContain('href={adaptiveExploreHref}');
  });

  it("does not fetch providers, touch credentials, or write storage during homepage render", () => {
    const fetchSpy=vi.spyOn(globalThis,"fetch");
    try {
      html();
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
    const src=read("components/StudentHome.tsx");
    for (const banned of ["fetch(","process.env","localStorage","dangerouslySetInnerHTML","LiveOnce"]) {
      expect(src).not.toContain(banned);
    }
  });

  it("replaces boilerplate README with correct local routes and commands", () => {
    const doc=read("README.md");
    for (const term of [
      "# DOT AI","npm ci","npm run dev -- --hostname 127.0.0.1",
      "/explore?experience=adaptive","/explore","/infographic","/studio",
      "AH semantic","AJ bounded", "Vitest",
    ]) expect(doc).toContain(term);
    expect(doc).not.toContain("This is a [Next.js]");
    expect(doc).not.toContain("You can start editing the page");
  });

  it("documents future work and website privacy separately from repository privacy", () => {
    const doc=read("README.md");
    expect(doc).toContain("Repository privacy does not make a deployed website private");
    expect(doc).toContain("does **not** yet generate accurate illustrations for arbitrary questions");
    expect(doc).toContain("V2 — Hybrid DOT Object Engine");
    expect(doc).toContain("V3 — 3D");
    expect(doc).toContain("not");
    expect(doc).not.toContain("Paste your API key");
  });

  it("keeps production API endpoints developer-only and untouched", () => {
    const mock=read("app/api/ai/explore/route.ts");
    const plan=read("app/api/ai/plan/route.ts");
    const infographic=read("app/api/ai/infographic/route.ts");
    expect(mock).toContain('NODE_ENV === "development"');
    expect(plan).toContain('NODE_ENV === "development"');
    expect(infographic).toContain('NODE_ENV === "development"');
    expect(mock).toContain("status: 403");
  });
});
