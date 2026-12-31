import { listNames } from "../../../lib/actions/redraw.ts";
import { roomsUnder } from "../../../lib/draw/rooms-under.ts";
import { areasOn } from "../../../lib/house/areas-on.ts";
import type { Level } from "../../../lib/house/level.ts";
import { finishName } from "../../../lib/plan/flooring/floor-colors.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import { asSentence } from "../../../lib/plan/furniture/describe-arranging.ts";
import { polygonArea } from "../../../lib/plan/geometry.ts";
import { describeRoom } from "../../../lib/plan/paint/room-words.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { AreaOnPlan } from "../../stage/areas/areas.ts";

export function nameAreas(level: Level, flooring: LaidFloor[], units: Units): AreaOnPlan[] {
  const { rooms } = level.placed;
  return areasOn(level, flooring).map((area) => {
    const under = roomsUnder(area.corners, rooms).flatMap((index) => rooms[index]?.name ?? []);
    const where = under.length > 0 ? ` in ${listNames(under.map((name) => describeRoom(name)))}` : "";
    const size = formatArea(polygonArea(area.corners), units);
    return { ...area, name: `${asSentence(finishName(area))}${where}, ${size}` };
  });
}
