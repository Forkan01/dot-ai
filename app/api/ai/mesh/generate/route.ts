import {handleDotMeshG5Http} from "@/lib/dotMeshG5Http";

/**
 * G5 mesh pilot. This endpoint is disabled unless BOTH local-development
 * feature flags and a SERVER-ONLY Gemini key are configured. GET readiness
 * makes no Gemini request; POST can make exactly one with explicit consent.
 *
 * NEVER use NEXT_PUBLIC_* for the key. Existing BYOK and homepage routes
 * are unchanged, and this endpoint is not a public/BYOK provider gateway.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";

function config(){
  return {
    enabled:process.env.DOT_ALIVE_AI_LOCAL_ENABLED==="true" &&
      process.env.DOT_MESH_G5_LOCAL_ENABLED==="true",
    isDevelopment:process.env.NODE_ENV==="development",
    apiKey:process.env.GEMINI_API_KEY,
    model:process.env.DOT_MESH_G5_GEMINI_MODEL||
      process.env.DOT_ALIVE_GEMINI_MODEL||"gemini-3.5-flash-lite",
  };
}
export async function GET(req:Request):Promise<Response>{
  return handleDotMeshG5Http(req,config());
}
export async function POST(req:Request):Promise<Response>{
  return handleDotMeshG5Http(req,config());
}
