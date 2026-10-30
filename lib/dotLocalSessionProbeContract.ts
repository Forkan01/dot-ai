/**
 * R4B-6C5 — localhost-only, read-only session status probe.
 *
 * Reports a single boolean. This is an observation tool, NOT an auth
 * mechanism for BYOK operations. The injected verifier must query the
 * authoritative server-side Better Auth session on every call.
 *
 * Neither tokens, account identifiers, email nor expiry timestamps are
 * returned to the browser.
 */
export interface DotLocalSessionProbeConfig {
  readonly enabled:boolean;
  readonly trustedOrigin:string;
  readonly verify:(request:Request)=>Promise<boolean>;
}

const PROBE_PATH="/api/auth/session-check";
const HEADERS={
  "Cache-Control":"no-store, max-age=0",
  "Pragma":"no-cache",
  "X-Content-Type-Options":"nosniff",
  "Cross-Origin-Resource-Policy":"same-origin",
  "Vary":"Cookie",
} as const;

function unavailable():Response {
  return new Response(null,{status:404,headers:HEADERS});
}

export async function handleDotLocalSessionProbe(
  request:Request,config:DotLocalSessionProbeConfig,
):Promise<Response> {
  // Fail closed before invoking auth or touching the database.
  if(!config?.enabled || typeof config.verify!=="function" ||
    config.trustedOrigin!=="http://localhost:3000" ||
    request.method!=="GET")return unavailable();

  try {
    const target=new URL(request.url);
    if(target.origin!==config.trustedOrigin ||
      target.pathname!==PROBE_PATH ||
      target.search!=="" || target.hash!=="" ||
      target.username!=="" || target.password!=="" ||
      request.headers.get("host")!==target.host) {
      return unavailable();
    }
  }catch{return unavailable();}

  try {
    const authenticated=await config.verify(request);
    return Response.json({authenticated:authenticated===true},{
      status:200,headers:HEADERS,
    });
  }catch{
    // Database outages and malformed cookies must never grant access or
    // leak database credentials, cookie text, or server exception messages.
    return Response.json({authenticated:false},{
      status:200,headers:HEADERS,
    });
  }
}

export const DOT_SESSION_PROBE_PRODUCTION_ENABLED=false as const;
