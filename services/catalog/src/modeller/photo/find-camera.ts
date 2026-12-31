import type { Mesh } from "../mesh/mesh.ts";
import { itemWithMost, sumOf } from "../tally.ts";
import { render } from "./render.ts";
import type { Camera, Texture } from "./render.ts";
import { colourAt, countPixels, isCovered } from "./view.ts";
import type { Colour, View } from "./view.ts";

export type Match = { camera: Camera; outline: number; colour: number };
type Scene = { mesh: Mesh; texture: Texture; photo: View };

const ALL_AROUND = steps(-180, 170, 10);
const ELEVATIONS = [0, 8, 18, 30];
const DISTANCES = [1.4, 2.2, 4];
const USUAL_DISTANCE = 2.2;
const STARTS = 5;
const COLOUR_WEIGHT = 1.5;
const EXPECTED_SIDE = 80;
const SURPRISE = 0.05;

export function findCamera(scene: Scene): Match {
  const rough = ALL_AROUND.flatMap((azimuth) =>
    ELEVATIONS.map((elevation) => tryCamera(scene, { azimuth, elevation, distance: USUAL_DISTANCE })),
  );
  const ranked = rough.toSorted((one, other) => scoreOf(other) - scoreOf(one));
  const starts = ranked
    .filter(({ camera }, index) => ranked.slice(0, index).every((better) => gap(better.camera, camera) > 20))
    .slice(0, STARTS);
  return best(starts.flatMap(({ camera }) => tryAround(scene, camera, { reach: 9, step: 3 })));
}

export function refineCamera(scene: Scene, start: Omit<Camera, "distance">): Match {
  return best(tryAround(scene, start, { reach: 4, step: 2 }));
}

function tryAround(
  scene: Scene,
  { azimuth, elevation }: Omit<Camera, "distance">,
  { reach, step }: { reach: number; step: number },
): Match[] {
  const cameras = steps(-reach, reach, step).flatMap((turn) =>
    steps(-reach, reach, step).flatMap((rise) =>
      DISTANCES.map((distance) => ({ azimuth: azimuth + turn, elevation: elevation + rise, distance })),
    ),
  );
  return cameras.map((camera) => tryCamera(scene, camera));
}

function tryCamera({ mesh, texture, photo }: Scene, camera: Camera): Match {
  return { camera, ...compare(photo, render(mesh, camera, texture, photo.side)) };
}

function compare(photo: View, view: View): { outline: number; colour: number } {
  const all = Array.from({ length: countPixels(photo) }, (_, index) => index);
  const inPhoto = all.filter((index) => isCovered(photo, index));
  const inView = all.filter((index) => isCovered(view, index));
  const shared = inPhoto.filter((index) => isCovered(view, index));
  if (shared.length === 0) {
    return { outline: 0, colour: 1 };
  }
  const [wanted, shown] = [averageColour(photo, inPhoto), averageColour(view, inView)];
  const difference = sumOf(shared, (index) => {
    const made = colourAt(view, index);
    return sumOf(colourAt(photo, index).entries(), ([part, value]) =>
      Math.abs(value - balance(made, wanted, shown, part)),
    );
  });
  const outline = shared.length / (inPhoto.length + inView.length - shared.length);
  return { outline, colour: difference / (shared.length * 3) };
}

function balance(made: Colour, wanted: Colour, shown: Colour, part: number): number {
  return ((made[part] ?? 0) * (wanted[part] ?? 0)) / Math.max(shown[part] ?? 0, 0.016);
}

function averageColour(view: View, indexes: readonly number[]): Colour {
  const average = (part: number): number =>
    sumOf(indexes, (index) => colourAt(view, index)[part] ?? 0) / indexes.length;
  return [average(0), average(1), average(2)];
}

function scoreOf({ camera, outline, colour }: Match): number {
  const isUnexpected = gap(camera, { azimuth: 0 }) > EXPECTED_SIDE;
  return outline - COLOUR_WEIGHT * colour - (isUnexpected ? SURPRISE : 0);
}

function best(matches: readonly Match[]): Match {
  return itemWithMost(matches, scoreOf);
}

function gap(one: Pick<Camera, "azimuth">, other: Pick<Camera, "azimuth">): number {
  const turn = Math.abs(one.azimuth - other.azimuth) % 360;
  return Math.min(turn, 360 - turn);
}

function steps(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, index) => from + index * step);
}
