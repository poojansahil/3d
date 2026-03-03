import * as THREE from "three";
import { createCollisionPanel } from "../ui/collisionPanel.js";

export function createCollisionArena({
  scene,
  world,
  RAPIER,
  syncRegistry,
  camera,
  domElement,
  audio = null,
}) {
  const origin = new THREE.Vector3(0, 0, 0);
  const arenaSize = { x: 7.2, y: 0.35, z: 4.2 };
  const wallHeight = 0.55;
  const wallThickness = 0.2;
  const laneZ = 0;
  const startAX = origin.x - 1.9;
  const startBX = origin.x + 1.9;
  const cartY = 0.45 + arenaSize.y * 0.5 + 0.23;

  const settings = {
    mass1: 2.0,
    mass2: 2.0,
    vel1: 3.0,
    vel2: -2.0,
    type: "elastic",
  };

  const metrics = {
    pBefore: 0,
    pAfter: 0,
    keBefore: 0,
    keAfter: 0,
    v1: 0,
    v2: 0,
  };

  const fixedBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xbecad4, roughness: 0.6, metalness: 0.2 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x9eafbf, roughness: 0.55, metalness: 0.22 });
  const controlMat = new THREE.MeshStandardMaterial({
    color: 0x6f93b7,
    emissive: 0x193c60,
    emissiveIntensity: 0.16,
    roughness: 0.35,
    metalness: 0.45,
  });

  const arena = new THREE.Mesh(new THREE.BoxGeometry(arenaSize.x, arenaSize.y, arenaSize.z), baseMat);
  arena.position.set(origin.x, 0.45, origin.z);
  arena.receiveShadow = true;
  arena.castShadow = true;
  scene.add(arena);
  const staticMeshes = [];

  const laneStripe = new THREE.Mesh(
    new THREE.BoxGeometry(arenaSize.x - 0.8, 0.02, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf6fbff, roughness: 0.22, metalness: 0.05 })
  );
  laneStripe.position.set(origin.x, 0.45 + arenaSize.y * 0.5 + 0.012, origin.z);
  laneStripe.receiveShadow = true;
  scene.add(laneStripe);

  const startMarkerA = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.025, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x8ec5ff, emissive: 0x1f5888, emissiveIntensity: 0.3 })
  );
  const startMarkerB = startMarkerA.clone();
  startMarkerA.rotation.x = Math.PI / 2;
  startMarkerB.rotation.x = Math.PI / 2;
  startMarkerA.position.set(startAX, cartY - 0.2, laneZ);
  startMarkerB.position.set(startBX, cartY - 0.2, laneZ);
  scene.add(startMarkerA, startMarkerB);

  const makeStaticBox = (sx, sy, sz, px, py, pz, mat = wallMat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    mesh.position.set(px, py, pz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    staticMeshes.push(mesh);
    world.createCollider(RAPIER.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setTranslation(px, py, pz), fixedBody);
    return mesh;
  };

  makeStaticBox(
    arenaSize.x,
    wallHeight,
    wallThickness,
    origin.x,
    0.45 + wallHeight * 0.5,
    origin.z - arenaSize.z * 0.5
  );
  makeStaticBox(
    arenaSize.x,
    wallHeight,
    wallThickness,
    origin.x,
    0.45 + wallHeight * 0.5,
    origin.z + arenaSize.z * 0.5
  );
  makeStaticBox(
    wallThickness,
    wallHeight,
    arenaSize.z,
    origin.x - arenaSize.x * 0.5,
    0.45 + wallHeight * 0.5,
    origin.z
  );
  makeStaticBox(
    wallThickness,
    wallHeight,
    arenaSize.z,
    origin.x + arenaSize.x * 0.5,
    0.45 + wallHeight * 0.5,
    origin.z
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(arenaSize.x / 2, arenaSize.y / 2, arenaSize.z / 2).setTranslation(
      origin.x,
      0.45,
      origin.z
    ),
    fixedBody
  );

  const cartGeom = new THREE.BoxGeometry(0.9, 0.4, 0.65);
  const cartMatA = new THREE.MeshStandardMaterial({ color: 0xefb760, roughness: 0.38, metalness: 0.22 });
  const cartMatB = new THREE.MeshStandardMaterial({ color: 0x6ea7d6, roughness: 0.38, metalness: 0.22 });

  let cartA = null;
  let cartB = null;
  let colA = null;
  let colB = null;
  let meshA = null;
  let meshB = null;
  let launched = false;
  let collisionSeen = false;
  let captureAfterTimer = -1;
  let panel = null;
  const panelAnchor = new THREE.Vector3(origin.x, 1.35, 2.9);
  const projected = new THREE.Vector3();
  let leverAnim = 0;

  const launchButton = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.16, 18), controlMat.clone());
  launchButton.position.set(origin.x - 0.7, 0.88, 2.3);
  const resetButton = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.16, 18), controlMat.clone());
  resetButton.position.set(origin.x + 0.7, 0.88, 2.3);
  scene.add(launchButton, resetButton);

  const modeKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 24), controlMat.clone());
  modeKnob.rotation.z = Math.PI / 2;
  modeKnob.position.set(origin.x - 1.4, 0.95, 2.25);
  scene.add(modeKnob);

  const leverBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), controlMat.clone());
  leverBase.position.set(origin.x + 1.42, 0.88, 2.28);
  const launchLever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), controlMat.clone());
  launchLever.position.set(origin.x + 1.42, 1.13, 2.28);
  scene.add(leverBase, launchLever);

  const pressAnimations = [];
  const animateButtonPress = (mesh) => {
    pressAnimations.push({ mesh, t: 0, y: mesh.position.y });
  };

  function createCarts() {
    cartA = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(startAX, cartY, laneZ)
        .lockRotations()
        .setLinearDamping(0.07)
        .setAngularDamping(0.4)
    );
    cartB = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(startBX, cartY, laneZ)
        .lockRotations()
        .setLinearDamping(0.07)
        .setAngularDamping(0.4)
    );

    const restitution = settings.type === "elastic" ? 0.95 : 0.02;
    colA = world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.45, 0.2, 0.325)
        .setMass(settings.mass1)
        .setFriction(0.02)
        .setRestitution(restitution)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
      cartA
    );
    colB = world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.45, 0.2, 0.325)
        .setMass(settings.mass2)
        .setFriction(0.02)
        .setRestitution(restitution)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
      cartB
    );

    meshA = new THREE.Mesh(cartGeom, cartMatA);
    meshB = new THREE.Mesh(cartGeom, cartMatB);
    meshA.castShadow = true;
    meshB.castShadow = true;
    meshA.receiveShadow = true;
    meshB.receiveShadow = true;
    scene.add(meshA, meshB);
    syncRegistry.register(cartA, meshA);
    syncRegistry.register(cartB, meshB);

    cartA.sleep();
    cartB.sleep();
  }

  function removeCarts() {
    if (!cartA || !cartB || !colA || !colB || !meshA || !meshB) {
      return;
    }
    syncRegistry.unregisterBody(cartA);
    syncRegistry.unregisterBody(cartB);
    world.removeCollider(colA, true);
    world.removeCollider(colB, true);
    world.removeRigidBody(cartA);
    world.removeRigidBody(cartB);
    scene.remove(meshA, meshB);
    cartA = null;
    cartB = null;
    colA = null;
    colB = null;
    meshA = null;
    meshB = null;
  }

  const calcMomentum = (m1, v1, m2, v2) => m1 * v1 + m2 * v2;
  const calcKE = (m, v) => 0.5 * m * v * v;

  function applySettingsToCarts() {
    if (!colA || !colB) {
      return;
    }
    colA.setMass(settings.mass1);
    colB.setMass(settings.mass2);
    const restitution = settings.type === "elastic" ? 0.95 : 0.02;
    colA.setRestitution(restitution);
    colB.setRestitution(restitution);
  }

  function setType(type, playSound = false) {
    settings.type = type === "inelastic" ? "inelastic" : "elastic";
    panel.setControls({ type: settings.type });
    modeKnob.rotation.y = settings.type === "elastic" ? 0.25 : 2.25;
    applySettingsToCarts();
    if (playSound) {
      audio?.playSfx("button");
    }
  }

  function reset() {
    removeCarts();
    createCarts();
    applySettingsToCarts();
    launched = false;
    collisionSeen = false;
    captureAfterTimer = -1;
    metrics.pBefore = calcMomentum(settings.mass1, settings.vel1, settings.mass2, settings.vel2);
    metrics.keBefore = calcKE(settings.mass1, settings.vel1) + calcKE(settings.mass2, settings.vel2);
    metrics.pAfter = 0;
    metrics.keAfter = 0;
    metrics.v1 = 0;
    metrics.v2 = 0;
  }

  function launch() {
    if (!cartA || !cartB) {
      return;
    }
    launched = true;
    collisionSeen = false;
    captureAfterTimer = -1;
    leverAnim = 1;
    cartA.wakeUp();
    cartB.wakeUp();
    cartA.setLinvel({ x: settings.vel1, y: 0, z: 0 }, true);
    cartB.setLinvel({ x: settings.vel2, y: 0, z: 0 }, true);
    metrics.pBefore = calcMomentum(settings.mass1, settings.vel1, settings.mass2, settings.vel2);
    metrics.keBefore = calcKE(settings.mass1, settings.vel1) + calcKE(settings.mass2, settings.vel2);
    audio?.playSfx("release");
  }

  const handleInelastic = () => {
    if (!cartA || !cartB) {
      return;
    }
    const va = cartA.linvel().x;
    const vb = cartB.linvel().x;
    const vCommon = (settings.mass1 * va + settings.mass2 * vb) / (settings.mass1 + settings.mass2);
    cartA.setLinvel({ x: vCommon, y: 0, z: 0 }, true);
    cartB.setLinvel({ x: vCommon, y: 0, z: 0 }, true);
  };

  function onCollisionEvent(h1, h2, started) {
    if (!started || !launched || !colA || !colB) {
      return;
    }
    const a = colA.handle;
    const b = colB.handle;
    if (!((h1 === a && h2 === b) || (h1 === b && h2 === a))) {
      return;
    }
    collisionSeen = true;
    captureAfterTimer = 0.35;
    if (settings.type === "inelastic") {
      handleInelastic();
    }
    audio?.playSfx("finish");
  }

  panel = createCollisionPanel({
    initial: settings,
    onChange(next) {
      Object.assign(settings, next);
      setType(settings.type, false);
      panel.setControls(settings);
      applySettingsToCarts();
      metrics.pBefore = calcMomentum(settings.mass1, settings.vel1, settings.mass2, settings.vel2);
      metrics.keBefore = calcKE(settings.mass1, settings.vel1) + calcKE(settings.mass2, settings.vel2);
    },
    onLaunch: launch,
    onReset: () => {
      animateButtonPress(resetButton);
      reset();
      audio?.playSfx("button");
    },
  });

  reset();
  setType(settings.type, false);

  function fixedUpdate(dt) {
    if (!cartA || !cartB) {
      return;
    }

    for (let i = pressAnimations.length - 1; i >= 0; i -= 1) {
      const a = pressAnimations[i];
      a.t += dt * 6;
      const phase = a.t < 0.5 ? a.t / 0.5 : 1 - (a.t - 0.5) / 0.5;
      a.mesh.position.y = a.y - Math.max(0, phase) * 0.05;
      if (a.t >= 1) {
        a.mesh.position.y = a.y;
        pressAnimations.splice(i, 1);
      }
    }

    if (leverAnim > 0) {
      leverAnim = Math.max(0, leverAnim - dt * 2.8);
      launchLever.rotation.z = -0.7 * leverAnim;
    } else {
      launchLever.rotation.z = 0;
    }

    const velA = cartA.linvel();
    const velB = cartB.linvel();
    cartA.setLinvel({ x: velA.x, y: 0, z: 0 }, true);
    cartB.setLinvel({ x: velB.x, y: 0, z: 0 }, true);

    const posA = cartA.translation();
    const posB = cartB.translation();
    if (Math.abs(posA.z - laneZ) > 0.0001) {
      cartA.setTranslation({ x: posA.x, y: posA.y, z: laneZ }, true);
    }
    if (Math.abs(posB.z - laneZ) > 0.0001) {
      cartB.setTranslation({ x: posB.x, y: posB.y, z: laneZ }, true);
    }

    metrics.v1 = velA.x;
    metrics.v2 = velB.x;

    if (collisionSeen && captureAfterTimer >= 0) {
      captureAfterTimer -= dt;
      if (captureAfterTimer <= 0) {
        metrics.pAfter = calcMomentum(settings.mass1, metrics.v1, settings.mass2, metrics.v2);
        metrics.keAfter = calcKE(settings.mass1, metrics.v1) + calcKE(settings.mass2, metrics.v2);
        captureAfterTimer = -1;
      }
    }
  }

  function frameUpdate() {
    panel.setMetrics(metrics);
    projected.copy(panelAnchor).project(camera);
    const visible = projected.z > -1 && projected.z < 1;
    const x = (projected.x * 0.5 + 0.5) * domElement.clientWidth;
    const y = (-projected.y * 0.5 + 0.5) * domElement.clientHeight;
    panel.setScreenPosition(x, y, visible);
  }

  return {
    origin,
    setPanelVisible(visible) {
      panel.setVisible(visible);
    },
    fixedUpdate,
    frameUpdate,
    onCollisionEvent,
    grabbables: [
      {
        name: "Collision Cart A",
        getMesh: () => meshA,
        getBody: () => cartA,
        getSnapTargets: () => [{ position: new THREE.Vector3(startAX, cartY, laneZ), radius: 0.9 }],
        onGrab: () => audio?.playSfx("grab"),
        onDrop({ snapped }) {
          if (snapped) {
            audio?.playSfx("snap");
          }
        },
      },
      {
        name: "Collision Cart B",
        getMesh: () => meshB,
        getBody: () => cartB,
        getSnapTargets: () => [{ position: new THREE.Vector3(startBX, cartY, laneZ), radius: 0.9 }],
        onGrab: () => audio?.playSfx("grab"),
        onDrop({ snapped }) {
          if (snapped) {
            audio?.playSfx("snap");
          }
        },
      },
    ],
    interactables: [
      {
        mesh: launchButton,
        name: "Collision Arena Launch",
        onInteract() {
          animateButtonPress(launchButton);
          audio?.playSfx("button");
          launch();
        },
      },
      {
        mesh: resetButton,
        name: "Collision Arena Reset",
        onInteract() {
          animateButtonPress(resetButton);
          reset();
          audio?.playSfx("button");
        },
      },
      {
        mesh: modeKnob,
        name: "Collision Type Knob",
        onInteract() {
          setType(settings.type === "elastic" ? "inelastic" : "elastic", true);
        },
      },
      {
        mesh: launchLever,
        name: "Collision Launch Lever",
        onInteract() {
          audio?.playSfx("button");
          launch();
        },
      },
    ],
    dispose() {
      panel.dispose();
      removeCarts();
      scene.remove(
        arena,
        laneStripe,
        launchButton,
        resetButton,
        modeKnob,
        leverBase,
        launchLever,
        startMarkerA,
        startMarkerB,
        ...staticMeshes
      );
    },
  };
}
