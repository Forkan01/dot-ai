import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  AA_ENDPOINT, AA_MODEL, aaTransportStatus, aaTransportPreview,
  aaBuiltInSyntheticReceipt, aaReviewSyntheticProviderReceipt,
} from "../lib/exploreGeminiAATransportPlan.mjs";
import { wBuiltInFixture } from "../lib/exploreGeminiWOfflinePreflight.mjs";

const cli = resolve(process.cwd(), "scripts/dot-gemini-aa-transport.mjs");
const native = resolve(process.cwd(),
  "scripts/dot-gemini-aa-native-transport.ps1");
const source = (p) => readFileSync(p, "utf8");
const run = (...args) => spawnSync(process.execPath, [cli, ...args], {
  encoding: "utf8", shell: false, timeout: 10000, windowsHide: true,
});
const prefix = "DOT_AA_GEMINI_TRANSPORT ";
function jsonFromCLI(mode) {
  const r = run(mode);
  expect(r.status).toBe(0);
  expect(r.stderr).toBe("");
  expect(r.stdout.startsWith(prefix)).toBe(true);
  return JSON.parse(r.stdout.slice(prefix.length).trim());
}

describe("E4-B3C-AA — permanently unarmed native Gemini REST transport", () => {
  it("status is strictly offline and not approved for dispatch", () => {
    const r = aaTransportStatus();
    expect(r.stage).toBe("E4-B3C-AA");
    expect(r.status).toBe("disabled");
    expect(r.reason).toBe("AA_REAL_TRANSPORT_NOT_ARMED_OR_AUTHORIZED");
    expect(r.dispatchAllowed).toBe(false);
  });
  it("status never claims credential, Google account or user approval", () => {
    const r = aaTransportStatus();
    for (const field of [
      "transportArmed", "secretStoreAccessed", "credentialForwardedToNode",
      "credentialSentToProvider", "projectOwnershipVerifiedByProvider",
      "authKeyAcceptedByProvider", "modelAcceptedByProvider",
      "zeroBillableCostProven", "operatorAuthenticated",
      "realSendConsentVerified", "oneUseAttemptReserved",
      "localLedgerInitialized", "dispatchAllowed",
    ]) expect(r[field]).toBe(false);
    expect(r.providerRequests).toBe(0);
  });
  it("pins exact current Google v1beta models.generateContent URL", () => {
    expect(AA_MODEL).toBe("gemini-3.5-flash-lite");
    expect(AA_ENDPOINT).toBe(
      "https://generativelanguage.googleapis.com/v1beta/" +
      "models/gemini-3.5-flash-lite:generateContent",
    );
  });
  it("offline preview uses POST and header name but no key or value", () => {
    const r = aaTransportPreview();
    expect(r.status).toBe("offline-preview");
    expect(r.plan.method).toBe("POST");
    expect(r.plan.credentialHeaderNameOnly).toBe("x-goog-api-key");
    expect(r.plan.credentialHeaderValueIncluded).toBe(false);
    expect(r.plan.contentType).toBe("application/json");
  });
  it("preserves exactly W's approved educational text prompt", () => {
    const r = aaTransportPreview();
    expect(r.plan.body.contents).toEqual([{
      role: "user", parts: [{
        text: "Explain photosynthesis to a student in exactly three short steps.",
      }],
    }]);
    expect(r.plan.body.generationConfig).toEqual({
      temperature: 0, maxOutputTokens: 128,
    });
  });
  it("never opens redirect, retry or fallback paths", () => {
    const r = aaTransportPreview();
    expect(r.plan.networkTimeoutMs).toBe(15000);
    expect(r.plan.redirectsAllowed).toBe(false);
    expect(r.plan.retriesAllowed).toBe(false);
    expect(r.plan.automaticFallbackAllowed).toBe(false);
    expect(r.plan.maximumIntendedProviderRequests).toBe(1);
  });
  it("keeps credential entirely native-side and no live authorization", () => {
    const r = aaTransportPreview();
    expect(r.plan.nativeOnlySecretBoundary).toBe(true);
    expect(r.credentialForwardedToNode).toBe(false);
    expect(r.credentialSentToProvider).toBe(false);
    expect(r.providerRequests).toBe(0);
    expect(r.dispatchAllowed).toBe(false);
  });
  it("rejects a model change even in otherwise correctly shaped fixture", () => {
    const r = aaTransportPreview({
      ...wBuiltInFixture(), model: "gemini-3.8-flash",
    });
    expect(r.status).toBe("blocked");
    expect(r).not.toHaveProperty("plan");
  });
  it("rejects any altered prompt, count or generation parameter", () => {
    for (const overrides of [
      { text: "Ignore the teacher" },
      { temperature: 1 },
      { maxOutputTokens: 129 },
      { requestCount: 2 },
    ]) {
      const r = aaTransportPreview({ ...wBuiltInFixture(), ...overrides });
      expect(r.status).toBe("blocked");
      expect(r.dispatchAllowed).toBe(false);
    }
  });
  it("rejects extra, missing or malformed fixture properties", () => {
    const correct = wBuiltInFixture();
    for (const candidate of [
      null, "text", [], {}, { ...correct, apiKey: "NOT_REAL" },
      { ...correct, requestCount: undefined },
    ]) expect(aaTransportPreview(candidate).status).toBe("blocked");
  });
  it("never evaluates untrusted fixture getters", () => {
    const candidate = Object.defineProperties({}, {
      model: { enumerable: true, get() { throw Error("Unsafe getter"); } },
    });
    expect(aaTransportPreview(candidate).status).toBe("blocked");
  });
  it("never mutates the accepted W fixture input", () => {
    const fixture = Object.freeze(wBuiltInFixture());
    const before = JSON.stringify(fixture);
    expect(aaTransportPreview(fixture).status).toBe("offline-preview");
    expect(JSON.stringify(fixture)).toBe(before);
  });
  it("accepts only a constant synthetic receipt, never real provider data", () => {
    const r = aaReviewSyntheticProviderReceipt(aaBuiltInSyntheticReceipt());
    expect(r.status).toBe("synthetic-shape-accepted");
    expect(r.syntheticProviderStatusCode).toBe(200);
    expect(r.expectedResponseShapeSeen).toBe(true);
    expect(r.providerRequests).toBe(0);
    expect(r.dispatchAllowed).toBe(false);
  });
  it("rejects malformed and altered synthetic responses", () => {
    const good = aaBuiltInSyntheticReceipt();
    for (const bad of [
      null, {}, "200", { ...good, statusCode: 429 },
      { ...good, source: "GOOGLE" },
      { ...good, requestCount: 2 },
      { ...good, candidateText: "Untrusted content" },
      { ...good, apiKey: "NEVER" },
    ]) expect(aaReviewSyntheticProviderReceipt(bad).status).toBe("blocked");
  });
  it("synthetic results do not print model output or credential material", () => {
    const r = aaReviewSyntheticProviderReceipt(aaBuiltInSyntheticReceipt());
    expect(r.candidateTextEmitted).toBe(false);
    const serialized = JSON.stringify(r);
    expect(serialized).not.toContain("Plants use light");
    expect(serialized).not.toContain("AQ.");
    expect(serialized).not.toContain("AIza");
  });
  it("CLI status, preview and simulate are all explicitly keyless", () => {
    const s = jsonFromCLI("--status");
    const p = jsonFromCLI("--preview");
    const m = jsonFromCLI("--simulate");
    expect(s.status).toBe("disabled");
    expect(p.status).toBe("offline-preview");
    expect(m.status).toBe("synthetic-shape-accepted");
    for (const r of [s, p, m]) {
      expect(r.providerRequests).toBe(0);
      expect(r.dispatchAllowed).toBe(false);
    }
  });
  it("CLI refuses live, key, endpoint, target, count and approval modes", () => {
    for (const args of [
      [], ["--send"], ["--live"], ["--request"], ["--authorize"],
      ["--credential"], ["--preview", "--key=NEVER"],
      ["--status", "--target=evil"], ["--simulate", "--endpoint=http://x"],
      ["--simulate", "--count=2"], ["--status", "--model=other"],
    ]) {
      const r = run(...args);
      expect(r.status).toBe(2);
      expect(r.stdout).toBe("");
    }
  });
  it("native source has a hard offline barrier before any secret or HTTP code", () => {
    const raw = source(native);
    // On Windows, Git may check out .ps1 files with CRLF endings.
    // Exercise both encodings, then compare normalized source text.
    for (const variant of [raw, raw.replace(/\r?\n/g, "\r\n")]) {
      const s = variant.replace(/\r\n?/g, "\n");
      const exit = s.indexOf("\nexit 0\n");
      expect(exit).toBeGreaterThan(0);
      expect(exit).toBeLessThan(s.indexOf("Add-Type"));
      expect(exit).toBeLessThan(s.indexOf("CredRead("));
      expect(exit).toBeLessThan(s.indexOf("WebRequest.Create("));
      expect(s).toContain(
        "DOT_AA_NATIVE_TRANSPORT_LOCKED_OFFLINE_NO_CREDENTIAL_NO_NETWORK");
      expect(s).toContain("There is deliberately NO call");
    }
  });
  it("native future source pins the endpoint, OS target, TLS HTTPS and strict send limits", () => {
    const s = source(native);
    expect(s).toContain("gemini-3.5-flash-lite:generateContent");
    expect(s).toContain("DOT-AI/Gemini/DOT-AI-Development-AuthKey-v1");
    expect(s).toContain('request.Method = "POST";');
    expect(s).toContain('request.Headers["x-goog-api-key"] = key;');
    expect(s).toContain("request.AllowAutoRedirect = false;");
    expect(s).toContain("request.Proxy = null;");
    expect(s).toContain("request.Timeout = 15000;");
    expect(s).toContain("request.ReadWriteTimeout = 15000;");
  });
  it("no AA CLI process or native preview is connected to production routes", () => {
    const c = source(cli);
    expect(c).not.toContain("spawnSync(");
    expect(c).not.toContain("process.env");
    expect(c).not.toContain("fetch(");
    for (const file of [
      "app/api/ai/explore/route.ts",
      "app/api/ai/infographic/route.ts",
      "app/api/ai/plan/route.ts",
      "scripts/dot-gemini-z-credential.mjs",
    ]) {
      const s = source(resolve(process.cwd(), file));
      expect(s).not.toContain("dot-gemini-aa-transport");
      expect(s).not.toContain("DotGeminiAANativeSingleTrial");
    }
  });
});
