import { describe, expect, it } from "vitest";
import { createDots, setTargets } from "../lib/dotEngine";
import { beginDotTransition, updateDotTransition } from "../lib/dotTransition";
import { applyDotAliveArcMotion } from "../lib/dotAliveArcMotion";

function fixture() {
  const dots = createDots(4, 200, 200);
  for (let i = 0; i < dots.length; i++) {
    dots[i].x = 10 + i * 10;
    dots[i].y = 25;
  }
  setTargets(dots, dots.map((_, i) => ({ x: 150 - i * 8, y: 120 })));
  const move = beginDotTransition(dots, 1000, 100, "ease-in-out");
  return { dots, move };
}

describe("DOT Alive C1 — fluid, bounded arc easing of existing DOT transitions", () => {
  it("starts from the exact unmodified DOT source targets", () => {
    const {dots, move} = fixture();
    const before = dots.map(dot => ({x:dot.x,y:dot.y}));
    updateDotTransition(move, 100);
    applyDotAliveArcMotion(move, 100, 16);
    expect(dots.map(dot => ({x:dot.x,y:dot.y}))).toEqual(before);
  });

  it("adds curved drift only at intermediate times", () => {
    const {dots, move} = fixture();
    updateDotTransition(move, 600);
    const direct = dots.map(dot => ({x:dot.x,y:dot.y}));
    applyDotAliveArcMotion(move, 600, 16);
    expect(dots.some((dot, i) =>
      Math.hypot(dot.x-direct[i].x, dot.y-direct[i].y) > 0.1)).toBe(true);
    expect(dots.every((dot, i) =>
      Math.hypot(dot.x-direct[i].x, dot.y-direct[i].y) < 17)).toBe(true);
  });

  it("finishes at the exact target with no residual offset", () => {
    const {dots,move} = fixture();
    updateDotTransition(move, 850);
    applyDotAliveArcMotion(move, 850, 16);
    expect(updateDotTransition(move, 1100)).toBe(true);
    applyDotAliveArcMotion(move, 1100, 16);
    expect(dots.every(dot =>
      dot.x===dot.targetX && dot.y===dot.targetY)).toBe(true);
  });

  it("cannot accumulate a positional offset across frames", () => {
    const {dots,move} = fixture();
    updateDotTransition(move, 500);
    applyDotAliveArcMotion(move, 500, 14);
    const once = dots.map(dot => ({x:dot.x,y:dot.y}));
    updateDotTransition(move, 500);
    applyDotAliveArcMotion(move, 500, 14);
    expect(dots.map(dot => ({x:dot.x,y:dot.y}))).toEqual(once);
  });

  it("is frame-rate independent for the same absolute transition time", () => {
    const a=fixture(),b=fixture();
    updateDotTransition(a.move, 600);
    applyDotAliveArcMotion(a.move,600,12);
    for (const t of [200, 320, 450, 520, 600]) {
      updateDotTransition(b.move,t);
      applyDotAliveArcMotion(b.move,t,12);
    }
    expect(b.dots.map(dot => ({x:dot.x,y:dot.y})))
      .toEqual(a.dots.map(dot => ({x:dot.x,y:dot.y})));
  });

  it("supports zero amplitude and distant short paths without drift", () => {
    const {dots,move}=fixture();
    updateDotTransition(move,600);
    const before=dots.map(dot=>({x:dot.x,y:dot.y}));
    applyDotAliveArcMotion(move,600,0);
    expect(dots.map(dot=>({x:dot.x,y:dot.y}))).toEqual(before);
  });

  it("rejects invalid times and unbounded curvature", () => {
    const {move}=fixture();
    for (const bad of [-1,NaN,Infinity,33]) {
      expect(()=>applyDotAliveArcMotion(move,600,bad)).toThrow();
    }
    expect(()=>applyDotAliveArcMotion(move,NaN,12)).toThrow();
  });
});
