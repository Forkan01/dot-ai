/**
 * DOT Engine G1 — provider-independent 2D indexed MESH geometry kernel.
 *
 * Solid surfaces are genuine triangle meshes (including a real hole in an
 * annulus), not particle-filled outlines. Mesh topology, semantic identity
 * and DOT particle sampling stay separate so a future WebGPU/3D backend can
 * consume the same validated source descriptions.
 *
 * All coordinates use the current DOT 480x360 design space in G1.
 */
export interface DotVec2 { readonly x: number; readonly y: number }
export interface DotIndexedMesh2D {
  readonly vertices: readonly DotVec2[];
  /** Triplets of vertex indices, real triangles rather than stroke paths. */
  readonly indices: readonly number[];
  /** Optional recognizable boundaries; a wheel has outer AND inner loops. */
  readonly contours: readonly (readonly DotVec2[])[];
}
export interface DotMeshBuffers2D {
  readonly positions: Float32Array;
  readonly indices: Uint32Array;
}
export type DotMeshPrimitive2D =
  | { readonly type: "disk"; readonly center: DotVec2; readonly radius: number; readonly segments?: number }
  | { readonly type: "annulus"; readonly center: DotVec2; readonly outerRadius: number; readonly innerRadius: number; readonly segments?: number }
  | { readonly type: "rectangle"; readonly center: DotVec2; readonly width: number; readonly height: number; readonly angle?: number }
  | { readonly type: "capsule"; readonly from: DotVec2; readonly to: DotVec2; readonly thickness: number; readonly segments?: number }
  | { readonly type: "bezier-ribbon"; readonly points: readonly [DotVec2,DotVec2,DotVec2,DotVec2]; readonly thickness: number; readonly segments?: number }
  | { readonly type: "gear-ring"; readonly center: DotVec2; readonly teeth: number; readonly module: number; readonly boreRadius: number; readonly phase?: number }
  | { readonly type: "arc-ribbon"; readonly center: DotVec2; readonly radius: number; readonly thickness: number; readonly startAngle: number; readonly sweepAngle: number; readonly segments?: number }
  | { readonly type: "polygon"; readonly points: readonly DotVec2[] };

