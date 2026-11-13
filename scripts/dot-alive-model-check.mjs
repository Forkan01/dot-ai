#!/usr/bin/env node
/**
 * C8A read-only Gemini model metadata check.
 * Does NOT call generateContent, create a model response, log credentials,
 * inspect Windows Credential Manager, or automatically retry.
 */
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd(), true);

const print = value => process.stdout.write("DOT_ALIVE_MODEL_CHECK " + JSON.stringify(value) + "\n");
const enabled = process.env.DOT_ALIVE_AI_LOCAL_ENABLED === "true";
const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.DOT_ALIVE_GEMINI_MODEL || "gemini-3.5-flash-lite";

if (process.argv.length !== 2) {
  print({ status: "blocked", reason: "arguments-not-accepted", networkRequests: 0 });
  process.exitCode = 2;
} else if (!enabled || typeof apiKey !== "string" || !apiKey.trim()) {
  print({ status: "blocked", reason: "local-config-unavailable", networkRequests: 0 });
  process.exitCode = 1;
} else if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(model)) {
  print({ status: "blocked", reason: "invalid-model-identifier", networkRequests: 0 });
  process.exitCode = 1;
} else {
  // Exactly one GET of model metadata. Key goes in the protected header,
  // not in URL/query text, stdout, process arguments or source control.
  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + model,
      {
        method: "GET",
        headers: { "x-goog-api-key": apiKey },
        signal: AbortSignal.timeout(15000),
        redirect: "error",
        cache: "no-store",
      },
    );
    if (!response.ok) {
      print({
        status: "provider-rejected-metadata",
        httpStatus: response.status,
        modelAvailable: false,
        networkRequests: 1,
        generationRequests: 0,
      });
      process.exitCode = 1;
    } else {
      const data = await response.json();
      const supported = data !== null && typeof data === "object" &&
        Array.isArray(data.supportedGenerationMethods) &&
        data.supportedGenerationMethods.includes("generateContent") &&
        data.name === "models/" + model;
      print({
        status: supported ? "model-ready" : "model-unsupported",
        modelAvailable: true,
        generateContentSupported: supported,
        networkRequests: 1,
        generationRequests: 0,
      });
      if (!supported) process.exitCode = 1;
    }
  } catch {
    print({
      status: "model-metadata-unreachable",
      modelAvailable: false,
      networkRequests: 1,
      generationRequests: 0,
    });
    process.exitCode = 1;
  }
}
