import type { DotAlivePhase } from "./dotAliveBranding";

/** Slow drifting marine snow and faint, moving caustic streaks. */
export interface DotAliveWaterMote {
  readonly x: number;
  readonly y: number;
  readonly depth: number;
  readonly size: number;
  readonly speed: number;
}
export interface DotAliveWaterField {
  readonly width: number;
  readonly height: number;
  readonly motes: readonly DotAliveWaterMote[];
  readonly ribbons: number;
}
export interface DotAliveWaterPose {
  readonly x: number;
  readonly y: number;
  readonly alpha: number;
  readonly radius: number;
}
const fract = (n: number) => n - Math.floor(n);

export function createDotAliveLivingWater(
  width: number, height: number,
): DotAliveWaterField {
  if (![width,height].every(Number.isFinite) ||
      width < 1 || height < 1 || width > 6000 || height > 6000) {
    throw new RangeError("Invalid DOT Alive water viewport");
  }
  const mobile = width < 640;
  const count = mobile ? 24 : width < 1024 ? 35 : 48;
  const motes: DotAliveWaterMote[] = [];
  for (let i = 0; i < count; i++) {
    const u = fract((i + 1) * 0.6180339887498949);
    const v = fract((i + 1) * 0.7548776662466927);
    const x = width * (0.025 + 0.95 * u);
    let y = height * (0.13 + 0.69 * v);
    // Reserve the visual center for the DOT AI + LEARN VISUALLY text.
    if (x > width * 0.30 && x < width * 0.70 &&
        y > height * 0.32 && y < height * 0.63) {
      y = height * (i % 2 === 0 ? 0.25 : 0.72);
    }
    motes.push({
      x, y,
      depth: 0.32 + (i % 5) * 0.13,
      size: 0.50 + (i % 4) * 0.26,
      speed: 0.26 + (i % 6) * 0.095,
    });
  }
  return { width, height, motes, ribbons: mobile ? 2 : 3 };
}

export function dotAliveLivingWaterPose(
  mote: DotAliveWaterMote,
  elapsedMs: number,
  reducedMotion: boolean,
): DotAliveWaterPose {
  if (![mote.x,mote.y,mote.depth,mote.size,mote.speed,elapsedMs]
      .every(Number.isFinite) ||
      elapsedMs < 0 || mote.depth < 0 || mote.depth > 1 ||
      mote.size < 0 || mote.speed < 0) {
    throw new RangeError("Invalid DOT Alive plankton motion");
  }
  if (reducedMotion) {
    return { x:mote.x, y:mote.y, alpha:0.10*mote.depth, radius:mote.size };
  }
  const t = elapsedMs / 1000;
  return {
    x: mote.x + Math.sin(t*mote.speed + mote.x*0.018) * 4.2 * mote.depth,
    y: mote.y - Math.sin(t*mote.speed*0.72 + mote.y*0.016) * 3.5 * mote.depth,
    alpha: (0.08 + 0.038 * (1 + Math.sin(t*0.65+mote.x*0.04))) *
      mote.depth,
    radius: mote.size,
  };
}

/** Uses a cached plan and the EXISTING animation clock; never creates RAF. */
export function renderDotAliveLivingWater(
  ctx: CanvasRenderingContext2D,
  field: DotAliveWaterField | null,
  elapsedMs: number,
  phase: DotAlivePhase,
  reducedMotion: boolean,
): void {
  if (!field || reducedMotion) return;
  const {width,height} = field;
  const intensity = phase === "brand" ? 0.34 :
    phase === "gather" || phase === "reform" ? 0.55 : 1;
  ctx.save();
  for (const mote of field.motes) {
    const pose = dotAliveLivingWaterPose(mote,elapsedMs,false);
    ctx.globalAlpha = pose.alpha * intensity;
    ctx.fillStyle = "#b8f3ff";
    ctx.beginPath();
    ctx.arc(pose.x,pose.y,pose.radius,0,Math.PI*2);
    ctx.fill();
  }
  // Low contrast, curved water reflections near the seabed only.
  // Four inexpensive cubic paths, not hundreds of separately glowing dots.
  for (let i=0; i<field.ribbons; i++) {
    const phaseOffset = elapsedMs / 2100 + i * 1.35;
    const y = height * (0.78 + i*0.040);
    const drift = Math.sin(phaseOffset) * Math.min(11,width*0.018);
    ctx.strokeStyle = "#7ae7f2";
    ctx.globalAlpha = (0.028 + 0.014*Math.sin(phaseOffset)**2) *
      intensity;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(width*0.25+drift,y);
    ctx.bezierCurveTo(
      width*0.39+drift,y-4.2,
      width*0.60-drift,y+5.2,
      width*0.77-drift,y-1.8,
    );
    ctx.stroke();
  }
  ctx.restore();
}
