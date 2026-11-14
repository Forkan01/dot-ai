import {
  dotCreateMesh2D, dotMeshBuffers2D, dotSampleMeshParticles,
  dotValidateMesh2D,
  type DotIndexedMesh2D, type DotMeshPrimitive2D, type DotVec2,
} from "@/lib/dotMeshGeometry";

/** Core engine scene data, independent of DOT AI, Gemini, or any renderer. */
export interface DotHybridMeshPartSpec {
  readonly id: string;
  readonly objectId: string;
  readonly shape: DotMeshPrimitive2D;
  readonly color: string;
  readonly dotColor: string;
  readonly alpha: number;
  readonly particles: number;
  readonly layer: number;
}
export interface DotHybridMeshObjectSpec {
  readonly id: string;
  readonly label: string;
  /** World-space pivot shared by every mesh and particle of this object. */
  readonly pivot: DotVec2;
}
export interface DotHybridMeshSceneSpec {
  readonly objects: readonly DotHybridMeshObjectSpec[];
  readonly parts: readonly DotHybridMeshPartSpec[];
}
export interface DotHybridMeshPart {
  readonly id: string;
  readonly objectId: string;
  readonly mesh: DotIndexedMesh2D;
  readonly color: string;
  readonly dotColor: string;
  readonly alpha: number;
  readonly dots: readonly DotVec2[];
  readonly layer: number;
}
export interface DotHybridMeshScene {
  readonly objects: readonly DotHybridMeshObjectSpec[];
  readonly parts: readonly DotHybridMeshPart[];
  readonly bounds: {
    readonly minX: number; readonly maxX: number;
    readonly minY: number; readonly maxY: number;
  };
  readonly particleCount: number;
  readonly triangleCount: number;
  readonly readOnly: true;
  readonly providerRequests: 0;
}
const SAFE_ID = /^[a-z][a-z0-9-]{0,47}$/;
const HEX = /^#[\da-f]{6}$/i;
const validateId = (value: string) => {
  if (typeof value !== "string" || !SAFE_ID.test(value)) {
    throw new RangeError("DOT mesh scene requires stable semantic IDs");
  }
};
const validateColor = (color: string) => {
  if (typeof color !== "string" || !HEX.test(color)) {
    throw new RangeError("DOT mesh material must be a literal #RRGGBB color");
  }
};
/**
 * Layered object geometry and derived particles are compiled separately.
 * No AI-generated JavaScript / arbitrary shader source is ever executed.
 */
export function compileDotHybridMeshScene(spec: DotHybridMeshSceneSpec): DotHybridMeshScene {
  if (!spec || !Array.isArray(spec.objects) || !Array.isArray(spec.parts) ||
      spec.objects.length < 1 || spec.objects.length > 16 ||
      spec.parts.length < 1 || spec.parts.length > 72) {
    throw new RangeError("DOT hybrid mesh scene exceeds object/part budget");
  }
  const objectIds = new Set<string>();
  const objects = spec.objects.map(obj => {
    validateId(obj.id);
    if (objectIds.has(obj.id) || obj.label.length < 2 || obj.label.length > 64 ||
        /[<>{}\u0000-\u001f\u007f]/.test(obj.label) ||
        !Number.isFinite(obj.pivot.x) || !Number.isFinite(obj.pivot.y) ||
        obj.pivot.x < 0 || obj.pivot.x > 480 ||
        obj.pivot.y < 0 || obj.pivot.y > 360) {
      throw new RangeError("DOT mesh object identity/pivot invalid");
    }
    objectIds.add(obj.id);
    return {id:obj.id,label:obj.label,pivot:{...obj.pivot}};
  });
  const partIds = new Set<string>();
  let particleCount=0,triangleCount=0;
  const parts: DotHybridMeshPart[] = spec.parts.map(part => {
    validateId(part.id);
    if (partIds.has(part.id) || !objectIds.has(part.objectId)) {
      throw new RangeError("DOT mesh part references an unknown object or duplicate ID");
    }
    partIds.add(part.id);
    validateColor(part.color);validateColor(part.dotColor);
    if (!Number.isFinite(part.alpha)||part.alpha<0||part.alpha>1||
        !Number.isSafeInteger(part.layer)||part.layer<0||part.layer>20||
        !Number.isSafeInteger(part.particles)||part.particles<0||part.particles>500) {
      throw new RangeError("DOT mesh material/layer/particle budget exceeded");
    }
    const mesh=dotCreateMesh2D(part.shape);
    dotValidateMesh2D(mesh);
    triangleCount+=mesh.indices.length/3;
    particleCount+=part.particles;
    if (triangleCount>7000||particleCount>2600) {
      throw new RangeError("DOT hybrid mesh scene exceeds geometry/particle budget");
    }
    return {
      id:part.id,objectId:part.objectId,
      mesh,color:part.color,dotColor:part.dotColor,alpha:part.alpha,
      dots:dotSampleMeshParticles(mesh,part.particles),layer:part.layer,
    };
  });
  const vertices=parts.flatMap(part=>part.mesh.vertices);
  const minX=Math.min(...vertices.map(v=>v.x));
  const maxX=Math.max(...vertices.map(v=>v.x));
  const minY=Math.min(...vertices.map(v=>v.y));
  const maxY=Math.max(...vertices.map(v=>v.y));
  return {
    objects,parts:parts.sort((a,b)=>a.layer-b.layer),
    bounds: {
      minX:Math.max(0,minX-12),maxX:Math.min(480,maxX+12),
      minY:Math.max(0,minY-12),maxY:Math.min(360,maxY+12),
    },
    particleCount,triangleCount,readOnly:true,providerRequests:0,
  };
}
/** Uniform GPU-friendly data interface, without adopting WebGPU yet. */
export function dotHybridSceneBuffers(
  scene: DotHybridMeshScene,
): readonly { readonly id:string; readonly objectId:string;
  readonly positions:Float32Array; readonly indices:Uint32Array }[] {
  return scene.parts.map(part=>({
    id:part.id,objectId:part.objectId,...dotMeshBuffers2D(part.mesh),
  }));
}
export interface DotHybridObjectPose {
  readonly dx:number; readonly dy:number; readonly rotation:number;
}
export type DotHybridPoseProvider = (
  objectId:string, elapsedMs:number,
)=>DotHybridObjectPose;
export const STATIC_DOT_HYBRID_POSE:DotHybridObjectPose = {
  dx:0,dy:0,rotation:0,
};
