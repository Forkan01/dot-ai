import {
  resampleDotStroke,
  type DotFidelityDot,
  type DotFidelityMode,
  type DotFidelityStroke,
  type DotPathRole,
  type Point,
} from "@/lib/dotVisualFidelity";

/**
 * E4-B3C-AH: versioned, provider-independent semantic recipe V1.
 * Strictly typed, validated geometry; no HTML, SVG snippets, scripts,
 * credentials, AI calls, persistence or modifications to older DOT scenes.
 *
 * All point coordinates are local to this recipe's viewport.
 * Paths are authored INDEPENDENTLY to prevent accidental connecting lines.
 */
export type AhCategory = "space" | "biology" | "computing" | "other";
export type AhGeometry =
  | { readonly kind: "polyline"; readonly points: readonly Point[]; readonly closed: boolean }
  | { readonly kind: "bezier"; readonly from: Point; readonly control1: Point; readonly control2: Point; readonly to: Point }
  | { readonly kind: "ellipse"; readonly cx: number; readonly cy: number; readonly rx: number; readonly ry: number };

export interface AhRecipePath {
  readonly id: string;
  readonly role: DotPathRole;
  readonly geometry: AhGeometry;
  readonly fillHint?: boolean;
}
export interface AhRecipePart {
  readonly id: string;
  readonly label: string;
  readonly meaning: string;
  readonly color: string;
  readonly paths: readonly AhRecipePath[];
}
export interface AhSemanticRecipeV1 {
  readonly format: "dot-semantic-visual-recipe";
  readonly version: 1;
  readonly id: string;
  readonly label: string;
  readonly category: AhCategory;
  readonly description: string;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly parts: readonly AhRecipePart[];
}
export interface AhCompiledPath {
  readonly id: string;
  readonly role: DotPathRole;
  readonly closed: boolean;
  readonly points: readonly Point[];
  readonly color: string;
  readonly fillHint: boolean;
}
export interface AhCompiledPart {
  readonly id: string;
  readonly label: string;
  readonly meaning: string;
  readonly color: string;
  readonly strokes: readonly AhCompiledPath[];
  readonly dots: readonly DotFidelityDot[];
  readonly fillRegions: readonly (readonly Point[])[];
}
export interface AhCompiledRecipe {
  readonly format: "dot-semantic-visual-preview";
  readonly version: 1;
  readonly recipeId: string;
  readonly label: string;
  readonly description: string;
  readonly category: AhCategory;
  readonly mode: DotFidelityMode;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly parts: readonly AhCompiledPart[];
  readonly dotCount: number;
  readonly strokeOpacity: number;
  readonly dotRadius: number;
  readonly synthetic: true;
  readonly readOnly: true;
  readonly providerRequests: 0;
  readonly sceneMutations: 0;
}

const ID = /^[a-z][a-z0-9-]{0,47}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const ROLES = ["contour", "structure", "detail"] as const;
const CATEGORIES = ["space", "biology", "computing", "other"] as const;
const MODES = ["skeleton", "dot-stroke", "dot-illustration"] as const;
const MAX_TOTAL_DOTS = 3600;

