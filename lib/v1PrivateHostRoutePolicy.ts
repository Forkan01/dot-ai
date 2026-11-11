/**
 * V1-R4B6A: simple, framework-independent release surface policy.
 *
 * The internal preview routes are test harnesses, not the student product.
 * Deny them in production even when an app is publicly reachable. This is
 * defense in depth; private host deployment protection is still required.
 */
export const DOT_INTERNAL_PREVIEW_ROUTES = Object.freeze([
  "/ac-preview",
  "/ad-preview",
  "/ae-preview",
  "/af-preview",
  "/ag-preview",
  "/ah-preview",
  "/ai-preview",
  "/aj-preview",
  "/am-preview",
  "/am-c3-preview",
  "/am-c3c-preview",
  "/am-c3d-preview",
  "/alive-preview",
] as const);

/** Matches paths, not query strings. Subpaths also remain inaccessible. */
export function isDotInternalPreviewRoute(pathname:string):boolean {
  if(typeof pathname!=="string" || !pathname.startsWith("/"))return false;
  // Decode safely for defense in depth; production Next.js routing still
  // normalizes URL paths independently.
  let canonical=pathname;
  try {
    for(let i=0;i<2;i++){
      const decoded=decodeURIComponent(canonical);
      if(decoded===canonical)break;
      canonical=decoded;
    }
  }catch{
    // Reject malformed encoded paths rather than attempting to serve them.
    return true;
  }
  const lower=canonical.toLowerCase();
  return DOT_INTERNAL_PREVIEW_ROUTES.some(route=>
    lower===route || lower.startsWith(route+"/"),
  );
}

export function denyDotPreviewInProduction(pathname:string,environment:string):boolean {
  return environment==="production" && isDotInternalPreviewRoute(pathname);
}

/**
 * Do NOT infer that these checks provide website login or BYOK account
 * identity; the real authenticated host provider remains unconfigured.
 */
export const BYOK_PRIVATE_HOST_AUTH_LIVE=false as const;
