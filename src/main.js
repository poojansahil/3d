import "./styles.css";
import { createRenderer } from "./core/renderer.js";
import { createInput } from "./core/input.js";
import { createFixedLoop } from "./core/loop.js";
import { createPhysicsWorld } from "./physics/physicsWorld.js";
import { createSyncRegistry } from "./physics/sync.js";
import { buildLabRoom } from "./world/labRoom.js";
import { createLightingRig } from "./world/lighting.js";
import { applyEnvironmentMap } from "./world/environment.js";
import { createPlayerController } from "./player/playerController.js";
import { createRampLab } from "./stations/rampLab.js";
import { createCollisionArena } from "./stations/collisionArena.js";
import { createPendulumCorner } from "./stations/pendulumCorner.js";
import { createHud } from "./ui/hud.js";
import { devSettings } from "./core/devSettings.js";
import { createInteractionSystem } from "./core/interaction.js";
import { downgradeStandardMaterials } from "./core/materialCompat.js";
import { createGrabSystem } from "./core/grabSystem.js";
import { createAudioManager } from "./audio/audioManager.js";

async function boot() {
  const app = document.querySelector("#app");
  const renderCore = createRenderer(app);
  const { scene, camera, renderer, setRenderMode, getRenderMode, isWebGL2, precision } =
    renderCore;
  setRenderMode(devSettings.realisticRender ? "realistic" : "basic");

  const input = createInput();
  const lighting = createLightingRig(scene);
  lighting.setMode(getRenderMode());
  let useMaterialCompatibility = false;
  let compatibilityApplied = false;

  const hud = createHud({
    initialRenderMode: getRenderMode(),
    onToggleRenderMode(current) {
      const next = current === "realistic" ? "basic" : "realistic";
      devSettings.realisticRender = next === "realistic";
      setRenderMode(next);
      if (useMaterialCompatibility) {
        renderer.shadowMap.enabled = false;
      }
      lighting.setMode(next);
      return next;
    },
  });

  let physics;
  try {
    physics = await createPhysicsWorld();
  } catch (error) {
    console.error(error);
    const errorBanner = document.createElement("div");
    errorBanner.className = "hud-box";
    errorBanner.textContent = "Rapier failed to initialize. Check console for details.";
    document.body.appendChild(errorBanner);
    return;
  }

  const { RAPIER, world, eventQueue } = physics;
  const syncRegistry = createSyncRegistry();

  const room = buildLabRoom({ scene, RAPIER, world });
  const lowShaderBudget = !isWebGL2 || precision !== "highp";
  useMaterialCompatibility = devSettings.forceMaterialCompatibility || lowShaderBudget;
  const interaction = devSettings.enableInteractions
    ? createInteractionSystem({ camera, input, maxDistance: 3.2, domElement: renderer.domElement })
    : null;

  const player = createPlayerController({
    camera,
    input,
    RAPIER,
    world,
    startPosition: room.stationSpawns[1],
    domElement: renderer.domElement,
  });
  const audioManager = createAudioManager({ camera, enabled: devSettings.audio !== false });

  const rampLab = createRampLab({
    scene,
    world,
    RAPIER,
    syncRegistry,
    camera,
    domElement: renderer.domElement,
    audio: audioManager,
  });
  const collisionArena = createCollisionArena({
    scene,
    world,
    RAPIER,
    syncRegistry,
    camera,
    domElement: renderer.domElement,
    audio: audioManager,
  });
  const pendulumCorner = createPendulumCorner({
    scene,
    world,
    RAPIER,
    syncRegistry,
    camera,
    domElement: renderer.domElement,
    audio: audioManager,
  });
  const grabSystem = createGrabSystem({ camera, input, maxDistance: 3.2 });
  for (const grabbable of [
    ...(rampLab.grabbables || []),
    ...(collisionArena.grabbables || []),
    ...(pendulumCorner.grabbables || []),
  ]) {
    grabSystem.registerGrabbable(grabbable);
  }

  const applyCompatibilityMode = (reason = "GPU compatibility mode") => {
    if (compatibilityApplied) {
      return;
    }
    compatibilityApplied = true;
    useMaterialCompatibility = true;
    downgradeStandardMaterials(scene);
    renderer.shadowMap.enabled = false;
    scene.environment = null;
    setRenderMode("basic");
    lighting.setMode("basic");
    hud.setRuntimeStatus(`${reason}\nSwitched to compatibility materials.`);
  };

  if (useMaterialCompatibility) {
    applyCompatibilityMode("Compatibility mode");
  } else if (devSettings.enableEnvironment) {
    await applyEnvironmentMap({ scene, renderer });
  }

  if (renderer.debug && Object.prototype.hasOwnProperty.call(renderer.debug, "onShaderError")) {
    renderer.debug.onShaderError = () => {
      applyCompatibilityMode("Shader compile failed");
    };
  }

  const stationMap = {
    1: rampLab,
    2: collisionArena,
    3: pendulumCorner,
  };

  const setActiveStation = (index) => {
    Object.entries(stationMap).forEach(([key, station]) => {
      station.setPanelVisible(Number(key) === index);
    });
    audioManager.setStationMusic(index);
  };
  setActiveStation(0);

  if (interaction) {
    const allInteractables = [
      ...(room.interactables || []),
      ...(rampLab.interactables || []),
      ...(collisionArena.interactables || []),
      ...(pendulumCorner.interactables || []),
    ];

    for (const interactable of allInteractables) {
      const inferredAction =
        interactable.id === "station-select-1"
          ? () => setActiveStation(1)
          : interactable.id === "station-select-2"
            ? () => setActiveStation(2)
            : interactable.id === "station-select-3"
              ? () => setActiveStation(3)
              : interactable.onInteract;

      interaction.registerInteractable({
        mesh: interactable.mesh,
        name: interactable.name,
        onInteract: inferredAction,
      });
    }
  }

  const loop = createFixedLoop({
    stepHz: 60,
    maxSubSteps: 5,
    fixedUpdate: () => {
      if (input.consumePressed("Digit1")) {
        player.teleport(room.stationSpawns[1]);
        setActiveStation(1);
      }
      if (input.consumePressed("Digit2")) {
        player.teleport(room.stationSpawns[2]);
        setActiveStation(2);
      }
      if (input.consumePressed("Digit3")) {
        player.teleport(room.stationSpawns[3]);
        setActiveStation(3);
      }

      player.fixedUpdate(1 / 60);
      grabSystem.fixedUpdate(1 / 60);
      world.step(eventQueue);
      rampLab.fixedUpdate(1 / 60);
      collisionArena.fixedUpdate(1 / 60);
      pendulumCorner.fixedUpdate(1 / 60);

      eventQueue.drainCollisionEvents((h1, h2, started) => {
        rampLab.onCollisionEvent(h1, h2, started);
        collisionArena.onCollisionEvent(h1, h2, started);
      });
    },
    frameUpdate: () => {
      syncRegistry.syncAll();
      player.frameUpdate();
      const grabState = grabSystem.update();
      if (interaction) {
        const hovered = interaction.update();
        const parts = [];
        if (hovered) {
          parts.push(`E: Interact with ${hovered.name}`);
        }
        if (grabState.isHolding) {
          parts.push(`G: Drop ${grabState.holdingName}`);
        } else if (grabState.hoveredName) {
          parts.push(`G: Grab ${grabState.hoveredName}`);
        }
        hud.setInteractionPrompt(parts.join(" | "));
      } else {
        if (grabState.isHolding) {
          hud.setInteractionPrompt(`G: Drop ${grabState.holdingName}`);
        } else if (grabState.hoveredName) {
          hud.setInteractionPrompt(`G: Grab ${grabState.hoveredName}`);
        } else {
          hud.setInteractionPrompt("");
        }
      }
      rampLab.frameUpdate();
      collisionArena.frameUpdate();
      pendulumCorner.frameUpdate();
      renderer.render(scene, camera);
      input.endFrame();
    },
    onError: (error) => {
      const message = `[Loop Error]\\n${error?.message || String(error)}`;
      console.error(error);
      hud.setRuntimeStatus(message);
    },
  });

  if (devSettings.safeModeDiagnostics) {
    window.addEventListener("error", (event) => {
      hud.setRuntimeStatus(`[Window Error]\\n${event.message}`);
    });
    window.addEventListener("unhandledrejection", (event) => {
      hud.setRuntimeStatus(`[Unhandled Rejection]\\n${event.reason}`);
    });
    hud.setRuntimeStatus(
      `SAFE MODE active\\nEnvironment: ${devSettings.enableEnvironment ? "on" : "off"}\\nInteraction: ${devSettings.enableInteractions ? "on" : "off"}\\nCompat materials: ${useMaterialCompatibility ? "on" : "off"}`
    );
  }

  loop.start();

  window.addEventListener("beforeunload", () => {
    loop.stop();
    player.dispose();
    rampLab.dispose();
    collisionArena.dispose();
    pendulumCorner.dispose();
    if (interaction) {
      interaction.clear();
      interaction.dispose();
    }
    hud.dispose();
    lighting.dispose();
    input.dispose();
    grabSystem.dispose();
    audioManager.dispose();
    renderCore.dispose();
  });
}

boot();
