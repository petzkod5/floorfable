import { itemAt } from "../../item-at.ts";
import { turnMesh } from "../fit-size.ts";
import { boundsOf, keepUsedVertices } from "../mesh/mesh.ts";
import type { Mesh } from "../mesh/mesh.ts";
import { centre } from "../mesh/straighten.ts";
import type { Straight } from "../mesh/straighten.ts";
import type { Vector } from "../mesh/vector.ts";
import { standSquare } from "../stand-square.ts";
import { rangeOf } from "../tally.ts";
import { findTabletop, unevennessOf } from "./find-tabletop.ts";
import type { Tabletop } from "./find-tabletop.ts";
import { findPartsAbove } from "./parts-above.ts";
import type { Part } from "./parts-above.ts";
import { takeOff } from "./take-off.ts";

type Cleared = { photographed: Straight; mesh: Mesh; problems: string[] };
type Found = { tabletop: Tabletop; parts: readonly Part[] };

export function clearTable(straight: Straight, size: Vector): Cleared {
  const tabletop = findTabletop(straight.mesh);
  const parts = tabletop ? findPartsAbove(straight.mesh, tabletop) : [];
  if (tabletop && parts.length > 0) {
    return clearTop(straight, size, { tabletop, parts });
  }
  const photographed = standSquare(straight, size);
  const problems = tabletop ? [] : ["Its top wasn't found, so check its height and what stands on it."];
  return { photographed, mesh: photographed.mesh, problems };
}

function clearTop(straight: Straight, size: Vector, { tabletop, parts }: Found): Cleared {
  const { mesh } = straight;
  const things = parts.filter(({ stands }) => stands === "clear-of-the-edge");
  const bare = things.length > 0 ? takeOff(mesh, tabletop, things) : mesh;
  const turn = findTurn(straight, keepBelow(bare, tabletop.height + unevennessOf(mesh)), size);
  const photographed = turnBoth(straight, turn);
  const turned = centre(turnMesh(bare, turn));
  if (things.length === 0 || !isCloserWithout(photographed.mesh, turned, size)) {
    return { photographed, mesh: photographed.mesh, problems: warnAbout(mesh, tabletop, parts) };
  }
  const others = parts.filter((part) => !things.includes(part));
  const problems = ["What stood on its top was removed, so check the top.", ...warnAbout(mesh, tabletop, others)];
  return { photographed, mesh: turned, problems };
}

function keepBelow({ vertices, triangles }: Mesh, height: number): Mesh {
  const isLow = (corner: number): boolean => itemAt(vertices, corner).point.y <= height;
  return keepUsedVertices({
    vertices,
    triangles: triangles.filter((triangle) => triangle.every((corner) => isLow(corner))),
  });
}

function findTurn(straight: Straight, body: Mesh, size: Vector): number {
  const { azimuth } = straight.seenFrom;
  const byBody = standSquare({ ...straight, mesh: body }, size, findTabletop(body)?.surface);
  const { seenFrom } = byBody.seenFrom.azimuth === azimuth ? standSquare(straight, size) : byBody;
  return seenFrom.azimuth - azimuth;
}

function turnBoth(straight: Straight, turn: number): Straight {
  const { mesh, seenFrom } = straight;
  return turn === 0
    ? straight
    : { mesh: centre(turnMesh(mesh, turn)), seenFrom: { ...seenFrom, azimuth: seenFrom.azimuth + turn } };
}

function isCloserWithout(whole: Mesh, bare: Mesh, size: Vector): boolean {
  const made = boundsOf(bare).size;
  const expected = size.y * Math.sqrt((made.x * made.z) / (size.x * size.z));
  return Math.abs(Math.log(made.y / expected)) < Math.abs(Math.log(boundsOf(whole).size.y / expected));
}

function warnAbout(mesh: Mesh, { height }: Tabletop, parts: readonly Part[]): string[] {
  const inDoubt = parts.filter(({ stands }) => stands !== "all-along");
  if (inDoubt.length === 0) {
    return [];
  }
  const highest = rangeOf(
    inDoubt.flatMap(({ corners }) => [...corners].map((corner) => itemAt(mesh.vertices, corner).point.y)),
  ).to;
  const { min } = boundsOf(mesh);
  const share = Math.round(((highest - height) / (highest - min.y)) * 100);
  return [`Something rises above its top, by ${share}% of the height, so the top may be too low.`];
}
