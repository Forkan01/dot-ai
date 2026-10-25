import type {Metadata} from "next";
import AmVisualPlanningLab from "@/components/AmVisualPlanningLab";

/** Safe opt-in AM experimental route; never changes existing student routes. */
export const metadata:Metadata={
  title:"DOT AI — Safe Visual Plan Review",
  description:"Inspect and approve bounded, semantic AI-shaped DOT visual proposals without applying any scene changes.",
};

export default function AmPreviewPage(){
  return <AmVisualPlanningLab/>;
}
