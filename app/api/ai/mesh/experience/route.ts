import {handleDotMeshG53Http} from "@/lib/dotMeshG53Http";

/**
 * G5.3 unified geometry + animation generation pilot.
 * OFF by default, local development only, separate from G5/G5.2,
 * public Explore, homepage and BYOK endpoints.
 */
export const runtime="nodejs";
export const dynamic="force-dynamic";

function config(){
  return {
    enabled:process.env.DOT_ALIVE_AI_LOCAL_ENABLED==="true"&&
      process.env.DOT_MESH_G53_LOCAL_ENABLED==="true",
    isDevelopment:process.env.NODE_ENV==="development",
    apiKey:process.env.GEMINI_API_KEY,
    model:process.env.DOT_MESH_G53_GEMINI_MODEL||
      process.env.DOT_MESH_G52_GEMINI_MODEL||
      process.env.DOT_MESH_G5_GEMINI_MODEL||
      process.env.DOT_ALIVE_GEMINI_MODEL||
      "gemini-3.5-flash-lite",
  };
}
export async function GET(request:Request):Promise<Response>{
  return handleDotMeshG53Http(request,config());
}
export async function POST(request:Request):Promise<Response>{
  return handleDotMeshG53Http(request,config());
}
