import {handleDotMeshG52Http} from "@/lib/dotMeshG52Http";

/**
 * Separate, disabled-by-default Gemini ANIMATION PLAN pilot.
 * Requires the user to explicitly consent to each model call. No
 * production endpoint, public Explore routing, or BYOK integration.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";
function config(){
  return {
    enabled:process.env.DOT_ALIVE_AI_LOCAL_ENABLED==="true"&&
      process.env.DOT_MESH_G52_LOCAL_ENABLED==="true",
    isDevelopment:process.env.NODE_ENV==="development",
    apiKey:process.env.GEMINI_API_KEY,
    model:process.env.DOT_MESH_G52_GEMINI_MODEL||
      process.env.DOT_MESH_G5_GEMINI_MODEL||
      process.env.DOT_ALIVE_GEMINI_MODEL||
      "gemini-3.5-flash-lite",
  };
}
export async function GET(request:Request):Promise<Response>{
  return handleDotMeshG52Http(request,config());
}
export async function POST(request:Request):Promise<Response>{
  return handleDotMeshG52Http(request,config());
}
