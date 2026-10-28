import { createHmac, timingSafeEqual } from "node:crypto";
import {
  BYOK_MASTER_KEY_BYTES, encryptByokCredential, generateByokSessionToken,
  type ByokIssuedSession,
} from "./byokSessionCrypto";
import {
  validateByokConnectInput, type ByokConnectInput,
} from "./byokPolicy";

/**
 * R4B-3: derive each storage lookup key from BOTH the opaque BYOK cookie
 * and the authenticated user's stable, server-resolved principal.
 *
 * Never derive principal from a user-supplied header, email, URL or JSON body.
 * Always provide a separate 32-byte HMAC secret, different from the AES key.
 * The principal ID is never stored in Redis or embedded in the browser cookie.
 * This is a second authorization boundary, not a replacement for real login.
 */
const PRINCIPAL = /^[A-Za-z0-9:_-]{8,128}$/;
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function assertByokPrincipal(principal:unknown):asserts principal is string {
  if(typeof principal!=="string" || !PRINCIPAL.test(principal)) {
    throw new RangeError("BYOK authenticated principal unavailable");
  }
}

function bindingKey(key:Uint8Array):Buffer {
  if(!(key instanceof Uint8Array) || key.byteLength!==BYOK_MASTER_KEY_BYTES) {
    throw new RangeError("BYOK owner binding secret unavailable");
  }
  return Buffer.from(key);
}

export function assertDistinctByokSecrets(masterKey:Uint8Array,ownerBindingKey:Uint8Array):void {
  const a=bindingKey(masterKey),b=bindingKey(ownerBindingKey);
  if(timingSafeEqual(a,b)) throw new RangeError("BYOK encryption and ownership keys must differ");
}

/** A stolen BYOK cookie is not a valid lookup key under a different account. */
export function ownerBoundByokSessionHash(
  token:string,principal:string,ownerBindingKey:Uint8Array,
):string {
  assertByokPrincipal(principal);
  if(typeof token!=="string" || !TOKEN.test(token) ||
    Buffer.from(token,"base64url").byteLength!==32) {
    throw new RangeError("BYOK invalid cookie token");
  }
  return createHmac("sha256",bindingKey(ownerBindingKey))
    .update("dot/byok/owner/v1\u0000","utf8")
    .update(principal,"utf8")
    .update("\u0000","utf8")
    .update(token,"utf8")
    .digest("hex");
}

/**
 * Creates a session with the R4A AES-GCM ciphertext authenticated against
 * its principal-bound verifier. No plaintext provider key is persisted.
 */
export function createOwnerBoundByokSession(
  input:ByokConnectInput,masterKey:Uint8Array,
  ownerBindingKey:Uint8Array,principal:string,nowMs:number,
):ByokIssuedSession {
  assertDistinctByokSecrets(masterKey,ownerBindingKey);
  const validated=validateByokConnectInput(input);
  assertByokPrincipal(principal);
  if(!Number.isSafeInteger(nowMs) || nowMs<0)
    throw new RangeError("BYOK invalid timestamp");
  const token=generateByokSessionToken();
  const sessionHash=ownerBoundByokSessionHash(token,principal,ownerBindingKey);
  const credential=encryptByokCredential(
    validated.apiKey,masterKey,sessionHash,validated.provider,validated.model,
  );
  return {token,record:{
    version:1,provider:validated.provider,model:validated.model,
    sessionHash,createdAtMs:nowMs,lastUsedAtMs:nowMs,
    generationsUsed:0,credential,
  }};
}
