import * as THREE from "three";
import { createRampPanel } from "../ui/rampPanel.js";

export function createRampLab({
  scene,
  world,
  RAPIER,
  syncRegistry,
  camera,
  domElement,
  audio = null,
}) {
  const stationOrigin = new THREE.Vector3(-11.2, 0, 0);
  const blockSize = 0.7;
  const rampSize = { x: 7.5, y: 0.5, z: 2.8 };
  const railHeight = 0.24;
  const railWidth = 0.12;
  const gateSize = { x: 0.16, y: 0.38, z: 1.35 };
  const gateTravelZ = rampSize.z * 0.55;
  const gateAlong = -rampSize.x * 0.5 + 1.45;

  const settings = {
    angle: 25,
    friction: 0.35,
    mass: 2.0,
  };

  const metrics = {
    released: false,
    finished: false,
    time: 0,
    currentSpeed: 0,
    maxSpeed: 0,
  };

  const fixedBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  let blockStartPosition = new THREE.Vector3();
  let blockStartRotation = new THREE.Quaternion();

  const platformMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.4, 2.8),
    new THREE.MeshStandardMaterial({ color: 0xd2dae2, roughness: 0.56, metalness: 0.2 })
  );
  platformMesh.receiveShadow = true;
  platformMesh.castShadow = true;
  scene.add(platformMesh);

  const platformPos = new THREE.Vector3(stationOrigin.x - 4.6, 2.65, 0);
  platformMesh.position.copy(platformPos);
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(1.2, 0.2, 1.4)
      .setTranslation(platformPos.x, platformPos.y, platformPos.z)
      .setFriction(settings.friction),
    fixedBody
  );

  const rampMesh = new THREE.Mesh(
    new THREE.BoxGeometry(rampSize.x, rampSize.y, rampSize.z),
    new THREE.MeshStandardMaterial({ color: 0xc9d4de, roughness: 0.4, metalness: 0.36 })
  );
  rampMesh.receiveShadow = true;
  rampMesh.castShadow = true;
  scene.add(rampMesh);

  const railMat = new THREE.MeshStandardMaterial({ color: 0x708398, roughness: 0.38, metalness: 0.46 });
  const supportMat = new THREE.MeshStandardMaterial({ color: 0xaec0d1, roughness: 0.58, metalness: 0.18 });
  const controlMat = new THREE.MeshStandardMaterial({
    color: 0x6c89a8,
    emissive: 0x173553,
    emissiveIntensity: 0.2,
    roughness: 0.34,
    metalness: 0.45,
  });

  const leftRailMesh = new THREE.Mesh(new THREE.BoxGeometry(rampSize.x * 0.98, railHeight, railWidth), railMat);
  const rightRailMesh = leftRailMesh.clone();
  leftRailMesh.castShadow = true;
  rightRailMesh.castShadow = true;
  leftRailMesh.receiveShadow = true;
  rightRailMesh.receiveShadow = true;
  scene.add(leftRailMesh, rightRailMesh);

  const supportLegA = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.7, 0.2), supportMat);
  const supportLegB = supportLegA.clone();
  const supportBeam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 0.2), supportMat);
  supportLegA.castShadow = true;
  supportLegB.castShadow = true;
  supportBeam.castShadow = true;
  supportLegA.receiveShadow = true;
  supportLegB.receiveShadow = true;
  supportBeam.receiveShadow = true;
  scene.add(supportLegA, supportLegB, supportBeam);

  const gateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(gateSize.x, gateSize.y, gateSize.z),
    new THREE.MeshStandardMaterial({ color: 0x6f87a1, roughness: 0.4, metalness: 0.52 })
  );
  gateMesh.castShadow = true;
  gateMesh.receiveShadow = true;
  scene.add(gateMesh);

  const finishX = stationOrigin.x + 4.7;
  const finishMat = new THREE.MeshStandardMaterial({
    color: 0x35c773,
    emissive: 0x1a7f4b,
    emissiveIntensity: 0.42,
  });
  const finishMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 3.2), finishMat);
  finishMesh.receiveShadow = true;
  finishMesh.position.set(finishX, 0.04, 0);
  scene.add(finishMesh);

  const finishCollider = world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.12, 0.45, 1.6)
      .setTranslation(finishX, 0.45, 0)
      .setSensor(true)
      .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
    fixedBody
  );

  const releaseButtonMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.16, 18),
    controlMat.clone()
  );
  const resetButtonMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.16, 18),
    controlMat.clone()
  );
  releaseButtonMesh.position.set(stationOrigin.x - 0.65, 0.92, 2.3);
  resetButtonMesh.position.set(stationOrigin.x + 0.65, 0.92, 2.3);
  scene.add(releaseButtonMesh, resetButtonMesh);

  const angleKnobMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.12, 24),
    controlMat.clone()
  );
  angleKnobMesh.rotation.z = Math.PI / 2;
  angleKnobMesh.position.set(stationOrigin.x - 1.45, 0.95, 2.25);
  scene.add(angleKnobMesh);

  const leverBaseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), controlMat.clone());
  leverBaseMesh.position.set(stationOrigin.x + 1.4, 0.88, 2.28);
  const launchLeverMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), controlMat.clone());
  launchLeverMesh.position.set(stationOrigin.x + 1.4, 1.13, 2.28);
  scene.add(leverBaseMesh, launchLeverMesh);

  const startMarker = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.03, 12, 28),
    new THREE.MeshStandardMaterial({
      color: 0x8bc7ff,
      emissive: 0x225e90,
      emissiveIntensity: 0.38,
      roughness: 0.3,
      metalness: 0.24,
    })
  );
  startMarker.rotation.x = Math.PI / 2;
  scene.add(startMarker);

  let rampCollider = null;
  let blockBody = null;
  let blockCollider = null;
  let blockMesh = null;
  let gateCollider = null;
  let gateProgress = 0;
  let gateOpening = false;
  let gateClosedPos = new THREE.Vector3();
  let gateOpenPos = new THREE.Vector3();
  let leverAnim = 0;

  const buttonAnimations = [];
  const panelAnchor = new THREE.Vector3(stationOrigin.x, 1.35, 2.9);
  const projected = new THREE.Vector3();

  const animateButtonPress = (mesh) => {
    buttonAnimations.push({ mesh, t: 0, y: mesh.position.y });
  };

  function computeRampFrame(angleDeg) {
    const angle = (angleDeg * Math.PI) / 180;
    const center = new THREE.Vector3(stationOrigin.x, 1.1, 0);
    const tangent = new THREE.Vector3(Math.cos(angle), -Math.sin(angle), 0);
    const normal = new THREE.Vector3(Math.sin(angle), Math.cos(angle), 0);
    return { angle, center, tangent, normal };
  }

  function getSurfacePoint(frame, along, side = 0) {
    const point = frame.center.clone();
    point.addScaledVector(frame.tangent, along);
    point.addScaledVector(frame.normal, rampSize.y * 0.5);
    point.z += side;
    return point;
  }

  function getBlockStartTransform() {
    const frame = computeRampFrame(settings.angle);
    const position = getSurfacePoint(frame, -rampSize.x * 0.5 + 0.85, 0).addScaledVector(
      frame.normal,
      blockSize * 0.5 + 0.03
    );
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -frame.angle));
    return { position, rotation };
  }

  function setAngle(value, playSound = false) {
    const clamped = Math.max(10, Math.min(45, Math.round(value)));
    settings.angle = clamped;
    angleKnobMesh.rotation.y = ((clamped - 10) / 35) * Math.PI * 1.8;
    panel.setControls({ angle: clamped });
    rebuildRamp();
    resetTrial();
    if (playSound) {
      audio?.playSfx("button");
    }
  }

  function setFriction(value) {
    settings.friction = Math.max(0, Math.min(1, value));
    panel.setControls({ friction: settings.friction });
    if (rampCollider) {
      rampCollider.setFriction(settings.friction);
    }
    if (blockCollider) {
      blockCollider.setFriction(settings.friction);
    }
  }

  function setMass(value) {
    settings.mass = Math.max(0.5, Math.min(10, value));
    panel.setControls({ mass: settings.mass });
    if (blockCollider) {
      blockCollider.setMass(settings.mass);
    }
  }

  function rebuildRamp() {
    if (rampCollider) {
      world.removeCollider(rampCollider, true);
      rampCollider = null;
    }

    const frame = computeRampFrame(settings.angle);
    angleKnobMesh.rotation.y = ((settings.angle - 10) / 35) * Math.PI * 1.8;
    rampMesh.position.copy(frame.center);
    rampMesh.rotation.set(0, 0, -frame.angle);

    const q = new THREE.Quaternion().setFromEuler(rampMesh.rotation);
    rampCollider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(rampSize.x / 2, rampSize.y / 2, rampSize.z / 2)
        .setTranslation(frame.center.x, frame.center.y, frame.center.z)
        .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setFriction(settings.friction),
      fixedBody
    );

    const railSideOffset = rampSize.z * 0.5 - railWidth * 0.65;
    const railLift = railHeight * 0.5 + 0.01;
    leftRailMesh.position
      .copy(getSurfacePoint(frame, 0, -railSideOffset))
      .addScaledVector(frame.normal, railLift);
    rightRailMesh.position
      .copy(getSurfacePoint(frame, 0, railSideOffset))
      .addScaledVector(frame.normal, railLift);
    leftRailMesh.rotation.copy(rampMesh.rotation);
    rightRailMesh.rotation.copy(rampMesh.rotation);

    const supportAlong = -rampSize.x * 0.34;
    const supportTop = getSurfacePoint(frame, supportAlong, 0).addScaledVector(frame.normal, -0.04);
    const groundY = 0.12;
    const legHeight = Math.max(1.1, supportTop.y - groundY);
    const lateral = 0.72;

    supportLegA.scale.set(1, legHeight / 1.7, 1);
    supportLegB.scale.set(1, legHeight / 1.7, 1);
    supportLegA.position.set(supportTop.x, groundY + legHeight * 0.5, supportTop.z - lateral);
    supportLegB.position.set(supportTop.x, groundY + legHeight * 0.5, supportTop.z + lateral);
    supportBeam.position.set(supportTop.x, supportTop.y - 0.02, supportTop.z);

    gateClosedPos = getSurfacePoint(frame, gateAlong, 0).addScaledVector(
      frame.normal,
      gateSize.y * 0.5 + 0.015
    );
    gateOpenPos = gateClosedPos.clone();
    gateOpenPos.z += gateTravelZ;
    gateMesh.rotation.copy(rampMesh.rotation);

    if (gateCollider) {
      world.removeCollider(gateCollider, true);
      gateCollider = null;
    }

    const gatePos = gateClosedPos.clone().lerp(gateOpenPos, gateProgress);
    gateMesh.position.copy(gatePos);

    if (gateProgress < 0.98) {
      gateCollider = world.createCollider(
        RAPIER.ColliderDesc.cuboid(gateSize.x / 2, gateSize.y / 2, gateSize.z / 2)
          .setTranslation(gatePos.x, gatePos.y, gatePos.z)
          .setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
          .setFriction(0.6),
        fixedBody
      );
    }

    const start = getBlockStartTransform();
    blockStartPosition.copy(start.position);
    blockStartRotation.copy(start.rotation);
    startMarker.position.set(start.position.x, start.position.y - blockSize * 0.48, start.position.z);
    startMarker.rotation.z = -frame.angle;
  }

  function createBlock() {
    const start = getBlockStartTransform();
    blockStartPosition.copy(start.position);
    blockStartRotation.copy(start.rotation);

    blockBody = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(start.position.x, start.position.y, start.position.z)
        .setLinearDamping(0.03)
        .setAngularDamping(0.08)
    );
    blockBody.setRotation(
      {
        x: start.rotation.x,
        y: start.rotation.y,
        z: start.rotation.z,
        w: start.rotation.w,
      },
      true
    );

    blockCollider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(blockSize / 2, blockSize / 2, blockSize / 2)
        .setFriction(settings.friction)
        .setMass(settings.mass)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
      blockBody
    );

    blockMesh = new THREE.Mesh(
      new THREE.BoxGeometry(blockSize, blockSize, blockSize),
      new THREE.MeshStandardMaterial({ color: 0xd8952f, roughness: 0.42, metalness: 0.22 })
    );
    blockMesh.castShadow = true;
    blockMesh.receiveShadow = true;
    scene.add(blockMesh);
    syncRegistry.register(blockBody, blockMesh);
    blockBody.sleep();
  }

  function removeBlock() {
    if (!blockBody || !blockCollider || !blockMesh) {
      return;
    }
    syncRegistry.unregisterBody(blockBody);
    world.removeCollider(blockCollider, true);
    world.removeRigidBody(blockBody);
    scene.remove(blockMesh);
    blockBody = null;
    blockCollider = null;
    blockMesh = null;
  }

  function setBlockAtStart() {
    if (!blockBody) {
      return;
    }
    blockBody.setTranslation(
      { x: blockStartPosition.x, y: blockStartPosition.y, z: blockStartPosition.z },
      true
    );
    blockBody.setRotation(
      {
        x: blockStartRotation.x,
        y: blockStartRotation.y,
        z: blockStartRotation.z,
        w: blockStartRotation.w,
      },
      true
    );
    blockBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    blockBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    blockBody.sleep();
  }

  function prepareTrialState() {
    gateProgress = 0;
    gateOpening = false;
    metrics.released = false;
    metrics.finished = false;
    metrics.time = 0;
    metrics.currentSpeed = 0;
    metrics.maxSpeed = 0;
    rebuildRamp();
    setBlockAtStart();
  }

  function resetTrial() {
    removeBlock();
    createBlock();
    prepareTrialState();
  }

  function releaseBlock() {
    if (!blockBody || metrics.released || metrics.finished) {
      return;
    }
    gateOpening = true;
    leverAnim = 1;
    if (gateCollider) {
      world.removeCollider(gateCollider, true);
      gateCollider = null;
    }
    metrics.released = true;
    blockBody.wakeUp();
    audio?.playSfx("release");
  }

  const panel = createRampPanel({
    initial: settings,
    onAngle: (value) => setAngle(value, false),
    onFriction: setFriction,
    onMass: setMass,
    onReset: () => {
      animateButtonPress(resetButtonMesh);
      resetTrial();
      audio?.playSfx("button");
    },
    onRelease: () => {
      animateButtonPress(releaseButtonMesh);
      releaseBlock();
    },
  });

  resetTrial();

  function onCollisionEvent(h1, h2, started) {
    if (!started || !blockCollider || !blockBody) {
      return;
    }

    const blockHandle = blockCollider.handle;
    const finishHandle = finishCollider.handle;
    const hit =
      (h1 === finishHandle && h2 === blockHandle) ||
      (h2 === finishHandle && h1 === blockHandle);

    if (hit && metrics.released && !metrics.finished) {
      metrics.finished = true;
      blockBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      blockBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
      blockBody.sleep();
      audio?.playSfx("finish");
    }
  }

  function fixedUpdate(dt) {
    for (let i = buttonAnimations.length - 1; i >= 0; i -= 1) {
      const item = buttonAnimations[i];
      item.t += dt * 6;
      const phase = item.t < 0.5 ? item.t / 0.5 : 1 - (item.t - 0.5) / 0.5;
      item.mesh.position.y = item.y - Math.max(0, phase) * 0.05;
      if (item.t >= 1) {
        item.mesh.position.y = item.y;
        buttonAnimations.splice(i, 1);
      }
    }

    if (leverAnim > 0) {
      leverAnim = Math.max(0, leverAnim - dt * 2.8);
      launchLeverMesh.rotation.z = -0.72 * leverAnim;
    } else {
      launchLeverMesh.rotation.z = 0;
    }

    if (gateOpening && gateProgress < 1) {
      gateProgress = Math.min(1, gateProgress + dt * 3);
      gateMesh.position.copy(gateClosedPos).lerp(gateOpenPos, gateProgress);
    }

    if (blockBody) {
      const v = blockBody.linvel();
      metrics.currentSpeed = Math.hypot(v.x, v.y, v.z);
      metrics.maxSpeed = Math.max(metrics.maxSpeed, metrics.currentSpeed);
    } else {
      metrics.currentSpeed = 0;
    }

    if (metrics.released && !metrics.finished) {
      metrics.time += dt;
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
    stationOrigin,
    setPanelVisible(visible) {
      panel.setVisible(visible);
    },
    fixedUpdate,
    frameUpdate,
    onCollisionEvent,
    grabbables: [
      {
        name: "Ramp Block",
        getMesh: () => blockMesh,
        getBody: () => blockBody,
        getSnapTargets: () => [
          {
            position: blockStartPosition.clone(),
            rotation: blockStartRotation.clone(),
            radius: 0.78,
          },
        ],
        onGrab: () => audio?.playSfx("grab"),
        onDrop({ snapped }) {
          if (snapped) {
            prepareTrialState();
            audio?.playSfx("snap");
          }
        },
      },
    ],
    interactables: [
      {
        mesh: releaseButtonMesh,
        name: "Ramp Release",
        onInteract() {
          animateButtonPress(releaseButtonMesh);
          audio?.playSfx("button");
          releaseBlock();
        },
      },
      {
        mesh: resetButtonMesh,
        name: "Ramp Reset",
        onInteract() {
          animateButtonPress(resetButtonMesh);
          resetTrial();
          audio?.playSfx("button");
        },
      },
      {
        mesh: angleKnobMesh,
        name: "Ramp Angle Knob (+5 deg)",
        onInteract() {
          const next = settings.angle >= 45 ? 10 : settings.angle + 5;
          setAngle(next, true);
        },
      },
      {
        mesh: launchLeverMesh,
        name: "Ramp Launch Lever",
        onInteract() {
          audio?.playSfx("button");
          releaseBlock();
        },
      },
    ],
    dispose() {
      panel.dispose();
      removeBlock();
      if (gateCollider) {
        world.removeCollider(gateCollider, true);
      }
      if (rampCollider) {
        world.removeCollider(rampCollider, true);
      }
      scene.remove(
        platformMesh,
        rampMesh,
        leftRailMesh,
        rightRailMesh,
        supportLegA,
        supportLegB,
        supportBeam,
        gateMesh,
        finishMesh,
        releaseButtonMesh,
        resetButtonMesh,
        angleKnobMesh,
        leverBaseMesh,
        launchLeverMesh,
        startMarker
      );
    },
  };
}
