import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ExplorePage from "@/app/explore/page";
import {
  createExploreViewpointPreview,
} from "@/lib/exploreViewpointContract";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { createVisualObject } from "@/lib/visualObjects";
import {
  projectStudentCanvasPoint,
  createStudentCanvasViewport,
} from "@/lib/studentCanvasViewport";

const lesson = () => getExploreLessonFixture("circuit-components")!;
const preview = (id: string, objects = lesson().scene.objects) =>
  createExploreViewpointPreview(
    getCircuitExploreViewpoints(), lesson(), objects, id, 800, 600
  );
const source = () =>
  readFileSync(resolve(process.cwd(), "components/StudentExplore.tsx"), "utf8");
const handler = () => source()
  .split("const navigateToViewpoint = (viewpointId: string) => {")[1]
  ?.split("\n  };")[0] ?? "";

describe("E2-B RED — camera-only navigation preserves live scene and approval", () => {
  it("uses E2-A's two allowlisted circuit choices in authored order", () => {
    expect(getCircuitExploreViewpoints().views.map(v => v.id))
      .toEqual(["circuit-overview", "switch-focus"]);
  });
  it("restores exact identity camera without editing the scene", () => {
    const p = preview("circuit-overview");
    expect(p.camera).toEqual(createStudentCanvasViewport());
    expect(p.focusObjectId).toBeNull();
    expect(p.kind).toBe("overview");
  });
  it("centers the original live Switch point at zoom 2", () => {
    const p = preview("switch-focus");
    expect(p.camera).toEqual({zoom:2,offsetX:-400,offsetY:-276});
    const switchObj = lesson().scene.objects.find(o => o.id === "switch")!;
    const centered = projectStudentCanvasPoint(p.camera, {
      x:switchObj.position.x*800,y:switchObj.position.y*600,
    });
    expect(centered).toEqual({x:400,y:300});
  });
  it("focuses a moved Switch rather than its original fixture position", () => {
    const moved = lesson().scene.objects.map(object =>
      object.id === "switch"
        ? createVisualObject({...object,position:{x:0.25,y:0.2}})
        : object
    );
    expect(preview("switch-focus",moved).camera)
      .toEqual({zoom:2,offsetX:0,offsetY:60});
  });
  it("focus is view-only: returns no selection or mutation command fields", () => {
    const p = preview("switch-focus");
    expect(Object.keys(p).sort()).toEqual([
      "camera","description","focusObjectId","kind","title","viewpointId",
    ]);
    for (const key of ["scene","groups","selectionCommand","approvedVisualMoveCommand","undoReceipt"]) {
      expect(key in p).toBe(false);
    }
  });
  it("does not change DOT scene geometry, particles, or authored fixture records", () => {
    const l=lesson(),v=getCircuitExploreViewpoints();
    const before=JSON.stringify({l,v});
    createExploreViewpointPreview(v,l,l.scene.objects,"switch-focus",800,600);
    expect(JSON.stringify({l,v})).toBe(before);
  });
  it("does not allow unknown or cross-lesson viewpoint targets", () => {
    for (const id of ["", "sun-focus", "../switch-focus","unknown"]) {
      expect(() => preview(id)).toThrow(RangeError);
    }
  });
  it("blocks mismatched live scene/labels before a focus camera is produced", () => {
    const l = lesson();
    const wrong = l.scene.objects.map(o =>
      o.id === "switch" ? {...o,label:"Spoofed"} : o
    );
    expect(() => preview("switch-focus",wrong)).toThrow(RangeError);
  });
  it("does not call a model API for any view navigation", () => {
    const spy=vi.spyOn(globalThis,"fetch");
    try {
      preview("switch-focus");
      preview("circuit-overview");
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
  it("the student event handler calls only viewport and feedback state setters", () => {
    const body=handler();
    expect(body).toContain("setViewport(result.camera)");
    expect(body).toContain("setViewpointFeedback(");
    for (const forbidden of [
      "setSceneCommand(","setSelectedObjectId(","setObjects(",
      "setApprovedVisualMoveCommand(","setUndoApprovedMoveCommand(",
      "setUndoReceipt(","setVisualProposal(",
    ]) expect(body).not.toContain(forbidden);
  });
  it("the click handler passes the real live scene and waits for a validated canvas", () => {
    const body=handler();
    expect(body).toContain("if (!liveSceneReady || !circuitViewpoints) return;");
    expect(body).toContain("currentObjects");
    expect(body).toContain("activeLesson");
    expect(body).toContain("window.innerWidth");
    expect(body).toContain("window.innerHeight");
  });
  it("previews a viewpoint only during an explicit click handler, not SSR", () => {
    const html=renderToStaticMarkup(createElement(ExplorePage));
    expect(html).toContain('aria-label="DOT Explore learning workspace"');
    expect((html.match(/<canvas\b/g) ?? [])).toHaveLength(1);
    expect(source()).toContain("onClick={() => navigateToViewpoint(viewpoint.id)}");
  });
  it("keeps the original Move/Return Earth, Apply, Undo and relationship pathways", () => {
    const s=source();
    for(const needle of [
      'activeLesson.id === "sun-earth-motion"',
      "setEarthMoved", "applyApprovedVisualMove", "undoLastApprovedMove",
      "createExploreRelationshipView(","selectObject(item.relatedObjectId)",
    ]) expect(s).toContain(needle);
  });
});
