"use client";

import {useState,type FormEvent,type JSX} from "react";
import DotMeshHomeBackdrop from "@/components/DotMeshHomeBackdrop";
import DotMeshG51Session from "@/components/DotMeshG51Session";
import DotMeshGeneralSession from "@/components/DotMeshGeneralSession";
import {DOT_GENERAL_OFFLINE_FAMILIES} from "@/lib/dotMeshGeneralOffline";
import {validateDotGeneralQuestion} from "@/lib/dotMeshGeneralPlan";
import {
  DOT_MESH_HOME_EXAMPLES,resolveDotMeshHomeTopic,
} from "@/lib/dotMeshHomeRouting";
import type {DotMeshG5Topic} from "@/lib/dotMeshG5PlanValidation";
import DotLocalAccountMenu from "@/components/DotLocalAccountMenu";
import {useDotLocalAuthAvailability} from "@/components/DotLocalAuthAvailability";

/**
 * Mesh-first MAIN generation canvas. No legacy particle-answer,
 * visual-lesson or old model-animation client is imported.
 * Unknown topics NEVER fall back to particle art
 * or silently call Gemini.
 *
 * Three real supported mesh mechanism families are available today.
 * Live G5.3 remains an explicitly consented local-development pilot
 * from within the validated mesh viewer, NOT an automatic submit call.
 */
