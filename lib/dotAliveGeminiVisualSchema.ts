/**
 * C8A: compact subset of JSON Schema supported by Gemini generateContent.
 * It guides shape only. The independent AM/AH/AJ validators still enforce
 * safe text, exact field sets, semantic IDs, geometrical fit, dot budgets,
 * complete learning order, and human review.
 *
 * No patterns, const, minLength, maxLength or unsupported JSON Schema features.
 */
const x = { type: "number", minimum: 24, maximum: 456 } as const;
const y = { type: "number", minimum: 24, maximum: 336 } as const;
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
    points: { type: "array", minItems: 2, maxItems: 12, items: point },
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
    cx: { type: "number", minimum: 70, maximum: 410 },
    cy: { type: "number", minimum: 70, maximum: 290 },
    rx: { type: "number", minimum: 3, maximum: 55 },
    ry: { type: "number", minimum: 3, maximum: 55 },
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
    version: { type: "integer", enum: [1] },
    topic: { type: "string", description: "A plain-text topic, 4 to 120 characters." },
    summary: { type: "string", description: "10 to 220 characters, plain text." },
    recipe: {
      type: "object",
      properties: {
        format: { type: "string", enum: ["dot-semantic-visual-recipe"] },
        version: { type: "integer", enum: [1] },
        id: { type: "string", description: "Lowercase kebab-case ID, 1 to 48 characters." },
        label: { type: "string", description: "Plain short diagram label." },
        category: { type: "string", enum: ["space", "biology", "computing", "other"] },
        description: { type: "string", description: "Short diagram description." },
        viewport: {
          type: "object",
          properties: {
            width: { type: "integer", enum: [480] },
            height: { type: "integer", enum: [360] },
          },
          required: ["width", "height"],
          additionalProperties: false,
        },
        parts: {
          type: "array", minItems: 2, maxItems: 4,
          description: "2 to 4 distinct visual parts. Every part has one matching teaching step.",
          items: {
            type: "object",
            properties: {
              id: { type: "string", description: "Unique lowercase kebab-case ID." },
              label: { type: "string" },
              meaning: { type: "string", description: "Scientifically cautious explanatory text." },
              color: { type: "string", description: "Literal six-digit #RRGGBB color." },
              paths: {
                type: "array", minItems: 1, maxItems: 3,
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
      type: "array", minItems: 2, maxItems: 4,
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
