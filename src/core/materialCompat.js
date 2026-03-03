import * as THREE from "three";

function toBasic(material) {
  if (!material || !material.isMeshStandardMaterial) {
    return material;
  }

  const next = new THREE.MeshBasicMaterial({
    color: material.color ? material.color.getHex() : 0xffffff,
    map: material.map || null,
    transparent: Boolean(material.transparent),
    opacity: typeof material.opacity === "number" ? material.opacity : 1,
    side: material.side
  });

  next.name = material.name || "";
  return next;
}

export function downgradeStandardMaterials(scene) {
  scene.traverse((obj) => {
    if (!obj.isMesh || !obj.material) {
      return;
    }

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map((mat) => {
        const converted = toBasic(mat);
        if (converted !== mat && mat?.dispose) {
          mat.dispose();
        }
        return converted;
      });
      return;
    }

    const converted = toBasic(obj.material);
    if (converted !== obj.material && obj.material?.dispose) {
      obj.material.dispose();
    }
    obj.material = converted;
  });
}
