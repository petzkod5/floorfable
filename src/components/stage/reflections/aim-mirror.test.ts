import { Matrix4, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from "three";
import type { Vector3Tuple } from "three";
import { describe, expect, it } from "vitest";

import { aimMirror } from "./aim-mirror.ts";

type View = { name: string; plane: Plane; position: Vector3Tuple; target: Vector3Tuple; fov: number };

const FLOOR = new Plane(new Vector3(0, 1, 0));
const WALL = new Plane(new Vector3(0.6, 0, 0.8), 2);
const VIEWS: View[] = [
  { name: "walking", plane: FLOOR, position: [1, 1.6, 2], target: [4, 1.6, -3], fov: 70 },
  { name: "from above", plane: FLOOR, position: [2, 18, 8], target: [0, 0, 0], fov: 40 },
  { name: "at a wall", plane: WALL, position: [1, 1.6, 2], target: [-2, 1.2, -2.5], fov: 70 },
];
const SPOTS_ON_SCREEN = [new Vector2(-0.6, -0.8), new Vector2(0, -0.7), new Vector2(0.7, -0.9)];

function findPlaneAt(plane: Plane, screen: Vector2, camera: PerspectiveCamera): Vector3 {
  const caster = new Raycaster();
  caster.setFromCamera(screen, camera);
  const spot = caster.ray.intersectPlane(plane, new Vector3());
  if (!spot) {
    throw new Error("This view shows nothing of the plane there.");
  }
  return spot;
}

describe.each(VIEWS)("aimMirror, $name", ({ plane, position, target, fov }) => {
  const camera = new PerspectiveCamera(fov, 1.5, 0.05, 200);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  const mirror = new PerspectiveCamera();
  const toPicture = new Matrix4();
  aimMirror(mirror, camera, { plane, margin: 1.15 }, toPicture);

  const lookUp = (at: Vector3) => at.clone().applyMatrix4(camera.matrixWorldInverse).applyMatrix4(toPicture);
  const drawn = (at: Vector3) =>
    at.clone().applyMatrix4(mirror.matrixWorldInverse).applyMatrix4(mirror.projectionMatrix);
  const bounce = (spot: Vector3, far: number) => {
    const ray = spot.clone().sub(camera.position).normalize().reflect(plane.normal);
    return spot.clone().addScaledVector(ray, far);
  };
  const spots = SPOTS_ON_SCREEN.map((screen) => findPlaneAt(plane, screen, camera));

  it("shows, at each place on the plane, what a mirror there would", () => {
    for (const spot of spots) {
      const { x, y } = lookUp(spot);
      const thing = drawn(bounce(spot, 3));

      expect((thing.x + 1) / 2).toBeCloseTo(x);
      expect((1 - thing.y) / 2).toBeCloseTo(y);
    }
  });
});
