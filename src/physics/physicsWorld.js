import RAPIER from "@dimforge/rapier3d-compat";

export async function createPhysicsWorld() {
  try {
    await RAPIER.init({});
  } catch (error) {
    throw new Error(`Failed to initialize Rapier: ${error.message}`);
  }

  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  const eventQueue = new RAPIER.EventQueue(true);

  return { RAPIER, world, eventQueue };
}
