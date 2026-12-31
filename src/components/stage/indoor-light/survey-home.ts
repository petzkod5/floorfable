import { Color, Matrix4, Mesh, Vector3 } from "three";
import type { BufferGeometry, Object3D } from "three";

import { itemAt } from "../../../lib/item-at.ts";
import { GroundMaterial } from "../ground-material.ts";
import { lampsOf } from "../lamps.ts";
import { CEILING_LAMPS } from "../photo/scene-parts.ts";
import { SurfaceMaterial } from "../surface-material.ts";
import { ATLAS_SIZE, dot, unit } from "./chart.ts";
import type { Chart, PlacedLamp, Surface, Triple } from "./chart.ts";
import { joinSurfaces } from "./join-surfaces.ts";
import { MeasuredMaterial } from "./measured-material.ts";
import type { HomeShape } from "./messages.ts";
import { cornersOf, LIGHT_SPOT, patchesOf } from "./patches.ts";
import type { Patch } from "./patches.ts";
import type { Shaft } from "./shafts.ts";

type PlacedPatch = { mesh: Mesh; patch: Patch; corners: Triple[]; surface: Surface };
export type Survey = { panels: PlacedPatch[][]; shape: HomeShape; charts: (Chart | null)[] };

const EVEN_SCALE = new Vector3(1, 1, 1);

export function surveyHome(root: Object3D, shafts: Shaft[]): Survey {
  const patches: PlacedPatch[] = [];
  const lamps: PlacedLamp[] = [];
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  root.traverse((thing) => {
    if (isPartOfHome(thing)) {
      const placed = placeInRoot(thing, toRoot);
      const own = patchesOf(thing.geometry);
      lamps.push(...(own.length > 0 ? placedLamps(thing, placed) : []));
      patches.push(...own.map((patch) => ({ mesh: thing, patch, ...placedSurface(patch, thing, placed) })));
    }
  });
  const panels = panelsOf(patches, shafts);
  const corners = new Float32Array(panels.flat().flatMap(({ corners: own }) => own.flat()));
  const surfaceOf = new Uint16Array(
    panels.flatMap((panel, index) => panel.flatMap(({ patch }) => patch.triangles.map(() => index))),
  );
  const surfaces = panels.map((panel) => itemAt(panel, 0).surface);
  const shape = { corners, surfaceOf, surfaces, lamps: lamps.toSorted(byPlace) };
  return { panels, shape, charts: [] };
}

function panelsOf(patches: PlacedPatch[], shafts: Shaft[]): PlacedPatch[][] {
  const panelOf = joinSurfaces(
    patches.map(({ mesh, surface, corners }) => ({
      surface,
      corners,
      canJoin: mesh.material instanceof SurfaceMaterial,
    })),
    shafts,
  );
  return [...Map.groupBy(patches.keys(), (index) => itemAt(panelOf, index)).values()].map((members) =>
    members.map((index) => itemAt(patches, index)),
  );
}

function byPlace(one: PlacedLamp, other: PlacedLamp): number {
  return one.at[0] - other.at[0] || one.at[1] - other.at[1] || one.at[2] - other.at[2] || one.radius - other.radius;
}

function isPartOfHome(thing: Object3D): thing is Mesh {
  return (
    thing instanceof Mesh && (thing.material instanceof MeasuredMaterial || thing.material instanceof GroundMaterial)
  );
}

function placeInRoot({ position, quaternion, parent }: Mesh, toRoot: Matrix4): Matrix4 {
  const own = new Matrix4().compose(position, quaternion, EVEN_SCALE);
  return parent ? own.premultiply(parent.matrixWorld).premultiply(toRoot) : own;
}

function placedLamps({ geometry }: Mesh, placed: Matrix4): PlacedLamp[] {
  return lampsOf(geometry).map((lamp) => ({ ...lamp, at: lamp.at.clone().applyMatrix4(placed).toArray() }));
}

