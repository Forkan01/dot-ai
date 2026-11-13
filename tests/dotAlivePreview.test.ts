import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import RootPage from "../app/page";
import AlivePreviewPage from "../app/alive-preview/page";
import DotAlivePreview from "../components/DotAlivePreview";
import {
  denyDotPreviewInProduction,
  DOT_INTERNAL_PREVIEW_ROUTES,
} from "../lib/v1PrivateHostRoutePolicy";

const source = (path: string) =>
  readFileSync(resolve(process.cwd(), path), "utf8");
const render = () => renderToStaticMarkup(createElement(DotAlivePreview));

describe("DOT Alive A — isolated responsive single-canvas homepage preview", () => {
  it("renders a living canvas with a crisp accessible title fallback", () => {
    const html = render();
    expect(html).toContain('aria-label="DOT Alive aquarium homepage preview"');
    expect(html).toContain("<canvas");
    expect(html).toContain("DOT AI");
    expect(html).toContain("LEARN VISUALLY");
    expect(html).not.toContain("<img");
  });

  it("keeps one real DOM textarea and a native submit button", () => {
    const html = render();
    expect(html).toContain("<form");
    expect(html).toContain("<textarea");
    expect(html).toContain('name="learning-prompt"');
    expect(html).toContain('type="submit"');
    expect(html).toContain('aria-label="Ask DOT what you want to understand"');
    expect(html).toContain('aria-label="Visualize selected learning topic"');
  });

  it("offers a single direct animation input without a presentation-style mode picker", () => {
    const html = render();
    expect(html).toContain("Offline photosynthesis demo");
    expect(html).toContain('aria-label="Visualize selected learning topic"');
    expect(html).not.toContain('name="learning-view"');
    expect(html).not.toContain('value="infographic"');
    expect((html.match(/type="radio"/g) ?? [])).toHaveLength(0);
    const src = source("components/DotAlivePreview.tsx");
    expect(src).toContain("resolveOfflineDotAnimatedAnswer(topic)");
    expect(src).toContain("<DotAnimatedAnswerSession");
    expect(src).not.toContain("<DotAliveAiReviewSession");
  });

  it("has a keyboard-operable Options trigger", () => {
    const html = render();
    expect(html).toContain('aria-label="Options"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="dot-alive-options"');
  });

  it("keeps curated samples and conditional account access without showing unfinished Studio", () => {
    const src = source("components/DotAlivePreview.tsx");
    expect(src).toContain("/explore?topic=sun-earth-motion");
    expect(src).toContain("/explore?topic=circuit-components");
    expect(src).toContain("/explore?experience=adaptive");
    expect(src).not.toContain('"/infographic?topic=sun-earth-motion"');
    expect(src).toContain(">Samples</p>");
    expect(src).toContain("samples.map((item)");
    expect(src).toContain("localAuthEnabled &&");
    expect(src).toContain("<DotLocalAccountMenu />");
    expect(src).not.toContain("Engine Lab");
    expect(src).not.toContain('href="/studio"');
    expect(source("app/studio/page.tsx")).toContain("<DotWorkspace />");
  });

  it("preserves the existing offline learning resolver, never calls Gemini", () => {
    const code = source("components/DotAlivePreview.tsx");
    expect(code).toContain("resolveStudentLearningPrompt(prompt, intent)");
    expect(code).toContain("setLesson(dotAliveLessonFromRoute(route))");
    expect(code).not.toContain("window.location.assign(route)");
    expect(code).not.toContain("/api/byok");
    expect(code).not.toContain("/api/ai/plan");
    expect(code).not.toContain("GOOGLE_CLIENT_SECRET");
    expect(code).not.toContain("GEMINI_API_KEY");
  });

  it("keeps an accessible status area for unsupported topics", () => {
    const html = render();
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('role="status"');
    expect(source("components/DotAlivePreview.tsx"))
      .toContain("Arbitrary AI generation isn't enabled yet.");
  });

  it("does not put core inputs inside the decorative canvas", () => {
    const html = render();
    expect(html).toContain('aria-hidden="true"');
    expect(html.indexOf("</canvas>")).toBeLessThan(html.indexOf("<form"));
    expect(source("components/DotAliveCanvas.tsx")).toContain("pointer-events-none");
  });

  it("does not break the established root homepage during visual QA", () => {
    const root = renderToStaticMarkup(createElement(RootPage));
    expect(root).toContain("What would you like to understand?");
    const preview = renderToStaticMarkup(createElement(AlivePreviewPage));
    expect(preview).toContain("LEARN VISUALLY");
    expect(root).not.toContain('aria-label="DOT Alive aquarium homepage preview"');
  });

  it("denies the isolated preview and descendants in production", () => {
    expect(DOT_INTERNAL_PREVIEW_ROUTES).toContain("/alive-preview");
    expect(denyDotPreviewInProduction("/alive-preview", "production")).toBe(true);
    expect(denyDotPreviewInProduction("/alive-preview/test", "production")).toBe(true);
    expect(denyDotPreviewInProduction("/alive-preview", "development")).toBe(false);
  });

  it("uses existing DOT particle targets and loop with no remote assets", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain('from "@/lib/dotEngine"');
    expect(canvas).toContain("createDotAliveSchoolTargets(");
    expect(canvas).toContain("beginDotTransition(");
    expect(canvas).toContain("updateDotTransition(transition, elapsed)");
    expect(canvas).toContain("setTargets(dots");
    expect(canvas).not.toContain("fetch(");
    expect(canvas).not.toContain("<video");
    expect(canvas).not.toContain("<img");
  });

  it("implements reduced-motion still frames, resize cleanup and hidden-tab pause", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("prefers-reduced-motion: reduce");
    expect(canvas).toContain("document.hidden");
    expect(canvas).toContain("ResizeObserver");
    expect(canvas).toContain("resize?.disconnect()");
    expect(canvas).toContain('removeEventListener("visibilitychange"');
  });

  it("has exactly one semantic heading and no permanently visible central DOM branding", () => {
    const html = render();
    expect((html.match(/<h1\b/g) ?? [])).toHaveLength(1);
    expect(html).toContain('<div class="sr-only"><h1>DOT AI</h1><p>LEARN VISUALLY</p>');
    const src = source("components/DotAlivePreview.tsx");
    expect(src).toContain("onReady={setCanvasReady}");
    expect(src).toContain('data-dot-alive-text-fallback="true"');
    expect(src).toContain('canvasReady');
    expect(src).toContain('? "hidden"');
    expect(src).not.toContain('top-[40%] z-10 -translate-y-1/2 text-center sm:top-[40%]');
  });

  it("builds both title and tagline as separate DOT mask targets, not normal DOM text", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("DOT_ALIVE_BRAND_TITLE");
    expect(canvas).toContain("DOT_ALIVE_BRAND_TAGLINE, plan.taglineParticles");
    expect(canvas).toContain("plan.titleParticles");
    expect(canvas).toContain("plan.taglineParticles");
    expect(canvas).toContain("const targets = [...title, ...tagline]");
    expect(canvas).toContain('ctx.getImageData(');
    expect(canvas).not.toContain("wordmarkTargets(");
  });

  it("uses real DOT timeline transitions for both directions, never two unsynced loops", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain('phase === "gather"');
    expect(canvas).toContain('phase === "reform"');
    expect(canvas).toContain('phase === "brand"');
    expect(canvas).toContain("dotAliveFrameAt(elapsed)");
    expect(canvas).toContain("DOT_ALIVE_TIMELINE.morphMs");
    expect(canvas).toContain("DOT_ALIVE_TIMELINE.reformMs");
    expect(canvas).toContain("setTargets(dots, logo)");
    expect(canvas).toContain("setTargets(dots, school)");
  });

  it("shows a real visual text fallback if Canvas or either mask is unavailable", () => {
    const src = source("components/DotAlivePreview.tsx");
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(src).toContain("canvasReady");
    expect(src).toContain("DOT AI");
    expect(src).toContain("LEARN VISUALLY");
    expect(canvas).toContain("onReady?.(false)");
    expect(canvas).toContain("onReady?.(logo !== null)");
    expect(canvas).toContain("tagline.length !== plan.taglineParticles");
  });

  it("draws a stable particle wordmark with no requestAnimationFrame for reduced motion", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain('phase = reduced && logo ? "brand" : dotAliveFrameAt(elapsed).phase');
    expect(canvas).toContain("if (!document.hidden && !reduced && logo !== null)");
    expect(canvas).toContain('prefers-reduced-motion: reduce');
    expect(canvas).toContain("motion?.addEventListener?.");
  });

  it("uses individual glyph masks and explicit letter spacing for legibility", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("ctx.fillText(char, 0, glyphHeight / 2)");
    expect(canvas).toContain('role === "tagline" ? fontPx * 0.16');
    expect(canvas).toContain("allocateDotAliveGlyphCounts(");
    expect(canvas).toContain("sampleDotAliveGlyphInk(");
    expect(canvas).not.toContain('DOT_ALIVE_BRAND_TAGLINE.split("").join(" ")');
  });

  it("keeps distinct subtitle styling and stable spatial fish-to-glyph matching", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("matchDotAliveTargets(school, targets)");
    expect(canvas).toContain('role: "title" | "tagline"');
    expect(canvas).toContain('brandTargets?.[i]?.role === "tagline"');
    expect(canvas).toContain("tagline ? (width < 640 ? 1.14 : 1.42)");
    expect(canvas).toContain('dotAliveFishLightStyle(fish, fishes[fish.fish], i)');
  });

  it("samples curved transitions from the DOT clock without residual jumps", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("updateDotTransition(transition, elapsed)");
    expect(canvas).toContain("applyDotAliveArcMotion(");
    expect(canvas).toContain("if (finished) transition = null");
    expect(canvas).not.toContain("Math.random()");
  });

  it("reflows the current phase on resize without replaying the fish sequence", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("rebaseDotAliveDots(");
    expect(canvas).toContain("dotAliveResizeEaseMs(elapsed, phase)");
    expect(canvas).toContain("const initialized = previousDots.length > 0");
    expect(canvas).toContain('phase = reduced && logo ? "brand" : dotAliveFrameAt(elapsed).phase');
    expect(canvas).not.toContain("elapsed = 0;\\n      lastFrame = 0;\\n      paint();");
    expect(canvas).toContain("new ResizeObserver(scheduleResize)");
    expect(canvas).toContain("resizeFrameId = requestAnimationFrame(");
    expect(canvas).not.toContain("rebuild();\\n        start();");
  });

  it("skips redundant same-size rebuilds and preserves the existing frame scheduler", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("nextDpr === pixelRatio");
    expect(canvas).toContain("Math.abs(nextWidth - width) < 0.5");
    expect(canvas).toContain("Math.abs(nextHeight - height) < 0.5");
    expect(canvas).toContain("rebuild(true);");
    expect(canvas).toContain("resize?.disconnect()");
    expect(canvas).toContain("cancelAnimationFrame(resizeFrameId)");
  });

  it("renders semantic fish with articulated motion, not random moving blobs", () => {
    const canvas=source("components/DotAliveCanvas.tsx");
    const scene=source("lib/dotAliveScene.ts");
    expect(scene).toContain("dotAliveFishLocalPoint(i, portion)");
    expect(canvas).toContain("dotAliveFishLayout(width, height)");
    expect(canvas).toContain("dotAliveSwimOffset(");
    expect(canvas).toContain("dotAliveSwimEnvelope(");
    const lighting = source("lib/dotAliveFishLighting.ts");
    expect(lighting).toContain('part === "gill"');
    expect(lighting).toContain('part === "contour"');
    expect(lighting).toContain('part === "pupil"');
    expect(canvas).not.toContain("Math.random()");
  });

  it("caches scenic ocean geometry across frames and rebuilds it on resize only", () => {
    const canvas=source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("makeDotAliveOceanBackdrop(width, height)");
    expect(canvas).toContain("renderDotAliveOcean(ctx, width, height, elapsed, reduced, backdrop)");
    expect(canvas).toContain("new ResizeObserver(scheduleResize)");
    expect(canvas).toContain("rebaseDotAliveDots(");
  });

  it("retains screen-reader and static/reduced-motion branding without remote assets", () => {
    const canvas=source("components/DotAliveCanvas.tsx");
    const preview=source("components/DotAlivePreview.tsx");
    expect(preview).toContain('className="sr-only"');
    expect(preview).toContain("onReady={setCanvasReady}");
    expect(canvas).toContain('phase = reduced && logo ? "brand" : dotAliveFrameAt(elapsed).phase');
    expect(canvas).toContain("onReady?.(logo !== null)");
    expect(canvas).not.toContain("fetch(");
    expect(canvas).not.toContain("<img");
  });

  it("makes the large fish cruise rather than just flexing at fixed positions", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("dotAliveCruiseOffset(");
    expect(canvas).toContain("dotAliveSwimOffset(");
    expect(canvas).toContain("const x = dot.x + offset.x + (drift?.x ?? 0)");
    expect(canvas).toContain("const y = dot.y + offset.y + (drift?.y ?? 0)");
    expect(canvas).toContain("createDotAliveWakePoints(");
    expect(canvas).toContain('phase === "school"');
  });

  it("composes distant semantic DOT fish separately from branding targets", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("createDotAliveAmbientSchool(width, height)");
    expect(canvas).toContain("setTargets(ambientDots, ambientTargets)");
    expect(canvas).toContain("drawDotAliveAmbientSchool(");
    expect(canvas).toContain("dotAliveAmbientMotion(point, elapsed)");
    expect(canvas).toContain("if (reduced) return");
    expect(canvas).toContain("rebaseDotAliveDots(");
    expect(canvas).not.toContain("fetch(");
    expect(canvas).not.toContain("Math.random()");
  });

  it("retains the original particle morph and accessible fallback", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    const ui = source("components/DotAlivePreview.tsx");
    expect(canvas).toContain("setTargets(dots, logo)");
    expect(canvas).toContain("setTargets(dots, school)");
    expect(canvas).toContain("dotAliveFrameAt(elapsed)");
    expect(canvas).toContain("onReady?.(logo !== null)");
    expect(ui).toContain("onReady={setCanvasReady}");
    expect(ui).toContain('<h1>DOT AI</h1>');
    expect(ui).toContain("<p>LEARN VISUALLY</p>");
  });

  it("uses light-aware fish contour, scale glints and subtle body underpainting", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("dotAliveFishLightStyle(");
    expect(canvas).toContain("dotAliveFishAura(");
    expect(canvas).toContain("ctx.createRadialGradient(");
    expect(canvas).toContain("ctx.ellipse(");
    expect(canvas).toContain("style.haloAlpha");
    expect(canvas).not.toContain("Math.random()");
  });

  it("keeps the brand particle-only while making the tagline larger and brighter", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    const brand = source("lib/dotAliveBranding.ts");
    expect(canvas).toContain("tagline ? (width < 640 ? 1.14 : 1.42)");
    expect(canvas).toContain('["#ecfcff", "#e4f7ff", "#c9e9ff", "#f1deff"]');
    expect(canvas).toContain("i % 5 === 0 ? 0.15 : 0");
    expect(brand).toContain("mobile ? 0.46 : 0.43");
    expect(canvas).toContain("onReady?.(logo !== null)");
  });

  it("renders feathered ocean shafts with organic reefs and no hard triangles", () => {
    const ocean = source("lib/dotAliveOceanArt.ts");
    expect(ocean).toContain("dotAliveLightRays(width, height)");
    expect(ocean).toContain('ctx.globalCompositeOperation = "screen"');
    expect(ocean).toContain("ctx.bezierCurveTo(");
    expect(ocean).toContain("ctx.quadraticCurveTo(midX, midY, segment.bx, segment.by)");
    expect(ocean).not.toContain("ctx.moveTo(x - spread * 0.38, 0)");
  });

  it("carries the exact painted C4 fish pose into the first gather transition", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("lastPaintedSchoolPose[i * 2] = x");
    expect(canvas).toContain("lastPaintedSchoolPose[i * 2 + 1] = y");
    expect(canvas).toContain("lastPaintedSchoolPose = new Float64Array(school.length * 2)");
    const snapshot = canvas.indexOf(
      "applyDotAliveVisibleHandoff(dots, lastPaintedSchoolPose)");
    const target = canvas.indexOf("setTargets(dots, logo)", snapshot);
    const transition = canvas.indexOf("transition = beginDotTransition(", target);
    expect(snapshot).toBeGreaterThan(0);
    expect(target).toBeGreaterThan(snapshot);
    expect(transition).toBeGreaterThan(target);
  });

  it("transforms cinematic fish styling into the brand instead of flashing plain fish", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("dotAliveMorphAppearance(");
    expect(canvas).toContain("blendDotAliveHex(style.fill, brandColor, brandWeight)");
    expect(canvas).toContain("fishRadius * fishWeight + brandRadius * brandWeight");
    expect(canvas).toContain("aura.alpha * appearance.auraWeight");
    expect(canvas).toContain("fishHalo * fishWeight + brandHalo * brandWeight");
    expect(canvas).not.toContain("const halo = isSchool ? style.haloAlpha");
    expect(canvas).not.toContain("const radius = isSchool\\n      ? dot.radius");
  });

  it("keeps the live morphology, accessible fallback and no-reset resize invariants", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("rebaseDotAliveDots(");
    expect(canvas).toContain("dotAliveResizeEaseMs(elapsed, phase)");
    expect(canvas).toContain("onReady?.(logo !== null)");
    expect(canvas).toContain("dotAliveFrameAt(elapsed)");
    expect(canvas).toContain("if (!document.hidden && !reduced && logo !== null)");
    expect(canvas).not.toContain("fetch(");
    const preview = source("components/DotAlivePreview.tsx");
    expect(preview).toContain('<h1>DOT AI</h1>');
    expect(preview).toContain("<p>LEARN VISUALLY</p>");
  });

  it("places one semantic signature whale behind the four morphing fish", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    const ocean = canvas.indexOf("renderDotAliveOcean(ctx, width, height, elapsed, reduced, backdrop)");
    const whale = canvas.indexOf("renderDotAliveSignatureWhale(", ocean);
    const ambient = canvas.indexOf("drawDotAliveAmbientSchool(", whale);
    const foreground = canvas.indexOf("drawParticleSchool(", ambient);
    expect(ocean).toBeGreaterThan(0);
    expect(whale).toBeGreaterThan(ocean);
    expect(ambient).toBeGreaterThan(whale);
    expect(foreground).toBeGreaterThan(ambient);
    expect(canvas).toContain("signatureWhale = width >= 240 && height >= 360");
    expect(canvas).toContain("createDotAliveSignatureWhale(width, height)");
  });

  it("keeps the signature whale independent of the verified C4B morph pool", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(canvas).toContain("createBrandTargets(width, height, school)");
    expect(canvas).toContain("createDots(school.length, width, height)");
    expect(canvas).toContain("applyDotAliveVisibleHandoff(dots, lastPaintedSchoolPose)");
    expect(canvas).toContain("setTargets(dots, logo)");
    expect(canvas).toContain("setTargets(dots, school)");
    expect(canvas).not.toContain("setTargets(dots, signatureWhale)");
    expect(canvas).not.toContain("Math.random()");
  });

  it("rebuilds whale geometry on responsive reflow, not during every animation frame", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    const painter = source("lib/dotAliveSignatureWhaleCanvas.ts");
    const rebuildStart = canvas.indexOf("const rebuild = (force = false)");
    const frameStart = canvas.indexOf("const frame = (timestamp: number)");
    const planAt = canvas.indexOf("createDotAliveSignatureWhale(width, height)");
    expect(planAt).toBeGreaterThan(rebuildStart);
    expect(planAt).toBeLessThan(frameStart);
    expect(canvas).toContain("const schoolTime = elapsed % DOT_ALIVE_TIMELINE.totalMs");
    expect(canvas).toContain("rebaseDotAliveDots(");
    expect(painter).toContain('phase !== "school"');
    expect(painter).toContain("reducedMotion");
    expect(painter).not.toContain("requestAnimationFrame(");
    expect(painter).not.toContain("fetch(");
  });

  it("renders C5B jellyfish and living water behind the approved whale and fish", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    const ocean = canvas.indexOf("renderDotAliveOcean(ctx, width, height, elapsed, reduced, backdrop)");
    const water = canvas.indexOf("renderDotAliveLivingWater(ctx, livingWater, elapsed, phase, reduced)", ocean);
    const jelly = canvas.indexOf("renderDotAliveJellyfish(", water);
    const whale = canvas.indexOf("renderDotAliveSignatureWhale(", jelly);
    const fish = canvas.indexOf("drawParticleSchool(", whale);
    expect(ocean).toBeGreaterThan(0);
    expect(water).toBeGreaterThan(ocean);
    expect(jelly).toBeGreaterThan(water);
    expect(whale).toBeGreaterThan(jelly);
    expect(fish).toBeGreaterThan(whale);
  });

  it("rebuilds C5B plans only on resize and preserves existing seamless morph pool", () => {
    const canvas = source("components/DotAliveCanvas.tsx");
    const rebuildStart = canvas.indexOf("const rebuild = (force = false)");
    const frameStart = canvas.indexOf("const frame = (timestamp: number)");
    const water = canvas.indexOf("createDotAliveLivingWater(width, height)");
    const jelly = canvas.indexOf("createDotAliveJellyfish(width, height)");
    expect(water).toBeGreaterThan(rebuildStart);
    expect(jelly).toBeGreaterThan(rebuildStart);
    expect(water).toBeLessThan(frameStart);
    expect(jelly).toBeLessThan(frameStart);
    expect(canvas).toContain("rebaseDotAliveDots(");
    expect(canvas).toContain("applyDotAliveVisibleHandoff(dots, lastPaintedSchoolPose)");
    expect(canvas).toContain("setTargets(dots, logo)");
    expect(canvas).not.toContain("setTargets(dots, jellyfish)");
    expect(canvas).not.toContain("setTargets(dots, livingWater)");
  });

  it("retains reduced-motion branding and adds no assets, requests or extra RAF", () => {
    const jelly = source("lib/dotAliveJellyfishCanvas.ts");
    const water = source("lib/dotAliveLivingWater.ts");
    const canvas = source("components/DotAliveCanvas.tsx");
    expect(jelly).toContain('phase !== "school"');
    expect(jelly).toContain("reducedMotion");
    expect(water).toContain("if (!field || reducedMotion) return");
    expect(canvas).toContain("onReady?.(logo !== null)");
    expect(canvas).toContain("prefers-reduced-motion: reduce");
    expect(jelly).not.toContain("requestAnimationFrame(");
    expect(jelly).not.toContain("fetch(");
    expect(water).not.toContain("requestAnimationFrame(");
    expect(water).not.toContain("fetch(");
    const ui = source("components/DotAlivePreview.tsx");
    expect(ui).toContain('<h1>DOT AI</h1>');
    expect(ui).toContain("<p>LEARN VISUALLY</p>");
  });

  it("does not invoke any server call while prerendering the preview", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    try {
      render();
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
