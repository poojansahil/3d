import * as THREE from "three";

function makeSignTexture(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#f7fbff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#9cb2c8";
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, "#dbe9f6");
  grad.addColorStop(1, "#f4f9ff");
  ctx.fillStyle = grad;
  ctx.fillRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = "#1d2f42";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 76px Segoe UI";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function makeTiledTexture({ base = "#b0c2d2", line = "#8aa2b8", size = 256, step = 32 }) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;

  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function makeDecalTexture(text, bg = "#ffffff", fg = "#1f3347") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#8aa3ba";
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.fillStyle = fg;
  ctx.font = "700 44px Segoe UI";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function buildLabRoom({ scene, RAPIER, world }) {
  const floorMap = makeTiledTexture({ base: "#b6c6d4", line: "#9eb2c4", step: 28 });
  floorMap.repeat.set(12, 9);
  floorMap.anisotropy = 8;
  const wallMap = makeTiledTexture({ base: "#e7eef5", line: "#d5e1ec", step: 42 });
  wallMap.repeat.set(9, 4);
  wallMap.anisotropy = 8;

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: floorMap,
    roughness: 0.73,
    metalness: 0.03,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wallMap,
    roughness: 0.82,
    metalness: 0.02,
  });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x8da6bc, roughness: 0.55, metalness: 0.12 });
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0xf3f8ff,
    emissive: 0x2a4d72,
    emissiveIntensity: 0.14,
    roughness: 0.24,
    metalness: 0.22,
  });

  const fixedBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());

  const addFixedBox = (size, position, rotationEuler = null, material = wallMat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.copy(position);
    if (rotationEuler) {
      mesh.rotation.copy(rotationEuler);
    }
    scene.add(mesh);

    const colliderDesc = RAPIER.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2)
      .setTranslation(position.x, position.y, position.z)
      .setFriction(0.9);

    if (rotationEuler) {
      const q = new THREE.Quaternion().setFromEuler(rotationEuler);
      colliderDesc.setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    }

    world.createCollider(colliderDesc, fixedBody);
    return mesh;
  };

  addFixedBox(new THREE.Vector3(34, 1, 24), new THREE.Vector3(0, -0.5, 0), null, floorMat);
  addFixedBox(new THREE.Vector3(34, 8, 1), new THREE.Vector3(0, 4, -12), null, wallMat);
  addFixedBox(new THREE.Vector3(34, 8, 1), new THREE.Vector3(0, 4, 12), null, wallMat);
  addFixedBox(new THREE.Vector3(1, 8, 24), new THREE.Vector3(-17, 4, 0), null, wallMat);
  addFixedBox(new THREE.Vector3(1, 8, 24), new THREE.Vector3(17, 4, 0), null, wallMat);
  addFixedBox(new THREE.Vector3(34, 0.7, 24), new THREE.Vector3(0, 8.35, 0), null, wallMat);

  addFixedBox(new THREE.Vector3(0.35, 0.12, 20), new THREE.Vector3(-5.7, 0.06, 0), null, accentMat);
  addFixedBox(new THREE.Vector3(0.35, 0.12, 20), new THREE.Vector3(5.7, 0.06, 0), null, accentMat);

  const stationPads = [-11.2, 0, 11.2];
  for (const x of stationPads) {
    addFixedBox(new THREE.Vector3(8.6, 0.4, 6.4), new THREE.Vector3(x, 0.2, 0), null, accentMat);
  }

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xdff0ff,
    emissive: 0x38658f,
    emissiveIntensity: 0.42,
    roughness: 0.24,
    metalness: 0.3,
  });
  for (const x of stationPads) {
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 14), beaconMat);
    beacon.position.set(x + 3.95, 1.5, 2.8);
    beacon.castShadow = true;
    beacon.receiveShadow = true;
    scene.add(beacon);
  }

  const stripLeft = new THREE.Mesh(new THREE.BoxGeometry(33, 0.03, 0.24), stripMat);
  const stripRight = stripLeft.clone();
  stripLeft.position.set(0, 0.018, -11.15);
  stripRight.position.set(0, 0.018, 11.15);
  stripLeft.receiveShadow = true;
  stripRight.receiveShadow = true;
  scene.add(stripLeft, stripRight);

  const stationDecals = [
    { text: "RAMP START", x: -11.2, z: 3.2 },
    { text: "COLLISION LANE", x: 0, z: 3.2 },
    { text: "PENDULUM SETUP", x: 11.2, z: 3.2 },
  ];
  for (const item of stationDecals) {
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.7),
      new THREE.MeshStandardMaterial({
        map: makeDecalTexture(item.text),
        transparent: true,
        roughness: 0.22,
        metalness: 0.05,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(item.x, 0.025, item.z);
    scene.add(decal);
  }

  const selectorMat = new THREE.MeshStandardMaterial({
    color: 0xe8f4ff,
    emissive: 0x2c577f,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.32,
  });
  const stationSelectors = [
    { id: "station-select-1", name: "Open Ramp Controls", x: -11.2 },
    { id: "station-select-2", name: "Open Collision Controls", x: 0 },
    { id: "station-select-3", name: "Open Pendulum Controls", x: 11.2 },
  ].map((item) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.8), selectorMat.clone());
    mesh.position.set(item.x, 0.67, 2.45);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return { ...item, mesh };
  });

  const lightPanelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x9ec8ff,
    emissiveIntensity: 0.24,
    roughness: 0.2,
    metalness: 0.08,
  });
  const lightPanelA = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.08, 2.2), lightPanelMat);
  const lightPanelB = lightPanelA.clone();
  const lightPanelC = lightPanelA.clone();
  lightPanelA.position.set(-11.2, 8.0, 0);
  lightPanelB.position.set(0, 8.0, 0);
  lightPanelC.position.set(11.2, 8.0, 0);
  scene.add(lightPanelA, lightPanelB, lightPanelC);

  const signage = [
    { text: "Ramp Lab", x: -11.2 },
    { text: "Collision Arena", x: 0 },
    { text: "Pendulum Corner", x: 11.2 },
  ];

  for (const sign of signage) {
    const texture = makeSignTexture(sign.text);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 1.55),
      new THREE.MeshStandardMaterial({ map: texture, emissive: 0x10263b, emissiveIntensity: 0.12 })
    );
    board.position.set(sign.x, 5.15, -10.48);
    scene.add(board);
  }

  return {
    stationSpawns: {
      1: new THREE.Vector3(-11.5, 1.2, 6),
      2: new THREE.Vector3(0, 1.2, 6),
      3: new THREE.Vector3(11.5, 1.2, 6),
    },
    interactables: stationSelectors,
    addFixedBox,
  };
}
