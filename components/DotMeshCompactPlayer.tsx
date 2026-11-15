"use client";

import type {ReactNode,Ref,JSX} from "react";

/**
 * G5.7 — the same compact visual language as DotAnimatedAnswerSession:
 * full-bleed canvas, small floating back button, quiet engine label,
 * title ABOVE a translucent narration/player card, then Play/Replay
 * and tiny progress indicators. The animated geometry remains mesh-only.
 */
export function DotMeshCompactHeader({
  onClose,label="DOT · Mesh Animation",backLabel="← Home",
  status,action,
}:{
  readonly onClose:()=>void;
  readonly label?:string;
  readonly backLabel?:string;
  readonly status?:string;
  readonly action?:ReactNode;
}):JSX.Element{
  return (
    <>
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#02050c]/80 to-transparent"/>
      <div aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#02050c]/80 to-transparent"/>
      <header data-dot-player-header="compact"
        className="pointer-events-none absolute inset-x-0 top-[max(1rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 px-4 sm:px-8">
        <button type="button" onClick={onClose}
          className="pointer-events-auto rounded-full border border-cyan-200/35 bg-[#0d3144]/85 px-4 py-2.5 text-sm font-semibold backdrop-blur-md transition hover:bg-[#184962] focus-visible:outline-2 focus-visible:outline-cyan-300">
          {backLabel}
        </button>
        <div className="pointer-events-auto flex items-start gap-2">
          {action}
          <p className="max-w-[48vw] pt-2 text-right text-[10px] font-semibold uppercase tracking-[.15em] text-cyan-100/75 sm:text-xs">
            {label}
            {status&&(
              <span className="block text-[9px] font-medium tracking-normal text-amber-100/85 sm:text-xs">
                {status}
              </span>
            )}
          </p>
        </div>
      </header>
    </>
  );
}

export function DotMeshCompactFooter({
  title,footerRef,children,label="Mesh explanation player",
}:{
  readonly title:string;
  readonly footerRef?:Ref<HTMLElement>;
  readonly children?:ReactNode;
  readonly label?:string;
}):JSX.Element{
  return (
    <section ref={footerRef}
      data-dot-player-footer="compact"
      aria-label={label}
      className="pointer-events-none absolute inset-x-3 bottom-[max(.8rem,env(safe-area-inset-bottom))] z-10 mx-auto max-h-[45dvh] max-w-[760px] overflow-y-auto sm:bottom-[4%]">
      <h1 className="mb-3 text-center text-lg font-bold leading-snug drop-shadow-lg sm:text-2xl">
        {title}
      </h1>
      <div className="pointer-events-auto rounded-2xl border border-cyan-200/20 bg-[#092438]/80 p-3 text-center shadow-xl backdrop-blur-md sm:p-4">
        {children}
      </div>
    </section>
  );
}

export interface DotMeshPlayerBeat {
  readonly id:string;
}

export function DotMeshCompactStages({
  beats,activeIndex,onChoose,
}:{
  readonly beats:readonly DotMeshPlayerBeat[];
  readonly activeIndex:number;
  readonly onChoose:(index:number)=>void;
}):JSX.Element{
  return (
    <div role="group" aria-label="Explanation stages"
      className="ml-1 inline-flex items-center justify-center gap-1">
      {beats.map((beat,i)=>(
        <button type="button" key={beat.id}
          aria-label={"Jump to stage "+(i+1)+": "+beat.id}
          title={"Stage "+(i+1)+": "+beat.id}
          aria-pressed={activeIndex===i}
          onClick={()=>onChoose(i)}
          className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-cyan-200">
          <span aria-hidden="true"
            className={"h-1.5 w-1.5 rounded-full transition "+
              (activeIndex===i?"bg-cyan-300":"bg-cyan-200/25")}/>
        </button>
      ))}
    </div>
  );
}

export function DotMeshCompactPlayback({
  paused,reduced,still,stillCount,onPrevious,onNext,onToggle,onReplay,stages,
}:{
  readonly paused:boolean;
  readonly reduced:boolean;
  readonly still:number;
  readonly stillCount:number;
  readonly onPrevious:()=>void;
  readonly onNext:()=>void;
  readonly onToggle:()=>void;
  readonly onReplay:()=>void;
  readonly stages?:ReactNode;
}):JSX.Element{
  return (
    <div aria-label="Animation playback" className="mt-2 flex flex-wrap items-center justify-center gap-2">
      {reduced?(
        <>
          <button type="button" onClick={onPrevious}
            disabled={still===0}
            className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold disabled:opacity-35">
            Previous
          </button>
          <span className="px-2 text-xs text-cyan-200">
            Still {still+1} / {stillCount}
          </span>
          <button type="button" onClick={onNext}
            disabled={still>=stillCount-1}
            className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold disabled:opacity-35">
            Next
          </button>
        </>
      ):(
        <>
          <button type="button" onClick={onToggle}
            aria-label={paused?"Play DOT mesh animation":"Pause DOT mesh animation"}
            className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold transition hover:bg-white/10">
            {paused?"▶ Play":"Ⅱ Pause"}
          </button>
          <button type="button" onClick={onReplay}
            aria-label="Replay DOT mesh animation"
            className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-semibold transition hover:bg-white/10">
            ↻ Replay
          </button>
        </>
      )}
      {!reduced&&stages}
    </div>
  );
}

/**
 * Optional local-only API, recipe/sample choice and diagnostic controls
 * stay OUTSIDE the measured narration footer. Closed by default for
 * answered scenes so canvas fitting uses the compact player height.
 */
export function DotMeshCompactOptions({
  open,onClose,children,title,
}:{
  readonly open:boolean;
  readonly onClose:()=>void;
  readonly children?:ReactNode;
  readonly title:string;
}):JSX.Element|null{
  if(!open)return null;
  return (
    <aside aria-label={title}
      data-dot-player-options="separate"
      className="absolute inset-x-3 top-[max(4.75rem,env(safe-area-inset-top))] z-30 mx-auto max-h-[min(53dvh,390px)] max-w-[570px] overflow-y-auto rounded-2xl border border-cyan-200/25 bg-[#071d30]/95 p-4 text-center shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:right-8 sm:top-20 sm:w-[440px]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h2 className="text-left text-sm font-semibold text-cyan-50">
          {title}
        </h2>
        <button type="button" onClick={onClose}
          aria-label={"Close "+title}
          className="rounded-full border border-white/20 px-2.5 py-1 text-xs text-cyan-50 focus-visible:outline-2 focus-visible:outline-cyan-200">
          Close
        </button>
      </div>
      {children}
    </aside>
  );
}
