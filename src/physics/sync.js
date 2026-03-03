export function createSyncRegistry() {
  const entries = [];

  return {
    register(body, mesh) {
      entries.push({ body, mesh });
    },
    unregisterBody(body) {
      const idx = entries.findIndex((entry) => entry.body === body);
      if (idx >= 0) {
        entries.splice(idx, 1);
      }
    },
    syncAll() {
      for (const entry of entries) {
        const translation = entry.body.translation();
        const rotation = entry.body.rotation();

        entry.mesh.position.set(translation.x, translation.y, translation.z);
        entry.mesh.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      }
    },
  };
}
