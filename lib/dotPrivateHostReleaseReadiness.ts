/**
 * R4B-6C8 — pure, non-authoritative reviewer checklist for a Vercel private
 * hosting proposal. Nothing here activates Google OAuth in production,
 * grants an HTTP request access, or allows BYOK credentials.
 *
 * The booleans below MUST be backed by independent operator evidence.
 * Caller claims alone are not technical proof of deployment protection.
 * The output is a planning/checklist artifact, never a runtime auth gate.
 */

export type DotPrivateHostReviewIssue =
  | "UNSUPPORTED_HOST"
  | "INVALID_HTTPS_ORIGIN"
  | "PROTECTION_SCOPE_MISMATCH"
  | "PROTECTION_NOT_VERIFIED"
  | "BYPASS_PATHS_NOT_REVIEWED"
  | "TRUSTED_NETWORK_SOURCE_UNVERIFIED"
  | "SERVER_SECRETS_UNVERIFIED"
  | "AUTH_SESSION_PRODUCTION_UNVERIFIED"
  | "REDIS_ISOLATION_UNVERIFIED";

export interface DotPrivateHostReviewInput {
  readonly hostingProvider:unknown;
  readonly trustedOrigin:unknown;
  readonly trialScope:unknown;
  readonly deploymentProtectionScope:unknown;
  readonly protectionVerified:unknown;
  readonly bypassPathsReviewed:unknown;
  readonly trustedNetworkSourceVerified:unknown;
  readonly independentSecretManagerKeysVerified:unknown;
  readonly productionAuthDatabaseSessionVerified:unknown;
  readonly dedicatedProductionRedisVerified:unknown;
}

export interface DotPrivateHostReviewResult {
  readonly declaredReviewChecksComplete:boolean;
  readonly issues:readonly DotPrivateHostReviewIssue[];
  readonly byokRoutesEnabled:false;
  readonly geminiDispatchEnabled:false;
  readonly productionGoogleAuthEnabled:false;
}

function validHttpsOrigin(raw:unknown):boolean {
  if(typeof raw!=="string" || raw.length<12 || raw.length>255)return false;
  try {
    const url=new URL(raw);
    return url.protocol==="https:" && url.origin===raw &&
      url.hostname!=="" && url.port==="" &&
      url.pathname==="/" && !url.username && !url.password &&
      !url.search && !url.hash &&
      !["localhost","127.0.0.1","0.0.0.0","[::1]"].includes(url.hostname) &&
      !url.hostname.endsWith(".localhost") &&
      !url.hostname.endsWith(".invalid");
  }catch{return false;}
}

/**
 * Only supports Vercel's explicitly REVIEWED deployment-scope options.
 *
 * Standard protection can be used for protected PREVIEW deployments, but
 * doesn't protect an ordinary custom production domain. Production hosting
 * must have independently confirmed All Deployments protection.
 */
export function reviewDotPrivateHost(
  input:DotPrivateHostReviewInput,
):DotPrivateHostReviewResult {
  const issues:DotPrivateHostReviewIssue[]=[];
  if(input?.hostingProvider!=="vercel")issues.push("UNSUPPORTED_HOST");
  if(!validHttpsOrigin(input?.trustedOrigin))issues.push("INVALID_HTTPS_ORIGIN");
  const scopeMatches=
    (input?.trialScope==="preview-only" &&
      (input?.deploymentProtectionScope==="standard" ||
       input?.deploymentProtectionScope==="all-deployments")) ||
    (input?.trialScope==="production" &&
       input?.deploymentProtectionScope==="all-deployments");
  if(!scopeMatches)issues.push("PROTECTION_SCOPE_MISMATCH");
  if(input?.protectionVerified!==true)issues.push("PROTECTION_NOT_VERIFIED");
  if(input?.bypassPathsReviewed!==true)issues.push("BYPASS_PATHS_NOT_REVIEWED");
  if(input?.trustedNetworkSourceVerified!==true)
    issues.push("TRUSTED_NETWORK_SOURCE_UNVERIFIED");
  if(input?.independentSecretManagerKeysVerified!==true)
    issues.push("SERVER_SECRETS_UNVERIFIED");
  if(input?.productionAuthDatabaseSessionVerified!==true)
    issues.push("AUTH_SESSION_PRODUCTION_UNVERIFIED");
  if(input?.dedicatedProductionRedisVerified!==true)
    issues.push("REDIS_ISOLATION_UNVERIFIED");
  return Object.freeze({
    declaredReviewChecksComplete:issues.length===0,
    issues:Object.freeze(issues),
    byokRoutesEnabled:false as const,
    geminiDispatchEnabled:false as const,
    productionGoogleAuthEnabled:false as const,
  });
}
