import { NextResponse, type NextRequest } from "next/server";
import { denyDotPreviewInProduction } from "./lib/v1PrivateHostRoutePolicy";
import { denyDotReservedByokPath } from "./lib/dotByokRouteReservation";

/**
 * Next.js 16 Proxy: deny internal development preview pages in production.
 *
 * This does NOT authenticate public visitors or permit BYOK credentials.
 * Private beta access is separately controlled by host deployment protection.
 * Every future sensitive API must independently verify user identity.
 */
export function proxy(request:NextRequest) {
  // Fail closed before routing. No BYOK handler is authorized in this release.
  if(denyDotReservedByokPath(request.nextUrl.pathname)) {
    return new NextResponse("Not Found",{
      status:404,
      headers:{
        "Cache-Control":"no-store, max-age=0",
        "X-Content-Type-Options":"nosniff",
      },
    });
  }
  if(denyDotPreviewInProduction(request.nextUrl.pathname,process.env.NODE_ENV??"")) {
    return new NextResponse("Not Found",{
      status:404,
      headers:{
        "Cache-Control":"no-store, max-age=0",
        "X-Content-Type-Options":"nosniff",
      },
    });
  }
  return NextResponse.next();
}

/** Intercept before any static/SSR page or route handler is served. */
export const config={matcher:"/:path*"};
