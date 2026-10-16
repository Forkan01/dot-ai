"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from "react";
import InfographicOverlay from "@/components/InfographicOverlay";
import InfographicAuthoringWorkspace from "@/components/InfographicAuthoringWorkspace";
import InfographicDirectHandles from "@/components/InfographicDirectHandles";
import InfographicFileControls from "@/components/InfographicFileControls";
import InfographicGuideControls from "@/components/InfographicGuideControls";
import InfographicGuidePlaybackControls from "@/components/InfographicGuidePlaybackControls";
import StudentInfographicLessonProgress from "@/components/StudentInfographicLessonProgress";
import {
  createAuthoredInfographicFrame,
  createEditableInfographicDemoLayer,
} from "@/lib/infographicAuthoringDemo";
import {
  applyInfographicEdit,
  createInfographicEditor,
  redoInfographicEdit,
  undoInfographicEdit,
  type InfographicEditAction,
} from "@/lib/infographicEditor";
import {
  createInfographicLiveFrame,
  DOT_INFOGRAPHIC_DEMO_DURATION_MS,
} from "@/lib/infographicLiveDemo";
import { renderMultiObjectScene } from "@/lib/multiObjectRenderer";
import {
  exportInfographicDemoJson,
  importInfographicDemoJson,
} from "@/lib/infographicPortableDemo";
import { renderInfographicPresentation } from "@/lib/infographicPresentation";
import { renderInfographicGuideChoreography } from "@/lib/infographicGuideChoreographyCanvas";
import {
  advanceInfographicLivePlaybackClocks,
  projectInfographicLiveGuide,
} from "@/lib/infographicGuideLiveIntegration";
import {
  createInfographicGuidePlayback,
  reduceInfographicGuidePlayback,
  type InfographicGuidePlaybackAction,
  type InfographicGuidePlaybackState,
} from "@/lib/infographicGuidePlayback";
import { createInfographicDemoGuide } from "@/lib/infographicGuidedDemo";
import {
  type InfographicGuideNavigation,
  type InfographicGuideV1,
} from "@/lib/infographicGuidedExplanation";
import {
  approveInfographicLayoutRepair,
  currentInfographicRepairPreview,
  proposeInfographicLayoutRepair,
  type InfographicRepairPreviewRevision,
} from "@/lib/infographicLayoutRepair";
import {
  auditInfographicVisualQuality,
  auditInfographicVisualsAcrossViewports,
} from "@/lib/infographicVisualAudit";
import {
  applyInfographicLayout,
  type InfographicLayoutPreset,
} from "@/lib/infographicLayout";
import {
  commitInfographicPointerGesture,
  type InfographicPointer,
  type InfographicPointerGesture,
} from "@/lib/infographicDirectManipulation";
import type { InfographicBoxV1 } from "@/lib/infographicScene";
import {
  createInfographicAiGenerationSession,
  type InfographicAiGenerationSession,
} from "@/lib/infographicAiGenerationSession";
import {
  approveInfographicAiPreview,
  parseInfographicAiPlan,
  previewInfographicAiPlan,
  type InfographicAiPreview,
} from "@/lib/infographicAiPlanning";
import {
  infographicThemeRenderStyle,
  resolveInfographicTheme,
  type InfographicThemeId,
} from "@/lib/infographicThemes";
import {
  insertInfographicDiagram,
  type InfographicDiagramSpec,
} from "@/lib/infographicDiagramRecipes";

const INITIAL_VIEWPORT = { width: 800, height: 600 };

/**
 * T24-F — an opt-in editable explanation demonstrating one source of truth
 * for DOT particles, relationship geometry and accessible semantic text.
 * Edits are local until the user explicitly exports/imports a complete T17
 * infographic JSON file. No AI, cloud or automatic storage is used.
 */
export interface InfographicLivePreviewProps {
  readonly variant?: "authoring" | "student";
}

