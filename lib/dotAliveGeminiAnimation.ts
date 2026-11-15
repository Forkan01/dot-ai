import {
  compileDotAnimatedAnswer,
} from "@/lib/dotAnimatedAnswerCompiler";
import {
  parseDotAnimatedAnswerJson,
  type DotAnimatedAnswerPlanV1,
} from "@/lib/dotAnimatedAnswerTypes";
import {
  DotAliveGeminiFailure,
  extractDotAliveGeminiJson,
  type DotAliveGeminiFailureCode,
} from "@/lib/dotAliveGeminiVisualSearch";
import { assertGeneratedVisualQuality } from "@/lib/dotAnimatedAnswerSemanticQuality";
import type { DotAliveGeminiOptions } from "@/lib/dotAliveGeminiVisualSearch";

/**
 * C8D local Gemini animation planner.
 * The provider returns *only JSON data*: named DOT objects, geometry,
 * directed causal motion and captions. No code, HTML, SVG, remote assets,
 * executable shaders or JavaScript. No retries, storage or auto-save.
 */
const HOST = "https://generativelanguage.googleapis.com/v1beta/models/";
const MAX_RESPONSE_BYTES = 96_000;
const MAX_TOPIC_LENGTH = 120;
const MAX_OUTPUT_TOKENS = 8192;

/** A complete, compact unrelated formatting reference, NOT an answer to reuse.
 * It is offline data only; the provider still produces and DOT validates its
 * own plan from scratch. */
export const DOT_ANIMATION_FORMAT_EXAMPLE: DotAnimatedAnswerPlanV1 = {
  format: "dot-animated-answer", version: 1, id: "sunlight-warmer-water",
  question: "How does sunlight warm water?",
  answer: "Sunlight transfers energy to water, which can increase its temperature.",
  viewport: {width: 480, height: 360}, durationMs: 10000,
  objects: [
    {id: "sun", label: "Sunlight", kind: "source", motion: "glow",
      color: "#FFD27A", anchor: {x: 80, y: 85}, paths: [
        {id: "sun-body", role: "contour", closed: true, points: [
          {x: 56, y: 85}, {x: 80, y: 60},
          {x: 104, y: 85}, {x: 80, y: 110},
        ]},
      ]},
    {id: "water", label: "Water", kind: "material", motion: "sway",
      color: "#55AAEE", anchor: {x: 240, y: 220}, paths: [
        {id: "water-body", role: "contour", closed: true, points: [
          {x: 178, y: 198}, {x: 302, y: 198},
          {x: 302, y: 250}, {x: 178, y: 250},
        ]},
      ]},
    {id: "container", label: "Container", kind: "environment", motion: "still",
      color: "#A6C8DA", anchor: {x: 240, y: 270}, paths: [
        {id: "container-body", role: "contour", closed: true, points: [
          {x: 160, y: 255}, {x: 320, y: 255},
          {x: 308, y: 299}, {x: 172, y: 299},
        ]},
      ]},
  ],
  actions: [
    {id: "solar-energy-flow", kind: "flow", fromId: "sun", toId: "water",
      startMs: 1000, durationMs: 3000, particleCount: 12,
      color: "#FFDD88", caption: "Sunlight transfers energy to the surface of the water.",
      curve: [{x: 80, y: 110}, {x: 120, y: 140},
        {x: 180, y: 190}, {x: 230, y: 208}]},
    {id: "water-heats", kind: "pulse", fromId: "water", toId: "water",
      startMs: 4300, durationMs: 3000, particleCount: 12,
      color: "#71C8FF", caption: "Absorbed energy increases the temperature of the water.",
      curve: [{x: 240, y: 220}, {x: 248, y: 218},
        {x: 232, y: 222}, {x: 240, y: 220}]},
  ],
};

