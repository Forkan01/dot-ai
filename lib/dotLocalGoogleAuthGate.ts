import {
  checkDotGoogleAuthReadiness,
  type DotGoogleAuthReadiness,
} from "./dotGoogleAuthReadiness";

/**
 * R4B6C2 local-only runtime gate. Production login is intentionally OFF.
 * Uses only server environment data; never receives browser input.
 */
export function dotLocalGoogleAuthStatus(
  env:NodeJS.ProcessEnv=process.env,
):DotGoogleAuthReadiness {
  return checkDotGoogleAuthReadiness({
    enabled:env.NODE_ENV==="development" &&
      env.DOT_GOOGLE_AUTH_ENABLED==="true",
    environment:env.NODE_ENV,
    baseUrl:env.BETTER_AUTH_URL,
    authSecret:env.BETTER_AUTH_SECRET,
    googleClientId:env.GOOGLE_CLIENT_ID,
    googleClientSecret:env.GOOGLE_CLIENT_SECRET,
    databaseUrl:env.DATABASE_URL,
  });
}

export function isDotLocalGoogleAuthEnabled(env:NodeJS.ProcessEnv=process.env):boolean {
  return dotLocalGoogleAuthStatus(env).ready;
}

/** Explicitly cannot be enabled by a production environment flag. */
export const DOT_GOOGLE_AUTH_PRODUCTION_ENABLED=false as const;
