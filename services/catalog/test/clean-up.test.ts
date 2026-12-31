import { beforeAll, expect, it } from "vitest";

import { BrokenModelError } from "../src/modeller/broken-model-error.ts";
import { cleanUp } from "../src/modeller/clean-up.ts";
import type { Pose } from "../src/modeller/generator.ts";
import { boundsOf, changeMesh } from "../src/modeller/mesh/mesh.ts";
import type { Mesh } from "../src/modeller/mesh/mesh.ts";
import { readMesh } from "../src/modeller/mesh/read-glb.ts";
import { leanBy, turnBy } from "../src/modeller/mesh/vector.ts";
import type { Vector } from "../src/modeller/mesh/vector.ts";
import { writeGlb } from "../src/modeller/mesh/write-glb.ts";
import { checkFiles } from "../src/models/check-files.ts";
import { CABINET, frontOf, generateCabinet, makeCabinet, photographCabinet } from "./support/fake-cabinet.ts";

type Cleaned = Awaited<ReturnType<typeof cleanUp>>;

let photo: Awaited<ReturnType<typeof photographCabinet>>;

beforeAll(async () => {
  photo = await photographCabinet();
});

async function clean(mesh: Mesh, pose: Pose = "facing-front", size: Vector = CABINET): Promise<Cleaned> {
  return cleanUp({ ...(await generateCabinet(photo.cutout, mesh)), ...photo, pose, size, isTable: false });
}

function keep(normal: Vector): Vector {
  return normal;
}

function moveAndGrow({ x, y, z }: Vector): Vector {
  return { x: x * 90 + 300, y: y * 90 - 200, z: z * 90 + 50 };
}

it.each<{ fault: string; mesh: Mesh; pose?: Pose }>([
  { fault: "off-centre and far too big", mesh: changeMesh(makeCabinet(), moveAndGrow, keep) },
  { fault: "sideways", mesh: changeMesh(makeCabinet(), turnBy(90)) },
  { fault: "back to front", mesh: changeMesh(makeCabinet(), turnBy(180)) },
  {
    fault: "seen from the camera",
    mesh: changeMesh(changeMesh(makeCabinet(), turnBy(-25)), leanBy(12)),
    pose: "as-photographed",
  },
  { fault: "far too detailed", mesh: makeCabinet(60) },
])("fixes a model that is $fault", async ({ mesh: made, pose }) => {
  const { files, problems } = await clean(made, pose);
  await checkFiles(files);
  const mesh = readMesh(files.shape);
  const { min, max, size } = boundsOf(mesh);
  expect(problems).toEqual([]);
  expect(mesh.triangles.length).toBeLessThanOrEqual(20_000);
  expect(Math.max(size.x / CABINET.x, size.y / CABINET.y, size.z / CABINET.z)).toBeCloseTo(1, 3);
  expect(Math.min(size.x / CABINET.x, size.y / CABINET.y, size.z / CABINET.z)).toBeCloseTo(1, 3);
  expect([min.y, min.x + max.x, min.z + max.z].every((offset) => Math.abs(offset) < 0.001)).toBe(true);
  expect(frontOf(mesh).every(({ z }) => z > 0.99)).toBe(true);
});

it("says what is wrong with a model that is stretched, on its side or open", async () => {
  const cabinet = makeCabinet();
  const stretched = await clean(cabinet, "facing-front", { ...CABINET, y: CABINET.y * 1.3 });
  const onItsSide = await clean(changeMesh(cabinet, ({ x, y, z }) => ({ x: -y, y: x, z })));
  const open = await clean({ ...cabinet, triangles: cabinet.triangles.slice(0, -40) });
  expect(stretched.problems).toEqual(["Fitting it to the stated size changed its proportions by 30%."]);
  expect(onItsSide.problems).toContain("It may be lying on its side.");
  expect(open.problems).toContainEqual(expect.stringMatching(/^Its surface has holes/u));
});

it("refuses damaged files before trusting their numbers", async () => {
  const mesh = makeCabinet();
  const whole = writeGlb(mesh);
  const [first] = mesh.vertices;
  const shapes = {
    cutOff: whole.subarray(0, -400),
    wrongCorner: writeGlb({ ...mesh, triangles: [...mesh.triangles, [0, 1, 60_000]] }),
    notANumber: writeGlb({ ...mesh, vertices: mesh.vertices.map((old) => (old === first ? broken(old) : old)) }),
    hugeCount: rewrite(whole, '"count":150', '"count":4e9'),
    outsideTheFile: rewrite(whole, '"byteLength":1800', '"byteLength":18e6'),
    flat: writeGlb(changeMesh(mesh, ({ x, y }) => ({ x, y, z: 0 }))),
  };
  const generated = await generateCabinet(photo.cutout);
  const accepted = await Array.fromAsync(Object.entries(shapes), async ([name, shape]) => {
    const raw = { ...generated, ...photo, shape, pose: "facing-front" as const, size: CABINET, isTable: false };
    const outcome = await cleanUp(raw).catch((error: unknown) => error);
    return outcome instanceof BrokenModelError ? [] : [name];
  });
  expect(accepted.flat()).toEqual([]);
});

function broken(vertex: Mesh["vertices"][number]): Mesh["vertices"][number] {
  return { ...vertex, point: { x: Number.NaN, y: 0, z: 0 } };
}

function rewrite(file: Buffer, from: string, to: string): Buffer {
  const jsonLength = file.readUInt32LE(12);
  const json = file.toString("utf8", 20, 20 + jsonLength).replace(from, to);
  const changed = Buffer.concat([file.subarray(0, 20), Buffer.from(json), file.subarray(20 + jsonLength)]);
  changed.writeUInt32LE(json.length, 12);
  changed.writeUInt32LE(changed.length, 8);
  return changed;
}