export const DOT_ANIMATION_SYSTEM_INSTRUCTION = [
  "You are a visual animation planner for DOT AI, not a slideshow, infographic or essay generator.",
  "Return exactly one JSON object in the dot-animated-answer V1 format. Follow the field contract below exactly.",
  "Top-level keys: format,version,id,question,answer,viewport,durationMs,objects,actions. No plan wrapper and no other keys.",
  "viewport has keys width,height. Each object has keys id,label,kind,motion,color,anchor,paths.",
  "Object kind is organism/source/material/product/environment; motion is still/sway/glow.",
  "Each path has keys id,role,closed,points. Path role is contour/structure/detail. Each point and anchor has keys x,y.",
  "Each action has keys id,kind,fromId,toId,startMs,durationMs,particleCount,color,caption,curve.",
  "Action kind is flow/release/pulse/transform/move/rotate. Include every listed field and no unlisted fields.",
  "Create ONE understandable animated explanation of the user's question.",
  "The entire answer should be largely understandable from the OBJECTS and MOTION without reading paragraphs.",
  "Use exactly 480x360 viewport, version 1, format dot-animated-answer.",
  "Use 3 to 6 recognizable visual objects and 2 to 5 sequential causal actions.",
  "Every object needs 1-4 simple DOT geometry paths. Each path has 2-12 coordinate points, in canvas space x=0..480,y=0..360.",
  "Use a handful of clear contours and detail lines for recognizable objects, not generic circle/rectangle placeholders.",
  "For a closed path use at least 3 non-collinear vertices; for an open line use at least 2.",
  "No HTML, markdown, code, equations in markup, URLs, images, or extra JSON fields.",
  "Use unique lowercase kebab-case IDs, six-digit hex colors and accurate short captions.",
  "Each action has 4 Bezier curve points, uses existing fromId and toId, and has a duration of 1200-5000 ms.",
  "All action start/duration windows fit a 10000-20000 ms integer timeline and SHOULD NOT overlap.",
  "Use 8-20 particles per flow, not thousands. Use flow, release, pulse and transform to show material/energy changes.",
  "For mechanical processes, use move to translate the ENTIRE source object's DOTs toward a different target object; use rotate to turn a wheel, gear or planet as an intact object.",
  "For move, fromId is the MOVING object and toId is a DIFFERENT target object. The four-point curve starts near the moving object anchor and ends near the target anchor. Keep the full moved object inside the viewport.",
  "For rotate, fromId and toId are the SAME object and the authored object anchor is its rotation center; include four identical anchor points as the curve. A rotation is one smooth full turn.",
  "Do not use moving dot trails as a substitute when the educational event is a wheel turning, pads squeezing, a piston sliding or an orbit.",
  "For BICYCLE RIM BRAKES, provide at least four distinct named objects: a large WHEEL with visible tire/rim/hub/spokes, a BRAKE PAD positioned beside the rim, a BRAKE LEVER and a connecting CABLE. Omit none.",
  "A bicycle brake must show the wheel turning (rotate the wheel), lever pulling the cable, and a pad MOVING into the rim so friction stops the wheel. A brake without a recognizable wheel is invalid.",
  "Place the wheel center around x=305,y=185 with radius about 55-68 and at least 10 points in the outer wheel contour. Place the brake pad at the wheel edge, and connect lever to pad through a cable.",
  "For other mechanical questions, name the principal physical object, use a recognizable silhouette and spatially connect related parts.",
  "Object identities and geometry remain stable while they move, rotate or pulse. Every event must communicate cause and effect.",
  "VISUAL DESIGN BEFORE JSON: identify the real objects essential to answer the requested question, arrange them spatially to reveal their relationships, choose 2-5 causal animation actions, then return ONLY the final JSON.",
  "VISUAL SELF-CHECK BEFORE RETURNING: do important physical objects have recognizable silhouettes rather than repeated squares? Do cause-and-effect actions visibly connect the correct objects? Are labels and captions consistent with the animated geometry? Are objects sufficiently separated, in frame, and scientifically defensible?",
  "For a NEURAL NETWORK question, use exactly THREE objects with IDs input-layer, hidden-layer and output-layer, with labels Input layer, Hidden layer, Output layer. Their anchors are (104,180), (240,180), (378,180).",
  "For NEURAL NETWORK animation, use at least two ordered FLOW actions: from input-layer to hidden-layer, then from hidden-layer to output-layer. Show signal propagation. Do not move or rotate whole layers. Captions must explain feature inputs, weighted connections/activation in hidden neurons and outputs.",
  "For NEURAL NETWORK objects, give each a small valid closed contour path; DOT Engine will replace those provisional shapes with actual multi-neuron node groups and connecting strokes using trusted local geometry. Do NOT describe layers as disconnected boxes or unrelated diagrams.",
  "For other topics, identify the physical or conceptual essentials and show a meaningful diagram specific to the question, with connected cause-and-effect motion rather than a set of decorative boxes.",
  "Objects marked product must have a transform or release action targeting that exact product ID.",
  "Place the relevant objects, curves and products in a coherent, readable spatial layout.",
  "Use factual, appropriately simplified, scientifically cautious wording.",
  "Do not invent physical mechanisms, imply impossible transformations, or present speculation as certainty.",
  "If a question is not naturally dynamic, animate a truthful cause-and-effect or conceptual sequence, not arbitrary decoration.",
  "Make the JSON short. Avoid unnecessary paths or long prose. Do not narrate the generation process.",
  "The following is a complete JSON format example for an UNRELATED topic. Follow its field structure and types, but DO NOT copy its objects, captions or subject. Answer the user question instead.",
  JSON.stringify(DOT_ANIMATION_FORMAT_EXAMPLE),
].join("\n");

