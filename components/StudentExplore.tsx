"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from "react";
import Link from "next/link";
import StudentNavigation from "@/components/StudentNavigation";
import StudentSceneFollowUp from "@/components/StudentSceneFollowUp";
import StudentVisualFollowUpProposal from "@/components/StudentVisualFollowUpProposal";
import StudentVisualMoveApproval from "@/components/StudentVisualMoveApproval";
import StudentApprovedMoveUndo from "@/components/StudentApprovedMoveUndo";
import type { StudentApprovedMoveUndoReceipt } from "@/lib/studentApprovedMoveUndo";
import type { StudentVisualFollowUpProposal as VisualProposal } from "@/lib/studentVisualFollowUpProposal";
import type { StudentApprovedVisualMove } from "@/lib/studentVisualMoveApproval";
import { createStudentSceneFollowUpContext } from "@/lib/studentSceneFollowUp";
import SolarSystemCanvas, {
  type SceneEditorCommand,
  type ApprovedVisualMoveCommand,
  type UndoApprovedMoveCommand,
} from "@/components/SolarSystemCanvas";
import { createStudentExploreLessonState } from "@/lib/studentExploreLearning";
import {
  createExploreRelationshipView,
  type ExploreRelationshipView,
} from "@/lib/exploreLessonRelationships";
import {
  createExploreLessonTeachingState,
  type ExploreLessonV1,
} from "@/lib/exploreLessonContract";
import { getExploreLessonFixture } from "@/lib/exploreLessonFixtures";
import { createExploreViewpointPreview } from "@/lib/exploreViewpointContract";
import { getCircuitExploreViewpoints } from "@/lib/exploreViewpointFixtures";
import { createExploreTeachingStepPreview } from "@/lib/exploreTeachingSequence";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";
import { createExploreDotEmphasisCue, type ExploreDotEmphasisCueV1 } from "@/lib/exploreDotEmphasis";
import { createExploreDotMotionCue, type ExploreDotMotionCueV1 } from "@/lib/exploreDotMotion";
import { createExploreParticleDrillDownCue, type ExploreParticleDrillDownCueV1, type ExploreParticleSnapshotV1 } from "@/lib/exploreParticleDrillDown";
import { createExploreObjectIsolationCue, type ExploreObjectIsolationCueV1 } from "@/lib/exploreObjectIsolation";
import { createExploreDotConstructionCue, type ExploreDotConstructionCueV1 } from "@/lib/exploreDotConstructionReveal";
import {
  createExploreDotDistanceCue,
  type ExploreDotDistanceCueV1,
  type ExploreDotDistanceV1,
} from "@/lib/exploreDotDistance";
import { getExploreTeachingSequenceFixture } from "@/lib/exploreTeachingSequenceFixtures";
import {
  createExploreCameraTransition,
  sampleExploreCameraTransition,
} from "@/lib/exploreCameraTransition";
import {
  resolveExploreTopicQuery,
  type ExploreTopicResolution, type ExploreTopicId,
} from "@/lib/exploreTopicRouting";
import type { PreviewObjectProperties } from "@/lib/objectProperties";
import type { VisualObject } from "@/lib/visualObjects";
import {
  STUDENT_VIEWPORT_MIN_ZOOM,
  STUDENT_VIEWPORT_MAX_ZOOM,
  createStudentCanvasViewport,
  zoomStudentCanvasViewport,
  panStudentCanvasViewport,
  frameStudentCanvasObject,
  resetStudentCanvasViewport,
} from "@/lib/studentCanvasViewport";

type InspectorView = "understand" | "properties";

/**
 * T25-A2 — scene-first learner UI. The T12/T15 canvas owns the scene,
 * selection, live properties and particle transitions. No copies of DOT
 * physics/geometry or new DOM-driven scene representation are created.
 */
interface ExploreSessionProps {
  readonly activeLesson: ExploreLessonV1;
  readonly topicWarning: string | null;
  readonly embedded?: boolean;
}

