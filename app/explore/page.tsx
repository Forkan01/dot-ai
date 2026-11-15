import DotMeshHome from "@/components/DotMeshHome";
import {
  AkClassicExplore,AkExplorePageSelector,
  type AkExploreSelectorProps,
} from "@/components/AkExplorePageSelector";
import "./ak-explore.css";

/** Mesh-only is the default user-facing Explore route in G5.5.
 * NODE_ENV=test preserves the legacy SSR test tree; setting the
 * explicit rollback DOT_MESH_ALL_ROUTES_ENABLED=false restores
 * historical Explore while the migration is evaluated.
 */
const meshActive=()=>{
  const value=process.env.DOT_MESH_ALL_ROUTES_ENABLED;
  return value==="true"||
    (value!=="false"&&process.env.NODE_ENV!=="test");
};
async function MeshExploreRoute({
  searchParams,
}:AkExploreSelectorProps){
  const params=await searchParams as {
    readonly topic?:string|string[];
  };
  const question=params.topic==="sun-earth-motion"
    ?"How does Earth orbit the Sun?"
    :params.topic==="circuit-components"
      ?"How does a simple electric circuit work?"
      :params.topic==="photosynthesis"
        ?"How does photosynthesis work?"
        :params.topic==="water-cycle"
          ?"How does the water cycle work?"
          :undefined;
  return <DotMeshHome initialQuestion={question}/>;
}
export default function ExplorePage({
  searchParams,
}:Partial<AkExploreSelectorProps>={}){
  if(meshActive()){
    return searchParams
      ?<MeshExploreRoute searchParams={searchParams}/>
      :<DotMeshHome/>;
  }
  return searchParams
    ?<AkExplorePageSelector searchParams={searchParams}/>
    :<AkClassicExplore/>;
}
