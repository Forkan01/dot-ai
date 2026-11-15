import DotMeshHome from "@/components/DotMeshHome";
import StudentHome from "@/components/StudentHome";
import DotAlivePreview from "@/components/DotAlivePreview";
import {dotAliveHomeMode} from "@/lib/dotAliveHomeRelease";

/**
 * Mesh-first main page. The old DOT particle animation pipeline and
 * aquarium renderer are NOT mounted on "/" by default.
 *
 * Explicit emergency rollback only:
 *   DOT_MESH_HOME_ENABLED=false
 * reopens the previously established home release resolver.
 * Never enables a Gemini API endpoint or bypasses preview policy.
 */
export default function Home(){
  if(process.env.DOT_MESH_HOME_ENABLED!=="false"){
    return <DotMeshHome/>;
  }
  const oldMode=dotAliveHomeMode(
    process.env.NODE_ENV??"",
    process.env.DOT_ALIVE_HOME_ENABLED,
  );
  return oldMode==="alive"
    ?<DotAlivePreview mode="home"/>
    :<StudentHome/>;
}
