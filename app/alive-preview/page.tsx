import DotAlivePreview from "@/components/DotAlivePreview";
import DotMeshHome from "@/components/DotMeshHome";

/**
 * G5.5: even the isolated preview defaults to mesh-only visual learning.
 * Historical particle aquarium remains available only through explicit
 * local rollback opt-in or legacy test fixtures. Production preview
 * access is still governed by the independent private route policy.
 */
export default function AlivePreviewPage(){
  if(process.env.NODE_ENV==="test"||
     process.env.DOT_LEGACY_PARTICLE_PREVIEW_ENABLED==="true"){
    return <DotAlivePreview/>;
  }
  return <DotMeshHome/>;
}
