import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const URL = "http://127.0.0.1:3000/api/ai/explore";
const ORIGIN = "http://127.0.0.1:3000";
const INPUT = {
  mode: "explain-object",
  prompt: "Explain the switch.",
  lessonId: "circuit-components",
  objectId: "switch",
};
const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");
const route = () => import("@/app/api/ai/explore/route");

function request(
  body: unknown = INPUT,
  options: { url?: string; origin?: string | null; contentType?: string | null } = {}
) {
  const headers = new Headers();
  if (options.origin !== null) headers.set("Origin", options.origin ?? ORIGIN);
  if (options.contentType !== null) {
    headers.set("Content-Type", options.contentType ?? "application/json");
  }
  return new Request(options.url ?? URL, {
    method: "POST", headers, body: JSON.stringify(body),
  });
}
afterEach(() => vi.unstubAllEnvs());

describe("E4-B2 RED — actual Next.js route is closed by default", () => {
  it("exports one Node.js dynamic route with explicit POST", async () => {
    const routeModule = await route();
    expect(routeModule.runtime).toBe("nodejs");
    expect(routeModule.dynamic).toBe("force-dynamic");
    expect(typeof routeModule.POST).toBe("function");
  });
  it("has no client page or GET/PUT/DELETE convenience endpoints", async () => {
    const routeModule = await route();
    expect(Object.keys(routeModule).sort()).toEqual(["POST", "dynamic", "runtime"]);
  });
  it("rejects when local mock flag is absent, with no live transport", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "");
    vi.stubEnv("NODE_ENV", "development");
    const response = await (await route()).POST(request());
    expect(response.status).toBe(403);
  });
  it("rejects when local flag explicitly set to false", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "false");
    vi.stubEnv("NODE_ENV", "development");
    expect((await (await route()).POST(request())).status).toBe(403);
  });
  it("rejects in production even with the local mock flag set to true", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "production");
    expect((await (await route()).POST(request())).status).toBe(403);
  });
  it("rejects in test environment even if the flag is true", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "test");
    expect((await (await route()).POST(request())).status).toBe(403);
  });
  it("never sends a real request during import or a default-disabled POST", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "");
    vi.stubEnv("NODE_ENV", "development");
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const m = await route();
      const response = await m.POST(request());
      expect(response.status).toBe(403);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
  });
  it("locally enabled but unconfigured mock transport returns 503, never global fetch", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "development");
    const network = vi.spyOn(globalThis, "fetch");
    try {
      const response = await (await route()).POST(request());
      expect(response.status).toBe(503);
      expect(network).not.toHaveBeenCalled();
    } finally {
      network.mockRestore();
    }
  });
  it("locally enabled but remote HTTP origin remains forbidden", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "development");
    expect((await (await route()).POST(request(INPUT, {
      url: "http://dot.example.com:3000/api/ai/explore",
      origin: "http://dot.example.com:3000",
    }))).status).toBe(403);
  });
  it("locally enabled but forged cross-site origin remains forbidden", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "development");
    expect((await (await route()).POST(request(INPUT, {
      origin: "https://attacker.example",
    }))).status).toBe(403);
  });
  it("locally enabled but invalid JSON is rejected before missing transport", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "development");
    const bad = new Request(URL, {
      method: "POST",
      headers: { Origin: ORIGIN, "Content-Type": "application/json" },
      body: "not-json",
    });
    expect((await (await route()).POST(bad)).status).toBe(400);
  });
  it("never returns E4-A scene commands through an unconfigured local route", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "true");
    vi.stubEnv("NODE_ENV", "development");
    const response = await (await route()).POST(request());
    const text = await response.text();
    expect(text).not.toContain('"commands"');
    expect(text).not.toContain('"script"');
    expect(text).not.toContain('"approved":true');
  });
  it("sets no-cache, Vary Origin and nosniff on route denials", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "");
    vi.stubEnv("NODE_ENV", "development");
    const response = await (await route()).POST(request());
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("vary")).toBe("Origin");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
  it("does not require an OpenAI key for a disabled mock-only request", async () => {
    vi.stubEnv("DOT_EXPLORE_AI_LOCAL_ENABLED", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("NODE_ENV", "development");
    expect((await (await route()).POST(request())).status).toBe(403);
  });
});

describe("E4-B2 RED — source firewall for new route and frozen DOT modes", () => {
  it("uses the new Explore-only flag and strict development gating", () => {
    const s = source("app/api/ai/explore/route.ts");
    expect(s).toContain('process.env.DOT_EXPLORE_AI_LOCAL_ENABLED === "true"');
    expect(s).toContain('process.env.NODE_ENV === "development"');
  });
  it("does not reuse generic T21 enabled flag or access real API credentials", () => {
    const s = source("app/api/ai/explore/route.ts");
    for (const forbidden of [
      "DOT_AI_LOCAL_API_ENABLED", "OPENAI_API_KEY",
      "openAiPlanGateway", "generateOpenAiPlan",
      "gpt-4o", "api.openai.com",
    ]) expect(s).not.toContain(forbidden);
  });
  it("delegates only to dedicated E4-B2 HTTP handler", () => {
    const s = source("app/api/ai/explore/route.ts");
    expect(s).toContain("handleExploreAiMockHttpRequest(");
    expect(s).not.toContain("handleAiPlanHttpRequest(");
  });
  it("does not introduce a provider SDK, global fetch or credentials in new HTTP module", () => {
    const s = source("lib/exploreAiMockHttp.ts");
    for (const forbidden of [
      "fetch(", "process.env", "OPENAI_API_KEY",
      "api.openai.com", "Authorization", '"use client"', "window.", "localStorage",
    ]) expect(s).not.toContain(forbidden);
  });
  it("does not modify accepted E4-A strict planning and preview gate", () => {
    const s = source("lib/exploreAiPlanningContract.ts");
    expect(s).toContain("previewExploreAiPlanningResponse(");
    expect(s).not.toContain("exploreAiMockHttp");
  });
  it("keeps accepted E4-B1 transport mock-only, not HTTP-aware", () => {
    const s = source("lib/exploreAiProviderGateway.ts");
    expect(s).toContain("previewExploreAiMockProvider(");
    expect(s).not.toContain("exploreAiMockHttp");
  });
  it("does not touch existing T21 real-provider local route", () => {
    const s = source("app/api/ai/plan/route.ts");
    expect(s).toContain('process.env.DOT_AI_LOCAL_API_ENABLED === "true"');
    expect(s).not.toContain("exploreAiMockHttp");
  });
  it("does not add a new HTTP import or API action into StudentExplore or canvas", () => {
    for (const path of ["components/StudentExplore.tsx", "components/SolarSystemCanvas.tsx"]) {
      const s = source(path);
      expect(s).not.toContain("/api/ai/explore");
      expect(s).not.toContain("exploreAiMockHttp");
    }
  });
  it("does not alter frozen Infographic and Studio routes", () => {
    for (const path of ["app/infographic/page.tsx", "app/studio/page.tsx"]) {
      const s = source(path);
      expect(s).not.toContain("/api/ai/explore");
      expect(s).not.toContain("exploreAiMockHttp");
    }
  });
});
