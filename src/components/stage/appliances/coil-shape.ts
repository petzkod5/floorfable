import { CatmullRomCurve3, TubeGeometry, Vector3 } from "three";

const TURNS = 3.25;
const RADII = { inner: 0.022, outer: 0.084 };
const THICKNESS = 0.0045;
const STEPS = 52;
const SIDES = 4;

export function coilShape(): TubeGeometry {
  const spiral = Array.from({ length: STEPS + 1 }, (_, step) => {
    const angle = (step / STEPS) * TURNS * Math.PI * 2;
    const radius = RADII.inner + ((RADII.outer - RADII.inner) * step) / STEPS;
    return new Vector3(Math.cos(angle) * radius, -THICKNESS, Math.sin(angle) * radius);
  });
  return new TubeGeometry(new CatmullRomCurve3(spiral), STEPS, THICKNESS, SIDES);
}
