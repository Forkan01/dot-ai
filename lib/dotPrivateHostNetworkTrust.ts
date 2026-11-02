import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { assertTrustedNetworkRef } from "./byokSharedAbuseGate";

/**
 * R4B-6C8: fingerprint a client IP only AFTER an approved hosting adapter
 * attests it from trusted connection metadata.
 *
 * A forwarded HTTP header is NOT an attestation. The calling host adapter
 * must prove the incoming peer is the deployment platform, strip/sanitize
 * client-settable forwarding headers at ingress, and document that trust
 * boundary. Nothing in this module alone establishes those properties.
 *
 * DO NOT wire this to production BYOK routes before host verification.
 */
export interface DotVerifiedHostConnection {
  readonly source:"verified-host-connection";
  readonly verified:true;
  /** Directly attested client network address; never browser-submitted. */
  readonly clientIp:string;
}

export interface DotTrustedNetworkResolverConfig {
  /** Server-only 32-byte fingerprint key; can be the independent abuse key. */
  readonly fingerprintKey:Uint8Array;
  /**
   * Inject from the reviewed host adapter, NOT from request headers, query,
   * JSON payload, untrusted proxy or a caller-supplied object.
   */
  readonly getVerifiedConnection:(
    request:Request,
  )=>Promise<DotVerifiedHostConnection|null>;
}

function canonicalIp(value:unknown):string|null {
  if(typeof value!=="string" || value.length<3 || value.length>45 ||
    value.trim()!==value) return null;
  const kind=isIP(value);
  if(kind===4)return value;
  if(kind!==6)return null;
  try {
    // WHATWG URL normalizes all equivalent textual IPv6 representations,
    // avoiding evasion of network rate limits via different spellings.
    const normalized=new URL("http://["+value+"]/").hostname;
    if(!normalized.startsWith("[") || !normalized.endsWith("]"))return null;
    return normalized.slice(1,-1).toLowerCase();
  }catch{return null;}
}

/**
 * Fail-closed adapter for existing makeByokRateLimitGate's network resolver.
 * The returned 'net_...' value contains neither the raw client IP nor the
 * account ID. The existing Redis abuse gate re-HMACs network refs.
 */
export function makeDotTrustedNetworkResolver(
  config:DotTrustedNetworkResolverConfig,
):(request:Request)=>Promise<string|null> {
  if(!config || !(config.fingerprintKey instanceof Uint8Array) ||
    config.fingerprintKey.byteLength!==32 ||
    typeof config.getVerifiedConnection!=="function") {
    throw new RangeError("DOT trusted network resolver unconfigured");
  }
  const key=Buffer.from(config.fingerprintKey);
  return async(request)=>{
    try {
      const evidence=await config.getVerifiedConnection(request);
      if(evidence?.verified!==true ||
        evidence.source!=="verified-host-connection")return null;
      const ip=canonicalIp(evidence.clientIp);
      if(ip===null)return null;
      const reference="net_"+createHmac("sha256",key)
        .update("dot/byok/trusted-network/v1\u0000","utf8")
        .update(ip,"utf8")
        .digest("hex");
      assertTrustedNetworkRef(reference);
      return reference;
    }catch {
      // No fallback to headers or per-process limits on provider errors.
      return null;
    }
  };
}

/** There is no deployed edge attester or BYOK network resolver yet. */
export const DOT_PRIVATE_HOST_NETWORK_ATTESTATION_LIVE=false as const;