export default function DotMeshHome({
  initialQuestion,
}:{
  readonly initialQuestion?:string;
}={}):JSX.Element{
  const [prompt,setPrompt]=useState("");
  const [topic,setTopic]=useState<DotMeshG5Topic|null>(null);
  const [generalQuestion,setGeneralQuestion]=useState<string|null>(
    ()=>initialQuestion??null,
  );
  const [status,setStatus]=useState("");
  const [menuOpen,setMenuOpen]=useState(false);
  const localAuthEnabled=useDotLocalAuthAvailability();
  const open=(selected:DotMeshG5Topic)=>{
    setTopic(selected);setGeneralQuestion(null);
    setMenuOpen(false);setStatus("");
  };
  const openGeneral=(question:string)=>{
    setTopic(null);setGeneralQuestion(question);
    setMenuOpen(false);setStatus("");
  };
  const submit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const input=prompt.trim();
    if(!input){
      setStatus("Enter a topic to visualize with DOT Mesh Engine.");
      return;
    }
    try{validateDotGeneralQuestion(input);}
    catch{
      setStatus("Please enter a safe 4–120 character plain-text question.");
      return;
    }
    const selected=resolveDotMeshHomeTopic(input);
    if(selected){open(selected);return;}
    // Recognized authored topics open immediately without network;
    // other questions enter the separately consented general mesh
    // planner. No legacy particle fallback and no automatic API call.
    openGeneral(input);
  };
  if(topic){
    return <DotMeshG51Session variant="main" initialTopic={topic}
      onClose={()=>{
        setTopic(null);setPrompt("");setStatus("");setMenuOpen(false);
      }}/>;
  }
  if(generalQuestion){
    return <DotMeshGeneralSession question={generalQuestion}
      onClose={()=>{
        setGeneralQuestion(null);setPrompt("");setStatus("");
        setMenuOpen(false);
      }}/>;
  }
  return (
    <main aria-label="DOT AI mesh-first homepage"
      data-dot-mesh-home="enabled"
      data-legacy-particle-answers="disabled"
      className="relative isolate flex min-h-[100dvh] w-full flex-col overflow-hidden bg-[#021324] text-white">
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#16416b_0%,#07182d_37%,#020713_78%)]"/>
      <DotMeshHomeBackdrop/>
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#021324]/30 via-transparent to-[#020916]/90"/>
      <header className="relative z-20 flex items-center justify-between px-5 pt-5 sm:px-10 sm:pt-8">
        <div aria-label="DOT AI" className="text-xl font-black tracking-[0.16em] text-white drop-shadow-[0_0_15px_rgba(64,196,255,.65)]">
          DOT <span className="font-light tracking-[0.07em]">AI</span>
        </div>
        <div className="relative">
          <button type="button"
            aria-label="Options" aria-expanded={menuOpen}
            aria-controls="dot-mesh-home-options"
            onClick={()=>setMenuOpen(x=>!x)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-cyan-200/30 bg-[#0a253b]/80 text-xl text-cyan-50 focus-visible:outline-2 focus-visible:outline-cyan-300">
            <span aria-hidden="true">···</span>
          </button>
          {menuOpen&&(
            <nav id="dot-mesh-home-options"
              aria-label="DOT mesh example options"
              className="absolute right-0 top-12 z-50 w-[min(85vw,280px)] rounded-2xl border border-cyan-300/25 bg-[#06182c]/95 p-3 shadow-2xl backdrop-blur-xl">
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-cyan-200">
                Mesh learning samples
              </p>
              {DOT_MESH_HOME_EXAMPLES.map(item=>(
                <button type="button" key={item.topic}
                  onClick={()=>open(item.topic)}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-100 hover:bg-white/10">
                  {item.label}
                </button>
              ))}
              {DOT_GENERAL_OFFLINE_FAMILIES.map(item=>(
                <button type="button" key={item.family}
                  onClick={()=>openGeneral(item.prompt)}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-100 hover:bg-white/10">
                  {item.label} · Offline mesh
                </button>
              ))}
              {localAuthEnabled&&(
                <div className="mt-2 border-t border-white/15 px-2 pt-3">
                  <DotLocalAccountMenu/>
                </div>
              )}
            </nav>
          )}
        </div>
      </header>
      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-end px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-[5vh]">
        <div className="mx-auto mb-5 max-w-2xl text-center">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[.22em] text-cyan-100/75">
            DOT Engine · Mesh-based visual learning
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
            What would you like to understand?
          </h1>
          <p className="mt-2 text-sm text-cyan-100/75">
            Real mesh objects and animated explanations, with no particle-generated answers.
          </p>
        </div>
        <form onSubmit={submit}
          aria-label="Learn a concept with DOT mesh"
          className="mx-auto w-full max-w-[760px] rounded-[26px] border border-cyan-200/35 bg-[#08213b]/90 p-3 text-left shadow-[0_16px_70px_rgba(0,10,31,.6)] backdrop-blur-xl sm:p-5">
          <label htmlFor="dot-mesh-home-prompt" className="sr-only">
            Ask about a supported mesh mechanism
          </label>
          <textarea id="dot-mesh-home-prompt"
            name="learning-prompt" rows={2} maxLength={120}
            aria-label="Ask DOT what you want to understand"
            value={prompt}
            onChange={e=>{setPrompt(e.target.value);setStatus("");}}
            placeholder="How does pulling a cable lift a weight?"
            className="block min-h-[60px] w-full resize-none rounded-xl bg-transparent px-3 py-2 text-base leading-7 text-white outline-none placeholder:text-blue-100/65 focus-visible:ring-2 focus-visible:ring-cyan-200/50 sm:text-lg"/>
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 pb-1">
            <p className="max-w-[500px] text-xs leading-5 text-cyan-100/80">
              Mesh-native Explore · 7 authored topics and an open-topic mesh planner · No automatic API calls
            </p>
            <button type="submit"
              aria-label="Visualize selected learning topic"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-cyan-200/60 bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 text-xl font-bold shadow-[0_0_18px_rgba(57,161,255,.36)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
              <span aria-hidden="true">➤</span>
            </button>
          </div>
          <p aria-live="polite" role="status"
            className={"px-3 text-sm leading-5 text-amber-50 "+
              (status?"pt-2":"sr-only")}>
            {status}
          </p>
        </form>
        <div role="group" aria-label="Available mesh topics"
          className="mx-auto mt-3 flex max-w-[760px] flex-wrap justify-center gap-2">
          {DOT_MESH_HOME_EXAMPLES.map(item=>(
            <button type="button" key={item.topic}
              onClick={()=>open(item.topic)}
              className="rounded-full border border-cyan-200/25 bg-[#0a253b]/80 px-4 py-2 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/15 focus-visible:outline-2 focus-visible:outline-cyan-200">
              {item.label}
            </button>
          ))}
          {DOT_GENERAL_OFFLINE_FAMILIES.map(item=>(
            <button type="button" key={item.family}
              onClick={()=>openGeneral(item.prompt)}
              className="rounded-full border border-cyan-200/25 bg-[#0a253b]/80 px-4 py-2 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/15 focus-visible:outline-2 focus-visible:outline-cyan-200">
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
