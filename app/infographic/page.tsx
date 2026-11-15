import DotMeshHome from "@/components/DotMeshHome";
import StudentInfographic from "@/components/StudentInfographic";
import {
  AlInfographicPageSelector,type AlInfographicSelectorProps,
} from "@/components/AlInfographicPageSelector";
import "./al-infographic.css";

/**
 * Stage-based mesh visual explanations become the default Infographic
 * entry in G5.5, sharing exactly the same indexed geometry engine
 * and verified topic handling as main Explore. The legacy infographic
 * remains solely as an explicit rollback/test fixture.
 */
const meshActive=()=>{
  const value=process.env.DOT_MESH_ALL_ROUTES_ENABLED;
  return value==="true"||
    (value!=="false"&&process.env.NODE_ENV!=="test");
};
async function MeshInfographicRoute({
  searchParams,
}:AlInfographicSelectorProps){
  const p=await searchParams as {
    readonly topic?:string|string[];
  };
  const question=p.topic==="sun-earth-motion"
    ?"How does Earth orbit the Sun?"
    :p.topic==="circuit-components"
      ?"How does a simple electric circuit work?"
      :p.topic==="photosynthesis"
        ?"How does photosynthesis work?"
        :p.topic==="water-cycle"
          ?"How does the water cycle work?"
          :undefined;
  return <DotMeshHome initialQuestion={question}/>;
}
export default function InfographicPage({
  searchParams,
}:Partial<AlInfographicSelectorProps>={}){
  if(meshActive()){
    return searchParams
      ?<MeshInfographicRoute searchParams={searchParams}/>
      :<DotMeshHome/>;
  }
  return searchParams
    ?<AlInfographicPageSelector searchParams={searchParams}/>
    :<StudentInfographic/>;
}
