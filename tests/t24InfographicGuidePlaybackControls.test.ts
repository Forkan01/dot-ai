import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import InfographicGuidePlaybackControls from "@/components/InfographicGuidePlaybackControls";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import { createEditableInfographicDemoLayer } from "@/lib/infographicAuthoringDemo";
import { createInfographicLiveFrame } from "@/lib/infographicLiveDemo";
import type { InfographicGuideV1 } from "@/lib/infographicGuidedExplanation";
import type {
  InfographicGuidePlaybackAction,
  InfographicGuidePlaybackState,
} from "@/lib/infographicGuidePlayback";

function guide(): InfographicGuideV1 {
  const candidate=createInfographicDemoGuide(
    createEditableInfographicDemoLayer(),
    createInfographicLiveFrame(0,800,600).scene
  );
  if(!candidate)throw new Error("Missing known lesson");
  return candidate;
}
const manual: InfographicGuidePlaybackState={
  mode:"manual",playing:false,timeMs:0,stepIndex:0,
};
const paused: InfographicGuidePlaybackState={
  mode:"animated",playing:false,timeMs:1500,stepIndex:1,
};
const playing: InfographicGuidePlaybackState={
  mode:"animated",playing:true,timeMs:1500,stepIndex:1,
};
function html(state:InfographicGuidePlaybackState,onAction=vi.fn()) {
  return renderToStaticMarkup(createElement(InfographicGuidePlaybackControls,{
    guide:guide(),state,onAction,
  }));
}
function control(markup:string,label:string){
  return markup.match(new RegExp("<button[^>]*aria-label=\""+label+"\"[^>]*>"))?.[0]??"";
}

describe("T24-R3-B2-A RED — accessible separate teaching playback controls",()=>{
  it("shows an explicit Animate explanation opt-in during manual R2 mode",()=>{
    expect(html(manual)).toContain('aria-label="Animate explanation"');
  });
  it("does not show seek or auto-play controls before animation is explicitly started",()=>{
    const markup=html(manual);
    expect(markup).not.toContain('aria-label="Seek guided explanation timeline"');
    expect(markup).not.toContain('aria-label="Pause guided explanation"');
    expect(markup).not.toContain('aria-label="Play guided explanation"');
  });
  it("renders a labeled, dedicated accessible teaching animation region",()=>{
    expect(html(paused)).toContain('role="region"');
    expect(html(paused)).toContain('aria-label="Guided teaching animation"');
  });
  it("shows manual step number from independently tracked guide state",()=>{
    const markup=html(paused);
    expect(markup).toContain("Step 2 of 3");
  });
  it("shows Play guided explanation while animated playback is paused",()=>{
    expect(control(html(paused),"Play guided explanation")).toContain('type="button"');
  });
  it("shows Pause guided explanation only while animation is actually playing",()=>{
    const markup=html(playing);
    expect(control(markup,"Pause guided explanation")).toContain('type="button"');
    expect(markup).not.toContain('aria-label="Play guided explanation"');
  });
  it("provides explicit restart and exit animation controls",()=>{
    const markup=html(paused);
    expect(control(markup,"Restart guided explanation")).toContain('type="button"');
    expect(control(markup,"Exit guided animation")).toContain('type="button"');
  });
  it("uses an independently named native range input with exact inclusive bounds",()=>{
    const markup=html(paused);
    expect(markup).toContain('aria-label="Seek guided explanation timeline"');
    expect(markup).toMatch(/<input[^>]+type="range"[^>]+min="0"[^>]+max="4000"/);
    expect(markup).toContain('value="1500"');
    expect(markup).toContain('step="1"');
  });
  it("reports guide time without confusing it with DOT particle playhead",()=>{
    const markup=html(paused);
    expect(markup).toContain("1.5");
    expect(markup).not.toContain('aria-label="Seek infographic timeline"');
    expect(markup).not.toContain('aria-label="Play infographic animation"');
  });
  it("keeps keyboard-native buttons instead of uncontrolled clickable surfaces",()=>{
    const markup=html(playing);
    expect(markup).not.toContain('role="button"');
    expect(markup).toContain('type="button"');
    expect(markup).not.toContain("javascript:");
  });
  it("never fires an action callback during SSR or static rerenders",()=>{
    const callback=vi.fn< (action:InfographicGuidePlaybackAction)=>void >();
    html(manual,callback);
    html(playing,callback);
    html(paused,callback);
    expect(callback).not.toHaveBeenCalled();
  });
  it("rejects malformed state rather than presenting misleading playback controls",()=>{
    for(const bad of [
      {...paused,timeMs:NaN},
      {...paused,stepIndex:99},
      {...paused,mode:"unknown"},
      {...manual,playing:true},
      {...paused,timeMs:9000},
    ]){
      expect(()=>html(bad as unknown as InfographicGuidePlaybackState)).toThrow(RangeError);
    }
  });
  it("does not alter legacy default two-canvas infographic markup",()=>{
    const markup=renderToStaticMarkup(createElement(InfographicLivePreview));
    expect(markup.match(/<canvas\b/g)).toHaveLength(2);
    expect(markup).toContain('aria-label="Play infographic animation"');
    expect(markup).toContain('aria-label="Seek infographic timeline"');
    expect(markup).not.toContain('aria-label="Guided teaching animation"');
  });
  it("renders deterministically without network calls or DOT particle mutation",()=>{
    const before=JSON.stringify(guide());
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      expect(html(paused)).toBe(html(paused));
      expect(JSON.stringify(guide())).toBe(before);
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
  });
});
