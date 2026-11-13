"use client";

import { useEffect, useRef, useState, type FormEvent, type JSX } from "react";
import Link from "next/link";
import DotAliveCanvas from "@/components/DotAliveCanvas";
import DotAliveLearningSession from "@/components/DotAliveLearningSession";
import DotAliveAiReviewSession from "@/components/DotAliveAiReviewSession";
import {
  isDotAliveLocalAiReady, requestDotAliveAiVisual,
} from "@/lib/dotAliveAiSearchClient";
import type { AmValidatedProposal } from "@/lib/safeVisualPlanning";
import {
  dotAliveLessonFromRoute, type DotAliveLesson,
} from "@/lib/dotAliveUnifiedLesson";
import DotLocalAccountMenu from "@/components/DotLocalAccountMenu";
import { useDotLocalAuthAvailability } from "@/components/DotLocalAuthAvailability";
import {
  resolveStudentLearningPrompt,
  type StudentLearningIntent,
} from "@/lib/studentLearningRoutes";

const samples = [
  { label: "Sun & Earth motion", href: "/explore?topic=sun-earth-motion" },
  { label: "Circuit components", href: "/explore?topic=circuit-components" },
  { label: "Adaptive DOT objects", href: "/explore?experience=adaptive" },
  { label: "Guided infographic lesson", href: "/infographic?topic=sun-earth-motion" },
] as const;

/**
 * Shared DOT Alive screen for the isolated preview and rollout homepage.
 * Both modes use the same Canvas, accessible DOM controls and offline resolver.
 * Only the semantic page label differs; rendering never duplicates the engine.
 */
