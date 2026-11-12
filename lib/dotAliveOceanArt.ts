/**
 * DOT Alive C2 — deterministic ambient ocean art, generated locally.
 *
 * This is rendered into an offscreen bitmap ONCE per canvas resize.
 * The visible page still contains a single animated DOT canvas.
 */
import { dotAliveLightRays } from "./dotAliveVolumetricLight";

interface ReefSegment {
  readonly ax: number; readonly ay: number;
  readonly bx: number; readonly by: number;
  readonly color: "cyan" | "violet" | "coral";
  readonly width: number;
}
const clamp = (n: number, low: number, high: number) =>
  Math.min(high, Math.max(low, n));

export function createDotAliveReefSegments(
  width: number, height: number,
): ReefSegment[] {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width <= 0 || height <= 0) {
    throw new RangeError("Invalid DOT Alive ocean dimensions");
  }
  const stems: ReefSegment[] = [];
  const mobile = width < 640;
  const groups = mobile ? 2 : 3;
  // Keep the central 60% of the screen free of decorative coral.
  for (const side of [-1, 1] as const) {
    for (let group = 0; group < groups; group++) {
      const rootX = side < 0
        ? width * (0.025 + group * (mobile ? 0.070 : 0.050))
        : width * (0.975 - group * (mobile ? 0.070 : 0.050));
      const rootY = height * (0.965 - (group % 2) * 0.025);
      const size = Math.min(height * 0.18, width * (mobile ? 0.24 : 0.13));
      const color: ReefSegment["color"] =
        group % 3 === 0 ? "cyan" : group % 3 === 1 ? "coral" : "violet";
      for (let twig = -2; twig <= 2; twig++) {
        let x = rootX, y = rootY;
        for (let level = 0; level < 4; level++) {
          const step = size * (0.25 - level * 0.022);
          // Slightly different curvature/branching across each fan:
          // never perfectly mirrored mechanical triangles.
          const drift = Math.sin(
            (twig + 2) * 1.37 + group * 2.1 + level * 0.93,
          ) * step * 0.11;
          const dx = twig * step * (0.20 + 0.065 * level) + drift;
          const nx = side < 0
            ? clamp(x + dx, 0, width * 0.32)
            : clamp(x - dx, width * 0.68, width);
          const ny = y - step;
          stems.push({
            ax: x, ay: y, bx: nx, by: ny,
            color, width: Math.max(0.6, 2.8 - level * 0.55),
          });
          x = nx; y = ny;
        }
      }
    }
  }
  return stems;
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number, height: number,
): void {
  const water = ctx.createLinearGradient(0, 0, 0, height);
  water.addColorStop(0, "#095278");
  water.addColorStop(0.21, "#064263");
  water.addColorStop(0.58, "#052b47");
  water.addColorStop(1, "#031525");
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, width, height);

  // Broad turquoise sunlit gradient, without a bright central text overlay.
  const glow = ctx.createRadialGradient(
    width * 0.51, -height * 0.05, 0,
    width * 0.51, height * 0.02, Math.max(width * 0.64, height * 0.68),
  );
  glow.addColorStop(0, "rgba(75,234,255,0.48)");
  glow.addColorStop(0.24, "rgba(34,156,214,0.17)");
  glow.addColorStop(1, "rgba(1,20,43,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Feathered volume lighting: overlapping broad strokes rather than
  // hard-edged filled triangles. Pre-rasterized once per resize.
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const light of dotAliveLightRays(width, height)) {
    const beam = ctx.createLinearGradient(0, 0, 0, light.endY);
    beam.addColorStop(0, "rgba(138,239,255,0.16)");
    beam.addColorStop(0.28, "rgba(105,206,244,0.095)");
    beam.addColorStop(0.70, "rgba(79,159,214,0.035)");
    beam.addColorStop(1, "rgba(65,138,205,0)");
    // Wide faint outer edges, narrow brighter inner core.
    for (let pass = 0; pass < 5; pass++) {
      const spread = 1.45 - pass * 0.22;
      ctx.lineWidth = light.width * spread;
      ctx.lineCap = "round";
      ctx.globalAlpha = light.intensity * (0.10 + pass * 0.040);
      ctx.strokeStyle = beam;
      ctx.beginPath();
      ctx.moveTo(light.x, -height * 0.13);
      ctx.bezierCurveTo(
        light.x + light.bend * 0.12, height * 0.18,
        light.x + light.bend * 0.70, light.endY * 0.67,
        light.x + light.bend, light.endY,
      );
      ctx.stroke();
    }
  }
  ctx.restore();

  // Deep silhouettes on the edges; deliberately no rocks over logo text.
  for (const side of [-1, 1] as const) {
    ctx.save();
    if (side > 0) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    const far = ctx.createLinearGradient(0, height * 0.55, 0, height);
    far.addColorStop(0, "rgba(4,31,49,0.15)");
    far.addColorStop(1, "rgba(1,11,24,0.96)");
    ctx.fillStyle = far;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.61);
    ctx.bezierCurveTo(width * 0.035, height * 0.56,
      width * 0.07, height * 0.70,
      width * 0.10, height * 0.68);
    ctx.bezierCurveTo(width * 0.15, height * 0.71,
      width * 0.14, height * 0.86,
      width * 0.27, height);
    ctx.closePath();
    ctx.fill();

    const near = ctx.createLinearGradient(0, height * 0.72, 0, height);
    near.addColorStop(0, "rgba(2,22,34,0.55)");
    near.addColorStop(1, "#010c19");
    ctx.fillStyle = near;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.82);
    ctx.quadraticCurveTo(width * 0.055, height * 0.75,
      width * 0.10, height * 0.89);
    ctx.quadraticCurveTo(width * 0.12, height * 0.96,
      width * 0.19, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Floor glow and a few subdued, curved water caustics.
  const floor = ctx.createLinearGradient(0, height * 0.86, 0, height);
  floor.addColorStop(0, "rgba(25,148,193,0)");
  floor.addColorStop(1, "rgba(24,144,177,0.17)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, height * 0.85, width, height * 0.15);
  for (let i = 0; i < 7; i++) {
    const y = height * (0.925 + i * 0.010);
    ctx.strokeStyle = "rgba(116,228,255," + (0.030 + (i % 3) * 0.012) + ")";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(width * 0.22, y);
    ctx.bezierCurveTo(width * 0.37, y - 9,
      width * 0.61, y + 8, width * 0.78, y - 5);
    ctx.stroke();
  }

  // Organic side-reef branches: curved stems, soft colored bloom and
  // individually glowing DOT tips. Still safely outside the central brand.
  const colors = {
    cyan: ["rgba(68,192,222,0.50)", "#5bf2ff"],
    violet: ["rgba(178,110,224,0.43)", "#db9aff"],
    coral: ["rgba(255,143,105,0.48)", "#ffbf89"],
  } as const;
  ctx.save();
  for (const segment of createDotAliveReefSegments(width, height)) {
    const color = colors[segment.color];
    const midX = (segment.ax + segment.bx) / 2;
    const midY = (segment.ay + segment.by) / 2 - 2.5;
    ctx.strokeStyle = color[0];
    ctx.lineWidth = segment.width;
    ctx.lineCap = "round";
    ctx.shadowColor = color[1];
    ctx.shadowBlur = 4;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(segment.ax, segment.ay);
    ctx.quadraticCurveTo(midX, midY, segment.bx, segment.by);
    ctx.stroke();
    ctx.shadowBlur = 7;
    ctx.fillStyle = color[1];
    ctx.globalAlpha = 0.73;
    ctx.beginPath();
    ctx.arc(
      segment.bx, segment.by,
      Math.max(0.75, segment.width * 0.54),
      0, Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();

  // Ocean vignette keeps the central interface comfortably readable.
  const vignette = ctx.createRadialGradient(
    width * 0.50, height * 0.42, Math.min(width, height) * 0.20,
    width * 0.50, height * 0.42, Math.max(width, height) * 0.80,
  );
  vignette.addColorStop(0, "rgba(1,8,23,0)");
  vignette.addColorStop(1, "rgba(1,8,22,0.35)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

/** Rasterize static backdrop once at CSS resolution on initial load/resize. */
export function makeDotAliveOceanBackdrop(
  width: number, height: number,
): HTMLCanvasElement | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) ||
      width < 1 || height < 1 || width > 6000 || height > 6000) return null;
  try {
    const canvas = document.createElement("canvas");
    // Bound offscreen memory on wide/high-DPI displays. The cached bitmap is
    // atmospheric scenery, not the sharp DOT fish or particle typography.
    const scale = Math.min(1, 1920 / width, 1080 / height);
    canvas.width = Math.max(1, Math.ceil(width * scale));
    canvas.height = Math.max(1, Math.ceil(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawBackdrop(ctx, width, height);
    return canvas;
  } catch {
    return null;
  }
}

/** Only moving bubbles and motes are drawn each animation frame. */
export function renderDotAliveOcean(
  ctx: CanvasRenderingContext2D,
  width: number, height: number,
  elapsed: number, reducedMotion: boolean,
  backdrop: HTMLCanvasElement | null,
): void {
  if (backdrop) ctx.drawImage(backdrop, 0, 0, width, height);
  else drawBackdrop(ctx, width, height);

  const count = width < 640 ? 27 : 47;
  for (let i = 0; i < count; i++) {
    const baseX = (i * 127.733 + 31) % width;
    const baseY = (i * 243.731 + 17) % height;
    const rise = reducedMotion ? 0 : elapsed * (0.006 + (i % 4) * 0.003);
    const y = (baseY - (rise % height) + height) % height;
    const x = baseX + (reducedMotion ? 0 : Math.sin(i * 3.17 + elapsed / 2900) * 5);
    const radius = 0.9 + (i % 5) * 0.53;
    ctx.strokeStyle = "rgba(153,232,255," + (0.17 + (i % 3) * 0.05) + ")";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Depth-haze speckles, deterministic low alpha (behind the DOT fish).
  for (let i = 0; i < (width < 640 ? 25 : 49); i++) {
    const x = (i * 149.13 + 23) % width;
    const y = (i * 211.41 + 67) % (height * 0.85);
    ctx.fillStyle = "rgba(120,226,255," + (0.06 + (i % 4) * 0.023) + ")";
    ctx.fillRect(x, y, 1.2, 1.2);
  }
}
