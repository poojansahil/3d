import * as THREE from "three";
import { createPendulumPanel } from "../ui/pendulumPanel.js";

export function createPendulumCorner({
  scene,
  world,
  RAPIER,
  syncRegistry,
  camera,
  domElement,
  audio = null,
}) {
  const origin = new THREE.Vector3(11.2, 0, 0);
  const settings = {
    length: 2.2,
    damping: 0.04,
    startAngle: 24,
  };

  const metrics = {
    angle: settings.startAngle,
    period: 0,
  };

  const fixedBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xbecbd8, roughness: 0.56, metalness: 0.3 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x6484a6,
    emissive: 0x1d3f62,
    emissiveIntensity: 0.14,
    roughness: 0.4,
    metalness: 0.42,
  });
  const bobMat = new THREE.MeshStandardMaterial({ color: 0xd99b3d, roughness: 0.36, metalness: 0.28 });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x7f93a8, roughness: 0.34, metalness: 0.6 });

  const frameBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.36, 4.0), frameMat);
  frameBase.position.set(origin.x, 0.54, origin.z);
  scene.add(frameBase);

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 0.26), frameMat);
  const rightPost = leftPost.clone();
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 0.26), frameMat);
  leftPost.position.set(origin.x - 1.05, 2.28, origin.z);
  rightPost.position.set(origin.x + 1.05, 2.28, origin.z);
  topBeam.position.set(origin.x, 4.0, origin.z);
  scene.add(leftPost, rightPost, topBeam);

  world.createCollider(RAPIER.ColliderDesc.cuboid(2.1, 0.18, 2.0).setTranslation(origin.x, 0.54, origin.z), fixedBody);
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.12, 1.8, 0.13).setTranslation(origin.x - 1.05, 2.28, origin.z),
    fixedBody
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.12, 1.8, 0.13).setTranslation(origin.x + 1.05, 2.28, origin.z),
    fixedBody
  );
  world.createCollider(RAPIER.ColliderDesc.cuboid(1.2, 0.11, 0.13).setTranslation(origin.x, 4.0, origin.z), fixedBody);

  const pivotPoint = new THREE.Vector3(origin.x, 3.86, origin.z);
  const pivotVisual = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), accentMat.clone());
  pivotVisual.position.copy(pivotPoint);
  scene.add(pivotVisual);

  const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 12), rodMat);
  scene.add(rodMesh);

  const startButton = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.15, 18), accentMat.clone());
  const resetButton = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.15, 18), accentMat.clone());
  startButton.position.set(origin.x - 0.62, 0.92, 2.25);
  resetButton.position.set(origin.x + 0.62, 0.92, 2.25);
  scene.add(startButton, resetButton);

  const angleKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 24), accentMat.clone());
  angleKnob.rotation.z = Math.PI / 2;
  angleKnob.position.set(origin.x - 1.45, 0.95, 2.25);
  scene.add(angleKnob);

  const leverBase = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), accentMat.clone());
  leverBase.position.set(origin.x + 1.45, 0.88, 2.28);
  const startLever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), accentMat.clone());
  startLever.position.set(origin.x + 1.45, 1.13, 2.28);
  scene.add(leverBase, startLever);

  const bobStartMarker = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.022, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x8ec5ff, emissive: 0x1f5888, emissiveIntensity: 0.3 })
  );
  bobStartMarker.rotation.x = Math.PI / 2;
  scene.add(bobStartMarker);

  let anchorBody = null;
  let bobBody = null;
  let bobCollider = null;
  let bobMesh = null;
  let pendulumJoint = null;
  let leverAnim = 0;

  let running = false;
  let simulationTime = 0;
  let previousAngle = settings.startAngle;
  let lastCrossing = null;

  const pressedButtons = [];
  const tmpDir = new THREE.Vector3();
  const tmpMid = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const panelAnchor = new THREE.Vector3(origin.x, 1.3, 2.9);
  const projected = new THREE.Vector3();
  let bobStartPosition = new THREE.Vector3();

  function pressButton(mesh) {
    pressedButtons.push({ mesh, t: 0, y: mesh.position.y });
  }

  function angleToBobPosition(angleDeg, length) {
    const angle = THREE.MathUtils.degToRad(angleDeg);
    return new THREE.Vector3(
      pivotPoint.x + Math.sin(angle) * length,
      pivotPoint.y - Math.cos(angle) * length,
      pivotPoint.z
    );
  }

  function updateStartMarker() {
    bobStartPosition = angleToBobPosition(settings.startAngle, settings.length);
    bobStartMarker.position.set(bobStartPosition.x, bobStartPosition.y - 0.33, bobStartPosition.z);
    angleKnob.rotation.y = ((settings.startAngle + 70) / 140) * Math.PI * 1.8;
  }

  function removePendulumBodies() {
    if (pendulumJoint) {
      world.removeImpulseJoint(pendulumJoint, true);
      pendulumJoint = null;
    }
    if (bobBody && bobCollider) {
      syncRegistry.unregisterBody(bobBody);
      world.removeCollider(bobCollider, true);
      world.removeRigidBody(bobBody);
    }
    if (anchorBody) {
      world.removeRigidBody(anchorBody);
    }
    if (bobMesh) {
      scene.remove(bobMesh);
      bobMesh = null;
    }
    anchorBody = null;
    bobBody = null;
    bobCollider = null;
  }

  function buildPendulumBodies() {
    removePendulumBodies();
    updateStartMarker();

    const bobPosition = bobStartPosition.clone();
    const startRad = THREE.MathUtils.degToRad(settings.startAngle);

    anchorBody = world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(pivotPoint.x, pivotPoint.y, pivotPoint.z)
    );
    bobBody = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(bobPosition.x, bobPosition.y, bobPosition.z)
        .setLinearDamping(settings.damping)
        .setAngularDamping(settings.damping * 0.7)
    );

    bobCollider = world.createCollider(
      RAPIER.ColliderDesc.ball(0.3).setMass(1.8).setFriction(0.24).setRestitution(0.02),
      bobBody
    );

    pendulumJoint = world.createImpulseJoint(
      RAPIER.JointData.revolute(
        { x: 0, y: 0, z: 0 },
        { x: -Math.sin(startRad) * settings.length, y: Math.cos(startRad) * settings.length, z: 0 },
        { x: 0, y: 0, z: 1 }
      ),
      anchorBody,
      bobBody,
      true
    );

    bobMesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 20), bobMat);
    bobMesh.castShadow = true;
    bobMesh.receiveShadow = true;
    scene.add(bobMesh);
    syncRegistry.register(bobBody, bobMesh);

    bobBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    bobBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    bobBody.sleep();
  }

  function getCurrentAngleDeg() {
    if (!bobBody) {
      return settings.startAngle;
    }
    const p = bobBody.translation();
    return THREE.MathUtils.radToDeg(Math.atan2(p.x - pivotPoint.x, -(p.y - pivotPoint.y)));
  }

  function updateRod() {
    if (!bobBody) {
      return;
    }
    const p = bobBody.translation();
    tmpDir.set(p.x, p.y, p.z).sub(pivotPoint);
    const length = Math.max(0.0001, tmpDir.length());
    tmpMid.copy(pivotPoint).addScaledVector(tmpDir, 0.5);
    rodMesh.position.copy(tmpMid);
    rodMesh.scale.set(1, length, 1);
    rodMesh.quaternion.setFromUnitVectors(up, tmpDir.normalize());
  }

  function setStartAngle(value, playSound = false) {
    settings.startAngle = Math.max(-70, Math.min(70, Math.round(value)));
    panel.setControls({ startAngle: settings.startAngle });
    updateStartMarker();
    reset();
    if (playSound) {
      audio?.playSfx("button");
    }
  }

  function reset() {
    running = false;
    simulationTime = 0;
    lastCrossing = null;
    previousAngle = settings.startAngle;
    metrics.period = 0;
    metrics.angle = settings.startAngle;
    buildPendulumBodies();
    updateRod();
  }

  function start() {
    if (!bobBody) {
      return;
    }
    running = true;
    simulationTime = 0;
    lastCrossing = null;
    previousAngle = getCurrentAngleDeg();
    metrics.period = 0;
    bobBody.wakeUp();
    leverAnim = 1;
    audio?.playSfx("release");
  }

  const panel = createPendulumPanel({
    initial: settings,
    onChange(next) {
      Object.assign(settings, next);
      panel.setControls(settings);
      reset();
    },
    onStart: start,
    onReset() {
      pressButton(resetButton);
      reset();
      audio?.playSfx("button");
    },
  });

  reset();

  function fixedUpdate(dt) {
    for (let i = pressedButtons.length - 1; i >= 0; i -= 1) {
      const item = pressedButtons[i];
      item.t += dt * 6;
      const phase = item.t < 0.5 ? item.t / 0.5 : 1 - (item.t - 0.5) / 0.5;
      item.mesh.position.y = item.y - Math.max(0, phase) * 0.05;
      if (item.t >= 1) {
        item.mesh.position.y = item.y;
        pressedButtons.splice(i, 1);
      }
    }

    if (leverAnim > 0) {
      leverAnim = Math.max(0, leverAnim - dt * 2.8);
      startLever.rotation.z = -0.72 * leverAnim;
    } else {
      startLever.rotation.z = 0;
    }

    if (!bobBody) {
      return;
    }

    metrics.angle = getCurrentAngleDeg();
    updateRod();

    if (!running) {
      previousAngle = metrics.angle;
      return;
    }

    simulationTime += dt;
    const angularVelocity = (metrics.angle - previousAngle) / dt;
    const crossedUpward = previousAngle <= 0 && metrics.angle > 0 && angularVelocity > 0;
    if (crossedUpward) {
      if (lastCrossing !== null && simulationTime - lastCrossing > 0.35) {
        metrics.period = simulationTime - lastCrossing;
      }
      lastCrossing = simulationTime;
      audio?.playSfx("finish");
    }
    previousAngle = metrics.angle;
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
    grabbables: [
      {
        name: "Pendulum Bob",
        getMesh: () => bobMesh,
        getBody: () => bobBody,
        getSnapTargets: () => [{ position: bobStartPosition.clone(), radius: 0.8 }],
        onGrab: () => {
          running = false;
          audio?.playSfx("grab");
        },
        onDrop({ snapped }) {
          if (snapped) {
            running = false;
            previousAngle = settings.startAngle;
            metrics.period = 0;
            audio?.playSfx("snap");
          }
        },
      },
    ],
    interactables: [
      {
        mesh: startButton,
        name: "Pendulum Start",
        onInteract() {
          pressButton(startButton);
          audio?.playSfx("button");
          start();
        },
      },
      {
        mesh: resetButton,
        name: "Pendulum Reset",
        onInteract() {
          pressButton(resetButton);
          reset();
          audio?.playSfx("button");
        },
      },
      {
        mesh: angleKnob,
        name: "Pendulum Angle Knob (+5 deg)",
        onInteract() {
          const next = settings.startAngle >= 65 ? -70 : settings.startAngle + 5;
          setStartAngle(next, true);
        },
      },
      {
        mesh: startLever,
        name: "Pendulum Start Lever",
        onInteract() {
          audio?.playSfx("button");
          start();
        },
      },
    ],
    dispose() {
      panel.dispose();
      removePendulumBodies();
      scene.remove(
        frameBase,
        leftPost,
        rightPost,
        topBeam,
        pivotVisual,
        rodMesh,
        startButton,
        resetButton,
        angleKnob,
        leverBase,
        startLever,
        bobStartMarker
      );
    },
  };
}
