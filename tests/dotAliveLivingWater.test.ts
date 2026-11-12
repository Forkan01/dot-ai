import { describe, expect, it, vi } from "vitest";
import {
  createDotAliveLivingWater,
  dotAliveLivingWaterPose,
  renderDotAliveLivingWater,
} from "../lib/dotAliveLivingWater";

function mockContext() {
  const arc=vi.fn(),stroke=vi.fn(),fill=vi.fn();
  const ctx={
    save:vi.fn(),restore:vi.fn(),
    beginPath:vi.fn(),arc,fill,stroke,
    moveTo:vi.fn(),bezierCurveTo:vi.fn(),
    globalAlpha:1,fillStyle:"",strokeStyle:"",lineWidth:1,
  } as unknown as CanvasRenderingContext2D;
  return {ctx,arc,stroke,fill};
}

describe("DOT Alive C5B — subtle marine snow and living sea reflections", () => {
  it("keeps dynamic plankton and ribbon budgets small on all screens", () => {
    expect(createDotAliveLivingWater(320,568).motes).toHaveLength(24);
    expect(createDotAliveLivingWater(390,844).ribbons).toBe(2);
    expect(createDotAliveLivingWater(800,800).motes).toHaveLength(35);
    expect(createDotAliveLivingWater(1440,900).motes).toHaveLength(48);
    expect(createDotAliveLivingWater(1440,900).ribbons).toBe(3);
  });

  it("keeps luminous motes within the aquarium and clear of center branding", () => {
    for(const [w,h] of [[320,568],[390,844],[1440,900]]) {
      for(const mote of createDotAliveLivingWater(w,h).motes) {
        expect(mote.x).toBeGreaterThan(0);
        expect(mote.x).toBeLessThan(w);
        expect(mote.y).toBeGreaterThan(0);
        expect(mote.y).toBeLessThan(h);
        expect(mote.x < w*0.30 || mote.x > w*0.70 ||
          mote.y <= h*0.32 || mote.y >= h*0.63).toBe(true);
      }
    }
  });

  it("produces deterministic field plans for the same viewport", () => {
    expect(createDotAliveLivingWater(1440,900))
      .toEqual(createDotAliveLivingWater(1440,900));
  });

  it("drifts and softly glimmers without random or accumulating offsets", () => {
    const mote=createDotAliveLivingWater(1440,900).motes[4];
    const atTime=dotAliveLivingWaterPose(mote,3050,false);
    expect(atTime).toEqual(dotAliveLivingWaterPose(mote,3050,false));
    expect(Math.abs(atTime.x-mote.x)).toBeLessThanOrEqual(4.2);
    expect(Math.abs(atTime.y-mote.y)).toBeLessThanOrEqual(3.5);
    expect(atTime.alpha).toBeGreaterThan(0);
    expect(atTime.alpha).toBeLessThan(0.2);
  });

  it("returns a stable, deterministic still pose when reduced motion is set", () => {
    const mote=createDotAliveLivingWater(390,844).motes[1];
    expect(dotAliveLivingWaterPose(mote,9000,true)).toEqual({
      x:mote.x,y:mote.y,alpha:0.10*mote.depth,radius:mote.size,
    });
  });

  it("draws a small number of water motes and seafloor streaks in swim phase", () => {
    const field=createDotAliveLivingWater(1440,900);
    const {ctx,arc,stroke,fill}=mockContext();
    renderDotAliveLivingWater(ctx,field,2500,"school",false);
    expect(arc).toHaveBeenCalledTimes(field.motes.length);
    expect(stroke).toHaveBeenCalledTimes(3);
    expect(fill).toHaveBeenCalledTimes(field.motes.length);
  });

  it("does not create animations or draw while in reduced-motion mode", () => {
    const field=createDotAliveLivingWater(390,844);
    const {ctx,arc,stroke,fill}=mockContext();
    renderDotAliveLivingWater(ctx,field,2500,"brand",true);
    expect(arc).not.toHaveBeenCalled();
    expect(stroke).not.toHaveBeenCalled();
    expect(fill).not.toHaveBeenCalled();
  });

  it("remains visually subdued during particle-brand hold", () => {
    const field=createDotAliveLivingWater(390,844);
    const school=mockContext();
    const brand=mockContext();
    const schoolAlpha:number[]=[];
    const brandAlpha:number[]=[];
    Object.defineProperty(school.ctx,"globalAlpha",{
      set:(n:number)=>{schoolAlpha.push(n);},
      get:()=>schoolAlpha.at(-1)??1,
    });
    Object.defineProperty(brand.ctx,"globalAlpha",{
      set:(n:number)=>{brandAlpha.push(n);},
      get:()=>brandAlpha.at(-1)??1,
    });
    renderDotAliveLivingWater(school.ctx,field,4100,"school",false);
    renderDotAliveLivingWater(brand.ctx,field,4100,"brand",false);
    expect(brand.arc).toHaveBeenCalledTimes(field.motes.length);
    expect(brand.stroke).toHaveBeenCalledTimes(2);
    expect(brandAlpha.length).toBe(schoolAlpha.length);
    expect(brandAlpha[0]).toBeCloseTo(schoolAlpha[0]*0.34);
    expect(brandAlpha.at(-1)).toBeLessThan(schoolAlpha.at(-1)!);
  });

  it("rejects invalid viewport and motion input rather than leaking NaN DOTs", () => {
    for(const bad of [-1,0,NaN,Infinity,6001]){
      expect(()=>createDotAliveLivingWater(bad,900)).toThrow();
      expect(()=>createDotAliveLivingWater(1440,bad)).toThrow();
    }
    const mote=createDotAliveLivingWater(390,844).motes[0];
    expect(()=>dotAliveLivingWaterPose(mote,NaN,false)).toThrow();
    expect(()=>dotAliveLivingWaterPose(mote,-1,false)).toThrow();
    expect(()=>dotAliveLivingWaterPose({...mote,depth:Infinity},1200,false))
      .toThrow();
  });
});
