import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,expect,it,vi} from "vitest";
import DotMeshG51Session from "../components/DotMeshG51Session";
import DotMeshGeneralSession from "../components/DotMeshGeneralSession";
import {
  DotMeshCompactHeader,DotMeshCompactFooter,
  DotMeshCompactStages,DotMeshCompactPlayback,
  DotMeshCompactOptions,
} from "../components/DotMeshCompactPlayer";
import {buildDotMeshG51Demo} from "../lib/dotMeshG51Animation";
import {buildDotMeshGeneralOffline} from "../lib/dotMeshGeneralOffline";
import {layoutDotMeshSafeStage} from "../lib/dotMeshSafeLayout";
const source=(p:string)=>readFileSync(resolve(process.cwd(),p),"utf8");

describe("DOT G5.7 — mesh player matches the compact particle-player experience",()=>{
  it("shares the particle player's actual lightweight header/footer style tokens",()=>{
    const original=source("components/DotAnimatedAnswerSession.tsx");
    const compact=source("components/DotMeshCompactPlayer.tsx");
    expect(compact).toContain("max-w-[760px]");
    expect(compact).toContain("bg-[#092438]/80");
    expect(compact).toContain("rounded-2xl border border-cyan-200/20");
    expect(compact).toContain("inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))]");
    expect(original).toContain("max-w-[760px]");
    expect(original).toContain("bg-[#092438]/80");
    expect(original).toContain("rounded-2xl border border-cyan-200/20");
    expect(original).toContain("inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))]");
    expect(source("components/DotMeshG51Session.tsx"))
      .toContain("min-h-10 text-sm leading-5");
    expect(source("components/DotMeshGeneralSession.tsx"))
      .toContain("min-h-10 text-sm leading-5");
    expect(compact).toContain("hover:bg-white/10");
  });
  it("renders an accessible, full-bleed lightweight header and caption footer",()=>{
    const header=renderToStaticMarkup(createElement(DotMeshCompactHeader,{
      label:"DOT · Mesh Answer",status:"AI-generated · Unverified",
      onClose:()=>{},
    }));
    expect(header).toContain('data-dot-player-header="compact"');
    expect(header).toContain("DOT · Mesh Answer");
    expect(header).toContain("AI-generated · Unverified");
    expect(header).toContain("← Home");
    const footer=renderToStaticMarkup(createElement(DotMeshCompactFooter,{
      title:"How does a pulley work?",
      children:createElement("p",null,"The load rises."),
    }));
    expect(footer).toContain('data-dot-player-footer="compact"');
    expect(footer).toContain("The load rises.");
    expect(footer).toContain("How does a pulley work?");
    expect(footer).toContain('max-h-[45dvh]');
  });
  it("uses accessible tiny stage progress dots, not a big step-chip row",()=>{
    const html=renderToStaticMarkup(createElement(DotMeshCompactStages,{
      beats:[
        {id:"identify"},{id:"actuate"},{id:"explain"},{id:"review"},
      ],
      activeIndex:2,onChoose:()=>{},
    }));
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Explanation stages"');
    expect((html.match(/aria-label="Jump to stage/g)||[])).toHaveLength(4);
    expect((html.match(/aria-pressed="true"/g)||[])).toHaveLength(1);
    expect(html).toContain('h-1.5 w-1.5 rounded-full');
    expect(html).not.toContain(">1. identify");
  });
  it("retains Play/Replay and reduced-motion still navigation",()=>{
    const common={paused:false,still:0,stillCount:4,
      onPrevious:()=>{},onNext:()=>{},onToggle:()=>{},
      onReplay:()=>{},
    };
    const motion=renderToStaticMarkup(createElement(
      DotMeshCompactPlayback,{...common,reduced:false},
    ));
    expect(motion).toContain("Ⅱ Pause");
    expect(motion).toContain("↻ Replay");
    expect(motion).not.toContain("Still 1 / 4");
    const still=renderToStaticMarkup(createElement(
      DotMeshCompactPlayback,{...common,reduced:true},
    ));
    expect(still).toContain("Previous");
    expect(still).toContain("Next");
    expect(still).toContain("Still 1 / 4");
    expect(still).not.toContain("Ⅱ Pause");
  });
  it("keeps optional controls away from footer and hidden unless opened",()=>{
    expect(renderToStaticMarkup(createElement(DotMeshCompactOptions,{
      open:false,onClose:()=>{},title:"Mesh generation",children:"Consent",
    }))).toBe("");
    const opened=renderToStaticMarkup(createElement(DotMeshCompactOptions,{
      open:true,onClose:()=>{},title:"Mesh generation",children:"Consent",
    }));
    expect(opened).toContain('data-dot-player-options="separate"');
    expect(opened).toContain("Consent");
    expect(opened).toContain("Close Mesh generation");
    const mech=source("components/DotMeshG51Session.tsx");
    const general=source("components/DotMeshGeneralSession.tsx");
    for(const session of [mech,general]){
      expect(session).toContain("<DotMeshCompactFooter");
      expect(session).toContain("<DotMeshCompactHeader");
      expect(session).toContain("<DotMeshCompactStages");
      expect(session).toContain("<DotMeshCompactPlayback");
      expect(session).toContain("<DotMeshCompactOptions");
      expect(session).toContain('mode:"mesh"');
      expect(session).toContain("layoutDotMeshSafeStage(");
    }
    expect(mech.indexOf("<DotMeshCompactOptions"))
      .toBeGreaterThan(mech.indexOf("</DotMeshCompactFooter>"));
    expect(general.indexOf("<DotMeshCompactOptions"))
      .toBeGreaterThan(general.indexOf("</DotMeshCompactFooter>"));
  });
  it("all three mechanical examples render the compact player, not a demo dashboard",()=>{
    for(const topic of ["gearbox","pulley","pipe-network"] as const){
      const html=renderToStaticMarkup(createElement(DotMeshG51Session,{
        initialTopic:topic,variant:"main",onClose:()=>{},
      }));
      expect(html).toContain('data-dot-mesh-compact-player="true"');
      expect(html).toContain('data-dot-player-footer="compact"');
      expect(html).toContain('data-dot-player-header="compact"');
      expect(html).toContain("Ⅱ Pause");
      expect(html).toContain("↻ Replay");
      expect(html).toContain("Options");
      expect(html).not.toContain('data-dot-player-options="separate"');
      expect(html).not.toContain("base mesh triangles");
      expect(buildDotMeshG51Demo(topic).geometry.scene.particleCount).toBe(0);
    }
  });
  it("all four authored general examples render with the same compact shell",()=>{
    for(const q of [
      "How does photosynthesis work?",
      "How does Earth orbit the Sun?",
      "How does a simple electric circuit work?",
      "How does the water cycle work?",
    ]){
      const html=renderToStaticMarkup(createElement(DotMeshGeneralSession,{
        question:q,onClose:()=>{},
      }));
      expect(html).toContain('data-dot-general-mesh="true"');
      expect(html).toContain('data-dot-mesh-compact-player="true"');
      expect(html).toContain('data-dot-player-footer="compact"');
      expect(html).toContain("Ⅱ Pause");
      expect(html).toContain("↻ Replay");
      expect(html).toContain("Generate");
      expect(html).not.toContain('data-dot-player-options="separate"');
      expect(buildDotMeshGeneralOffline(q)!.mesh.scene.particleCount).toBe(0);
    }
  });
  it("unknown topic shows a concise footer and requires opening separate options",()=>{
    const html=renderToStaticMarkup(createElement(DotMeshGeneralSession,{
      question:"How do neural networks learn?",onClose:()=>{},
    }));
    expect(html).toContain('data-dot-player-footer="compact"');
    expect(html).toContain("This subject needs a new mesh plan");
    expect(html).toContain("Open mesh generation options");
    expect(html).toContain('data-dot-player-options="separate"');
    expect(html).toContain("I approve one potentially billable Gemini");
  });
  it("moving the footer down gives the same swept meshes more scene space",()=>{
    for(const bounds of [
      buildDotMeshG51Demo("gearbox").envelope,
      buildDotMeshG51Demo("pulley").envelope,
      buildDotMeshG51Demo("pipe-network").envelope,
      buildDotMeshGeneralOffline("How does photosynthesis work?")!.envelope,
    ]){
      const old=layoutDotMeshSafeStage(1100,800,bounds,520);
      const compact=layoutDotMeshSafeStage(1100,800,bounds,642);
      expect(compact.scale).toBeGreaterThanOrEqual(old.scale);
      expect(compact.bottomClearance).toBeLessThan(old.bottomClearance);
    }
  });
  it("SSR never invokes Gemini or a paid API even when offline mesh scenes render",()=>{
    const spy=vi.spyOn(globalThis,"fetch");
    try{
      renderToStaticMarkup(createElement(DotMeshG51Session,{
        initialTopic:"pulley",variant:"main",onClose:()=>{},
      }));
      renderToStaticMarkup(createElement(DotMeshGeneralSession,{
        question:"How does photosynthesis work?",onClose:()=>{},
      }));
      expect(spy).not.toHaveBeenCalled();
    }finally{spy.mockRestore();}
    const mech=source("components/DotMeshG51Session.tsx");
    const general=source("components/DotMeshGeneralSession.tsx");
    expect(mech).toContain("requestDotMeshG53Experience(demo.plan.topic)");
    expect(general).toContain("requestDotMeshGeneral(question)");
    expect(mech).toContain("checked={acknowledged}");
    expect(general).toContain("checked={consented}");
    expect(mech).toContain("disabled={!enabled||!acknowledged||requesting}");
    expect(general).toContain("disabled={!readiness.enabled||!consented||requesting}");
  });
});
