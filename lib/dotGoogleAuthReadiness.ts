/**
 * R4B6C1 — dependency-free, server-only Google OAuth readiness preflight.
 *
 * Real Google login is NOT installed by this file. This verifies minimum
 * configuration WITHOUT making a network request or exposing secrets.
 * Use it before wiring a maintained OAuth/session library (Better Auth).
 */
export type DotAuthEnvironment = "development" | "production";
export type DotAuthConfigIssue =
  | "DISABLED"
  | "UNSUPPORTED_ENVIRONMENT"
  | "INVALID_BASE_URL"
  | "HTTPS_REQUIRED"
  | "INVALID_AUTH_SECRET"
  | "INVALID_GOOGLE_CLIENT_ID"
  | "INVALID_GOOGLE_CLIENT_SECRET"
  | "PRIMARY_SQL_DATABASE_REQUIRED";

export interface DotGoogleAuthPreflightInput {
  readonly enabled:unknown;
  readonly environment:unknown;
  readonly baseUrl:unknown;
  readonly authSecret:unknown;
  readonly googleClientId:unknown;
  readonly googleClientSecret:unknown;
  readonly databaseUrl:unknown;
}

export interface DotGoogleAuthReadiness {
  readonly ready:boolean;
  readonly issues:readonly DotAuthConfigIssue[];
  /** Safe to display: no private key, client secret or database password. */
  readonly callbackUrl:string|null;
  readonly primaryDatabaseRequired:true;
  readonly authRoutesInstalled:false;
}

function origin(raw:unknown,environment:DotAuthEnvironment):string|null {
  if(typeof raw!=="string" || raw.length>256)return null;
  try {
    const url=new URL(raw);
    if(url.username || url.password || url.search || url.hash ||
      url.pathname!=="/" || url.origin!==raw.replace(/\/$/,""))return null;
    const isLoopback=url.hostname==="localhost" || url.hostname==="127.0.0.1";
    if(environment==="production" && (url.protocol!=="https:" || isLoopback))return null;
    if(environment==="development" &&
       !(url.protocol==="https:" || (url.protocol==="http:" && isLoopback)))return null;
    if(url.hostname==="0.0.0.0" || url.hostname==="[::]" || url.hostname==="::")return null;
    return url.origin;
  }catch{return null;}
}

function validSqlUrl(raw:unknown,environment:DotAuthEnvironment):boolean {
  if(typeof raw!=="string" || raw.length>4096)return false;
  try {
    const url=new URL(raw);
    if(!["postgres:","postgresql:"].includes(url.protocol) ||
      !url.hostname || !url.username || !url.password ||
      !url.pathname || url.pathname==="/" || url.hash)return false;
    if(environment==="production" && ["localhost","127.0.0.1"].includes(url.hostname))
      return false;
    return true;
  }catch{return false;}
}

function validClientId(raw:unknown):boolean {
  return typeof raw==="string" && raw.length<=256 &&
    /^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(raw);
}

function validSecret(raw:unknown,minLength:number,maxLength:number):boolean {
  return typeof raw==="string" && raw.length>=minLength &&
    raw.length<=maxLength && !/\s/.test(raw);
}

/** Pure check — never read process.env inside this function; callers inject it. */
export function checkDotGoogleAuthReadiness(input:DotGoogleAuthPreflightInput):DotGoogleAuthReadiness {
  const issues:DotAuthConfigIssue[]=[];
  if(input?.enabled!==true)issues.push("DISABLED");
  const supported=input?.environment==="development" || input?.environment==="production";
  if(!supported)issues.push("UNSUPPORTED_ENVIRONMENT");
  const environment:DotAuthEnvironment=supported
    ? input.environment as DotAuthEnvironment : "production";
  const base=origin(input?.baseUrl,environment);
  if(!base) {
    issues.push("INVALID_BASE_URL");
    if(environment==="production" && typeof input?.baseUrl==="string" &&
       input.baseUrl.startsWith("http:"))issues.push("HTTPS_REQUIRED");
  }
  if(!validSecret(input?.authSecret,32,1024))issues.push("INVALID_AUTH_SECRET");
  if(!validClientId(input?.googleClientId))issues.push("INVALID_GOOGLE_CLIENT_ID");
  if(!validSecret(input?.googleClientSecret,12,1024))issues.push("INVALID_GOOGLE_CLIENT_SECRET");
  if(!validSqlUrl(input?.databaseUrl,environment))
    issues.push("PRIMARY_SQL_DATABASE_REQUIRED");
  return Object.freeze({
    ready:issues.length===0,
    issues:Object.freeze(issues),
    // Even a "ready" configuration is NOT a working login; no auth routes
    // have been installed. Do not infer OAuth verification from this result.
    callbackUrl:base?base+"/api/auth/callback/google":null,
    primaryDatabaseRequired:true,
    authRoutesInstalled:false,
  });
}

export const DOT_GOOGLE_OAUTH_LIVE=false as const;
