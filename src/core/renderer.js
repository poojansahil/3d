import * as THREE from "three";

export function createRenderer(container) {
  THREE.ColorManagement.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd9e6f3);
  scene.fog = new THREE.Fog(0xd9e6f3, 85, 240);

  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 300);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.physicallyCorrectLights = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  let renderMode = "realistic";

  const setRenderMode = (mode) => {
    renderMode = mode;

    if (mode === "realistic") {
      renderer.physicallyCorrectLights = false;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.03;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      return;
    }

    renderer.physicallyCorrectLights = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
  };

  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  window.addEventListener("resize", onResize);

  return {
    scene,
    camera,
    renderer,
    isWebGL2: renderer.capabilities.isWebGL2,
    precision: renderer.capabilities.precision,
    setRenderMode,
    getRenderMode() {
      return renderMode;
    },
    dispose() {
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    },
  };
}
