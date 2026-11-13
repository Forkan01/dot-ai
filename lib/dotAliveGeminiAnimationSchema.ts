/**
 * Gemini guidance-only schema for DOT animation V1.
 * Avoid large nested enum lists, numeric min/max, minItems/maxItems and
 * unions: Gemini can reject complex structured outputs with HTTP 400.
 *
 * This schema does NOT validate output. DOT's own exact-field, finite,
 * size, object-reference, action-timing and compiled-point guards do.
 */
const point = {
  type: "object",
  properties: {
    x: { type: "number" },
    y: { type: "number" },
  },
  required: ["x", "y"],
  additionalProperties: false,
} as const;

export const DOT_GEMINI_ANIMATION_SCHEMA = {
  type: "object",
  properties: {
    format: { type: "string", enum: ["dot-animated-answer"] },
    version: { type: "integer", description: "Always 1" },
    id: { type: "string", description: "Unique lowercase kebab-case plan ID" },
    question: { type: "string", description: "The exact user question" },
    answer: { type: "string", description: "One short scientifically cautious sentence" },
    viewport: {
      type: "object",
      properties: {
        width: { type: "integer", description: "480" },
        height: { type: "integer", description: "360" },
      },
      required: ["width", "height"],
      additionalProperties: false,
    },
    durationMs: { type: "integer", description: "Timeline duration 6000 to 24000 milliseconds" },
    objects: {
      type: "array",
      description: "3 to 6 recognizable named objects with simple DOT path geometry",
      items: {
        type: "object",
        properties: {
          id: { type: "string", description: "Unique lowercase kebab-case identity" },
          label: { type: "string", description: "Short recognizable visual object name" },
          kind: {
            type: "string",
            enum: ["organism", "source", "material", "product", "environment"],
          },
          motion: { type: "string", enum: ["still", "sway", "glow"] },
          color: { type: "string", description: "Six-digit literal #RRGGBB" },
          anchor: point,
          paths: {
            type: "array",
            description: "1 to 4 simple contours, structures or details",
            items: {
              type: "object",
              properties: {
                id: { type: "string", description: "Unique lowercase path ID within object" },
                role: { type: "string", enum: ["contour", "structure", "detail"] },
                closed: { type: "boolean" },
                points: {
                  type: "array",
                  description: "2 to 12 points, connected in order; at least 3 if closed",
                  items: point,
                },
              },
              required: ["id", "role", "closed", "points"],
              additionalProperties: false,
            },
          },
        },
        required: ["id", "label", "kind", "motion", "color", "anchor", "paths"],
        additionalProperties: false,
      },
    },
    actions: {
      type: "array",
      description: "2 to 5 distinct timed actions with existing object IDs",
      items: {
        type: "object",
        properties: {
          id: { type: "string", description: "Unique lowercase kebab-case action ID" },
          kind: {
            type: "string",
            enum: ["flow", "release", "pulse", "transform", "move", "rotate"],
          },
          fromId: {
            type: "string",
            description: "Existing source object ID, or object being moved/rotated",
          },
          toId: { type: "string", description: "Existing destination object ID" },
          startMs: { type: "integer" },
          durationMs: { type: "integer" },
          particleCount: { type: "integer", description: "3 to 24" },
          color: { type: "string", description: "Six-digit literal #RRGGBB" },
          caption: { type: "string", description: "Brief factual sentence describing this visible event" },
          curve: {
            type: "array",
            description: "Exactly 4 Bezier points from named source to destination: start, two controls, end",
            items: point,
          },
        },
        required: [
          "id", "kind", "fromId", "toId", "startMs", "durationMs",
          "particleCount", "color", "caption", "curve",
        ],
        additionalProperties: false,
      },
    },
  },
  required: [
    "format", "version", "id", "question", "answer",
    "viewport", "durationMs", "objects", "actions",
  ],
  additionalProperties: false,
} as const;