export default function InfographicLivePreview({
  variant = "authoring",
}: InfographicLivePreviewProps): JSX.Element {
  const isStudent = variant === "student";
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const relationshipCanvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);
  const [timeMs, setTimeMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [viewport, setViewport] = useState(INITIAL_VIEWPORT);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [activeTheme, setActiveTheme] = useState<InfographicThemeId>("midnight");
  const visualTheme = useMemo(
    () => resolveInfographicTheme(activeTheme), [activeTheme]
  );
  const [fileStatus, setFileStatus] = useState("Export JSON to keep your edits.");
  const [pendingAi, setPendingAi] = useState<InfographicAiPreview | null>(null);
  // T24-Q repair proposals are independent of saved history and AI proposals.
  // Store the sampled revision in React state, not a ref read during render.
  const [pendingRepair, setPendingRepair] = useState<InfographicRepairPreviewRevision | null>(null);
  const [repairStatus, setRepairStatus] = useState(
    "Suggest a layout repair to preview any measurable improvement."
  );
  // Transient learner mode: not persisted and never part of editor Undo/Redo.
  const [guideSession, setGuideSession] = useState<{
    readonly guide: InfographicGuideV1;
    readonly playback: InfographicGuidePlaybackState;
    readonly sourceSnapshot: string;
  } | null>(null);
  const guideSessionRef = useRef<{
    readonly guide: InfographicGuideV1;
    readonly playback: InfographicGuidePlaybackState;
    readonly sourceSnapshot: string;
  } | null>(null);
  const cancelGuide = useCallback(() => {
    guideSessionRef.current = null;
    setGuideSession(null);
  }, []);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [aiStatus, setAiStatus] = useState("Paste a plan to preview; approval is always explicit.");
  const [aiGenerating, setAiGenerating] = useState(false);
  const aiGenerationRef = useRef<InfographicAiGenerationSession | null>(null);
  const [dragDraft, setDragDraft] = useState<{
    readonly nodeId: string;
    readonly box: InfographicBoxV1;
  } | null>(null);
  const [history, setHistory] = useState(() => createInfographicEditor(
    createEditableInfographicDemoLayer(),
    createInfographicLiveFrame(0, INITIAL_VIEWPORT.width, INITIAL_VIEWPORT.height).scene
  ));

  // Keep server markup and first client render identical for hydration.
  // Subsequent browser resizing updates BOTH rendering layers together.
  useEffect(() => {
    const resize = () => {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      setViewport((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height }
      );
      // Invalidate in the resize callback so returning to an older viewport
      // can never reactivate an old proposal.
      setPendingRepair(null);
      setRepairStatus("Viewport updated; suggest a repair for the current size.");
    };
    const firstFrame = requestAnimationFrame(resize);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(firstFrame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // Read OS preference after hydration, then follow future preference changes.
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const firstFrame = requestAnimationFrame(() => setReducedMotion(media.matches));
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    media.addEventListener("change", onChange);
    return () => {
      cancelAnimationFrame(firstFrame);
      media.removeEventListener("change", onChange);
    };
  }, []);

  // Sample the real DOT pose only while a preview exists. The independent
  // revision check is pure and fail-closed on scene, source, viewport or time
  // changes, with no refs or synchronous effect-driven state updates.
  const repairScene = useMemo(
    () => pendingRepair
      ? createInfographicLiveFrame(timeMs, viewport.width, viewport.height).scene
      : null,
    [pendingRepair, timeMs, viewport.width, viewport.height]
  );
  const currentRepair = repairScene
    ? currentInfographicRepairPreview(
        pendingRepair, history.layer, repairScene,
        viewport.width, viewport.height, timeMs
      )
    : null;

  // Temporary drag geometry updates BOTH the visible semantic text and the
  // connector canvas. History is unaffected until the pointer is released.
  const visibleLayer = useMemo(() => {
    // Neither a pending AI proposal nor a repair enters saved history,
    // Undo/Redo or T24-G export until explicitly approved.
    const base = pendingAi?.proposedLayer ?? currentRepair?.proposedLayer ?? history.layer;
    return dragDraft ? {
      ...base,
      nodes: base.nodes.map((node) =>
        node.id === dragDraft.nodeId && node.kind !== "primitive-ref"
          ? { ...node, box: dragDraft.box }
          : node
      ),
    } : base;
  }, [history.layer, pendingAi, currentRepair, dragDraft]);

  const frame = useMemo(
    () => createAuthoredInfographicFrame(
      timeMs, viewport.width, viewport.height, visibleLayer
    ),
    [timeMs, viewport, visibleLayer]
  );

  // T24-R2: the guide filters ONLY semantic presentation. DOT particle
  // poses/groups always come from the same existing sampled T17 frame.
  // The predefined lesson depends on committed semantic content and scene
  // identities, not on each T17 playback tick. Sample its compatibility once
  // per source revision/viewport; guided links still follow the live frame.
  const availableGuide = useMemo(
    () => createInfographicDemoGuide(
      history.layer,
      createInfographicLiveFrame(0, viewport.width, viewport.height).scene
    ),
    [history.layer, viewport.width, viewport.height]
  );
  const activeGuide = guideSession && availableGuide &&
    !isEditorOpen && !pendingAi && !pendingRepair && !currentRepair &&
    !aiGenerating && !dragDraft &&
    guideSession.sourceSnapshot === JSON.stringify(history.layer)
      ? guideSession : null;
  const guideProjection = useMemo(
    () => activeGuide
      ? projectInfographicLiveGuide(
          activeGuide.guide, activeGuide.playback, history.layer, frame.scene,
          viewport.width, viewport.height, reducedMotion
        )
      : null,
    [activeGuide, history.layer, frame.scene, viewport.width, viewport.height, reducedMotion]
  );
  const guidedFrame = guideProjection?.guidedFrame ?? null;
  const choreography = guideProjection?.choreography ?? null;
  const shownPresentation = guidedFrame?.presentation ?? frame.presentation;
  const guideIsPlaying = Boolean(activeGuide?.playback.playing);

  // T24-O: report exactly what is currently displayed, including an
  // unapproved proposal or temporary direct manipulation draft.
  // These are derived values only: no scene edit, save, provider call or
  // particle mutation. Keep the audit disabled while the sidebar is closed.
  // No synchronous effect-driven state reset: expired repairs are hidden
  // by currentRepair and rejected by the explicit approval guard.

  const visualAudit = useMemo(
    () => isEditorOpen
      ? auditInfographicVisualQuality(frame.presentation)
      : undefined,
    [isEditorOpen, frame.presentation]
  );
  const visualResponsive = useMemo(
    () => isEditorOpen
      ? auditInfographicVisualsAcrossViewports(
          visibleLayer, frame.scene, [
            { width: 390, height: 844 },
            { width: 1280, height: 720 },
          ]
        )
      : undefined,
    [isEditorOpen, visibleLayer, frame.scene]
  );

  // Async results always use the current committed history and viewport,
  // never an outdated frame or React render closure.
  const latestAiContext = useRef({
    history, scene: frame.scene, width: viewport.width, height: viewport.height,
  });
  useEffect(() => {
    latestAiContext.current = {
      history, scene: frame.scene, width: viewport.width, height: viewport.height,
    };
  }, [history, frame.scene, viewport.width, viewport.height]);

  useEffect(() => {
    const session = createInfographicAiGenerationSession({
      currentRevision: () => {
        const context = latestAiContext.current;
        return JSON.stringify({
          layer: context.history.layer, width: context.width, height: context.height,
        });
      },
      onProposal: (json) => {
        const context = latestAiContext.current;
        const plan = parseInfographicAiPlan(json);
        // The generated model result enters only the existing T24-L preview.
        const draft = previewInfographicAiPlan(
          plan, context.history, context.scene, context.width, context.height
        );
        setDragDraft(null);
        setPendingAi(draft);
        cancelGuide();
      },
      onStatus: (status) => {
        setAiGenerating(status === "generating");
        if (status === "ready") {
          setAiStatus("Generated proposal ready for explicit approval or discard.");
        } else if (status === "canceled") {
          setAiStatus("AI generation canceled; no changes were saved.");
        } else if (status === "error") {
          setAiStatus("Infographic AI request failed or local generation is unavailable.");
        } else {
          setAiStatus("Generating infographic proposal…");
        }
      },
    });
    aiGenerationRef.current = session;
    return () => {
      session.dispose();
      aiGenerationRef.current = null;
    };
  }, [cancelGuide]);

  const cancelAiGeneration = () => {
    aiGenerationRef.current?.cancel();
  };

  const invalidateRepair = () => {
    if (pendingRepair) {
      setRepairStatus("Repair preview discarded after the infographic changed.");
    }
    setPendingRepair(null);
  };

  const suggestRepair = () => {
    cancelGuide();
    // Explicit only. Never compete with an AI proposal or provider request.
    if (pendingAi || aiGenerating) return;
    setPlaying(false);
    timeRef.current = timeMs;
    setDragDraft(null);
    setPendingRepair(null);
    try {
      const candidate = proposeInfographicLayoutRepair(
        history, frame.scene, viewport.width, viewport.height
      );
      if (!candidate) {
        setRepairStatus("No safer layout available for this viewport.");
        return;
      }
      setPendingRepair({ proposal: candidate, sampledTimeMs: timeMs });
      setRepairStatus("Unapproved repair preview — apply or discard before continuing.");
    } catch {
      setRepairStatus("Could not prepare a safe repair preview.");
    }
  };

  const applyRepair = () => {
    cancelGuide();
    if (pendingAi || aiGenerating || !currentRepair) {
      invalidateRepair();
      setRepairStatus("Repair preview expired or unavailable; no changes saved.");
      return;
    }
    try {
      // Revalidate the sampled scene and complete proposal synchronously,
      // before writing editor history. Reject stale or altered suggestions.
      const committed = approveInfographicLayoutRepair(
        currentRepair, history, frame.scene, viewport.width, viewport.height
      );
      setPendingRepair(null);
      setDragDraft(null);
      setHistory(committed);
      setRepairStatus("Layout repair applied as one Undo step.");
    } catch {
      setPendingRepair(null);
      setRepairStatus("Stale or invalid repair preview discarded; no changes saved.");
    }
  };

  const discardRepair = () => {
    cancelGuide();
    setPendingRepair(null);
    setRepairStatus("Repair proposal discarded; no changes saved.");
  };

  const generateAiPlan = (prompt: string) => {
    cancelGuide();
    const active = aiGenerationRef.current;
    if (!active) return;
    invalidateRepair();
    setPendingAi(null);
    setDragDraft(null);
    // Failed requests become safe status messages, never raw provider errors.
    void active.generate(prompt, frame.scene, history.layer).catch(() => {
      setAiGenerating(false);
      setAiStatus("Infographic AI generation could not be started.");
    });
  };

  const edit = (action: InfographicEditAction) => {
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setPendingAi(null);
    setDragDraft(null);
    setHistory((prior) => applyInfographicEdit(prior, action, frame.scene));
  };

  const undo = () => {
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setPendingAi(null);
    setDragDraft(null);
    setHistory((prior) => undoInfographicEdit(prior, frame.scene));
  };

  const redo = () => {
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setPendingAi(null);
    setDragDraft(null);
    setHistory((prior) => redoInfographicEdit(prior, frame.scene));
  };

  const selectDirectNode = (nodeId: string) => {
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setPendingAi(null);
    setHistory((prior) => applyInfographicEdit(
      prior, { type: "select-node", nodeId }, frame.scene
    ));
  };

  const commitDirectGesture = (
    gesture: InfographicPointerGesture,
    point: InfographicPointer
  ) => {
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setPendingAi(null);
    setDragDraft(null);
    setHistory((prior) => {
      try {
        return commitInfographicPointerGesture(
          prior, gesture, point, frame.scene
        );
      } catch (error) {
        // An intervening edit may invalidate a captured pointer session.
        // Discard only that stale gesture; never overwrite newer work.
        if (error instanceof RangeError &&
            /stale/i.test(error.message)) return prior;
        throw error;
      }
    });
  };

  const applyLayoutPreset = (preset: InfographicLayoutPreset) => {
    cancelGuide();
    // Explicit, undoable layout command. Never rewrite boxes on resize/play.
    invalidateRepair();
    cancelAiGeneration();
    setPendingAi(null);
    setDragDraft(null);
    setHistory((prior) => applyInfographicLayout(
      prior, preset, frame.scene, viewport.width, viewport.height
    ));
  };

  const insertDiagram = (spec: InfographicDiagramSpec) => {
    // Synchronous validation lets the form catch and show invalid-recipe
    // errors rather than throwing later in React's queued state updater.
    const updated = insertInfographicDiagram(
      history, spec, frame.scene, viewport.width, viewport.height
    );
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setPendingAi(null);
    setDragDraft(null);
    setHistory(updated);
  };

  const previewAiPlan = (json: string) => {
    const validated = parseInfographicAiPlan(json);
    const draft = previewInfographicAiPlan(
      validated, history, frame.scene, viewport.width, viewport.height
    );
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setDragDraft(null);
    setPendingAi(draft);
    setAiStatus("Proposal preview only — approve or discard to continue.");
  };

  const approveAiPlan = () => {
    if (!pendingAi) throw new RangeError("No pending AI proposal to approve");
    // Validate synchronously. A stale/tampered preview is never committed.
    const approved = approveInfographicAiPreview(
      pendingAi, history, frame.scene, viewport.width, viewport.height
    );
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setDragDraft(null);
    setHistory(approved);
    setPendingAi(null);
    setAiStatus("Infographic diagram approved and added as one Undo step.");
  };

  const discardAiPlan = () => {
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setPendingAi(null);
    setDragDraft(null);
    setAiStatus("AI proposal discarded; no changes were saved.");
  };

  const exportJson = () => exportInfographicDemoJson(
    history.layer, viewport.width, viewport.height
  );

  const importJson = (json: string) => {
    // Strict validation is completed before any live state can change.
    // A foreign project is rejected rather than losing its DOT animation.
    const layer = importInfographicDemoJson(
      json, viewport.width, viewport.height
    );
    const restored = createInfographicEditor(layer, frame.scene);
    cancelGuide();
    invalidateRepair();
    cancelAiGeneration();
    setPlaying(false);
    timeRef.current = 0;
    setTimeMs(0);
    setDragDraft(null);
    setPendingAi(null);
    setHistory(restored);
    setFileStatus("Imported infographic ready for editing.");
  };

  // Frame presentation and particle geometry are derived from this SAME
  // sampled frame. Clear only the dedicated relationship canvas.
  useEffect(() => {
    const dots = particleCanvasRef.current;
    const relationships = relationshipCanvasRef.current;
    if (!dots || !relationships) return;
    dots.width = shownPresentation.width;
    dots.height = shownPresentation.height;
    relationships.width = shownPresentation.width;
    relationships.height = shownPresentation.height;
    const dotContext = dots.getContext("2d");
    const relationshipContext = relationships.getContext("2d");
    if (!dotContext || !relationshipContext) return;

    renderMultiObjectScene(
      dotContext, frame.scene, frame.groups,
      shownPresentation.width, shownPresentation.height,
      { objectColors: { sun: "#FBBF24", earth: "#60A5FA" } }
    );
    relationshipContext.clearRect(
      0, 0, shownPresentation.width, shownPresentation.height
    );
    if (choreography) {
      renderInfographicGuideChoreography(
        relationshipContext, choreography,
        infographicThemeRenderStyle(visualTheme)
      );
    } else {
      renderInfographicPresentation(
        relationshipContext, shownPresentation,
        infographicThemeRenderStyle(visualTheme)
      );
    }
  }, [frame, shownPresentation, choreography, visualTheme]);

  // A single playback RAF owns both clocks. Changes to per-frame teaching
  // state do not restart the loop; pause, seek and unmount cancel it safely.
  useEffect(() => {
    if (!playing && !guideIsPlaying) return;
    let animationFrame = 0;
    let lastFrameTime: number | null = null;
    const scheduleFrame = () => {
      animationFrame = requestAnimationFrame(advance);
    };
    const advance = (now: number) => {
      if (lastFrameTime === null) lastFrameTime = now;
      const delta = Math.max(0, now - lastFrameTime);
      lastFrameTime = now;
      const session = guideIsPlaying ? guideSessionRef.current : null;
      const next = advanceInfographicLivePlaybackClocks(
        { timeMs: timeRef.current, playing },
        session ? { guide: session.guide, state: session.playback } : null,
        delta, DOT_INFOGRAPHIC_DEMO_DURATION_MS
      );
      if (playing) {
        timeRef.current = next.dot.timeMs;
        setTimeMs(next.dot.timeMs);
        if (!next.dot.playing) setPlaying(false);
      }
      if (session && next.guide && guideSessionRef.current === session) {
        const updated = { ...session, playback: next.guide };
        guideSessionRef.current = updated;
        setGuideSession(updated);
      }
      if (next.dot.playing || (session && next.guide?.playing)) scheduleFrame();
    };
    scheduleFrame();
    return () => cancelAnimationFrame(animationFrame);
  }, [playing, guideIsPlaying]);

  const playOrPause = () => {
    invalidateRepair();
    if (playing) {
      setPlaying(false);
      return;
    }
    if (timeRef.current >= DOT_INFOGRAPHIC_DEMO_DURATION_MS) {
      timeRef.current = 0;
      setTimeMs(0);
    }
    setPlaying(true);
  };

  const reset = () => {
    invalidateRepair();
    setPlaying(false);
    timeRef.current = 0;
    setTimeMs(0);
  };

  const seek = (value: number) => {
    if (!Number.isFinite(value)) return;
    invalidateRepair();
    const next = Math.max(0, Math.min(
      value, DOT_INFOGRAPHIC_DEMO_DURATION_MS
    ));
    setPlaying(false);
    timeRef.current = next;
    setTimeMs(next);
  };

  const startGuide = () => {
    if (!availableGuide || isEditorOpen || pendingAi || pendingRepair ||
        aiGenerating || dragDraft) return;
    const next = {
      guide: availableGuide,
      playback: createInfographicGuidePlayback(availableGuide),
      sourceSnapshot: JSON.stringify(history.layer),
    };
    guideSessionRef.current = next;
    setGuideSession(next);
  };

  const guideAction = (action: InfographicGuidePlaybackAction) => {
    const previous = guideSessionRef.current;
    if (!activeGuide || !previous ||
        previous.sourceSnapshot !== JSON.stringify(history.layer)) {
      cancelGuide();
      return;
    }
    const next = {
      ...previous,
      playback: reduceInfographicGuidePlayback(
        previous.guide, previous.playback, action
      ),
    };
    guideSessionRef.current = next;
    setGuideSession(next);
  };

  const guideNavigate = (action: InfographicGuideNavigation) => {
    guideAction({ type: "navigate", direction: action });
  };

  return (
    <section aria-label="Live DOT infographic demonstration"
      data-infographic-theme={activeTheme}
      data-student-infographic={isStudent ? "true" : undefined}
      style={{ backgroundColor: visualTheme.surface }}
      className="absolute inset-0 overflow-hidden text-white">
      <canvas ref={particleCanvasRef}
        aria-label="DOT infographic particle canvas"
        className="pointer-events-none absolute inset-0 z-0 block h-full w-full" />
      <canvas ref={relationshipCanvasRef}
        aria-label="DOT infographic relationship canvas"
        className="pointer-events-none absolute inset-0 z-[1] block h-full w-full" />
      <div className="pointer-events-none absolute inset-0 z-[2]">
        <InfographicOverlay presentation={shownPresentation} theme={visualTheme}
          focusNodeIds={guidedFrame?.focusNodeIds}
          nodeOpacities={choreography?.nodeOpacities}
          focusStrength={choreography?.focusStrength} />
      </div>

      {!isStudent && isEditorOpen && !pendingAi && !currentRepair && (
        <InfographicDirectHandles
          history={history}
          presentation={frame.presentation}
          onSelect={selectDirectNode}
          onPreview={setDragDraft}
          onCommit={commitDirectGesture}
        />
      )}

      {!isStudent && isEditorOpen && (
        <InfographicAuthoringWorkspace
          history={history}
          scene={frame.scene}
          onAction={edit}
          onUndo={undo}
          onRedo={redo}
          onApplyLayout={applyLayoutPreset}
          onInsertDiagram={insertDiagram}
          activeTheme={activeTheme}
          onThemeChange={setActiveTheme}
          aiPending={pendingAi}
          aiStatus={aiStatus}
          onAiPreview={previewAiPlan}
          onAiApprove={approveAiPlan}
          onAiDiscard={discardAiPlan}
          onAiGenerate={generateAiPlan}
          onAiCancel={cancelAiGeneration}
          aiGenerating={aiGenerating}
          visualAudit={visualAudit}
          visualResponsive={visualResponsive}
          visualSource={pendingAi ? "proposal" : currentRepair ? "repair-proposal" : "committed"}
          repairPending={currentRepair}
          repairStatus={pendingRepair && !currentRepair
            ? "Repair preview expired after a scene or viewport change. Suggest again."
            : repairStatus}
          onRepairSuggest={suggestRepair}
          onRepairApply={applyRepair}
          onRepairDiscard={discardRepair}
          repairDisabled={Boolean(pendingAi) || aiGenerating}
        />
      )}

      <div
        role={isStudent ? "region" : undefined}
        aria-label={isStudent ? "Student infographic learning controls" : undefined}
        className={
          "absolute left-1/2 z-10 w-[min(94vw,580px)] -translate-x-1/2 overflow-y-auto rounded-2xl border border-white/20 shadow-xl backdrop-blur-md " +
          (isStudent
            ? "bottom-4 max-h-[min(60dvh,540px)] overscroll-contain bg-[#091628]/95 p-4 shadow-black/40 sm:bottom-6 sm:max-h-[min(68dvh,600px)] sm:p-5"
            : "bottom-6 max-h-[88dvh] bg-black/85 p-4")
        }>
        <h1 className={isStudent
          ? "text-xl font-semibold tracking-tight text-white"
          : "text-lg font-semibold"}>
          {isStudent ? "Sun and Earth — learn step by step" : "DOT AI — Infographic Demo"}
        </h1>
        <p className={isStudent
          ? "mt-2 text-sm leading-5 text-slate-300"
          : "mt-1 text-xs text-white/70"}>
          {isStudent
            ? "Explore a guided Sun and Earth keyframe illustration. The teaching guide and DOT animation have independent clocks. This is not an orbital physics simulation."
            : "DOT particles follow a keyframe timeline; guided explanations use an independent teaching clock. This is not an orbital physics simulation."}
        </p>
        {isStudent && activeGuide && (
          <div className="mt-4">
            <StudentInfographicLessonProgress
              guide={activeGuide.guide}
              state={activeGuide.playback}
            />
          </div>
        )}
        {activeGuide && (
          <div className={isStudent ? "mt-3 space-y-2" : "mt-3"}>
            <InfographicGuideControls
              guide={activeGuide.guide}
              stepIndex={activeGuide.playback.stepIndex}
              onNavigate={guideNavigate}
              onExit={cancelGuide}
            />
            <InfographicGuidePlaybackControls
              guide={activeGuide.guide}
              state={activeGuide.playback}
              onAction={guideAction}
            />
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {!isStudent && (
            <button
              type="button"
              aria-label={isEditorOpen ? "Close infographic editor" : "Open infographic editor"}
              aria-expanded={isEditorOpen}
              onClick={() => {
                cancelGuide();
                invalidateRepair();
                cancelAiGeneration();
                setDragDraft(null);
                setPendingAi(null);
                setIsEditorOpen((open) => !open);
              }}
              className="rounded-lg border border-blue-400/50 px-3 py-2 text-sm text-blue-200 hover:bg-blue-500/20"
            >
              {isEditorOpen ? "Close editor" : "Edit infographic"}
            </button>
          )}
          {!activeGuide && availableGuide && !isEditorOpen && !pendingAi &&
            !pendingRepair && !aiGenerating && !dragDraft && (
            <button type="button"
              aria-label="Start guided infographic explanation"
              onClick={startGuide}
              className={isStudent
                ? "w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-900/20 hover:bg-sky-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                : "rounded-lg border border-sky-400/60 px-3 py-2 text-sm text-sky-100 hover:bg-sky-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"}
            >
              Start guide
            </button>
          )}
          {!isStudent && (
            <span className="text-xs text-white/60">Export JSON to keep edits beyond this session.</span>
          )}
        </div>
        {!isStudent && (
          <div className="mt-3">
            <InfographicFileControls
              exportJson={exportJson}
              importJson={importJson}
              status={fileStatus}
            />
          </div>
        )}
        {isStudent && (
          <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-sky-200/80">
            DOT animation · separate from lesson playback
          </p>
        )}
        <div aria-label={isStudent ? "DOT animation controls" : undefined}
          className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button"
            aria-label={playing
              ? "Pause infographic animation" : "Play infographic animation"}
            onClick={playOrPause}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500">
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" aria-label="Reset infographic animation"
            onClick={reset}
            className="rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10">
            Reset
          </button>
          <label className="min-w-0 flex flex-1 items-center gap-2 text-xs text-white/70">
            Timeline
            <input type="range" aria-label="Seek infographic timeline"
              min={0} max={DOT_INFOGRAPHIC_DEMO_DURATION_MS} step={50}
              value={Math.round(timeMs)}
              onChange={(event) => seek(Number(event.currentTarget.value))}
              className="min-w-0 flex-1 accent-blue-500" />
          </label>
          <output className="w-12 text-right text-xs tabular-nums text-white/70">
            {(timeMs / 1000).toFixed(1)}s
          </output>
        </div>
      </div>
    </section>
  );
}
