import {
  createCipheriv, createDecipheriv, createHash,
  randomBytes, timingSafeEqual,
} from "node:crypto";
import {
  BYOK_POLICY, byokSessionState, validateByokConnectInput,
  type ByokConnectInput, type ByokProvider, type ByokModel,
} from "./byokPolicy";

/**
 * V1-R4A isolated SERVER-SIDE crypto primitives. No HTTP route or storage
 * adapter is installed in R4A. In particular, never import into client code.
 * The master key is supplied by a future server-side secrets manager.
 */
export interface ByokEncryptedCredential {
  readonly version: 1;
  readonly iv: string;
  readonly ciphertext: string;
  readonly tag: string;
}
export interface ByokEncryptedSessionRecord {
  readonly version: 1;
  readonly provider: ByokProvider;
  readonly model: ByokModel;
  /** SHA-256 verifier, never the bearer cookie token itself. */
  readonly sessionHash: string;
  readonly createdAtMs: number;
  readonly lastUsedAtMs: number;
  readonly generationsUsed: number;
  readonly credential: ByokEncryptedCredential;
}
export interface ByokIssuedSession {
  /** Secret bearer value: place ONLY in a server-issued HttpOnly Secure cookie. */
  readonly token: string;
  /** Safe to store in an access-controlled TTL store; still sensitive metadata. */
  readonly record: ByokEncryptedSessionRecord;
}
export const BYOK_MASTER_KEY_BYTES = 32;

function encryptionKey(raw:Uint8Array):Buffer {
  if(!(raw instanceof Uint8Array) || raw.byteLength!==BYOK_MASTER_KEY_BYTES) {
    throw new RangeError("BYOK invalid server encryption key");
  }
  return Buffer.from(raw);
}
function validateHash(hash:string):void {
  if(typeof hash!=="string" || !/^[a-f0-9]{64}$/.test(hash)) {
    throw new RangeError("BYOK invalid session verifier");
  }
}
function sessionAad(sessionHash:string,provider:ByokProvider,model:ByokModel):Buffer {
  validateHash(sessionHash);
  if(provider!=="gemini" || model!=="gemini-3.5-flash-lite") {
    throw new RangeError("BYOK unsupported provider or model");
  }
  return Buffer.from("dot-byok/v1/"+provider+"/"+model+"/"+sessionHash,"utf8");
}

/** An opaque 256-bit token; only the SHA-256 verifier is stored server-side. */
export function generateByokSessionToken():string {
  return randomBytes(32).toString("base64url");
}
export function hashByokSessionToken(token:string):string {
  if(typeof token!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(token) ||
    Buffer.from(token,"base64url").byteLength!==32) {
    throw new RangeError("BYOK invalid cookie token");
  }
  return createHash("sha256").update(token,"utf8").digest("hex");
}

/** AES-256-GCM with fresh random 96-bit IV and session/provider-bound AAD. */
export function encryptByokCredential(
  apiKey:string,
  masterKey:Uint8Array,
  sessionHash:string,
  provider:ByokProvider,
  model:ByokModel,
):ByokEncryptedCredential {
  const valid=validateByokConnectInput({provider,model,apiKey});
  const key=encryptionKey(masterKey);
  const iv=randomBytes(12);
  const cipher=createCipheriv("aes-256-gcm",key,iv);
  cipher.setAAD(sessionAad(sessionHash,valid.provider,valid.model));
  const ciphertext=Buffer.concat([
    cipher.update(valid.apiKey,"utf8"),cipher.final(),
  ]);
  return {
    version:1,
    iv:iv.toString("base64url"),
    ciphertext:ciphertext.toString("base64url"),
    tag:cipher.getAuthTag().toString("base64url"),
  };
}

