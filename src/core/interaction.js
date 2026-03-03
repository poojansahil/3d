import * as THREE from "three";

export function createInteractionSystem({ camera, input, maxDistance = 4.5, domElement = null }) {
  const raycaster = new THREE.Raycaster();
  const ndcCenter = new THREE.Vector2(0, 0);
  const objects = [];
  const entries = [];
  const intersections = [];

  let activeEntry = null;
  let clickQueued = false;

  const applyHighlight = (entry, enabled) => {
    if (!entry) {
      return;
    }
    if (!entry.emissiveSupported) {
      return;
    }
    entry.material.emissiveIntensity = enabled ? entry.baseEmissiveIntensity + 0.35 : entry.baseEmissiveIntensity;
  };

  const registerInteractable = ({ mesh, name, onInteract }) => {
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const emissiveSupported =
      material &&
      Object.prototype.hasOwnProperty.call(material, "emissive") &&
      typeof material.emissiveIntensity === "number";

    const entry = {
      mesh,
      name,
      onInteract: onInteract || (() => {}),
      material,
      emissiveSupported,
      baseEmissiveIntensity: emissiveSupported ? material.emissiveIntensity : 0,
    };

    entries.push(entry);
    objects.push(mesh);
    return entry;
  };

  const update = () => {
    intersections.length = 0;
    raycaster.setFromCamera(ndcCenter, camera);
    raycaster.intersectObjects(objects, false, intersections);

    let nextEntry = null;

    if (intersections.length > 0 && intersections[0].distance <= maxDistance) {
      const hoveredObject = intersections[0].object;
      nextEntry = entries.find((entry) => entry.mesh === hoveredObject) || null;
    }

    if (activeEntry !== nextEntry) {
      applyHighlight(activeEntry, false);
      applyHighlight(nextEntry, true);
      activeEntry = nextEntry;
    }

    if (activeEntry && (input.consumePressed("KeyE") || clickQueued)) {
      activeEntry.onInteract();
      clickQueued = false;
    }

    clickQueued = false;

    return activeEntry;
  };

  const clear = () => {
    applyHighlight(activeEntry, false);
    activeEntry = null;
  };

  const onPointerDown = (event) => {
    if (event.button === 0 && (!domElement || event.target === domElement)) {
      clickQueued = true;
    }
  };
  window.addEventListener("pointerdown", onPointerDown);

  return {
    registerInteractable,
    update,
    clear,
    dispose() {
      window.removeEventListener("pointerdown", onPointerDown);
    },
  };
}