function placedSurface(
  { facing, triangles, spacing, reach, isSolid, blocksLight }: Patch,
  mesh: Mesh,
  placed: Matrix4,
): Pick<PlacedPatch, "corners" | "surface"> {
  const { geometry } = mesh;
  const position = geometry.getAttribute("position");
  const corner = new Vector3();
  const corners = triangles.flatMap((triangle) =>
    cornersOf(geometry, triangle).map((index) =>
      corner.fromBufferAttribute(position, index).applyMatrix4(placed).toArray(),
    ),
  );
  const [x, y, z] = new Vector3(...facing).transformDirection(placed).toArray();
  return {
    corners,
    surface: {
      facing: unit([x, y, z]),
      spacing,
      reach,
      isSolid,
      blocksLight,
      isAlwaysLit: isCeiling(mesh) || mesh.material instanceof GroundMaterial,
    },
  };
}

export function patchesWithCharts({ panels, charts }: Survey): (PlacedPatch & { chart: Chart | null })[] {
  return panels.flatMap((panel, index) => panel.map((placed) => ({ ...placed, chart: charts[index] ?? null })));
}

export function pointToAtlas(survey: Survey): void {
  for (const { mesh, patch, corners: places, chart } of patchesWithCharts(survey)) {
    const spots = mesh.geometry.getAttribute(LIGHT_SPOT);
    const corners = patch.triangles.flatMap((triangle) => cornersOf(mesh.geometry, triangle));
    for (const [at, corner] of corners.entries()) {
      const place = places[at];
      if (chart && place) {
        spots.setXY(corner, ...placeInAtlas(chart, place));
      }
    }
    spots.needsUpdate = true;
  }
}

function placeInAtlas({ start, across, up, stepAcross, stepUp, ...chart }: Chart, place: Triple): [number, number] {
  const from: Triple = [place[0] - start[0], place[1] - start[1], place[2] - start[2]];
  const column = chart.columns > 1 ? Math.min(dot(from, across) / stepAcross, chart.columns - 1) : 0;
  const row = chart.rows > 1 ? Math.min(dot(from, up) / stepUp, chart.rows - 1) : 0;
  return [(chart.left + column + 0.5) / ATLAS_SIZE, (chart.top + row + 0.5) / ATLAS_SIZE];
}

export function colorsOf({ panels }: Survey): Float32Array<ArrayBuffer> {
  return new Float32Array(panels.flatMap((panel) => colorOfPanel(panel).toArray()));
}

function colorOfPanel(panel: PlacedPatch[]): Color {
  const sum = new Color(0, 0, 0);
  const triangles = panel.reduce((count, { patch }) => count + patch.triangles.length, 0);
  for (const { mesh, patch } of panel) {
    sum.add(
      colorOf(mesh, patch)
        .clone()
        .multiplyScalar(patch.triangles.length / triangles),
    );
  }
  return sum;
}

function colorOf({ geometry, material }: Mesh, { paint, triangles }: Patch): Color {
  if (paint) {
    return paint;
  }
  const average = geometry.hasAttribute("color") ? averageColor(geometry, triangles) : new Color(1, 1, 1);
  return material instanceof SurfaceMaterial ? average.multiply(material.plain) : average;
}

function averageColor(shape: BufferGeometry, triangles: number[]): Color {
  const colors = shape.getAttribute("color");
  const sum = new Color(0, 0, 0);
  for (const triangle of triangles) {
    sum.add(new Color().fromBufferAttribute(colors, cornersOf(shape, triangle)[0] ?? 0));
  }
  return sum.multiplyScalar(1 / Math.max(1, triangles.length));
}

export function glowsOf({ panels }: Survey, glow: Color): Float32Array<ArrayBuffer> {
  const dark = new Color(0, 0, 0);
  return new Float32Array(
    panels.flatMap((panel) => {
      const { mesh } = itemAt(panel, 0);
      return (isCeiling(mesh) || mesh.name === CEILING_LAMPS ? glow : dark).toArray();
    }),
  );
}

function isCeiling({ material }: Mesh): boolean {
  return material instanceof SurfaceMaterial && material.glows;
}
