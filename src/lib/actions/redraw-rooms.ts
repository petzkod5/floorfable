import { drawRooms } from "../draw/draw-rooms.ts";
import type { Drawn } from "../draw/draw-rooms.ts";
import type { Redrawing } from "../draw/redraw-floors.ts";
import type { Sketch } from "../draw/sketch.ts";
import { isFrom } from "../draw/walls-around.ts";
import type { NextRoom } from "../draw/walls-around.ts";
import type { Home } from "../home/home.ts";
import type { Level } from "../house/level.ts";
import { refuse } from "./action.ts";
import type { HomeOutcome, Refused } from "./action.ts";
import { findRoom } from "./find.ts";
import { redrawLevel } from "./redraw.ts";
import type { Redrawn } from "./redraw.ts";

type Taking = Pick<Redrawing, "level" | "follow" | "isInPlace"> & { words: string; lost?: number };
type Redrawable = { level: Level; sketch: Sketch; next: NextRoom[]; lost?: number };

export function redrawRooms({ level, sketch, next, lost = 0 }: Redrawable, words: string): Refused | Redrawn {
  const follow = (room: number): number[] => next.flatMap((one, index) => (isFrom(one, room) ? [index] : []));
  return takeDrawn(drawRooms(sketch, next), { level, words, lost, follow });
}

export function takeDrawn(drawn: Drawn, { words, lost = 0, ...redrawing }: Taking): Refused | Redrawn {
  return drawn.refusal === null
    ? {
        refusal: null,
        redrawing: { ...redrawing, sketch: drawn.sketch },
        words: `${words}${describeLost(drawn.lost + lost)}`,
      }
    : refuse(drawn.refusal);
}

export function onRooms(
  home: Home,
  { floor, ids }: { floor: number; ids: string[] },
  redraw: (on: { level: Level; sketch: Sketch }, indexes: number[]) => Refused | Redrawn,
): HomeOutcome {
  return redrawLevel(home, floor, (level, sketch) => {
    const found = findAll(level, ids);
    return found.refusal ? found : redraw({ level, sketch }, found.indexes);
  });
}

export function findAll(level: Level, ids: string[]): Refused | { refusal: null; indexes: number[] } {
  const indexes: number[] = [];
  for (const id of ids) {
    const found = findRoom(level, id);
    if (found.refusal) {
      return found;
    }
    if (indexes.includes(found.index)) {
      return refuse(`${id} is given twice.`);
    }
    indexes.push(found.index);
  }
  return { refusal: null, indexes };
}

export function keepAll({ rooms }: Sketch): NextRoom[] {
  return rooms.map((room, from) => ({ from, room }));
}

function describeLost(lost: number): string {
  if (lost === 0) {
    return "";
  }
  return lost === 1 ? ", and one door or window went" : `, and ${lost} doors and windows went`;
}
