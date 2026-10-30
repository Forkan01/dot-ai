import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { dotLocalGoogleAuthStatus } from "@/lib/dotLocalGoogleAuthGate";
import { verifyDotLocalBetterAuthSession } from "@/lib/dotBetterAuthSessionRuntime";
import { handleDotLocalSessionProbe } from "@/lib/dotLocalSessionProbeContract";

/**
 * Development-only introspection for the operator's own browser session.
 *
 * The ephemeral random HMAC key is deliberately unique to each probe:
 * it is only used to validate the existing Better Auth -> proof adapter.
 * Never use it for persistent owner binding or encrypted BYOK storage.
 * The proof, user identity and session token are not serialized.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function GET(request:NextRequest):Promise<Response> {
  const status=dotLocalGoogleAuthStatus();
  return handleDotLocalSessionProbe(request,{
    enabled:status.ready,
    trustedOrigin:process.env.BETTER_AUTH_URL??"",
    verify:async verifiedRequest=>{
      const proof=await verifyDotLocalBetterAuthSession(
        verifiedRequest,randomBytes(32),
      );
      return proof!==null;
    },
  });
}
