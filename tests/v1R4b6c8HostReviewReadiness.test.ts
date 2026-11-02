import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe,expect,it } from "vitest";
import {
  reviewDotPrivateHost,
  type DotPrivateHostReviewInput,
} from "../lib/dotPrivateHostReleaseReadiness";
import { DOT_GOOGLE_AUTH_PRODUCTION_ENABLED } from "../lib/dotLocalGoogleAuthGate";
import { DOT_PRIVATE_HOST_NETWORK_ATTESTATION_LIVE } from "../lib/dotPrivateHostNetworkTrust";
import { DOT_AUTHENTICATED_BYOK_ROUTES_LIVE } from "../lib/dotByokAuthenticatedHost";

const fixture=():DotPrivateHostReviewInput=>({
  hostingProvider:"vercel",
  trustedOrigin:"https://dot-preview-example.vercel.app",
  trialScope:"preview-only",
  deploymentProtectionScope:"standard",
  protectionVerified:true,
  bypassPathsReviewed:true,
  trustedNetworkSourceVerified:true,
  independentSecretManagerKeysVerified:true,
  productionAuthDatabaseSessionVerified:true,
  dedicatedProductionRedisVerified:true,
});
const code=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");

describe("R4B-6C8 private host infrastructure planning checklist",()=>{
  it("validates a declared protected preview proposal without enabling any credentials",()=>{
    const result=reviewDotPrivateHost(fixture());
    expect(result.issues).toEqual([]);
    expect(result.declaredReviewChecksComplete).toBe(true);
    expect(result.byokRoutesEnabled).toBe(false);
    expect(result.geminiDispatchEnabled).toBe(false);
    expect(result.productionGoogleAuthEnabled).toBe(false);
  });

  it("rejects unverified deployment protection even when Vercel is named",()=>{
    const result=reviewDotPrivateHost({...fixture(),protectionVerified:false});
    expect(result.declaredReviewChecksComplete).toBe(false);
    expect(result.issues).toContain("PROTECTION_NOT_VERIFIED");
  });

  it("does not treat standard preview protection as production-domain protection",()=>{
    const result=reviewDotPrivateHost({
      ...fixture(),trialScope:"production",
      deploymentProtectionScope:"standard",
    });
    expect(result.issues).toContain("PROTECTION_SCOPE_MISMATCH");
  });

  it("requires explicitly declared all-deployments protection for production",()=>{
    const result=reviewDotPrivateHost({
      ...fixture(),trialScope:"production",
      deploymentProtectionScope:"all-deployments",
    });
    expect(result.declaredReviewChecksComplete).toBe(true);
    expect(result.byokRoutesEnabled).toBe(false);
  });

  it("permits a protected preview under all-deployments scope too",()=>{
    const result=reviewDotPrivateHost({
      ...fixture(),deploymentProtectionScope:"all-deployments",
    });
    expect(result.declaredReviewChecksComplete).toBe(true);
  });

  it("rejects HTTP, localhost, credentials, ports, and query-string origins",()=>{
    for(const origin of [
      "http://dot-preview-example.vercel.app",
      "http://localhost:3000",
      "https://localhost",
      "https://user:pass@dot-preview-example.vercel.app",
      "https://dot-preview-example.vercel.app:9443",
      "https://dot-preview-example.vercel.app/path",
      "https://dot-preview-example.vercel.app?bypass=1",
      "https://dot-preview-example.vercel.app#fragment",
      "https://internal.invalid","https://0.0.0.0",
    ]){
      expect(reviewDotPrivateHost({
        ...fixture(),trustedOrigin:origin,
      }).issues).toContain("INVALID_HTTPS_ORIGIN");
    }
  });

  it("rejects unknown host platforms rather than assuming their trust boundary",()=>{
    const result=reviewDotPrivateHost({
      ...fixture(),hostingProvider:"unreviewed-cloud",
    });
    expect(result.issues).toContain("UNSUPPORTED_HOST");
  });

  it("requires review of share links, bypass secrets and deployment exceptions",()=>{
    const result=reviewDotPrivateHost({
      ...fixture(),bypassPathsReviewed:false,
    });
    expect(result.issues).toContain("BYPASS_PATHS_NOT_REVIEWED");
  });

  it("requires an independently reviewed origin for client network identity",()=>{
    const result=reviewDotPrivateHost({
      ...fixture(),trustedNetworkSourceVerified:false,
    });
    expect(result.issues).toContain("TRUSTED_NETWORK_SOURCE_UNVERIFIED");
  });

  it("requires four independent server-managed keys rather than client env vars",()=>{
    const result=reviewDotPrivateHost({
      ...fixture(),independentSecretManagerKeysVerified:false,
    });
    expect(result.issues).toContain("SERVER_SECRETS_UNVERIFIED");
    expect(code("lib/dotByokAuthenticatedHost.ts")).not.toContain("process.env");
  });

  it("does not infer a production session from the development Google login",()=>{
    expect(DOT_GOOGLE_AUTH_PRODUCTION_ENABLED).toBe(false);
    const result=reviewDotPrivateHost({
      ...fixture(),productionAuthDatabaseSessionVerified:false,
    });
    expect(result.issues).toContain("AUTH_SESSION_PRODUCTION_UNVERIFIED");
  });

  it("requires a separate reviewed persistent Redis instead of scratch storage",()=>{
    const result=reviewDotPrivateHost({
      ...fixture(),dedicatedProductionRedisVerified:false,
    });
    expect(result.issues).toContain("REDIS_ISOLATION_UNVERIFIED");
  });

  it("collects all missing review issues without leaking credential values",()=>{
    const result=reviewDotPrivateHost({
      hostingProvider:"none",
      trustedOrigin:"http://localhost:3000",
      trialScope:"production",
      deploymentProtectionScope:"standard",
      protectionVerified:false,bypassPathsReviewed:false,
      trustedNetworkSourceVerified:false,
      independentSecretManagerKeysVerified:false,
      productionAuthDatabaseSessionVerified:false,
      dedicatedProductionRedisVerified:false,
    });
    expect(result.issues).toHaveLength(9);
    expect(JSON.stringify(result)).not.toContain("DATABASE_URL");
    expect(result.byokRoutesEnabled).toBe(false);
  });

  it("keeps runtime code and routes disabled regardless of declared review status",()=>{
    expect(DOT_PRIVATE_HOST_NETWORK_ATTESTATION_LIVE).toBe(false);
    expect(DOT_AUTHENTICATED_BYOK_ROUTES_LIVE).toBe(false);
    expect(code("lib/byokHttpContract.ts")).toContain("BYOK_HTTP_ROUTES_INSTALLED=false");
    expect(code("app/api/auth/[...all]/route.ts"))
      .toContain("dotLocalGoogleAuthStatus().ready");
    expect(code("proxy.ts")).not.toContain("handleByokConnect");
  });
});
