import { assertByokPrincipal } from "./byokOwnerBinding";

/**
 * R4B-4: server-trust-bound principal adapter for BYOK HTTP contracts.
 *
 * This module DOES NOT verify login credentials itself. The injected
 * verifyHostSession MUST perform real server-side, cryptographic session
 * verification against the chosen authentication provider. Never parse an
 * unsigned JWT or trust X-User, X-Forwarded-User or request.body.
 */
export interface ByokVerifiedHostSession {
  readonly authenticated:true;
  /** Stable opaque non-PII account identifier issued by trusted auth host. */
  readonly subject:string;
  readonly issuer:string;
  readonly audience:"dot-byok";
  readonly issuedAtMs:number;
  readonly expiresAtMs:number;
}
export interface ByokTrustedAuthConfiguration {
  /** Configured independently of request headers or query. */
  readonly expectedIssuer:string;
  /** Must validate the real identity provider on the SERVER, not in browser. */
  readonly verifyHostSession:(request:Request)=>Promise<ByokVerifiedHostSession|null>;
  readonly clock?:()=>number;
}

/**
 * Wrapper supplies the principal to the account-bound HMAC session gate.
 * Failure to verify or a dependency outage results in authentication denial.
 */
export function makeByokTrustedAuthorize(
  config:ByokTrustedAuthConfiguration,
):(request:Request)=>Promise<string|null> {
  if(typeof config.verifyHostSession!=="function" ||
     typeof config.expectedIssuer!=="string") {
    throw new RangeError("BYOK trusted authentication unconfigured");
  }
  let expected:URL;
  try {expected=new URL(config.expectedIssuer);}
  catch {throw new RangeError("BYOK invalid configured identity issuer");}
  if(expected.protocol!=="https:" || expected.username || expected.password ||
     expected.pathname!=="/" || expected.search || expected.hash ||
     expected.origin!==config.expectedIssuer) {
    throw new RangeError("BYOK trusted identity issuer must be HTTPS");
  }
  return async(request)=>{
    try {
      const proof=await config.verifyHostSession(request);
      const now=config.clock?config.clock():Date.now();
      if(proof===null || typeof proof!=="object" || proof.authenticated!==true ||
        proof.issuer!==config.expectedIssuer || proof.audience!=="dot-byok" ||
        !Number.isSafeInteger(now) || now<0 ||
        !Number.isSafeInteger(proof.issuedAtMs) || proof.issuedAtMs<0 ||
        !Number.isSafeInteger(proof.expiresAtMs) ||
        proof.issuedAtMs>now || proof.expiresAtMs<=now ||
        proof.expiresAtMs-proof.issuedAtMs>24*60*60_000) {
        return null;
      }
      assertByokPrincipal(proof.subject);
      return proof.subject;
    } catch {return null;}
  };
}

/** A real identity verification provider is NOT configured in this branch. */
export const BYOK_HOST_IDENTITY_LIVE=false as const;
