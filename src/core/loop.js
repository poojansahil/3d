export function createFixedLoop({
  stepHz = 60,
  maxSubSteps = 5,
  fixedUpdate,
  frameUpdate,
  onError,
}) {
  const dt = 1 / stepHz;
  let accumulator = 0;
  let lastTime = performance.now() / 1000;
  let running = false;

  function tick() {
    if (!running) {
      return;
    }

    const now = performance.now() / 1000;
    let frameTime = now - lastTime;
    lastTime = now;

    if (frameTime > 0.25) {
      frameTime = 0.25;
    }

    accumulator += frameTime;
    let steps = 0;

    while (accumulator >= dt && steps < maxSubSteps) {
      try {
        fixedUpdate(dt);
      } catch (error) {
        if (onError) {
          onError(error);
        } else {
          console.error("Fixed update error:", error);
        }
        running = false;
        return;
      }
      accumulator -= dt;
      steps += 1;
    }

    try {
      frameUpdate(frameTime);
    } catch (error) {
      if (onError) {
        onError(error);
      } else {
        console.error("Frame update error:", error);
      }
      running = false;
      return;
    }

    requestAnimationFrame(tick);
  }

  return {
    start() {
      if (running) {
        return;
      }
      running = true;
      lastTime = performance.now() / 1000;
      requestAnimationFrame(tick);
    },
    stop() {
      running = false;
    },
  };
}
