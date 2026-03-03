export function createInput() {
  const keys = new Set();
  const justPressed = new Set();

  const onKeyDown = (event) => {
    const code = event.code;
    if (!keys.has(code)) {
      justPressed.add(code);
    }
    keys.add(code);
  };

  const onKeyUp = (event) => {
    keys.delete(event.code);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  return {
    isDown(code) {
      return keys.has(code);
    },
    consumePressed(code) {
      if (justPressed.has(code)) {
        justPressed.delete(code);
        return true;
      }
      return false;
    },
    endFrame() {
      justPressed.clear();
    },
    dispose() {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    },
  };
}
