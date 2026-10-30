import type { ByokVerifiedHostSession } from "./byokTrustedAuth";
import { dotLocalGoogleAuthStatus } from "./dotLocalGoogleAuthGate";
import { makeDotBetterAuthSessionVerifier } from "./dotBetterAuthSessionProof";

/**
 * R4B-6C4 localhost-only host-session adapter. No public Next.js endpoint.
 *
 * This is NOT wired to /api/byok/*; the three independent BYOK secrets,
 * trusted network attribution, fresh production Redis and public hosting
 * review are still required before credential collection is possible.
 *
 * Better Auth checks the cookie against its SQL session store on each call.
 * Do not enable cookieCache for BYOK-sensitive operations.
 */
export async function verifyDotLocalBetterAuthSession(
  request:Request,
  principalKey:Uint8Array,
):Promise<ByokVerifiedHostSession|null> {
  if(!dotLocalGoogleAuthStatus().ready)return null;
  try {
    // Only import the auth provider after the local-only security gate passes.
    const {auth}=await import("./auth");
    const verifier=makeDotBetterAuthSessionVerifier({
      // Internal host-issued proof label, NOT an externally reachable IDP.
      // Production issuer and deployment origin must be reviewed separately.
      issuer:"https://dot-auth.internal.invalid",
      principalKey,
      getSession:async headers=>auth.api.getSession({
        headers,
        query:{disableCookieCache:true},
      }),
    });
    return await verifier(request);
  }catch{
    return null;
  }
}

/** Do not infer that an authenticated public BYOK route exists. */
export const DOT_LOCAL_BETTER_AUTH_BYOK_WIRED=false as const;
