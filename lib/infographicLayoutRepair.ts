import {
  applyInfographicEdit,
  createInfographicEditor,
  type InfographicEditorHistory,
} from "@/lib/infographicEditor";
import {
  validateDotInfographicLayerV1,
  type DotInfographicLayerV1,
} from "@/lib/infographicScene";
import {
  createMultiObjectScene,
  type MultiObjectScene,
} from "@/lib/multiObjectScenes";
import {
  auditInfographicVisualQuality,
  type InfographicVisualAuditReport,
} from "@/lib/infographicVisualAudit";
import { buildInfographicPresentation } from "@/lib/infographicPresentation";
import {
  layoutInfographicLayer,
  type InfographicLayoutPreset,
} from "@/lib/infographicLayout";

/**
 * T24-P — bounded and deterministic semantic layout repair. Suggestions are
 * independent preview data, never automatic edits or model-produced geometry.
 */
export interface InfographicLayoutRepairProposal {
  readonly format: "dot-infographic-layout-repair";
  readonly version: 1;
  readonly preset: InfographicLayoutPreset;
  readonly sourceSnapshot: string;
  readonly sourceSceneSnapshot: string;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly proposedLayer: DotInfographicLayerV1;
  readonly changedNodeIds: readonly string[];
  readonly before: InfographicVisualAuditReport;
  readonly after: InfographicVisualAuditReport;
}

/**
 * One uncommitted proposal tied to a sampled animation frame. A UI may keep
 * the record in state; this pure check cannot approve, mutate or resurrect
 * stale previews after an edit, resize, seek or sampled DOT-scene change.
 */
export interface InfographicRepairPreviewRevision {
  readonly proposal: InfographicLayoutRepairProposal;
  readonly sampledTimeMs: number;
}

export function currentInfographicRepairPreview(
  pending: InfographicRepairPreviewRevision | null,
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number,
  timeMs: number
): InfographicLayoutRepairProposal | null {
  if (!pending || !Number.isFinite(timeMs) ||
      !Number.isFinite(width) || !Number.isFinite(height) ||
      pending.sampledTimeMs !== timeMs) return null;

  const proposal = pending.proposal;
  return proposal.sourceSnapshot === JSON.stringify(layer) &&
    proposal.sourceSceneSnapshot === JSON.stringify(scene) &&
    proposal.viewport.width === width &&
    proposal.viewport.height === height
    ? proposal
    : null;
}

const PRESETS: readonly InfographicLayoutPreset[] = [
  "explainer", "vertical-steps",
];

function validateViewport(width: number, height: number): void {
  if (!Number.isFinite(width) || width <= 0 ||
      !Number.isFinite(height) || height <= 0) {
    throw new RangeError("Infographic repair viewport dimensions must be finite and positive");
  }
}

function issueCount(
  report: InfographicVisualAuditReport,
  severity: "error" | "warning"
): number {
  return report.issues.filter((issue) => issue.severity === severity).length;
}

function improves(
  before: InfographicVisualAuditReport,
  after: InfographicVisualAuditReport
): boolean {
  // Fail closed: neither severity may regress, even when total improves.
  const beforeErrors = issueCount(before, "error");
  const beforeWarnings = issueCount(before, "warning");
  const afterErrors = issueCount(after, "error");
  const afterWarnings = issueCount(after, "warning");
  return afterErrors <= beforeErrors &&
    afterWarnings <= beforeWarnings &&
    after.issues.length < before.issues.length;
}

function changedBoxIds(
  original: DotInfographicLayerV1,
  candidate: DotInfographicLayerV1
): string[] {
  if (original.nodes.length !== candidate.nodes.length ||
      JSON.stringify(original.links) !== JSON.stringify(candidate.links)) {
    throw new RangeError("Invalid infographic repair candidate topology");
  }
  const ids: string[] = [];
  for (let index = 0; index < original.nodes.length; index += 1) {
    const oldNode = original.nodes[index];
    const newNode = candidate.nodes[index];
    if (oldNode.id !== newNode.id || oldNode.kind !== newNode.kind) {
      throw new RangeError("Invalid infographic repair candidate identity");
    }
    if (oldNode.kind === "primitive-ref") {
      if (JSON.stringify(oldNode) !== JSON.stringify(newNode)) {
        throw new RangeError("Infographic repair cannot change DOT references");
      }
    } else if (newNode.kind !== "primitive-ref") {
      // Never allow a repair to change a label, semantic role or other
      // payload: only the box coordinates may differ.
      const { box: oldBox, ...oldData } = oldNode;
      const { box: newBox, ...newData } = newNode;
      if (JSON.stringify(oldData) !== JSON.stringify(newData)) {
        throw new RangeError("Infographic repair cannot change semantic content");
      }
      if (JSON.stringify(oldBox) !== JSON.stringify(newBox)) ids.push(oldNode.id);
    }
  }
  return ids;
}

