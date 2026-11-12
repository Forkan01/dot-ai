/**
 * DOT Alive C2 — deterministic ambient ocean art, generated locally.
 *
 * This is rendered into an offscreen bitmap ONCE per canvas resize.
 * The visible page still contains a single animated DOT canvas.
 */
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
      const size = Math.min(height * 0.14, width * (mobile ? 0.14 : 0.085));
      const color: ReefSegment["color"] =
        group % 3 === 0 ? "cyan" : group % 3 === 1 ? "coral" : "violet";
      for (let twig = -2; twig <= 2; twig++) {
        let x = rootX, y = rootY;
        for (let level = 0; level < 4; level++) {
          const step = size * (0.23 - level * 0.025);
          const dx = twig * step * (0.16 + 0.08 * level);
          const nx = clamp(x + dx, 0, width);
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

  // Soft, tapered shafts. Layered low alpha avoids hard triangular stripes.
  for (let i = 0; i < (width < 640 ? 5 : 8); i++) {
    const x = width * (0.17 + i * (width < 640 ? 0.16 : 0.095));
    const spread = width * (width < 640 ? 0.09 : 0.062);
    const ray = ctx.createLinearGradient(0, 0, 0, height * 0.83);
    ray.addColorStop(0, "rgba(105,229,255,0.070)");
    ray.addColorStop(0.6, "rgba(80,182,224,0.019)");
    ray.addColorStop(1, "rgba(70,145,205,0)");
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x - spread * 0.38, 0);
    ctx.lineTo(x + spread * 0.38, 0);
    ctx.lineTo(x + spread * 1.85, height * 0.85);
    ctx.lineTo(x - spread * 1.85, height * 0.85);
    ctx.closePath();
    ctx.fill();
  }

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

  // DOT-lit corals: short fixed paths with bright tip dots.
  const colors = {
    cyan: ["rgba(31,166,202,0.23)", "rgba(86,241,255,0.88)"],
    violet: ["rgba(147,79,198,0.20)", "rgba(197,121,255,0.86)"],
    coral: ["rgba(246,115,79,0.24)", "rgba(255,177,112,0.92)"],
  } as const;
  for (const segment of createDotAliveReefSegments(width, height)) {
    const color = colors[segment.color];
    ctx.strokeStyle = color[0];
    ctx.lineWidth = segment.width;
    ctx.beginPath();
    ctx.moveTo(segment.ax, segment.ay);
    ctx.lineTo(segment.bx, segment.by);
    ctx.stroke();
    ctx.fillStyle = color[1];
    ctx.globalAlpha = 0.46;
    ctx.beginPath();
    ctx.arc(segment.bx, segment.by, Math.max(0.55, segment.width * 0.48),
      0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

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
