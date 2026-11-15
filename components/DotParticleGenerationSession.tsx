"use client";

import {useEffect,useRef,useState,type JSX} from "react";
import DotAnimatedAnswerSession from "@/components/DotAnimatedAnswerSession";
import {resolveOfflineDotAnimatedAnswer} from "@/lib/dotAnimatedAnswerFixtures";
import {BICYCLE_RIM_BRAKES_OFFLINE_DEMO} from "@/lib/dotBicycleBrakesOfflineDemo";
import type {DotAnimatedAnswerPlanV1} from "@/lib/dotAnimatedAnswerTypes";
import {
  dotAliveAnimationAiReady,requestDotAliveAnimatedAnswer,
} from "@/lib/dotAliveAnimationClient";

/**
 * The intentionally selected ORIGINAL DOT particle renderer.
 * Unlike the mesh sessions, this mounts DotAnimatedAnswerSession,
 * whose actual runtime uses dotEngine/createDots/setTargets and the
 * semantic point-animation compiler. Gemini calls are user-approved
 * and go ONLY to the original C8D animation endpoint.
 */
function authoredPreview(question:string):DotAnimatedAnswerPlanV1|null{
  const known=resolveOfflineDotAnimatedAnswer(question);
  if(known)return known;
  if(/^how do bicycle (?:rim )?brakes work\??$/i.test(question)){
    return BICYCLE_RIM_BRAKES_OFFLINE_DEMO;
  }
  return null;
}

export default function DotParticleGenerationSession({
  question,onClose,
}:{
  readonly question:string;
  readonly onClose:()=>void;
}):JSX.Element{
  const [plan,setPlan]=useState<DotAnimatedAnswerPlanV1|null>(
    ()=>authoredPreview(question),
  );
  const [origin,setOrigin]=useState<"offline"|"gemini">("offline");
  const [readiness,setReadiness]=useState<"checking"|"ready"|"disabled">("checking");
  const [panelOpen,setPanelOpen]=useState(()=>authoredPreview(question)===null);
  const [consented,setConsented]=useState(false);
  const [requesting,setRequesting]=useState(false);
  const [notice,setNotice]=useState(
    "No Gemini request has been made. Particle-only rendering is selected.",
  );
  const requestRef=useRef(false);

  useEffect(()=>{
    let active=true;
    void dotAliveAnimationAiReady().then(enabled=>{
      if(active)setReadiness(enabled?"ready":"disabled");
    });
    return ()=>{active=false;};
  },[]);

  const generate=async()=>{
    if(readiness!=="ready"||!consented||requestRef.current)return;
    requestRef.current=true;setRequesting(true);setConsented(false);
    setNotice("Requesting one particle-based visual plan from Gemini…");
    try{
      const accepted=await requestDotAliveAnimatedAnswer(question);
      setPlan(accepted);
      setOrigin("gemini");
      setPanelOpen(false);
      setNotice(
        "Gemini returned an original DOT particle animation plan. "+
        "DOT validated and rendered it; visual and scientific review required.",
      );
    }catch(error){
      setNotice(error instanceof Error?error.message:
        "DOT particle generation failed. Review usage before retrying.");
      setPanelOpen(true);
    }finally{
      requestRef.current=false;setRequesting(false);
    }
  };

  return (
    <div data-dot-generation-mode="particles"
      data-dot-particle-renderer="original"
      className="relative h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#02050c] text-white">
      {plan?(
        <DotAnimatedAnswerSession plan={plan} source={origin}
          onClose={onClose}/>
      ):(
        <main aria-label="DOT particle generation workspace"
          className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,#153c58_0%,#061423_55%,#02050c_100%)] px-5 text-center">
          <button type="button" onClick={onClose}
            className="absolute left-5 top-[max(1rem,env(safe-area-inset-top))] rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300">
            ← Home
          </button>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-cyan-200">
            DOT AI · Particle generation
          </p>
          <h1 className="mt-4 max-w-2xl text-balance text-2xl font-semibold sm:text-3xl">
            {question}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-slate-300">
            This question needs a DOT particle-animation proposal. No mesh
            scene or unrelated offline example will be substituted.
          </p>
        </main>
      )}

      {plan&&!panelOpen&&(
        <div className="pointer-events-none absolute inset-x-3 top-[4.5rem] z-20 flex justify-center">
          <button type="button" onClick={()=>setPanelOpen(true)}
            className="pointer-events-auto rounded-full border border-cyan-200/35 bg-[#071c2e]/90 px-4 py-2 text-xs font-semibold text-cyan-100 shadow-xl backdrop-blur-md transition hover:bg-[#17465b] focus-visible:outline-2 focus-visible:outline-cyan-300">
            Generate a new DOT particle answer with Gemini
          </button>
        </div>
      )}

      {panelOpen&&(
        <section aria-label="DOT particle API generation controls"
          className={"absolute inset-x-3 z-30 mx-auto max-w-[650px] overflow-y-auto rounded-2xl border border-cyan-200/30 bg-[#071b30]/95 p-4 text-center shadow-2xl backdrop-blur-xl sm:p-5 "+
            (plan?"top-[4.5rem] max-h-[45dvh]":"top-[45%] max-h-[68dvh] -translate-y-1/2")}>
          <div className="flex items-start justify-between gap-3 text-left">
            <div>
              <h2 className="text-base font-semibold text-white">
                Generate using DOT Particles
              </h2>
              <p className="mt-1 text-xs leading-5 text-cyan-100/75">
                Gemini proposes DOT point objects and motion. The original
                DOT particle engine validates and animates them.
              </p>
            </div>
            {plan&&(
              <button type="button" onClick={()=>setPanelOpen(false)}
                aria-label="Close generation controls"
                className="shrink-0 rounded-full border border-white/20 px-3 py-1 text-sm text-cyan-50">
                ✕
              </button>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-300">
            {readiness==="checking"
              ?"Checking local particle provider (no cost)…"
              :readiness==="ready"
                ?"Particle API is locally configured. Requests may be billed."
                :"Particle API is disabled. Offline particle demos remain available."}
          </p>
          <label className="mt-3 flex items-start justify-center gap-2 text-left text-xs leading-5 text-slate-100">
            <input type="checkbox"
              aria-label="Approve one potentially billable DOT particle request"
              checked={consented}
              disabled={readiness!=="ready"||requesting}
              onChange={event=>setConsented(event.target.checked)}
              className="mt-1 accent-cyan-300"/>
            I approve one potentially billable Gemini DOT particle generation request
          </label>
          <button type="button" onClick={()=>{void generate();}}
            disabled={readiness!=="ready"||!consented||requesting}
            className="mt-3 rounded-full border border-amber-100/40 bg-amber-100/15 px-4 py-2 text-xs font-semibold text-amber-50 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-amber-100">
            {requesting
              ?"Validating particle plan…"
              :"Generate DOT particle animation (1 request)"}
          </button>
          <p aria-live="polite" role="status"
            className="mt-3 text-xs leading-5 text-cyan-100/80">
            {notice}
          </p>
          {readiness==="disabled"&&(
            <p className="mt-2 text-[11px] leading-5 text-amber-100/75">
              Enable the existing local C8D particle API flags and private
              server key to test Gemini; this never enables production billing.
            </p>
          )}
        </section>
      )}
      {plan&&!panelOpen&&origin==="gemini"&&(
        <p role="status" className="pointer-events-none absolute inset-x-3 top-[7.5rem] z-20 text-center text-[11px] text-amber-100/85">
          Gemini-generated particle answer · Visual/scientific review required
        </p>
      )}
    </div>
  );
}
