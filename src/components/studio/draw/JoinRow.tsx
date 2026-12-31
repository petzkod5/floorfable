import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { joinOutlines } from "../../../lib/draw/join-outlines.ts";
import { itemAt } from "../../../lib/item-at.ts";
import type { DrawingControl } from "./use-drawing.ts";

type JoinRowProps = { drawing: DrawingControl; index: number; id: string };

export function JoinRow({ drawing, index, id }: JoinRowProps): ReactNode {
  const { floor, sketch, ids, perform, choose } = drawing;
  const { rooms } = sketch;
  const neighbours = useMemo(
    () =>
      rooms.flatMap(({ name, corners }, place) => {
        const isBeside = place !== index && joinOutlines(itemAt(rooms, index).corners, corners).outline !== null;
        return isBeside ? [{ name, id: itemAt(ids, place) }] : [];
      }),
    [rooms, ids, index],
  );
  const [picked, setPicked] = useState<string | null>(null);
  const other = neighbours.find((one) => one.id === picked) ?? neighbours[0];
  if (!other) {
    return null;
  }

  function join(): void {
    if (
      other &&
      perform({ name: "join-rooms", input: { floor, rooms: [id, other.id] } }, `Joined with ${other.name}`)
    ) {
      choose(null);
    }
  }

  return (
    <div className="draw-buttons">
      <label>
        Join with{" "}
        <select value={other.id} onChange={({ target }) => setPicked(target.value)}>
          {neighbours.map((one) => (
            <option key={one.id} value={one.id}>
              {one.name}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={join}>
        Join
      </button>
    </div>
  );
}
