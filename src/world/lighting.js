import * as THREE from "three";

export function createLightingRig(scene) {
  const keyLight = new THREE.DirectionalLight(0xfff6e8, 2.85);
  keyLight.position.set(14, 19, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(3072, 3072);
  keyLight.shadow.bias = -0.00012;
  keyLight.shadow.normalBias = 0.018;
  keyLight.shadow.camera.left = -28;
  keyLight.shadow.camera.right = 28;
  keyLight.shadow.camera.top = 22;
  keyLight.shadow.camera.bottom = -22;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 70;

  const fillLight = new THREE.DirectionalLight(0xe2efff, 1.12);
  fillLight.position.set(-12, 11, -10);
  fillLight.castShadow = false;

  const hemiLight = new THREE.HemisphereLight(0xd6ebff, 0xa6b8c6, 0.72);
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.27);

  scene.add(keyLight, fillLight, hemiLight, ambientLight);

  const setMode = (mode) => {
    if (mode === "realistic") {
      keyLight.intensity = 2.85;
      fillLight.intensity = 1.12;
      hemiLight.intensity = 0.72;
      ambientLight.intensity = 0.27;
      keyLight.castShadow = true;
      return;
    }

    keyLight.intensity = 2.25;
    fillLight.intensity = 0.95;
    hemiLight.intensity = 0.62;
    ambientLight.intensity = 0.46;
    keyLight.castShadow = false;
  };

  return {
    keyLight,
    fillLight,
    hemiLight,
    ambientLight,
    setMode,
    dispose() {
      scene.remove(keyLight, fillLight, hemiLight, ambientLight);
    },
  };
}