const EPS = 1e-7;
const finite = (value: number, name: string) => {
  if (!Number.isFinite(value)) throw new RangeError("DOT mesh " + name + " must be finite");
  return value;
};
const point = (p: DotVec2): DotVec2 => ({
  x: finite(p.x, "x"), y: finite(p.y, "y"),
});
const range = (v: number, name: string, min: number, max: number) => {
  finite(v, name);
  if (v < min || v > max) throw new RangeError("DOT mesh " + name + " outside bounded range");
  return v;
};
const segments = (value: number | undefined, fallback: number) => {
  const n = value ?? fallback;
  if (!Number.isInteger(n) || n < 12 || n > 128) {
    throw new RangeError("DOT mesh segments must be 12..128");
  }
  return n;
};
const cross = (a: DotVec2, b: DotVec2, c: DotVec2) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const squareDistance = (a: DotVec2, b: DotVec2) =>
  (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export function dotPolygonSignedArea(vertices: readonly DotVec2[]): number {
  let twice = 0;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i], b = vertices[(i + 1) % vertices.length];
    twice += a.x * b.y - b.x * a.y;
  }
  return twice / 2;
}
function onSegment(a: DotVec2, b: DotVec2, p: DotVec2): boolean {
  return Math.abs(cross(a, b, p)) <= EPS &&
    p.x >= Math.min(a.x, b.x) - EPS && p.x <= Math.max(a.x, b.x) + EPS &&
    p.y >= Math.min(a.y, b.y) - EPS && p.y <= Math.max(a.y, b.y) + EPS;
}
function intersects(a: DotVec2, b: DotVec2, c: DotVec2, d: DotVec2): boolean {
  const abC = cross(a, b, c), abD = cross(a, b, d);
  const cdA = cross(c, d, a), cdB = cross(c, d, b);
  if (((abC > EPS && abD < -EPS) || (abC < -EPS && abD > EPS)) &&
      ((cdA > EPS && cdB < -EPS) || (cdA < -EPS && cdB > EPS))) return true;
  return (Math.abs(abC) <= EPS && onSegment(a, b, c)) ||
    (Math.abs(abD) <= EPS && onSegment(a, b, d)) ||
    (Math.abs(cdA) <= EPS && onSegment(c, d, a)) ||
    (Math.abs(cdB) <= EPS && onSegment(c, d, b));
}
function validateLoop(input: readonly DotVec2[]): DotVec2[] {
  if (!Array.isArray(input) || input.length < 3 || input.length > 128) {
    throw new RangeError("DOT polygon needs 3..128 vertices");
  }
  const vertices = input.map(point);
  for (let i = 0; i < vertices.length; i++) {
    if (squareDistance(vertices[i], vertices[(i + 1) % vertices.length]) < EPS) {
      throw new RangeError("DOT polygon has duplicate/degenerate adjacent vertices");
    }
  }
  if (Math.abs(dotPolygonSignedArea(vertices)) <= EPS) {
    throw new RangeError("DOT polygon is degenerate");
  }
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i], b = vertices[(i + 1) % vertices.length];
    for (let j = i + 1; j < vertices.length; j++) {
      if (j === i || j === (i + 1) % vertices.length ||
          (j + 1) % vertices.length === i) continue;
      if (intersects(a, b, vertices[j], vertices[(j + 1) % vertices.length])) {
        throw new RangeError("DOT polygon has self-intersecting edges");
      }
    }
  }
  return vertices;
}
function inTriangle(p: DotVec2, a: DotVec2, b: DotVec2, c: DotVec2, direction: number): boolean {
  return direction * cross(a, b, p) >= -EPS &&
    direction * cross(b, c, p) >= -EPS &&
    direction * cross(c, a, p) >= -EPS;
}
/** True concave-polygon triangulation (ear clipping), not a triangle fan. */
export function dotTriangulatePolygon(input: readonly DotVec2[]): DotIndexedMesh2D {
  const vertices = validateLoop(input);
  const orientation = Math.sign(dotPolygonSignedArea(vertices));
  const remaining = vertices.map((_, i) => i);
  const indices: number[] = [];
  for (let guard = 0; remaining.length > 3 && guard < 128 * 128; guard++) {
    let clipped = false;
    for (let k = 0; k < remaining.length; k++) {
      const ia = remaining[(k - 1 + remaining.length) % remaining.length];
      const ib = remaining[k];
      const ic = remaining[(k + 1) % remaining.length];
      const a = vertices[ia], b = vertices[ib], c = vertices[ic];
      if (orientation * cross(a, b, c) <= EPS) continue;
      if (remaining.some(i =>
        i !== ia && i !== ib && i !== ic &&
        inTriangle(vertices[i], a, b, c, orientation))) continue;
      indices.push(ia, ib, ic);
      remaining.splice(k, 1);
      clipped = true;
      break;
    }
    if (!clipped) throw new RangeError("DOT polygon cannot be triangulated safely");
  }
  if (remaining.length !== 3) throw new RangeError("DOT polygon triangulation failed");
  indices.push(...remaining);
  return { vertices, indices, contours: [vertices] };
}

