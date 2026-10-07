import {
    createShapeTargets,
    morphTo,
    updateDots,
    Dot,
} from "@/lib/dotEngine";

import { Scene } from "@/types/scene";

export function applySceneShape(
    dots: Dot[],
    scene: Scene,
    shapeIndex: number,
    width: number,
    height: number
) {
    const shape = scene.shapes[shapeIndex];

    if (!shape) return;

    const targets = createShapeTargets(
        shape,
        dots.length,
        width,
        height
    );

    morphTo(dots, targets);
}

export function updateDotAnimation(
    dots: Dot[],
    deltaTime: number
) {
    updateDots(dots, deltaTime);
}

export function getNextShapeIndex(
    currentIndex: number,
    scene: Scene
): number {
    if (scene.shapes.length === 0) {
        return 0;
    }

    return (currentIndex + 1) % scene.shapes.length;
}

export function advanceScene(
    currentIndex: number,
    scene: Scene
): number {
    return getNextShapeIndex(currentIndex, scene);
}

export class ScenePlayer {
    private scene: Scene;
    private shapeIndex: number = 0;
    private timer: number | null = null;

    constructor(scene: Scene) {
        this.scene = scene;
    }

    getCurrentShapeIndex(): number {
        return this.shapeIndex;
    }

    current(): number {
        return this.shapeIndex;
    }
    total(): number {
        return this.scene.shapes.length;
    }

    next(): number {
        this.shapeIndex = advanceScene(
            this.shapeIndex,
            this.scene
        );

        return this.shapeIndex;
    }

    reset(): number {
        this.shapeIndex = 0;

        return this.shapeIndex;
    }

    start(callback: (shapeIndex: number) => void) {
        this.reset();

        callback(this.shapeIndex);

        this.play(callback);
    }

    play(callback: (shapeIndex: number) => void) {
        if (this.timer !== null) {
            return;
        }

        this.timer = window.setInterval(() => {
            const nextIndex = this.next();

            callback(nextIndex);
        }, this.scene.duration);
    }

    pause() {
        if (this.timer === null) {
            return;
        }

        window.clearInterval(this.timer);

        this.timer = null;
    }

    destroy() {
        this.pause();
    }
}