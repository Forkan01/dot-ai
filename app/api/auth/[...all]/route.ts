import type { NextRequest } from "next/server";
import { dotLocalGoogleAuthStatus } from "@/lib/dotLocalGoogleAuthGate";

/**
 * Local-development-only Google OAuth. Even a valid production environment
 * configuration is denied; private beta deployment requires a later review.
 *
 * Does not install /api/byok/*, accept Gemini keys, or use Upstash.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DISABLED_HEADERS={
  "Cache-Control":"no-store, max-age=0",
  "X-Content-Type-Options":"nosniff",
  "Vary":"Origin, Cookie",
} as const;

async function dispatch(request:NextRequest,method:"GET"|"POST"):Promise<Response> {
  if(request.method!==method) {
    return Response.json({error:"Method not allowed"},{status:405,headers:DISABLED_HEADERS});
  }
  if(!dotLocalGoogleAuthStatus().ready) {
    return Response.json(
      {error:"DOT Google authentication is disabled or unconfigured"},
      {status:503,headers:DISABLED_HEADERS},
    );
  }
  try {
    // Lazy initialization: disabled production builds never instantiate
    // Better Auth or open a database pool.
    const [{auth},{toNextJsHandler}] = await Promise.all([
      import("@/lib/auth"),
      import("better-auth/next-js"),
    ]);
    const handler=toNextJsHandler(auth);
    return method==="GET"?handler.GET(request):handler.POST(request);
  } catch {
    // Never reflect database credentials, provider secrets or stack traces.
    return Response.json(
      {error:"DOT authentication temporarily unavailable"},
      {status:503,headers:DISABLED_HEADERS},
    );
  }
}

export async function GET(request:NextRequest):Promise<Response> {
  return dispatch(request,"GET");
}
export async function POST(request:NextRequest):Promise<Response> {
  return dispatch(request,"POST");
}
