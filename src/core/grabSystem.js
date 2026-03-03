import * as THREE from "three";

export function createGrabSystem({ camera, input, maxDistance = 3.4 }) {
  const raycaster = new THREE.Raycaster();
  const ndcCenter = new THREE.Vector2(0, 0);
  const intersections = [];
  const tmpDir = new THREE.Vector3();
  const targetPos = new THREE.Vector3();
  const currentPos = new THREE.Vector3();

  const entries = [];
  let hovered = null;
  let holding = null;

  const resolveBody = (entry) => (entry.getBody ? entry.getBody() : entry.body || null);
  const resolveMesh = (entry) => (entry.getMesh ? entry.getMesh() : entry.mesh || null);
  const resolveSnapTargets = (entry) =>
    typeof entry.getSnapTargets === "function" ? entry.getSnapTargets() || [] : entry.snapTargets || [];

  const registerGrabbable = (entry) => {
    entries.push(entry);
  };

  const pickup = (entry) => {
    const body = resolveBody(entry);
    if (!body || !body.isValid()) {
      return false;
    }

    holding = {
      entry,
      body,
      gravityScale: body.gravityScale(),
      linearDamping: body.linearDamping(),
      angularDamping: body.angularDamping(),
      distance: 2.1,
    };
    body.setGravityScale(0, true);
    body.setLinearDamping(8.0);
    body.setAngularDamping(8.0);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    body.wakeUp();
    if (entry.onGrab) {
      entry.onGrab();
    }
    return true;
  };

  const drop = () => {
    if (!holding) {
      return false;
    }

    const { entry, body } = holding;
    let snapped = false;
    let snappedTarget = null;

    if (body && body.isValid()) {
      const t = body.translation();
      const p = new THREE.Vector3(t.x, t.y, t.z);
      const targets = resolveSnapTargets(entry);

      for (const target of targets) {
        const radius = target.radius ?? 0.75;
        if (p.distanceTo(target.position) <= radius) {
          body.setTranslation(
            { x: target.position.x, y: target.position.y, z: target.position.z },
            true
          );
          if (target.rotation) {
            body.setRotation(
              {
                x: target.rotation.x,
                y: target.rotation.y,
                z: target.rotation.z,
                w: target.rotation.w,
              },
              true
            );
          }
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          body.setAngvel({ x: 0, y: 0, z: 0 }, true);
          body.sleep();
          snapped = true;
          snappedTarget = target;
          break;
        }
      }

      if (body.isValid()) {
        body.setGravityScale(holding.gravityScale, true);
        body.setLinearDamping(holding.linearDamping);
        body.setAngularDamping(holding.angularDamping);
      }
    }

    if (entry.onDrop) {
      entry.onDrop({ snapped, target: snappedTarget || null });
    }
    holding = null;
    return snapped;
  };

  const update = () => {
    intersections.length = 0;

    const meshes = [];
    for (const entry of entries) {
      const mesh = resolveMesh(entry);
      if (mesh) {
        meshes.push(mesh);
      }
    }
    raycaster.setFromCamera(ndcCenter, camera);
    raycaster.intersectObjects(meshes, false, intersections);

    hovered = null;
    if (!holding && intersections.length > 0 && intersections[0].distance <= maxDistance) {
      const hit = intersections[0].object;
      hovered = entries.find((entry) => resolveMesh(entry) === hit) || null;
    }

    let snapped = false;
    if (input.consumePressed("KeyG")) {
      if (holding) {
        snapped = drop();
      } else if (hovered) {
        pickup(hovered);
      }
    }

    return {
      hoveredName: hovered?.name || "",
      holdingName: holding?.entry?.name || "",
      snapped,
      isHolding: Boolean(holding),
    };
  };

  const fixedUpdate = (dt) => {
    if (!holding || !holding.body || !holding.body.isValid()) {
      return;
    }

    camera.getWorldDirection(tmpDir).normalize();
    targetPos.copy(camera.position).addScaledVector(tmpDir, holding.distance);
    targetPos.y -= 0.28;

    const t = holding.body.translation();
    currentPos.set(t.x, t.y, t.z).lerp(targetPos, Math.min(1, dt * 13));
    holding.body.setTranslation(
      { x: currentPos.x, y: currentPos.y, z: currentPos.z },
      true
    );
    holding.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    holding.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
  };

  return {
    registerGrabbable,
    update,
    fixedUpdate,
    dispose() {
      if (holding) {
        drop();
      }
    },
  };
}
