#!/usr/bin/env node
/**
 * V1-R2 LOCAL HTTP smoke test, designed for `next start` bound to 127.0.0.1.
 * It NEVER contacts a remote host, credentials store or model provider.
 * Not a full browser/E2E/accessibility/privacy deployment test.
 */
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const V1_STATIC_PAGES = Object.freeze([
  { path: "/", markers: ["What would you like", "Explore DOT objects"] },
  { path: "/explore?topic=sun-earth-motion", markers: ["DOT Explore learning workspace"] },
  { path: "/explore?topic=circuit-components", markers: ["DOT Explore learning workspace"] },
  { path: "/explore?experience=adaptive", markers: ["Interactive DOT illustration: Rocket", "Choose learning object"] },
  { path: "/infographic?topic=sun-earth-motion", markers: ["DOT student infographic page"] },
  { path: "/studio", markers: ["DOT preview mode"] },
]);
export const V1_DENIED_AI_PATHS = Object.freeze([
  "/api/ai/explore", "/api/ai/plan", "/api/ai/infographic",
]);

export function parsePort(argument) {
  if (argument === undefined) return 3000;
  if (typeof argument !== "string" || !/^--port=[1-9][0-9]{0,4}$/.test(argument)) {
    throw new RangeError("Usage: node scripts/v1-local-smoke.mjs [--port=3000]");
  }
  const port=Number(argument.slice("--port=".length));
  if (!Number.isInteger(port) || port<1 || port>65535) {
    throw new RangeError("Invalid loopback TCP port");
  }
  return port;
}

async function bodyText(response, path) {
  if (response.status !== 200) {
    throw new Error(`GET ${path}: expected 200, received ${response.status}`);
  }
  const type=response.headers.get("content-type") ?? "";
  if (!type.includes("text/html")) {
    throw new Error(`GET ${path}: expected an HTML response`);
  }
  return await response.text();
}

/** Dependency-injected fetch enables offline unit tests without starting Next. */
export async function checkV1LocalSite({ port=3000, request=fetch }={}) {
  if (!Number.isInteger(port) || port<1 || port>65535) throw new RangeError("Invalid TCP port");
  if (typeof request !== "function") throw new TypeError("Expected a fetch-compatible request function");
  const base=`http://127.0.0.1:${port}`; // hardcoded loopback; NEVER accept an arbitrary URL
  const checks=[];
  for (const {path,markers} of V1_STATIC_PAGES) {
    const response=await request(base+path,{
      method:"GET",redirect:"manual",cache:"no-store",signal:AbortSignal.timeout(12000),
    });
    const page=await bodyText(response,path);
    for (const marker of markers) {
      if (!page.includes(marker)) throw new Error(`GET ${path}: missing expected marker ${JSON.stringify(marker)}`);
    }
    checks.push({route:path,check:"html",status:response.status});
  }

  for (const path of V1_DENIED_AI_PATHS) {
    // Deliberately invalid payload: even an accidentally enabled DEV endpoint
    // must not proceed to a valid provider request.
    const response=await request(base+path,{
      method:"POST",redirect:"manual",cache:"no-store",
      signal:AbortSignal.timeout(12000),
      headers:{"Content-Type":"application/json"},
      body:"{}",
    });
    if (response.status !== 403) {
      throw new Error(`POST ${path}: local-only AI endpoint is not denied (HTTP ${response.status})`);
    }
    checks.push({route:path,check:"api-denied",status:response.status});
  }
  return checks;
}

const invokedAsScript = process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (invokedAsScript) {
  try {
    if (process.argv.length>3) throw new RangeError("Too many arguments");
    const port=parsePort(process.argv[2]);
    const checks=await checkV1LocalSite({port});
    for (const item of checks) {
      process.stdout.write(`PASS ${item.check} ${item.route}: ${item.status}\n`);
    }
    process.stdout.write(`V1 LOCAL SMOKE: ${checks.length}/${checks.length} checks passed (loopback only).\n`);
  } catch(error) {
    process.stderr.write(`V1 LOCAL SMOKE FAILED: ${error instanceof Error?error.message:String(error)}\n`);
    process.exitCode=1;
  }
}