export interface DotAliveGeminiAnimationOptions extends DotAliveGeminiOptions {
  readonly fetchImpl?: typeof fetch;
}

function cleanTopic(topic: string): string {
  if (typeof topic !== "string" ||
      topic.length < 4 || topic.length > MAX_TOPIC_LENGTH ||
      topic.trim() !== topic ||
      /[<>{}\u0000-\u001f\u007f]/.test(topic)) {
    throw new RangeError("DOT animation topic must be 4–120 safe characters");
  }
  return topic;
}

async function readBoundedResponse(response: Response): Promise<unknown> {
  const advertised = response.headers.get("content-length");
  if (advertised !== null &&
      (Number(advertised) > MAX_RESPONSE_BYTES ||
       !Number.isFinite(Number(advertised)))) {
    throw new DotAliveGeminiFailure("response-oversize");
  }
  if (!response.body) throw new DotAliveGeminiFailure("response-invalid");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_RESPONSE_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new DotAliveGeminiFailure("response-oversize");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof DotAliveGeminiFailure) throw error;
    throw new DotAliveGeminiFailure("response-invalid");
  } finally {
    reader.releaseLock();
  }
  const raw = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    raw.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw)) as unknown;
  } catch {
    throw new DotAliveGeminiFailure("response-invalid");
  }
}

function statusCode(status: number): ConstructorParameters<typeof DotAliveGeminiFailure>[0] {
  if (status === 400) return "provider-400";
  if (status === 401) return "provider-401";
  if (status === 403) return "provider-403";
  if (status === 404) return "provider-404";
  if (status === 429) return "provider-429";
  if (status === 500) return "provider-500";
  if (status === 502) return "provider-502";
  if (status === 503) return "provider-503";
  if (status === 504) return "provider-504";
  if (status >= 500 && status < 600) return "provider-5xx";
  return "provider-other";
}

/** Only fixed validator categories may cross the local HTTP boundary.
 * Never expose the exception message, raw model JSON, or provider metadata. */
function classifyDotPlanRejection(error: unknown): DotAliveGeminiFailureCode {
  if (!(error instanceof RangeError)) return "dot-plan-rejected";
  const message = error.message;
  if (message === "DOT animation JSON is malformed" ||
      message === "DOT animation requires bounded plain JSON") {
    return "dot-plan-json-rejected";
  }
  if (message === "DOT animation has invalid educational text") {
    return "dot-plan-text-rejected";
  }
  if (message === "DOT animation has invalid bounded number" ||
      message === "DOT animated answer must fit the V1 stage") {
    return "dot-plan-bounds-rejected";
  }
  if (message === "Duplicate DOT object ID" ||
      message === "Duplicate DOT object path ID" ||
      message === "DOT action references unknown or repeated identity" ||
      message === "DOT directed action needs different objects" ||
      message === "DOT rotation must reference the same object") {
    return "dot-plan-references-rejected";
  }
  if (message === "DOT animation clock must use integer milliseconds" ||
      message === "DOT animation action exceeds timeline") {
    return "dot-plan-timing-rejected";
  }
  if (message === "DOT animation exceeds collection budget" ||
      message === "DOT animation contains a sparse collection" ||
      message === "DOT animated object geometry is too complex" ||
      message === "DOT animation flow density exceeds budget") {
    return "dot-plan-budget-rejected";
  }
  if (message === "DOT animation requires a plain object" ||
      message === "DOT animation has unknown or missing fields" ||
      message === "DOT animation has invalid semantic ID" ||
      message === "DOT animation needs six-digit hexadecimal colors" ||
      message === "DOT animation uses unsupported object or action kind" ||
      message === "Unsupported DOT animated-answer contract" ||
      message === "DOT path closure must be boolean") {
    return "dot-plan-fields-rejected";
  }
  return "dot-plan-rejected";
}