function audit(
  layer: DotInfographicLayerV1,
  scene: MultiObjectScene,
  width: number,
  height: number
): InfographicVisualAuditReport {
  return auditInfographicVisualQuality(
    buildInfographicPresentation(layer, scene, width, height)
  );
}

/**
 * Return a detached proposal only if a verified T24-I layout preset strictly
 * improves the CURRENT sampled visual audit without a severity regression.
 * Stable tie-breaking follows the explicit order in PRESETS.
 */
export function proposeInfographicLayoutRepair(
  history: InfographicEditorHistory,
  scene: MultiObjectScene,
  width: number,
  height: number
): InfographicLayoutRepairProposal | null {
  validateViewport(width, height);
  const sampled = createMultiObjectScene(scene);
  // Preserve exact caller snapshots for stale checks. All geometry is
  // validated and deep-copied separately before scoring or proposing.
  const sourceSnapshot = JSON.stringify(history.layer);
  const sourceSceneSnapshot = JSON.stringify(scene);
  const source = createInfographicEditor(history.layer, sampled).layer;
  const before = audit(source, sampled, width, height);
  if (before.issues.length === 0) return null;

  let best: InfographicLayoutRepairProposal | null = null;
  for (const preset of PRESETS) {
    const arranged = layoutInfographicLayer(source, sampled, preset, width, height);
    const changedNodeIds = changedBoxIds(source, arranged);
    if (changedNodeIds.length === 0) continue;
    // T24 geometry validator is shared by export/import and renderer.
    const proposedLayer = validateDotInfographicLayerV1(
      arranged, new Set(sampled.objects.map((object) => object.id))
    );
    const after = audit(proposedLayer, sampled, width, height);
    if (!improves(before, after)) continue;
    const next: InfographicLayoutRepairProposal = {
      format: "dot-infographic-layout-repair",
      version: 1,
      preset,
      sourceSnapshot,
      sourceSceneSnapshot,
      viewport: { width, height },
      proposedLayer,
      changedNodeIds,
      before,
      after,
    };
    // Fewer errors first; then warnings; retain earlier preset on ties.
    if (!best ||
        issueCount(next.after, "error") < issueCount(best.after, "error") ||
        (issueCount(next.after, "error") === issueCount(best.after, "error") &&
         issueCount(next.after, "warning") < issueCount(best.after, "warning"))) {
      best = next;
    }
  }
  return best;
}

/**
 * Approval is a separate explicit action. Re-evaluate all inputs and the
 * complete proposal (including audit evidence) before the first mutation.
 * Reuse T24-E's atomic apply-layout so repair is exactly one Undo step.
 */
export function approveInfographicLayoutRepair(
  preview: InfographicLayoutRepairProposal,
  history: InfographicEditorHistory,
  scene: MultiObjectScene,
  width: number,
  height: number
): InfographicEditorHistory {
  validateViewport(width, height);
  if (!preview || typeof preview !== "object" ||
      preview.sourceSnapshot !== JSON.stringify(history.layer) ||
      preview.sourceSceneSnapshot !== JSON.stringify(scene) ||
      !preview.viewport ||
      preview.viewport.width !== width ||
      preview.viewport.height !== height) {
    throw new RangeError("Stale or invalid infographic repair source, scene or viewport");
  }
  const recomputed = proposeInfographicLayoutRepair(history, scene, width, height);
  if (!recomputed || JSON.stringify(recomputed) !== JSON.stringify(preview)) {
    throw new RangeError("Invalid or tampered infographic repair proposal");
  }

  const committed = applyInfographicEdit(history, {
    type: "apply-layout",
    boxes: recomputed.proposedLayer.nodes
      .filter((node) => node.kind !== "primitive-ref")
      .map((node) => ({ nodeId: node.id, box: node.box })),
  }, scene);
  if (JSON.stringify(committed.layer) !== JSON.stringify(recomputed.proposedLayer)) {
    throw new RangeError("Invalid infographic repair approval mismatch");
  }
  return committed;
}
