import {
    DEFAULT_DELTA_TIME,
    MAX_DELTA_TIME,
} from "@/config/animation";

export function createAnimationLoop(
    update: (deltaTime: number) => void,
    render: () => void
) {
    let animationFrameId: number;
    let lastTime = 0;
    let isRunning = false;

    const animate = (currentTime: number) => {
        if (!isRunning) {
            return;
        }
        const rawDeltaTime =
            lastTime === 0
                ? DEFAULT_DELTA_TIME
                : currentTime - lastTime;

        lastTime = currentTime;

        const deltaTime = Math.min(
            rawDeltaTime,
            MAX_DELTA_TIME
        );

        update(deltaTime);
        render();

        animationFrameId =
            requestAnimationFrame(animate);
    };

    const start = () => {
        if (isRunning) {
            return;
        }

        isRunning = true;

        reset();

        animationFrameId =
            requestAnimationFrame(animate);
    };

    const stop = () => {
        if (!isRunning) {
            return;
        }

        isRunning = false;

        cancelAnimationFrame(
            animationFrameId
        );
    };

    const isActive = () => {
        return isRunning;
    };

    const reset = () => {
        lastTime = 0;
    };
    const restart = () => {
        stop();
        reset();
        start();
    };

    return {
        start,
        stop,
        isActive,
        reset,
        restart,
    };
}