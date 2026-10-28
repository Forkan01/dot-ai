/**
 * V1-R4A: provider-neutral BYOK security POLICY ONLY.
 *
 * The first supported provider is Gemini. No credentials are accepted by a
 * route in R4A. No cookies, secrets, sessions or provider requests are live.
 * This contract is server-only; never import key-handling modules into a
 * React client component.
 */
export type ByokProvider = "gemini";
export type ByokModel = "gemini-3.5-flash-lite";

export const BYOK_POLICY = Object.freeze({
  absoluteLifetimeMs: 30 * 60 * 1000,
  idleLifetimeMs: 15 * 60 * 1000,
  maxGenerationsPerSession: 10,
  maxConcurrentGenerations: 1,
  maxTopicLength: 120,
  maxResponseBytes: 24_000,
  minSecretLength: 20,
  maxSecretLength: 256,
  cookieName: "__Host-dot-byok",
});

export interface ByokConnectInput {
  readonly provider: ByokProvider;
  readonly model: ByokModel;
  readonly apiKey: string;
}

export type ByokSessionState = "active" | "idle-expired" | "absolute-expired" | "exhausted";
export interface ByokSessionClock {
  readonly createdAtMs: number;
  readonly lastUsedAtMs: number;
  readonly generationsUsed: number;
}

// Gemini API keys use a URL-safe alphanumeric form; block markup and punctuation.
// This is a shape check, not proof that the key is valid or free-tier eligible.
const SECRET_CHARS = /^[A-Za-z0-9_-]+$/;
const TOPIC_UNSAFE = /[<>{}\u0000-\u001f\u007f]/;

function plainRecord(raw: unknown, keys: readonly string[]):Record<string,unknown> {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw) ||
    Object.getPrototypeOf(raw) !== Object.prototype) {
    throw new RangeError("BYOK expected a plain record");
  }
  const descriptors = Object.getOwnPropertyDescriptors(raw);
  const actual = Object.keys(descriptors);
  if(actual.length !== keys.length ||
    keys.some(k => !Object.hasOwn(descriptors,k)) ||
    actual.some(k => !keys.includes(k) || !Object.hasOwn(descriptors[k],"value"))) {
    throw new RangeError("BYOK missing, computed or unsupported field");
  }
  return raw as Record<string,unknown>;
}

/** This accepts a key as an ephemeral input, not as a persisted configuration. */
export function validateByokConnectInput(raw: unknown):ByokConnectInput {
  const input = plainRecord(raw,["provider","model","apiKey"]);
  if(input.provider !== "gemini" || input.model !== "gemini-3.5-flash-lite") {
    throw new RangeError("BYOK provider or model not allowlisted");
  }
  const apiKey=input.apiKey;
  if(typeof apiKey !== "string" ||
    apiKey.length < BYOK_POLICY.minSecretLength ||
    apiKey.length > BYOK_POLICY.maxSecretLength ||
    !SECRET_CHARS.test(apiKey)) {
    throw new RangeError("BYOK invalid credential shape");
  }
  return {provider:"gemini",model:"gemini-3.5-flash-lite",apiKey};
}

/** Topic validation only. Actual model output still goes through AM-A. */
export function validateByokTopic(raw:unknown):string {
  if(typeof raw !== "string" || raw.trim() !== raw || raw.length < 8 ||
    raw.length > BYOK_POLICY.maxTopicLength || TOPIC_UNSAFE.test(raw)) {
    throw new RangeError("BYOK invalid topic");
  }
  return raw;
}

export function byokSessionState(record:ByokSessionClock, nowMs:number):ByokSessionState {
  if(!Number.isSafeInteger(nowMs) || nowMs<0 ||
    !Number.isSafeInteger(record.createdAtMs) || record.createdAtMs<0 ||
    !Number.isSafeInteger(record.lastUsedAtMs) ||
    record.lastUsedAtMs<record.createdAtMs || record.lastUsedAtMs>nowMs ||
    nowMs<record.createdAtMs ||
    !Number.isSafeInteger(record.generationsUsed) || record.generationsUsed<0) {
    throw new RangeError("BYOK invalid session clock or counters");
  }
  if(nowMs-record.createdAtMs >= BYOK_POLICY.absoluteLifetimeMs) return "absolute-expired";
  if(nowMs-record.lastUsedAtMs >= BYOK_POLICY.idleLifetimeMs) return "idle-expired";
  if(record.generationsUsed >= BYOK_POLICY.maxGenerationsPerSession) return "exhausted";
  return "active";
}

export interface ByokCookieSettings {
  readonly name: typeof BYOK_POLICY.cookieName;
  readonly httpOnly: true;
  readonly secure: true;
  readonly sameSite: "strict";
  readonly path: "/";
}

/** Cookie must be issued only via TLS, by a real server-side route in R4B. */
export const BYOK_COOKIE:ByokCookieSettings = Object.freeze({
  name:"__Host-dot-byok",httpOnly:true,secure:true,sameSite:"strict",path:"/",
});

/** Future connecting/disconnecting/generation requests all require origin checks. */
export function assertByokSameOrigin(origin:string|null, expectedOrigin:string, fetchSite:string|null):void {
  let expected:URL;
  try {expected=new URL(expectedOrigin);}
  catch {throw new RangeError("BYOK invalid trusted application origin");}
  if(expected.protocol!=="https:" || expected.username || expected.password ||
    expected.pathname!=="/" || expected.search || expected.hash ||
    expected.origin!==expectedOrigin || expected.hostname==="") {
    throw new RangeError("BYOK trusted application origin must use HTTPS");
  }
  if(origin!==expected.origin || (fetchSite!==null && fetchSite!=="same-origin")) {
    throw new RangeError("BYOK cross-origin request denied");
  }
}
