"use client";

import { useCallback, useEffect, useState } from "react";
import DotCanvas from "@/components/DotCanvas";
import InfographicLivePreview from "@/components/InfographicLivePreview";
import ObjectCreationToolbar from "@/components/ObjectCreationToolbar";
import ObjectPropertiesPanel from "@/components/ObjectPropertiesPanel";
import SceneObjectList from "@/components/SceneObjectList";
import ScenePersistencePanel from "@/components/ScenePersistencePanel";
import SceneTimelinePanel from "@/components/SceneTimelinePanel";
import SceneSequencePanel from "@/components/SceneSequencePanel";
import TextCommandPanel from "@/components/TextCommandPanel";
import AiProposalPanel, { type AiPlanReview } from "@/components/AiProposalPanel";
import SolarSystemCanvas, {
  type ObjectPropertyEditCommand,
  type SceneEditorAction,
  type SceneEditorCommand,
  type ScenePersistenceAction,
  type ScenePersistenceCommand,
  type SceneTimelineAction,
  type SceneTimelineCommand,
  type SceneSequenceAction,
  type SceneSequenceCommand,
  type TextCommandRequest,
  type AiPlanAction,
  type AiPlanCommand,
} from "@/components/SolarSystemCanvas";
import type { ShapeType } from "@/lib/dotEngine";
import type { VisualObject } from "@/lib/visualObjects";
import type { EasingType } from "@/lib/easing";
import { createSceneTimeline, type SceneTimeline } from "@/lib/sceneTimeline";
import {
  createSceneSequence,
  type SceneSequence,
  type SequenceClip,
} from "@/lib/sceneSequence";
import {
  createTimelinePlaybackState,
  type TimelinePlaybackState,
} from "@/lib/timelinePlayback";
import type {
  PreviewObjectProperties,
  PreviewObjectPropertyChanges,
} from "@/lib/objectProperties";

type PreviewMode = "morph" | "objects" | "infographic";

export type PlayerCommand =
  | { type: "play" }
  | { type: "pause" }
  | { type: "first" }
  | { type: "previous" }
  | { type: "next" }
  | { type: "last" };

