import { Matrix4, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from "three";
import type { Vector3Tuple } from "three";
import { describe, expect, it } from "vitest";

import { aimMirror } from "./aim-mirror.ts";

type View = { name: string; position: Vector3Tuple; target: Vector3Tuple; fov: number };

const VIEWS: View[] = [
  { name: "walking", position: [1, 1.6, 2], target: [4, 1.6, -3], fov: 70 },
  { name: "from above", position: [2, 18, 8], target: [0, 0, 0], fov: 40 },
];
const SPOTS_ON_SCREEN = [new Vector2(-0.6, -0.8), new Vector2(0, -0.7), new Vector2(0.7, -0.9)];
const FLOOR = new Plane(new Vector3(0, 1, 0));

function findFloorAt(screen: Vector2, camera: PerspectiveCamera): Vector3 {
  const caster = new Raycaster();
  caster.setFromCamera(screen, camera);
  const spot = caster.ray.intersectPlane(FLOOR, new Vector3());
  if (!spot) {
    throw new Error("This view shows no floor there.");
  }
  return spot;
}

describe.each(VIEWS)("aimMirror, $name", ({ position, target, fov }) => {
  const camera = new PerspectiveCamera(fov, 1.5, 0.05, 200);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  const mirror = new PerspectiveCamera();
  const toPicture = new Matrix4();
  aimMirror(mirror, camera, toPicture);

  const lookUp = (at: Vector3) => at.clone().applyMatrix4(camera.matrixWorldInverse).applyMatrix4(toPicture);
  const drawn = (at: Vector3) =>
    at.clone().applyMatrix4(mirror.matrixWorldInverse).applyMatrix4(mirror.projectionMatrix);
  const bounce = (spot: Vector3, far: number) => {
    const ray = spot
      .clone()
      .sub(camera.position)
      .normalize()
      .multiply(new Vector3(1, -1, 1));
    return spot.clone().addScaledVector(ray, far);
  };
  const spots = SPOTS_ON_SCREEN.map((screen) => findFloorAt(screen, camera));

  it("shows, at each place on the floor, what a mirror there would", () => {
    for (const spot of spots) {
      const { x, y } = lookUp(spot);
      const thing = drawn(bounce(spot, 3));

      expect((thing.x + 1) / 2).toBeCloseTo(x);
      expect((1 - thing.y) / 2).toBeCloseTo(y);
    }
  });
});
