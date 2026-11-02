import { timingSafeEqual } from "node:crypto";
import { ByokUpstashStore } from "./byokUpstashStore";
import {
  composeByokPrivateHost,
} from "./byokPrivateHostComposition";
import {
  makeDotBetterAuthSessionVerifier,
} from "./dotBetterAuthSessionProof";
import type { ByokHttpDependencies } from "./byokHttpContract";

/**
 * R4B-6C7 — server-only private-host assembly for a FUTURE, separately
 * approved HTTPS BYOK trial.
 *
 * Bridges:
 * authoritative Better Auth SQL session -> pseudonymous account ->
 * owner-bound encrypted Upstash store -> shared Redis abuse limiter.
 *
 * This factory has NO Next.js route, no environment-variable access, no
 * outbound request at construction, no plaintext API key, and NO Gemini
 * provider dispatch. It is not imported from client components.
 *
 * Caller-supplied getDatabaseSession MUST invoke:
 *   auth.api.getSession({ headers, query:{ disableCookieCache:true } })
 * against the authoritative stateful SQL store, not a cached session,
 * decoded token, forwarded header, or browser-originated account claim.
 *
 * resolveTrustedNetwork MUST use trusted host connection metadata and
 * MUST NOT trust client-supplied X-Forwarded-For or X-Real-IP values.
 */
export interface DotByokAuthenticatedHostConfig {
  readonly enabled:true;
  /** Exact HTTPS origin from approved host configuration. */
  readonly trustedOrigin:string;
  /** HTTPS logical server-proof issuer, not Google issuer. */
  readonly expectedIssuer:string;
  /** Separately managed 256-bit AES-GCM master key. */
  readonly masterKey:Uint8Array;
  /** Separately managed 256-bit BYOK-cookie owner-binding HMAC key. */
  readonly ownerBindingKey:Uint8Array;
  /** Separately managed 256-bit abuse/network fingerprint HMAC key. */
  readonly abuseFingerprintKey:Uint8Array;
  /** Separately managed 256-bit Better Auth user pseudonym HMAC key. */
  readonly principalKey:Uint8Array;
  /** Server-side, fresh authoritative Better Auth SQL getSession. */
  readonly getDatabaseSession:(headers:Headers)=>Promise<unknown>;
  /** Trusted host identity for global abuse control (NOT client headers). */
  readonly resolveTrustedNetwork:(request:Request)=>Promise<string|null>;
  /** Dedicated encrypted session store; must be production-reviewed. */
  readonly sessionRedisRestUrl:string;
  readonly sessionRedisRestToken:string;
  /** Shared atomic abuse limiter; must be production-reviewed. */
  readonly abuseRedisRestUrl:string;
  readonly abuseRedisRestToken:string;
  /** Isolated synthetic transports for offline-only tests. */
  readonly sessionRedisRequest?:typeof fetch;
  readonly abuseRedisRequest?:typeof fetch;
  readonly clock?:()=>number;
}

function assertFourIndependentKeys(config:DotByokAuthenticatedHostConfig):void {
  const keys=[
    config.masterKey,config.ownerBindingKey,
    config.abuseFingerprintKey,config.principalKey,
  ];
  for(const key of keys) {
    if(!(key instanceof Uint8Array) || key.byteLength!==32) {
      throw new RangeError("DOT BYOK host requires four independent 32-byte secrets");
    }
  }
  for(let i=0;i<keys.length;i++) {
    for(let j=i+1;j<keys.length;j++) {
      if(timingSafeEqual(Buffer.from(keys[i]),Buffer.from(keys[j]))) {
        throw new RangeError("DOT BYOK host secrets must all be independent");
      }
    }
  }
}

/**
 * Composes dependency objects but does not install /api/byok routes or
 * authorize any visitors. No credentials are read or transmitted here.
 */
export function composeDotByokAuthenticatedHost(
  config:DotByokAuthenticatedHostConfig,
):ByokHttpDependencies {
  if(!config || config.enabled!==true ||
    typeof config.getDatabaseSession!=="function" ||
    typeof config.resolveTrustedNetwork!=="function") {
    throw new RangeError("DOT authenticated BYOK host is not configured");
  }
  assertFourIndependentKeys(config);

  const verifyHostSession=makeDotBetterAuthSessionVerifier({
    issuer:config.expectedIssuer,
    principalKey:Uint8Array.from(config.principalKey),
    getSession:config.getDatabaseSession,
    clock:config.clock,
  });
  // Constructor performs no Redis I/O. Session data is AES-GCM encrypted
  // before it may be handed to the store by the EXISTING BYOK handlers.
  const store=new ByokUpstashStore({
    restUrl:config.sessionRedisRestUrl,
    restToken:config.sessionRedisRestToken,
    request:config.sessionRedisRequest,
  });
  // Existing composition validates HTTPS origin, independent BYOK secrets,
  // trusted network resolver, and the atomic shared abuse-gate configuration.
  return composeByokPrivateHost({
    enabled:true,
    trustedOrigin:config.trustedOrigin,
    expectedIssuer:config.expectedIssuer,
    masterKey:Uint8Array.from(config.masterKey),
    ownerBindingKey:Uint8Array.from(config.ownerBindingKey),
    abuseFingerprintKey:Uint8Array.from(config.abuseFingerprintKey),
    store,
    verifyHostSession,
    resolveTrustedNetwork:config.resolveTrustedNetwork,
    redisRestUrl:config.abuseRedisRestUrl,
    redisRestToken:config.abuseRedisRestToken,
    redisRequest:config.abuseRedisRequest,
    clock:config.clock,
  });
}

/**
 * These flags are intentionally NOT configurable through environment vars.
 * A distinct, reviewed release milestone would have to install endpoints.
 */
export const DOT_AUTHENTICATED_BYOK_ROUTES_LIVE=false as const;
export const DOT_AUTHENTICATED_BYOK_GEMINI_DISPATCH_LIVE=false as const;