export default function DotAlivePreview({
  mode = "preview",
}: { readonly mode?: "preview" | "home" }): JSX.Element {
  const [prompt, setPrompt] = useState("");
  const [intent, setIntent] = useState<StudentLearningIntent>("explore");
  const [status, setStatus] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [lesson, setLesson] = useState<DotAliveLesson | null>(null);
  const [aiReady, setAiReady] = useState(false);
  const [aiPending, setAiPending] = useState(false);
  const aiPendingRef = useRef(false);
  const [aiReview, setAiReview] = useState<{
    readonly intent: StudentLearningIntent;
    readonly proposal: AmValidatedProposal;
  } | null>(null);
  const localAuthEnabled = useDotLocalAuthAvailability();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // This lightweight GET checks only local availability, never generates or
  // spends tokens. C8 POST remains independently protected by the server.
  useEffect(() => {
    const controller = new AbortController();
    void isDotAliveLocalAiReady(controller.signal).then(enabled => {
      if (!controller.signal.aborted) setAiReady(enabled);
    });
    return () => controller.abort();
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (aiPendingRef.current) return;
    const route = resolveStudentLearningPrompt(prompt, intent);
    if (!route) {
      const topic = prompt.trim();
      if (!topic) {
        setStatus("Enter a topic to begin. Try “How does Earth move?”");
        return;
      }
      if (!aiReady) {
        setStatus("Curated offline demo: Explore supports Sun/Earth and circuits; the guided Infographic supports Sun/Earth. Arbitrary AI generation isn't enabled yet.");
        return;
      }
      if (topic.length < 4 || topic.length > 120) {
        setStatus("Local Gemini visual search accepts topics between 4 and 120 characters.");
        return;
      }
      // A user submission is the only trigger for a potentially billed call.
      // The server independently enforces loopback, origin and request quota.
      aiPendingRef.current = true;
      setAiPending(true);
      setMenuOpen(false);
      setStatus("Requesting one AI visual proposal. This may use API quota…");
      try {
        const proposal = await requestDotAliveAiVisual(topic, intent);
        setStatus("");
        setAiReview({ intent, proposal });
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "AI request failed.");
      } finally {
        aiPendingRef.current = false;
        setAiPending(false);
      }
      return;
    }
    // Curated offline lessons always retain their original fast path.
    setMenuOpen(false);
    setStatus("");
    setLesson(dotAliveLessonFromRoute(route));
  };

  if (aiReview) {
    return <DotAliveAiReviewSession
      intent={aiReview.intent} proposal={aiReview.proposal}
      onClose={() => {
        setAiReview(null);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (lesson) {
    return <DotAliveLearningSession lesson={lesson}
      onClose={() => {
        setLesson(null);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }}
      onSwitch={setLesson} />;
  }

  return (
    <main aria-label={mode === "home"
      ? "DOT AI living aquarium homepage"
      : "DOT Alive aquarium homepage preview"}
      data-dot-alive-mode={mode}
      className="relative isolate h-[100dvh] min-h-[440px] w-full overflow-hidden bg-[#021324] text-white">
      <DotAliveCanvas quiet={quiet || menuOpen || prompt.length > 0} onReady={setCanvasReady} />

      <div aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#021324]/10 via-transparent to-[#020b19]/65" />

      <header className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-3 px-5 pt-[max(1.2rem,env(safe-area-inset-top))] sm:px-9 sm:pt-7">
        <Link href="/" aria-label="DOT AI home"
          className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-base font-black tracking-[0.15em] text-white drop-shadow-[0_0_18px_rgba(64,196,255,0.65)] focus-visible:outline-2 focus-visible:outline-cyan-300 sm:text-xl">
          DOT <span className="font-light tracking-[0.08em]">AI</span>
        </Link>
        <div className="relative">
          <button type="button" aria-label="Options" aria-expanded={menuOpen}
            aria-controls="dot-alive-options"
            onClick={() => setMenuOpen((value) => !value)}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#06162b]/65 text-2xl tracking-wide text-white shadow-lg backdrop-blur-lg transition hover:bg-[#123457]/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
            <span aria-hidden="true">···</span>
          </button>
          {menuOpen && (
            <nav id="dot-alive-options" aria-label="DOT Alive options"
              className="absolute right-0 top-14 z-50 w-[min(82vw,280px)] rounded-2xl border border-cyan-300/25 bg-[#071c35]/95 p-3 text-left shadow-2xl shadow-black/50 backdrop-blur-xl">
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-[0.17em] text-cyan-200">Samples</p>
              {samples.map((item) => (
                <Link key={item.href} href={item.href}
                  onClick={(event) => {
                    // Every curated menu sample opens inside this experience.
                    event.preventDefault();
                    setMenuOpen(false);
                    setStatus("");
                    setLesson(dotAliveLessonFromRoute(item.href));
                  }}
                  className="block rounded-lg px-3 py-2.5 text-sm text-slate-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                  {item.label}
                </Link>
              ))}
              {localAuthEnabled && (
                <div className="mt-2 border-t border-white/15 px-2 pt-3">
                  <DotLocalAccountMenu />
                </div>
              )}
            </nav>
          )}
        </div>
      </header>

      {/* The visible title/tagline are authored as real DOT targets on canvas.
          Screen readers get stable semantic text; only Canvas failure gets
          visible DOM typography. Avoid duplicate overlapping visual branding. */}
      <div className="sr-only">
        <h1>DOT AI</h1>
        <p>LEARN VISUALLY</p>
      </div>
      <div aria-hidden="true" data-dot-alive-text-fallback="true"
        className={canvasReady
          ? "hidden"
          : "pointer-events-none absolute inset-x-4 top-[40%] z-10 -translate-y-1/2 text-center"}>
        <p className="text-[clamp(2.7rem,9vw,7rem)] font-black leading-none tracking-[0.13em] text-white/85 [text-shadow:0_0_22px_rgba(77,203,255,0.55)]">
          DOT AI
        </p>
        <p className="mt-3 text-xs font-medium tracking-[0.4em] text-cyan-100/85 sm:text-base sm:tracking-[0.7em]">
          LEARN VISUALLY
        </p>
      </div>

      <form onSubmit={submit} aria-label="Learn a concept with DOT" aria-busy={aiPending}
        className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 w-[calc(100%-2rem)] max-w-[760px] -translate-x-1/2 rounded-[28px] border border-cyan-200/45 bg-[#0b2443]/85 p-3 text-left shadow-[0_14px_80px_rgba(0,10,31,0.6)] ring-1 ring-cyan-300/10 backdrop-blur-xl sm:bottom-[8%] sm:p-5">
        <label htmlFor="dot-alive-prompt" className="sr-only">
          Ask DOT what you want to understand
        </label>
        <textarea id="dot-alive-prompt" name="learning-prompt" rows={2}
          maxLength={500} value={prompt}
          onChange={(event) => { setPrompt(event.target.value); setStatus(""); }}
          onFocus={() => setQuiet(true)}
          onBlur={() => setQuiet(false)}
          placeholder="Ask anything you want to learn..."
          aria-label="Ask DOT what you want to understand"
          className="block min-h-[62px] w-full resize-none rounded-xl bg-transparent px-3 py-2 text-base leading-7 text-white outline-none placeholder:text-blue-100/70 focus-visible:ring-2 focus-visible:ring-cyan-300/60 sm:text-lg" />
        <div className="flex items-center justify-between gap-2 px-1 pb-1">
          <fieldset className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <legend className="sr-only">Choose a learning view</legend>
            <label className={"cursor-pointer rounded-full border px-3 py-2 text-xs font-medium transition focus-within:outline-2 focus-within:outline-cyan-300 sm:px-4 sm:text-sm " +
              (intent === "explore"
                ? "border-cyan-300/75 bg-gradient-to-r from-blue-600 to-cyan-500 text-white"
                : "border-white/20 bg-white/5 text-slate-200")}>
              <input type="radio" name="learning-view" value="explore"
                checked={intent === "explore"} onChange={() => setIntent("explore")}
                className="sr-only" />
              ✦ Explore
            </label>
            <label className={"cursor-pointer rounded-full border px-3 py-2 text-xs font-medium transition focus-within:outline-2 focus-within:outline-cyan-300 sm:px-4 sm:text-sm " +
              (intent === "infographic"
                ? "border-cyan-300/75 bg-gradient-to-r from-blue-600 to-cyan-500 text-white"
                : "border-white/20 bg-white/5 text-slate-200")}>
              <input type="radio" name="learning-view" value="infographic"
                checked={intent === "infographic"}
                onChange={() => setIntent("infographic")} className="sr-only" />
              ▥ Infographic
            </label>
          </fieldset>
          <button type="submit" disabled={aiPending} aria-label="Visualize selected learning topic"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-cyan-200/65 bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 text-xl font-bold text-white shadow-[0_0_20px_rgba(57,161,255,0.42)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:h-14 sm:w-14">
            <span aria-hidden="true">{aiPending ? "…" : "➤"}</span>
          </button>
        </div>
        {aiReady && (
          <p className="px-3 pt-1 text-[11px] text-cyan-100/80">
            Local Gemini pilot ready · New topics can produce reviewable DOT visual proposals
          </p>
        )}
        <p aria-live="polite" role="status"
          className={"px-3 text-xs leading-5 text-amber-50 sm:text-sm " +
            (status ? "pt-2" : "sr-only")}>
          {status}
        </p>
      </form>

      <p className="sr-only">
        Animated DOT particles form fish in an underwater scene, then reform
        as the DOT AI wordmark. All animation is decorative and offline.
      </p>
    </main>
  );
}
