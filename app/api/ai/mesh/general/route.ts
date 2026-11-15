import {handleDotMeshGeneralHttp} from "@/lib/dotMeshGeneralHttp";

/** Restricted general-topic mesh proposal pilot. NEVER public or automatic. */
export const runtime="nodejs";
export const dynamic="force-dynamic";
const config=()=>({
  enabled:process.env.DOT_ALIVE_AI_LOCAL_ENABLED==="true"&&
    process.env.DOT_MESH_GENERAL_LOCAL_ENABLED==="true",
  development:process.env.NODE_ENV==="development",
  apiKey:process.env.GEMINI_API_KEY,
  model:process.env.DOT_MESH_GENERAL_GEMINI_MODEL||
    process.env.DOT_MESH_G53_GEMINI_MODEL||
    process.env.DOT_ALIVE_GEMINI_MODEL||
    "gemini-3.5-flash-lite",
});
export async function GET(request:Request):Promise<Response>{
  return handleDotMeshGeneralHttp(request,config());
}
export async function POST(request:Request):Promise<Response>{
  return handleDotMeshGeneralHttp(request,config());
}
