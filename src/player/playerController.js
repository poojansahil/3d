import * as THREE from "three";

export function createPlayerController({
  camera,
  input,
  RAPIER,
  world,
  startPosition,
  domElement,
}) {
  const playerBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(startPosition.x, startPosition.y, startPosition.z)
      .lockRotations()
      .setLinearDamping(3.2)
  );

  const playerCollider = world.createCollider(
    RAPIER.ColliderDesc.capsule(0.55, 0.35).setFriction(0.0),
    playerBody
  );

  const state = {
    yaw: 0,
    pitch: -0.1,
  };

  const lookSensitivity = 0.0022;
  const dragLookSensitivity = 0.004;
  const hoverLookSensitivity = 0.0018;
  const keyboardLookSpeed = 1.8;
  const speed = 6.4;
  const eyeHeight = 0.45;
  let pointerLocked = false;
  let dragLookActive = false;
  let hoverLookEnabled = false;
  let lastMouseX = 0;
  let lastMouseY = 0;

  const onMouseMove = (event) => {
    if (pointerLocked) {
      state.yaw -= event.movementX * lookSensitivity;
      state.pitch -= event.movementY * lookSensitivity;
      state.pitch = Math.max(-1.2, Math.min(1.2, state.pitch));
      return;
    }

    if (dragLookActive) {
      const dx = event.clientX - lastMouseX;
      const dy = event.clientY - lastMouseY;
      lastMouseX = event.clientX;
      lastMouseY = event.clientY;

      state.yaw -= dx * dragLookSensitivity;
      state.pitch -= dy * dragLookSensitivity;
      state.pitch = Math.max(-1.2, Math.min(1.2, state.pitch));
      return;
    }

    if (hoverLookEnabled) {
      const dx = Number.isFinite(event.movementX) ? event.movementX : event.clientX - lastMouseX;
      const dy = Number.isFinite(event.movementY) ? event.movementY : event.clientY - lastMouseY;
      lastMouseX = event.clientX;
      lastMouseY = event.clientY;

      state.yaw -= dx * hoverLookSensitivity;
      state.pitch -= dy * hoverLookSensitivity;
      state.pitch = Math.max(-1.2, Math.min(1.2, state.pitch));
    }
  };

  const requestLock = () => {
    if (!domElement) {
      return;
    }
    if (document.pointerLockElement !== domElement) {
      domElement.requestPointerLock();
    }
  };

  const onPointerLockChange = () => {
    pointerLocked = document.pointerLockElement === domElement;
  };

  const onMouseDown = (event) => {
    if (event.button === 2) {
      dragLookActive = true;
      lastMouseX = event.clientX;
      lastMouseY = event.clientY;
    }
  };

  const onMouseUp = (event) => {
    if (event.button === 2) {
      dragLookActive = false;
    }
  };

  const onMouseEnterCanvas = (event) => {
    hoverLookEnabled = true;
    lastMouseX = event.clientX;
    lastMouseY = event.clientY;
  };

  const onMouseLeaveCanvas = () => {
    hoverLookEnabled = false;
    dragLookActive = false;
  };

  const onContextMenu = (event) => {
    event.preventDefault();
  };

  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("pointerlockchange", onPointerLockChange);
  if (domElement) {
    domElement.addEventListener("click", requestLock);
    domElement.addEventListener("mousedown", onMouseDown);
    domElement.addEventListener("mouseup", onMouseUp);
    domElement.addEventListener("mouseenter", onMouseEnterCanvas);
    domElement.addEventListener("mouseleave", onMouseLeaveCanvas);
    domElement.addEventListener("contextmenu", onContextMenu);
  }

  const tmpForward = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpMove = new THREE.Vector3();

  const applyCamera = () => {
    const p = playerBody.translation();
    camera.position.set(p.x, p.y + eyeHeight, p.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = state.yaw;
    camera.rotation.x = state.pitch;
  };

  const fixedUpdate = (dt = 1 / 60) => {
    if (input.isDown("ArrowLeft")) state.yaw += keyboardLookSpeed * dt;
    if (input.isDown("ArrowRight")) state.yaw -= keyboardLookSpeed * dt;
    if (input.isDown("ArrowUp")) state.pitch += keyboardLookSpeed * dt * 0.7;
    if (input.isDown("ArrowDown")) state.pitch -= keyboardLookSpeed * dt * 0.7;
    state.pitch = Math.max(-1.2, Math.min(1.2, state.pitch));

    // Camera-forward on the ground plane with YXZ yaw convention.
    tmpForward.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
    tmpRight.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    tmpMove.set(0, 0, 0);

    if (input.isDown("KeyW")) tmpMove.add(tmpForward);
    if (input.isDown("KeyS")) tmpMove.sub(tmpForward);
    if (input.isDown("KeyA")) tmpMove.sub(tmpRight);
    if (input.isDown("KeyD")) tmpMove.add(tmpRight);

    if (tmpMove.lengthSq() > 0.0001) {
      tmpMove.normalize().multiplyScalar(speed);
    }

    const vel = playerBody.linvel();
    playerBody.setLinvel({ x: tmpMove.x, y: vel.y, z: tmpMove.z }, true);
  };

  return {
    body: playerBody,
    collider: playerCollider,
    fixedUpdate,
    frameUpdate: applyCamera,
    teleport(position) {
      playerBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
      playerBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
      playerBody.setTranslation(position, true);
      applyCamera();
    },
    dispose() {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      if (domElement) {
        domElement.removeEventListener("click", requestLock);
        domElement.removeEventListener("mousedown", onMouseDown);
        domElement.removeEventListener("mouseup", onMouseUp);
        domElement.removeEventListener("mouseenter", onMouseEnterCanvas);
        domElement.removeEventListener("mouseleave", onMouseLeaveCanvas);
        domElement.removeEventListener("contextmenu", onContextMenu);
      }
    },
  };
}