export async function generateDotAliveGeminiAnimation(
  topicInput: string,
  options: DotAliveGeminiAnimationOptions,
): Promise<DotAnimatedAnswerPlanV1> {
  const topic = cleanTopic(topicInput);
  if (typeof options?.apiKey !== "string" || !options.apiKey.trim() ||
      options.apiKey.length > 2048 ||
      typeof options.model !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(options.model)) {
    throw new RangeError("Invalid server-only animation provider configuration");
  }
  const timeoutMs = options.timeoutMs ?? 45000;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1000 ||
      timeoutMs > 60000) {
    throw new RangeError("Invalid animation request timeout");
  }
  const payload = {
    systemInstruction: { parts: [{ text: DOT_ANIMATION_SYSTEM_INSTRUCTION }] },
    contents: [{ role: "user", parts: [{
      text: "Animate the answer to this question: " + topic +
        "\nThe top-level question property must exactly match the question. " +
        "Use your own safe semantic IDs and paths, and do not request additional tools.",
    }] }],
    generationConfig: {
      responseMimeType: "application/json",
      // Match the working mesh planner's JSON-only mode. The deeply nested
      // provider schema can cause upstream schema complexity failures;
      // DOT still enforces its full untrusted-input schema after generation.
      temperature: 0.25,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    },
  };
  let response: Response;
  try {
    response = await (options.fetchImpl ?? fetch)(
      HOST + options.model + ":generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": options.apiKey,
          "content-type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
        redirect: "error",
        credentials: "omit",
      },
    );
  } catch {
    throw new DotAliveGeminiFailure("network-or-timeout");
  }
  if (!response.ok) {
    // Deliberately discard Google error bodies, account information,
    // authorization details, prompts and raw model output.
    throw new DotAliveGeminiFailure(statusCode(response.status));
  }
  const envelope = await readBoundedResponse(response);
  if (envelope && typeof envelope === "object" &&
      "candidates" in envelope && Array.isArray(envelope.candidates) &&
      envelope.candidates.length === 1 &&
      envelope.candidates[0] &&
      typeof envelope.candidates[0] === "object" &&
      "finishReason" in envelope.candidates[0] &&
      envelope.candidates[0].finishReason === "MAX_TOKENS") {
    throw new DotAliveGeminiFailure("response-incomplete");
  }
  let json: string;
  try {
    json = extractDotAliveGeminiJson(envelope);
  } catch {
    throw new DotAliveGeminiFailure("response-invalid");
  }
  try {
    const plan = parseDotAnimatedAnswerJson(json);
    if (plan.question !== topic) {
      throw new DotAliveGeminiFailure("dot-plan-question-mismatch");
    }
    // Structural validity is not visual recognizability. Known mechanical
    // concepts require essential named parts, meaningful motion, and
    // deterministic reusable DOT geometry for familiar physical objects.
    let improved: DotAnimatedAnswerPlanV1;
    try {
      improved = assertGeneratedVisualQuality(plan);
      compileDotAnimatedAnswer(improved);
    } catch {
      throw new DotAliveGeminiFailure("dot-visual-quality-rejected");
    }
    return improved;
  } catch (error) {
    if (error instanceof DotAliveGeminiFailure) throw error;
    throw new DotAliveGeminiFailure(classifyDotPlanRejection(error));
  }
}
