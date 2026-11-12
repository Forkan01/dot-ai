import type { AliveFish } from "./dotAliveScene";
import { dotAliveCruiseOffset } from "./dotAliveCruisePaths";
import { dotAliveSwimEnvelope } from "./dotAliveFishMotion";

export interface DotAliveWakePoint {
  readonly x: number;
  readonly y: number;
  readonly fish: number;
  readonly radius: number;
  readonly alpha: number;
}

/**
 * Small, bounded DOT wake ribbons behind the four main fish.
 * Wake points fade to zero at the school phase boundaries, preventing
 * persistent trails from obscuring the fish↔text transition.
 */
export function createDotAliveWakePoints(
  fishes: readonly AliveFish[],
  elapsedMs: number,
  schoolDurationMs: number,
  width: number,
  height: number,
  energy = 1,
): DotAliveWakePoint[] {
  if (![elapsedMs,schoolDurationMs,width,height,energy].every(Number.isFinite) ||
      elapsedMs < 0 || schoolDurationMs <= 0 || width <= 0 || height <= 0 ||
      energy < 0 || energy > 1) {
    throw new RangeError("Invalid DOT Alive wake parameters");
  }
  if (elapsedMs >= schoolDurationMs || energy === 0) return [];
  const strength=dotAliveSwimEnvelope(elapsedMs,schoolDurationMs)*energy;
  if (strength < 0.001) return [];

  const wake: DotAliveWakePoint[] = [];
  for (let f=0;f<fishes.length;f++){
    const fish=fishes[f];
    const cruise=dotAliveCruiseOffset(
      fish,f,elapsedMs,schoolDurationMs,width,height,energy,
    );
    const tailX=fish.x - fish.direction*fish.length*0.51 + cruise.x;
    const tailY=fish.y + cruise.y;
    const spacing=width<640 ? 2.9 : 4.8;
    const amplitude=Math.min(5.5,fish.length*0.025);
    for(let index=0;index<12;index++){
      const x=tailX-fish.direction*(5+index*spacing);
      const y=tailY+Math.sin(elapsedMs/660+index*0.63+f*1.8)*amplitude;
      if(x<2||x>width-2||y<2||y>height-2)continue;
      wake.push({
        x,y,fish:f,
        radius:0.50+(index%3)*0.20,
        alpha:strength*(1-index/12)*0.31,
      });
    }
  }
  return wake;
}
