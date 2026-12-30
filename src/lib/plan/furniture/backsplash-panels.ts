import { facing } from "../box.ts";
import { dot } from "../first-wall.ts";
import type { Wall } from "../model.ts";
import { away } from "../path.ts";
import { wallAreas } from "./backsplash-areas.ts";
import type { Strip, WallArea } from "./backsplash-areas.ts";
import { courseOf, topOf } from "./backsplash-courses.ts";
import type { Course } from "./backsplash-courses.ts";
import { alongAt } from "./cabinet-ends.ts";
import { toTenths } from "./cabinets.ts";
import type { ShownPiece, Splash, SplashPanel } from "./catalog.ts";
import { endOfRow, nextAlongCountertop } from "./countertop-run.ts";
import { countertopOf } from "./countertops.ts";
import { partsOf } from "./footing.ts";
import type { WallPart } from "./footing.ts";
import { isSameWay } from "./snap-to-wall.ts";
import { repeatAlongWall } from "./tile-sizes.ts";

export function withBacksplashes(pieces: ShownPiece[], walls: Wall[]): ShownPiece[] {
  if (!pieces.some((piece) => countertopOf(piece)?.backsplash)) {
    return pieces;
  }
  const parts = walls.flatMap((wall) => partsOf(wall));
  return pieces.map((piece) => {
    const course = courseOf(piece, pieces);
    const splash = course && splashOn(piece, course, { pieces, parts });
    return splash && splash.panels.length > 0 ? { ...piece, splash } : piece;
  });
}

function splashOn(
  piece: ShownPiece,
  course: Course,
  { pieces, parts }: { pieces: ShownPiece[]; parts: WallPart[] },
): Splash {
  const { look, strips, countertop } = course;
  const heights = { bottom: countertop, top: topOf(course) };
  const panels = strips.flatMap((strip) =>
    wallAreas(strip, parts, heights).map((area) => panelIn(piece, strip, area, { look, countertop })),
  );
  const runs = strips.map(({ angle }) => runFrom(piece, angle, pieces));
  return { look, panels, runs };
}

function runFrom(piece: ShownPiece, angle: number, pieces: ShownPiece[]): string {
  const end = endOfRow(piece, "left");
  const next = isSameWay(end.angle, angle) ? nextAlongCountertop(piece, "left", pieces) : null;
  return next ? runFrom(next, angle, pieces) : [piece.at.x, piece.at.z, toTenths(angle)].join(" ");
}

function panelIn(
  piece: ShownPiece,
  { start, angle }: Strip,
  area: WallArea,
  { look, countertop }: Pick<Course, "look" | "countertop">,
): SplashPanel {
  const repeat = repeatAlongWall(look);
  const corner = away(away(start, alongAt(angle), area.from), facing(angle), area.face);
  const offset = { x: corner.x - piece.at.x, z: corner.z - piece.at.z };
  const along = dot(corner, alongAt(angle));
  return {
    at: { x: toTenths(dot(offset, alongAt(piece.angle))), z: toTenths(dot(offset, facing(piece.angle))) },
    turn: angle - piece.angle,
    width: toTenths(area.to - area.from),
    bottom: toTenths(area.bottom - piece.bottom),
    top: toTenths(area.top - piece.bottom),
    pastRepeat: toTenths(along - Math.floor(along / repeat) * repeat),
    countertop: toTenths(countertop - piece.bottom),
  };
}
