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

  const animate = (currentTime: number) => {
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
    animationFrameId =
      requestAnimationFrame(animate);
  };

  const stop = () => {
    cancelAnimationFrame(
      animationFrameId
    );
  };

  return {
    start,
    stop,
  };
}