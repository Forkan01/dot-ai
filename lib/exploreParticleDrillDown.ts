import type { CanvasPoint } from "@/lib/objectInteraction";
import type { Dot } from "@/lib/dotEngine";
import type { ExploreLessonV1 } from "@/lib/exploreLessonContract";
import type { ExploreTeachingSequenceV1 } from "@/lib/exploreTeachingSequence";
import type { ExploreViewpointSetV1 } from "@/lib/exploreViewpointContract";
import type { SceneDotGroup } from "@/lib/multiObjectScenes";
import { createVisualObject, getDotPrimitiveRadius, type VisualObject } from "@/lib/visualObjects";
import { createExploreGuidedInspectionIntent } from "@/lib/exploreGuidedInspection";
import {
  STUDENT_VIEWPORT_MAX_ZOOM,
  STUDENT_VIEWPORT_MIN_ZOOM,
} from "@/lib/studentCanvasViewport";

export interface ExploreParticleDrillDownCueV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly tolerancePx: 12;
  readonly maxDots: 8192;
}

export interface ExploreParticleSnapshotV1 {
  readonly lessonId: string;
  readonly stepId: string;
  readonly objectId: string;
  readonly dotId: number;
  readonly x: number;
  readonly y: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly radius: number;
  readonly opacity: number;
  readonly groupDotCount: number;
}

const CUE_KEYS = ["lessonId","stepId","objectId","tolerancePx","maxDots"] as const;
const SAFE_ID = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

function validateCue(cue: ExploreParticleDrillDownCueV1): ExploreParticleDrillDownCueV1 {
  if (!cue || typeof cue !== "object" || Array.isArray(cue)) {
    throw new RangeError("Expected authored DOT particle inspection cue");
  }
  const entry = cue as unknown as Record<string,unknown>;
  if (Object.keys(entry).length !== CUE_KEYS.length ||
      Object.keys(entry).some(k=>!CUE_KEYS.includes(k as typeof CUE_KEYS[number])) ||
      typeof entry.lessonId !== "string" ||
      typeof entry.stepId !== "string" ||
      typeof entry.objectId !== "string" ||
      !SAFE_ID.test(entry.lessonId) ||
      !SAFE_ID.test(entry.stepId) ||
      !SAFE_ID.test(entry.objectId) ||
      entry.tolerancePx !== 12 || entry.maxDots !== 8192) {
    throw new RangeError("Invalid or forged DOT particle inspection cue");
  }
  return {
    lessonId:entry.lessonId,stepId:entry.stepId,objectId:entry.objectId,
    tolerancePx:12,maxDots:8192,
  };
}

function positiveFinite(value: number): boolean {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function createExploreParticleDrillDownCue(
  sequence: ExploreTeachingSequenceV1,
  lesson: ExploreLessonV1,
  viewpoints: ExploreViewpointSetV1,
  liveObjects: readonly VisualObject[],
  stepIndex: number,
  width: number,
  height: number
): ExploreParticleDrillDownCueV1 | null {
  const intent=createExploreGuidedInspectionIntent(
    sequence,lesson,viewpoints,liveObjects,stepIndex,width,height
  );
  if(intent===null) return null;
  return {
    lessonId:intent.lessonId,stepId:intent.stepId,objectId:intent.objectId,
    tolerancePx:12,maxDots:8192,
  };
}

/**
 * Nearest stable dot within its rendered radius + 12 screen pixels.
 * Pointer must already be mapped through the accepted inverse camera.
 * All returned fields are a detached click-time snapshot.
 */
export function pickExploreLiveParticle(
  cue: ExploreParticleDrillDownCueV1,
  object: VisualObject,
  group: Readonly<Pick<SceneDotGroup, "objectId">> & {
    readonly dots: readonly Readonly<Dot>[];
  },
  point: CanvasPoint,
  width: number,
  height: number,
  cameraZoom: number
): ExploreParticleSnapshotV1 | null {
  const trusted=validateCue(cue);
  if(!object || typeof object !== "object" || Array.isArray(object)) {
    throw new RangeError("Invalid live visual object");
  }
  const actual=createVisualObject(object);
  if(actual.id !== trusted.objectId) {
    throw new RangeError("Inspected object ID does not match authored cue");
  }
  if(!positiveFinite(width) || !positiveFinite(height) ||
     !positiveFinite(cameraZoom) ||
     cameraZoom < STUDENT_VIEWPORT_MIN_ZOOM ||
     cameraZoom > STUDENT_VIEWPORT_MAX_ZOOM ||
     !point || typeof point !== "object" || Array.isArray(point) ||
     !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError("Invalid canvas dimensions, camera or pointer");
  }
  if(!group || typeof group !== "object" || Array.isArray(group) ||
     group.objectId!==trusted.objectId ||
     !Array.isArray(group.dots) || group.dots.length>trusted.maxDots) {
    throw new RangeError("Invalid or unowned DOT particle group");
  }
  const seenIds=new Set<number>();
  const seenDots=new Set<object>();
  let best: {dot:Readonly<Dot>;radius:number;distanceSq:number}|null=null;
  const glyphRadius=actual.shape==="dot" ?
    getDotPrimitiveRadius(actual.scale,width,height) : null;
  for(const dot of group.dots){
    if(!dot || typeof dot!=="object" || Array.isArray(dot) ||
      seenDots.has(dot) || !Number.isSafeInteger(dot.id) || dot.id<0 ||
      seenIds.has(dot.id) ||
      !Number.isFinite(dot.x) || !Number.isFinite(dot.y) ||
      !Number.isFinite(dot.targetX) || !Number.isFinite(dot.targetY) ||
      !Number.isFinite(dot.radius) || dot.radius<0 ||
      !Number.isFinite(dot.opacity) || dot.opacity<0 || dot.opacity>1){
      throw new RangeError("Invalid live particle ID, position, ownership or radius");
    }
    seenIds.add(dot.id);
    seenDots.add(dot);
    const radius=glyphRadius??dot.radius;
    const dx=dot.x-point.x,dy=dot.y-point.y;
    const distanceSq=dx*dx+dy*dy;
    if(!Number.isFinite(distanceSq))throw new RangeError("Overflowed particle distance");
    const tolerance=radius+trusted.tolerancePx/cameraZoom;
    if(distanceSq<=tolerance*tolerance &&
       (best===null || distanceSq<best.distanceSq ||
        (distanceSq===best.distanceSq && dot.id<best.dot.id))){
      best={dot,radius,distanceSq};
    }
  }
  if(best===null)return null;
  const {dot,radius}=best;
  return {
    lessonId:trusted.lessonId,stepId:trusted.stepId,objectId:trusted.objectId,
    dotId:dot.id,x:dot.x,y:dot.y,targetX:dot.targetX,targetY:dot.targetY,
    radius,opacity:dot.opacity,groupDotCount:group.dots.length,
  };
}
