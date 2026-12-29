import { expect, it } from "vitest";

import { cleanUp } from "../src/modeller/clean-up.ts";
import { boundsOf, changeMesh } from "../src/modeller/mesh/mesh.ts";
import type { Mesh } from "../src/modeller/mesh/mesh.ts";
import { readMesh } from "../src/modeller/mesh/read-glb.ts";
import { leanBy, turnBy } from "../src/modeller/mesh/vector.ts";
import { writeGlb } from "../src/modeller/mesh/write-glb.ts";
import { seeFromAbove } from "../src/modeller/photo/see-from-above.ts";
import { standSquare } from "../src/modeller/stand-square.ts";
import { generateCabinet, photographCabinet } from "./support/fake-cabinet.ts";
import { CUT_CORNERS, makeChair, makeTable, regularOutline, TABLE } from "./support/fake-table.ts";

function turn(mesh: Mesh, angle: number): Mesh {
  return changeMesh(mesh, turnBy(angle));
}

it("stands a diagonal square table straight, and only then fits it to its size", async () => {
  const diagonal = turn(makeTable(), 45);
  const photo = await photographCabinet(diagonal);
  const asPhotographed = changeMesh(turn(diagonal, -25), leanBy(12));
  const generated = await generateCabinet(photo.cutout, diagonal);
  const common = { ...generated, ...photo, size: TABLE };
  const cleaned = await Promise.all([
    cleanUp({ ...common, pose: "facing-front" }),
    cleanUp({ ...common, shape: writeGlb(asPhotographed), pose: "as-photographed" }),
  ]);
  for (const { files, problems } of cleaned) {
    const mesh = readMesh(files.shape);
    const { size } = boundsOf(mesh);
    expect(problems).toEqual([]);
    expect([size.x, size.z].every((side) => Math.abs(side / TABLE.x - 1) < 0.001)).toBe(true);
    expect(seeFromAbove(mesh).area / TABLE.x ** 2).toBeGreaterThan(0.87);
  }
});

it("leaves a model exactly as it is unless it is clearly a square that stands diagonally", () => {
  const octagonal = makeTable(CUT_CORNERS);
  const diagonalSide = boundsOf(turn(makeTable(), 45)).size.x;
  const models = {
    straight: { mesh: makeTable() },
    round: { mesh: makeTable(regularOutline(48)) },
    octagonal: { mesh: turn(octagonal, 45), size: boundsOf(octagonal).size },
    chair: { mesh: turn(makeChair(), 45) },
    meantToBeDiagonal: { mesh: turn(makeTable(), 45), size: { x: diagonalSide, y: TABLE.y, z: diagonalSide } },
  };
  const turned = Object.entries(models).filter(
    ([, { mesh, size = TABLE }]: [string, { mesh: Mesh; size?: typeof TABLE }]) => {
      const straight = { mesh, seenFrom: { azimuth: 0, elevation: 0 } };
      return standSquare(straight, size) !== straight;
    },
  );
  expect(turned.map(([name]) => name)).toEqual([]);
});
