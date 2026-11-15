import DotMeshHome from "@/components/DotMeshHome";
import StudentInfographic from "@/components/StudentInfographic";
import {
  AlInfographicPageSelector,type AlInfographicSelectorProps,
} from "@/components/AlInfographicPageSelector";
import "./al-infographic.css";

/**
 * G5.6 shares the explicit DOT Particles / DOT Mesh selector across
 * the homepage and Infographic entry, while retaining the indexed engine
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