function StudentExploreSession({ activeLesson, topicWarning, embedded = false }: ExploreSessionProps): JSX.Element {
  const [earthMoved, setEarthMoved] = useState(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [selectedProperties, setSelectedProperties] =
    useState<PreviewObjectProperties | null>(null);
  const [objects, setObjects] = useState<readonly VisualObject[]>([]);
  const [view, setView] = useState<InspectorView>("understand");
  const [sceneCommand, setSceneCommand] = useState<SceneEditorCommand | null>(null);
  const [viewport, setViewport] = useState(createStudentCanvasViewport);
  const latestViewportRef = useRef(viewport);
  const cameraFrameRef = useRef<number | null>(null);
  const cameraGenerationRef = useRef(0);
  const [viewpointFeedback, setViewpointFeedback] = useState("");
  // The teaching guide only tracks lesson progress, never selection or geometry.
  const [teachingStepIndex, setTeachingStepIndex] = useState(0);
  const teachingStepIndexRef = useRef(0);
  const [teachingFeedback, setTeachingFeedback] = useState("");
  const [dotEmphasisCommand, setDotEmphasisCommand] = useState<{
    readonly revision: number;
    readonly cue: ExploreDotEmphasisCueV1;
  } | null>(null);
  const dotEmphasisRevisionRef = useRef(0);
  const [dotMotionCommand, setDotMotionCommand] = useState<{
    readonly revision: number;
    readonly cue: ExploreDotMotionCueV1;
  } | null>(null);
  const dotMotionRevisionRef = useRef(0);
  const [dotInspectionCommand, setDotInspectionCommand] = useState<{
    readonly revision: number;
    readonly cue: ExploreParticleDrillDownCueV1;
  } | null>(null);
  const dotInspectionRevisionRef = useRef(0);
  const [dotIsolationCommand, setDotIsolationCommand] = useState<{
    readonly revision: number;
    readonly cue: ExploreObjectIsolationCueV1;
  } | null>(null);
  const dotIsolationRevisionRef = useRef(0);
  const [dotConstructionCommand, setDotConstructionCommand] = useState<{
    readonly revision: number;
    readonly cue: ExploreDotConstructionCueV1;
  } | null>(null);
  const dotConstructionRevisionRef = useRef(0);
  const [dotDistanceCommand, setDotDistanceCommand] = useState<{
    readonly revision: number;
    readonly cue: ExploreDotDistanceCueV1;
  } | null>(null);
  const dotDistanceRevisionRef = useRef(0);
  const [dotDistanceResult, setDotDistanceResult] = useState<
    ExploreDotDistanceV1 | { readonly firstDotId: number; readonly status: "first" | "same" } | null
  >(null);
  const cancelGuidedDotDistance = useCallback(() => {
    setDotDistanceCommand(null);
    setDotDistanceResult(null);
  }, []);
  const cancelGuidedDotConstruction = useCallback(() => {
    setDotConstructionCommand(null);
  }, []);
  const cancelGuidedObjectIsolation = useCallback(() => {
    setDotIsolationCommand(null);
  }, []);
  const [particleSnapshot, setParticleSnapshot] =
    useState<ExploreParticleSnapshotV1 | null>(null);
  // Stable cancellation lets actual edits/resize stop the inspection safely.
  const cancelGuidedParticleDrillDown = useCallback(() => {
    setDotInspectionCommand(null);
    setParticleSnapshot(null);
  }, []);
  // Decorative cues never survive an authored guide navigation.
  const cancelGuidedDotEmphasis = () => setDotEmphasisCommand(null);
  const cancelGuidedDotMotion = () => setDotMotionCommand(null);
  const [navigationMode, setNavigationMode] = useState<"select" | "pan">("select");
  const [visualProposal, setVisualProposal] = useState<VisualProposal | null>(null);
  const [previewReset, setPreviewReset] = useState(0);
  const [approvedVisualMoveCommand, setApprovedVisualMoveCommand] =
    useState<ApprovedVisualMoveCommand | null>(null);
  const [visualMovePending, setVisualMovePending] = useState(false);
  const [visualMoveFeedback, setVisualMoveFeedback] = useState("");
  const approvalSerialRef = useRef(0);
  const approvalPendingRef = useRef(false);
  const [undoReceipt, setUndoReceipt] =
    useState<StudentApprovedMoveUndoReceipt | null>(null);
  const [undoApprovedMoveCommand, setUndoApprovedMoveCommand] =
    useState<UndoApprovedMoveCommand | null>(null);
  const [undoPending, setUndoPending] = useState(false);
  const [undoFeedback, setUndoFeedback] = useState("");
  const undoRequestSerialRef = useRef(0);
  const undoPendingRef = useRef(false);

  const undoLastApprovedMove = (receipt: StudentApprovedMoveUndoReceipt) => {
    if (undoPendingRef.current || approvalPendingRef.current) return;
    undoPendingRef.current = true;
    undoRequestSerialRef.current += 1;
    setUndoPending(true);
    setUndoFeedback("Undo pending in the DOT canvas…");
    setUndoApprovedMoveCommand({
      revision: undoRequestSerialRef.current, receipt,
    });
  };

  const finishUndoMove = (status: string) => {
    undoPendingRef.current = false;
    setUndoPending(false);
    setUndoApprovedMoveCommand(null);
    setUndoReceipt(null);
    setUndoFeedback(status);
  };

  const applyApprovedVisualMove = (approval: StudentApprovedVisualMove) => {
    if (approvalPendingRef.current) return;
    approvalPendingRef.current = true;
    approvalSerialRef.current += 1;
    setVisualMovePending(true);
    setVisualMoveFeedback("Applying in the DOT canvas…");
    setApprovedVisualMoveCommand({
      revision: approvalSerialRef.current, approval,
    });
  };

  const finishApprovedVisualMove = (status: string) => {
    approvalPendingRef.current = false;
    setVisualMovePending(false);
    setApprovedVisualMoveCommand(null);
    setVisualMoveFeedback(status);
    // A processed approval, successful or rejected, must not be reused.
    setVisualProposal(null);
    setPreviewReset((value) => value + 1);
  };

  const discardVisualProposal = () => {
    if (approvalPendingRef.current) return;
    setVisualProposal(null);
    setVisualMoveFeedback("Proposal discarded. No scene changes applied.");
    setPreviewReset((value) => value + 1);
  };

  // Camera-only RAF scheduling is independent from the DOT particle loop.
  // Invalidate even callbacks queued just before cancellation.
  const cancelCameraTransition = useCallback((): boolean => {
    cameraGenerationRef.current += 1;
    const wasAnimating = cameraFrameRef.current !== null;
    if (cameraFrameRef.current !== null) {
      window.cancelAnimationFrame(cameraFrameRef.current);
      cameraFrameRef.current = null;
    }
    return wasAnimating;
  }, []);

  // The keyed Explore session removes old scene ownership on topic switches.
  // Cancel callbacks on resize or unmount, without touching scene/Undo state.
  useEffect(() => {
    const onResize = () => {
      if (cancelCameraTransition()) {
        setViewpointFeedback("Camera-only movement interrupted by resize.");
      }
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      cancelCameraTransition();
    };
  }, [cancelCameraTransition]);

  const zoomBy = (factor: number) => {
    if (cancelCameraTransition()) {
      setViewpointFeedback("Camera-only movement interrupted by manual zoom.");
    }
    const next = zoomStudentCanvasViewport(
      latestViewportRef.current, factor, window.innerWidth, window.innerHeight
    );
    latestViewportRef.current = next;
    setViewport(next);
  };

  // The canvas publishes selection and properties in the same event. Ignore
  // transitional old snapshots rather than presenting one object's numeric
  // properties under another object's name.
  // The old mounted session may publish a final callback while a topic is
  // resolving. Never project its objects, selection or stale receipt into a
  // different authored lesson.
  const liveSceneReady =
    objects.length === activeLesson.scene.objects.length &&
    objects.every((object, index) =>
      object.id === activeLesson.scene.objects[index].id &&
      object.shape === activeLesson.scene.objects[index].shape &&
      object.label === activeLesson.scene.objects[index].label
    );
  const currentObjects = liveSceneReady ? objects : [];
  const currentSelectedId = liveSceneReady ? selectedObjectId : null;
  const selectedObject = currentObjects.find(
    (object) => object.id === currentSelectedId
  );
  const candidate = selectedProperties?.id === currentSelectedId
    ? selectedProperties : null;
  const liveProperties = selectedObject && candidate &&
    candidate.label === (selectedObject.label ?? selectedObject.id) &&
    candidate.x === selectedObject.position.x &&
    candidate.y === selectedObject.position.y &&
    candidate.scale === selectedObject.scale &&
    Math.abs(candidate.rotationDegrees -
      selectedObject.rotation * (180 / Math.PI)) <= 1e-10
      ? candidate : null;
  const lesson = liveSceneReady
    ? createExploreLessonTeachingState(
        activeLesson, currentObjects, currentSelectedId, liveProperties
      )
    : createStudentExploreLessonState([], null, null);
  const followUpContext = createStudentSceneFollowUpContext(
    currentObjects, currentSelectedId, liveProperties
  );
  // Relationship text is authored metadata, never inferred connections.
  // Do not project until the live canvas has published this lesson's objects.
  const relationshipView: ExploreRelationshipView = liveSceneReady
    ? createExploreRelationshipView(
        activeLesson, currentObjects, currentSelectedId
      )
    : { selectedObjectId: null, selectedObjectLabel: null, items: [] };

  // Only the authored circuit lesson has E2-A viewpoints. Keep the scene,
  // current selection, proposal and Undo receipt independent of camera moves.
  const circuitViewpoints = activeLesson.id === "circuit-components"
    ? getCircuitExploreViewpoints()
    : null;

  const teachingSequence = activeLesson.id === "circuit-components"
    ? getExploreTeachingSequenceFixture(activeLesson.id)
    : null;
  const teachingStep = teachingSequence?.steps[teachingStepIndex] ?? null;
  // Authored metadata is shown separately from whichever object is selected.
  const teachingEntry = teachingStep?.objectId
    ? activeLesson.teaching.find((item) => item.objectId === teachingStep.objectId)
    : null;

  const navigateToViewpoint = (viewpointId: string) => {
    if (!liveSceneReady || !circuitViewpoints) return;
    try {
      // Validate the authored target against actual live objects at click time.
      const result = createExploreViewpointPreview(
        circuitViewpoints, activeLesson, currentObjects, viewpointId,
        window.innerWidth, window.innerHeight
      );
      // A second viewpoint click retargets from the currently displayed frame.
      cancelCameraTransition();
      const prefersReducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const start = latestViewportRef.current;
      const sameCamera =
        start.zoom === result.camera.zoom &&
        start.offsetX === result.camera.offsetX &&
        start.offsetY === result.camera.offsetY;

      if (prefersReducedMotion || sameCamera) {
        latestViewportRef.current = result.camera;
        setViewport(result.camera);
        setViewpointFeedback(
          `Camera-only view: ${result.title}. ${result.description} No circuit physics simulation.`
        );
        return true;
      }

      const generation = cameraGenerationRef.current;
      // The browser supplies the first frame timestamp. This avoids an
      // impure clock read in the React component and guarantees that the
      // transition and all samples use the same RAF clock.
      let transition: ReturnType<typeof createExploreCameraTransition> | null = null;
      const animate = (nowMs: number) => {
        if (generation !== cameraGenerationRef.current) return;
        if (transition === null) {
          transition = createExploreCameraTransition(start, result.camera, nowMs);
        }
        const frame = sampleExploreCameraTransition(transition, nowMs);
        latestViewportRef.current = frame.camera;
        setViewport(frame.camera);
        if (frame.complete) {
          cameraFrameRef.current = null;
          setViewpointFeedback(
            `Camera-only view: ${result.title}. ${result.description} No circuit physics simulation.`
          );
          return;
        }
        cameraFrameRef.current = window.requestAnimationFrame(animate);
      };
      cameraFrameRef.current = window.requestAnimationFrame(animate);
      setViewpointFeedback(
        `Camera-only guided movement toward ${result.title}. No circuit physics simulation.`
      );
      return true;
    } catch {
      // Invalid live data must never alter the camera or scene/Undo state.
      setViewpointFeedback("View unavailable for the current DOT scene. Try again after it loads.");
      return false;
    }
  };

  // E2-C2: explicit user navigation only. Validate live preview before updating
  // the progress indicator; E2-C1 alone owns camera timing and cancellation.
  const enterTeachingStep = (targetIndex: number) => {
    if (!teachingSequence || !circuitViewpoints || !liveSceneReady) {
      setTeachingFeedback("Guided lesson unavailable until the DOT scene finishes loading.");
      return;
    }
    try {
      const preview = createExploreTeachingStepPreview(
        teachingSequence, activeLesson, circuitViewpoints, currentObjects,
        targetIndex, window.innerWidth, window.innerHeight
      );
      if (!navigateToViewpoint(preview.viewpointId)) {
        setTeachingFeedback("Could not focus this teaching step. Try again.");
        return;
      }
      cancelGuidedDotEmphasis();
      cancelGuidedDotMotion();
      cancelGuidedParticleDrillDown();
      cancelGuidedObjectIsolation();
      cancelGuidedDotConstruction();
      cancelGuidedDotDistance();
      teachingStepIndexRef.current = targetIndex;
      setTeachingStepIndex(targetIndex);
      setTeachingFeedback(
        `Step ${preview.stepIndex + 1} of ${preview.stepCount}: ${preview.title}.`
      );
    } catch {
      // A stale/invalid step must not change the current step or scene.
      setTeachingFeedback("Teaching step unavailable for this DOT scene.");
    }
  };

  const selectObject = (objectId: string) => {
    if (!lesson.objects.some((object) => object.id === objectId)) return;
    setSceneCommand((previous) => ({
      type: "select",
      objectId,
      revision: (previous?.revision ?? 0) + 1,
    }));
  };

  // E3-A: only an explicit click may request selection of the currently
  // authored guide object. The canvas remains the source of selection truth.
  const inspectTeachingObject = (stepIndex: number) => {
    if (!teachingSequence || !circuitViewpoints || !liveSceneReady) {
      setTeachingFeedback("Inspection unavailable until the DOT scene finishes loading.");
      return;
    }
    try {
      const intent = createExploreGuidedInspectionIntent(
        teachingSequence, activeLesson, circuitViewpoints, currentObjects,
        stepIndex, window.innerWidth, window.innerHeight
      );
      if (!intent) {
        setTeachingFeedback("The overview has no single component to inspect.");
        return;
      }
      selectObject(intent.objectId);
      // Request only; selected ID/properties are acknowledged by live canvas.
      setTeachingFeedback(
        `Inspecting ${intent.objectLabel} requested. Read its verified selection and properties in the Object inspector.`
      );
    } catch {
      // Never issue a selection command on stale or untrusted scene metadata.
      setTeachingFeedback("Component inspection unavailable for this DOT scene.");
    }
  };

  // E3-B: one explicit click issues only a decorative, read-only dot cue.
  // Canvas applies it through its already-running renderer and animation loop.
  const playGuidedDotEmphasis = (stepIndex: number) => {
    if (!teachingSequence || !circuitViewpoints || !liveSceneReady) {
      setTeachingFeedback("Highlight unavailable until the live DOT scene is ready.");
      return;
    }
    try {
      const cue = createExploreDotEmphasisCue(
        teachingSequence, activeLesson, circuitViewpoints, currentObjects,
        stepIndex, window.innerWidth, window.innerHeight
      );
      if (cue === null) {
        setTeachingFeedback("This overview has no single component to highlight.");
        return;
      }
      const reducedMotion = typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      cancelGuidedObjectIsolation();
      cancelGuidedDotConstruction();
      cancelGuidedDotDistance();
      if (reducedMotion) {
        setDotEmphasisCommand(null);
        setTeachingFeedback(
          "Visual DOT highlight skipped for reduced motion. No electrical current or physical simulation."
        );
        return;
      }
      setDotMotionCommand(null);
      cancelGuidedParticleDrillDown();
      dotEmphasisRevisionRef.current += 1;
      setDotEmphasisCommand({ revision: dotEmphasisRevisionRef.current, cue });
      setTeachingFeedback(
        "Highlight requested for this component's DOT dots. Visual teaching emphasis only; no circuit current or physics simulated."
      );
    } catch {
      setTeachingFeedback("Highlight unavailable for the current DOT scene.");
    }
  };

  // E3-C: explicitly demonstrate view-only particle motion, never a DOT edit.
  const playGuidedDotMotion = (stepIndex: number) => {
    if (!teachingSequence || !circuitViewpoints || !liveSceneReady) {
      setTeachingFeedback("DOT motion unavailable until the live scene is ready.");
      return;
    }
    try {
      const cue = createExploreDotMotionCue(
        teachingSequence, activeLesson, circuitViewpoints, currentObjects,
        stepIndex, window.innerWidth, window.innerHeight
      );
      if (cue === null) {
        setTeachingFeedback("Overview has no single component for DOT motion.");
        return;
      }
      const reducedMotion = typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setDotEmphasisCommand(null);
      cancelGuidedObjectIsolation();
      cancelGuidedDotConstruction();
      cancelGuidedDotDistance();
      if (reducedMotion) {
        setDotMotionCommand(null);
        setTeachingFeedback(
          "DOT motion skipped for reduced motion. This is visual teaching only, not simulated electricity or physics."
        );
        return;
      }
      cancelGuidedParticleDrillDown();
      dotMotionRevisionRef.current += 1;
      setDotMotionCommand({ revision: dotMotionRevisionRef.current, cue });
      setTeachingFeedback(
        "View-only DOT motion requested: particles expand and contract without changing actual geometry or simulating circuit physics."
      );
    } catch {
      setTeachingFeedback("DOT motion unavailable for this live scene.");
    }
  };

  // E3-D: read-only particle picking is entirely separate from drag/selection.
  const toggleGuidedParticleDrillDown = (stepIndex: number) => {
    if (!teachingSequence || !circuitViewpoints || !liveSceneReady) {
      setTeachingFeedback("DOT particle inspection requires a ready live scene.");
      return;
    }
    if (dotInspectionCommand !== null) {
      setDotInspectionCommand(null);
      setParticleSnapshot(null);
      setTeachingFeedback("Individual DOT particle inspection closed.");
      return;
    }
    try {
      const cue = createExploreParticleDrillDownCue(
        teachingSequence, activeLesson, circuitViewpoints, currentObjects,
        stepIndex, window.innerWidth, window.innerHeight
      );
      if (cue === null) {
        setTeachingFeedback("The circuit overview has no one component's dots to inspect.");
        return;
      }
      setDotEmphasisCommand(null);
      setDotMotionCommand(null);
      cancelGuidedObjectIsolation();
      cancelGuidedDotConstruction();
      cancelGuidedDotDistance();
      setParticleSnapshot(null);
      setNavigationMode("select");
      dotInspectionRevisionRef.current += 1;
      setDotInspectionCommand({ revision: dotInspectionRevisionRef.current, cue });
      setTeachingFeedback(
        "Click a real dot in this component to inspect DOT illustration data, not electrons or circuit physics."
      );
    } catch {
      setTeachingFeedback("Particle inspection unavailable for the live DOT scene.");
    }
  };

  // E3-E: an explicit student action temporarily fades *rendered* other
  // components without selecting, moving or editing canonical DOT geometry.
  const toggleGuidedObjectIsolation = (stepIndex: number) => {
    if (!teachingSequence || !circuitViewpoints || !liveSceneReady) {
      setTeachingFeedback("Solo View requires a ready live DOT scene.");
      return;
    }
    if (dotIsolationCommand !== null) {
      setDotIsolationCommand(null);
      setTeachingFeedback("Solo View closed. Every illustration is visible normally.");
      return;
    }
    try {
      const cue = createExploreObjectIsolationCue(
        teachingSequence, activeLesson, circuitViewpoints, currentObjects,
        stepIndex, window.innerWidth, window.innerHeight
      );
      if (cue === null) {
        setTeachingFeedback("The circuit overview has no component for Solo View.");
        return;
      }
      setDotEmphasisCommand(null);
      setDotMotionCommand(null);
      cancelGuidedParticleDrillDown();
      cancelGuidedDotConstruction();
      cancelGuidedDotDistance();
      setNavigationMode("select");
      dotIsolationRevisionRef.current += 1;
      setDotIsolationCommand({ revision: dotIsolationRevisionRef.current, cue });
      setTeachingFeedback(
        "Solo View: other illustrated components are faded, not deleted, not electrically disconnected. DOT positions are unchanged."
      );
    } catch {
      setTeachingFeedback("Solo View unavailable for the current DOT scene.");
    }
  };

  // E3-F: replay a deterministic view-only spatial sweep over the existing
  // particles of one authored component. Never change scene/edit state.
  const playGuidedDotConstruction = (stepIndex: number) => {
    if (!teachingSequence || !circuitViewpoints || !liveSceneReady) {
      setTeachingFeedback("DOT construction reveal requires a ready scene.");
      return;
    }
    try {
      const cue = createExploreDotConstructionCue(
        teachingSequence, activeLesson, circuitViewpoints, currentObjects,
        stepIndex, window.innerWidth, window.innerHeight
      );
      if (cue === null) {
        setTeachingFeedback("The overview has no component DOT structure to reveal.");
        return;
      }
      const reducedMotion = typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setDotEmphasisCommand(null);
      setDotMotionCommand(null);
      cancelGuidedParticleDrillDown();
      cancelGuidedObjectIsolation();
      cancelGuidedDotDistance();
      if (reducedMotion) {
        setDotConstructionCommand(null);
        setTeachingFeedback(
          "DOT construction reveal skipped for reduced motion. This DOT illustration is not physical construction or circuit physics."
        );
        return;
      }
      // Enter the established non-pan inspection navigation mode so a prior
      // Pan preference does not silently reject the requested reveal.
      setNavigationMode("select");
      dotConstructionRevisionRef.current += 1;
      setDotConstructionCommand({
        revision: dotConstructionRevisionRef.current, cue,
      });
      setTeachingFeedback(
        "Reveal requested: existing DOT illustration particles appear left to right. This is not a real construction sequence or electrical simulation."
      );
    } catch {
      setTeachingFeedback("DOT structure reveal unavailable for the live scene.");
    }
  };

  // E3-G: a reversible two-click measure mode, entirely read-only.
  const toggleGuidedDotDistance = (stepIndex: number) => {
    if (!teachingSequence || !circuitViewpoints || !liveSceneReady) {
      setTeachingFeedback("DOT distance measurement requires a ready live scene.");
      return;
    }
    if (dotDistanceCommand !== null) {
      setDotDistanceCommand(null);
      setDotDistanceResult(null);
      setTeachingFeedback("DOT distance measurement closed.");
      return;
    }
    try {
      const cue = createExploreDotDistanceCue(
        teachingSequence, activeLesson, circuitViewpoints, currentObjects,
        stepIndex, window.innerWidth, window.innerHeight
      );
      if (cue === null) {
        setTeachingFeedback("The overview has no component dots to measure.");
        return;
      }
      setDotEmphasisCommand(null);
      setDotMotionCommand(null);
      cancelGuidedParticleDrillDown();
      cancelGuidedObjectIsolation();
      cancelGuidedDotConstruction();
      setDotDistanceResult(null);
      setNavigationMode("select");
      dotDistanceRevisionRef.current += 1;
      setDotDistanceCommand({ revision: dotDistanceRevisionRef.current, cue });
      setTeachingFeedback(
        "Choose two different existing dots in this DOT illustration. Distance is measured in DOT canvas pixels, not physical dimensions."
      );
    } catch {
      setTeachingFeedback("Measurement unavailable for the current live DOT scene.");
    }
  };

  const frameSelected = () => {
    if (!lesson.properties) return;
    if (cancelCameraTransition()) {
      setViewpointFeedback("Camera-only movement interrupted by Frame selected.");
    }
    const { x, y } = lesson.properties;
    const next = frameStudentCanvasObject(
      latestViewportRef.current, { x, y }, window.innerWidth, window.innerHeight
    );
    latestViewportRef.current = next;
    setViewport(next);
  };

  const tabClass = (active: boolean) =>
    "flex-1 rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
    (active ? "bg-blue-500/25 text-blue-100" : "text-slate-400 hover:bg-white/[0.08] hover:text-white");

  return (
    <main aria-label="DOT Explore learning workspace"
      className="relative h-[100dvh] min-h-[570px] w-full overflow-hidden bg-[#070f1d] text-white">
      <div className="absolute inset-0 z-0">
        <SolarSystemCanvas key={activeLesson.id}
          initialExploreLesson={activeLesson}
          dotEmphasisCommand={dotEmphasisCommand}
          dotMotionCommand={dotMotionCommand}
          dotInspectionCommand={dotInspectionCommand}
          dotIsolationCommand={dotIsolationCommand}
          dotConstructionCommand={dotConstructionCommand}
          dotDistanceCommand={dotDistanceCommand}
          onDotDistanceChange={setDotDistanceResult}
          onDotDistanceCancel={cancelGuidedDotDistance}
          onDotConstructionCancel={cancelGuidedDotConstruction}
          onDotIsolationCancel={cancelGuidedObjectIsolation}
          onParticleInspectionChange={setParticleSnapshot}
          onParticleInspectionCancel={cancelGuidedParticleDrillDown}
          earthPosition={earthMoved ? { x: 0.56, y: 0.35 } : { x: 0.72, y: 0.53 }}
          onSelectionChange={setSelectedObjectId}
          onSceneChange={setObjects}
          onPropertiesChange={setSelectedProperties}
          sceneCommand={sceneCommand}
          approvedVisualMoveCommand={approvedVisualMoveCommand}
          onApprovedVisualMoveStatus={finishApprovedVisualMove}
          undoApprovedMoveCommand={undoApprovedMoveCommand}
          onApprovedMoveUndoReceipt={setUndoReceipt}
          onApprovedMoveUndoStatus={finishUndoMove}
          viewport={viewport}
          navigationMode={navigationMode}
          onPanRequest={(dx, dy) => {
            if (cancelCameraTransition()) {
              setViewpointFeedback("Camera-only movement interrupted by manual pan.");
            }
            const next = panStudentCanvasViewport(latestViewportRef.current, dx, dy);
            latestViewportRef.current = next;
            setViewport(next);
          }}
        />
      </div>
      {!embedded && <StudentNavigation active="explore" />}

      <div className="pointer-events-none absolute inset-x-0 top-24 z-10 flex justify-center px-4">
        <div className="max-w-xl rounded-full border border-blue-300/15 bg-[#0a1729]/85 px-5 py-2.5 text-center text-sm text-slate-200 backdrop-blur-xl">
          <span className="font-medium text-cyan-200">Live DOT scene</span>
          <span className="mx-2 text-slate-500">•</span>
          {activeLesson.id === "sun-earth-motion"
            ? "Select or drag Sun and Earth to explore"
            : "Explore the battery, switch and bulb in a conceptual DOT diagram"}
        </div>
      </div>

      <div role="group" aria-label="Explore camera controls"
        className="pointer-events-auto absolute right-4 top-40 z-20 flex w-[min(92vw,280px)] flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#0b192b]/95 p-3 shadow-lg shadow-black/30 backdrop-blur-xl sm:right-6 sm:top-28">
        <div role="group" aria-label="Explore navigation mode"
          className="flex w-full items-center gap-2">
          <button type="button" aria-label="Select mode"
            aria-pressed={navigationMode === "select"}
            onClick={() => setNavigationMode("select")}
            className={"flex-1 rounded-lg border px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 " +
              (navigationMode === "select" ? "border-cyan-400/50 bg-blue-500/25 text-white" : "border-white/10 text-slate-300 hover:bg-white/10")}>
            Select
          </button>
          <button type="button" aria-label="Pan mode"
            aria-pressed={navigationMode === "pan"}
            onClick={() => { cancelGuidedParticleDrillDown(); cancelGuidedObjectIsolation(); cancelGuidedDotConstruction(); cancelGuidedDotDistance(); setNavigationMode("pan"); }}
            className={"flex-1 rounded-lg border px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-cyan-300 " +
              (navigationMode === "pan" ? "border-cyan-400/50 bg-blue-500/25 text-white" : "border-white/10 text-slate-300 hover:bg-white/10")}>
            Pan
          </button>
        </div>
        <button type="button" aria-label="Zoom out"
          disabled={viewport.zoom <= STUDENT_VIEWPORT_MIN_ZOOM}
          onClick={() => zoomBy(1 / 1.25)}
          className="rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-300">−</button>
        <output aria-label="Current zoom" className="min-w-12 text-center text-sm font-semibold tabular-nums text-slate-200">
          {Math.round(viewport.zoom * 100)}%
        </output>
        <button type="button" aria-label="Zoom in"
          disabled={viewport.zoom >= STUDENT_VIEWPORT_MAX_ZOOM}
          onClick={() => zoomBy(1.25)}
          className="rounded-lg border border-white/10 px-3 py-2 text-sm font-medium text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-300">+</button>
        <button type="button" aria-label="Frame selected"
          disabled={!lesson.properties}
          onClick={frameSelected}
          className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-300">
          Frame selected
        </button>
        <button type="button" aria-label="Reset view"
          onClick={() => {
            if (cancelCameraTransition()) {
              setViewpointFeedback("Camera-only movement interrupted by Reset.");
            }
            const next = resetStudentCanvasViewport();
            latestViewportRef.current = next;
            setViewport(next);
          }}
          className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
          Reset
        </button>
        {circuitViewpoints && (
          <div role="group" aria-label="Authored circuit viewpoints"
            className="w-full border-t border-white/10 pt-3">
            <p className="mb-2 text-xs font-semibold text-cyan-200">
              Explore viewpoints
            </p>
            <div className="flex flex-wrap gap-2">
              {circuitViewpoints.views.map((viewpoint) => (
                <button key={viewpoint.id} type="button"
                  onClick={() => navigateToViewpoint(viewpoint.id)}
                  disabled={!liveSceneReady}
                  aria-label={viewpoint.title}
                  className="min-w-0 flex-1 rounded-lg border border-blue-300/20 bg-blue-400/[0.07] px-2.5 py-2 text-xs font-semibold text-blue-100 hover:border-cyan-300/50 hover:bg-blue-400/15 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                  {viewpoint.title}
                </button>
              ))}
            </div>
            <p aria-label="Viewpoint navigation feedback"
              role="status" aria-live="polite"
              className="mt-2 text-xs leading-5 text-slate-400">
              {viewpointFeedback ||
                "Camera-only views of the DOT illustration; no circuit physics simulation."}
            </p>
          </div>
        )}
      </div>

      <aside aria-label="Object inspector"
        className="pointer-events-auto absolute bottom-4 left-4 z-20 max-h-[min(58dvh,calc(100dvh_-_340px))] w-[min(92vw,355px)] sm:max-h-[min(69dvh,610px)] overflow-y-auto overscroll-contain rounded-[24px] border border-white/15 bg-[#0d192b]/95 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:bottom-6 sm:left-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-300">Object inspector</p>
          <span className="rounded-full border border-emerald-400/25 bg-emerald-400/[0.07] px-2 py-1 text-[10px] text-emerald-200">Interactive</span>
        </div>

        <p className="mt-3 text-xs font-medium text-cyan-200">
          {activeLesson.title}
        </p>
        <div role="group" aria-label="Choose an Explore lesson"
          className="mt-3 flex flex-wrap gap-2 text-xs">
          <a href="/explore?topic=sun-earth-motion"
            aria-current={activeLesson.id === "sun-earth-motion" ? "page" : undefined}
            className="rounded-lg border border-white/20 px-3 py-2 text-blue-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
            Sun &amp; Earth
          </a>
          <a href="/explore?topic=circuit-components"
            aria-current={activeLesson.id === "circuit-components" ? "page" : undefined}
            className="rounded-lg border border-white/20 px-3 py-2 text-blue-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-300">
            Simple circuit components
          </a>
        </div>
        {topicWarning && (
          <p role="status" aria-live="polite"
            className="mt-2 text-xs leading-5 text-amber-200">
            {topicWarning}
          </p>
        )}
        {teachingSequence && teachingStep && (
          <section aria-label="Guided lesson"
            className="mt-4 rounded-2xl border border-blue-300/20 bg-blue-400/[0.05] p-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-cyan-200">
              Guided lesson
            </h2>
            <p className="mt-2 text-xs font-medium text-blue-200" aria-label="Guided teaching progress">
              Step {teachingStepIndex + 1} of {teachingSequence.steps.length}
            </p>
            <h3 className="mt-2 text-base font-semibold text-white">{teachingStep.title}</h3>
            <p className="mt-1 text-sm leading-5 text-slate-300">{teachingStep.summary}</p>
            {teachingEntry && (
              <div className="mt-3 space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-xs font-semibold text-cyan-200">{teachingEntry.role}</p>
                <p className="text-sm leading-5 text-slate-200">{teachingEntry.explanation}</p>
                <p className="text-xs leading-5 text-blue-200">{teachingEntry.question}</p>
              </div>
            )}
            {teachingStep.objectId && (
              <button type="button" aria-label="Inspect guided component"
                disabled={!liveSceneReady}
                onClick={() => inspectTeachingObject(teachingStepIndexRef.current)}
                className="mt-3 w-full rounded-lg border border-cyan-300/30 bg-cyan-500/15 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                Inspect this component
              </button>
            )}
            {teachingStep.objectId && (
              <button type="button" aria-label="Highlight guided DOT component"
                disabled={!liveSceneReady}
                onClick={() => playGuidedDotEmphasis(teachingStepIndexRef.current)}
                className="mt-2 w-full rounded-lg border border-cyan-300/30 bg-cyan-500/15 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                Highlight this component
              </button>
            )}
            {teachingStep.objectId && (
              <button type="button" aria-label="Show guided DOT movement"
                disabled={!liveSceneReady}
                onClick={() => playGuidedDotMotion(teachingStepIndexRef.current)}
                className="mt-2 w-full rounded-lg border border-cyan-300/30 bg-cyan-500/15 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                Show DOT movement
              </button>
            )}
            {teachingStep.objectId && (
              <button type="button" aria-label="Inspect individual DOT particles"
                aria-pressed={dotInspectionCommand !== null}
                disabled={!liveSceneReady}
                onClick={() => toggleGuidedParticleDrillDown(teachingStepIndexRef.current)}
                className="mt-2 w-full rounded-lg border border-cyan-300/30 bg-cyan-500/15 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                {dotInspectionCommand ? "Exit dot inspection" : "Inspect individual dots"}
              </button>
            )}
            {teachingStep.objectId && (
              <button type="button" aria-label="Isolate guided DOT component"
                aria-pressed={dotIsolationCommand !== null}
                disabled={!liveSceneReady}
                onClick={() => toggleGuidedObjectIsolation(teachingStepIndexRef.current)}
                className="mt-2 w-full rounded-lg border border-cyan-300/30 bg-cyan-500/15 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                {dotIsolationCommand !== null ? "Exit solo view" : "Isolate this component"}
              </button>
            )}
            {teachingStep.objectId && (
              <button type="button" aria-label="Reveal guided DOT structure"
                disabled={!liveSceneReady}
                onClick={() => playGuidedDotConstruction(teachingStepIndexRef.current)}
                className="mt-2 w-full rounded-lg border border-cyan-300/30 bg-cyan-500/15 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                Reveal DOT structure
              </button>
            )}
            {teachingStep.objectId && (
              <button type="button" aria-label="Measure between two DOT particles"
                aria-pressed={dotDistanceCommand !== null}
                disabled={!liveSceneReady}
                onClick={() => toggleGuidedDotDistance(teachingStepIndexRef.current)}
                className="mt-2 w-full rounded-lg border border-cyan-300/30 bg-cyan-500/15 px-3 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
                {dotDistanceCommand !== null ? "Exit dot measurement" : "Measure between two dots"}
              </button>
            )}
            {dotDistanceCommand !== null && (
              <div role="status" aria-live="polite"
                aria-label="DOT distance measurement result"
                className="mt-2 rounded-xl border border-cyan-300/20 p-3 text-xs leading-5 text-slate-200">
                {dotDistanceResult && "distancePx" in dotDistanceResult ? (
                  <p>
                    First dot #{dotDistanceResult.firstDotId}, second dot #{dotDistanceResult.secondDotId}.
                    Separation: {dotDistanceResult.distancePx.toFixed(2)} DOT canvas pixels
                    (Δx {dotDistanceResult.dx.toFixed(2)}, Δy {dotDistanceResult.dy.toFixed(2)}).
                    Click-time snapshot from real DOT illustration dots, not physical distance.
                    Click a dot again to begin a new pair.
                  </p>
                ) : dotDistanceResult ? (
                  <p>
                    First dot #{dotDistanceResult.firstDotId} chosen.
                    {dotDistanceResult.status === "same"
                      ? " Choose a different dot — a second click on the same dot cannot complete the pair."
                      : " Choose a second, different real DOT particle."}
                  </p>
                ) : (
                  <p>Click the first real dot, then a different dot in this component. Result in DOT canvas pixels, not physical distance.</p>
                )}
              </div>
            )}
            {dotInspectionCommand && (
              <div role="status" aria-live="polite"
                aria-label="DOT particle inspection result"
                className="mt-2 rounded-xl border border-cyan-300/20 p-3 text-xs leading-5 text-slate-200">
                {particleSnapshot ? (
                  <p>
                    DOT illustration particle #{particleSnapshot.dotId} in {particleSnapshot.objectId}.
                    Current X {particleSnapshot.x.toFixed(1)}, Y {particleSnapshot.y.toFixed(1)};
                    target X {particleSnapshot.targetX.toFixed(1)}, Y {particleSnapshot.targetY.toFixed(1)};
                    radius {particleSnapshot.radius.toFixed(1)}, opacity {particleSnapshot.opacity.toFixed(2)};
                    {particleSnapshot.groupDotCount} dots in this illustrated group.
                    Snapshot at click time, not electrons or simulated circuit physics.
                  </p>
                ) : (
                  <p>Click a visible dot in this component. These are DOT illustration particles, not physical circuit internals.</p>
                )}
              </div>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button type="button" aria-label="Back teaching step"
                disabled={!liveSceneReady || teachingStepIndex === 0}
                onClick={() => enterTeachingStep(teachingStepIndexRef.current - 1)}
                className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-300">
                Back
              </button>
              <button type="button" aria-label="Next teaching step"
                disabled={!liveSceneReady || teachingStepIndex >= teachingSequence.steps.length - 1}
                onClick={() => enterTeachingStep(teachingStepIndexRef.current + 1)}
                className="rounded-lg border border-blue-300/30 bg-blue-500/20 px-3 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-500/30 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-300">
                Next
              </button>
              <button type="button" aria-label="Restart teaching guide"
                disabled={!liveSceneReady}
                onClick={() => enterTeachingStep(0)}
                className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-300">
                Restart
              </button>
              <button type="button" aria-label="Focus this step"
                disabled={!liveSceneReady}
                onClick={() => enterTeachingStep(teachingStepIndexRef.current)}
                className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-cyan-300">
                Focus this step
              </button>
            </div>
            <p role="status" aria-live="polite"
              className="mt-2 text-xs leading-5 text-slate-400">
              {teachingFeedback || "Use Next to follow this authored DOT lesson. Camera movement does not simulate circuit physics."}
            </p>
          </section>
        )}
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white" aria-live="polite">
          {lesson.heading}
        </h1>
        <p className="mt-1.5 text-xs text-slate-400">
          {lesson.selected?.role ?? "Select a DOT scene component"}
        </p>

        <div role="group" aria-label="Explore scene objects"
          className="mt-4 grid grid-cols-2 gap-2">
          {lesson.objects.map((object) => (
            <button key={object.id} type="button"
              aria-pressed={object.selected}
              onClick={() => selectObject(object.id)}
              className={"min-w-0 rounded-xl border px-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 " +
                (object.selected
                  ? "border-blue-300/65 bg-blue-400/15"
                  : "border-white/10 bg-white/[0.03] hover:border-blue-300/40 hover:bg-white/[0.06]")}>
              <span aria-hidden="true"
                className={"mr-2 " + (object.id === "sun" ? "text-amber-300" : "text-blue-300")}>●</span>
              <span className="break-words text-sm font-medium text-slate-100">{object.label}</span>
            </button>
          ))}
        </div>

        <div role="group" aria-label="Explore inspector view"
          className="mt-5 flex gap-1 rounded-xl border border-white/10 bg-[#061121]/85 p-1">
          <button type="button" aria-pressed={view === "understand"}
            onClick={() => setView("understand")} className={tabClass(view === "understand")}>Understand</button>
          <button type="button" aria-pressed={view === "properties"}
            onClick={() => setView("properties")} className={tabClass(view === "properties")}>Properties</button>
        </div>

        {view === "understand" ? (
          <section aria-label="Understand selected object" className="mt-4 space-y-3">
            <p className="min-h-14 text-sm leading-6 text-slate-300">
              {lesson.selected?.explanation ??
                "Select a scene object on the canvas or use an object button to learn how the visual scene is constructed."}
            </p>
            {lesson.selected && (
              <div className="rounded-xl border border-cyan-300/10 bg-cyan-400/[0.05] p-3">
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.13em] text-cyan-300">Think about it</p>
                <p className="text-sm leading-5 text-slate-200">{lesson.selected.question}</p>
              </div>
            )}
            <section aria-label="Explore scene relationships"
              className="rounded-xl border border-blue-300/15 bg-blue-400/[0.04] p-3">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-blue-200">
                Object relationships
              </h2>
              {relationshipView.selectedObjectId === null ? (
                <p className="text-xs leading-5 text-slate-400">
                  Select an object to see its relationships
                </p>
              ) : relationshipView.items.length === 0 ? (
                <p className="text-xs leading-5 text-slate-400">
                  No authored relationships for this selected object.
                </p>
              ) : (
                <ul className="space-y-2">
                  {relationshipView.items.map((item) => (
                    <li key={item.id}
                      className="rounded-lg border border-white/10 bg-white/[0.03] p-3">
                      <button type="button" onClick={() => selectObject(item.relatedObjectId)}
                        aria-label={`Select related object ${item.relatedObjectLabel}`}
                        className="min-w-0 rounded-md text-left text-sm font-medium text-cyan-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-300">
                        {item.relatedObjectLabel}
                      </button>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {item.direction === "outgoing" ? "To" : "From"}{" · "}
                        {item.kind.replace(/-/g, " ")}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-300">
                        {item.description}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </section>
        ) : (
          <section aria-label="Selected object properties" className="mt-4">
            {lesson.properties ? (
              <dl className="grid grid-cols-2 gap-2 text-sm">
                {[
                  ["X (normalized)", lesson.properties.x.toFixed(3)],
                  ["Y (normalized)", lesson.properties.y.toFixed(3)],
                  ["Scale", lesson.properties.scale.toFixed(3)],
                  ["Rotation (°)", lesson.properties.rotationDegrees.toFixed(1)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <dt className="text-xs text-slate-400">{label}</dt>
                    <dd className="mt-1 font-semibold tabular-nums text-white">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm leading-6 text-slate-400">
                {lesson.selected
                  ? "Waiting for current object properties from the DOT canvas."
                  : "Select an object to inspect its real position, scale and rotation."}
              </p>
            )}
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Coordinates are normalized to this DOT canvas (0–1), not physical distances.
            </p>
          </section>
        )}

        <StudentSceneFollowUp context={followUpContext} />
        <StudentVisualFollowUpProposal
          key={previewReset}
          context={followUpContext}
          onProposalChange={(candidate) => {
            setVisualProposal(candidate);
            setVisualMoveFeedback("");
          }}
        />
        <StudentVisualMoveApproval
          context={followUpContext}
          proposal={visualProposal}
          onApply={applyApprovedVisualMove}
          onDiscard={discardVisualProposal}
          feedback={visualMoveFeedback}
          pending={visualMovePending || undoPending}
        />
        <StudentApprovedMoveUndo
          context={followUpContext}
          receipt={undoReceipt}
          onUndo={undoLastApprovedMove}
          feedback={undoFeedback}
          pending={undoPending || visualMovePending}
        />

        {activeLesson.id === "sun-earth-motion" && (
          <>
        <button type="button"
          aria-label={earthMoved ? "Return Earth to start" : "Move Earth"}
          onClick={() => setEarthMoved((value) => !value)}
          className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
          {earthMoved ? "Return Earth" : "Move Earth"} <span aria-hidden="true">↗</span>
        </button>

        <p className="mt-3 text-xs leading-5 text-slate-500">
          Local Sun &amp; Earth keyframe illustration — not an orbital physics simulation.
          {objects.length > 0 ? " " + objects.length + " scene objects loaded." : ""}
        </p>
        {!embedded && (
          <Link href="/infographic?topic=sun-earth-motion"
            className="mt-3 inline-block rounded-md text-sm font-medium text-blue-200 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300 sm:hidden">
            Learn step by step <span aria-hidden="true">↗</span>
          </Link>
        )}
          </>
        )}
        {activeLesson.id === "circuit-components" && (
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Authored circuit-components diagram — not a working electrical or current-flow simulation.
            {objects.length > 0 ? " " + objects.length + " scene objects loaded." : ""}
          </p>
        )}
      </aside>

      {!embedded && activeLesson.id === "sun-earth-motion" && (
      <div className="pointer-events-auto absolute bottom-5 right-4 z-20 hidden max-w-[240px] rounded-2xl border border-white/10 bg-[#0d192b]/90 px-4 py-3 text-xs text-slate-300 backdrop-blur-lg sm:bottom-6 sm:right-6">
        <Link href="/infographic?topic=sun-earth-motion"
          className="font-medium text-blue-200 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
          Learn step by step <span aria-hidden="true">↗</span>
        </Link>
      </div>
      )}
    </main>
  );
}

/**
 * One learning session per topic. React remounts the entire session on topic
 * changes, discarding selection, camera state, pending B3 proposals and B4
 * receipts; the existing single canvas is keyed by the same lesson identity.
 * The server and first hydrated render always use the accepted Sun/Earth scene.
 */
export default function StudentExplore({
  embeddedTopic, embedded = false,
}: { readonly embeddedTopic?: ExploreTopicId; readonly embedded?: boolean } = {}): JSX.Element {
  const [topicInfo, setTopicInfo] = useState<ExploreTopicResolution>({
    topicId: embeddedTopic ?? "sun-earth-motion", warning: null,
  });
  useEffect(() => {
    if (embeddedTopic) return;
    const syncTopic = () => {
      setTopicInfo(resolveExploreTopicQuery(window.location.search));
    };
    // Read the browser URL after hydration, never during server rendering.
    const timer = window.setTimeout(syncTopic, 0);
    window.addEventListener("popstate", syncTopic);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", syncTopic);
    };
  }, [embeddedTopic]);

  const resolvedTopic = embeddedTopic ?? topicInfo.topicId;
  const activeLesson = useMemo(
    () => getExploreLessonFixture(resolvedTopic)
      ?? getExploreLessonFixture("sun-earth-motion")!,
    [resolvedTopic]
  );
  return (
    <StudentExploreSession key={activeLesson.id}
      activeLesson={activeLesson} topicWarning={embeddedTopic ? null : topicInfo.warning}
      embedded={embedded} />
  );
}
