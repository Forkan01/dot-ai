import type { GeminiDotTeachingStepV1 } from "@/lib/geminiDotOfflineBridge";

/**
 * E4-B3C-AD — deterministic DOT particle compositions for a familiar
 * photosynthesis concept illustration. This is a visual overlay, NOT a new
 * scene schema, biochemical simulation, LLM response or persisted editor
 * change. Every glyph is literally drawn from individually placed dots.
 */
export type PhotosynthesisStage = 0 | 1 | 2;
export type PhotosynthesisConcept =
  | "sunlight" | "leaf" | "carbon-dioxide" | "water"
  | "roots" | "sugar" | "oxygen";

export interface DotGlyphPoint {
  readonly x: number;
  readonly y: number;
}

export interface PhotosynthesisGlyph {
  readonly id: PhotosynthesisConcept;
  readonly label: string;
  readonly color: string;
  readonly dots: readonly DotGlyphPoint[];
  readonly activeStages: readonly PhotosynthesisStage[];
}

export interface PhotosynthesisFlow {
  readonly id: string;
  readonly label: string;
  readonly from: PhotosynthesisConcept;
  readonly to: PhotosynthesisConcept;
  readonly stage: PhotosynthesisStage;
  readonly color: string;
  readonly path: string;
}

export interface PhotosynthesisStoryStage {
  readonly index: PhotosynthesisStage;
  readonly title: string;
  readonly geminiText: string;
  readonly teachingNote: string;
  readonly focusConcepts: readonly PhotosynthesisConcept[];
}

export interface PhotosynthesisVisualStory {
  readonly width: 960;
  readonly height: 560;
  readonly glyphs: readonly PhotosynthesisGlyph[];
  readonly flows: readonly PhotosynthesisFlow[];
  readonly stages: readonly [
    PhotosynthesisStoryStage,
    PhotosynthesisStoryStage,
    PhotosynthesisStoryStage
  ];
  readonly readOnly: true;
  readonly synthetic: true;
  readonly providerRequests: 0;
  readonly sceneMutations: 0;
}

type Point = DotGlyphPoint;
const pt = (x: number, y: number): Point => ({ x, y });

function sample(
  count: number, projector: (t: number) => Point
): Point[] {
  if (!Number.isSafeInteger(count) || count < 2 || count > 256) {
    throw new RangeError("Invalid DOT illustration sample count");
  }
  return Array.from({ length: count }, (_, i) =>
    projector(i / (count - 1))
  );
}

function segment(a: Point, b: Point, count: number): Point[] {
  return sample(count, t => pt(
    a.x + (b.x - a.x) * t,
    a.y + (b.y - a.y) * t
  ));
}

function ellipse(cx: number, cy: number, rx: number, ry: number,
  count: number): Point[] {
  return sample(count, t => {
    const angle = 2 * Math.PI * t;
    return pt(cx + rx * Math.cos(angle), cy + ry * Math.sin(angle));
  });
}

function cubic(a: Point, b: Point, c: Point, d: Point,
  count: number): Point[] {
  return sample(count, t => {
    const u = 1 - t;
    return pt(
      u * u * u * a.x + 3 * u * u * t * b.x +
      3 * u * t * t * c.x + t * t * t * d.x,
      u * u * u * a.y + 3 * u * u * t * b.y +
      3 * u * t * t * c.y + t * t * t * d.y
    );
  });
}

function sunDots(): Point[] {
  const center = pt(166, 125);
  const rays = Array.from({ length: 10 }, (_, i) => {
    const angle = 2 * Math.PI * i / 10;
    return segment(
      pt(center.x + 47 * Math.cos(angle), center.y + 47 * Math.sin(angle)),
      pt(center.x + 66 * Math.cos(angle), center.y + 66 * Math.sin(angle)),
      5
    );
  }).flat();
  return [...ellipse(center.x, center.y, 36, 36, 48),
    ...ellipse(center.x, center.y, 20, 20, 24), ...rays];
}

function leafShape(
  start: Point, tip: Point, controlA: Point, controlB: Point,
  otherA: Point, otherB: Point
): Point[] {
  return [
    ...cubic(start, controlA, controlB, tip, 34),
    ...cubic(tip, otherA, otherB, start, 34),
    ...segment(start, tip, 22),
  ];
}

function leafDots(): Point[] {
  const main = leafShape(
    pt(473, 303), pt(551, 203),
    pt(452, 231), pt(515, 184),
    pt(590, 231), pt(543, 301)
  );
  const side = leafShape(
    pt(490, 331), pt(400, 263),
    pt(452, 256), pt(415, 242),
    pt(394, 327), pt(442, 336)
  );
  return [...main, ...side,
    ...segment(pt(495, 411), pt(495, 299), 58),
    ...segment(pt(496, 360), pt(470, 326), 16)];
}

function rootDots(): Point[] {
  return [
    ...segment(pt(495, 413), pt(495, 467), 30),
    ...cubic(pt(495, 442), pt(479, 451), pt(461, 471), pt(445, 484), 25),
    ...cubic(pt(495, 455), pt(516, 463), pt(528, 471), pt(544, 484), 25),
    ...cubic(pt(492, 449), pt(485, 470), pt(477, 478), pt(475, 492), 20),
  ];
}

function waterDots(): Point[] {
  return [
    ...cubic(pt(164, 381), pt(153, 406), pt(119, 420), pt(143, 454), 30),
    ...cubic(pt(143, 454), pt(172, 477), pt(205, 447), pt(183, 420), 30),
    ...cubic(pt(183, 420), pt(173, 408), pt(165, 393), pt(164, 381), 16),
    ...cubic(pt(140, 433), pt(138, 441), pt(143, 448), pt(147, 450), 12),
  ];
}