function radial(center: DotVec2, radius: number, count: number): DotVec2[] {
  return Array.from({length:count}, (_, i) => {
    const a = i * 2 * Math.PI / count;
    return { x: center.x + radius * Math.cos(a),
      y: center.y + radius * Math.sin(a) };
  });
}
function disk(centerInput: DotVec2, radiusInput: number, count: number): DotIndexedMesh2D {
  const center = point(centerInput);
  const radius = range(radiusInput, "disk radius", .5, 150);
  const outer = radial(center, radius, count);
  const vertices = [center, ...outer];
  const indices: number[] = [];
  for (let i = 0; i < count; i++) {
    indices.push(0, i + 1, (i + 1) % count + 1);
  }
  return { vertices, indices, contours: [outer] };
}
function annulus(centerInput: DotVec2, outerInput: number, innerInput: number, count: number): DotIndexedMesh2D {
  const center = point(centerInput);
  const outerRadius = range(outerInput, "outer radius", 2, 150);
  const innerRadius = range(innerInput, "inner radius", .5, outerRadius - .5);
  const outside = radial(center, outerRadius, count);
  const inside = radial(center, innerRadius, count);
  const vertices: DotVec2[] = [];
  for (let i = 0; i < count; i++) vertices.push(outside[i], inside[i]);
  const indices: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2, b = (i * 2 + 2) % (count * 2);
    indices.push(a, b, a + 1, a + 1, b, (b + 1) % (count * 2));
  }
  return { vertices, indices, contours: [outside, inside] };
}
function rectangle(centerInput: DotVec2, width: number, height: number, angle: number): DotIndexedMesh2D {
  const c = point(centerInput);
  range(width, "rectangle width", 1, 280);
  range(height, "rectangle height", 1, 220);
  range(angle, "rectangle angle", -360, 360);
  const cos = Math.cos(angle * Math.PI / 180);
  const sin = Math.sin(angle * Math.PI / 180);
  const corners = [
    {x:-width/2,y:-height/2}, {x:width/2,y:-height/2},
    {x:width/2,y:height/2}, {x:-width/2,y:height/2},
  ].map(q=>({
    x:c.x + q.x*cos - q.y*sin,
    y:c.y + q.x*sin + q.y*cos,
  }));
  return {vertices:corners,indices:[0,1,2,0,2,3],contours:[corners]};
}
function capsule(fromInput: DotVec2, toInput: DotVec2, thickness: number, count: number): DotIndexedMesh2D {
  const from = point(fromInput), to = point(toInput);
  range(thickness, "capsule thickness", 1, 38);
  const dx = to.x - from.x, dy = to.y - from.y;
  if (Math.hypot(dx, dy) < .5) throw new RangeError("DOT capsule requires separated endpoints");
  const theta = Math.atan2(dy, dx);
  const r = thickness / 2;
  const half = Math.max(6, Math.floor(count / 2));
  const contour: DotVec2[] = [];
  for (let i = 0; i <= half; i++) {
    const a = theta + Math.PI/2 - i*Math.PI/half;
    contour.push({x:to.x + r*Math.cos(a), y:to.y + r*Math.sin(a)});
  }
  for (let i = 0; i <= half; i++) {
    const a = theta - Math.PI/2 - i*Math.PI/half;
    contour.push({x:from.x + r*Math.cos(a), y:from.y + r*Math.sin(a)});
  }
  return dotTriangulatePolygon(contour);
}
/**
 * G2 — smooth cubic Bezier thick curve, compiled into genuine indexed mesh
 * triangles. No canvas stroke or arbitrary model-supplied vertices.
 * Centerline / tangent are analytic; the mesh remains independently
 * renderable and its actual bounding contour is carried with the surface.
 */
export function dotBezierRibbonMesh2D(
  controls: readonly [DotVec2,DotVec2,DotVec2,DotVec2],
  thickness: number,
  count = 48,
): DotIndexedMesh2D {
  if (!Array.isArray(controls) || controls.length !== 4) {
    throw new RangeError("DOT Bezier ribbon requires exactly four control points");
  }
  const [a,b,c,d] = controls.map(point);
  range(thickness,"ribbon thickness",.5,28);
  const n=segments(count,48);
  if (Math.hypot(d.x-a.x,d.y-a.y) < 1) {
    throw new RangeError("DOT ribbon endpoints must be separated");
  }
  const center = (t:number):DotVec2 => {
    const u=1-t;
    return {
      x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,
      y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y,
    };
  };
  const tangent = (t:number):DotVec2 => {
    const u=1-t;
    return {
      x:3*u*u*(b.x-a.x)+6*u*t*(c.x-b.x)+3*t*t*(d.x-c.x),
      y:3*u*u*(b.y-a.y)+6*u*t*(c.y-b.y)+3*t*t*(d.y-c.y),
    };
  };
  const vertices:DotVec2[]=[];
  const left:DotVec2[]=[];
  const right:DotVec2[]=[];
  for(let i=0;i<=n;i++) {
    const t=i/n, at=center(t);
    let dir=tangent(t);
    let length=Math.hypot(dir.x,dir.y);
    if(length<1e-7) {
      // End tangents may be zero for coincident controls; use a local
      // centered finite difference but never a synthetic arbitrary normal.
      const before=center(Math.max(0,t-1/n/2));
      const after=center(Math.min(1,t+1/n/2));
      dir={x:after.x-before.x,y:after.y-before.y};
      length=Math.hypot(dir.x,dir.y);
    }
    if(length<1e-7)throw new RangeError("DOT ribbon has degenerate tangent");
    const nx=-dir.y/length*thickness/2;
    const ny=dir.x/length*thickness/2;
    const l={x:at.x+nx,y:at.y+ny};
    const r={x:at.x-nx,y:at.y-ny};
    left.push(l);right.push(r);
    vertices.push(l,r);
  }
  const indices:number[]=[];
  for(let i=0;i<n;i++) {
    const v=i*2,w=(i+1)*2;
    indices.push(v,v+1,w,v+1,w+1,w);
    const area1=Math.abs(cross(vertices[v],vertices[v+1],vertices[w]))/2;
    const area2=Math.abs(cross(vertices[v+1],vertices[w+1],vertices[w]))/2;
    if(area1<1e-8 || area2<1e-8) {
      throw new RangeError("DOT ribbon has collapsed or folded triangles");
    }
  }
  const mesh={
    vertices,indices,
    contours:[[...left,...right.reverse()]],
  };
  dotValidateMesh2D(mesh);
  return mesh;
}

