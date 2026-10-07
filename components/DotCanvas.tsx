"use client";

import { useEffect, useRef } from "react";
import { createDots, Dot } from "@/lib/dotEngine";
import {
    updateDotAnimation,
    applySceneShape,
    ScenePlayer,
} from "@/lib/scenePlayer";
import { shapeMorphScene } from "@/data/demos";
import { DOT_COUNT } from "@/config/dot";
import { MAX_DELTA_TIME, DEFAULT_DELTA_TIME, } from "@/config/animation";
import { createAnimationLoop } from "@/lib/animationLoop";

export default function DotCanvas() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const scenePlayer = new ScenePlayer(shapeMorphScene);

        if (!canvas) return;

        const ctx = canvas.getContext("2d");

        if (!ctx) return;

        let dots: Dot[] = [];

        const resizeCanvas = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;

            if (dots.length === 0) {
                dots = createDots(
                    DOT_COUNT,
                    canvas.width,
                    canvas.height
                );
            }

            applySceneShape(
                dots,
                shapeMorphScene,
                scenePlayer.getCurrentShapeIndex(),
                canvas.width,
                canvas.height
            );
        };

        const drawDots = () => {
            ctx.clearRect(
                0,
                0,
                canvas.width,
                canvas.height
            );

            for (const dot of dots) {
                ctx.beginPath();

                ctx.arc(
                    dot.x,
                    dot.y,
                    dot.radius,
                    0,
                    Math.PI * 2
                );

                ctx.globalAlpha = dot.opacity;

                ctx.fill();

                ctx.globalAlpha = 1;
            }
        };

        const animationLoop =
            createAnimationLoop(
                (deltaTime) => {
                    updateDotAnimation(
                        dots,
                        deltaTime
                    );
                },
                () => {
                    drawDots();
                }
            );

        resizeCanvas();

        animationLoop.start();

        scenePlayer.start((shapeIndex) => {
            applySceneShape(
                dots,
                shapeMorphScene,
                shapeIndex,
                canvas.width,
                canvas.height
            );
        });

        window.addEventListener(
            "resize",
            resizeCanvas
        );

        return () => {
            window.removeEventListener(
                "resize",
                resizeCanvas
            );

            animationLoop.stop();

            scenePlayer.destroy();
        };
    }, []);

    return <canvas ref={canvasRef} />;
}