function f(value, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : "0.00";
}

export function createCollisionPanel({ initial, onChange, onLaunch, onReset }) {
  const panel = document.createElement("div");
  panel.className = "panel panel-station2";
  let enabled = false;
  let inView = false;

  const syncDisplay = () => {
    panel.style.display = enabled && inView ? "block" : "none";
  };
  panel.innerHTML = `
    <h2>Station 2: Collision Arena</h2>

    <div class="row"><label>Mass A (kg)</label><span id="m1Val">${initial.mass1.toFixed(1)}</span></div>
    <input id="m1" type="range" min="0.5" max="10" step="0.1" value="${initial.mass1}" />

    <div class="row"><label>Mass B (kg)</label><span id="m2Val">${initial.mass2.toFixed(1)}</span></div>
    <input id="m2" type="range" min="0.5" max="10" step="0.1" value="${initial.mass2}" />

    <div class="row"><label>Velocity A (m/s)</label><span id="v1Val">${initial.vel1.toFixed(1)}</span></div>
    <input id="v1" type="range" min="-8" max="8" step="0.1" value="${initial.vel1}" />

    <div class="row"><label>Velocity B (m/s)</label><span id="v2Val">${initial.vel2.toFixed(1)}</span></div>
    <input id="v2" type="range" min="-8" max="8" step="0.1" value="${initial.vel2}" />

    <div class="row">
      <label for="collisionType">Collision Type</label>
      <select id="collisionType">
        <option value="elastic"${initial.type === "elastic" ? " selected" : ""}>Elastic</option>
        <option value="inelastic"${initial.type === "inelastic" ? " selected" : ""}>Inelastic</option>
      </select>
    </div>

    <div class="buttons">
      <button id="resetBtn">Reset</button>
      <button id="launchBtn">Launch</button>
    </div>

    <div class="metrics">
      <div class="row"><span>Momentum before</span><span id="pBefore">0.00</span></div>
      <div class="row"><span>Momentum after</span><span id="pAfter">0.00</span></div>
      <div class="row"><span>KE before</span><span id="keBefore">0.00</span></div>
      <div class="row"><span>KE after</span><span id="keAfter">0.00</span></div>
      <div class="row"><span>vA / vB</span><span id="velNow">0.00 / 0.00</span></div>
    </div>
  `;

  document.body.appendChild(panel);

  const ids = ["m1", "m2", "v1", "v2"];
  const map = {
    m1: panel.querySelector("#m1Val"),
    m2: panel.querySelector("#m2Val"),
    v1: panel.querySelector("#v1Val"),
    v2: panel.querySelector("#v2Val"),
  };
  const fields = Object.fromEntries(ids.map((id) => [id, panel.querySelector(`#${id}`)]));
  const collisionType = panel.querySelector("#collisionType");

  const emitChange = () => {
    onChange({
      mass1: Number(fields.m1.value),
      mass2: Number(fields.m2.value),
      vel1: Number(fields.v1.value),
      vel2: Number(fields.v2.value),
      type: collisionType.value,
    });
  };

  for (const id of ids) {
    fields[id].addEventListener("input", () => {
      map[id].textContent = Number(fields[id].value).toFixed(1);
      emitChange();
    });
  }
  collisionType.addEventListener("change", emitChange);

  panel.querySelector("#launchBtn").addEventListener("click", onLaunch);
  panel.querySelector("#resetBtn").addEventListener("click", onReset);

  const pBefore = panel.querySelector("#pBefore");
  const pAfter = panel.querySelector("#pAfter");
  const keBefore = panel.querySelector("#keBefore");
  const keAfter = panel.querySelector("#keAfter");
  const velNow = panel.querySelector("#velNow");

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
      pBefore.textContent = `${f(metrics.pBefore)} kg*m/s`;
      pAfter.textContent = `${f(metrics.pAfter)} kg*m/s`;
      keBefore.textContent = `${f(metrics.keBefore)} J`;
      keAfter.textContent = `${f(metrics.keAfter)} J`;
      velNow.textContent = `${f(metrics.v1)} / ${f(metrics.v2)} m/s`;
    },
    setControls(next) {
      if (typeof next.mass1 === "number") {
        fields.m1.value = String(next.mass1);
        map.m1.textContent = next.mass1.toFixed(1);
      }
      if (typeof next.mass2 === "number") {
        fields.m2.value = String(next.mass2);
        map.m2.textContent = next.mass2.toFixed(1);
      }
      if (typeof next.vel1 === "number") {
        fields.v1.value = String(next.vel1);
        map.v1.textContent = next.vel1.toFixed(1);
      }
      if (typeof next.vel2 === "number") {
        fields.v2.value = String(next.vel2);
        map.v2.textContent = next.vel2.toFixed(1);
      }
      if (typeof next.type === "string") {
        collisionType.value = next.type;
      }
    },
    dispose() {
      panel.remove();
    },
  };
}