/**
 * G4 parametric schematic spur gear with a genuine center bore and exact
 * integer tooth count. The six-sample tooth profile is trapezoidal, NOT
 * an involute, and is not intended for manufacturing gear contact.
 */
export function dotGearRingMesh2D(
  centerInput:DotVec2, teeth:number, module:number,
  boreRadius:number, phase=0,
): DotIndexedMesh2D {
  const center=point(centerInput);
  if(!Number.isSafeInteger(teeth)||teeth<8||teeth>36){
    throw new RangeError("DOT gear teeth must be an integer in 8..36");
  }
  range(module,"gear module",1,4.5);
  range(phase,"gear phase",-Math.PI,Math.PI);
  const pitchRadius=module*teeth/2;
  const rootRadius=pitchRadius-1.25*module;
  const tipRadius=pitchRadius+module;
  range(boreRadius,"gear bore",1,rootRadius-module);
  if(tipRadius>145)throw new RangeError("DOT gear exceeds radius budget");
  const outer:DotVec2[]=[];
  const inner:DotVec2[]=[];
  // Each tooth: root -> flank -> tip -> tip -> flank -> root.
  const profile=[rootRadius,pitchRadius,tipRadius,tipRadius,pitchRadius,rootRadius];
  for(let i=0;i<teeth;i++){
    for(let k=0;k<profile.length;k++){
      const theta=phase+2*Math.PI*(i+k/profile.length)/teeth;
      const r=profile[k];
      outer.push({x:center.x+r*Math.cos(theta),
                  y:center.y+r*Math.sin(theta)});
      inner.push({x:center.x+boreRadius*Math.cos(theta),
                  y:center.y+boreRadius*Math.sin(theta)});
    }
  }
  const vertices:DotVec2[]=[];
  for(let i=0;i<outer.length;i++)vertices.push(outer[i],inner[i]);
  const indices:number[]=[];
  for(let i=0;i<outer.length;i++){
    const a=2*i,b=2*((i+1)%outer.length);
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  const mesh={vertices,indices,contours:[outer,inner]};
  dotValidateMesh2D(mesh);
  return mesh;
}

/**
 * Real indexed annular arc (used for cable around a pulley and curved
 * structural sectors). An incomplete arc is NOT a filled circular disk.
 */
export function dotArcRibbonMesh2D(
  centerInput:DotVec2, radius:number, thickness:number,
  startAngle:number, sweepAngle:number, count=32,
):DotIndexedMesh2D{
  const center=point(centerInput);
  range(radius,"arc radius",2,145);
  range(thickness,"arc thickness",.5,28);
  if(radius-thickness/2<=.25)throw new RangeError("DOT arc inner radius invalid");
  range(startAngle,"arc start angle",-Math.PI*2,Math.PI*2);
  range(sweepAngle,"arc sweep",.02,Math.PI*2-.001);
  const n=segments(count,32);
  const inside:DotVec2[]=[],outside:DotVec2[]=[];
  const vertices:DotVec2[]=[];
  const indices:number[]=[];
  for(let i=0;i<=n;i++){
    const a=startAngle+sweepAngle*i/n;
    const cosine=Math.cos(a),sine=Math.sin(a);
    const out={x:center.x+(radius+thickness/2)*cosine,
               y:center.y+(radius+thickness/2)*sine};
    const inner={x:center.x+(radius-thickness/2)*cosine,
                 y:center.y+(radius-thickness/2)*sine};
    outside.push(out);inside.push(inner);vertices.push(out,inner);
    if(i<n){
      const k=i*2;
      indices.push(k,k+2,k+1,k+1,k+2,k+3);
    }
  }
  const mesh={
    vertices,indices,
    contours:[[...outside,...inside.reverse()]],
  };
  dotValidateMesh2D(mesh);
  return mesh;
}

export function dotCreateMesh2D(shape: DotMeshPrimitive2D): DotIndexedMesh2D {
  switch(shape.type) {
    case "disk": return disk(shape.center, shape.radius, segments(shape.segments, 48));
    case "annulus": return annulus(shape.center, shape.outerRadius, shape.innerRadius, segments(shape.segments, 64));
    case "rectangle": return rectangle(shape.center, shape.width, shape.height, shape.angle ?? 0);
    case "capsule": return capsule(shape.from, shape.to, shape.thickness, segments(shape.segments, 32));
    case "bezier-ribbon": return dotBezierRibbonMesh2D(shape.points,shape.thickness,segments(shape.segments,48));
    case "gear-ring": return dotGearRingMesh2D(shape.center,shape.teeth,shape.module,shape.boreRadius,shape.phase??0);
    case "arc-ribbon": return dotArcRibbonMesh2D(shape.center,shape.radius,shape.thickness,shape.startAngle,shape.sweepAngle,segments(shape.segments,32));
    case "polygon": return dotTriangulatePolygon(shape.points);
  }
}
export function dotMeshArea(mesh: DotIndexedMesh2D): number {
  let area = 0;
  for (let i = 0; i < mesh.indices.length; i+=3) {
    const a = mesh.vertices[mesh.indices[i]];
    const b = mesh.vertices[mesh.indices[i+1]];
    const c = mesh.vertices[mesh.indices[i+2]];
    area += Math.abs(cross(a,b,c))/2;
  }
  return area;
}
export function dotValidateMesh2D(mesh: DotIndexedMesh2D, width=480, height=360): void {
  if (mesh.vertices.length<3 || mesh.vertices.length>1024 ||
      mesh.indices.length<3 || mesh.indices.length>6144 ||
      mesh.indices.length%3!==0) {
    throw new RangeError("DOT mesh vertex/triangle budget exceeded");
  }
  for(const v of mesh.vertices) {
    if (!Number.isFinite(v.x)||!Number.isFinite(v.y)||
        v.x<0||v.x>width||v.y<0||v.y>height) {
      throw new RangeError("DOT mesh coordinates leave the design space");
    }
  }
  for (const index of mesh.indices) {
    if (!Number.isSafeInteger(index) || index<0 || index>=mesh.vertices.length) {
      throw new RangeError("DOT mesh contains invalid triangle index");
    }
  }
  if (!Number.isFinite(dotMeshArea(mesh)) || dotMeshArea(mesh)<EPS) {
    throw new RangeError("DOT mesh has no actual surface area");
  }
  for(const contour of mesh.contours) {
    if (contour.length<3 || contour.some(q=>!Number.isFinite(q.x) || !Number.isFinite(q.y))) {
      throw new RangeError("DOT mesh contains invalid contour");
    }
  }
}
/** GPU-compatible buffer adapter; not an active WebGPU backend in G1. */
export function dotMeshBuffers2D(mesh: DotIndexedMesh2D): DotMeshBuffers2D {
  dotValidateMesh2D(mesh);
  return {
    positions: Float32Array.from(mesh.vertices.flatMap(v=>[v.x,v.y])),
    indices: Uint32Array.from(mesh.indices),
  };
}
/** Deterministic triangle-area sampling. Particles are NOT the geometry. */
export function dotSampleMeshParticles(mesh: DotIndexedMesh2D, count: number): readonly DotVec2[] {
  dotValidateMesh2D(mesh);
  if (!Number.isSafeInteger(count) || count<0 || count>2400) {
    throw new RangeError("DOT particle sample count exceeds budget");
  }
  if(count===0) return [];
  const areas: number[]=[];
  let total=0;
  for(let i=0;i<mesh.indices.length;i+=3){
    const a=mesh.vertices[mesh.indices[i]],b=mesh.vertices[mesh.indices[i+1]],c=mesh.vertices[mesh.indices[i+2]];
    total+=Math.abs(cross(a,b,c))/2;
    areas.push(total);
  }
  const samples: DotVec2[]=[];
  let k=0;
  for(let i=0;i<count;i++){
    const position=(i+.5)*total/count;
    while(k<areas.length-1 && position>areas[k])k++;
    const base=k*3;
    const a=mesh.vertices[mesh.indices[base]];
    const b=mesh.vertices[mesh.indices[base+1]];
    const c=mesh.vertices[mesh.indices[base+2]];
    const u=Math.sqrt(((i+1)*.75487766624669)%1);
    const v=((i+1)*.56984029099805)%1;
    samples.push({
      x:(1-u)*a.x + u*(1-v)*b.x + u*v*c.x,
      y:(1-u)*a.y + u*(1-v)*b.y + u*v*c.y,
    });
  }
  return samples;
}
