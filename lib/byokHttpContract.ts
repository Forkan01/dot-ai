import {
  BYOK_COOKIE, BYOK_POLICY, assertByokSameOrigin,
  byokSessionState, validateByokConnectInput,
} from "./byokPolicy";
import {
  BYOK_MASTER_KEY_BYTES, byokRemainingTtlSeconds,
  createByokEncryptedSession, hashByokSessionToken,
} from "./byokSessionCrypto";
import type { ByokEncryptedSessionStore } from "./byokStoreContract";

/**
 * R4B-2: backend-only, DEPENDENCY-INJECTED HTTP handler contracts.
 *
 * NO Next.js /api/byok route calls these handlers in this checkpoint.
 * DO NOT install public routes without real hosting identity, a persistent
 * global rate limiter, trusted TLS origin, encrypted Redis session store,
 * secret-manager key, and production integration tests.
 * No Gemini or other provider request is possible through these handlers.
 */

type ByokAction = "connect" | "status" | "disconnect";
export interface ByokHttpDependencies {
  readonly enabled: boolean;
  /** Origin from trusted server configuration, never request headers. */
  readonly trustedOrigin: string;
  readonly masterKey: Uint8Array;
  readonly store: ByokEncryptedSessionStore;
  /** MUST validate an authenticated identity via server-side session. */
  readonly authorize: (request:Request)=>Promise<boolean>;
  /** MUST atomically enforce account- and network-level abuse throttling. */
  readonly rateLimit: (request:Request,action:ByokAction)=>Promise<boolean>;
  readonly clock?:()=>number;
}

const MAX_CONNECT_BYTES=1024;
const COOKIE_NAME=BYOK_COOKIE.name;
const COMMON_HEADERS={
  "Cache-Control":"no-store, max-age=0",
  "Pragma":"no-cache",
  "X-Content-Type-Options":"nosniff",
  "Cross-Origin-Resource-Policy":"same-origin",
  "Vary":"Origin, Sec-Fetch-Site, Cookie",
} as const;

function respond(status:number,payload:Record<string,unknown>,cookie?:string):Response {
  const headers=new Headers(COMMON_HEADERS);
  if(cookie) headers.set("Set-Cookie",cookie);
  return Response.json(payload,{status,headers});
}

function cookieClear():string {
  return COOKIE_NAME+"=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}
function cookieIssue(token:string):string {
  return COOKIE_NAME+"="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict";
}

/** Only one exactly named cookie may exist; reject duplicates and malformed. */
function parseSessionCookie(request:Request):string|null {
  const header=request.headers.get("cookie");
  if(!header || header.length>4096) return null;
  let found:string|null=null;
  for(const pair of header.split(";")){
    const raw=pair.trim();
    const equals=raw.indexOf("=");
    if(equals<=0) continue;
    if(raw.slice(0,equals)!==COOKIE_NAME) continue;
    if(found!==null) return null;
    const token=raw.slice(equals+1);
    if(!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
    found=token;
  }
  return found;
}

function assertConfig(deps:ByokHttpDependencies):void {
  if(!deps || deps.enabled!==true || !(deps.masterKey instanceof Uint8Array) ||
    deps.masterKey.length!==BYOK_MASTER_KEY_BYTES ||
    !deps.store || typeof deps.store.create!=="function" ||
    typeof deps.store.read!=="function" || typeof deps.store.revoke!=="function" ||
    typeof deps.authorize!=="function" || typeof deps.rateLimit!=="function" ||
    typeof deps.trustedOrigin!=="string") {
    throw new Error("BYOK backend disabled or unconfigured");
  }
  // Validate the backend's configured origin without trusting the incoming URL.
  assertByokSameOrigin(deps.trustedOrigin,deps.trustedOrigin,"same-origin");
}

function assertTarget(request:Request,origin:string,action:ByokAction):void {
  const url=new URL(request.url);
  if(url.origin!==origin || url.pathname!=="/api/byok/"+action ||
    url.search!=="" || url.hash!=="" || url.username || url.password ||
    request.headers.get("host")!==url.host) {
    throw new RangeError("BYOK request target rejected");
  }
  const forwardedHost=request.headers.get("x-forwarded-host");
  const forwardedProto=request.headers.get("x-forwarded-proto");
  if((forwardedHost!==null&&forwardedHost!==url.host) ||
    (forwardedProto!==null&&forwardedProto!=="https")) {
    throw new RangeError("BYOK untrusted proxy target");
  }
  const originHeader=request.headers.get("origin");
  const fetchSite=request.headers.get("sec-fetch-site");
  if(action!=="status") {
    assertByokSameOrigin(originHeader,origin,fetchSite);
  } else {
    // GET status is not expected to include Origin. Same-origin Fetch
    // Metadata is required. Do not enable CORS for this endpoint.
    if(originHeader!==null && originHeader!==origin)throw new RangeError("BYOK origin rejected");
    if(fetchSite!=="same-origin")throw new RangeError("BYOK fetch metadata rejected");
  }
}

async function gate(request:Request,deps:ByokHttpDependencies,action:ByokAction):Promise<number> {
  if(!deps?.enabled) return 403;
  try {
    assertConfig(deps);
    assertTarget(request,deps.trustedOrigin,action);
    if(!await deps.authorize(request)) return 403;
    if(!await deps.rateLimit(request,action)) return 429;
    return 200;
  } catch {
    return 403;
  }
}

async function readBoundedBody(request:Request):Promise<string> {
  const size=request.headers.get("content-length");
  if(size!==null && (!/^\d{1,4}$/.test(size) || Number(size)>MAX_CONNECT_BYTES))
    throw new RangeError("BYOK request too large");
  const stream=request.body;
  if(!stream)throw new RangeError("BYOK missing body");
  const reader=stream.getReader();
  const parts:Uint8Array[]=[];
  let used=0;
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      used+=value.byteLength;
      if(used>MAX_CONNECT_BYTES){
        await reader.cancel().catch(()=>undefined);
        throw new RangeError("BYOK request too large");
      }
      parts.push(value);
    }
  } finally {reader.releaseLock();}
  if(used===0)throw new RangeError("BYOK empty request");
  const data=new Uint8Array(used);
  let offset=0;
  for(const part of parts){data.set(part,offset);offset+=part.byteLength;}
  return new TextDecoder("utf-8",{fatal:true}).decode(data);
}

