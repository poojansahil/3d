function f(value, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : "0.00";
}

export function createPendulumPanel({ initial, onChange, onStart, onReset }) {
  const panel = document.createElement("div");
  panel.className = "panel panel-station3";
  let enabled = false;
  let inView = false;

  const syncDisplay = () => {
    panel.style.display = enabled && inView ? "block" : "none";
  };
  panel.innerHTML = `
    <h2>Station 3: Pendulum Corner</h2>

    <div class="row"><label>Length (m)</label><span id="lenVal">${initial.length.toFixed(2)}</span></div>
    <input id="len" type="range" min="1.0" max="3.5" step="0.05" value="${initial.length}" />

    <div class="row"><label>Damping</label><span id="dampVal">${initial.damping.toFixed(2)}</span></div>
    <input id="damp" type="range" min="0.00" max="0.25" step="0.01" value="${initial.damping}" />

    <div class="row"><label>Start angle</label><span id="angleVal">${initial.startAngle.toFixed(0)} deg</span></div>
    <input id="angle" type="range" min="-70" max="70" step="1" value="${initial.startAngle}" />

    <div class="buttons">
      <button id="resetBtn">Reset</button>
      <button id="startBtn">Start</button>
    </div>

    <div class="metrics">
      <div class="row"><span>Live angle</span><span id="liveAngle">0.00 deg</span></div>
      <div class="row"><span>Measured period</span><span id="periodVal">0.00 s</span></div>
    </div>
  `;

  document.body.appendChild(panel);

  const len = panel.querySelector("#len");
  const damp = panel.querySelector("#damp");
  const angle = panel.querySelector("#angle");
  const lenVal = panel.querySelector("#lenVal");
  const dampVal = panel.querySelector("#dampVal");
  const angleVal = panel.querySelector("#angleVal");

  const emitChange = () => {
    onChange({
      length: Number(len.value),
      damping: Number(damp.value),
      startAngle: Number(angle.value),
    });
  };

  len.addEventListener("input", () => {
    lenVal.textContent = Number(len.value).toFixed(2);
    emitChange();
  });
  damp.addEventListener("input", () => {
    dampVal.textContent = Number(damp.value).toFixed(2);
    emitChange();
  });
  angle.addEventListener("input", () => {
    angleVal.textContent = `${Number(angle.value).toFixed(0)} deg`;
    emitChange();
  });

  panel.querySelector("#startBtn").addEventListener("click", onStart);
  panel.querySelector("#resetBtn").addEventListener("click", onReset);

  const liveAngle = panel.querySelector("#liveAngle");
  const periodVal = panel.querySelector("#periodVal");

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
    setMetrics(metrics) {
      liveAngle.textContent = `${f(metrics.angle)} deg`;
      periodVal.textContent = `${f(metrics.period)} s`;
    },
    setControls(next) {
      if (typeof next.length === "number") {
        len.value = String(next.length);
        lenVal.textContent = next.length.toFixed(2);
      }
      if (typeof next.damping === "number") {
        damp.value = String(next.damping);
        dampVal.textContent = next.damping.toFixed(2);
      }
      if (typeof next.startAngle === "number") {
        angle.value = String(next.startAngle);
        angleVal.textContent = `${next.startAngle.toFixed(0)} deg`;
      }
    },
    dispose() {
      panel.remove();
    },
  };
}
