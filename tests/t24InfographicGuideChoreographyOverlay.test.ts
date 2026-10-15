import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicOverlay from "@/components/InfographicOverlay";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import { sampleInfographicGuideChoreography } from "@/lib/infographicGuideChoreography";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";

const W=800, H=600;
function sampled(guideMs=1350,reducedMotion=false) {
  const layer=createEditableInfographicDemoLayer();
  const scene=createInfographicLiveFrame(2000,W,H).scene;
  const guide=createInfographicDemoGuide(layer,scene);
  if(!guide)throw new Error("Missing known guide");
  return sampleInfographicGuideChoreography(
    guide,layer,scene,W,H,guideMs,reducedMotion
  );
}
function render(guideMs=1350,reducedMotion=false) {
  const frame=sampled(guideMs,reducedMotion);
  const html=renderToStaticMarkup(createElement(InfographicOverlay,{
    presentation:frame.guideFrame.presentation,
    focusNodeIds:frame.guideFrame.focusNodeIds,
    nodeOpacities:frame.nodeOpacities,
    focusStrength:frame.focusStrength,
  }));
  return {frame,html};
}
function element(markup:string,id:string):string {
  return markup.match(new RegExp("<[^>]+data-node-id=\""+id+"\"[^>]*>"))?.[0]??"";
}

describe("T24-R3-B1 RED — accessible per-node DOM composition",()=>{
  it("keeps retained heading and caption fully visible during the motion reveal",()=>{
    const {html}=render();
    expect(element(html,"lesson-heading")).toContain("opacity:1");
    expect(element(html,"scope-note")).toContain("opacity:1");
  });

  it("fades only the newly introduced explanation text and Earth label",()=>{
    const {html}=render();
    expect(element(html,"motion-note")).toContain("opacity:0.75");
    expect(element(html,"earth-ref")).toContain("opacity:0.75");
  });

  it("fades the panel separately from the unchanged heading",()=>{
    const {html}=render();
    expect(element(html,"lesson-panel")).toContain("opacity:0.75");
    expect(element(html,"lesson-heading")).toContain("opacity:1");
  });

  it("renders a fully visible motion step after the ease-out reveal is complete",()=>{
    const {html}=render(1500);
    for(const id of ["lesson-heading","lesson-panel","motion-note","earth-ref","scope-note"]){
      expect(element(html,id)).toContain("opacity:1");
    }
  });

  it("honors reduced-motion output immediately without hiding any semantic element",()=>{
    const {html}=render(1200,true);
    for(const id of ["lesson-heading","lesson-panel","motion-note","earth-ref","scope-note"]){
      expect(element(html,id)).toContain("opacity:1");
    }
  });

  it("exposes nonflashing focus strength on focused nodes only",()=>{
    const {html}=render(1350);
    expect(element(html,"motion-note")).toContain('data-guide-focus="true"');
    expect(element(html,"motion-note")).toContain('data-guide-focus-strength="0.9"');
    expect(element(html,"earth-ref")).toContain('data-guide-focus-strength="0.9"');
    expect(element(html,"lesson-heading")).not.toContain("data-guide-focus-strength");
  });

  it("keeps the source reading order, content and accessible relationship metadata",()=>{
    const {html}=render();
    const ids=["lesson-heading","lesson-panel","motion-note","earth-ref","scope-note"];
    for(let i=0;i<ids.length-1;i++){
      expect(html.indexOf('data-node-id="'+ids[i]+'"'))
        .toBeLessThan(html.indexOf('data-node-id="'+ids[i+1]+'"'));
    }
    expect(html).toContain('aria-label="Concept relationships"');
    expect(html).toContain('data-link-id="motion-explanation"');
    expect(html).toContain("How DOT animates an explanation");
    expect(html).not.toContain("<canvas");
  });

  it("does not add opacity styling to the existing R2 overlay when props are absent",()=>{
    const x=sampled();
    const html=renderToStaticMarkup(createElement(InfographicOverlay,{
      presentation:x.guideFrame.presentation,
      focusNodeIds:x.guideFrame.focusNodeIds,
    }));
    expect(element(html,"motion-note")).not.toContain("opacity:");
    expect(element(html,"earth-ref")).not.toContain("opacity:");
    expect(html).not.toContain("data-guide-focus-strength");
  });

  it("rejects missing, duplicate and unknown node opacity IDs",()=>{
    const x=sampled();
    for(const entries of [
      x.nodeOpacities.slice(1),
      [...x.nodeOpacities,x.nodeOpacities[0]],
      [...x.nodeOpacities,{id:"missing-node",opacity:1}],
    ]){
      expect(()=>renderToStaticMarkup(createElement(InfographicOverlay,{
        presentation:x.guideFrame.presentation,nodeOpacities:entries,
      }))).toThrow(RangeError);
    }
  });

  it("rejects nonfinite or out-of-range opacity and focus intensity",()=>{
    const x=sampled();
    for(const v of [-0.1,1.1,NaN,Infinity]){
      const entries=x.nodeOpacities.map((o,i)=>i===0?{...o,opacity:v}:o);
      expect(()=>renderToStaticMarkup(createElement(InfographicOverlay,{
        presentation:x.guideFrame.presentation,nodeOpacities:entries,
      }))).toThrow(RangeError);
      expect(()=>renderToStaticMarkup(createElement(InfographicOverlay,{
        presentation:x.guideFrame.presentation,focusStrength:v,
      }))).toThrow(RangeError);
    }
  });

  it("does not modify source frames or call any provider while rendering",()=>{
    const x=sampled(), before=JSON.stringify(x);
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      const a=render().html,b=render().html;
      expect(a).toBe(b);
      renderToStaticMarkup(createElement(InfographicOverlay,{
        presentation:x.guideFrame.presentation,
        nodeOpacities:x.nodeOpacities,
        focusStrength:x.focusStrength,
      }));
      expect(JSON.stringify(x)).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
