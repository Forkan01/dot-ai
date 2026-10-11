import { DOT_RADIUS, MORPH_SPEED, } from "@/config/dot";

export interface Dot {
    id: number;

    x: number;
    y: number;

    targetX: number;
    targetY: number;

    radius: number;
    opacity: number;
}

export function createDots(
    count: number,
    width: number,
    height: number
): Dot[] {
    const dots: Dot[] = [];

    for (let i = 0; i < count; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;

        dots.push({
            id: i,

            x,
            y,

            targetX: x,
            targetY: y,

            radius: DOT_RADIUS,
            opacity: 1,
        });
    }

    return dots;
}
export function updateDots(
    dots: Dot[],
    deltaTime: number
) {
    const frameFactor = deltaTime / 16.67;

    for (const dot of dots) {
        dot.x +=
            (dot.targetX - dot.x) *
            MORPH_SPEED *
            frameFactor;

        dot.y +=
            (dot.targetY - dot.y) *
            MORPH_SPEED *
            frameFactor;
    }
}
export function setTargets(
    dots: Dot[],
    targets: { x: number; y: number }[]
) {
    const count = Math.min(dots.length, targets.length);

    for (let i = 0; i < count; i++) {
        dots[i].targetX = targets[i].x;
        dots[i].targetY = targets[i].y;
    }
}

export function createRandomTargets(
    count: number,
    width: number,
    height: number
): { x: number; y: number }[] {
    const targets: { x: number; y: number }[] = [];

    for (let i = 0; i < count; i++) {
        targets.push({
            x: Math.random() * width,
            y: Math.random() * height,
        });
    }

    return targets;
}
/**
 * Particle generators require a non-negative, finite integer count.
 * Zero is valid and produces an empty target array.
 */
function assertValidParticleCount(count: number): void {
    if (!Number.isSafeInteger(count) || count < 0) {
        throw new RangeError(
            "Particle count must be a non-negative safe integer"
        );
    }
}

export function createCircleTargets(
    count: number,
    centerX: number,
    centerY: number,
    radius: number
): { x: number; y: number }[] {
    assertValidParticleCount(count);
    const targets: { x: number; y: number }[] = [];

    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;

        targets.push({
            x: centerX + Math.cos(angle) * radius,
            y: centerY + Math.sin(angle) * radius,
        });
    }

    return targets;
}
interface Point {
    x: number;
    y: number;
}

/**
 * Sample a closed polygon at equal arc-length intervals, starting at
 * vertices[0] and following the supplied vertex order.
 */
function sampleClosedPerimeter(
    vertices: readonly Point[],
    count: number
): Point[] {
    if (count <= 0 || vertices.length === 0) {
        return [];
    }

    const lengths = vertices.map((point, index) => {
        const next = vertices[(index + 1) % vertices.length];
        return Math.hypot(next.x - point.x, next.y - point.y);
    });
    const perimeter = lengths.reduce((sum, length) => sum + length, 0);

    if (perimeter === 0) {
        return Array.from({ length: count }, () => ({ ...vertices[0] }));
    }

    const targets: Point[] = [];
    let edgeIndex = 0;
    let edgeStartDistance = 0;

    for (let i = 0; i < count; i++) {
        const distance = (i * perimeter) / count;

        while (
            edgeIndex < lengths.length - 1 &&
            distance >= edgeStartDistance + lengths[edgeIndex]
        ) {
            edgeStartDistance += lengths[edgeIndex];
            edgeIndex++;
        }

        const start = vertices[edgeIndex];
        const end = vertices[(edgeIndex + 1) % vertices.length];
        const edgeLength = lengths[edgeIndex];
        const t = edgeLength === 0
            ? 0
            : (distance - edgeStartDistance) / edgeLength;

        targets.push({
            x: start.x + (end.x - start.x) * t,
            y: start.y + (end.y - start.y) * t,
        });
    }

    return targets;
}

export function createSquareTargets(
    count: number,
    centerX: number,
    centerY: number,
    size: number
): { x: number; y: number }[] {
    assertValidParticleCount(count);
    const half = size / 2;
    return sampleClosedPerimeter([
        { x: centerX - half, y: centerY - half },
        { x: centerX + half, y: centerY - half },
        { x: centerX + half, y: centerY + half },
        { x: centerX - half, y: centerY + half },
    ], count);
}

export function morphTo(
    dots: Dot[],
    targets: { x: number; y: number }[]
) {
    setTargets(dots, targets);
}

export function createLineTargets(
    count: number,
    startX: number,
    startY: number,
    endX: number,
    endY: number
): { x: number; y: number }[] {
    assertValidParticleCount(count);
    const targets: { x: number; y: number }[] = [];

    for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0 : i / (count - 1);

        targets.push({
            x: startX + (endX - startX) * t,
            y: startY + (endY - startY) * t,
        });
    }

    return targets;
}
export function createTriangleTargets(
    count: number,
    centerX: number,
    centerY: number,
    size: number
): { x: number; y: number }[] {
    assertValidParticleCount(count);
    const height = size * Math.sqrt(3) / 2;

    return sampleClosedPerimeter([
        { x: centerX, y: centerY - (2 / 3) * height },
        { x: centerX - size / 2, y: centerY + (1 / 3) * height },
        { x: centerX + size / 2, y: centerY + (1 / 3) * height },
    ], count);
}

export type ShapeType =
    | "dot"
    | "circle"
    | "square"
    | "line"
    | "triangle";

export function createShapeTargets(
    shape: ShapeType,
    count: number,
    width: number,
    height: number
): { x: number; y: number }[] {
    if (
        !Number.isFinite(width) || width <= 0 ||
        !Number.isFinite(height) || height <= 0
    ) {
        throw new RangeError("Canvas dimensions must be finite and positive");
    }

    // Preserve the original 800x600 layout and scale uniformly by the
    // limiting dimension. All shapes stay centered without distortion.
    const designWidth = 800;
    const designHeight = 600;
    const scale = Math.min(width / designWidth, height / designHeight);
    const centerX = width / 2;
    const centerY = height / 2;

    switch (shape) {
        case "dot":
            // A semantic Dot is a single center point, never a circular
            // perimeter sampled with one particle.
            assertValidParticleCount(count);
            if (count > 1) {
                throw new RangeError("A Dot primitive may contain at most one particle");
            }
            return count === 0 ? [] : [{ x: centerX, y: centerY }];

        case "circle":
            return createCircleTargets(
                count,
                centerX,
                centerY,
                150 * scale
            );

        case "square":
            return createSquareTargets(
                count,
                centerX,
                centerY,
                300 * scale
            );

        case "line":
            return createLineTargets(
                count,
                centerX - 240 * scale,
                centerY,
                centerX + 240 * scale,
                centerY
            );

        case "triangle":
            return createTriangleTargets(
                count,
                centerX,
                centerY,
                300 * scale
            );
    }
}
