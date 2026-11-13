import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  dotAliveLessonFromRoute, dotAliveAlternativeLesson,
  dotAliveLessonTitle,
} from "../lib/dotAliveUnifiedLesson";
import { resolveStudentLearningPrompt } from "../lib/studentLearningRoutes";
import { dotAliveHomeMode } from "../lib/dotAliveHomeRelease";
import { denyDotPreviewInProduction } from "../lib/v1PrivateHostRoutePolicy";

const source = (file: string) => readFileSync(
  resolve(process.cwd(), file), "utf8",
);

describe("DOT Alive C7 — unified offline learning journey", () => {
  it("maps every allowlisted offline destination to a typed in-page session", () => {
    expect(dotAliveLessonFromRoute("/explore?topic=sun-earth-motion"))
      .toEqual({ intent:"explore", topic:"sun-earth-motion" });
    expect(dotAliveLessonFromRoute("/explore?topic=circuit-components"))
      .toEqual({ intent:"explore", topic:"circuit-components" });
    expect(dotAliveLessonFromRoute("/infographic?topic=sun-earth-motion"))
      .toEqual({ intent:"infographic", topic:"sun-earth-motion" });
    expect(dotAliveLessonFromRoute("/explore?experience=adaptive"))
      .toEqual({ intent:"explore", topic:"adaptive-dot-objects" });
  });

  it("rejects unknown, injected and arbitrary routes without requesting AI", () => {
    for(const route of [
      "/api/ai/plan", "https://evil.example/scene",
      "/explore?topic=../../../etc/passwd",
      "/infographic?topic=circuit-components",
      "/studio", "/explore?topic=everything",
    ]) {
      expect(() => dotAliveLessonFromRoute(
        route as Parameters<typeof dotAliveLessonFromRoute>[0],
      )).toThrow(RangeError);
    }
    expect(resolveStudentLearningPrompt("Explain quantum teleportation","explore"))
      .toBeNull();
    expect(resolveStudentLearningPrompt("Explain quantum teleportation","infographic"))
      .toBeNull();
  });

  it("keeps exact compatibility with the original curated query resolver", () => {
    for (const [question, intent] of [
      ["How does Earth move?", "explore"],
      ["How does Earth move?", "infographic"],
      ["What does a switch do in a circuit?", "explore"],
    ] as const) {
      const route = resolveStudentLearningPrompt(question, intent);
      expect(route).not.toBeNull();
      if (route) {
        const lesson = dotAliveLessonFromRoute(route);
        expect(lesson.intent).toBe(intent);
      }
    }
    expect(resolveStudentLearningPrompt(
      "What does a switch do in a circuit?", "infographic",
    )).toBeNull();
  });

  it("only exposes the alternate lesson view for Sun and Earth", () => {
    const explore = dotAliveLessonFromRoute("/explore?topic=sun-earth-motion");
    const infographic = dotAliveAlternativeLesson(explore);
    expect(infographic).toEqual({
      intent:"infographic", topic:"sun-earth-motion",
    });
    expect(dotAliveAlternativeLesson(infographic!)).toEqual(explore);
    expect(dotAliveAlternativeLesson(dotAliveLessonFromRoute(
      "/explore?topic=circuit-components",
    ))).toBeNull();
    expect(dotAliveAlternativeLesson(dotAliveLessonFromRoute(
      "/explore?experience=adaptive",
    ))).toBeNull();
    expect(dotAliveLessonTitle(explore)).toBe("Sun and Earth motion");
    expect(dotAliveLessonTitle(dotAliveLessonFromRoute(
      "/explore?topic=circuit-components",
    ))).toBe("Circuit components");
    expect(dotAliveLessonTitle(dotAliveLessonFromRoute(
      "/explore?experience=adaptive",
    ))).toBe("Adaptive DOT objects");
  });

  it("submits all supported prompts inside the same DOT homepage component", () => {
    const ui = source("components/DotAlivePreview.tsx");
    expect(ui).toContain("resolveStudentLearningPrompt(prompt, intent)");
    expect(ui).toContain("setLesson(dotAliveLessonFromRoute(route))");
    expect(ui).toContain("if (lesson)");
    expect(ui).toContain("<DotAliveLearningSession lesson={lesson}");
    expect(ui).not.toContain("window.location.assign(route)");
    expect(ui).not.toContain("window.location.pushState(");
    expect(ui).not.toContain("fetch(");
    expect(ui).toContain("Arbitrary AI generation isn't enabled yet.");
  });

  it("opens three curated Options samples in-app without promoting infographic mode", () => {
    const ui = source("components/DotAlivePreview.tsx");
    const sampleRoutes = [
      "/explore?topic=sun-earth-motion",
      "/explore?topic=circuit-components",
      "/explore?experience=adaptive",
    ];
    for(const route of sampleRoutes) expect(ui).toContain(route);
    expect(ui).not.toContain('"/infographic?topic=sun-earth-motion"');
    expect(ui).toContain("event.preventDefault()");
    expect(ui).toContain("setLesson(dotAliveLessonFromRoute(item.href))");
    expect(ui).not.toContain("Explore workspace");
    expect(ui).not.toContain("Infographic workspace");
    expect(ui).not.toContain("Engine Lab");
    expect(ui).toContain("<DotLocalAccountMenu />");
  });

  it("reuses the existing authored Explore scene and bypasses URL for embedded lessons", () => {
    const explore = source("components/StudentExplore.tsx");
    expect(explore).toContain("embeddedTopic?: ExploreTopicId");
    expect(explore).toContain("if (embeddedTopic) return;");
    expect(explore).toContain("const resolvedTopic = embeddedTopic ?? topicInfo.topicId");
    expect(explore).toContain("getExploreLessonFixture(resolvedTopic)");
    expect(explore).toContain("embedded={embedded}");
    expect(explore).toContain('{!embedded && <StudentNavigation active="explore" />}');
    expect(explore).toContain("SolarSystemCanvas");
    expect(explore).toContain("StudentSceneFollowUp");
    expect(explore).toContain('!embedded && activeLesson.id === "sun-earth-motion"');
  });

  it("reuses the existing infographic guide without copying its scene or canvas logic", () => {
    const infographic = source("components/StudentInfographic.tsx");
    const lesson = source("components/InfographicLivePreview.tsx");
    expect(infographic).toContain('variant="student"');
    expect(infographic).toContain("embedded = false");
    expect(infographic).toContain('{!embedded && <StudentNavigation active="infographic" />}');
    expect(lesson).toContain("InfographicGuideControls");
    expect(lesson).toContain("InfographicGuidePlaybackControls");
    expect(lesson).toContain("renderMultiObjectScene");
  });

  it("mounts adaptive DOT objects in-page and preserves its real focus controls", () => {
    const adaptive = source("components/AkStudentAdaptiveExplore.tsx");
    const shell = source("components/DotAliveLearningSession.tsx");
    expect(adaptive).toContain("embedded = false");
    expect(adaptive).toContain('{!embedded && <StudentNavigation active="explore"/>}');
    // Embedded adaptive lessons must not offer a second, route-based exit.
    // The shell owns return-to-aquarium navigation; standalone stays intact.
    expect(adaptive).toMatch(/\{!embedded && \(\s*<Link href="\/explore"/);
    expect(adaptive).toContain("Use Aquarium to return to the main learning canvas.");
    expect(adaptive).toContain("Classic Explore lessons");
    expect(adaptive).toContain("AH_SEMANTIC_RECIPE_CATALOG");
    expect(adaptive).toContain("prepareAiFidelityBundle");
    expect(shell).toContain('<AdaptiveLesson embedded />');
    expect(shell).toContain('lesson.topic === "adaptive-dot-objects"');
  });

  it("gives students a keyboard-accessible return and vetted mode switching", () => {
    const shell = source("components/DotAliveLearningSession.tsx");
    const ui = source("components/DotAlivePreview.tsx");
    expect(shell).toContain('aria-label="Return to DOT Alive aquarium"');
    expect(shell).toContain("onClick={onClose}");
    expect(shell).toContain("onClick={() => onSwitch(other)}");
    expect(shell).toContain('aria-label="DOT visual learning session"');
    expect(shell).toContain('data-dot-learning-topic={lesson.topic}');
    expect(ui).toContain("setLesson(null)");
    expect(ui).toContain("onSwitch={setLesson}");
    expect(ui).toContain("setMenuOpen(false)");
  });

  it("does not change standalone lessons, homepage release mode or protected previews", () => {
    const root = source("app/page.tsx");
    const explorePage = source("app/explore/page.tsx");
    const infographicPage = source("app/infographic/page.tsx");
    const previewPage = source("app/alive-preview/page.tsx");
    expect(root).toContain('<DotAlivePreview mode="home" />');
    expect(root).toContain("<StudentHome />");
    expect(dotAliveHomeMode("production", undefined)).toBe("student");
    expect(dotAliveHomeMode("development", undefined)).toBe("alive");
    expect(denyDotPreviewInProduction("/alive-preview","production")).toBe(true);
    expect(explorePage).toContain("AkExplorePageSelector");
    expect(infographicPage).toContain("AlInfographicPageSelector");
    expect(previewPage).toContain("<DotAlivePreview />");
  });

  it("does not add a second aquarium loop, provider call, iframe or client release flag", () => {
    const shell = source("components/DotAliveLearningSession.tsx");
    const ui = source("components/DotAlivePreview.tsx");
    const canvas = source("components/DotAliveCanvas.tsx");
    for(const code of [shell, ui]) {
      expect(code).not.toContain("<iframe");
      expect(code).not.toContain("requestAnimationFrame(");
      expect(code).not.toContain("fetch(");
      expect(code).not.toContain("GEMINI_API_KEY");
      expect(code).not.toContain("DOT_ALIVE_HOME_ENABLED");
    }
    expect(canvas).toContain("applyDotAliveVisibleHandoff(dots, lastPaintedSchoolPose)");
    expect(canvas).toContain("rebaseDotAliveDots(");
    expect(shell).toContain("ssr: false");
  });
});
