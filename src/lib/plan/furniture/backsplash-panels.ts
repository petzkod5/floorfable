import { facing } from "../box.ts";
import { dot } from "../first-wall.ts";
import type { Wall } from "../model.ts";
import { away } from "../path.ts";
import { wallAreas } from "./backsplash-areas.ts";
import type { Strip, WallArea } from "./backsplash-areas.ts";
import { REACH_OVER_COUNTERTOP } from "./backsplashes.ts";
import type { Backsplash, TileTurn } from "./backsplashes.ts";
import { alongAt } from "./cabinet-ends.ts";
import { isCorner, toTenths } from "./cabinets.ts";
import type { ShownPiece, Splash, SplashPanel } from "./catalog.ts";
import { hasCountertop } from "./countertop-rows.ts";
import type { Topped } from "./countertop-rows.ts";
import { endOfRow, interruptsCountertop, nextAlongCountertop } from "./countertop-run.ts";
import type { RowSide } from "./countertop-run.ts";
import { countertopOf } from "./countertops.ts";
import { partsOf } from "./footing.ts";
import type { WallPart } from "./footing.ts";
import { isSameWay } from "./snap-to-wall.ts";

type Course = { look: Backsplash; strips: Strip[]; countertop: number };

const PATTERN_REPEATS = 0.6096;
const REPEATS_WHEN_TURNED: Record<TileTurn, number> = {
  0: PATTERN_REPEATS,
  45: PATTERN_REPEATS * Math.SQRT2,
  90: PATTERN_REPEATS,
};

export function withBacksplashes(pieces: ShownPiece[], walls: Wall[]): ShownPiece[] {
  if (!pieces.some((piece) => countertopOf(piece)?.backsplash)) {
    return pieces;
  }
  const parts = walls.flatMap((wall) => partsOf(wall));
  return pieces.map((piece) => {
    const course = hasCountertop(piece) ? courseOver(piece) : courseBehind(piece, pieces);
    const splash = course && splashOn(piece, course, { pieces, parts });
    return splash && splash.panels.length > 0 ? { ...piece, splash } : piece;
  });
}

function courseOver(piece: Topped): Course | null {
  const look = countertopOf(piece)?.backsplash;
  return look ? { look, strips: stripsOver(piece), countertop: piece.bottom + piece.height } : null;
}

function stripsOver(piece: Topped): Strip[] {
  const { width, depth, angle } = piece;
  const fillers = piece.type === "cabinet" ? (piece.fillers ?? []) : [];
  const [left = 0, right = 0] = (["left", "right"] as const).map(
    (side) => fillers.find((filler) => filler.side === side)?.atBack,
  );
  if (piece.type === "cabinet" && isCorner(piece.cabinet)) {
    const back = away(away(piece.at, alongAt(angle), -width / 2), facing(angle), -depth / 2);
    const { at, angle: turned } = endOfRow(piece, "left");
    return [
      { start: back, angle, width: width + right },
      { start: away(at, alongAt(turned), -left), angle: turned, width: depth + left },
    ];
  }
  const start = away(endOfRow(piece, "left").at, alongAt(angle), -left);
  return [{ start, angle, width: left + width + right }];
}

function courseBehind(piece: ShownPiece, pieces: ShownPiece[]): Course | null {
  if (!interruptsCountertop(piece)) {
    return null;
  }
  const [left, right] = [coursePast(piece, "left", pieces), coursePast(piece, "right", pieces)];
  if (!left || !right) {
    return null;
  }
  const { angle } = piece;
  const start = endOfRow(piece, "left").at;
  const reachTo = (side: RowSide): number => {
    const next = nextAlongCountertop(piece, side, pieces);
    const end = next && endOfRow(next, side === "left" ? "right" : "left").at;
    return end ? dot({ x: end.x - start.x, z: end.z - start.z }, alongAt(angle)) : 0;
  };
  const from = reachTo("left");
  const next = nextAlongCountertop(piece, "right", pieces);
  const to = next && interruptsCountertop(next) ? piece.width : reachTo("right");
  const strip = { start: away(start, alongAt(angle), from), angle, width: to - from };
  return { look: left.look, strips: [strip], countertop: Math.min(left.countertop, right.countertop) };
}

function coursePast(piece: ShownPiece, side: RowSide, pieces: ShownPiece[]): Course | null {
  const next = nextAlongCountertop(piece, side, pieces);
  if (!next) {
    return null;
  }
  return hasCountertop(next) ? courseOver(next) : coursePast(next, side, pieces);
}

function splashOn(
  piece: ShownPiece,
  { look, strips, countertop }: Course,
  { pieces, parts }: { pieces: ShownPiece[]; parts: WallPart[] },
): Splash {
  const heights = { bottom: countertop, top: countertop + REACH_OVER_COUNTERTOP[look.height] };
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
  const repeat = REPEATS_WHEN_TURNED[look.turned];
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
