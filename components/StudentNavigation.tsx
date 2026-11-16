"use client";

import Link from "next/link";
import type { JSX } from "react";
import DotLocalAccountMenu from "@/components/DotLocalAccountMenu";
import { useDotLocalAuthAvailability } from "@/components/DotLocalAuthAvailability";

export interface StudentNavigationProps {
  readonly active: "home" | "explore" | "infographic";
}

/** Shared student-first navigation, separate from the legacy Engine Lab mode. */
export default function StudentNavigation({ active }: StudentNavigationProps): JSX.Element {
  const localAuthEnabled = useDotLocalAuthAvailability();
  const linkClass = (selected: boolean) =>
    "rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 " +
    "focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
    (selected
      ? "bg-white/[0.12] text-white shadow-sm shadow-blue-500/10"
      : "text-slate-400 hover:bg-white/[0.07] hover:text-white");

  return (
    <header className="relative z-40 w-full border-b border-white/[0.08] bg-[#07101e]/95 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-10">
        <Link href="/" aria-label="DOT AI home"
          className="group flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-cyan-300">
          <span aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-400/30 bg-gradient-to-br from-blue-600 to-violet-600 text-xl font-black text-white shadow-lg shadow-blue-700/25">
            ●
          </span>
          <span className="text-base font-semibold tracking-tight text-white">DOT <span className="font-light text-slate-300">AI</span></span>
          <span className="hidden rounded-full border border-cyan-400/15 bg-cyan-400/[0.07] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-cyan-200 lg:inline">Learn visually</span>
        </Link>
        <nav aria-label="DOT learning navigation" className="flex min-w-0 flex-wrap items-center justify-end gap-1 sm:gap-2">
          <Link href="/" aria-current={active === "home" ? "page" : undefined}
            className={linkClass(active === "home")}>Home</Link>
          <Link href="/explore" aria-current={active === "explore" ? "page" : undefined}
            className={linkClass(active === "explore")}>Explore</Link>
          <Link href="/infographic" aria-current={active === "infographic" ? "page" : undefined}
            className={linkClass(active === "infographic")}>Infographic</Link>
          <Link href="/scene-studio" className={linkClass(false)}>Scene Studio</Link>
          <Link href="/studio"
            className="ml-1 rounded-xl border border-white/10 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-blue-300/30 hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
            Engine Lab <span aria-hidden="true" className="hidden sm:inline">↗</span>
          </Link>
          {localAuthEnabled && <DotLocalAccountMenu />}
        </nav>
      </div>
    </header>
  );
}
