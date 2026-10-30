import { betterAuth } from "better-auth";
import { Pool } from "pg";

/**
 * DOT R4B6C2: Better Auth + Neon PostgreSQL, Google OAuth ONLY.
 *
 * The Next.js API handler imports this module lazily AFTER the local-only,
 * server-side readiness gate passes. Do not import it from client modules.
 * The SQL schema is deliberately NOT created automatically.
 *
 * The Better Auth CLI may import this file directly for a user-approved
 * migration on a dedicated development Neon database.
 */
export const auth = betterAuth({
  appName: "DOT AI",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 6_000,
    application_name: "dot-ai-auth-dev",
  }),
  emailAndPassword: { enabled: false },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
      includeGrantedScopes: false,
    },
  },
  session: {
    expiresIn: 12 * 60 * 60,
    updateAge: 60 * 60,
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
});
