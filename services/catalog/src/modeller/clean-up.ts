import type { DraftFiles } from "../models/check-files.ts";
import { assertSolid, findFront, fitToSize, liesOnItsSide, MAX_STRETCH, stretchBetween, turnMesh } from "./fit-size.ts";
import type { Generated, Pose } from "./generator.ts";
import { boundsOf } from "./mesh/mesh.ts";
import type { Mesh } from "./mesh/mesh.ts";
import { shareOfOpenEdges } from "./mesh/open-edges.ts";
import { readMesh } from "./mesh/read-glb.ts";
import { simplify } from "./mesh/simplify.ts";
import { straighten } from "./mesh/straighten.ts";
import type { Straight } from "./mesh/straighten.ts";
import type { Vector } from "./mesh/vector.ts";
import { writeGlb } from "./mesh/write-glb.ts";
import { correctColours, matchPhoto } from "./photo/match-photo.ts";
import type { Seen } from "./photo/match-photo.ts";
import { standSquare } from "./stand-square.ts";
import { clearTable } from "./table/clear-table.ts";
import { readTexture, writeTexture } from "./texture.ts";

export type Raw = Pick<Generated, "shape" | "texture" | "cutout"> & {
  pose: Pose;
  picture: Buffer;
  size: Vector;
  isTable: boolean;
};

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MIN_OUTLINE = 0.7;
const MAX_OPEN_EDGES = 0.01;

export async function cleanUp(raw: Raw): Promise<{ files: DraftFiles; problems: string[] }> {
  const { pose, size } = raw;
  const mesh = readMesh(raw.shape);
  assertSolid(mesh);
  const texture = await readTexture(raw.texture);
  const { photographed: straight, mesh: made, problems } = prepare(straighten(await simplify(mesh), pose), raw);
  const seen = await matchPhoto(straight, texture, raw);
  const cameraAzimuth = seen?.camera.azimuth ?? straight.seenFrom.azimuth;
  const turned = turnMesh(made, findFront(made, size, { cameraAzimuth, pose }));
  const shape = writeGlb(fitToSize(turned, size));
  const colours = seen ? correctColours(straight, texture, seen) : texture;
  return {
    files: { shape, texture: await writeTexture(colours, MAX_FILE_BYTES - shape.length) },
    problems: [...problems, ...problemsWithShape(mesh, turned, size), ...problemsWithMatch(seen)],
  };
}

function prepare(straight: Straight, { isTable, size }: Raw): ReturnType<typeof clearTable> {
  if (isTable) {
    return clearTable(straight, size);
  }
  const photographed = standSquare(straight, size);
  return { photographed, mesh: photographed.mesh, problems: [] };
}

function problemsWithShape(original: Mesh, turned: Mesh, size: Vector): string[] {
  const made = boundsOf(turned).size;
  const stretch = stretchBetween(made, size);
  const open = shareOfOpenEdges(original);
  const problems = [
    stretch > MAX_STRETCH && `Fitting it to the stated size changed its proportions by ${toPercent(stretch - 1)}.`,
    liesOnItsSide(made, size) && "It may be lying on its side.",
    open > MAX_OPEN_EDGES && `Its surface has holes: ${toPercent(open)} of its edges are open.`,
  ];
  return problems.filter((problem) => problem !== false);
}

function problemsWithMatch(seen: Seen | null): string[] {
  if (!seen) {
    return ["The product wasn't found in the photo, so its front and colours weren't checked."];
  }
  return seen.outline < MIN_OUTLINE ? [`Its outline matches only ${toPercent(seen.outline)} of the photo's.`] : [];
}

function toPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
