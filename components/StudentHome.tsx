"use client";

import { useState, type FormEvent, type JSX } from "react";
import StudentNavigation from "@/components/StudentNavigation";
import {
  resolveStudentLearningPrompt,
  type StudentLearningIntent,
} from "@/lib/studentLearningRoutes";

const adaptiveExploreHref = "/explore?experience=adaptive";

const suggestedTopics = [
  { title: "Explore DOT objects", subtitle: "Inspect Rocket, Flower, Planet and Neural Network illustrations built from real DOT points", icon: "✦", href: adaptiveExploreHref, tag: "Interactive objects" },
  { title: "Sun & Earth", subtitle: "Understand movement with an interactive scene", icon: "☀", href: "/explore?topic=sun-earth-motion", tag: "Explore" },
  { title: "Circuit components", subtitle: "Inspect a battery, switch and bulb as a DOT diagram (not an electrical simulation)", icon: "⚡", href: "/explore?topic=circuit-components", tag: "Explore" },
  { title: "How DOT explains motion", subtitle: "Watch a guided, step-by-step visual explanation", icon: "◌", href: "/infographic?topic=sun-earth-motion", tag: "Infographic" },
] as const;

/** A learner-first Home; unrecognized prompts never trigger a model call. */
export default function StudentHome(): JSX.Element {
  const [prompt, setPrompt] = useState("");
  const [intent, setIntent] = useState<StudentLearningIntent>("explore");
  const [status, setStatus] = useState("");

  const submitPrompt = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const route = resolveStudentLearningPrompt(prompt, intent);
    if (!route) {
      setStatus(
        prompt.trim().length === 0
          ? "Enter a topic to begin. Try “How does Earth move?”"
          : "This offline demo currently supports Sun/Earth motion and simple circuit components in Explore. The Infographic lesson remains Sun/Earth only."
      );
      return;
    }
    setStatus(
      route === "/explore?topic=circuit-components"
        ? "Opening the authored circuit-components DOT diagram."
        : "Opening the verified Sun & Earth learning scene."
    );
    // A fixed allowlisted path only: never send the typed prompt to a server,
    // place it in navigation parameters, or assume an AI-generated response.
    window.location.assign(route);
  };

  return (
    <main aria-label="DOT AI student home"
      className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#07101e] text-white">
      <StudentNavigation active="home" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-24 h-96 w-[min(95vw,900px)] -translate-x-1/2 rounded-full bg-blue-700/[0.15] blur-[110px]" />
        <div className="absolute right-[-8%] top-[35%] h-72 w-72 rounded-full bg-violet-600/[0.10] blur-[95px]" />
        <div className="absolute bottom-10 left-[-10%] h-72 w-72 rounded-full bg-cyan-600/[0.08] blur-[95px]" />
      </div>

      <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 pb-20 pt-20 text-center sm:px-6 sm:pt-28">
        <span className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-300/20 bg-blue-400/[0.06] px-4 py-2 text-xs font-medium tracking-wide text-blue-200">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
          A new way to learn visually
        </span>
        <h1 aria-label="What would you like to understand?" className="max-w-4xl text-balance text-4xl font-semibold tracking-[-0.055em] text-white sm:text-6xl lg:text-[4.45rem] lg:leading-[1.1]">
          What would you like <span className="bg-gradient-to-r from-[#89b6ff] via-[#a7a8ff] to-[#d2a8ff] bg-clip-text text-transparent">to understand?</span>
        </h1>
        <p className="mt-6 max-w-xl text-pretty text-base leading-7 text-slate-400 sm:text-lg">
          Go beyond text. Explore ideas as real, editable visual scenes, then learn how they work step by step.
        </p>

        <form onSubmit={submitPrompt} aria-label="Learn a concept with DOT"
          className="mt-12 w-full max-w-2xl rounded-[26px] border border-blue-200/15 bg-[#101b2c]/95 p-4 text-left shadow-[0_24px_90px_rgba(1,7,24,0.55)] ring-1 ring-white/[0.03] sm:p-5">
          <label htmlFor="dot-learning-prompt"
            className="mb-3 block text-sm font-medium text-slate-200">
            Ask DOT what you want to understand
          </label>
          <textarea id="dot-learning-prompt" name="learning-prompt"
            value={prompt} onChange={(event) => { setPrompt(event.target.value); setStatus(""); }}
            maxLength={500} rows={3}
            placeholder="e.g. How does Earth move around the Sun?"
            aria-label="Ask DOT what you want to understand"
            className="block w-full resize-y rounded-xl border border-white/10 bg-[#081222] px-4 py-3 text-base leading-6 text-white outline-none placeholder:text-slate-500 focus-visible:border-blue-300/60 focus-visible:ring-2 focus-visible:ring-blue-500/20" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <fieldset className="flex flex-wrap gap-2">
              <legend className="sr-only">Choose a learning view</legend>
              <label className={"cursor-pointer rounded-xl border px-4 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-blue-400/50 " +
                (intent === "explore" ? "border-blue-400/60 bg-blue-400/15 text-white" : "border-white/10 text-slate-300 hover:bg-white/5")}>
                <input type="radio" name="learning-view" value="explore"
                  checked={intent === "explore"} onChange={() => setIntent("explore")}
                  className="mr-2 accent-blue-400" />
                Explore
              </label>
              <label className={"cursor-pointer rounded-xl border px-4 py-2 text-sm transition-colors focus-within:ring-2 focus-within:ring-blue-400/50 " +
                (intent === "infographic" ? "border-blue-400/60 bg-blue-400/15 text-white" : "border-white/10 text-slate-300 hover:bg-white/5")}>
                <input type="radio" name="learning-view" value="infographic"
                  checked={intent === "infographic"} onChange={() => setIntent("infographic")}
                  className="mr-2 accent-blue-400" />
                Infographic
              </label>
            </fieldset>
            <button type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-700/20 transition hover:from-blue-500 hover:to-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
              Visualize <span aria-hidden="true">↗</span>
            </button>
          </div>
          <p aria-live="polite" role="status" className="mt-3 min-h-5 text-sm text-amber-100/85">{status}</p>
        </form>

        <div className="mt-5 flex w-full max-w-2xl flex-col gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-400/[0.06] px-5 py-4 text-left sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-200">Featured · curated DOT illustrations</p>
            <p className="mt-1 text-sm leading-6 text-slate-200">
              Start with Rocket, inspect individual parts and zoom into DOT particles. Also explore Flower, Planet and Neural Network.
            </p>
          </div>
          <a href={adaptiveExploreHref} aria-label="Explore curated adaptive DOT illustrations"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-cyan-300 px-4 py-3 text-sm font-semibold text-[#06202a] transition-colors hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
            Explore DOT objects <span aria-hidden="true" className="ml-1.5">↗</span>
          </a>
        </div>
        <p className="mt-4 max-w-2xl text-xs leading-5 text-slate-500">
          Curated offline demo: Explore supports Sun/Earth and simple circuit lessons; adaptive DOT offers four authored object illustrations. The Infographic lesson remains Sun/Earth only. Typed prompts cannot generate arbitrary new objects or simulations.
        </p>

        <section aria-label="Suggested visual lessons" className="mt-16 w-full max-w-4xl text-left sm:mt-20">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.19em] text-blue-300/80">Start exploring</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Try a visual lesson</h2>
            </div>
            <span className="text-xs text-slate-500">No account or API key needed</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {suggestedTopics.map((topic) => (
              <a key={topic.href} href={topic.href}
                className={"group relative flex min-h-44 flex-col justify-between overflow-hidden rounded-[24px] border border-white/10 p-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
                  (topic.href === adaptiveExploreHref
                    ? "bg-gradient-to-br from-[#0c3043] via-[#152a48] to-[#22224d] ring-1 ring-cyan-300/25 hover:border-cyan-300/60 sm:col-span-2"
                    : "bg-[#101d31]/85 hover:border-blue-300/40 hover:bg-[#172844]")}>
                <div aria-hidden="true" className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-blue-600/[0.13] blur-2xl" />
                <div className="relative flex items-start justify-between gap-3">
                  <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-400/[0.09] text-2xl text-blue-200">{topic.icon}</span>
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">{topic.tag}</span>
                </div>
                <div className="relative mt-5">
                  <h3 className="text-lg font-semibold text-slate-100">{topic.title}<span aria-hidden="true" className="ml-2 text-blue-300">↗</span></h3>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-slate-400">{topic.subtitle}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
