import type { EditableScene } from "@/lib/sceneEditor";
import {
  parseDotAiPlan,
  previewDotAiPlan,
  type DotAiPreview,
} from "@/lib/aiCommandAdapter";

/** An AI proposal is always tied to the exact scene that was reviewed. */
export interface PendingAiProposal {
  readonly sourceSnapshot: string;
  readonly response: string;
  readonly summary: string;
  readonly script: string;
  readonly changes: DotAiPreview["changes"];
}

function sceneSnapshot(
  editor: EditableScene,
  width: number,
  height: number
): string {
  if (
    !Number.isFinite(width) || width <= 0 ||
    !Number.isFinite(height) || height <= 0
  ) {
    throw new RangeError("Canvas dimensions must be positive and finite");
  }

  // Preserve semantic state, counters, dot identities and pending targets.
  // Live x/y can evolve during a transition, and are not part of the plan.
  return JSON.stringify({
    width,
    height,
    scene: editor.scene,
    nextObjectSerial: editor.nextObjectSerial,
    nextDotId: editor.nextDotId,
    groups: editor.groups.map((group) => ({
      objectId: group.objectId,
      dots: group.dots.map(({ id, targetX, targetY }) => ({
        id, targetX, targetY,
      })),
    })),
  });
}

/**
 * Validate the untrusted JSON, dry-run the T19 commands, and return only a
 * human-reviewable summary. No live scene, object or particle is mutated.
 */
export function prepareAiProposal(
  editor: EditableScene,
  response: string,
  width: number,
  height: number
): PendingAiProposal {
  const plan = parseDotAiPlan(response);
  const preview = previewDotAiPlan(editor, plan, width, height);

  return {
    sourceSnapshot: sceneSnapshot(editor, width, height),
    response,
    summary: plan.summary,
    script: plan.script,
    changes: preview.changes,
  };
}

/**
 * An explicit approval authorizes only this originally reviewed T19 script.
 * Revalidate the response, and reject stale scenes, resized canvases, or
 * altered previews. The caller must still execute the returned script.
 */
export function confirmAiProposal(
  editor: EditableScene,
  pending: PendingAiProposal,
  width: number,
  height: number
): string {
  if (
    !pending ||
    pending.sourceSnapshot !== sceneSnapshot(editor, width, height)
  ) {
    throw new RangeError(
      "Scene changed since preview; preview the AI plan again"
    );
  }
  const plan = parseDotAiPlan(pending.response);
  if (
    pending.script !== plan.script ||
    pending.summary !== plan.summary
  ) {
    throw new RangeError(
      "AI plan changed since preview; preview the AI plan again"
    );
  }

  // A later manual edit can also invalidate a command even when the scene
  // still looks similar, so dry-run on current data one last time.
  previewDotAiPlan(editor, plan, width, height);
  return plan.script;
}
