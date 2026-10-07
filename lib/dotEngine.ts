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
export function createCircleTargets(
    count: number,
    centerX: number,
    centerY: number,
    radius: number
): { x: number; y: number }[] {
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
export function createSquareTargets(
    count: number,
    centerX: number,
    centerY: number,
    size: number
): { x: number; y: number }[] {
    const targets: { x: number; y: number }[] = [];

    const half = size / 2;

    for (let i = 0; i < count; i++) {
        const side = i % 4;
        const position = Math.floor(i / 4);

        const pointsPerSide = Math.ceil(count / 4);
        const t = position / pointsPerSide;

        let x = centerX;
        let y = centerY;

        if (side === 0) {
            x = centerX - half + t * size;
            y = centerY - half;
        } else if (side === 1) {
            x = centerX + half;
            y = centerY - half + t * size;
        } else if (side === 2) {
            x = centerX + half - t * size;
            y = centerY + half;
        } else {
            x = centerX - half;
            y = centerY + half - t * size;
        }

        targets.push({ x, y });
    }

    return targets;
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
    const targets: { x: number; y: number }[] = [];

    const height = size * Math.sqrt(3) / 2;

    const points = [
        {
            x: centerX,
            y: centerY - (2 / 3) * height,
        },
        {
            x: centerX - size / 2,
            y: centerY + (1 / 3) * height,
        },
        {
            x: centerX + size / 2,
            y: centerY + (1 / 3) * height,
        },
    ];

    for (let i = 0; i < count; i++) {
        const side = i % 3;
        const position = Math.floor(i / 3);

        const pointsPerSide = Math.ceil(count / 3);
        const t = position / pointsPerSide;

        const start = points[side];
        const end = points[(side + 1) % 3];

        targets.push({
            x: start.x + (end.x - start.x) * t,
            y: start.y + (end.y - start.y) * t,
        });
    }

    return targets;
}
export type ShapeType =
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
    const centerX = width / 2;
    const centerY = height / 2;

    switch (shape) {
        case "circle":
            return createCircleTargets(
                count,
                centerX,
                centerY,
                150
            );

        case "square":
            return createSquareTargets(
                count,
                centerX,
                centerY,
                300
            );

        case "line":
            return createLineTargets(
                count,
                width * 0.2,
                centerY,
                width * 0.8,
                centerY
            );

        case "triangle":
            return createTriangleTargets(
                count,
                centerX,
                centerY,
                300
            );
    }
}