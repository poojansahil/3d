function format(value, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : "0.00";
}

export function createRampPanel({ initial, onAngle, onFriction, onMass, onReset, onRelease }) {
  const panel = document.createElement("div");
  panel.className = "panel panel-station1";
  let enabled = false;
  let inView = false;

  const syncDisplay = () => {
    panel.style.display = enabled && inView ? "block" : "none";
  };

  panel.innerHTML = `
    <h2>Station 1: Ramp Lab</h2>

    <div class="row">
      <label for="angle">Angle</label>
      <span id="angleVal">${initial.angle.toFixed(0)} deg</span>
    </div>
    <input id="angle" type="range" min="10" max="45" step="1" value="${initial.angle}" />

    <div class="row">
      <label for="friction">Friction</label>
      <span id="frictionVal">${initial.friction.toFixed(2)}</span>
    </div>
    <input id="friction" type="range" min="0" max="1" step="0.01" value="${initial.friction}" />

    <div class="row">
      <label for="mass">Mass (kg)</label>
      <span id="massVal">${initial.mass.toFixed(1)}</span>
    </div>
    <input id="mass" type="range" min="0.5" max="10" step="0.1" value="${initial.mass}" />

    <div class="buttons">
      <button id="resetBtn">Reset</button>
      <button id="releaseBtn">Release</button>
    </div>

    <div class="metrics">
      <div class="row"><span>Timer</span><span id="timerVal">0.00 s</span></div>
      <div class="row"><span>Current speed</span><span id="speedVal">0.00 m/s</span></div>
      <div class="row"><span>Max speed</span><span id="maxSpeedVal">0.00 m/s</span></div>
    </div>
  `;

  document.body.appendChild(panel);

  const angle = panel.querySelector("#angle");
  const friction = panel.querySelector("#friction");
  const mass = panel.querySelector("#mass");
  const angleVal = panel.querySelector("#angleVal");
  const frictionVal = panel.querySelector("#frictionVal");
  const massVal = panel.querySelector("#massVal");

  const timerVal = panel.querySelector("#timerVal");
  const speedVal = panel.querySelector("#speedVal");
  const maxSpeedVal = panel.querySelector("#maxSpeedVal");

  angle.addEventListener("input", () => {
    const value = Number(angle.value);
    angleVal.textContent = `${value.toFixed(0)} deg`;
    onAngle(value);
  });

  friction.addEventListener("input", () => {
    const value = Number(friction.value);
    frictionVal.textContent = value.toFixed(2);
    onFriction(value);
  });

  mass.addEventListener("input", () => {
    const value = Number(mass.value);
    massVal.textContent = value.toFixed(1);
    onMass(value);
  });

  panel.querySelector("#resetBtn").addEventListener("click", onReset);
  panel.querySelector("#releaseBtn").addEventListener("click", onRelease);

  return {
    setVisible(visible) {
      enabled = Boolean(visible);
      syncDisplay();
    },
    setScreenPosition(x, y, visible) {
      panel.style.left = `${x}px`;
      panel.style.top = `${y}px`;
      inView = Boolean(visible);
      syncDisplay();
    },
    setMetrics({ time, currentSpeed, maxSpeed }) {
      timerVal.textContent = `${format(time)} s`;
      speedVal.textContent = `${format(currentSpeed)} m/s`;
      maxSpeedVal.textContent = `${format(maxSpeed)} m/s`;
    },
    setControls(next) {
      if (typeof next.angle === "number") {
        angle.value = String(next.angle);
        angleVal.textContent = `${next.angle.toFixed(0)} deg`;
      }
      if (typeof next.friction === "number") {
        friction.value = String(next.friction);
        frictionVal.textContent = next.friction.toFixed(2);
      }
      if (typeof next.mass === "number") {
        mass.value = String(next.mass);
        massVal.textContent = next.mass.toFixed(1);
      }
    },
    dispose() {
      panel.remove();
    },
  };
}