export default function DotWorkspace() {
  const [activePreview, setActivePreview] = useState<PreviewMode>("morph");
  const [earthMoved, setEarthMoved] = useState(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [selectedProperties, setSelectedProperties] =
    useState<PreviewObjectProperties | null>(null);
  const [propertyEdit, setPropertyEdit] =
    useState<ObjectPropertyEditCommand | null>(null);
  const [sceneObjects, setSceneObjects] = useState<readonly VisualObject[]>([]);
  const [sceneCommand, setSceneCommand] =
    useState<SceneEditorCommand | null>(null);
  const [persistenceCommand, setPersistenceCommand] =
    useState<ScenePersistenceCommand | null>(null);
  const [hasSavedScene, setHasSavedScene] = useState(false);
  const [persistenceStatus, setPersistenceStatus] = useState<string | null>(null);
  const [sceneTimeline, setSceneTimeline] = useState<SceneTimeline>(
    () => createSceneTimeline(4000)
  );
  const [timelinePlayback, setTimelinePlayback] = useState<TimelinePlaybackState>(
    () => createTimelinePlaybackState(createSceneTimeline(4000))
  );
  const [timelineCommand, setTimelineCommand] =
    useState<SceneTimelineCommand | null>(null);
  const [timelineStatus, setTimelineStatus] = useState<string | null>(null);
  const [sceneSequence, setSceneSequence] = useState<SceneSequence>(
    () => createSceneSequence(4000)
  );
  const [sequencePlayback, setSequencePlayback] = useState<TimelinePlaybackState>(
    () => createTimelinePlaybackState(createSceneTimeline(4000))
  );
  const [sequenceCommand, setSequenceCommand] =
    useState<SceneSequenceCommand | null>(null);
  const [sequenceStatus, setSequenceStatus] = useState<string | null>(null);
  const [selectedSequenceClipId, setSelectedSequenceClipId] =
    useState<string | null>(null);
  const [textCommandRequest, setTextCommandRequest] =
    useState<TextCommandRequest | null>(null);
  const [textCommandStatus, setTextCommandStatus] = useState<string | null>(null);
  const [aiPlanCommand, setAiPlanCommand] = useState<AiPlanCommand | null>(null);
  const [aiProposal, setAiProposal] = useState<AiPlanReview | null>(null);
  const [aiPlanStatus, setAiPlanStatus] = useState<string | null>(null);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalShapes, setTotalShapes] = useState(0);

  const [sendCommand, setSendCommand] =
    useState<((command: PlayerCommand) => void) | null>(null);

  const handlePlaybackChange = useCallback((playing: boolean) => {
    setIsPlaying(playing);
  }, []);

  const handleSelectionChange = useCallback((id: string | null) => {
    setSelectedObjectId(id);
    if (id === null) setSelectedProperties(null);
  }, []);

  const handlePropertiesChange = useCallback((
    properties: PreviewObjectProperties | null
  ) => {
    setSelectedProperties(properties);
  }, []);

  const handlePropertyEdit = useCallback((
    changes: PreviewObjectPropertyChanges
  ) => {
    if (selectedObjectId === null) return;
    setPropertyEdit((previous) => ({
      revision: (previous?.revision ?? 0) + 1,
      objectId: selectedObjectId,
      changes,
    }));
  }, [selectedObjectId]);

  const handleSceneChange = useCallback((objects: readonly VisualObject[]) => {
    setSceneObjects(objects);
  }, []);

  const issueSceneCommand = useCallback((
    next: SceneEditorAction
  ) => {
    setSceneCommand((previous) => ({
      ...next,
      revision: (previous?.revision ?? 0) + 1,
    }));
  }, []);

  const handleAddObject = useCallback((shape: ShapeType) => {
    issueSceneCommand({ type: "add", shape });
  }, [issueSceneCommand]);

  const handleSelectObject = useCallback((objectId: string) => {
    issueSceneCommand({ type: "select", objectId });
  }, [issueSceneCommand]);

  const handleDeleteObject = useCallback((objectId: string) => {
    issueSceneCommand({ type: "delete", objectId });
  }, [issueSceneCommand]);

  const handleMoveObject = useCallback((objectId: string, index: number) => {
    issueSceneCommand({ type: "move", objectId, index });
  }, [issueSceneCommand]);

  /** A click or explicit file selection is the only way to request persistence. */
  const issuePersistenceCommand = useCallback((
    action: ScenePersistenceAction
  ) => {
    setPersistenceCommand((previous) => ({
      ...action,
      revision: (previous?.revision ?? 0) + 1,
    }));
  }, []);

  const handleSaveScene = useCallback(() => {
    issuePersistenceCommand({ type: "save" });
  }, [issuePersistenceCommand]);

  const handleOpenScene = useCallback(() => {
    issuePersistenceCommand({ type: "open" });
  }, [issuePersistenceCommand]);

  const handleExportScene = useCallback(() => {
    issuePersistenceCommand({ type: "export" });
  }, [issuePersistenceCommand]);

  const handleImportScene = useCallback((json: string) => {
    issuePersistenceCommand({ type: "import", json });
  }, [issuePersistenceCommand]);

  const handlePersistenceStatus = useCallback((message: string) => {
    setPersistenceStatus(message);
  }, []);

  const handleSavedSceneChange = useCallback((saved: boolean) => {
    setHasSavedScene(saved);
  }, []);

  const handleTimelineChange = useCallback((
    nextTimeline: SceneTimeline,
    nextPlayback: TimelinePlaybackState
  ) => {
    setSceneTimeline(nextTimeline);
    setTimelinePlayback(nextPlayback);
  }, []);

  const handleTimelineStatus = useCallback((message: string) => {
    setTimelineStatus(message);
  }, []);

  const issueTimelineCommand = useCallback((action: SceneTimelineAction) => {
    setTimelineCommand((previous) => ({
      ...action,
      revision: (previous?.revision ?? 0) + 1,
    }));
  }, []);

  const handleRecordKeyframe = useCallback((easing: EasingType) => {
    if (selectedObjectId === null) return;
    issueTimelineCommand({
      type: "record", objectId: selectedObjectId, easing,
    });
  }, [selectedObjectId, issueTimelineCommand]);

  const handleDeleteKeyframe = useCallback(() => {
    if (selectedObjectId === null) return;
    issueTimelineCommand({ type: "delete", objectId: selectedObjectId });
  }, [selectedObjectId, issueTimelineCommand]);

  const handleSeekTimeline = useCallback((timeMs: number) => {
    issueTimelineCommand({ type: "seek", timeMs });
  }, [issueTimelineCommand]);

  const handlePlayTimeline = useCallback(() => {
    issueTimelineCommand({ type: "play" });
  }, [issueTimelineCommand]);

  const handlePauseTimeline = useCallback(() => {
    issueTimelineCommand({ type: "pause" });
  }, [issueTimelineCommand]);

  const handleResetTimeline = useCallback(() => {
    issueTimelineCommand({ type: "reset" });
  }, [issueTimelineCommand]);

  const handleSequenceChange = useCallback((
    nextSequence: SceneSequence,
    nextPlayback: TimelinePlaybackState
  ) => {
    setSceneSequence(nextSequence);
    setSequencePlayback(nextPlayback);
  }, []);

  const handleSequenceStatus = useCallback((status: string) => {
    setSequenceStatus(status);
  }, []);

  const issueSequenceCommand = useCallback((action: SceneSequenceAction) => {
    setSequenceCommand((previous) => ({
      ...action,
      revision: (previous?.revision ?? 0) + 1,
    }));
  }, []);

  const handleAddSequenceClip = useCallback((draft: Omit<SequenceClip, "id">) => {
    issueSequenceCommand({ type: "add", draft });
  }, [issueSequenceCommand]);

  const handleUpdateSequenceClip = useCallback((
    clipId: string, changes: Partial<Omit<SequenceClip, "id">>
  ) => {
    issueSequenceCommand({ type: "update", clipId, changes });
  }, [issueSequenceCommand]);

  const handleDeleteSequenceClip = useCallback((clipId: string) => {
    issueSequenceCommand({ type: "delete", clipId });
  }, [issueSequenceCommand]);

  const handleSeekSequence = useCallback((timeMs: number) => {
    issueSequenceCommand({ type: "seek", timeMs });
  }, [issueSequenceCommand]);

  const handlePlaySequence = useCallback(() => {
    issueSequenceCommand({ type: "play" });
  }, [issueSequenceCommand]);

  const handlePauseSequence = useCallback(() => {
    issueSequenceCommand({ type: "pause" });
  }, [issueSequenceCommand]);

  const handleResetSequence = useCallback(() => {
    issueSequenceCommand({ type: "reset" });
  }, [issueSequenceCommand]);

  const handleRunTextCommands = useCallback((script: string) => {
    setTextCommandRequest((previous) => ({
      revision: (previous?.revision ?? 0) + 1,
      script,
    }));
    setTextCommandStatus(null);
  }, []);

  const handleTextCommandStatus = useCallback((message: string) => {
    setTextCommandStatus(message);
  }, []);

  const issueAiPlanCommand = useCallback((action: AiPlanAction) => {
    setAiPlanCommand((previous) => ({
      ...action,
      revision: (previous?.revision ?? 0) + 1,
    }));
  }, []);

  const handlePreviewAiPlan = useCallback((response: string) => {
    setAiProposal(null);
    setAiPlanStatus(null);
    issueAiPlanCommand({ type: "preview", response });
  }, [issueAiPlanCommand]);

  const handleApproveAiPlan = useCallback(() => {
    issueAiPlanCommand({ type: "approve" });
  }, [issueAiPlanCommand]);

  const handleGenerateAiPlan = useCallback((prompt: string) => {
    setAiProposal(null);
    setAiPlanStatus(null);
    issueAiPlanCommand({ type: "generate", prompt });
  }, [issueAiPlanCommand]);

  const handleCancelAiPlan = useCallback(() => {
    issueAiPlanCommand({ type: "cancel" });
  }, [issueAiPlanCommand]);

  const handleDiscardAiPlan = useCallback(() => {
    issueAiPlanCommand({ type: "discard" });
  }, [issueAiPlanCommand]);

  const handleAiPlanPreview = useCallback((proposal: AiPlanReview | null) => {
    setAiProposal(proposal);
  }, []);

  const handleAiPlanStatus = useCallback((message: string) => {
    setAiPlanStatus(message);
  }, []);

  const handleShapeChange = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  const handleTotalShapesChange = useCallback((total: number) => {
    setTotalShapes(total);
  }, []);

  const handleRegisterCommand = useCallback(
    (handler: (command: PlayerCommand) => void) => {
      setSendCommand(() => handler);
    },
    []
  );

  const switchPreview = useCallback((next: PreviewMode) => {
    if (next === activePreview) return;
    setActivePreview(next);
    setIsPlaying(false);
    setCurrentIndex(0);
    setTotalShapes(0);
    setSendCommand(null);
    setSelectedObjectId(null);
    setSelectedProperties(null);
    setPropertyEdit(null);
    setSceneObjects([]);
    setSceneCommand(null);
    setPersistenceCommand(null);
    setPersistenceStatus(null);
    setHasSavedScene(false);
    setSceneTimeline(createSceneTimeline(4000));
    setTimelinePlayback(createTimelinePlaybackState(createSceneTimeline(4000)));
    setTimelineCommand(null);
    setTimelineStatus(null);
    setSceneSequence(createSceneSequence(4000));
    setSequencePlayback(createTimelinePlaybackState(createSceneTimeline(4000)));
    setSequenceCommand(null);
    setSequenceStatus(null);
    setSelectedSequenceClipId(null);
    setTextCommandRequest(null);
    setTextCommandStatus(null);
    setAiPlanCommand(null);
    setAiProposal(null);
    setAiPlanStatus(null);
    setAiGenerating(false);
  }, [activePreview]);

  const earthPosition = earthMoved
    ? { x: 0.56, y: 0.35 }
    : { x: 0.72, y: 0.53 };

  const progress =
    totalShapes > 0
      ? ((currentIndex + 1) / totalShapes) * 100
      : 0;

  const command = useCallback(
    (type: PlayerCommand["type"]) => {
      sendCommand?.({ type });
    },
    [sendCommand]
  );
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (activePreview !== "morph") return;

      // Avoid triggering shortcuts while typing in an input.
      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }

      switch (event.code) {
        case "Space":
          event.preventDefault();
          command(isPlaying ? "pause" : "play");
          break;

        case "ArrowLeft":
          event.preventDefault();

          if (currentIndex > 0) {
            command("previous");
          }
          break;

        case "ArrowRight":
          event.preventDefault();

          if (currentIndex < totalShapes - 1) {
            command("next");
          }
          break;

        case "Home":
          event.preventDefault();
          command("first");
          break;

        case "End":
          event.preventDefault();
          command("last");
          break;

        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePreview, command, currentIndex, isPlaying, totalShapes]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white">
      {activePreview === "morph" ? (
        <DotCanvas
          onPlaybackChange={handlePlaybackChange}
          onShapeChange={handleShapeChange}
          onTotalShapesChange={handleTotalShapesChange}
          onRegisterCommand={handleRegisterCommand}
        />
      ) : activePreview === "objects" ? (
        <SolarSystemCanvas
          earthPosition={earthPosition}
          onSelectionChange={handleSelectionChange}
          onPropertiesChange={handlePropertiesChange}
          propertyEdit={propertyEdit}
          onSceneChange={handleSceneChange}
          sceneCommand={sceneCommand}
          persistenceCommand={persistenceCommand}
          onPersistenceStatus={handlePersistenceStatus}
          onSavedSceneChange={handleSavedSceneChange}
          timelineCommand={timelineCommand}
          onTimelineChange={handleTimelineChange}
          onTimelineStatus={handleTimelineStatus}
          sequenceCommand={sequenceCommand}
          onSequenceChange={handleSequenceChange}
          onSequenceStatus={handleSequenceStatus}
          onSequenceSelectionChange={setSelectedSequenceClipId}
          textCommandRequest={textCommandRequest}
          onTextCommandStatus={handleTextCommandStatus}
          aiPlanCommand={aiPlanCommand}
          onAiPlanPreview={handleAiPlanPreview}
          onAiPlanStatus={handleAiPlanStatus}
          onAiPlanGeneratingChange={setAiGenerating}
        />
      ) : (
        <InfographicLivePreview />
      )}

      {activePreview === "objects" && (
        <aside className="absolute left-4 top-24 z-10 flex max-h-[calc(100vh-10rem)] w-[min(88vw,290px)] flex-col gap-5 overflow-y-auto rounded-2xl border border-white/15 bg-black/85 p-4 text-white shadow-xl backdrop-blur-md sm:left-6">
          <TextCommandPanel
            onRun={handleRunTextCommands}
            status={textCommandStatus}
          />
          <div className="border-t border-white/15 pt-4">
            <AiProposalPanel
              onPreview={handlePreviewAiPlan}
              onApprove={handleApproveAiPlan}
              onDiscard={handleDiscardAiPlan}
              onGenerate={handleGenerateAiPlan}
              onCancel={handleCancelAiPlan}
              generating={aiGenerating}
              proposal={aiProposal}
              status={aiPlanStatus}
            />
          </div>
          <div className="border-t border-white/15 pt-4">
            <ObjectCreationToolbar onAdd={handleAddObject} />
          </div>
          <div className="border-t border-white/15 pt-4">
            <SceneObjectList
              objects={sceneObjects}
              selectedObjectId={selectedObjectId}
              onSelect={handleSelectObject}
              onDelete={handleDeleteObject}
              onMove={handleMoveObject}
            />
          </div>
          <div className="border-t border-white/15 pt-4">
            <SceneTimelinePanel
              timeline={sceneTimeline}
              timeMs={timelinePlayback.timeMs}
              playing={timelinePlayback.playing}
              selectedObjectId={selectedObjectId}
              status={timelineStatus}
              onRecord={handleRecordKeyframe}
              onDelete={handleDeleteKeyframe}
              onSeek={handleSeekTimeline}
              onPlay={handlePlayTimeline}
              onPause={handlePauseTimeline}
              onReset={handleResetTimeline}
            />
          </div>
          <div className="border-t border-white/15 pt-4">
            <SceneSequencePanel
              sequence={sceneSequence}
              timeline={sceneTimeline}
              objects={sceneObjects}
              selectedObjectId={selectedObjectId}
              selectedClipId={selectedSequenceClipId}
              onSelectClip={setSelectedSequenceClipId}
              timeMs={sequencePlayback.timeMs}
              playing={sequencePlayback.playing}
              status={sequenceStatus}
              onAdd={handleAddSequenceClip}
              onUpdate={handleUpdateSequenceClip}
              onDelete={handleDeleteSequenceClip}
              onSeek={handleSeekSequence}
              onPlay={handlePlaySequence}
              onPause={handlePauseSequence}
              onReset={handleResetSequence}
            />
          </div>
          <div className="border-t border-white/15 pt-4">
            <ScenePersistencePanel
              onSave={handleSaveScene}
              onOpen={handleOpenScene}
              onExport={handleExportScene}
              onImport={handleImportScene}
              hasSavedScene={hasSavedScene}
              status={persistenceStatus}
            />
          </div>
        </aside>
      )}

      {activePreview === "objects" && (
        <ObjectPropertiesPanel
          properties={selectedProperties}
          onChange={handlePropertyEdit}
        />
      )}

      <nav
        aria-label="DOT preview mode"
        className="absolute left-1/2 top-6 z-20 flex w-[min(96vw,620px)] -translate-x-1/2 flex-wrap justify-center gap-2 rounded-2xl border border-white/15 bg-black/75 p-2 shadow-xl backdrop-blur-md"
      >
        <button
          type="button"
          aria-pressed={activePreview === "morph"}
          onClick={() => switchPreview("morph")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${activePreview === "morph" ? "bg-blue-600 text-white" : "text-white/70 hover:bg-white/10"}`}
        >
          Shape Morph
        </button>
        <button
          type="button"
          aria-pressed={activePreview === "objects"}
          onClick={() => switchPreview("objects")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${activePreview === "objects" ? "bg-blue-600 text-white" : "text-white/70 hover:bg-white/10"}`}
        >
          Sun &amp; Earth
        </button>
        <button
          type="button"
          aria-pressed={activePreview === "infographic"}
          onClick={() => switchPreview("infographic")}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${activePreview === "infographic" ? "bg-blue-600 text-white" : "text-white/70 hover:bg-white/10"}`}
        >
          Infographic Demo
        </button>
      </nav>

      {activePreview === "morph" ? (
      <section className="absolute bottom-6 left-1/2 z-10 w-[min(92%,560px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-black/75 p-4 shadow-xl backdrop-blur-md">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">DOT AI</h1>
            <p className="text-sm text-white/60">
              Shape Morph Demo
            </p>
          </div>

          <div className="text-right">
            <p className="text-sm font-medium text-white">
              {["Circle", "Square", "Line", "Triangle"][currentIndex] ??
                "Unknown shape"}
            </p>
            <p className="text-xs text-white/50">
              {totalShapes > 0 ? currentIndex + 1 : 0} / {totalShapes}
            </p>
          </div>
        </div>

        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-blue-500 transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="First shape"
            disabled={currentIndex === 0}
            onClick={() => command("first")}
            className="rounded-lg px-3 py-2 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            |&lt;
          </button>

          <button
            type="button"
            aria-label="Previous shape"
            disabled={currentIndex === 0}
            onClick={() => command("previous")}
            className="rounded-lg px-3 py-2 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            &lt;
          </button>

          <button
            type="button"
            aria-label={isPlaying ? "Pause playback" : "Start playback"}
            onClick={() => command(isPlaying ? "pause" : "play")}
            className="min-w-24 rounded-lg bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500"
          >
            {isPlaying ? "Pause" : "Play"}
          </button>

          <button
            type="button"
            aria-label="Next shape"
            disabled={currentIndex >= totalShapes - 1}
            onClick={() => command("next")}
            className="rounded-lg px-3 py-2 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            &gt;
          </button>

          <button
            type="button"
            aria-label="Last shape"
            disabled={currentIndex >= totalShapes - 1}
            onClick={() => command("last")}
            className="rounded-lg px-3 py-2 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
          >
            &gt;|
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-white/40">
          Space: Play/Pause · ← →: Navigate · Home/End: First/Last
        </p>
      </section>
      ) : activePreview === "objects" ? (
        <section className="absolute bottom-6 left-1/2 z-10 w-[min(92%,560px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-black/75 p-4 shadow-xl backdrop-blur-md">
          <div className="mb-4">
            <h1 className="text-lg font-semibold">DOT AI</h1>
            <p className="text-sm text-white/60">Multi-Object Scene Preview</p>
            <p className="mt-1 text-xs text-white/70" aria-live="polite">
              {selectedObjectId === null
                ? "No object selected"
                : `Selected: ${selectedObjectId === "sun" ? "Sun" : selectedObjectId === "earth" ? "Earth" : selectedObjectId}`}
            </p>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3">
              <p className="font-medium text-amber-300">Sun</p>
              <p className="text-white/60">64 independent dots</p>
            </div>
            <div className="rounded-xl border border-blue-400/20 bg-blue-400/5 p-3">
              <p className="font-medium text-blue-300">Earth</p>
              <p className="text-white/60">36 independent dots</p>
            </div>
          </div>

          <button
            type="button"
            aria-label={earthMoved ? "Return Earth to start" : "Move Earth"}
            onClick={() => setEarthMoved((moved) => !moved)}
            disabled={!sceneObjects.some((object) => object.id === "earth")}
            className="w-full rounded-lg bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-35"
          >
            {earthMoved ? "Return Earth" : "Move Earth"}
          </button>
          <p className="mt-3 text-center text-xs text-white/50">
            Select and drag Sun or Earth with your mouse, pen, or touch.
            Click empty canvas to clear selection. The Move Earth button still works.
          </p>
        </section>
      ) : null}
    </main>
  );
}