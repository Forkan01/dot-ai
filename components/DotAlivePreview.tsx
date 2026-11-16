"use client";

import { useEffect, useRef, useState, type FormEvent, type JSX } from "react";
import Link from "next/link";
import DotAliveCanvas from "@/components/DotAliveCanvas";
import DotAliveLearningSession from "@/components/DotAliveLearningSession";
import DotAnimatedAnswerSession from "@/components/DotAnimatedAnswerSession";
import DotHybridMeshSession from "@/components/DotHybridMeshSession";
import { buildDotMeshBrakeScene } from "@/lib/dotMeshBrakeDemo";
import type { DotHybridMeshScene } from "@/lib/dotHybridMeshScene";
import DotMeshG2Session from "@/components/DotMeshG2Session";
import DotMeshG3Session from "@/components/DotMeshG3Session";
import DotMeshG4Session from "@/components/DotMeshG4Session";
import DotMeshG5Session from "@/components/DotMeshG5Session";
import DotMeshG51Session from "@/components/DotMeshG51Session";
import { buildDotMeshG4Demo,type DotMeshG4Demo } from "@/lib/dotMeshG4Examples";
import { buildDotMeshG3RobotDemo, type DotMeshG3Demo } from "@/lib/dotMeshG3TargetDemo";
import { buildDotMeshG2RobotDemo, type DotMeshG2RobotDemo } from "@/lib/dotMeshG2RobotDemo";
import {
  resolveOfflineDotAnimatedAnswer,
} from "@/lib/dotAnimatedAnswerFixtures";
import type { DotAnimatedAnswerPlanV1 } from "@/lib/dotAnimatedAnswerTypes";
import { BICYCLE_RIM_BRAKES_OFFLINE_DEMO } from "@/lib/dotBicycleBrakesOfflineDemo";
import {
  dotAliveAnimationAiReady, requestDotAliveAnimatedAnswer,
} from "@/lib/dotAliveAnimationClient";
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
] as const;

/**
 * Shared DOT Alive screen for the isolated preview and rollout homepage.
 * One canvas answers offline photosynthesis directly with motion.
 * The existing curated Explore demos are retained for compatibility.
 */
