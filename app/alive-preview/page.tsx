import DotAlivePreview from "@/components/DotAlivePreview";
import DotMeshHome from "@/components/DotMeshHome";

/**
 * G5.6: isolated preview defaults to the dual-engine homepage.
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
