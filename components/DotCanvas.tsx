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

export default function DotCanvas() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const scenePlayer = new ScenePlayer(shapeMorphScene);

        if (!canvas) return;

        const ctx = canvas.getContext("2d");

        if (!ctx) return;

        let dots: Dot[] = [];
        let animationFrameId: number;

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

        const animate = () => {
            updateDotAnimation(dots);

            drawDots();

            animationFrameId =
                requestAnimationFrame(animate);
        };

        resizeCanvas();

        animate();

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

            cancelAnimationFrame(
                animationFrameId
            );

            scenePlayer.destroy();
        };
    }, []);

    return <canvas ref={canvasRef} />;
}