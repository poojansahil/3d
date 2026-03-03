export function createHud({ onToggleRenderMode, initialRenderMode } = {}) {
  const overlay = document.createElement("div");
  overlay.className = "overlay";

  const help = document.createElement("div");
  help.className = "hud-box";
  help.innerHTML = `
    <h1 class="hud-title">Physics Playground Lab</h1>
    <p><strong>Move:</strong> W A S D</p>
    <p><strong>Look:</strong> Click canvas to lock cursor, or hold right mouse and drag</p>
    <p><strong>Teleport:</strong> 1 = Ramp, 2 = Collision, 3 = Pendulum</p>
    <p><strong>Interact:</strong> E</p>
    <p><strong>Grab/Drop:</strong> G</p>
    <p><strong>Tip:</strong> Click a glowing station console to open controls. First click also unlocks audio.</p>
  `;

  const crosshair = document.createElement("div");
  crosshair.className = "crosshair";

  const prompt = document.createElement("div");
  prompt.className = "interaction-prompt";
  prompt.style.display = "none";

  const status = document.createElement("div");
  status.className = "runtime-status";
  status.style.display = "none";

  const stack = document.createElement("div");
  stack.className = "settings-stack";

  let renderMode = initialRenderMode || "realistic";
  const renderToggle = document.createElement("button");
  renderToggle.textContent = `Render: ${renderMode}`;
  renderToggle.addEventListener("click", () => {
    if (!onToggleRenderMode) {
      return;
    }
    renderMode = onToggleRenderMode(renderMode);
    renderToggle.textContent = `Render: ${renderMode}`;
  });

  stack.append(renderToggle);
  overlay.append(help, crosshair, prompt, status, stack);
  document.body.appendChild(overlay);

  return {
    setInteractionPrompt(text) {
      if (!text) {
        prompt.style.display = "none";
        prompt.textContent = "";
        return;
      }
      prompt.style.display = "block";
      prompt.textContent = text;
    },
    setRuntimeStatus(text) {
      if (!text) {
        status.style.display = "none";
        status.textContent = "";
        return;
      }
      status.style.display = "block";
      status.textContent = text;
    },
    dispose() {
      overlay.remove();
    },
  };
}
