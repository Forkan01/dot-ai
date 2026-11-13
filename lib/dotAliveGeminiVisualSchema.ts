/**
 * C8A local pilot: guide only JSON field shapes, NOT numerical or list sizes.
 *
 * Gemini may reject deep output schemas with many nested array maximums and
 * numerical bounds (HTTP 400). Keep the provider grammar light and enforce
 * exact versions, dimensions, geometry, IDs, dot budgets and review via
 * independent AM/AH/AJ runtime validators.
 */
const x = { type: "number" } as const;
const y = { type: "number" } as const;
const point = {
  type: "object",
  properties: { x, y },
  required: ["x", "y"],
  additionalProperties: false,
} as const;
const polyline = {
  type: "object",
  description: "Open 2+ points or closed 3+ points, without intersections required.",
  properties: {
    kind: { type: "string", enum: ["polyline"] },
    points: { type: "array", items: point },
    closed: { type: "boolean" },
  },
  required: ["kind", "points", "closed"],
  additionalProperties: false,
} as const;
const ellipse = {
  type: "object",
  description: "Ellipse entirely within 480x360 viewport; center 70..410 / 70..290 and radii <=55.",
  properties: {
    kind: { type: "string", enum: ["ellipse"] },
    cx: { type: "number" },
    cy: { type: "number" },
    rx: { type: "number" },
    ry: { type: "number" },
  },
  required: ["kind", "cx", "cy", "rx", "ry"],
  additionalProperties: false,
} as const;
const bezier = {
  type: "object",
  properties: {
    kind: { type: "string", enum: ["bezier"] },
    from: point,
    control1: point,
    control2: point,
    to: point,
  },
  required: ["kind", "from", "control1", "control2", "to"],
  additionalProperties: false,
} as const;

const geometry = {
  anyOf: [polyline, ellipse, bezier],
} as const;

export const DOT_ALIVE_GEMINI_VISUAL_SCHEMA = {
  type: "object",
  description: "A temporary educational DOT visual proposal, not a verified simulation.",
  properties: {
    format: { type: "string", enum: ["dot-ai-semantic-visual-plan"] },
    version: { type: "integer", description: "Exactly 1; checked by DOT locally." },
    topic: { type: "string", description: "A plain-text topic, 4 to 120 characters." },
    summary: { type: "string", description: "10 to 220 characters, plain text." },
    recipe: {
      type: "object",
      properties: {
        format: { type: "string", enum: ["dot-semantic-visual-recipe"] },
        version: { type: "integer", description: "Exactly 1; checked by DOT locally." },
        id: { type: "string", description: "Lowercase kebab-case ID, 1 to 48 characters." },
        label: { type: "string", description: "Plain short diagram label." },
        category: { type: "string", enum: ["space", "biology", "computing", "other"] },
        description: { type: "string", description: "Short diagram description." },
        viewport: {
          type: "object",
          properties: {
            width: { type: "integer", description: "Exactly 480; checked by DOT locally." },
            height: { type: "integer", description: "Exactly 360; checked by DOT locally." },
          },
          required: ["width", "height"],
          additionalProperties: false,
        },
        parts: {
          type: "array",
          description: "2 to 4 distinct visual parts. Every part has one matching teaching step.",
          items: {
            type: "object",
            properties: {
              id: { type: "string", description: "Unique lowercase kebab-case ID." },
              label: { type: "string" },
              meaning: { type: "string", description: "Scientifically cautious explanatory text." },
              color: { type: "string", description: "Literal six-digit #RRGGBB color." },
              paths: {
                type: "array",
                description: "1 to 3 independent DOT contour/structure/detail paths.",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string", description: "Unique lowercase path ID within its part." },
                    role: { type: "string", enum: ["contour", "structure", "detail"] },
                    geometry,
                  },
                  required: ["id", "role", "geometry"],
                  additionalProperties: false,
                },
              },
            },
            required: ["id", "label", "meaning", "color", "paths"],
            additionalProperties: false,
          },
        },
      },
      required: ["format", "version", "id", "label", "category",
        "description", "viewport", "parts"],
      additionalProperties: false,
    },
    steps: {
      type: "array",
      description: "Exactly one step per part with the same partId.",
      items: {
        type: "object",
        properties: {
          partId: { type: "string", description: "An existing unique part ID." },
          title: { type: "string", description: "3 to 120 characters." },
          explanation: { type: "string", description: "8 to 220 characters." },
          question: { type: "string", description: "8 to 180 characters." },
        },
        required: ["partId", "title", "explanation", "question"],
        additionalProperties: false,
      },
    },
  },
  required: ["format", "version", "topic", "summary", "recipe", "steps"],
  additionalProperties: false,
} as const;
