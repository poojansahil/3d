import * as THREE from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";

export async function applyEnvironmentMap({ scene, renderer }) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  try {
    const hdrTexture = await new HDRLoader().loadAsync("/assets/hdr/lab_small_1x1.hdr");
    const envMap = pmrem.fromEquirectangular(hdrTexture).texture;
    scene.environment = envMap;
    hdrTexture.dispose();
    pmrem.dispose();

    scene.traverse((obj) => {
      if (!obj.isMesh) {
        return;
      }

      const material = obj.material;
      const mats = Array.isArray(material) ? material : [material];
      for (const mat of mats) {
        if (!mat || !mat.isMeshStandardMaterial) {
          continue;
        }
        mat.envMapIntensity = 0.52;
        mat.needsUpdate = true;
      }
    });

    return true;
  } catch (error) {
    console.warn("HDR environment failed to load, using lighting-only fallback.", error);
    pmrem.dispose();
    return false;
  }
}