function moleculeDots(cx: number, cy: number, r: number): Point[] {
  return ellipse(cx, cy, r, r, 32);
}

function carbonDots(): Point[] {
  return [
    ...moleculeDots(139, 275, 22),
    ...moleculeDots(91, 275, 17),
    ...moleculeDots(187, 275, 17),
    ...segment(pt(111, 275), pt(117, 275), 4),
    ...segment(pt(160, 275), pt(170, 275), 5),
  ];
}

function sugarDots(): Point[] {
  return [
    ...sample(73, t => {
      const sides = 6;
      const p = t * sides;
      const i = Math.min(Math.floor(p), sides - 1);
      const frac = p - i;
      const a = Math.PI / 6 + i * Math.PI / 3;
      const b = a + Math.PI / 3;
      return pt(802 + 41 * ((1 - frac) * Math.cos(a) + frac * Math.cos(b)),
        238 + 41 * ((1 - frac) * Math.sin(a) + frac * Math.sin(b)));
    }),
    ...segment(pt(780, 226), pt(824, 250), 19),
  ];
}

function oxygenDots(): Point[] {
  return [
    ...moleculeDots(782, 395, 24),
    ...moleculeDots(829, 395, 24),
    ...segment(pt(802, 390), pt(808, 390), 5),
    ...segment(pt(802, 400), pt(808, 400), 5),
  ];
}

function glyph(
  id: PhotosynthesisConcept, label: string, color: string,
  dots: readonly Point[], activeStages: readonly PhotosynthesisStage[]
): PhotosynthesisGlyph {
  if (dots.length < 24 ||
      dots.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y) ||
        p.x < 0 || p.x > 960 || p.y < 0 || p.y > 560)) {
    throw new RangeError("DOT concept glyph exceeds the illustration");
  }
  return { id, label, color, dots, activeStages };
}

const FLOW_DEFINITIONS: readonly PhotosynthesisFlow[] = [
  { id: "light-to-leaf", label: "Light energy",
    from: "sunlight", to: "leaf", stage: 0,
    color: "#fbbf24", path: "M 241 144 Q 345 151 415 237" },
  { id: "co2-to-leaf", label: "CO₂ from air",
    from: "carbon-dioxide", to: "leaf", stage: 1,
    color: "#9fb4ff", path: "M 226 277 Q 331 268 407 275" },
  { id: "water-to-root", label: "H₂O from soil",
    from: "water", to: "roots", stage: 1,
    color: "#38bdf8", path: "M 232 430 Q 352 456 436 455" },
  { id: "sugar-from-leaf", label: "Sugar for the plant",
    from: "leaf", to: "sugar", stage: 2,
    color: "#fcd34d", path: "M 591 239 Q 653 213 722 230" },
  { id: "oxygen-from-leaf", label: "O₂ released",
    from: "leaf", to: "oxygen", stage: 2,
    color: "#9de7e1", path: "M 584 312 Q 664 369 721 393" },
];

export function buildPhotosynthesisVisualStory(
  lessonSteps: readonly GeminiDotTeachingStepV1[]
): PhotosynthesisVisualStory {
  // Explicitly curated visual meaning for THIS approved one-topic pilot.
  // Do not pretend arbitrary future LLM text has been semantically grounded.
  if (!Array.isArray(lessonSteps) || lessonSteps.length !== 3 ||
      lessonSteps.some((step, i) =>
        !step || step.index !== i + 1 ||
        step.heading !== (["Capture", "Mix", "Make"][i]) ||
        typeof step.explanation !== "string" ||
        step.explanation.length < 15 || step.explanation.length > 180)) {
    throw new RangeError("AD requires the fixed three-stage photosynthesis pilot");
  }

  const glyphs: PhotosynthesisGlyph[] = [
    glyph("sunlight", "Sunlight", "#fbbf24", sunDots(), [0]),
    glyph("leaf", "Green leaves", "#4ade80", leafDots(), [0, 1, 2]),
    glyph("roots", "Roots", "#a3e635", rootDots(), [1]),
    glyph("carbon-dioxide", "CO₂", "#a5b4fc", carbonDots(), [1]),
    glyph("water", "H₂O", "#38bdf8", waterDots(), [1]),
    glyph("sugar", "Sugar", "#fcd34d", sugarDots(), [2]),
    glyph("oxygen", "O₂", "#99f6e4", oxygenDots(), [2]),
  ];
  const stages: PhotosynthesisVisualStory["stages"] = [
    {
      index: 0, title: lessonSteps[0].heading,
      geminiText: lessonSteps[0].explanation,
      teachingNote: "Chlorophyll in green leaves absorbs light energy. Light powers the process—it is not a material mixed with water.",
      focusConcepts: ["sunlight", "leaf"],
    },
    {
      index: 1, title: lessonSteps[1].heading,
      geminiText: lessonSteps[1].explanation,
      teachingNote: "Roots absorb water from the soil. Carbon dioxide enters leaves from the air. The plant uses light energy to transform these inputs.",
      focusConcepts: ["water", "roots", "carbon-dioxide", "leaf"],
    },
    {
      index: 2, title: lessonSteps[2].heading,
      geminiText: lessonSteps[2].explanation,
      teachingNote: "The process stores energy in sugars that support plant growth and releases oxygen into the surrounding air.",
      focusConcepts: ["leaf", "sugar", "oxygen"],
    },
  ];
  return {
    width: 960, height: 560,
    glyphs, flows: FLOW_DEFINITIONS.map(flow => ({ ...flow })),
    stages,
    readOnly: true, synthetic: true, providerRequests: 0, sceneMutations: 0,
  };
}
