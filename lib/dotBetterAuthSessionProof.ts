import { createHmac } from "node:crypto";
import { assertByokPrincipal } from "./byokOwnerBinding";
import type { ByokVerifiedHostSession } from "./byokTrustedAuth";

/**
 * R4B-6C4 — trusted, DB-backed Better Auth session -> BYOK identity proof.
 *
 * The injected getSession MUST be the SERVER'S auth.api.getSession call,
 * with cookie cache bypassed and a configured primary SQL database.
 * This module cannot validate the user's cookie on its own: do not ever
 * inject a browser claim, a decoded JWT or a request header as a session.
 *
 * No BYOK route or credential intake is installed by this module.
 */
export interface DotBetterAuthSessionVerifierConfig {
  /** Internal HTTPS logical issuer for this server-validated proof, NOT Google. */
  readonly issuer:string;
  /** 32-byte server-side secret, not the Better Auth secret. */
  readonly principalKey:Uint8Array;
  /** Trusted getSession (must query the real authoritative session store). */
  readonly getSession:(headers:Headers)=>Promise<unknown>;
  readonly clock?:()=>number;
}

const MAX_PROOF_AGE_MS=60_000;
const MAX_BETTER_AUTH_SESSION_MS=24*60*60_000;
const IDENTIFIER=/^[A-Za-z0-9:_-]{8,128}$/;

function asRecord(value:unknown):Record<string,unknown>|null {
  if(!value || typeof value!=="object" || Array.isArray(value))return null;
  return value as Record<string,unknown>;
}

function timestamp(value:unknown):number|null {
  if(value instanceof Date) {
    const t=value.getTime();
    return Number.isSafeInteger(t)&&t>=0?t:null;
  }
  if(typeof value==="string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) {
    const t=Date.parse(value);
    return Number.isSafeInteger(t)&&t>=0?t:null;
  }
  return null;
}

export function makeDotBetterAuthSessionVerifier(
  config:DotBetterAuthSessionVerifierConfig,
):(request:Request)=>Promise<ByokVerifiedHostSession|null> {
  const issuer=config?.issuer;
  let url:URL;
  try {url=new URL(issuer);}
  catch {throw new RangeError("DOT session verifier issuer unavailable");}
  if(url.protocol!=="https:" || url.origin!==issuer ||
    url.pathname!=="/" || url.username || url.password ||
    url.search || url.hash) {
    throw new RangeError("DOT session verifier issuer must be a configured HTTPS origin");
  }
  if(!(config.principalKey instanceof Uint8Array) ||
    config.principalKey.byteLength!==32 ||
    typeof config.getSession!=="function") {
    throw new RangeError("DOT session verifier is unconfigured");
  }
  const secret=Buffer.from(config.principalKey);

  return async(request:Request):Promise<ByokVerifiedHostSession|null>=>{
    try {
      // Request is only a bearer credential carrier. The session contents
      // must be read afresh from the server's authoritative auth database.
      const snapshot=await config.getSession(new Headers(request.headers));
      const data=asRecord(snapshot),user=asRecord(data?.user),
        session=asRecord(data?.session);
      if(!user || !session)return null;

      const userId=user.id;
      if(typeof userId!=="string" || !IDENTIFIER.test(userId) ||
        session.userId!==userId ||
        typeof session.id!=="string" || !IDENTIFIER.test(session.id)) {
        return null;
      }

      const now=config.clock?.()??Date.now();
      const created=timestamp(session.createdAt);
      const expires=timestamp(session.expiresAt);
      if(!Number.isSafeInteger(now) || now<0 ||
        created===null || expires===null || created>now ||
        expires<=now || expires<=created ||
        expires-created>MAX_BETTER_AUTH_SESSION_MS) {
        return null;
      }

      // Pseudonymous per-account identifier. Never use Google email,
      // Google subject, session token or raw Better Auth database user ID.
      const subject="principal_"+createHmac("sha256",secret)
        .update("dot/byok/principal/v1\u0000","utf8")
        .update(userId,"utf8").digest("hex");
      assertByokPrincipal(subject);
      return Object.freeze({
        authenticated:true as const,
        subject,
        issuer,
        audience:"dot-byok" as const,
        // These are fresh proof timestamps, NOT the original login time.
        issuedAtMs:now,
        expiresAtMs:Math.min(expires,now+MAX_PROOF_AGE_MS),
      });
    }catch{
      // Database outage, revoked session, malformed token or adapter failure:
      // deny without reflecting sensitive errors or returning a stale claim.
      return null;
    }
  };
}

export const DOT_BETTER_AUTH_BYOK_ENDPOINT_LIVE=false as const;
