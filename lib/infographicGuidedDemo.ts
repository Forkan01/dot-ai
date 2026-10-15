import {
  createInfographicDemoLayer,
} from "@/lib/infographicLiveDemo";
import {
  validateInfographicGuideV1,
  type InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
  type InfographicNodeV1,
} from "@/lib/infographicScene";
import {
  createMultiObjectScene,
  type MultiObjectScene,
} from "@/lib/multiObjectScenes";

/**
 * T24-R2 — a local guide for the existing DOT motion demonstration only.
 * An edited/imported explanation with different semantics must not be
 * presented with the fixed lesson's educational narration.
 */
function sameMeaning(
  authored: InfographicNodeV1,
  reference: InfographicNodeV1
): boolean {
  if (authored.id !== reference.id ||
      authored.kind !== reference.kind ||
      authored.role !== reference.role) return false;
  if (authored.kind === "text" && reference.kind === "text") {
    return authored.text === reference.text;
  }
  if (authored.kind === "primitive-ref" &&
      reference.kind === "primitive-ref") {
    return authored.objectId === reference.objectId;
  }
  return authored.kind === "panel" && reference.kind === "panel";
}

export function createInfographicDemoGuide(
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene
): InfographicGuideV1 | null {
  try {
    const sampled = createMultiObjectScene(scene);
    const source = validateDotInfographicLayerV1(
      layer, new Set(sampled.objects.map((object) => object.id))
    );
    const expected = createInfographicDemoLayer();
    if (source.nodes.length !== expected.nodes.length ||
        source.links.length !== expected.links.length) return null;

    const byId = new Map(source.nodes.map((node) => [node.id, node] as const));
    if (!expected.nodes.every((node) => {
      const authored = byId.get(node.id);
      return authored ? sameMeaning(authored, node) : false;
    })) return null;

    const byLinkId = new Map(source.links.map((link) => [link.id, link] as const));
    if (!expected.links.every((link) => {
      const authored = byLinkId.get(link.id);
      return Boolean(authored &&
        authored.from === link.from && authored.to === link.to &&
        authored.relation === link.relation);
    })) return null;

    const nodeIds = expected.nodes.map((node) => node.id);
    const linkIds = expected.links.map((link) => link.id);
    const candidate: InfographicGuideV1 = {
      format: "dot-infographic-guide",
      version: 1,
      steps: [
        {
          id: "intro",
          title: "How DOT explains motion",
          narration: "Start with the main concept. This is an authored keyframe demonstration, not a physics simulation.",
          durationMs: 1200,
          visibleNodeIds: ["lesson-heading", "scope-note"],
          visibleLinkIds: [],
          focusNodeIds: ["lesson-heading"],
        },
        {
          id: "motion",
          title: "Follow the DOT object",
          narration: "The explanation connector follows Earth's position from the same sampled DOT scene as the particles.",
          durationMs: 1800,
          visibleNodeIds: nodeIds,
          visibleLinkIds: linkIds,
          focusNodeIds: ["earth-ref", "motion-note"],
        },
        {
          id: "recap",
          title: "Review the relationship",
          narration: "The semantic explanation is linked to the DOT animation without changing its particle identities or keyframes.",
          durationMs: 1000,
          visibleNodeIds: nodeIds,
          visibleLinkIds: linkIds,
          focusNodeIds: [],
        },
      ],
    };
    return validateInfographicGuideV1(candidate, source, sampled);
  } catch {
    // A foreign/incompatible project is not given a misleading lesson.
    return null;
  }
}