function record(value: unknown, required: readonly string[],
  optional: readonly string[] = []): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) {
    throw new RangeError("AH expected plain recipe records");
  }
  const props = Object.getOwnPropertyDescriptors(value);
  const allowed = new Set([...required, ...optional]);
  for (const [key, descriptor] of Object.entries(props)) {
    if (!allowed.has(key) || !Object.hasOwn(descriptor, "value")) {
      throw new RangeError("AH unknown or getter-backed recipe property");
    }
  }
  if (required.some(key => !Object.hasOwn(props, key))) {
    throw new RangeError("AH missing recipe field");
  }
  return value as Record<string, unknown>;
}
function array(value: unknown, min: number, max: number): readonly unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype ||
      value.length < min || value.length > max) {
    throw new RangeError("AH invalid recipe collection");
  }
  const descriptors = Object.getOwnPropertyDescriptors(value);
  for (let i=0; i<value.length; i++) {
    const descriptor = descriptors[String(i)];
    if (!descriptor || !Object.hasOwn(descriptor, "value")) {
      throw new RangeError("AH getter-backed or sparse recipe collection");
    }
  }
  return value;
}
function number(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) ||
      value < min || value > max) {
    throw new RangeError("AH invalid finite geometry coordinate");
  }
  return value;
}
function id(value: unknown): string {
  if (typeof value !== "string" || !ID.test(value)) {
    throw new RangeError("AH invalid semantic identifier");
  }
  return value;
}
function label(value: unknown): string {
  if (typeof value !== "string" || value.trim() !== value ||
      value.length < 2 || value.length > 160 ||
      /[<>{}\u0000-\u001f\u007f]/.test(value)) {
    throw new RangeError("AH unsafe semantic label");
  }
  return value;
}
function point(value: unknown, width: number, height: number): Point {
  const v=record(value, ["x","y"]);
  return { x:number(v.x,0,width), y:number(v.y,0,height) };
}
function validateGeometry(v: unknown, width: number, height: number): AhGeometry {
  const base=record(v,["kind"],
    ["points","closed","from","control1","control2","to","cx","cy","rx","ry"]);
  if (base.kind === "polyline") {
    record(v,["kind","points","closed"]);
    if (typeof base.closed !== "boolean") throw new RangeError("AH invalid path closure");
    const pts=array(base.points,base.closed ? 3 : 2,64)
      .map(q=>point(q,width,height));
    return { kind:"polyline", points:pts, closed:base.closed };
  }
  if (base.kind === "bezier") {
    record(v,["kind","from","control1","control2","to"]);
    return {
      kind:"bezier",
      from:point(base.from,width,height),
      control1:point(base.control1,width,height),
      control2:point(base.control2,width,height),
      to:point(base.to,width,height),
    };
  }
  if (base.kind === "ellipse") {
    record(v,["kind","cx","cy","rx","ry"]);
    const cx=number(base.cx,0,width),cy=number(base.cy,0,height);
    const rx=number(base.rx,2,Math.min(width,200));
    const ry=number(base.ry,2,Math.min(height,200));
    if (cx-rx<0 || cy-ry<0 || cx+rx>width || cy+ry>height) {
      throw new RangeError("AH ellipse exceeds viewport");
    }
    return {kind:"ellipse",cx,cy,rx,ry};
  }
  throw new RangeError("AH unsupported geometry command");
}

/** Validates and returns a detached, serializable, narrowly specified recipe. */
export function validateAhSemanticRecipe(input: unknown): AhSemanticRecipeV1 {
  const root=record(input, [
    "format","version","id","label","category","description","viewport","parts",
  ]);
  if (root.format !== "dot-semantic-visual-recipe" || root.version !== 1 ||
      !CATEGORIES.includes(root.category as AhCategory)) {
    throw new RangeError("AH unsupported visual recipe format");
  }
  const bounds=record(root.viewport, ["width","height"]);
  const width=number(bounds.width,160,640);
  const height=number(bounds.height,160,480);
  const allPartIds=new Set<string>();
  let pathCount=0;
  const parts=array(root.parts,1,16).map(raw => {
    const p=record(raw,["id","label","meaning","color","paths"]);
    const partId=id(p.id);
    if (allPartIds.has(partId))throw new RangeError("AH duplicate semantic part");
    allPartIds.add(partId);
    if (typeof p.color!=="string" || !COLOR.test(p.color)) {
      throw new RangeError("AH color must be a literal hex RGB value");
    }
    const seen=new Set<string>();
    const paths=array(p.paths,1,48).map(rawPath => {
      const x=record(rawPath,["id","role","geometry"],["fillHint"]);
      const pathId=id(x.id);
      if (seen.has(pathId))throw new RangeError("AH duplicate local path");
      seen.add(pathId);
      if (!ROLES.includes(x.role as DotPathRole)) {
        throw new RangeError("AH unsupported path role");
      }
      if (x.fillHint!==undefined && typeof x.fillHint!=="boolean") {
        throw new RangeError("AH fill hint must be boolean");
      }
      const geometry=validateGeometry(x.geometry,width,height);
      if (x.fillHint &&
          geometry.kind !== "ellipse" &&
          !(geometry.kind === "polyline" && geometry.closed)) {
        throw new RangeError("AH fill requires closed semantic contour");
      }
      return {
        id:pathId,role:x.role as DotPathRole,geometry,
        ...(x.fillHint === undefined ? {} : {fillHint:x.fillHint}),
      };
    });
    pathCount+=paths.length;
    return {
      id:partId,label:label(p.label),meaning:label(p.meaning),
      color:p.color,paths,
    };
  });
  if(pathCount>120)throw new RangeError("AH scene path budget exceeded");
  return {
    format:"dot-semantic-visual-recipe",version:1,
    id:id(root.id),label:label(root.label),
    category:root.category as AhCategory,
    description:label(root.description),
    viewport:{width,height},parts,
  };
}
function geometryStroke(x: AhRecipePath): DotFidelityStroke {
  const shape=x.geometry;
  if(shape.kind==="polyline") {
    return {id:x.id,role:x.role,closed:shape.closed,points:shape.points};
  }
  if(shape.kind==="ellipse") {
    return {id:x.id,role:x.role,closed:true,
      points:Array.from({length:96},(_,i)=>{
        const a=2*Math.PI*i/96;
        return {x:shape.cx+shape.rx*Math.cos(a),
          y:shape.cy+shape.ry*Math.sin(a)};
      }),
    };
  }
  return {id:x.id,role:x.role,closed:false,
    points:Array.from({length:49},(_,i)=>{
      const t=i/48,u=1-t;
      return {
        x:u**3*shape.from.x+3*u*u*t*shape.control1.x+
          3*u*t*t*shape.control2.x+t**3*shape.to.x,
        y:u**3*shape.from.y+3*u*u*t*shape.control1.y+
          3*u*t*t*shape.control2.y+t**3*shape.to.y,
      };
    }),
  };
}
function inside(q: Point, polygon: readonly Point[]): boolean {
  let result=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const a=polygon[i],b=polygon[j];
    if((a.y>q.y)!==(b.y>q.y) &&
      q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x)result=!result;
  }
  return result;
}
function fillDots(strokes: readonly AhCompiledPath[],
  budget=100): DotFidelityDot[] {
  const output:DotFidelityDot[]=[];
  const filling=strokes.filter(s=>s.fillHint&&s.closed);
  for(const region of filling) {
    const xs=region.points.map(q=>q.x),ys=region.points.map(q=>q.y);
    const minX=Math.min(...xs),maxX=Math.max(...xs),
      minY=Math.min(...ys),maxY=Math.max(...ys);
    for(let y=minY+9;y<maxY-4;y+=9) {
      for(let x=minX+9;x<maxX-4;x+=9) {
        const q={x,y};
        if(inside(q,region.points))output.push({...q,role:"fill"});
        if(output.length>=budget)return output;
      }
    }
  }
  return output;
}
const SPACING: Readonly<Record<DotFidelityMode,number>> = {
  skeleton:16,
  "dot-stroke":8,
  "dot-illustration":4.2,
};