export default function DotAlivePreview({
  mode = "preview",
}: { readonly mode?: "preview" | "home" }): JSX.Element {
  const [prompt, setPrompt] = useState("");
  // C8B student homepage has one DOT animated-answer entry, not mode choices.
  // Legacy curated Explore lessons remain reachable internally as samples.
  const intent: StudentLearningIntent = "explore";
  const [status, setStatus] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [lesson, setLesson] = useState<DotAliveLesson | null>(null);
  const [animatedAnswer, setAnimatedAnswer] =
    useState<DotAnimatedAnswerPlanV1 | null>(null);
  const [answerOrigin, setAnswerOrigin] = useState<"offline" | "gemini">("offline");
  const [meshDemo, setMeshDemo] = useState<DotHybridMeshScene | null>(null);
  const [meshG2Demo, setMeshG2Demo] = useState<DotMeshG2RobotDemo | null>(null);
  const [meshG3Demo, setMeshG3Demo] = useState<DotMeshG3Demo | null>(null);
  const [meshG4Demo, setMeshG4Demo] = useState<DotMeshG4Demo | null>(null);
  const [meshG5Open, setMeshG5Open] = useState(false);
  const [meshG51Open, setMeshG51Open] = useState(false);
  const [meshG52Open, setMeshG52Open] = useState(false);
  const [meshG53Open, setMeshG53Open] = useState(false);
  const [animationAiStatus, setAnimationAiStatus] =
    useState<"checking" | "ready" | "disabled">("checking");
  const [animationPending, setAnimationPending] = useState(false);
  const animationPendingRef = useRef(false);
  const localAuthEnabled = useDotLocalAuthAvailability();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    let alive = true;
    void dotAliveAnimationAiReady().then(ready => {
      if (alive) setAnimationAiStatus(ready ? "ready" : "disabled");
    });
    return () => { alive = false; };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (animationPendingRef.current) return;
    const topic = prompt.trim();
    if (!topic) {
      setStatus("Enter a topic to begin. Try “How does photosynthesis work?”");
      return;
    }
    // This animation is authored, validated and compiled entirely offline.
    // The previous C8A review-page Gemini route is NOT invoked here.
    const animation = resolveOfflineDotAnimatedAnswer(topic);
    if (animation) {
      setMenuOpen(false);
      setStatus("");
      setAnswerOrigin("offline");
      setAnimatedAnswer(animation);
      return;
    }
    const route = resolveStudentLearningPrompt(prompt, intent);
    if (route) {
      setMenuOpen(false);
      setStatus("");
      setLesson(dotAliveLessonFromRoute(route));
      return;
    }
    if (animationAiStatus !== "ready") {
      setStatus(
        "Arbitrary AI generation isn't enabled yet. " +
        "Try “How does photosynthesis work?” for the offline DOT animation. " +
        "No API request was made.",
      );
      return;
    }
    if (topic.length < 4 || topic.length > 120 ||
        /[<>{}\u0000-\u001f\u007f]/.test(topic)) {
      setStatus("Please use a 4–120 character plain-text question.");
      return;
    }
    // One explicit potentially billable provider POST per click, never a
    // background trigger, no auto-retries, no optimistic fake DOT plan.
    animationPendingRef.current = true;
    setAnimationPending(true);
    setStatus("Gemini is planning a DOT animation… One API call is in progress.");
    try {
      const plan = await requestDotAliveAnimatedAnswer(topic);
      setAnswerOrigin("gemini");
      setMenuOpen(false);
      setStatus("");
      setAnimatedAnswer(plan);
    } catch (error) {
      setStatus(error instanceof Error
        ? error.message
        : "AI animation generation failed. Check usage before retrying.");
    } finally {
      animationPendingRef.current = false;
      setAnimationPending(false);
    }
  };

  if (meshG53Open) {
    return <DotMeshG51Session variant="unified-pilot"
      onClose={() => {
        setMeshG53Open(false);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (meshG52Open) {
    return <DotMeshG51Session variant="gemini-pilot"
      onClose={() => {
        setMeshG52Open(false);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (meshG51Open) {
    return <DotMeshG51Session
      onClose={() => {
        setMeshG51Open(false);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (meshG5Open) {
    return <DotMeshG5Session
      onClose={() => {
        setMeshG5Open(false);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (meshG4Demo) {
    return <DotMeshG4Session initialDemo={meshG4Demo}
      onClose={() => {
        setMeshG4Demo(null);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (meshG3Demo) {
    return <DotMeshG3Session demo={meshG3Demo}
      onClose={() => {
        setMeshG3Demo(null);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (meshG2Demo) {
    return <DotMeshG2Session demo={meshG2Demo}
      onClose={() => {
        setMeshG2Demo(null);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (meshDemo) {
    return <DotHybridMeshSession scene={meshDemo}
      onClose={() => {
        setMeshDemo(null);
        setPrompt("");
        setStatus("");
        setMenuOpen(false);
      }} />;
  }

  if (animatedAnswer) {
    return <DotAnimatedAnswerSession plan={animatedAnswer}
      source={answerOrigin}
      onClose={() => {
        setAnimatedAnswer(null);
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
              <Link href="/scene-studio" onClick={()=>setMenuOpen(false)}
                className="mb-2 block rounded-lg border border-cyan-300/25 bg-cyan-300/10 px-3 py-3 text-sm font-semibold text-cyan-100 hover:bg-cyan-300/20">
                ◇ Scene Studio · Animated videos
              </Link>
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
              <button type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setStatus("");
                  setAnswerOrigin("offline");
                  setAnimatedAnswer(BICYCLE_RIM_BRAKES_OFFLINE_DEMO);
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-cyan-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                Bicycle rim brakes · Offline DOT reference
              </button>
              <button type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setStatus("");
                  try {
                    setMeshDemo(buildDotMeshBrakeScene());
                  } catch {
                    setStatus("DOT mesh engine demo did not pass local validation.");
                  }
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-cyan-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                Real mesh + DOT particles · Offline engine demo
              </button>
              <button type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setStatus("");
                  try {
                    setMeshG2Demo(buildDotMeshG2RobotDemo());
                  } catch {
                    setStatus("G2 mesh assembly did not pass local validation.");
                  }
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-cyan-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                G2 articulated robot · Offline mesh engine
              </button>
              <button type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setStatus("");
                  try {
                    setMeshG3Demo(buildDotMeshG3RobotDemo());
                  } catch {
                    setStatus("G3 target mechanics did not pass offline mesh validation.");
                  }
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-cyan-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                G3 target-driven robot · Offline mesh IK
              </button>
              <button type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setStatus("");
                  try {
                    setMeshG4Demo(buildDotMeshG4Demo("gearbox"));
                  } catch {
                    setStatus("G4 recipe was rejected by local mesh validation.");
                  }
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-cyan-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                G4 parametric construction · Offline mesh engine
              </button>
              <button type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setStatus("");
                  setMeshG51Open(true);
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-cyan-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                G5.1 animated mechanisms · Offline mesh planner
              </button>
              {process.env.NODE_ENV === "development" && (
                <button type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setStatus("");
                    setMeshG53Open(true);
                  }}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-amber-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                  G5.3 unified AI visuals · Opt-in local testing
                </button>
              )}
              {process.env.NODE_ENV === "development" && (
                <button type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setStatus("");
                    setMeshG52Open(true);
                  }}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-amber-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                  G5.2 Gemini animation planner · Opt-in local testing
                </button>
              )}
              {process.env.NODE_ENV === "development" && (
                <button type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setStatus("");
                    setMeshG5Open(true);
                  }}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-amber-100 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
                  G5 Gemini mesh pilot · Opt-in local testing
                </button>
              )}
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

      <form onSubmit={submit} aria-label="Learn a concept with DOT"
        aria-busy={animationPending}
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
        <div className="flex items-center justify-between gap-3 px-2 pb-1">
          <p className="text-xs text-cyan-100/80 sm:text-sm">
            {animationAiStatus === "ready"
              ? "Local Gemini animation ready · New topics make one potentially billable API call"
              : "Watch the answer unfold in DOT particles · Offline photosynthesis demo"}
          </p>
          <button type="submit" aria-label="Visualize selected learning topic"
            disabled={animationPending}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-cyan-200/65 bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 text-xl font-bold text-white shadow-[0_0_20px_rgba(57,161,255,0.42)] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:h-14 sm:w-14">
            <span aria-hidden="true">{animationPending ? "…" : "➤"}</span>
          </button>
        </div>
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
