import { itemAt } from "../item-at.ts";
import { MAX_STRETCH, stretchBetween, turnMesh } from "./fit-size.ts";
import { boundsOf, keepUsedVertices } from "./mesh/mesh.ts";
import type { Mesh } from "./mesh/mesh.ts";
import { centre } from "./mesh/straighten.ts";
import type { Straight } from "./mesh/straighten.ts";
import { degrees } from "./mesh/vector.ts";
import type { Vector } from "./mesh/vector.ts";
import { seeFromAbove } from "./photo/see-from-above.ts";
import type { Plan } from "./photo/see-from-above.ts";
import { sumOf } from "./tally.ts";

const TOP_SHARE = 0.15;
const MIN_FILLED = 0.87;
const MIN_SHRINK = 1.15;

export function standSquare(straight: Straight, size: Vector, top = highestPart(straight.mesh)): Straight {
  const { mesh, seenFrom } = straight;
  if (top.triangles.length === 0) {
    return straight;
  }
  const plan = seeFromAbove(top);
  const turn = turnToSquare(plan);
  const turned = centre(turnMesh(mesh, turn));
  const isDiagonal = longestSide(mesh) / longestSide(turned) >= MIN_SHRINK;
  const isSquare = plan.area / longestSide(turned) ** 2 >= MIN_FILLED;
  return isDiagonal && isSquare && fitsBetter(turned, mesh, size)
    ? { mesh: turned, seenFrom: { ...seenFrom, azimuth: seenFrom.azimuth + turn } }
    : straight;
}

function highestPart({ vertices, triangles }: Mesh): Mesh {
  const { max, size } = boundsOf({ vertices, triangles });
  const isHigh = (corner: number): boolean => itemAt(vertices, corner).point.y >= max.y - size.y * TOP_SHARE;
  return keepUsedVertices({
    vertices,
    triangles: triangles.filter((triangle) => triangle.every((corner) => isHigh(corner))),
  });
}

function turnToSquare({ spots }: Plan): number {
  const middleX = sumOf(spots, ({ x }) => x) / spots.length;
  const middleZ = sumOf(spots, ({ z }) => z) / spots.length;
  const pulls = spots.map(({ x, z }) => {
    const [across, along] = [x - middleX, z - middleZ];
    const [difference, product] = [along ** 2 - across ** 2, 2 * across * along];
    return { towardsSides: difference ** 2 - product ** 2, towardsCorners: 2 * difference * product };
  });
  const sides = sumOf(pulls, ({ towardsSides }) => towardsSides);
  const corners = sumOf(pulls, ({ towardsCorners }) => towardsCorners);
  return -degrees(Math.atan2(-corners, -sides)) / 4;
}

function fitsBetter(turned: Mesh, mesh: Mesh, size: Vector): boolean {
  const stretch = stretchBetween(boundsOf(turned).size, size);
  return stretch <= MAX_STRETCH && stretch < stretchBetween(boundsOf(mesh).size, size);
}

function longestSide(mesh: Mesh): number {
  const { x, z } = boundsOf(mesh).size;
  return Math.max(x, z);
}
