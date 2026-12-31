import { floorFor } from "../lib/materials.ts";
import type { SurfaceName } from "../lib/materials.ts";
import { buildPlan } from "../lib/plan/build.ts";
import { boundsOf } from "../lib/plan/geometry.ts";
import type { Plan } from "../lib/plan/model.ts";
import { currentDatabase } from "./current-database.ts";
import { isAt } from "./fables.ts";

export const THUMBNAIL_TYPE = "image/svg+xml";

const WALL = "#eceef0";
const WALL_WIDTH = 0.22;
const FLOORS = new Map<SurfaceName, string>([
  ["oak", "#5f5144"],
  ["tile", "#475660"],
  ["paving", "#4a473f"],
]);
const OTHER_FLOOR = "#505357";

export async function findThumbnail(userId: string, id: string): Promise<string | null> {
  const found = await currentDatabase()
    .selectFrom("fables")
    .innerJoin("fable_floors", "fable_id", "fables.id")
    .select("plan")
    .where(isAt({ userId, id }))
    .where("position", "=", 0)
    .executeTakeFirst();
  return found ? drawRooms(buildPlan(found.plan)) : null;
}

function drawRooms({ rooms, walls }: Plan): string {
  const { left, right, top, bottom } = boundsOf([
    ...walls.flatMap(({ start, end }) => [start, end]),
    ...rooms.flatMap(({ corners }) => corners),
  ]);
  const view = [left - WALL_WIDTH, top - WALL_WIDTH, right - left + 2 * WALL_WIDTH, bottom - top + 2 * WALL_WIDTH];
  const drawn = rooms.map(({ kind, corners }) => {
    const points = corners.map(({ x, z }) => `${x},${z}`).join(" ");
    return `<polygon points="${points}" fill="${FLOORS.get(floorFor(kind)) ?? OTHER_FLOOR}"/>`;
  });
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(" ")}">`,
    `<g stroke="${WALL}" stroke-width="${WALL_WIDTH}" stroke-linejoin="round">${drawn.join("")}</g></svg>`,
  ].join("");
}
