import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ExplorePage from "@/app/explore/page";
import InfographicPage from "@/app/infographic/page";
import StudioPage from "@/app/studio/page";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { createExploreRelationshipView } from "@/lib/exploreLessonRelationships";

const file=(name:string)=>readFileSync(resolve(process.cwd(),name),"utf8");
const explore=()=>file("components/StudentExplore.tsx");
const canvas=()=>file("components/SolarSystemCanvas.tsx");

describe("E1-C RED — semantic relationships in the existing Explore inspector",()=>{
  it("keeps one DOT Canvas2D element and one Explore canvas component",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect((html.match(/<canvas\b/g)||[])).toHaveLength(1);
    expect((canvas().match(/<canvas\b/g)||[])).toHaveLength(1);
    expect((explore().match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
  });
  it("shows the accessible Explore scene relationships section",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect(html).toContain('aria-label="Explore scene relationships"');
  });
  it("offers a no-selection hint rather than assigning a guessed object",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect(html).toContain("Select an object to see its relationships");
  });
  it("projects data via the accepted pure authored E1-C relationship helper",()=>{
    expect(explore()).toContain("createExploreRelationshipView(");
    expect(explore()).toContain("activeLesson");
    expect(explore()).toContain("currentObjects");
    expect(explore()).toContain("currentSelectedId");
  });
  it("avoids a projector call until the real selected scene matches its fixture",()=>{
    expect(explore()).toMatch(/liveSceneReady\s*\?\s*createExploreRelationshipView\(/);
  });
  it("renders real related objects in authored lesson relation order",()=>{
    expect(explore()).toContain("relationshipView.items.map(");
    expect(explore()).toContain("item.relatedObjectLabel");
    expect(explore()).toContain("item.description");
  });
  it("distinguishes direction and conceptual relation kind",()=>{
    expect(explore()).toContain("item.direction");
    expect(explore()).toContain("item.kind");
  });
  it("uses the already accepted T15 selection command to focus a related object",()=>{
    const source=explore();
    expect(source).toContain("selectObject(item.relatedObjectId)");
    expect(source).toContain('type: "select"');
    expect(source).toContain("sceneCommand={sceneCommand}");
  });
  it("related-object controls remain accessible keyboard-native buttons",()=>{
    const source=explore();
    expect(source).toMatch(/relationshipView\.items\.map\(/);
    expect(source).toMatch(/<button[^>]*type="button"[^>]*onClick=\{\(\)\s*=>\s*selectObject\(item\.relatedObjectId\)\}/);
  });
  it("keeps relationship descriptions read-only and never auto-applies moves",()=>{
    const source=explore();
    expect(source).toContain("<StudentVisualMoveApproval");
    expect(source).toContain("<StudentApprovedMoveUndo");
    expect(source).toContain("<StudentVisualFollowUpProposal");
    expect(source).toContain("approvedVisualMoveCommand={approvedVisualMoveCommand}");
    expect(source).toContain("undoApprovedMoveCommand={undoApprovedMoveCommand}");
  });
  it("retains original lesson-specific teaching, rather than shape-only fallback",()=>{
    expect(explore()).toContain("createExploreLessonTeachingState(");
    expect(explore()).toContain("activeLesson, currentObjects, currentSelectedId, liveProperties");
  });
  it("keeps the accepted two-topic full-navigation reset boundary",()=>{
    expect(explore()).toContain('href="/explore?topic=sun-earth-motion"');
    expect(explore()).toContain('href="/explore?topic=circuit-components"');
    expect(explore()).toContain("<StudentExploreSession key={activeLesson.id}");
  });
  it("never adds a second renderer or current-flow physics engine",()=>{
    const source=explore();
    expect((source.match(/<SolarSystemCanvas\b/g)||[])).toHaveLength(1);
    expect(source).not.toContain("createElectricalPhysicsSimulation");
    expect(canvas()).toContain("renderMultiObjectScene(");
  });
  it("does not modify frozen Infographic and Studio SSR outputs",()=>{
    const info=renderToStaticMarkup(createElement(InfographicPage));
    const studio=renderToStaticMarkup(createElement(StudioPage));
    expect(info).toContain('aria-label="DOT student infographic page"');
    expect(studio).toContain("Shape Morph Demo");
  });
  it("keeps original Sun/Earth custom Move/Return Earth controls",()=>{
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect(html).toContain('aria-label="Move Earth"');
    expect(explore()).toContain('activeLesson.id === "sun-earth-motion"');
  });
  it("also grounds circuit links in the real accepted battery/switch/bulb fixture",()=>{
    const l=getExploreLessonFixture("circuit-components")!;
    expect(l.scene.objects.map(o=>o.id)).toEqual(["battery","switch","bulb"]);
    const relationships=createExploreRelationshipView(l,l.scene.objects,"switch");
    expect(relationships.items.map(r=>r.relatedObjectLabel))
      .toEqual(["Battery","Bulb"]);
  });
  it("leaves the original scene/renderer APIs and accepted lesson fixtures reusable",()=>{
    expect(canvas()).toContain("createExploreLessonPreview(");
    const l=getExploreLessonFixture("sun-earth-motion")!;
    expect(l.scene.objects.map(o=>o.id)).toEqual(["sun","earth"]);
    expect(l.dotCounts.map(c=>c.count)).toEqual([64,36]);
  });
});