function clock(deps:ByokHttpDependencies):number {
  const now=deps.clock?deps.clock():Date.now();
  if(!Number.isSafeInteger(now) || now<0)throw new RangeError("BYOK invalid clock");
  return now;
}

/** Session is created only after auth + throttle + strict origin + body checks. */
export async function handleByokConnect(
  request:Request,deps:ByokHttpDependencies,
):Promise<Response> {
  if(request.method!=="POST")return respond(405,{error:"POST required"});
  const allowed=await gate(request,deps,"connect");
  if(allowed!==200)return respond(allowed,{error:"BYOK connection unavailable"});
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")
    return respond(415,{error:"JSON content required"});
  if(parseSessionCookie(request)!==null)
    return respond(409,{error:"Disconnect the existing session before reconnecting"});
  let input:ReturnType<typeof validateByokConnectInput>;
  try {
    input=validateByokConnectInput(JSON.parse(await readBoundedBody(request)) as unknown);
  } catch {
    return respond(400,{error:"Invalid BYOK connection request"});
  }
  try {
    const now=clock(deps);
    const issued=createByokEncryptedSession(input,deps.masterKey,now);
    const ttl=byokRemainingTtlSeconds(now,now);
    if(!await deps.store.create(issued.record,ttl))
      return respond(503,{error:"BYOK connection unavailable"});
    return respond(201,{
      connected:true,
      provider:issued.record.provider,
      model:issued.record.model,
      // This confirms local encrypted storage, NOT Gemini validity/free tier.
      credentialVerified:false,
      expiresAtMs:now+BYOK_POLICY.absoluteLifetimeMs,
      idleTimeoutSeconds:BYOK_POLICY.idleLifetimeMs/1000,
      attemptsRemaining:BYOK_POLICY.maxGenerationsPerSession,
    },cookieIssue(issued.token));
  } catch {
    return respond(503,{error:"BYOK connection unavailable"});
  }
}

/** GET status never decrypts or returns provider credentials. */
export async function handleByokStatus(
  request:Request,deps:ByokHttpDependencies,
):Promise<Response> {
  if(request.method!=="GET")return respond(405,{error:"GET required"});
  const allowed=await gate(request,deps,"status");
  if(allowed!==200)return respond(allowed,{error:"BYOK status unavailable"});
  const token=parseSessionCookie(request);
  if(!token)return respond(200,{connected:false});
  try {
    const now=clock(deps);
    const record=await deps.store.read(hashByokSessionToken(token),now);
    if(!record)return respond(200,{connected:false},cookieClear());
    const state=byokSessionState(record,now);
    if(state!=="active" && state!=="exhausted")
      return respond(200,{connected:false},cookieClear());
    return respond(200,{
      connected:true,
      provider:record.provider,
      model:record.model,
      credentialVerified:false,
      // This value is bounded by both remaining idle and absolute lifetime.
      remainingSeconds:Math.max(0,Math.floor(Math.min(
        BYOK_POLICY.absoluteLifetimeMs-(now-record.createdAtMs),
        BYOK_POLICY.idleLifetimeMs-(now-record.lastUsedAtMs),
      )/1000)),
      attemptsRemaining:Math.max(0,BYOK_POLICY.maxGenerationsPerSession-record.generationsUsed),
    });
  } catch {
    return respond(503,{error:"BYOK status unavailable"});
  }
}

/** Server-side revocation is required before claiming disconnect success. */
export async function handleByokDisconnect(
  request:Request,deps:ByokHttpDependencies,
):Promise<Response> {
  if(request.method!=="POST")return respond(405,{error:"POST required"});
  const allowed=await gate(request,deps,"disconnect");
  if(allowed!==200)return respond(allowed,{error:"BYOK disconnect unavailable"});
  const token=parseSessionCookie(request);
  if(!token)return respond(200,{connected:false},cookieClear());
  try {
    await deps.store.revoke(hashByokSessionToken(token));
    return respond(200,{connected:false},cookieClear());
  } catch {
    // Do not claim revocation when storage is unavailable.
    return respond(503,{error:"BYOK disconnect unavailable"});
  }
}

export const BYOK_HTTP_ROUTES_INSTALLED=false as const;
