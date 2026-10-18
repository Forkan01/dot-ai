"use client";

import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";

import { createAnimationLoop } from "@/lib/animationLoop";
import {
  createExploreDotEmphasisCue,
  sampleExploreDotEmphasis,
  type ExploreDotEmphasisCueV1,
} from "@/lib/exploreDotEmphasis";
import {
  createExploreDotMotionCue,
  sampleExploreDotMotion,
  type ExploreDotMotionCueV1,
} from "@/lib/exploreDotMotion";
import {
  createExploreParticleDrillDownCue,
  pickExploreLiveParticle,
  type ExploreParticleDrillDownCueV1,
  type ExploreParticleSnapshotV1,
} from "@/lib/exploreParticleDrillDown";
import {
  createExploreObjectIsolationCue,
  buildExploreObjectIsolationGroups,
  type ExploreObjectIsolationCueV1,
} from "@/lib/exploreObjectIsolation";
import {
  createExploreDotConstructionCue,
  sampleExploreDotConstruction,
  type ExploreDotConstructionCueV1,
} from "@/lib/exploreDotConstructionReveal";
import {
  createExploreDotDistanceCue,
  measureExploreLiveDotPair,
  type ExploreDotDistanceCueV1,
  type ExploreDotDistanceV1,
} from "@/lib/exploreDotDistance";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { getCircuitExploreTeachingSequence } from "@/lib/exploreTeachingSequenceFixtures";
import {
  createExploreLessonPreview,
  type ExploreLessonV1,
} from "@/lib/exploreLessonContract";
import {
  beginDotTransition,
  updateDotTransition,
  type DotTransition,
} from "@/lib/dotTransition";
import type { ObjectDragSession } from "@/lib/objectInteraction";
import { renderMultiObjectScene } from "@/lib/multiObjectRenderer";
import {
  getPreviewObjectProperties,
  setPreviewObjectProperties,
  type PreviewObjectProperties,
  type PreviewObjectPropertyChanges,
} from "@/lib/objectProperties";
import {
  beginPreviewDrag,
  clientPointToCanvas,
  updatePreviewDrag,
} from "@/lib/previewPointerInteraction";
import {
  clientPointToStudentScene,
  createStudentCanvasViewport,
  type StudentCanvasViewport,
} from "@/lib/studentCanvasViewport";
import { renderSelectionOutline } from "@/lib/selectionOutline";
import { hasLocalScene } from "@/lib/sceneLocalStorage";
import {
  addSequenceClip,
  createSceneSequence,
  removeSequenceClip,
  seekSceneSequence,
  updateSequenceClip,
  type SceneSequence,
  type SequenceClip,
} from "@/lib/sceneSequence";
import type { MultiObjectScene, SceneDotGroup } from "@/lib/multiObjectScenes";
import {
  deserializeSequenceProject,
  loadSequenceProjectFromLocalStorage,
  saveSequenceProjectToLocalStorage,
  serializeSequenceProject,
  type LoadedSequenceProject,
} from "@/lib/sceneSequencePersistence";
import {
  addEditableObject,
  createEditableSceneFromPreview,
  moveEditableObjectToIndex,
  removeEditableObject,
  type EditableScene,
} from "@/lib/sceneEditor";
import {
  createSolarSystemPreview,
  movePreviewEarth,
  resizeSolarSystemPreview,
  type SolarSystemPreview,
} from "@/lib/solarSystemPreview";
import { getDotPrimitiveRadius, type ObjectPosition, type VisualObject } from "@/lib/visualObjects";
import { createStudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import {
  validateStudentApprovedVisualMove,
  type StudentApprovedVisualMove,
} from "@/lib/studentVisualMoveApproval";
import {
  createStudentApprovedMoveUndoReceipt,
  validateStudentApprovedMoveUndoReceipt,
  type StudentApprovedMoveUndoReceipt,
} from "@/lib/studentApprovedMoveUndo";
import type { ShapeType } from "@/lib/dotEngine";
import { applyDotTextCommands, parseDotCommandScript } from "@/lib/textCommands";
import {
  prepareAiProposal,
  confirmAiProposal,
  type PendingAiProposal,
} from "@/lib/aiPlanApproval";
import type { DotAiPreview } from "@/lib/aiCommandAdapter";
import { requestLocalDotAiPlan } from "@/lib/aiClientPlan";
import type { EasingType } from "@/lib/easing";
import {
  createSceneTimeline,
  removeSceneKeyframe,
  seekSceneTimeline,
  setSceneKeyframe,
  type SceneTimeline,
} from "@/lib/sceneTimeline";
import {
  advanceTimelinePlayback,
  createTimelinePlaybackState,
  pauseTimeline,
  playTimeline,
  seekTimelinePlayback,
  type TimelinePlaybackState,
} from "@/lib/timelinePlayback";

/** Optional student-only decorative cue, never a scene/particle edit. */
export interface DotEmphasisCommand {
  readonly revision: number;
  readonly cue: ExploreDotEmphasisCueV1;
}

/** Student-only display-only DOT particle motion, no scene command. */
export interface DotMotionCommand {
  readonly revision: number;
  readonly cue: ExploreDotMotionCueV1;
}

/** Explicit student-only read of one actual canvas-owned DOT particle. */
export interface DotInspectionCommand {
  readonly revision: number;
  readonly cue: ExploreParticleDrillDownCueV1;
}

/** Student-only view-mode cue. No canonical DOT opacity changes. */
export interface DotIsolationCommand {
  readonly revision: number;
  readonly cue: ExploreObjectIsolationCueV1;
}

/** E3-F authored view-only sweep over existing live particle opacity. */
export interface DotConstructionCommand {
  readonly revision: number;
  readonly cue: ExploreDotConstructionCueV1;
}

/** E3-G explicitly probes two real particle IDs, with no scene edits. */
export interface DotDistanceCommand {
  readonly revision: number;
  readonly cue: ExploreDotDistanceCueV1;
}

export type DotDistanceReadout =
  | ExploreDotDistanceV1
  | { readonly firstDotId: number; readonly status: "first" | "same" }
  | null;

export interface ObjectPropertyEditCommand {
  readonly revision: number;
  readonly objectId: string;
  readonly changes: PreviewObjectPropertyChanges;
}

/** User-confirmed B3 move, independent of text/AI commands and authoring. */
export interface ApprovedVisualMoveCommand {
  readonly revision: number;
  readonly approval: StudentApprovedVisualMove;
}

/** A single-use reversal of a receipt emitted only after successful B3 Apply. */
export interface UndoApprovedMoveCommand {
  readonly revision: number;
  readonly receipt: StudentApprovedMoveUndoReceipt;
}

/** All T15 scene editing actions are serialized by a revision number. */
export type SceneEditorAction =
  | { readonly type: "add"; readonly shape: ShapeType }
  | { readonly type: "delete"; readonly objectId: string }
  | { readonly type: "move"; readonly objectId: string; readonly index: number }
  | { readonly type: "select"; readonly objectId: string };

export type SceneEditorCommand = SceneEditorAction & {
  readonly revision: number;
};

/** Explicit T16 scene persistence actions; never persist automatically. */
export type ScenePersistenceAction =
  | { readonly type: "save" }
  | { readonly type: "open" }
  | { readonly type: "export" }
  | { readonly type: "import"; readonly json: string };

export type ScenePersistenceCommand = ScenePersistenceAction & {
  readonly revision: number;
};

export type SceneTimelineAction =
  | { readonly type: "record"; readonly objectId: string; readonly easing: EasingType }
  | { readonly type: "delete"; readonly objectId: string }
  | { readonly type: "seek"; readonly timeMs: number }
  | { readonly type: "play" }
  | { readonly type: "pause" }
  | { readonly type: "reset" };

export type SceneTimelineCommand = SceneTimelineAction & {
  readonly revision: number;
};

export type SceneSequenceAction =
  | { readonly type: "add"; readonly draft: Omit<SequenceClip, "id"> }
  | {
      readonly type: "update";
      readonly clipId: string;
      readonly changes: Partial<Omit<SequenceClip, "id">>;
    }
  | { readonly type: "delete"; readonly clipId: string }
  | { readonly type: "seek"; readonly timeMs: number }
  | { readonly type: "play" }
  | { readonly type: "pause" }
  | { readonly type: "reset" };

export type SceneSequenceCommand = SceneSequenceAction & {
  readonly revision: number;
};

/** Revision ensures that running the same script twice executes twice. */
export interface TextCommandRequest {
  readonly revision: number;
  readonly script: string;
}

export type AiPlanAction =
  | { readonly type: "preview"; readonly response: string }
  | { readonly type: "generate"; readonly prompt: string }
  | { readonly type: "cancel" }
  | { readonly type: "approve" }
  | { readonly type: "discard" };

export type AiPlanCommand = AiPlanAction & { readonly revision: number };

export interface AiPlanPreviewDetails {
  readonly summary: string;
  readonly script: string;
  readonly changes: DotAiPreview["changes"];
}

const DEFAULT_TIMELINE_DURATION_MS = 4000;
const DEFAULT_STUDENT_CANVAS_VIEWPORT = createStudentCanvasViewport();

interface SolarSystemCanvasProps {
  /** Optional authored offline lesson; omitted for accepted T12/Studio defaults. */
  readonly initialExploreLesson?: ExploreLessonV1;
  /** View-only color pulse; all existing Studio and T12 callers may omit it. */
  readonly dotEmphasisCommand?: DotEmphasisCommand | null;
  readonly dotMotionCommand?: DotMotionCommand | null;
  readonly dotInspectionCommand?: DotInspectionCommand | null;
  readonly dotIsolationCommand?: DotIsolationCommand | null;
  readonly dotConstructionCommand?: DotConstructionCommand | null;
  readonly dotDistanceCommand?: DotDistanceCommand | null;
  readonly onDotDistanceChange?: (result: DotDistanceReadout) => void;
  readonly onDotDistanceCancel?: () => void;
  readonly onDotConstructionCancel?: () => void;
  readonly onDotIsolationCancel?: () => void;
  readonly onParticleInspectionChange?: (snapshot: ExploreParticleSnapshotV1 | null) => void;
  readonly onParticleInspectionCancel?: () => void;
  /** Preserve the T12 Move/Return Earth button behavior. */
  readonly earthPosition: ObjectPosition;
  /** Optional view camera; /studio keeps the original identity canvas. */
  readonly viewport?: StudentCanvasViewport;
  readonly navigationMode?: "select" | "pan";
  /** Send intrinsic display-pixel pan deltas back to the student controller. */
  readonly onPanRequest?: (dx: number, dy: number) => void;
  /** Selection status is optional so existing T12 usages keep working. */
  readonly onSelectionChange?: (objectId: string | null) => void;
  /** Notify the parent when dragging, selecting or scripted movement changes. */
  readonly onPropertiesChange?: (properties: PreviewObjectProperties | null) => void;
  /** A revision-numbered edit avoids losing consecutive changes to one field. */
  readonly propertyEdit?: ObjectPropertyEditCommand | null;
  /** Optional student-only command, always revalidated against live canvas data. */
  readonly approvedVisualMoveCommand?: ApprovedVisualMoveCommand | null;
  readonly onApprovedVisualMoveStatus?: (message: string) => void;
  readonly undoApprovedMoveCommand?: UndoApprovedMoveCommand | null;
  readonly onApprovedMoveUndoReceipt?: (receipt: StudentApprovedMoveUndoReceipt | null) => void;
  readonly onApprovedMoveUndoStatus?: (message: string) => void;
  /** Scene objects in their current draw order, for the parent layer inspector. */
  readonly onSceneChange?: (objects: readonly VisualObject[]) => void;
  /** Layer and toolbar actions from the workspace, or null before any edit. */
  readonly sceneCommand?: SceneEditorCommand | null;
  /** Separate revision-numbered commands from T15's editing actions. */
  readonly persistenceCommand?: ScenePersistenceCommand | null;
  readonly onPersistenceStatus?: (message: string) => void;
  readonly onSavedSceneChange?: (saved: boolean) => void;
  readonly timelineCommand?: SceneTimelineCommand | null;
  readonly onTimelineChange?: (
    timeline: SceneTimeline, playback: TimelinePlaybackState
  ) => void;
  readonly onTimelineStatus?: (message: string) => void;
  readonly sequenceCommand?: SceneSequenceCommand | null;
  readonly onSequenceChange?: (
    sequence: SceneSequence, playback: TimelinePlaybackState
  ) => void;
  readonly onSequenceStatus?: (message: string) => void;
  readonly onSequenceSelectionChange?: (clipId: string | null) => void;
  readonly textCommandRequest?: TextCommandRequest | null;
  readonly onTextCommandStatus?: (message: string) => void;
  readonly aiPlanCommand?: AiPlanCommand | null;
  readonly onAiPlanPreview?: (proposal: AiPlanPreviewDetails | null) => void;
  readonly onAiPlanStatus?: (message: string) => void;
  readonly onAiPlanGeneratingChange?: (generating: boolean) => void;
}

interface ActiveDrag {
  readonly pointerId: number;
  readonly session: ObjectDragSession;
}

interface ActivePanDrag {
  readonly pointerId: number;
  readonly lastX: number;
  readonly lastY: number;
}

/** Preserve T15's counters when T12–T14 produce an updated scene. */
function retainEditorCounters(
  current: EditableScene,
  updated: SolarSystemPreview
): EditableScene {
  return {
    ...current,
    scene: updated.scene,
    groups: updated.groups,
  };
}

/**
 * A separate interactive preview canvas. The legacy Shape Morph Demo's
 * DotCanvas and its keyboard/playback behavior remain unchanged.
 */
export default function SolarSystemCanvas({
  initialExploreLesson,
  dotEmphasisCommand = null,
  dotMotionCommand = null,
  dotInspectionCommand = null,
  dotIsolationCommand = null,
  dotConstructionCommand = null,
  dotDistanceCommand = null,
  onDotDistanceChange,
  onDotDistanceCancel,
  onDotConstructionCancel,
  onDotIsolationCancel,
  onParticleInspectionChange,
  onParticleInspectionCancel,
  earthPosition,
  viewport = DEFAULT_STUDENT_CANVAS_VIEWPORT,
  navigationMode = "select",
  onPanRequest,
  onSelectionChange,
  onPropertiesChange,
  propertyEdit = null,
  approvedVisualMoveCommand = null,
  onApprovedVisualMoveStatus,
  undoApprovedMoveCommand = null,
  onApprovedMoveUndoReceipt,
  onApprovedMoveUndoStatus,
  onSceneChange,
  sceneCommand = null,
  persistenceCommand = null,
  onPersistenceStatus,
  onSavedSceneChange,
  timelineCommand = null,
  onTimelineChange,
  onTimelineStatus,
  sequenceCommand = null,
  onSequenceChange,
  onSequenceStatus,
  onSequenceSelectionChange,
  textCommandRequest = null,
  onTextCommandStatus,
  aiPlanCommand = null,
  onAiPlanPreview,
  onAiPlanStatus,
  onAiPlanGeneratingChange,
}: SolarSystemCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<EditableScene | null>(null);
  // Capture only at mount: editing/live state must never be reset by a prop change.
  // StudentExplore keys this canvas by the selected authored lesson ID.
  const initialExploreLessonRef = useRef(initialExploreLesson);
  const lastApprovedVisualMoveRevisionRef = useRef(0);
  const lastUndoApprovedMoveRevisionRef = useRef(0);
  const lastAppliedMoveUndoReceiptRef = useRef<StudentApprovedMoveUndoReceipt | null>(null);
  const pendingAiPlanRef = useRef<PendingAiProposal | null>(null);
  const aiRequestAbortRef = useRef<AbortController | null>(null);
  const aiRequestSerialRef = useRef(0);
  const transitionRef = useRef<DotTransition | null>(null);
  const dotEmphasisRef = useRef<{
    cue: ExploreDotEmphasisCueV1;
    startTimeMs: number | null;
  } | null>(null);
  const lastDotEmphasisRevisionRef = useRef(0);
  const dotMotionRef = useRef<{
    cue: ExploreDotMotionCueV1;
    startTimeMs: number | null;
  } | null>(null);
  const lastDotMotionRevisionRef = useRef(0);
  const dotInspectionRef = useRef<ExploreParticleDrillDownCueV1 | null>(null);
  const inspectedParticleRef = useRef<{objectId:string;dotId:number} | null>(null);
  const lastDotInspectionRevisionRef = useRef(0);
  const dotIsolationRef = useRef<ExploreObjectIsolationCueV1 | null>(null);
  const lastDotIsolationRevisionRef = useRef(0);
  const dotConstructionRef = useRef<{
    cue: ExploreDotConstructionCueV1;
    startTimeMs: number | null;
  } | null>(null);
  const lastDotConstructionRevisionRef = useRef(0);
  const distanceProbeRef = useRef<{
    cue: ExploreDotDistanceCueV1;
    firstDotId: number | null;
    secondDotId: number | null;
  } | null>(null);
  const lastDotDistanceRevisionRef = useRef(0);
  const onDotDistanceChangeRef = useRef(onDotDistanceChange);
  const onDotDistanceCancelRef = useRef(onDotDistanceCancel);
  useEffect(() => {
    onDotDistanceChangeRef.current = onDotDistanceChange;
    onDotDistanceCancelRef.current = onDotDistanceCancel;
  }, [onDotDistanceChange, onDotDistanceCancel]);
  const stopDotDistance = useCallback(() => {
    const wasActive = distanceProbeRef.current !== null;
    distanceProbeRef.current = null;
    if (wasActive) {
      onDotDistanceChangeRef.current?.(null);
      onDotDistanceCancelRef.current?.();
    }
  }, []);
  const onDotConstructionCancelRef = useRef(onDotConstructionCancel);
  useEffect(() => {
    onDotConstructionCancelRef.current = onDotConstructionCancel;
  }, [onDotConstructionCancel]);
  const stopDotConstruction = useCallback(() => {
    const wasActive = dotConstructionRef.current !== null;
    dotConstructionRef.current = null;
    if (wasActive) onDotConstructionCancelRef.current?.();
  }, []);
  const onDotIsolationCancelRef = useRef(onDotIsolationCancel);
  useEffect(() => {
    onDotIsolationCancelRef.current = onDotIsolationCancel;
  }, [onDotIsolationCancel]);
  const stopObjectIsolation = useCallback(() => {
    const wasActive = dotIsolationRef.current !== null;
    dotIsolationRef.current = null;
    if (wasActive) onDotIsolationCancelRef.current?.();
  }, []);
  const onParticleInspectionCancelRef = useRef(onParticleInspectionCancel);
  useEffect(() => {
    onParticleInspectionCancelRef.current = onParticleInspectionCancel;
  }, [onParticleInspectionCancel]);
  const stopParticleInspection = useCallback(() => {
    const wasActive = dotInspectionRef.current !== null ||
      inspectedParticleRef.current !== null;
    dotInspectionRef.current = null;
    inspectedParticleRef.current = null;
    if (wasActive) onParticleInspectionCancelRef.current?.();
  }, []);
  const dragRef = useRef<ActiveDrag | null>(null);
  const panDragRef = useRef<ActivePanDrag | null>(null);
  const cameraRef = useRef<StudentCanvasViewport>(viewport);
  const onPanRequestRef = useRef(onPanRequest);
  const resizedDuringDragRef = useRef(false);

  // Keep the long-running canvas loop mounted while camera controls change.
  // A viewport update is view-only and must never initialize a new scene.
  useEffect(() => {
    cameraRef.current = viewport;
  }, [viewport]);
  useEffect(() => {
    onPanRequestRef.current = onPanRequest;
  }, [onPanRequest]);
  const selectedObjectRef = useRef<string | null>(null);
  // Both refs start from the same duration; never read ref.current in render.
  const timelineRef = useRef<SceneTimeline>(
    createSceneTimeline(DEFAULT_TIMELINE_DURATION_MS)
  );
  const playbackRef = useRef<TimelinePlaybackState>(
    createTimelinePlaybackState(
      createSceneTimeline(DEFAULT_TIMELINE_DURATION_MS)
    )
  );
  const lastTimelinePublishRef = useRef(-Infinity);
  const sequenceRef = useRef<SceneSequence>(
    createSceneSequence(DEFAULT_TIMELINE_DURATION_MS)
  );
  const sequencePlaybackRef = useRef<TimelinePlaybackState>(
    createTimelinePlaybackState(
      createSceneTimeline(DEFAULT_TIMELINE_DURATION_MS)
    )
  );
  const sequenceBaselineRef = useRef<MultiObjectScene | null>(null);
  const nextSequenceClipSerialRef = useRef(1);
  const lastSequencePublishRef = useRef(-Infinity);

  const publishTimeline = useCallback(() => {
    onTimelineChange?.(timelineRef.current, playbackRef.current);
  }, [onTimelineChange]);
  const publishSequence = useCallback(() => {
    onSequenceChange?.(sequenceRef.current, sequencePlaybackRef.current);
  }, [onSequenceChange]);

  const pauseSequence = useCallback(() => {
    if (sequencePlaybackRef.current.playing) {
      sequencePlaybackRef.current = pauseTimeline(sequencePlaybackRef.current);
      publishSequence();
    }
  }, [publishSequence]);

  const pauseForEditing = useCallback(() => {
    // Editing always takes priority over view-only color and particle motion.
    dotEmphasisRef.current = null;
    dotMotionRef.current = null;
    stopParticleInspection();
    stopObjectIsolation();
    stopDotConstruction();
    stopDotDistance();
    if (playbackRef.current.playing) {
      playbackRef.current = pauseTimeline(playbackRef.current);
      publishTimeline();
    }
    pauseSequence();
  }, [publishTimeline, pauseSequence, stopParticleInspection, stopObjectIsolation, stopDotConstruction, stopDotDistance]);

  // A clip retains the initial pose of every animated object, regardless of
  // which direction the user scrubs. Unanimated objects may still be edited.
  const refreshSequenceBaseline = useCallback((editor: EditableScene) => {
    const original = sequenceBaselineRef.current;
    if (!original || sequenceRef.current.clips.length === 0) {
      sequenceBaselineRef.current = editor.scene;
      return;
    }
    const animatedIds = new Set(
      sequenceRef.current.clips.flatMap((clip) => clip.objectIds)
    );
    const previousById = new Map(
      original.objects.map((object) => [object.id, object])
    );
    sequenceBaselineRef.current = {
      ...editor.scene,
      objects: editor.scene.objects.map((object) =>
        animatedIds.has(object.id)
          ? previousById.get(object.id) ?? object
          : object
      ),
    };
  }, []);

  const pruneSequenceForTracks = useCallback(() => {
    const valid = new Set(timelineRef.current.tracks.map((t) => t.objectId));
    const previous = sequenceRef.current;
    const clips = previous.clips
      .map((clip) => ({
        ...clip,
        objectIds: clip.objectIds.filter((id) => valid.has(id)),
      }))
      .filter((clip) => clip.objectIds.length > 0);
    if (clips.length !== previous.clips.length ||
        clips.some((clip, index) =>
          clip.objectIds.length !== previous.clips[index].objectIds.length
        )) {
      pauseSequence();
      sequenceRef.current = { ...previous, clips };
      onSequenceSelectionChange?.(null);
      publishSequence();
      if (clips.length === 0 && previewRef.current) {
        sequenceBaselineRef.current = previewRef.current.scene;
      }
    }
  }, [pauseSequence, publishSequence, onSequenceSelectionChange]);
  const earthX = earthPosition.x;
  const earthY = earthPosition.y;

  const publishSelection = useCallback((
    objectId: string | null,
    scene: EditableScene
  ) => {
    if (objectId !== selectedObjectRef.current &&
        lastAppliedMoveUndoReceiptRef.current !== null) {
      lastAppliedMoveUndoReceiptRef.current = null;
      onApprovedMoveUndoReceipt?.(null);
    }
    selectedObjectRef.current = objectId;
    onSelectionChange?.(objectId);
    onPropertiesChange?.(
      objectId === null ? null : getPreviewObjectProperties(scene, objectId)
    );
  }, [onSelectionChange, onPropertiesChange, onApprovedMoveUndoReceipt]);

  const pointerPosition = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    return clientPointToStudentScene(
      event.clientX,
      event.clientY,
      canvas.getBoundingClientRect(),
      canvas.width,
      canvas.height,
      cameraRef.current
    );
  };

  // Pan deltas are intrinsic DISPLAY pixels, independent of the zoom factor.
  const pointerDisplayPosition = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    return clientPointToCanvas(
      event.clientX, event.clientY, canvas.getBoundingClientRect(),
      canvas.width, canvas.height
    );
  };

  const endDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (panDragRef.current?.pointerId === event.pointerId) {
      panDragRef.current = null;
      const canvas = event.currentTarget;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      return;
    }
    if (dragRef.current?.pointerId !== event.pointerId) return;

    dragRef.current = null;
    const canvas = event.currentTarget;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    // Resize may retarget groups while a pointer is held; animate their
    // remaining responsive geometry only after direct manipulation ends.
    if (resizedDuringDragRef.current) {
      resizedDuringDragRef.current = false;
      const preview = previewRef.current;
      if (preview) {
        transitionRef.current = beginDotTransition(
          preview.groups.flatMap((group) => group.dots),
          900,
          performance.now(),
          "ease-in-out"
        );
      }
    }
    // Publish settled scene geometry as well as live properties; an approved
    // proposal must compare against the real post-drag object position.
    if (previewRef.current !== null) {
      onSceneChange?.(previewRef.current.scene.objects);
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    // Ignore secondary contacts and non-primary mouse buttons.
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) {
      return;
    }
    if (dragRef.current !== null || panDragRef.current !== null) return;

    const preview = previewRef.current;
    if (!preview) return;

    if (navigationMode === "pan") {
      const point = pointerDisplayPosition(event);
      panDragRef.current = {
        pointerId: event.pointerId, lastX: point.x, lastY: point.y,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    // E3-G: intercept only this learner's explicit two-dot measure mode.
    // No selection, dragging, edit/Undo receipt or camera command is issued.
    const activeDistanceProbe = distanceProbeRef.current;
    if (activeDistanceProbe !== null) {
      try {
        const canvas = event.currentTarget;
        const mountedLesson = initialExploreLessonRef.current;
        if (!mountedLesson || mountedLesson.id !== "circuit-components") {
          throw new RangeError("Missing authored circuit measurement lesson");
        }
        const authored = getCircuitExploreTeachingSequence();
        const stepIndex = authored.steps.findIndex(
          step => step.id === activeDistanceProbe.cue.stepId
        );
        if (stepIndex <= 0) throw new RangeError("Stale measurement step");
        const expected = createExploreDotDistanceCue(
          authored, mountedLesson, getCircuitExploreViewpoints(),
          preview.scene.objects, stepIndex, canvas.width, canvas.height
        );
        if (!expected ||
            JSON.stringify(expected) !== JSON.stringify(activeDistanceProbe.cue)) {
          throw new RangeError("Untrusted measurement cue");
        }
        const object = preview.scene.objects.find(
          item => item.id === expected.objectId
        );
        const group = preview.groups.find(
          item => item.objectId === expected.objectId
        );
        if (!object || !group) throw new RangeError("Missing measurement DOT group");
        const snapshot = pickExploreLiveParticle(
          expected, object, group, pointerPosition(event),
          canvas.width, canvas.height, cameraRef.current.zoom
        );
        if (snapshot === null) {
          activeDistanceProbe.firstDotId = null;
          activeDistanceProbe.secondDotId = null;
          onDotDistanceChangeRef.current?.(null);
          return;
        }
        // After a completed pair, the next click begins a fresh measurement.
        if (activeDistanceProbe.firstDotId === null ||
            activeDistanceProbe.secondDotId !== null) {
          activeDistanceProbe.firstDotId = snapshot.dotId;
          activeDistanceProbe.secondDotId = null;
          onDotDistanceChangeRef.current?.({
            firstDotId: snapshot.dotId, status: "first"
          });
          return;
        }
        const firstDotId = activeDistanceProbe.firstDotId;
        if (snapshot.dotId === firstDotId) {
          onDotDistanceChangeRef.current?.({ firstDotId, status: "same" });
          return;
        }
        const result = measureExploreLiveDotPair(
          expected, object, group, firstDotId, snapshot.dotId,
          canvas.width, canvas.height, cameraRef.current.zoom
        );
        activeDistanceProbe.secondDotId = result.secondDotId;
        onDotDistanceChangeRef.current?.(result);
      } catch {
        stopDotDistance();
      }
      return;
    }

    // E3-D uses the accepted inverse camera transform, but only when a
    // learner explicitly enabled particle inspection. No drag/selection/Undo
    // command is dispatched for a hit or a miss in this read-only mode.
    const activeInspection = dotInspectionRef.current;
    if (activeInspection !== null) {
      try {
        const canvas = event.currentTarget;
        const authored = getCircuitExploreTeachingSequence();
        const stepIndex = authored.steps.findIndex(
          (step) => step.id === activeInspection.stepId
        );
        if (stepIndex <= 0 || !initialExploreLessonRef.current) {
          throw new RangeError("Stale DOT inspection step");
        }
        const trusted = createExploreParticleDrillDownCue(
          authored, initialExploreLessonRef.current,
          getCircuitExploreViewpoints(), preview.scene.objects, stepIndex,
          canvas.width, canvas.height
        );
        if (!trusted || JSON.stringify(trusted) !== JSON.stringify(activeInspection)) {
          throw new RangeError("Stale DOT particle inspection identity");
        }
        const object = preview.scene.objects.find(
          (item) => item.id === trusted.objectId
        );
        const group = preview.groups.find(
          (item) => item.objectId === trusted.objectId
        );
        if (!object || !group) throw new RangeError("Missing live DOT group");
        const snapshot = pickExploreLiveParticle(
          trusted, object, group, pointerPosition(event),
          canvas.width, canvas.height, cameraRef.current.zoom
        );
        inspectedParticleRef.current = snapshot
          ? { objectId: snapshot.objectId, dotId: snapshot.dotId }
          : null;
        onParticleInspectionChange?.(snapshot);
      } catch {
        stopParticleInspection();
      }
      return;
    }

    const point = pointerPosition(event);
    const session = beginPreviewDrag(
      preview,
      point,
      event.currentTarget.width,
      event.currentTarget.height
    );

    publishSelection(session?.objectId ?? null, preview);
    if (!session) return;

    pauseForEditing();
    // Stop a scripted movement at its current interpolated position.
    // Continuing the old transition would overwrite live dragged dots.
    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, performance.now());
      transitionRef.current = null;
    }

    if (lastAppliedMoveUndoReceiptRef.current !== null) {
      lastAppliedMoveUndoReceiptRef.current = null;
      onApprovedMoveUndoReceipt?.(null);
    }
    resizedDuringDragRef.current = false;
    dragRef.current = { pointerId: event.pointerId, session };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const pan = panDragRef.current;
    if (pan && pan.pointerId === event.pointerId) {
      const point = pointerDisplayPosition(event);
      panDragRef.current = {
        pointerId: event.pointerId, lastX: point.x, lastY: point.y,
      };
      onPanRequestRef.current?.(point.x - pan.lastX, point.y - pan.lastY);
      return;
    }

    const active = dragRef.current;
    const preview = previewRef.current;
    if (!active || !preview || event.pointerId !== active.pointerId) return;

    // Never allow an in-flight transition to overwrite a manual drag.
    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, performance.now());
      transitionRef.current = null;
    }

    const updated = updatePreviewDrag(
      preview,
      active.session,
      pointerPosition(event),
      event.currentTarget.width,
      event.currentTarget.height
    );
    previewRef.current = retainEditorCounters(preview, updated);
    refreshSequenceBaseline(previewRef.current);
    onPropertiesChange?.(
      getPreviewObjectProperties(updated, active.session.objectId)
    );
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    // Include the final pointer coordinates before ending the drag.
    if (dragRef.current?.pointerId === event.pointerId) {
      handlePointerMove(event);
    }
    endDrag(event);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const resize = () => {
      // Invalidate decorative cues before dimensions or geometry change.
      dotEmphasisRef.current = null;
      dotMotionRef.current = null;
      stopParticleInspection();
      stopObjectIsolation();
      stopDotConstruction();
      stopDotDistance();
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const now = performance.now();

      if (transitionRef.current !== null) {
        updateDotTransition(transitionRef.current, now);
      }

      canvas.width = width;
      canvas.height = height;

      if (previewRef.current === null) {
        previewRef.current = createEditableSceneFromPreview(
          initialExploreLessonRef.current
            ? createExploreLessonPreview(initialExploreLessonRef.current, width, height)
            : createSolarSystemPreview(width, height)
        );
        sequenceBaselineRef.current = previewRef.current.scene;
        onSceneChange?.(previewRef.current.scene.objects);
        publishTimeline();
        publishSequence();
        try {
          onSavedSceneChange?.(hasLocalScene(window.localStorage));
        } catch {
          onSavedSceneChange?.(false);
          onPersistenceStatus?.("Browser storage is unavailable. JSON files still work.");
        }
        return;
      }

      resizeSolarSystemPreview(previewRef.current, width, height);
      if (sequencePlaybackRef.current.playing &&
          sequenceBaselineRef.current !== null) {
        transitionRef.current = null;
        previewRef.current = seekSceneSequence(
          previewRef.current, sequenceBaselineRef.current,
          sequenceRef.current, timelineRef.current,
          sequencePlaybackRef.current.timeMs, width, height
        );
        return;
      }
      if (playbackRef.current.playing) {
        // The playhead is authoritative during playback, even on resize.
        transitionRef.current = null;
        previewRef.current = seekSceneTimeline(
          previewRef.current, timelineRef.current,
          playbackRef.current.timeMs, width, height
        );
        return;
      }
      if (dragRef.current !== null) {
        transitionRef.current = null;
        resizedDuringDragRef.current = true;
        return;
      }
      transitionRef.current = beginDotTransition(
        previewRef.current.groups.flatMap((group) => group.dots),
        900,
        now,
        "ease-in-out"
      );
    };

    resize();

    const loop = createAnimationLoop(
      () => {
        const now = performance.now();
        if (sequencePlaybackRef.current.playing &&
            previewRef.current !== null &&
            sequenceBaselineRef.current !== null) {
          const advanced = advanceTimelinePlayback(
            sequencePlaybackRef.current,
            createSceneTimeline(sequenceRef.current.durationMs),
            now
          );
          sequencePlaybackRef.current = advanced;
          previewRef.current = seekSceneSequence(
            previewRef.current, sequenceBaselineRef.current,
            sequenceRef.current, timelineRef.current, advanced.timeMs,
            canvas.width, canvas.height
          );
          if (now - lastSequencePublishRef.current >= 50 || !advanced.playing) {
            lastSequencePublishRef.current = now;
            publishSequence();
            onSceneChange?.(previewRef.current.scene.objects);
            if (selectedObjectRef.current !== null) {
              onPropertiesChange?.(getPreviewObjectProperties(
                previewRef.current, selectedObjectRef.current
              ));
            }
          }
        }
        if (playbackRef.current.playing &&
            !sequencePlaybackRef.current.playing) {
          const advanced = advanceTimelinePlayback(
            playbackRef.current, timelineRef.current, now
          );
          playbackRef.current = advanced;
          if (previewRef.current !== null) {
            previewRef.current = seekSceneTimeline(
              previewRef.current, timelineRef.current, advanced.timeMs,
              canvas.width, canvas.height
            );
            // React controls do not need a 60fps re-render.
            if (now - lastTimelinePublishRef.current >= 50 || !advanced.playing) {
              lastTimelinePublishRef.current = now;
              publishTimeline();
              if (selectedObjectRef.current !== null) {
                onPropertiesChange?.(
                  getPreviewObjectProperties(
                    previewRef.current, selectedObjectRef.current
                  )
                );
              }
            }
          }
        }
        if (
          transitionRef.current !== null &&
          updateDotTransition(transitionRef.current, now)
        ) {
          transitionRef.current = null;
        }
      },
      () => {
        const preview = previewRef.current;
        if (!preview) return;

        // Only color is sampled; the one existing RAF/renderer owns drawing.
        const activeEmphasis = dotEmphasisRef.current;
        let emphasisColor: string | null = null;
        if (activeEmphasis !== null) {
          const now = performance.now();
          const start = activeEmphasis.startTimeMs ?? now;
          activeEmphasis.startTimeMs = start;
          const prefersReducedMotion =
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          const frame = sampleExploreDotEmphasis(
            activeEmphasis.cue, start, now, prefersReducedMotion
          );
          if (frame.complete) {
            dotEmphasisRef.current = null;
          } else {
            emphasisColor = frame.color;
          }
        }

        // E3-C uses independently cloned view-only particles. The canonical
        // preview scene and its DOT groups always remain untouched.
        let renderGroups: readonly SceneDotGroup[] = preview.groups;
        const activeMotion = dotMotionRef.current;
        if (activeMotion !== null) {
          const now = performance.now();
          const start = activeMotion.startTimeMs ?? now;
          activeMotion.startTimeMs = start;
          const liveObject = preview.scene.objects.find(
            (object) => object.id === activeMotion.cue.objectId
          );
          const liveGroup = preview.groups.find(
            (group) => group.objectId === activeMotion.cue.objectId
          );
          if (!liveObject || !liveGroup) {
            dotMotionRef.current = null;
          } else {
            try {
              const reducedMotion = typeof window.matchMedia === "function" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              const frame = sampleExploreDotMotion(
                activeMotion.cue, liveObject, liveGroup.dots,
                canvas.width, canvas.height, start, now, reducedMotion
              );
              const viewDots = frame.dots;
              if (frame.complete) {
                dotMotionRef.current = null;
              } else if (viewDots !== null) {
                renderGroups = preview.groups.map((group) =>
                  group.objectId === frame.objectId
                    ? { ...group, dots: [...viewDots] }
                    : group
                );
              }
            } catch {
              // An invalid or changed live group cancels only decoration.
              dotMotionRef.current = null;
            }
          }
        }

        // E3-E Solo View fades only detached display copies. The isolated
        // target and the underlying live groups always retain their identity.
        const activeIsolation = dotIsolationRef.current;
        if (activeIsolation !== null) {
          try {
            renderGroups = buildExploreObjectIsolationGroups(
              activeIsolation, preview.scene.objects, preview.groups
            );
          } catch {
            stopObjectIsolation();
            renderGroups = preview.groups;
          }
        }

        // E3-F: only the guided object's *rendered* dot opacity is revealed.
        // Every frame starts from the authoritative live group, never a prior
        // opacity mask, and no view-only copy is saved back into preview.
        const activeConstruction = dotConstructionRef.current;
        if (activeConstruction !== null) {
          const now = performance.now();
          const start = activeConstruction.startTimeMs ?? now;
          activeConstruction.startTimeMs = start;
          const actualObject = preview.scene.objects.find(
            item => item.id === activeConstruction.cue.objectId
          );
          const actualGroup = preview.groups.find(
            group => group.objectId === activeConstruction.cue.objectId
          );
          if (!actualObject || !actualGroup) {
            stopDotConstruction();
          } else {
            try {
              const reducedMotion = typeof window.matchMedia === "function" &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              const frame = sampleExploreDotConstruction(
                activeConstruction.cue, actualObject, actualGroup,
                start, now, reducedMotion
              );
              const viewDots = frame.dots;
              if (frame.complete) {
                dotConstructionRef.current = null;
              } else if (viewDots !== null) {
                renderGroups = preview.groups.map(group =>
                  group.objectId === frame.objectId
                    ? { ...group, dots: [...viewDots] }
                    : group
                );
              }
            } catch {
              stopDotConstruction();
            }
          }
        }

        // View-only transform, full-screen clear, and safe context isolation.
        // All DOT object coordinates and particle IDs remain unchanged.
        context.save();
        try {
          context.setTransform(1, 0, 0, 1, 0, 0);
          context.clearRect(0, 0, canvas.width, canvas.height);
          const camera = cameraRef.current;
          context.translate(camera.offsetX, camera.offsetY);
          context.scale(camera.zoom, camera.zoom);
          renderMultiObjectScene(
            context, preview.scene, renderGroups,
            canvas.width, canvas.height,
            {
              objectColors: {
                sun: "#FBBF24",
                earth: "#60A5FA",
                ...(activeEmphasis !== null && emphasisColor !== null
                  ? { [activeEmphasis.cue.objectId]: emphasisColor }
                  : {}),
              },
            }
          );
          renderSelectionOutline(
            context, preview.scene, selectedObjectRef.current,
            canvas.width, canvas.height
          );
          // A static read-only ring follows the real particle's current live
          // coordinates; it does not follow view-only E3-C clones or mutate it.
          const inspected = inspectedParticleRef.current;
          if (inspected !== null && dotInspectionRef.current !== null) {
            const object = preview.scene.objects.find(
              (item) => item.id === inspected.objectId
            );
            const group = preview.groups.find(
              (item) => item.objectId === inspected.objectId
            );
            const dot = group?.dots.find((item) => item.id === inspected.dotId);
            if (!dot || !object) {
              stopParticleInspection();
            } else {
              const radius = object.shape === "dot"
                ? getDotPrimitiveRadius(object.scale, canvas.width, canvas.height)
                : dot.radius;
              context.save();
              try {
                context.beginPath();
                context.arc(
                  dot.x, dot.y, radius + 6 / camera.zoom, 0, Math.PI * 2
                );
                context.strokeStyle = "#22D3EE";
                context.lineWidth = 2 / camera.zoom;
                context.stroke();
              } finally {
                context.restore();
              }
            }
          }
          // E3-G: a read-only line between the actual current live DOT IDs.
          // This draws after the existing renderer, inside the same camera
          // transform and the same animation loop, with no scene writes.
          const probe = distanceProbeRef.current;
          if (probe !== null && probe.firstDotId !== null) {
            const object = preview.scene.objects.find(
              item => item.id === probe.cue.objectId
            );
            const group = preview.groups.find(
              item => item.objectId === probe.cue.objectId
            );
            const first = group?.dots.find(
              dot => dot.id === probe.firstDotId
            );
            const second = probe.secondDotId === null ? null :
              (group?.dots.find(dot => dot.id === probe.secondDotId) ?? null);
            if (!object || !group || !first ||
                (probe.secondDotId !== null && !second)) {
              stopDotDistance();
            } else {
              context.save();
              try {
                context.strokeStyle = "#22D3EE";
                context.lineWidth = 2 / camera.zoom;
                if (second) {
                  context.beginPath();
                  context.moveTo(first.x, first.y);
                  context.lineTo(second.x, second.y);
                  context.stroke();
                }
                for (const dot of [first, second].filter(
                  (value): value is NonNullable<typeof first> => value != null
                )) {
                  const radius = object.shape === "dot"
                    ? getDotPrimitiveRadius(object.scale, canvas.width, canvas.height)
                    : dot.radius;
                  context.beginPath();
                  context.arc(
                    dot.x, dot.y, radius + 6 / camera.zoom, 0, Math.PI * 2
                  );
                  context.stroke();
                }
              } finally {
                context.restore();
              }
            }
          }
        } finally {
          context.restore();
        }
      }
    );

    loop.start();
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      loop.stop();
      dotEmphasisRef.current = null;
      dotMotionRef.current = null;
      dotInspectionRef.current = null;
      inspectedParticleRef.current = null;
      dotIsolationRef.current = null;
      dotConstructionRef.current = null;
      distanceProbeRef.current = null;
      dragRef.current = null;
      panDragRef.current = null;
      resizedDuringDragRef.current = false;
      transitionRef.current = null;
      previewRef.current = null;
      selectedObjectRef.current = null;
      sequenceBaselineRef.current = null;
    };
  }, [
    onSceneChange, onSavedSceneChange, onPersistenceStatus,
    onPropertiesChange, publishTimeline, publishSequence,
    stopParticleInspection, stopObjectIsolation, stopDotConstruction,
    stopDotDistance,
  ]);

  // E3-B: never trust the parent cue alone. Revalidate against the mounted,
  // current lesson and real canvas-owned scene before accepting a new pulse.
  useEffect(() => {
    if (dotEmphasisCommand === null) {
      dotEmphasisRef.current = null;
      return;
    }
    if (!Number.isSafeInteger(dotEmphasisCommand.revision) ||
        dotEmphasisCommand.revision <= 0 ||
        dotEmphasisCommand.revision <= lastDotEmphasisRevisionRef.current) {
      return;
    }
    lastDotEmphasisRevisionRef.current = dotEmphasisCommand.revision;
    dotEmphasisRef.current = null;
    const editor = previewRef.current;
    const canvas = canvasRef.current;
    const mountedLesson = initialExploreLessonRef.current;
    if (!editor || !canvas || !mountedLesson ||
        mountedLesson.id !== "circuit-components" ||
        dragRef.current !== null) {
      return;
    }
    try {
      // The cue schema is checked by the pure sampler before comparison.
      sampleExploreDotEmphasis(dotEmphasisCommand.cue, 0, 0);
      const authored = getCircuitExploreTeachingSequence();
      const stepIndex = authored.steps.findIndex(
        (step) => step.id === dotEmphasisCommand.cue.stepId
      );
      if (stepIndex <= 0) return;
      const expected = createExploreDotEmphasisCue(
        authored, mountedLesson, getCircuitExploreViewpoints(),
        editor.scene.objects, stepIndex, canvas.width, canvas.height
      );
      if (!expected ||
          JSON.stringify(dotEmphasisCommand.cue) !== JSON.stringify(expected)) {
        return;
      }
      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!prefersReducedMotion) {
        stopParticleInspection();
        stopObjectIsolation();
        stopDotConstruction();
        stopDotDistance();
        dotMotionRef.current = null;
        // The first render frame chooses its start time from the same clock.
        dotEmphasisRef.current = { cue: expected, startTimeMs: null };
      }
    } catch {
      // Invalid/stale cues must not affect the canvas's selection or geometry.
      dotEmphasisRef.current = null;
    }
  }, [dotEmphasisCommand, stopParticleInspection, stopObjectIsolation, stopDotConstruction, stopDotDistance]);

  // E3-C: validate all cue data again against the actual mounted canvas.
  // A UI click never supplies trusted scene or dot data to the renderer.
  useEffect(() => {
    if (dotMotionCommand === null) {
      dotMotionRef.current = null;
      return;
    }
    if (!Number.isSafeInteger(dotMotionCommand.revision) ||
        dotMotionCommand.revision <= 0 ||
        dotMotionCommand.revision <= lastDotMotionRevisionRef.current) {
      return;
    }
    lastDotMotionRevisionRef.current = dotMotionCommand.revision;
    dotMotionRef.current = null;
    const editor = previewRef.current;
    const canvas = canvasRef.current;
    const mountedLesson = initialExploreLessonRef.current;
    if (!editor || !canvas || !mountedLesson ||
        mountedLesson.id !== "circuit-components" ||
        dragRef.current !== null) return;
    try {
      const authored = getCircuitExploreTeachingSequence();
      const stepIndex = authored.steps.findIndex(
        (step) => step.id === dotMotionCommand.cue.stepId
      );
      if (stepIndex <= 0) return;
      const expected = createExploreDotMotionCue(
        authored, mountedLesson, getCircuitExploreViewpoints(),
        editor.scene.objects, stepIndex, canvas.width, canvas.height
      );
      if (!expected ||
          JSON.stringify(dotMotionCommand.cue) !== JSON.stringify(expected)) return;
      // Strict cue/dot validation occurs before starting, not only on later
      // frames; an invalid group must not paint even a single moved particle.
      const object = editor.scene.objects.find(
        (item) => item.id === expected.objectId
      );
      const group = editor.groups.find(
        (item) => item.objectId === expected.objectId
      );
      if (!object || !group) return;
      sampleExploreDotMotion(
        expected, object, group.dots, canvas.width, canvas.height, 0, 0
      );
      const reducedMotion = typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reducedMotion) {
        stopParticleInspection();
        stopObjectIsolation();
        stopDotConstruction();
        stopDotDistance();
        dotEmphasisRef.current = null;
        // First existing render frame supplies the common clock start.
        dotMotionRef.current = { cue: expected, startTimeMs: null };
      }
    } catch {
      dotMotionRef.current = null;
    }
  }, [dotMotionCommand, stopParticleInspection, stopObjectIsolation, stopDotConstruction, stopDotDistance]);

  // E3-D: a student cue alone is never trusted. Validate it against the
  // authored lesson and the actual mounted canvas-owned DOT scene/groups.
  useEffect(() => {
    if (dotInspectionCommand === null) {
      dotInspectionRef.current = null;
      inspectedParticleRef.current = null;
      return;
    }
    if (!Number.isSafeInteger(dotInspectionCommand.revision) ||
        dotInspectionCommand.revision <= 0 ||
        dotInspectionCommand.revision <= lastDotInspectionRevisionRef.current) {
      return;
    }
    lastDotInspectionRevisionRef.current = dotInspectionCommand.revision;
    dotInspectionRef.current = null;
    inspectedParticleRef.current = null;
    const editor = previewRef.current;
    const canvas = canvasRef.current;
    const mountedLesson = initialExploreLessonRef.current;
    if (!editor || !canvas || !mountedLesson ||
        mountedLesson.id !== "circuit-components" ||
        navigationMode === "pan" || dragRef.current !== null) {
      onParticleInspectionCancelRef.current?.();
      return;
    }
    try {
      const authored = getCircuitExploreTeachingSequence();
      const stepIndex = authored.steps.findIndex(
        (step) => step.id === dotInspectionCommand.cue.stepId
      );
      if (stepIndex <= 0) throw new RangeError("Unknown particle guide step");
      const expected = createExploreParticleDrillDownCue(
        authored, mountedLesson, getCircuitExploreViewpoints(),
        editor.scene.objects, stepIndex, canvas.width, canvas.height
      );
      if (!expected ||
          JSON.stringify(dotInspectionCommand.cue) !== JSON.stringify(expected)) {
        throw new RangeError("Stale or forged particle inspection cue");
      }
      const object = editor.scene.objects.find(
        (item) => item.id === expected.objectId
      );
      const group = editor.groups.find(
        (item) => item.objectId === expected.objectId
      );
      if (!object || !group) throw new RangeError("Missing actual DOT group");
      // A guaranteed far-away point validates the entire group. Its result is
      // discarded; no dot is selected until an actual pointer click.
      pickExploreLiveParticle(
        expected, object, group, { x: -1e9, y: -1e9 },
        canvas.width, canvas.height, cameraRef.current.zoom
      );
      dotEmphasisRef.current = null;
      dotMotionRef.current = null;
      stopObjectIsolation();
      stopDotConstruction();
      stopDotDistance();
      dotInspectionRef.current = expected;
    } catch {
      dotInspectionRef.current = null;
      inspectedParticleRef.current = null;
      onParticleInspectionCancelRef.current?.();
    }
  }, [dotInspectionCommand, navigationMode, stopObjectIsolation, stopDotConstruction, stopDotDistance]);

  // E3-E: the canvas checks both the authored lesson and its own live DOT
  // groups before entering Solo View; the parent cue is not authority.
  useEffect(() => {
    if (dotIsolationCommand === null) {
      dotIsolationRef.current = null;
      return;
    }
    if (!Number.isSafeInteger(dotIsolationCommand.revision) ||
        dotIsolationCommand.revision <= 0 ||
        dotIsolationCommand.revision <= lastDotIsolationRevisionRef.current) {
      return;
    }
    lastDotIsolationRevisionRef.current = dotIsolationCommand.revision;
    dotIsolationRef.current = null;
    const editor = previewRef.current;
    const canvas = canvasRef.current;
    const mountedLesson = initialExploreLessonRef.current;
    if (!editor || !canvas || !mountedLesson ||
        mountedLesson.id !== "circuit-components" ||
        navigationMode === "pan" || dragRef.current !== null) {
      onDotIsolationCancelRef.current?.();
      return;
    }
    try {
      const authored = getCircuitExploreTeachingSequence();
      const stepIndex = authored.steps.findIndex(
        (step) => step.id === dotIsolationCommand.cue.stepId
      );
      if (stepIndex <= 0) throw new RangeError("Unknown Solo View guide step");
      const expected = createExploreObjectIsolationCue(
        authored, mountedLesson, getCircuitExploreViewpoints(),
        editor.scene.objects, stepIndex, canvas.width, canvas.height
      );
      // The group adapter validates the strict cue schema, full live group
      // ownership, particle IDs, targets and opacity before any view change.
      buildExploreObjectIsolationGroups(
        dotIsolationCommand.cue, editor.scene.objects, editor.groups
      );
      if (!expected ||
          JSON.stringify(dotIsolationCommand.cue) !== JSON.stringify(expected)) {
        throw new RangeError("Untrusted Solo View cue");
      }
      dotEmphasisRef.current = null;
      dotMotionRef.current = null;
      stopParticleInspection();
      stopDotConstruction();
      stopDotDistance();
      dotIsolationRef.current = expected;
    } catch {
      dotIsolationRef.current = null;
      onDotIsolationCancelRef.current?.();
    }
  }, [dotIsolationCommand, navigationMode, stopParticleInspection, stopDotConstruction, stopDotDistance]);

  // E3-F: independently verify each guided reveal against the mounted
  // authored lesson and the actual canvas-owned live particle group.
  useEffect(() => {
    if (dotConstructionCommand === null) {
      dotConstructionRef.current = null;
      return;
    }
    if (!Number.isSafeInteger(dotConstructionCommand.revision) ||
        dotConstructionCommand.revision <= 0 ||
        dotConstructionCommand.revision <= lastDotConstructionRevisionRef.current) {
      return;
    }
    lastDotConstructionRevisionRef.current = dotConstructionCommand.revision;
    dotConstructionRef.current = null;
    const editor = previewRef.current;
    const canvas = canvasRef.current;
    const mountedLesson = initialExploreLessonRef.current;
    if (!editor || !canvas || !mountedLesson ||
        mountedLesson.id !== "circuit-components" ||
        navigationMode === "pan" || dragRef.current !== null) {
      onDotConstructionCancelRef.current?.();
      return;
    }
    try {
      const authored = getCircuitExploreTeachingSequence();
      const stepIndex = authored.steps.findIndex(
        step => step.id === dotConstructionCommand.cue.stepId
      );
      if (stepIndex <= 0) throw new RangeError("Unknown DOT reveal teaching step");
      const expected = createExploreDotConstructionCue(
        authored, mountedLesson, getCircuitExploreViewpoints(),
        editor.scene.objects, stepIndex, canvas.width, canvas.height
      );
      if (!expected ||
          JSON.stringify(dotConstructionCommand.cue) !== JSON.stringify(expected)) {
        throw new RangeError("Stale or forged DOT reveal cue");
      }
      const liveObject = editor.scene.objects.find(
        item => item.id === expected.objectId
      );
      const liveGroup = editor.groups.find(
        group => group.objectId === expected.objectId
      );
      if (!liveObject || !liveGroup) {
        throw new RangeError("Missing live DOT reveal target");
      }
      // This also validates dot ownership and all live attributes without
      // mutating the group or creating an active canvas-side cue.
      sampleExploreDotConstruction(
        expected, liveObject, liveGroup, 0, 0
      );
      const reducedMotion = typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reducedMotion) {
        onDotConstructionCancelRef.current?.();
        return;
      }
      dotEmphasisRef.current = null;
      dotMotionRef.current = null;
      stopParticleInspection();
      stopObjectIsolation();
      stopDotDistance();
      dotConstructionRef.current = { cue: expected, startTimeMs: null };
    } catch {
      dotConstructionRef.current = null;
      onDotConstructionCancelRef.current?.();
    }
  }, [dotConstructionCommand, navigationMode, stopParticleInspection, stopObjectIsolation, stopDotDistance]);

  // E3-G: only the canvas-owned authored scene/group can authorize the
  // two-real-particle measurement mode. The parent cue is not trusted alone.
  useEffect(() => {
    if (dotDistanceCommand === null) {
      distanceProbeRef.current = null;
      return;
    }
    if (!Number.isSafeInteger(dotDistanceCommand.revision) ||
        dotDistanceCommand.revision <= 0 ||
        dotDistanceCommand.revision <= lastDotDistanceRevisionRef.current) {
      return;
    }
    lastDotDistanceRevisionRef.current = dotDistanceCommand.revision;
    distanceProbeRef.current = null;
    const editor = previewRef.current;
    const canvas = canvasRef.current;
    const mountedLesson = initialExploreLessonRef.current;
    if (!editor || !canvas || !mountedLesson ||
        mountedLesson.id !== "circuit-components" ||
        navigationMode === "pan" ||
        dragRef.current !== null || panDragRef.current !== null) {
      onDotDistanceCancelRef.current?.();
      return;
    }
    try {
      const authored = getCircuitExploreTeachingSequence();
      const stepIndex = authored.steps.findIndex(
        step => step.id === dotDistanceCommand.cue.stepId
      );
      if (stepIndex <= 0) throw new RangeError("Unknown DOT measurement step");
      const expected = createExploreDotDistanceCue(
        authored, mountedLesson, getCircuitExploreViewpoints(),
        editor.scene.objects, stepIndex, canvas.width, canvas.height
      );
      if (!expected ||
          JSON.stringify(expected) !== JSON.stringify(dotDistanceCommand.cue)) {
        throw new RangeError("Stale or forged DOT measurement cue");
      }
      const object = editor.scene.objects.find(
        item => item.id === expected.objectId
      );
      const group = editor.groups.find(
        item => item.objectId === expected.objectId
      );
      if (!object || !group) throw new RangeError("Missing real DOT group");
      // Existing E3-D validates full ownership, geometry, each ID and camera.
      pickExploreLiveParticle(
        expected, object, group, {x:-1e9,y:-1e9},
        canvas.width, canvas.height, cameraRef.current.zoom
      );
      dotEmphasisRef.current = null;
      dotMotionRef.current = null;
      stopParticleInspection();
      stopObjectIsolation();
      stopDotConstruction();
      distanceProbeRef.current = {
        cue: expected, firstDotId: null, secondDotId: null,
      };
      onDotDistanceChangeRef.current?.(null);
    } catch {
      distanceProbeRef.current = null;
      onDotDistanceCancelRef.current?.();
    }
  }, [dotDistanceCommand, navigationMode, stopParticleInspection, stopObjectIsolation, stopDotConstruction]);

  useEffect(() => {
    if (navigationMode === "pan") {
      stopParticleInspection();
      stopObjectIsolation();
      stopDotConstruction();
      stopDotDistance();
    }
  }, [navigationMode, stopParticleInspection, stopObjectIsolation, stopDotConstruction, stopDotDistance]);

  useEffect(() => {
    const preview = previewRef.current;
    const canvas = canvasRef.current;
    if (!preview || !canvas) return;

    const earth = preview.scene.objects.find((object) => object.id === "earth");
    if (!earth || (
      earth.position.x === earthX &&
      earth.position.y === earthY
    )) {
      return;
    }

    // A scripted Earth move supersedes any active pointer drag and
    // invalidates any older approved-move Undo receipt.
    if (lastAppliedMoveUndoReceiptRef.current !== null) {
      lastAppliedMoveUndoReceiptRef.current = null;
      onApprovedMoveUndoReceipt?.(null);
    }
    const active = dragRef.current;
    if (active !== null) {
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      if (canvas.hasPointerCapture(active.pointerId)) {
        canvas.releasePointerCapture(active.pointerId);
      }
    }

    pauseForEditing();
    const now = performance.now();
    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, now);
    }

    const updated = movePreviewEarth(
      preview,
      { x: earthX, y: earthY },
      canvas.width,
      canvas.height
    );
    previewRef.current = retainEditorCounters(preview, updated);
    refreshSequenceBaseline(previewRef.current);
    // Existing Move/Return Earth presets also update the semantic scene.
    onSceneChange?.(updated.scene.objects);

    transitionRef.current = beginDotTransition(
      updated.groups.flatMap((group) => group.dots),
      1200,
      now,
      "ease-in-out"
    );
    if (selectedObjectRef.current === "earth") {
      onPropertiesChange?.(getPreviewObjectProperties(updated, "earth"));
    }
  }, [
    earthX, earthY, onPropertiesChange, onSceneChange,
    onApprovedMoveUndoReceipt, pauseForEditing, refreshSequenceBaseline,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const preview = previewRef.current;
    if (
      propertyEdit === null || !canvas || !preview ||
      selectedObjectRef.current !== propertyEdit.objectId
    ) {
      return;
    }

    // Property editing takes precedence over a pointer drag.
    // Otherwise the next move would overwrite X/Y from the original drag anchor.
    const active = dragRef.current;
    if (active !== null) {
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      if (canvas.hasPointerCapture(active.pointerId)) {
        canvas.releasePointerCapture(active.pointerId);
      }
    }

    pauseForEditing();
    const now = performance.now();
    if (transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, now);
      transitionRef.current = null;
    }

    const updated = setPreviewObjectProperties(
      preview,
      propertyEdit.objectId,
      propertyEdit.changes,
      canvas.width,
      canvas.height
    );
    if (updated === preview) return;

    previewRef.current = retainEditorCounters(preview, updated);
    refreshSequenceBaseline(previewRef.current);
    transitionRef.current = beginDotTransition(
      updated.groups.flatMap((group) => group.dots),
      650,
      now,
      "ease-in-out"
    );
    onPropertiesChange?.(
      getPreviewObjectProperties(updated, propertyEdit.objectId)
    );
  }, [
    propertyEdit, onPropertiesChange,
    pauseForEditing, refreshSequenceBaseline,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const editor = previewRef.current;
    if (sceneCommand === null || !canvas || !editor) return;

    if (sceneCommand.type !== "select") {
      dotMotionRef.current = null;
      stopParticleInspection();
      stopObjectIsolation();
      stopDotConstruction();
      stopDotDistance();
    }
    if (sceneCommand.type === "delete" || sceneCommand.type === "add") {
      pauseForEditing();
    }
    const now = performance.now();
    // A deletion must stop animating the removed object's orphaned dots.
    // Addition, reordering, and list selection must not interrupt any
    // existing property or scripted movement of the remaining objects.
    if (sceneCommand.type === "delete" && transitionRef.current !== null) {
      updateDotTransition(transitionRef.current, now);
      transitionRef.current = null;
    }

    // A toolbar action should never allow a captured drag to continue moving
    // an object using a now-stale scene or layer position.
    if (dragRef.current !== null) {
      const { pointerId } = dragRef.current;
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      if (canvas.hasPointerCapture(pointerId)) {
        canvas.releasePointerCapture(pointerId);
      }
    }

    let updated = editor;
    let nextSelection = selectedObjectRef.current;

    switch (sceneCommand.type) {
      case "add": {
        updated = addEditableObject(
          editor,
          { shape: sceneCommand.shape },
          canvas.width,
          canvas.height
        );
        nextSelection = updated.scene.objects[updated.scene.objects.length - 1].id;
        break;
      }
      case "delete": {
        updated = removeEditableObject(editor, sceneCommand.objectId);
        if (timelineRef.current.tracks.some(
          (track) => track.objectId === sceneCommand.objectId
        )) {
          timelineRef.current = {
            ...timelineRef.current,
            tracks: timelineRef.current.tracks.filter(
              (track) => track.objectId !== sceneCommand.objectId
            ),
          };
          publishTimeline();
          pruneSequenceForTracks();
        }
        if (nextSelection === sceneCommand.objectId) nextSelection = null;
        break;
      }
      case "move": {
        updated = moveEditableObjectToIndex(
          editor,
          sceneCommand.objectId,
          sceneCommand.index
        );
        break;
      }
      case "select": {
        if (!editor.scene.objects.some(
          (object) => object.id === sceneCommand.objectId
        )) {
          return;
        }
        nextSelection = sceneCommand.objectId;
        break;
      }
    }

    previewRef.current = updated;
    if (updated !== editor) {
      refreshSequenceBaseline(updated);
      onSceneChange?.(updated.scene.objects);
    }

    if (nextSelection !== selectedObjectRef.current) {
      publishSelection(nextSelection, updated);
    } else if (nextSelection !== null) {
      onPropertiesChange?.(
        getPreviewObjectProperties(updated, nextSelection)
      );
    }

    if (sceneCommand.type === "delete") {
      // Resume any remaining in-flight target positions after deletion,
      // preserving the surviving dots' live positions and IDs.
      transitionRef.current = beginDotTransition(
        updated.groups.flatMap((group) => group.dots),
        650,
        now,
        "ease-in-out"
      );
    }
  }, [
    sceneCommand, onSceneChange, onPropertiesChange,
    publishSelection, pauseForEditing, publishTimeline,
    refreshSequenceBaseline, pruneSequenceForTracks,
    stopParticleInspection, stopObjectIsolation, stopDotConstruction, stopDotDistance,
  ]);

  // Process selection/reordering commands before any pending approval, so a
  // same-render selection switch cannot apply a move to the old object.
  /**
   * B3 user-approved move path. The child must not trust React's last
   * published inspector snapshot: build a new B1 context from the canvas's
   * current scene, selected object and actual property values before any
   * particle target is touched. Monotonic revisions prevent replay.
   */
  useEffect(() => {
    if (approvedVisualMoveCommand === null) return;
    if (!Number.isSafeInteger(approvedVisualMoveCommand.revision) ||
        approvedVisualMoveCommand.revision < 1) {
      onApprovedVisualMoveStatus?.("Rejected: invalid move revision.");
      return;
    }
    if (approvedVisualMoveCommand.revision <= lastApprovedVisualMoveRevisionRef.current) {
      return;
    }
    // Even a rejected request is consumed; React rerenders cannot replay it.
    lastApprovedVisualMoveRevisionRef.current = approvedVisualMoveCommand.revision;

    const canvas = canvasRef.current;
    const editor = previewRef.current;
    if (!canvas || !editor || dragRef.current !== null) {
      onApprovedVisualMoveStatus?.(
        "Rejected: canvas unavailable or object is being dragged. Preview again."
      );
      return;
    }

    try {
      const selectedId = selectedObjectRef.current;
      const properties = selectedId === null
        ? null : getPreviewObjectProperties(editor, selectedId);
      const currentContext = createStudentSceneFollowUpContext(
        editor.scene.objects, selectedId, properties
      );
      const approval = validateStudentApprovedVisualMove(
        approvedVisualMoveCommand.approval, currentContext
      );

      // All stale/tamper checks completed BEFORE beginning an edit.
      pauseForEditing();
      const now = performance.now();
      if (transitionRef.current !== null) {
        updateDotTransition(transitionRef.current, now);
        transitionRef.current = null;
      }
      const updated = setPreviewObjectProperties(
        editor, approval.objectId,
        { x: approval.to.x, y: approval.to.y },
        canvas.width, canvas.height
      );
      if (updated === editor) {
        throw new RangeError("Approved position was unchanged");
      }
      previewRef.current = retainEditorCounters(editor, updated);
      refreshSequenceBaseline(previewRef.current);
      transitionRef.current = beginDotTransition(
        updated.groups.flatMap((group) => group.dots),
        650, now, "ease-in-out"
      );
      onSceneChange?.(updated.scene.objects);
      onPropertiesChange?.(getPreviewObjectProperties(updated, approval.objectId));
      // Issue a receipt only from actual committed DOT geometry, never from
      // the React click or the requested position alone.
      try {
        const actualAfter = createStudentSceneFollowUpContext(
          updated.scene.objects,
          selectedObjectRef.current,
          getPreviewObjectProperties(updated, approval.objectId)
        );
        const receipt = createStudentApprovedMoveUndoReceipt(
          approval, currentContext, actualAfter
        );
        lastAppliedMoveUndoReceiptRef.current = receipt;
        onApprovedMoveUndoReceipt?.(receipt);
      } catch {
        lastAppliedMoveUndoReceiptRef.current = null;
        onApprovedMoveUndoReceipt?.(null);
        // The move has already been applied; do not falsely report rejection.
        // Undo is unavailable until a new receipt can be verified.
      }
      onApprovedVisualMoveStatus?.(
        "Applied: " + approval.objectId + " moved to X " +
        approval.to.x.toFixed(3) + ", Y " + approval.to.y.toFixed(3) + "."
      );
    } catch {
      onApprovedVisualMoveStatus?.(
        "Rejected: the scene or proposal changed. Preview again."
      );
    }
  }, [
    approvedVisualMoveCommand, onApprovedVisualMoveStatus,
    onApprovedMoveUndoReceipt, onSceneChange, onPropertiesChange,
    pauseForEditing, refreshSequenceBaseline,
  ]);

  /**
   * B4 one-step Undo: consume a unique revision, then compare the receipt
   * against the exact canvas-minted receipt and live current scene. The
   * original T14 mutation/particle interpolation is reused only afterward.
   */
  useEffect(() => {
    if (undoApprovedMoveCommand === null) return;
    if (!Number.isSafeInteger(undoApprovedMoveCommand.revision) ||
        undoApprovedMoveCommand.revision < 1) {
      onApprovedMoveUndoStatus?.("Rejected: invalid Undo revision.");
      return;
    }
    if (undoApprovedMoveCommand.revision <= lastUndoApprovedMoveRevisionRef.current) {
      return;
    }
    lastUndoApprovedMoveRevisionRef.current = undoApprovedMoveCommand.revision;

    const canvas = canvasRef.current;
    const editor = previewRef.current;
    const saved = lastAppliedMoveUndoReceiptRef.current;
    if (!canvas || !editor || dragRef.current !== null || saved === null) {
      onApprovedMoveUndoStatus?.(
        "Rejected: Undo unavailable for this scene. Apply a fresh move first."
      );
      return;
    }

    try {
      if (JSON.stringify(saved) !==
          JSON.stringify(undoApprovedMoveCommand.receipt)) {
        throw new RangeError("Undo receipt is not the last canvas-approved move");
      }
      const selectedId = selectedObjectRef.current;
      const properties = selectedId === null
        ? null : getPreviewObjectProperties(editor, selectedId);
      const currentContext = createStudentSceneFollowUpContext(
        editor.scene.objects, selectedId, properties
      );
      const reversal = validateStudentApprovedMoveUndoReceipt(
        saved, currentContext
      );

      // Mark the receipt single-use before touching the renderer. A later
      // rerender or repeated click cannot replay the same approved edit.
      lastAppliedMoveUndoReceiptRef.current = null;
      onApprovedMoveUndoReceipt?.(null);

      pauseForEditing();
      const now = performance.now();
      if (transitionRef.current !== null) {
        updateDotTransition(transitionRef.current, now);
        transitionRef.current = null;
      }
      const updated = setPreviewObjectProperties(
        editor, reversal.objectId,
        { x: reversal.to.x, y: reversal.to.y },
        canvas.width, canvas.height
      );
      if (updated === editor) {
        throw new RangeError("Undo destination is unchanged");
      }
      previewRef.current = retainEditorCounters(editor, updated);
      refreshSequenceBaseline(previewRef.current);
      transitionRef.current = beginDotTransition(
        updated.groups.flatMap((group) => group.dots),
        650, now, "ease-in-out"
      );
      onSceneChange?.(updated.scene.objects);
      onPropertiesChange?.(
        getPreviewObjectProperties(updated, reversal.objectId)
      );
      onApprovedMoveUndoStatus?.(
        "Undone: " + reversal.objectId + " restored to X " +
        reversal.to.x.toFixed(3) + ", Y " + reversal.to.y.toFixed(3) + "."
      );
    } catch {
      // Bad, stale, or already-consumed receipts must never be reusable.
      lastAppliedMoveUndoReceiptRef.current = null;
      onApprovedMoveUndoReceipt?.(null);
      onApprovedMoveUndoStatus?.(
        "Rejected: scene changed — undo unavailable. Preview a new move."
      );
    }
  }, [
    undoApprovedMoveCommand, onApprovedMoveUndoReceipt,
    onApprovedMoveUndoStatus, onSceneChange, onPropertiesChange,
    pauseForEditing, refreshSequenceBaseline,
  ]);

  /** All manual text and approved AI edits share the same T19 commit path. */
  const commitTextScript = useCallback((script: string): number => {
    const canvas = canvasRef.current;
    const editor = previewRef.current;
    if (!canvas || !editor) {
      throw new RangeError("Scene canvas is not ready");
    }

    const commands = parseDotCommandScript(script);
    if (commands.length === 0) return 0;

    // Parse and execute on isolated dot copies before touching live state.
    // Even a late failing command cannot pause playback, break a drag, or
    // mutate targets in the actual scene.
    const updated = applyDotTextCommands(
      editor, commands, canvas.width, canvas.height
    );

    pauseForEditing();
    const active = dragRef.current;
    if (active !== null && canvas.hasPointerCapture(active.pointerId)) {
      canvas.releasePointerCapture(active.pointerId);
    }
    dragRef.current = null;
    resizedDuringDragRef.current = false;

    const now = performance.now();
    if (transitionRef.current !== null) {
      // Capture the latest visible positions of dots before replacing
      // old arrays with the editor's transactionally staged copies.
      updateDotTransition(transitionRef.current, now);
      transitionRef.current = null;
      const liveById = new Map(editor.groups.flatMap((group) =>
        group.dots.map((dot) => [dot.id, dot] as const)
      ));
      for (const group of updated.groups) {
        for (const dot of group.dots) {
          const live = liveById.get(dot.id);
          if (live) {
            dot.x = live.x;
            dot.y = live.y;
          }
        }
      }
    }

    previewRef.current = updated;
    const validIds = new Set(updated.scene.objects.map((object) => object.id));

    // Removing an animated object must prune its timeline and sequence
    // references just like the regular scene-layer Delete action.
    if (timelineRef.current.tracks.some(
      (track) => !validIds.has(track.objectId)
    )) {
      timelineRef.current = {
        ...timelineRef.current,
        tracks: timelineRef.current.tracks.filter(
          (track) => validIds.has(track.objectId)
        ),
      };
      publishTimeline();
      pruneSequenceForTracks();
    }
    refreshSequenceBaseline(updated);
    onSceneChange?.(updated.scene.objects);

    const previousIds = new Set(editor.scene.objects.map((object) => object.id));
    const addedObjects = updated.scene.objects.filter(
      (object) => !previousIds.has(object.id)
    );
    const previousSelection = selectedObjectRef.current;
    const nextSelection = addedObjects.length > 0
      ? addedObjects[addedObjects.length - 1].id
      : previousSelection !== null && validIds.has(previousSelection)
        ? previousSelection : null;
    publishSelection(nextSelection, updated);

    transitionRef.current = beginDotTransition(
      updated.groups.flatMap((group) => group.dots),
      650, now, "ease-in-out"
    );

    return commands.length;
  }, [
    onSceneChange, pauseForEditing, publishSelection, publishTimeline,
    pruneSequenceForTracks, refreshSequenceBaseline,
  ]);

  useEffect(() => {
    if (textCommandRequest === null) return;
    try {
      const count = commitTextScript(textCommandRequest.script);
      onTextCommandStatus?.(
        count === 0 ? "No commands to run."
          : "Applied " + count + " DOT command" + (count === 1 ? "." : "s.")
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      onTextCommandStatus?.("DOT commands failed: " + message);
    }
  }, [textCommandRequest, commitTextScript, onTextCommandStatus]);

  // Exclude animated live x/y; semantic objects, target coordinates and
  // allocation counters must remain exactly as they were when AI was asked.
  const sourceFingerprint = useCallback((
    editor: EditableScene, width: number, height: number
  ): string => JSON.stringify({
    width, height, scene: editor.scene,
    nextObjectSerial: editor.nextObjectSerial,
    nextDotId: editor.nextDotId,
    targets: editor.groups.map((group) => ({
      objectId: group.objectId,
      dots: group.dots.map((dot) => ({
        id: dot.id, targetX: dot.targetX, targetY: dot.targetY,
      })),
    })),
  }), []);

  // Later requests and explicit cancellation both invalidate late results.
  const stopAiGeneration = useCallback(() => {
    aiRequestSerialRef.current += 1;
    aiRequestAbortRef.current?.abort();
    aiRequestAbortRef.current = null;
    onAiPlanGeneratingChange?.(false);
  }, [onAiPlanGeneratingChange]);

  useEffect(() => {
    // Abort an outstanding network request when the canvas is unmounted.
    return () => {
      aiRequestSerialRef.current += 1;
      aiRequestAbortRef.current?.abort();
      aiRequestAbortRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (aiPlanCommand === null) return;
    const editor = previewRef.current;
    const canvas = canvasRef.current;

    if (!editor || !canvas) {
      stopAiGeneration();
      onAiPlanStatus?.("Scene canvas is not ready.");
      return;
    }

    if (aiPlanCommand.type === "generate") {
      stopAiGeneration();
      pendingAiPlanRef.current = null;
      onAiPlanPreview?.(null);
      const controller = new AbortController();
      aiRequestAbortRef.current = controller;
      const serial = ++aiRequestSerialRef.current;
      const snapshot = sourceFingerprint(editor, canvas.width, canvas.height);
      onAiPlanGeneratingChange?.(true);
      onAiPlanStatus?.("Generating AI proposal. No changes applied.");
      const prompt = aiPlanCommand.prompt;
      // Do not await this effect. It is an explicit user-initiated request.
      void (async () => {
        try {
          const response = await requestLocalDotAiPlan(
            prompt, editor.scene, { signal: controller.signal }
          );
          if (controller.signal.aborted || serial !== aiRequestSerialRef.current) return;
          const live = previewRef.current;
          const currentCanvas = canvasRef.current;
          if (
            !live || !currentCanvas ||
            sourceFingerprint(live, currentCanvas.width, currentCanvas.height) !== snapshot
          ) {
            throw new RangeError("Scene changed during generation; generate again");
          }
          // Reuse T20's transactional dry-run and original human approval.
          const pending = prepareAiProposal(
            live, response, currentCanvas.width, currentCanvas.height
          );
          pendingAiPlanRef.current = pending;
          onAiPlanPreview?.({
            summary: pending.summary,
            script: pending.script,
            changes: pending.changes,
          });
          onAiPlanStatus?.("AI proposal ready. No changes applied. Review and approve.");
        } catch (error) {
          if (controller.signal.aborted || serial !== aiRequestSerialRef.current) return;
          pendingAiPlanRef.current = null;
          onAiPlanPreview?.(null);
          const message = error instanceof Error ? error.message : "Unknown AI error";
          onAiPlanStatus?.("AI proposal failed: " + message);
        } finally {
          if (serial === aiRequestSerialRef.current) {
            aiRequestAbortRef.current = null;
            onAiPlanGeneratingChange?.(false);
          }
        }
      })();
      return;
    }

    stopAiGeneration();
    if (aiPlanCommand.type === "cancel") {
      pendingAiPlanRef.current = null;
      onAiPlanPreview?.(null);
      onAiPlanStatus?.("AI request canceled. No changes applied.");
      return;
    }

    try {
      if (aiPlanCommand.type === "preview") {
        // Never pause playback or alter the canvas while previewing.
        pendingAiPlanRef.current = null;
        onAiPlanPreview?.(null);
        const pending = prepareAiProposal(
          editor, aiPlanCommand.response, canvas.width, canvas.height
        );
        pendingAiPlanRef.current = pending;
        onAiPlanPreview?.({
          summary: pending.summary,
          script: pending.script,
          changes: pending.changes,
        });
        onAiPlanStatus?.("Proposal ready. No changes applied.");
      } else if (aiPlanCommand.type === "discard") {
        pendingAiPlanRef.current = null;
        onAiPlanPreview?.(null);
        onAiPlanStatus?.("AI proposal discarded. No changes applied.");
      } else {
        const pending = pendingAiPlanRef.current;
        if (pending === null) {
          throw new RangeError("Preview an AI plan before approval");
        }
        // Re-check the scene and script on the exact approval action.
        const script = confirmAiProposal(
          editor, pending, canvas.width, canvas.height
        );
        const count = commitTextScript(script);
        pendingAiPlanRef.current = null;
        onAiPlanPreview?.(null);
        onAiPlanStatus?.(
          "Approved and applied " + count + " DOT command" +
          (count === 1 ? "." : "s.")
        );
      }
    } catch (error) {
      pendingAiPlanRef.current = null;
      onAiPlanPreview?.(null);
      const message = error instanceof Error ? error.message : "Unknown error";
      onAiPlanStatus?.("AI plan failed: " + message);
    }
  }, [
    aiPlanCommand, commitTextScript, onAiPlanPreview, onAiPlanStatus,
    onAiPlanGeneratingChange, sourceFingerprint, stopAiGeneration,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const editor = previewRef.current;
    if (timelineCommand === null || !canvas || !editor) return;
    dotMotionRef.current = null;
    stopParticleInspection();
    stopObjectIsolation();
    stopDotConstruction();
    stopDotDistance();

    const stopDragAndTransition = () => {
      const active = dragRef.current;
      if (active !== null && canvas.hasPointerCapture(active.pointerId)) {
        canvas.releasePointerCapture(active.pointerId);
      }
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      transitionRef.current = null;
    };

    try {
      switch (timelineCommand.type) {
        case "record": {
          if (!editor.scene.objects.some(
            (object) => object.id === timelineCommand.objectId
          )) throw new RangeError("Select an existing scene object");
          pauseForEditing();
          if (transitionRef.current !== null) {
            updateDotTransition(transitionRef.current, performance.now());
            transitionRef.current = null;
          }
          timelineRef.current = setSceneKeyframe(
            timelineRef.current, previewRef.current!,
            timelineCommand.objectId, playbackRef.current.timeMs,
            timelineCommand.easing
          );
          onTimelineStatus?.("Keyframe recorded.");
          break;
        }
        case "delete": {
          pauseForEditing();
          timelineRef.current = removeSceneKeyframe(
            timelineRef.current, timelineCommand.objectId,
            playbackRef.current.timeMs
          );
          pruneSequenceForTracks();
          onTimelineStatus?.("Keyframe deleted.");
          break;
        }
        case "seek":
        case "reset": {
          pauseSequence();
          stopDragAndTransition();
          const desired = timelineCommand.type === "reset"
            ? 0 : timelineCommand.timeMs;
          const nextPlayback = seekTimelinePlayback(
            playbackRef.current, timelineRef.current, desired
          );
          const next = seekSceneTimeline(
            editor, timelineRef.current, nextPlayback.timeMs,
            canvas.width, canvas.height
          );
          playbackRef.current = nextPlayback;
          previewRef.current = next;
          onSceneChange?.(next.scene.objects);
          const selection = selectedObjectRef.current;
          if (selection !== null) {
            onPropertiesChange?.(getPreviewObjectProperties(next, selection));
          }
          if (timelineCommand.type === "reset") {
            onTimelineStatus?.("Timeline reset to start.");
          }
          break;
        }
        case "play": {
          pauseSequence();
          stopDragAndTransition();
          if (timelineRef.current.tracks.length === 0) return;
          playbackRef.current = playTimeline(
            playbackRef.current, timelineRef.current, performance.now()
          );
          const next = seekSceneTimeline(
            editor, timelineRef.current, playbackRef.current.timeMs,
            canvas.width, canvas.height
          );
          previewRef.current = next;
          onSceneChange?.(next.scene.objects);
          onTimelineStatus?.("Timeline playing.");
          break;
        }
        case "pause": {
          if (playbackRef.current.playing) {
            // Preserve the most recent visible pose without advancing again.
            playbackRef.current = pauseTimeline(playbackRef.current);
          }
          onTimelineStatus?.("Timeline paused.");
          break;
        }
      }
      publishTimeline();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      onTimelineStatus?.(`Timeline action failed: ${message}`);
    }
  }, [
    timelineCommand, pauseForEditing, publishTimeline,
    onSceneChange, onPropertiesChange, onTimelineStatus,
    pauseSequence, pruneSequenceForTracks, stopParticleInspection,
    stopObjectIsolation, stopDotConstruction, stopDotDistance,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const editor = previewRef.current;
    if (sequenceCommand === null || !canvas || !editor) return;
    dotMotionRef.current = null;
    stopParticleInspection();
    stopObjectIsolation();
    stopDotConstruction();
    stopDotDistance();

    const stopDragAndTransition = () => {
      const active = dragRef.current;
      if (active !== null && canvas.hasPointerCapture(active.pointerId)) {
        canvas.releasePointerCapture(active.pointerId);
      }
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      transitionRef.current = null;
    };
    const showSequenceAt = (time: number): EditableScene => {
      const next = seekSceneSequence(
        previewRef.current!,
        sequenceBaselineRef.current ?? editor.scene,
        sequenceRef.current, timelineRef.current,
        time, canvas.width, canvas.height
      );
      previewRef.current = next;
      onSceneChange?.(next.scene.objects);
      const selected = selectedObjectRef.current;
      if (selected !== null) {
        onPropertiesChange?.(getPreviewObjectProperties(next, selected));
      }
      return next;
    };

    try {
      switch (sequenceCommand.type) {
        case "add": {
          pauseForEditing();
          const serial = nextSequenceClipSerialRef.current;
          const clipId = `sequence-${serial}`;
          const added = addSequenceClip(
            sequenceRef.current, timelineRef.current, editor.scene, {
              ...sequenceCommand.draft,
              id: clipId,
            }
          );
          if (sequenceRef.current.clips.length === 0) {
            // Capture the scene before the first T18 preview changes it.
            sequenceBaselineRef.current = editor.scene;
          }
          sequenceRef.current = added;
          nextSequenceClipSerialRef.current = serial + 1;
          onSequenceSelectionChange?.(clipId);
          stopDragAndTransition();
          showSequenceAt(sequencePlaybackRef.current.timeMs);
          onSequenceStatus?.("Sequence clip added.");
          break;
        }
        case "update": {
          pauseForEditing();
          sequenceRef.current = updateSequenceClip(
            sequenceRef.current, timelineRef.current, editor.scene,
            sequenceCommand.clipId, sequenceCommand.changes
          );
          stopDragAndTransition();
          showSequenceAt(sequencePlaybackRef.current.timeMs);
          onSequenceStatus?.("Sequence clip updated.");
          break;
        }
        case "delete": {
          pauseForEditing();
          sequenceRef.current = removeSequenceClip(
            sequenceRef.current, sequenceCommand.clipId
          );
          onSequenceSelectionChange?.(null);
          if (sequenceRef.current.clips.length === 0) {
            sequenceBaselineRef.current = editor.scene;
          }
          stopDragAndTransition();
          showSequenceAt(sequencePlaybackRef.current.timeMs);
          onSequenceStatus?.("Sequence clip deleted.");
          break;
        }
        case "seek":
        case "reset": {
          pauseForEditing();
          stopDragAndTransition();
          const nextClock = seekTimelinePlayback(
            sequencePlaybackRef.current,
            createSceneTimeline(sequenceRef.current.durationMs),
            sequenceCommand.type === "reset" ? 0 : sequenceCommand.timeMs
          );
          showSequenceAt(nextClock.timeMs);
          sequencePlaybackRef.current = nextClock;
          if (sequenceCommand.type === "reset") {
            onSequenceStatus?.("Sequence reset to start.");
          }
          break;
        }
        case "play": {
          if (sequenceRef.current.clips.length === 0) return;
          pauseForEditing();
          stopDragAndTransition();
          const nextClock = playTimeline(
            sequencePlaybackRef.current,
            createSceneTimeline(sequenceRef.current.durationMs),
            performance.now()
          );
          showSequenceAt(nextClock.timeMs);
          sequencePlaybackRef.current = nextClock;
          onSequenceStatus?.("Sequence playing.");
          break;
        }
        case "pause": {
          sequencePlaybackRef.current = pauseTimeline(
            sequencePlaybackRef.current
          );
          onSequenceStatus?.("Sequence paused.");
          break;
        }
      }
      publishSequence();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      onSequenceStatus?.(`Sequence action failed: ${message}`);
    }
  }, [
    sequenceCommand, pauseForEditing, publishSequence,
    onSequenceStatus, onSequenceSelectionChange,
    onSceneChange, onPropertiesChange, stopParticleInspection,
    stopObjectIsolation, stopDotConstruction, stopDotDistance,
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const current = previewRef.current;
    if (persistenceCommand === null || !canvas || !current) return;

    const width = canvas.width;
    const height = canvas.height;

    /**
     * Replace scene, source keyframes, baseline and sequence as a single
     * validated snapshot. Old v1 files restore an empty choreography.
     */
    const replaceProject = (project: LoadedSequenceProject) => {
      const active = dragRef.current;
      if (active !== null && canvas.hasPointerCapture(active.pointerId)) {
        canvas.releasePointerCapture(active.pointerId);
      }
      dragRef.current = null;
      resizedDuringDragRef.current = false;
      transitionRef.current = null;
      previewRef.current = project.editor;
      timelineRef.current = project.timeline;
      sequenceRef.current = project.sequence;
      sequenceBaselineRef.current = project.baseline;
      // Never automatically play an imported project.
      playbackRef.current = createTimelinePlaybackState(project.timeline);
      sequencePlaybackRef.current = createTimelinePlaybackState(
        createSceneTimeline(project.sequence.durationMs)
      );
      // New clips must not collide with identifiers from an imported file.
      const highestImportedSerial = project.sequence.clips.reduce(
        (highest, clip) => {
          const match = /^sequence-(\d+)$/.exec(clip.id);
          if (!match) return highest;
          const serial = Number(match[1]);
          return Number.isSafeInteger(serial) && serial < Number.MAX_SAFE_INTEGER
            ? Math.max(highest, serial) : highest;
        }, 0
      );
      nextSequenceClipSerialRef.current = highestImportedSerial + 1;
      publishTimeline();
      publishSequence();
      onSequenceSelectionChange?.(null);
      onSequenceStatus?.(
        project.sourceVersion === "t18"
          ? "Saved choreography and baseline restored."
          : "Older project loaded with an empty sequence."
      );
      onTimelineStatus?.(
        project.sourceVersion === "t16"
          ? "Legacy T16 scene opened with an empty timeline."
          : "Scene and animation timeline restored."
      );
      onSceneChange?.(project.editor.scene.objects);
      publishSelection(null, project.editor);
    };

    try {
      switch (persistenceCommand.type) {
        case "save": {
          const json = serializeSequenceProject(
            current, timelineRef.current,
            sequenceBaselineRef.current ?? current.scene,
            sequenceRef.current, width, height
          );
          saveSequenceProjectToLocalStorage(
            window.localStorage, json, width, height
          );
          onSavedSceneChange?.(true);
          onPersistenceStatus?.(
            "Scene, keyframes and choreography saved in this browser."
          );
          break;
        }
        case "open": {
          const restored = loadSequenceProjectFromLocalStorage(
            window.localStorage, width, height
          );
          if (restored === null) {
            onSavedSceneChange?.(false);
            onPersistenceStatus?.("No saved scene found in this browser.");
            return;
          }
          replaceProject(restored);
          onSavedSceneChange?.(true);
          onPersistenceStatus?.(
            restored.sourceVersion === "t18"
              ? "Saved choreography project opened."
              : "Legacy project opened with an empty sequence."
          );
          break;
        }
        case "export": {
          const json = serializeSequenceProject(
            current, timelineRef.current,
            sequenceBaselineRef.current ?? current.scene,
            sequenceRef.current, width, height
          );
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          try {
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = "dot-project.json";
            anchor.click();
          } finally {
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }
          onPersistenceStatus?.(
            "DOT v2 JSON exported with scene, keyframes and choreography."
          );
          break;
        }
        case "import": {
          // Validate every section before changing live dots or playback.
          const restored = deserializeSequenceProject(
            persistenceCommand.json, width, height
          );
          replaceProject(restored);
          onPersistenceStatus?.(
            restored.sourceVersion === "t18"
              ? "Choreography imported. Save Scene to keep it in this browser."
              : "Legacy project imported. Save Scene to keep it in this browser."
          );
          break;
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      onPersistenceStatus?.(`Scene action failed: ${message}`);
    }
  }, [
    persistenceCommand,
    onSceneChange,
    onPersistenceStatus,
    onSavedSceneChange,
    publishSelection,
    publishTimeline,
    onTimelineStatus,
    publishSequence,
    onSequenceSelectionChange,
    onSequenceStatus,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={initialExploreLesson?.id === "circuit-components"
        ? "Interactive circuit components canvas"
        : "Interactive Sun and Earth canvas"}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
      className="absolute inset-0 z-0 block h-full w-full touch-none"
    />
  );
}
