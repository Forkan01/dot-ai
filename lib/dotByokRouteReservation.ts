/**
 * Reserved BYOK URL path policy.
 * This does not enable credential intake or deploy a new endpoint.
 */
export const DOT_BYOK_HTTP_ROUTE_FAMILY_ENABLED = false as const;

export function denyDotReservedByokPath(pathname: unknown): boolean {
  if (typeof pathname !== "string" || pathname.length > 2048 ||
      !pathname.startsWith("/")) return true;
  let path = pathname;
  try {
    for (let i = 0; i < 4; i++) {
      const decoded = decodeURIComponent(path);
      if (decoded === path) break;
      path = decoded;
    }
  } catch {
    return true;
  }
  path = path.replaceAll(String.fromCharCode(92), "/").toLowerCase();
  // Deeper encodings are ambiguous and should not pass a security guard.
  if (path.includes("%")) return true;
  while (path.includes("//")) path = path.replaceAll("//", "/");
  return path === "/api/byok" || path.startsWith("/api/byok/");
}
