import { describe,expect,it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source=(path:string)=>readFileSync(resolve(process.cwd(),path),"utf8");
const integration=()=>source("tests/integration/byokRedis.live.test.ts");

describe("V1-R4B5 live Redis harness remains opt-in and isolated",()=>{
  it("excludes real-network integration from normal Vitest runs",()=>{
    expect(source("vitest.config.ts")).toContain('"tests/integration/**"');
  });
  it("dedicated Vitest config includes only scratch Redis integration test",()=>{
    const config=source("vitest.r4b5.live.config.ts");
    expect(config).toContain('"tests/integration/byokRedis.live.test.ts"');
    expect(config).not.toContain('include:["tests/**');
  });
  it("package script uses the explicit isolated live configuration",()=>{
    const pkg=JSON.parse(source("package.json")) as {scripts:Record<string,string>};
    expect(pkg.scripts["test:byok:redis"]).toBe(
      "vitest run --config vitest.r4b5.live.config.ts",
    );
    expect(pkg.scripts.test).toBe("vitest");
  });
  it("requires an explicit synthetic-only opt-in environment gate",()=>{
    expect(integration()).toContain(
      'process.env.DOT_BYOK_REDIS_LIVE_TEST==="YES_SYNTHETIC_ONLY"',
    );
  });
  it("requires dedicated test Upstash REST URL and token from local environment",()=>{
    expect(integration()).toContain("process.env.UPSTASH_REDIS_REST_URL");
    expect(integration()).toContain("process.env.UPSTASH_REDIS_REST_TOKEN");
  });
  it("never embeds a real Gemini key or requests the Gemini API",()=>{
    const code=integration();
    expect(code).toContain("AIzaSyntheticTestOnly_");
    expect(code).not.toContain("generativelanguage.googleapis.com");
    expect(code).not.toContain("gemini.googleapis.com");
    expect(code).not.toContain("ai.google.dev");
    expect(code).not.toContain("NEXT_PUBLIC_");
  });
  it("never issues destructive whole-database commands",()=>{
    const code=integration();
    for(const command of ['"FLUSHDB"','"FLUSHALL"','"KEYS"','"SCAN"']){
      expect(code).not.toContain(command);
    }
    expect(code).toContain("store.revoke(hash)");
    expect(code).toContain("hashes.add(");
  });
  it("covers real atomic concurrency and generation quota",()=>{
    const code=integration();
    expect(code).toContain("Promise.all(Array.from({length:8}");
    expect(code).toContain('toBe("busy")');
    expect(code).toContain('toBe("exhausted")');
  });
  it("covers idle and hard absolute timeouts with Redis PTTL",()=>{
    const code=integration();
    expect(code).toContain('metadata("PTTL"');
    expect(code).toContain("900_000");
    expect(code).toContain("30*60_000");
  });
  it("covers owner isolation and real shared quota race without provider dispatch",()=>{
    const code=integration();
    expect(code).toContain("ownerBoundByokSessionHash(");
    expect(code).toContain('limiter.consume("connect"');
    expect(code).toContain("simultaneous.filter(Boolean)");
    expect(code).not.toContain("inspectByokEncryptedSession(");
  });
});
