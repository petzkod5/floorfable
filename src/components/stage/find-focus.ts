import { Material, Mesh, Raycaster, Vector2, Vector3 } from "three";
import type { Object3D, PerspectiveCamera, Scene } from "three";

import { SkyMaterial } from "./sky/sky-material.ts";

const MIDDLE = new Vector2(0, 0);

export function findFocus(scene: Scene, camera: PerspectiveCamera, at: Vector2 = MIDDLE): number {
  const solid: Object3D[] = [];
  scene.traverseVisible((thing) => {
    if (isSolid(thing)) {
      solid.push(thing);
    }
  });
  camera.updateMatrixWorld();
  const caster = new Raycaster();
  caster.setFromCamera(at, camera);
  const [hit] = caster.intersectObjects(solid, false);
  return hit ? hit.distance * caster.ray.direction.dot(camera.getWorldDirection(new Vector3())) : Infinity;
}

function isSolid(thing: Object3D): boolean {
  const material: unknown = thing instanceof Mesh ? thing.material : null;
  return (
    material instanceof Material && material.colorWrite && material.depthWrite && !(material instanceof SkyMaterial)
  );
}
