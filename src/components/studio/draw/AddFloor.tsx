import { useState } from "react";
import type { ReactNode } from "react";

import { outlineAround } from "../../../lib/draw/outline-around.ts";
import type { HomeEdit } from "../home-history.ts";
import type { NewFloor } from "./edit-for-draft.ts";
import type { DrawingControl } from "./use-drawing.ts";

type Start = "walls" | "rooms" | "nothing";

const STARTS: { value: Start; label: string }[] = [
  { value: "walls", label: "the outside walls of this floor" },
  { value: "rooms", label: "the same rooms, doors and windows" },
  { value: "nothing", label: "an empty sheet" },
];

export function AddFloor({ drawing }: { drawing: DrawingControl }): ReactNode {
  const { floor, home, perform, beginFloor } = drawing;
  const [start, setStart] = useState<Start>("walls");
  const isFree = (storey: number): boolean => !home.house.levels.some((level) => level.storey === storey);

  function add(storey: number): void {
    const added = { storey, name: nameOfFloor(storey) };
    if (start === "nothing") {
      beginFloor(added);
    } else {
      perform(start === "rooms" ? copyOf(drawing, added) : wallsLike(drawing, added), `Added ${added.name}`);
    }
  }

  return (
    <>
      <label className="draw-field">
        A new floor starts with
        <select
          value={start}
          onChange={({ target }) => setStart(STARTS.find(({ value }) => value === target.value)?.value ?? "walls")}
        >
          {STARTS.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="draw-buttons">
        {isFree(floor + 1) && (
          <button type="button" onClick={() => add(floor + 1)}>
            Add a floor above
          </button>
        )}
        {isFree(floor - 1) && (
          <button type="button" onClick={() => add(floor - 1)}>
            Add a floor below
          </button>
        )}
      </div>
    </>
  );
}

function copyOf({ floor }: DrawingControl, { storey, name }: NewFloor): HomeEdit {
  return { name: "copy-floor", input: { floor, to: storey, name } };
}

function wallsLike({ sketch }: DrawingControl, { storey, name }: NewFloor): HomeEdit {
  const rooms = [{ name: "Room", kind: "other" as const, corners: outlineAround(sketch.rooms) }];
  return { name: "draw-floor", input: { floor: storey, name, rooms } };
}

function nameOfFloor(storey: number): string {
  if (storey < 0) {
    return storey === -1 ? "Basement" : `Basement ${-storey}`;
  }
  return storey === 0 ? "Ground floor" : `Floor ${storey}`;
}
