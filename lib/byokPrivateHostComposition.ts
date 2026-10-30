import { timingSafeEqual } from "node:crypto";
import { assertByokSameOrigin } from "./byokPolicy";
import { assertDistinctByokSecrets } from "./byokOwnerBinding";
import {
  ByokSharedAbuseGate,makeByokRateLimitGate,
} from "./byokSharedAbuseGate";
import type { ByokEncryptedSessionStore } from "./byokStoreContract";
import {
  makeByokTrustedAuthorize,
  type ByokVerifiedHostSession,
} from "./byokTrustedAuth";
import type { ByokHttpDependencies } from "./byokHttpContract";

/**
 * R4B-6B: compose the verified identity boundary, shared Redis abuse limiter
 * and owner-bound BYOK HTTP handlers in one SERVER-ONLY dependency bundle.
 *
 * This does not create an auth provider, login UI, cookie or Next.js route.
 * Never install a public /api/byok route from this module before real
 * signature-verified login and trusted network attribution are configured.
 */
export interface ByokPrivateHostCompositionConfig {
  readonly enabled:true;
  /** Trusted HTTPS origin from host configuration, never from request. */
  readonly trustedOrigin:string;
  /** Trusted HTTPS identity issuer from host configuration. */
  readonly expectedIssuer:string;
  readonly masterKey:Uint8Array;
  readonly ownerBindingKey:Uint8Array;
  readonly abuseFingerprintKey:Uint8Array;
  readonly store:ByokEncryptedSessionStore;
  /** Validates the host login cryptographically, including revocation. */
  readonly verifyHostSession:(request:Request)=>Promise<ByokVerifiedHostSession|null>;
  /** Uses trusted connection metadata; NEVER browser-controlled headers. */
  readonly resolveTrustedNetwork:(request:Request)=>Promise<string|null>;
  readonly redisRestUrl:string;
  readonly redisRestToken:string;
  readonly redisRequest?:typeof fetch;
  readonly clock?:()=>number;
}

function checkThreeIndependentKeys(
  encryption:Uint8Array,owner:Uint8Array,abuse:Uint8Array,
):void {
  assertDistinctByokSecrets(encryption,owner);
  if(!(abuse instanceof Uint8Array) || abuse.byteLength!==32) {
    throw new RangeError("BYOK abuse fingerprint key is invalid");
  }
  if(timingSafeEqual(Buffer.from(encryption),Buffer.from(abuse)) ||
    timingSafeEqual(Buffer.from(owner),Buffer.from(abuse))) {
    throw new RangeError("BYOK server secrets must be independent");
  }
}

/**
 * Construct only inside an explicitly reviewed server integration.
 * No environment variables, network calls, keys or sessions are accessed
 * at import or construction. The returned bundle does not install routes.
 */
export function composeByokPrivateHost(
  config:ByokPrivateHostCompositionConfig,
):ByokHttpDependencies {
  if(!config || config.enabled!==true ||
    typeof config.verifyHostSession!=="function" ||
    typeof config.resolveTrustedNetwork!=="function" ||
    !config.store ||
    typeof config.store.create!=="function" ||
    typeof config.store.read!=="function" ||
    typeof config.store.revoke!=="function") {
    throw new RangeError("BYOK private hosting integration is unconfigured");
  }
  checkThreeIndependentKeys(
    config.masterKey,config.ownerBindingKey,config.abuseFingerprintKey,
  );
  assertByokSameOrigin(
    config.trustedOrigin,config.trustedOrigin,"same-origin",
  );

  // The trusted auth adapter accepts ONLY verified issuer/audience/subject
  // claims, and rejects expired or missing server-authenticated sessions.
  const authorize=makeByokTrustedAuthorize({
    expectedIssuer:config.expectedIssuer,
    verifyHostSession:config.verifyHostSession,
    clock:config.clock,
  });
  const limiter=new ByokSharedAbuseGate({
    restUrl:config.redisRestUrl,
    restToken:config.redisRestToken,
    fingerprintKey:config.abuseFingerprintKey,
    request:config.redisRequest,
  });
  const rateLimit=makeByokRateLimitGate(
    limiter,config.resolveTrustedNetwork,config.clock,
  );

  return Object.freeze({
    enabled:true,
    trustedOrigin:config.trustedOrigin,
    masterKey:config.masterKey,
    ownerBindingKey:config.ownerBindingKey,
    store:config.store,
    authorize,
    rateLimit,
    clock:config.clock,
  });
}

/** The private-login provider and browser endpoint are NOT installed. */
export const BYOK_PRIVATE_HOST_COMPOSITION_LIVE=false as const;