/** Decrypt only on the backend after checking session timeout + verifier. */
function decryptByokCredential(
  blob:ByokEncryptedCredential,masterKey:Uint8Array,
  sessionHash:string,provider:ByokProvider,model:ByokModel,
):string {
  const key=encryptionKey(masterKey);
  try {
    if(blob.version!==1 || typeof blob.iv!=="string" ||
      typeof blob.ciphertext!=="string" || typeof blob.tag!=="string" ||
      !/^[A-Za-z0-9_-]{16}$/.test(blob.iv) ||
      !/^[A-Za-z0-9_-]{22}$/.test(blob.tag) ||
      !/^[A-Za-z0-9_-]{20,400}$/.test(blob.ciphertext)) {
      throw new Error("Malformed encrypted record");
    }
    const iv=Buffer.from(blob.iv,"base64url");
    const tag=Buffer.from(blob.tag,"base64url");
    if(iv.byteLength!==12 || tag.byteLength!==16) throw new Error("Invalid envelope length");
    const decipher=createDecipheriv("aes-256-gcm",key,iv);
    decipher.setAAD(sessionAad(sessionHash,provider,model));
    decipher.setAuthTag(tag);
    const raw=Buffer.concat([
      decipher.update(Buffer.from(blob.ciphertext,"base64url")),
      decipher.final(),
    ]).toString("utf8");
    return validateByokConnectInput({provider,model,apiKey:raw}).apiKey;
  }catch {
    // Never expose encryption/decryption internals or the secret in errors.
    throw new RangeError("BYOK invalid or tampered credential envelope");
  }
}

/**
 * Build a detached, encrypted record. Storage and cookie issuance require
 * separately reviewed R4B routes, durable atomic TTL store, and HTTPS.
 */
export function createByokEncryptedSession(
  input:ByokConnectInput,masterKey:Uint8Array,nowMs:number,
):ByokIssuedSession {
  const validated=validateByokConnectInput(input);
  if(!Number.isSafeInteger(nowMs) || nowMs<0)
    throw new RangeError("BYOK invalid timestamp");
  const token=generateByokSessionToken();
  const sessionHash=hashByokSessionToken(token);
  const credential=encryptByokCredential(
    validated.apiKey,masterKey,sessionHash,validated.provider,validated.model,
  );
  return {
    token,
    record:{
      version:1,provider:validated.provider,model:validated.model,
      sessionHash,createdAtMs:nowMs,lastUsedAtMs:nowMs,
      generationsUsed:0,credential,
    },
  };
}

/**
 * Return the sensitive key in process memory ONLY for a single server-side
 * provider request. The caller must first atomically consume the session's
 * rate-limit quota with its durable session store; this module is NOT that
 * concurrency-safe store and cannot independently authorize dispatch.
 */
export function inspectByokEncryptedSession(
  token:string,record:ByokEncryptedSessionRecord,
  masterKey:Uint8Array,nowMs:number,
):{readonly provider:ByokProvider;readonly model:ByokModel;readonly apiKey:string} {
  const given=hashByokSessionToken(token);
  validateHash(record.sessionHash);
  if(record.version!==1 || record.provider!=="gemini" ||
    record.model!=="gemini-3.5-flash-lite" ||
    !timingSafeEqual(Buffer.from(given,"hex"),Buffer.from(record.sessionHash,"hex")) ||
    byokSessionState(record,nowMs)!=="active") {
    throw new RangeError("BYOK session invalid or expired");
  }
  return {
    provider:record.provider,
    model:record.model,
    apiKey:decryptByokCredential(
      record.credential,masterKey,record.sessionHash,record.provider,record.model,
    ),
  };
}

/** A storage adapter MUST impose a TTL no longer than this absolute lifetime. */
export function byokRemainingTtlSeconds(createdAtMs:number,nowMs:number):number {
  if(!Number.isSafeInteger(createdAtMs) || !Number.isSafeInteger(nowMs) ||
    createdAtMs<0 || nowMs<createdAtMs) throw new RangeError("BYOK invalid TTL clock");
  return Math.max(0,Math.ceil(
    (BYOK_POLICY.absoluteLifetimeMs-(nowMs-createdAtMs))/1000,
  ));
}
