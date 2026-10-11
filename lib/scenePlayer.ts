import {
    createShapeTargets,
    morphTo,
    updateDots,
    type Dot,
    type ShapeType,
} from "@/lib/dotEngine";
import { matchDotsToTargets } from "@/lib/particleMatching";
import {
    createVisualObjectTargets,
    type VisualObject,
} from "@/lib/visualObjects";

import type {
    Scene,
    ScenePlayerState,
} from "@/types/scene";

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

    // Assign each generated target exactly once using current dot positions.
    // Dot order, identity and appearance remain unchanged.
    const matchedTargets = matchDotsToTargets(dots, targets);
    morphTo(dots, matchedTargets);
}

/**
 * Assign particle targets for a semantic visual object using the same optimal
 * matching as legacy shape scenes. Positions only change when the caller
 * advances a DotTransition; dot identities and visual properties are preserved.
 */
export function applyVisualObject(
    dots: Dot[],
    object: VisualObject,
    width: number,
    height: number
): void {
    const targets = createVisualObjectTargets(
        object,
        dots.length,
        width,
        height
    );

    const matchedTargets = matchDotsToTargets(dots, targets);
    morphTo(dots, matchedTargets);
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
    private timer: ReturnType<typeof setInterval> | null = null;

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
        if (this.hasNext()) {
            this.shapeIndex += 1;
        }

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
        if (this.timer !== null || this.scene.shapes.length === 0) {
            return;
        }

        this.timer = globalThis.setInterval(() => {
            if (this.isLast()) {
                this.shapeIndex = 0;
            } else {
                this.shapeIndex += 1;
            }

            callback(this.shapeIndex);
        }, this.scene.duration);
    }

    pause() {
        if (this.timer === null) {
            return;
        }

        globalThis.clearInterval(this.timer);

        this.timer = null;
    }

    destroy() {
        this.pause();
    }

    hasNext(): boolean {
        return (
            this.shapeIndex <
            this.scene.shapes.length - 1
        );
    }

    hasPrevious(): boolean {
        return this.shapeIndex > 0;
    }

    previous(): number {
        if (this.hasPrevious()) {
            this.shapeIndex -= 1;
        }

        return this.shapeIndex;
    }
    goTo(index: number): number {
        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= this.scene.shapes.length
        ) {
            return this.shapeIndex;
        }

        this.shapeIndex = index;

        return this.shapeIndex;
    }
    isFirst(): boolean {
        return this.shapeIndex === 0;
    }
    isLast(): boolean {
        return (
            this.shapeIndex ===
            this.scene.shapes.length - 1
        );
    }
    goToFirst(): number {
        return this.goTo(0);
    }
    goToLast(): number {
        const lastIndex = this.scene.shapes.length - 1;

        if (lastIndex < 0) {
            return this.shapeIndex;
        }

        return this.goTo(lastIndex);
    }
    getCurrentShape(): ShapeType | undefined {
        return this.scene.shapes[this.shapeIndex];
    }
    getProgress(): number {
        const totalShapes = this.total();

        if (totalShapes === 0) {
            return 0;
        }

        return (
            (this.shapeIndex + 1) / totalShapes
        ) * 100;
    }
    getState(): ScenePlayerState {
        const currentShape = this.getCurrentShape();

        return {
            currentIndex: this.current(),
            totalShapes: this.total(),
            currentShape,
            progress: this.getProgress(),
            isFirst: this.isFirst(),
            isLast: this.isLast(),
            isPlaying: this.isPlaying(),
        };
    }
    isPlaying(): boolean {
        return this.timer !== null;
    }
    togglePlayback(
        callback: (shapeIndex: number) => void
    ): void {
        if (this.isPlaying()) {
            this.pause();
        } else {
            this.play(callback);
        }
    }
    stop(): number {
        this.pause();
        return this.reset();
    }
    setScene(scene: Scene): void {
        this.pause();

        this.scene = scene;
        this.shapeIndex = 0;
    }
    getScene(): Scene {
        return this.scene;
    }
    getSceneName(): string {
        return this.scene.name;
    }
    getDuration(): number {
        return this.scene.duration;
    }
    getShapeCount(): number {
        return this.scene.shapes.length;
    }
    getShapeAt(index: number): ShapeType | undefined {
        return this.scene.shapes[index];
    }
}