/**
 * Compiles declarative recipe into DOT dots and safe optional strokes.
 * Reuses AG's actual arc-length resampler; never emits untrusted SVG markup.
 */
export function compileAhSemanticRecipe(
  input: unknown, mode: DotFidelityMode
): AhCompiledRecipe {
  if(!MODES.includes(mode))throw new RangeError("AH unsupported fidelity");
  const recipe=validateAhSemanticRecipe(input);
  let dotCount=0;
  const parts=recipe.parts.map(part=>{
    const paths=part.paths.filter(path =>
      mode==="dot-illustration"||path.role!=="detail");
    const strokes:AhCompiledPath[]=paths.map(path=>{
      const s=geometryStroke(path);
      return {...s,color:part.color,fillHint:path.fillHint===true};
    });
    const dots:DotFidelityDot[]=strokes.flatMap(stroke=>
      resampleDotStroke(stroke,SPACING[mode]).map(q=>({
        x:q.x,y:q.y,
        role:stroke.role==="contour" ? "outline" as const : stroke.role,
      }))
    );
    if(mode==="dot-illustration")dots.push(...fillDots(strokes));
    dotCount+=dots.length;
    if(dotCount>MAX_TOTAL_DOTS) {
      throw new RangeError("AH total object dot budget exceeded");
    }
    return {
      id:part.id,label:part.label,meaning:part.meaning,color:part.color,
      strokes:mode==="skeleton" ? [] : strokes,
      dots,
      fillRegions:mode==="dot-illustration"
        ? strokes.filter(s=>s.fillHint&&s.closed).map(s=>s.points):[],
    };
  });
  return {
    format:"dot-semantic-visual-preview",version:1,
    recipeId:recipe.id,label:recipe.label,description:recipe.description,
    category:recipe.category,mode,viewport:recipe.viewport,
    parts,dotCount,
    strokeOpacity:mode==="skeleton"?0:mode==="dot-stroke"?.15:.3,
    dotRadius:mode==="skeleton"?2.5:mode==="dot-stroke"?2:1.45,
    synthetic:true,readOnly:true,providerRequests:0,sceneMutations:0,
  };
}
